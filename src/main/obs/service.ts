import Store from 'electron-store'
import { OBSWebSocket } from 'obs-websocket-js'
import type {
  AutoConfigureResult,
  CameraSource,
  Canvas,
  ObsSettings,
  ObsState,
  Settings
} from '@shared/types'
import { getSettings, onSettings, setSettings } from '../config'
import { onOverlayState, overlayState } from '../overlay/server'

const BACKOFF = [1000, 2000, 4000, 8000, 15000]

const RELOAD_CHECKS = [2000, 4000, 8000, 15000, 30000]

const REFRESH_GAP = 20000

const LOOPBACK = new Set(['localhost', '127.0.0.1'])

const ALWAYS_LIVE = { shutdown: false, restart_when_active: false }

const VIDEO_KINDS = new Set([
  'dshow_input',
  'av_capture_input',
  'macos-avcapture',
  'v4l2_input',
  'decklink-input',
  'ndi_source',
  'ffmpeg_source'
])

const SHOT_WIDTH = 480

const placed = new Store<{ camara: string }>({
  name: 'obs',
  defaults: { camara: '' },
  clearInvalidConfig: true
})

const obs = new OBSWebSocket()

let state: ObsState = {
  status: 'desconectado',
  error: null,
  obsVersion: null,
  websocketVersion: null,
  currentScene: null,
  scenes: [],
  warning: null,
  canvas: null
}

let settings: ObsSettings | null = null
let linkedUrl = ''
let wanted = false
let attempt = 0
let timer: NodeJS.Timeout | null = null
let reloadTimer: NodeJS.Timeout | null = null
let reloads = 0
let refreshTimer: NodeJS.Timeout | null = null
let lastRefresh = 0
let checking: Promise<void> | null = null

const listeners = new Set<(next: ObsState) => void>()
const renameListeners = new Set<(from: string, to: string) => void>()
const readyListeners = new Set<() => void>()

export function obsState(): ObsState {
  return state
}

export function onObsState(listener: (next: ObsState) => void): void {
  listeners.add(listener)
}

export function onSceneRenamed(listener: (from: string, to: string) => void): void {
  renameListeners.add(listener)
}

export function onObsReady(listener: () => void): void {
  readyListeners.add(listener)
}

function ready(): void {
  for (const listener of readyListeners) listener()
}

function update(patch: Partial<ObsState>): void {
  state = { ...state, ...patch }
  for (const listener of listeners) listener(state)
}

function inputName(): string {
  return getSettings().inputName
}

async function sourceExists(name: string): Promise<boolean> {
  if (state.scenes.includes(name)) return true
  const { inputs } = await obs.call('GetInputList', {})
  return inputs.some((input) => String(input.inputName) === name)
}

function describe(cause: unknown): string {
  const message = cause instanceof Error ? cause.message : String(cause)
  const code = Number((cause as { code?: unknown } | null)?.code)
  const where = settings ? `${settings.host}:${settings.port}` : 'ese equipo'
  if (code === 4009) {
    return settings?.password
      ? 'La contraseña no coincide con la de OBS. Copiala de nuevo desde «Mostrar información de conexión».'
      : 'OBS pide una contraseña. Está en Herramientas → Configuración del servidor WebSocket → «Mostrar información de conexión».'
  }
  if (code === 4010) return 'Este OBS es muy viejo para la app. Hace falta OBS 28 o más nuevo.'
  if (/ECONNREFUSED/.test(message)) {
    return `OBS no contesta en ${where}. Fijate que esté abierto y con el servidor WebSocket habilitado.`
  }
  if (/ENOTFOUND|EAI_AGAIN/.test(message)) {
    return `No aparece ningún equipo llamado «${settings?.host ?? ''}». Revisá el nombre, o poné localhost si OBS está en esta misma compu.`
  }
  if (/ETIMEDOUT|EHOSTUNREACH|ENETUNREACH/.test(message)) {
    return `El equipo ${where} no contesta. Fijate que esté prendido y en la misma red.`
  }
  if (code === 1006 || !message) return 'Se cortó la conexión con OBS.'
  return message
}

async function refresh(): Promise<void> {
  const [scenes, program] = await Promise.all([
    obs.call('GetSceneList'),
    obs.call('GetCurrentProgramScene')
  ])
  update({
    scenes: scenes.scenes.map((scene) => String(scene.sceneName)).reverse(),
    currentScene: program.currentProgramSceneName
  })
}

