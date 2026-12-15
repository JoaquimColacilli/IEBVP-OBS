import type { AirState, Passage, Settings } from '@shared/types'
import { FITS, fitFor, versesHtml, versesText } from '@shared/passage'
import { hideOverlay, overlayState, setOverlayContent, showOverlay } from './overlay/server'
import { obsState, onObsState, onSceneRenamed, programScene, setScene } from './obs/service'
import { track } from './timing'

const OUT_MS = 300
const SCENE_TIMEOUT = 4000

let state: AirState = {
  onAir: false,
  since: null,
  passage: null,
  previousScene: null,
  notice: null
}
let backTimer: NodeJS.Timeout | null = null
let verseScene = ''
let confirming = false
let recent: string[] = []
let attempt = 0

const listeners = new Set<(next: AirState) => void>()

export function airState(): AirState {
  return state
}

export function onAirState(listener: (next: AirState) => void): void {
  listeners.add(listener)
}

function update(patch: Partial<AirState>): void {
  state = { ...state, ...patch }
  for (const listener of listeners) listener(state)
}

function cancelBack(): void {
  if (backTimer) clearTimeout(backTimer)
  backTimer = null
}

function describe(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause)
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('OBS tardó demasiado en contestar.')), ms)
    work.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (cause) => {
        clearTimeout(timer)
        reject(cause)
      }
    )
  })
}

function samePassage(one: Passage | null, other: Passage): boolean {
  return (
    one !== null &&
    one.reference === other.reference &&
    one.version === other.version &&
    one.html === other.html
  )
}

function checked(passage: Passage): Passage {
  const verses = Array.isArray(passage?.verses)
    ? passage.verses
        .map((verse) => ({ number: Number(verse.number), text: String(verse.text ?? '') }))
        .filter((verse) => Number.isInteger(verse.number) && verse.number > 0 && verse.text)
    : []
  if (!verses.length) throw new Error('El pasaje llegó vacío.')
  const text = versesText(verses)
  const fit = FITS.includes(passage.fit) ? passage.fit : fitFor(text.length)
  return { ...passage, verses, text, html: versesHtml(verses), fit }
}

async function stillOnVerseScene(): Promise<boolean> {
  return (await programScene()) === verseScene
}

function returnTarget(settings: Settings): string | null {
  return settings.returnMode === 'fija' ? settings.returnScene || null : state.previousScene
}

function remember(scene: string): void {
  if (recent[0] === scene) return
  recent = [scene, ...recent.filter((name) => name !== scene)].slice(0, 8)
}

function lastOutside(scene: string): string | null {
  return recent.find((name) => name !== scene) ?? null
}

onSceneRenamed((from, to) => {
  if (verseScene === from) verseScene = to
  recent = recent.map((name) => (name === from ? to : name))
  if (state.previousScene === from) update({ previousScene: to })
})

onObsState((obs) => {
  if (obs.status === 'conectado' && obs.currentScene) remember(obs.currentScene)
  if (!state.onAir || obs.status !== 'conectado' || !obs.currentScene) return
  if (obs.currentScene === verseScene || confirming) return
  confirming = true
  void programScene().then((scene) => {
    confirming = false
    if (!state.onAir || !scene || scene === verseScene) return
    hideOverlay()
    update({
      onAir: false,
      since: null,
      previousScene: null,
      notice: `Se cambió a la escena «${scene}» en OBS, así que el versículo salió del aire.`
    })
  })
})

function landedLate(ticket: number, previousScene: string | null): void {
  if (ticket !== attempt || state.onAir) return
  update({
    onAir: true,
    since: Date.now(),
    passage: null,
    previousScene,
    notice:
      'OBS tardó y recién ahora pasó a la escena del versículo, con el texto oculto. Enter muestra la cita del buscador y VOLVER sale del aire.'
  })
}

export function previewAir(passage: Passage | null): void {
  if (!passage) return
  setOverlayContent(checked(passage))
}

export async function goLive(incoming: Passage, settings: Settings): Promise<AirState> {
  const passage = checked(incoming)
  if (obsState().status !== 'conectado') throw new Error('OBS no está conectado.')
  if (state.onAir && samePassage(state.passage, passage)) return state
  if (overlayState().clients === 0) throw new Error('OBS no tiene cargado el overlay.')
  cancelBack()

  const time = track('al aire')
  const pushed = setOverlayContent(passage)
  time.step(pushed ? 'contenido' : 'contenido ya listo')
  showOverlay()
  time.step('mostrar')

  if (state.onAir) {
    update({ passage, since: Date.now(), notice: null })
    time.end()
    return state
  }

  const current = obsState().currentScene
  if (current) remember(current)
  const previousScene = lastOutside(settings.sceneName)
  verseScene = settings.sceneName
  const ticket = ++attempt
  const switching = setScene(settings.sceneName)
  try {
    await withTimeout(switching, SCENE_TIMEOUT)
  } catch (cause) {
    hideOverlay()
    switching.then(
      () => landedLate(ticket, previousScene),
      () => undefined
    )
    throw new Error(`OBS no pudo cambiar a la escena «${settings.sceneName}». ${describe(cause)}`)
  }
  time.step('escena')
  update({ onAir: true, since: Date.now(), passage, previousScene, notice: null })
  time.end()
  return state
}

export async function goBack(settings: Settings): Promise<AirState> {
  if (!state.onAir) return state

  const time = track('volver')
  hideOverlay()
  time.step('ocultar')

  const target = returnTarget(settings)
  update({ onAir: false, since: null, previousScene: null, notice: null })

  cancelBack()
  if (target && obsState().status === 'conectado') {
    backTimer = setTimeout(() => {
      backTimer = null
      void stillOnVerseScene().then((still) => {
        if (still) setScene(target).catch(() => undefined)
      })
    }, OUT_MS)
  }
  time.end()
  return state
}

export async function leaveAir(settings: Settings): Promise<void> {
  attempt++
  if (!state.onAir) return
  const target = returnTarget(settings)
  hideOverlay()
  update({ onAir: false, since: null, previousScene: null, notice: null })
  cancelBack()
  await new Promise((resolve) => setTimeout(resolve, OUT_MS))
  if (!target || !(await stillOnVerseScene())) return
  await withTimeout(setScene(target), SCENE_TIMEOUT).catch(() => undefined)
}

export function blankAir(): AirState {
  if (!state.onAir) return state
  hideOverlay()
  update({ passage: null })
  return state
}

export function resetAir(): void {
  attempt++
  cancelBack()
  hideOverlay()
  update({ onAir: false, since: null, previousScene: null, notice: null })
}
