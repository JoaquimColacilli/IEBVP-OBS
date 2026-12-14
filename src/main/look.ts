import { composicionDe, lookOf, sameLook } from '@shared/appearance'
import type { AppearanceState, Look, Settings } from '@shared/types'
import { airState, onAirState } from './air'
import { getSettings, onSettings } from './config'
import { obsState, onObsReady, onObsState, syncCamera } from './obs/service'
import { setOverlayLook } from './overlay/server'

let applied: Look = lookOf(getSettings().apariencia)
let appliedCamera = cameraOf(getSettings())
let appliedScene = getSettings().sceneName
let pending = false
let queue: Promise<void> = Promise.resolve()

const listeners = new Set<(state: AppearanceState) => void>()

function cameraOf(settings: Settings): string {
  return composicionDe(settings.apariencia) === 'pantalla' ? '' : settings.apariencia.fuente
}

export function appearanceState(): AppearanceState {
  return { look: applied, pending }
}

export function onAppearanceState(listener: (state: AppearanceState) => void): void {
  listeners.add(listener)
}

function emit(): void {
  const state = appearanceState()
  for (const listener of listeners) listener(state)
}

function restructurable(): boolean {
  if (airState().onAir) return false
  const obs = obsState()
  return !(obs.status === 'conectado' && obs.currentScene === appliedScene)
}

function placeCamera(): void {
  const enabled = appliedCamera !== ''
  const fuente = enabled ? appliedCamera : getSettings().apariencia.fuente
  queue = queue.then(() => syncCamera(fuente, enabled)).catch(() => undefined)
}

export function reconcileLook(): void {
  const settings = getSettings()
  const next = lookOf(settings.apariencia)
  const camera = cameraOf(settings)
  const structural =
    next.comp !== applied.comp || camera !== appliedCamera || settings.sceneName !== appliedScene
  if (structural && !restructurable()) {
    if (!pending) {
      pending = true
      emit()
    }
    return
  }
  const changed = !sameLook(next, applied)
  const wasPending = pending
  pending = false
  applied = next
  if (changed) setOverlayLook(next)
  if (structural) {
    appliedCamera = camera
    appliedScene = settings.sceneName
    placeCamera()
  }
  if (changed || wasPending) emit()
}

export function startLook(): void {
  setOverlayLook(applied)
  onSettings(() => reconcileLook())
  onAirState(() => setImmediate(reconcileLook))
  onObsState(() => reconcileLook())
  onObsReady(() => placeCamera())
}