async function readCanvas(): Promise<Canvas> {
  const video = await obs.call('GetVideoSettings')
  const canvas = { width: Number(video.baseWidth), height: Number(video.baseHeight) }
  update({ canvas })
  return canvas
}

async function inspectTargets(): Promise<void> {
  const { sceneName } = getSettings()
  const input = inputName()
  let warning: string | null = null
  if (!state.scenes.includes(sceneName)) {
    warning = `En OBS no está la escena «${sceneName}». Entrá a Configurar y tocá «Recrear la escena del versículo».`
  } else {
    const { sceneItems } = await obs.call('GetSceneItemList', { sceneName })
    const item = sceneItems.find((entry) => String(entry.sourceName) === input)
    if (!item) {
      warning = `A la escena «${sceneName}» le falta la fuente «${input}». Entrá a Configurar y tocá «Recrear la escena del versículo».`
    } else if (item.sceneItemEnabled !== true) {
      warning = `La fuente «${input}» está oculta en la escena «${sceneName}». Mostrala con el ojito en OBS, o entrá a Configurar y tocá «Recrear la escena del versículo».`
    }
  }
  const { camara, fuente } = getSettings().apariencia
  if (!warning && camara && fuente && !(await sourceExists(fuente))) {
    warning = `La cámara «${fuente}» ya no está en OBS. Elegí otra en Fondo y cámara, el botón de la paleta arriba de la vista previa.`
  }
  if (state.status === 'conectado') update({ warning })
}

function checkTargets(): void {
  if (state.status !== 'conectado' || checking) return
  checking = inspectTargets()
    .catch(() => undefined)
    .finally(() => {
      checking = null
    })
}

function servedHere(current: unknown, expected: string): boolean {
  if (typeof current !== 'string' || !current) return false
  try {
    const target = new URL(current)
    const served = new URL(expected)
    return (
      target.protocol === served.protocol &&
      target.port === served.port &&
      LOOPBACK.has(target.hostname)
    )
  } catch {
    return false
  }
}

async function syncInput(url: string): Promise<void> {
  const name = inputName()
  if (!name) return
  try {
    const { inputSettings } = await obs.call('GetInputSettings', { inputName: name })
    const patch: Record<string, string | boolean> = {}
    if (inputSettings.shutdown !== false) patch.shutdown = false
    if (inputSettings.restart_when_active !== false) patch.restart_when_active = false
    if (url && !servedHere(inputSettings.url, url)) patch.url = url
    if (Object.keys(patch).length === 0) return
    await obs.call('SetInputSettings', { inputName: name, inputSettings: patch, overlay: true })
  } catch {
    checkTargets()
  }
}

async function reloadInput(): Promise<boolean> {
  const name = inputName()
  if (!name) return false
  try {
    await obs.call('PressInputPropertiesButton', {
      inputName: name,
      propertyName: 'refreshnocache'
    })
    return true
  } catch {
    return false
  }
}

function cancelReload(): void {
  if (reloadTimer) clearTimeout(reloadTimer)
  reloadTimer = null
}

function queueReload(): void {
  if (reloadTimer || reloads >= RELOAD_CHECKS.length || state.status !== 'conectado') return
  reloadTimer = setTimeout(() => {
    reloadTimer = null
    void reloadIfDetached()
  }, RELOAD_CHECKS[reloads])
}

async function reloadIfDetached(): Promise<void> {
  const overlay = overlayState()
  if (state.status !== 'conectado' || !overlay.running || overlay.clients > 0) return
  reloads++
  await reloadInput()
  queueReload()
}

function watchOverlay(): void {
  cancelReload()
  reloads = 0
  queueReload()
}

function cancelRefresh(): void {
  if (refreshTimer) clearTimeout(refreshTimer)
  refreshTimer = null
}

function refreshable(): boolean {
  return (
    overlayState().outdated > 0 &&
    state.status === 'conectado' &&
    state.currentScene !== getSettings().sceneName
  )
}

function refreshOutdated(): void {
  if (refreshTimer || !refreshable()) return
  const wait = Math.max(0, lastRefresh + REFRESH_GAP - Date.now())
  refreshTimer = setTimeout(() => {
    refreshTimer = null
    if (!refreshable()) return
    lastRefresh = Date.now()
    void reloadInput()
  }, wait)
}

async function linkOverlay(): Promise<void> {
  const { url } = overlayState()
  linkedUrl = url
  await syncInput(url)
  watchOverlay()
  refreshOutdated()
}

function cancelRetry(): void {
  if (timer) clearTimeout(timer)
  timer = null
}

function scheduleRetry(): void {
  if (!wanted || timer) return
  const delay = BACKOFF[Math.min(attempt, BACKOFF.length - 1)]
  attempt++
  timer = setTimeout(() => {
    timer = null
    void attemptConnect()
  }, delay)
}

async function attemptConnect(): Promise<ObsState> {
  if (!settings) return state
  update({ status: 'conectando', error: null })
  const address = `ws://${settings.host}:${settings.port}`
  try {
    const identified = await obs.connect(address, settings.password || undefined)
    const version = await obs.call('GetVersion')
    cancelRetry()
    attempt = 0
    update({
      status: 'conectado',
      error: null,
      obsVersion: version.obsVersion,
      websocketVersion: identified.obsWebSocketVersion
    })
    await refresh()
    await readCanvas().catch(() => undefined)
    await linkOverlay()
    checkTargets()
    ready()
  } catch (cause) {
    update({
      status: 'desconectado',
      error: describe(cause),
      obsVersion: null,
      websocketVersion: null,
      warning: null,
      canvas: null
    })
    scheduleRetry()
  }
  return state
}

obs.on('ConnectionClosed', () => {
  cancelReload()
  cancelRefresh()
  if (state.status === 'desconectado') return
  update({
    status: 'desconectado',
    obsVersion: null,
    websocketVersion: null,
    scenes: [],
    currentScene: null,
    warning: null,
    canvas: null
  })
  scheduleRetry()
})

obs.on('CurrentProgramSceneChanged', (event) => {
  update({ currentScene: event.sceneName })
  refreshOutdated()
})

obs.on('SceneNameChanged', (event) => {
  const from = event.oldSceneName
  const to = event.sceneName
  for (const listener of renameListeners) listener(from, to)
  const current = getSettings()
  const patch: Partial<Settings> = {}
  if (current.sceneName === from) patch.sceneName = to
  if (current.returnScene === from) patch.returnScene = to
  if (current.apariencia.fuente === from) patch.apariencia = { ...current.apariencia, fuente: to }
  if (placed.get('camara') === from) placed.set('camara', to)
  if (Object.keys(patch).length) setSettings(patch)
  update({
    scenes: state.scenes.map((name) => (name === from ? to : name)),
    currentScene: state.currentScene === from ? to : state.currentScene
  })
})

obs.on('SceneListChanged', (event) => {
  update({ scenes: event.scenes.map((scene) => String(scene.sceneName)).reverse() })
  checkTargets()
})

obs.on('InputNameChanged', (event) => {
  const current = getSettings()
  const patch: Partial<Settings> = {}
  if (event.oldInputName === current.inputName) patch.inputName = event.inputName
  if (event.oldInputName === current.apariencia.fuente) {
    patch.apariencia = { ...current.apariencia, fuente: event.inputName }
  }
  if (placed.get('camara') === event.oldInputName) placed.set('camara', event.inputName)
  if (Object.keys(patch).length) setSettings(patch)
  checkTargets()
})

obs.on('InputRemoved', (event) => {
  if (event.inputName === inputName() || event.inputName === getSettings().apariencia.fuente) {
    checkTargets()
  }
})

obs.on('SceneItemCreated', (event) => {
  if (event.sceneName === getSettings().sceneName) checkTargets()
})

obs.on('SceneItemRemoved', (event) => {
  if (event.sceneName === getSettings().sceneName) checkTargets()
})

obs.on('SceneItemEnableStateChanged', (event) => {
  if (event.sceneName === getSettings().sceneName) checkTargets()
})

onOverlayState((overlay) => {
  if (state.status !== 'conectado') return
  if (overlay.url !== linkedUrl) {
    void linkOverlay()
    return
  }
  if (overlay.clients === 0) watchOverlay()
  refreshOutdated()
})

function watchedOf(settings: Settings): string {
  const { camara, fuente } = settings.apariencia
  return [settings.sceneName, settings.inputName, camara ? fuente : ''].join('\n')
}

let watched = watchedOf(getSettings())

onSettings((next) => {
  const now = watchedOf(next)
  if (now === watched) return
  watched = now
  checkTargets()
})

export async function connectObs(next: ObsSettings): Promise<ObsState> {
  settings = next
  wanted = true
  attempt = 0
  cancelRetry()
  cancelReload()
  cancelRefresh()
  await disconnectQuietly()
  return attemptConnect()
}

async function disconnectQuietly(): Promise<void> {
  try {
    await obs.disconnect()
  } catch {
    return
  }
}

export async function disconnectObs(): Promise<ObsState> {
  wanted = false
  cancelRetry()
  cancelReload()
  cancelRefresh()
  await disconnectQuietly()
  update({
    status: 'desconectado',
    error: null,
    obsVersion: null,
    websocketVersion: null,
    scenes: [],
    currentScene: null,
    warning: null,
    canvas: null
  })
  return state
}

export async function listScenes(): Promise<string[]> {
  if (state.status !== 'conectado') return state.scenes
  await refresh()
  return state.scenes
}

export async function programScene(): Promise<string | null> {
  if (state.status !== 'conectado') return null
  try {
    const { currentProgramSceneName } = await obs.call('GetCurrentProgramScene')
    if (currentProgramSceneName !== state.currentScene) {
      update({ currentScene: currentProgramSceneName })
    }
    return currentProgramSceneName
  } catch {
    return null
  }
}

export async function setScene(sceneName: string): Promise<void> {
  await obs.call('SetCurrentProgramScene', { sceneName })
  update({ currentScene: sceneName })
}

export async function reloadOverlay(): Promise<boolean> {
  if (state.status !== 'conectado') return false
  watchOverlay()
  return reloadInput()
}

async function placeInput(sceneName: string, name: string): Promise<number> {
  const { sceneItems } = await obs.call('GetSceneItemList', { sceneName })
  const item = sceneItems.find((entry) => String(entry.sourceName) === name)
  if (!item) {
    const created = await obs.call('CreateSceneItem', {
      sceneName,
      sourceName: name,
      sceneItemEnabled: true
    })
    return created.sceneItemId
  }
  const sceneItemId = Number(item.sceneItemId)
  if (item.sceneItemEnabled !== true) {
    await obs.call('SetSceneItemEnabled', { sceneName, sceneItemId, sceneItemEnabled: true })
  }
  return sceneItemId
}

async function coverCanvas(sceneName: string, sceneItemId: number): Promise<void> {
  await obs.call('SetSceneItemTransform', {
    sceneName,
    sceneItemId,
    sceneItemTransform: {
      positionX: 0,
      positionY: 0,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      cropLeft: 0,
      cropRight: 0,
      cropTop: 0,
      cropBottom: 0,
      alignment: 5,
      boundsType: 'OBS_BOUNDS_NONE'
    }
  })
}

export async function autoConfigure(
  sceneName: string,
  name: string,
  url: string
): Promise<AutoConfigureResult> {
  const canvas = await readCanvas()
  const scenes = await listScenes()
  let createdScene = false
  if (!scenes.includes(sceneName)) {
    await obs.call('CreateScene', { sceneName })
    createdScene = true
  }
  const inputSettings = {
    url,
    width: canvas.width,
    height: canvas.height,
    reroute_audio: false,
    ...ALWAYS_LIVE
  }
  let createdInput = false
  const inputs = await obs.call('GetInputList', {})
  const exists = inputs.inputs.some((input) => String(input.inputName) === name)
  let sceneItemId: number
  if (exists) {
    await obs.call('SetInputSettings', { inputName: name, inputSettings, overlay: true })
    sceneItemId = await placeInput(sceneName, name)
  } else {
    const created = await obs.call('CreateInput', {
      sceneName,
      inputName: name,
      inputKind: 'browser_source',
      inputSettings,
      sceneItemEnabled: true
    })
    sceneItemId = created.sceneItemId
    createdInput = true
  }
  await coverCanvas(sceneName, sceneItemId)
  linkedUrl = url
  if (exists && overlayState().clients === 0) await reloadInput()
  watchOverlay()
  await refresh()
  checkTargets()
  ready()
  return { sceneName, inputName: name, url, canvas, createdScene, createdInput }
}

async function childScenes(name: string, group: boolean): Promise<string[]> {
  const { sceneItems } = group
    ? await obs.call('GetGroupSceneItemList', { sceneName: name })
    : await obs.call('GetSceneItemList', { sceneName: name })
  return sceneItems
    .filter((item) => item.sourceType === 'OBS_SOURCE_TYPE_SCENE')
    .map((item) => String(item.sourceName))
}

export async function listCameraSources(): Promise<CameraSource[]> {
  if (state.status !== 'conectado') return []
  const verse = getSettings().sceneName
  const [{ scenes }, { inputs }, { groups }] = await Promise.all([
    obs.call('GetSceneList'),
    obs.call('GetInputList', {}),
    obs.call('GetGroupList')
  ])
  const names = scenes.map((scene) => String(scene.sceneName)).reverse()
  const groupNames = new Set(groups.map(String))
  const children = new Map<string, string[]>()
  const visit = async (name: string): Promise<string[]> => {
    const known = children.get(name)
    if (known) return known
    const found = await childScenes(name, groupNames.has(name)).catch(() => [])
    children.set(name, found)
    return found
  }
  const reaches = async (name: string, seen: Set<string>): Promise<boolean> => {
    if (name === verse) return true
    if (seen.has(name)) return false
    seen.add(name)
    for (const child of await visit(name)) {
      if (await reaches(child, seen)) return true
    }
    return false
  }
  const usable: CameraSource[] = []
  for (const name of names) {
    if (!(await reaches(name, new Set()))) usable.push({ name, kind: 'escena' })
  }
  for (const input of inputs) {
    const kind = String(input.unversionedInputKind ?? input.inputKind)
    if (VIDEO_KINDS.has(kind)) usable.push({ name: String(input.inputName), kind: 'entrada' })
  }
  return usable
}

async function fillCanvas(sceneName: string, sceneItemId: number): Promise<void> {
  const canvas = state.canvas ?? (await readCanvas())
  await obs.call('SetSceneItemTransform', {
    sceneName,
    sceneItemId,
    sceneItemTransform: {
      positionX: 0,
      positionY: 0,
      rotation: 0,
      alignment: 5,
      boundsType: 'OBS_BOUNDS_SCALE_OUTER',
      boundsAlignment: 0,
      boundsWidth: canvas.width,
      boundsHeight: canvas.height,
      cropLeft: 0,
      cropRight: 0,
      cropTop: 0,
      cropBottom: 0
    }
  })
}

export async function syncCamera(fuente: string, enabled: boolean): Promise<void> {
  if (state.status !== 'conectado') return
  const { sceneName, inputName: overlayName } = getSettings()
  if (!state.scenes.includes(sceneName)) return
  const { sceneItems } = await obs.call('GetSceneItemList', { sceneName })
  const find = (name: string): (typeof sceneItems)[number] | undefined =>
    name ? sceneItems.find((item) => String(item.sourceName) === name) : undefined
  const previous = placed.get('camara')
  if (previous && previous !== fuente) {
    const old = find(previous)
    if (old && old.sceneItemEnabled === true) {
      await obs.call('SetSceneItemEnabled', {
        sceneName,
        sceneItemId: Number(old.sceneItemId),
        sceneItemEnabled: false
      })
    }
  }
  if (!fuente || fuente === sceneName || fuente === overlayName) return
  const existing = find(fuente)
  let sceneItemId: number
  let current: boolean
  if (!existing) {
    if (!enabled) return
    const created = await obs.call('CreateSceneItem', {
      sceneName,
      sourceName: fuente,
      sceneItemEnabled: false
    })
    sceneItemId = created.sceneItemId
    current = false
    await obs.call('SetSceneItemIndex', { sceneName, sceneItemId, sceneItemIndex: 0 })
    await fillCanvas(sceneName, sceneItemId)
  } else {
    sceneItemId = Number(existing.sceneItemId)
    current = existing.sceneItemEnabled === true
    const overlayItem = find(overlayName)
    if (overlayItem && Number(existing.sceneItemIndex) > Number(overlayItem.sceneItemIndex)) {
      await obs.call('SetSceneItemIndex', { sceneName, sceneItemId, sceneItemIndex: 0 })
    }
  }
  placed.set('camara', fuente)
  if (current !== enabled) {
    await obs.call('SetSceneItemEnabled', { sceneName, sceneItemId, sceneItemEnabled: enabled })
  }
}

export async function screenshotSource(name: string): Promise<string> {
  if (state.status !== 'conectado') throw new Error('OBS no está conectado.')
  if (!name) throw new Error('Primero elegí qué va atrás del versículo.')
  const { imageData } = await obs.call('GetSourceScreenshot', {
    sourceName: name,
    imageFormat: 'jpg',
    imageWidth: SHOT_WIDTH,
    imageCompressionQuality: 70
  })
  return imageData
}
