import { OBSWebSocket } from 'obs-websocket-js'
import type { AutoConfigureResult, ObsSettings, ObsState } from '@shared/types'
import { getSettings, setSettings } from '../config'
import { onOverlayState, overlayState } from '../overlay/server'

const BACKOFF = [1000, 2000, 4000, 8000, 15000]

const RELOAD_CHECKS = [2000, 4000, 8000, 15000, 30000]

const LOOPBACK = new Set(['localhost', '127.0.0.1'])

const ALWAYS_LIVE = { shutdown: false, restart_when_active: false }

const obs = new OBSWebSocket()

let state: ObsState = {
  status: 'desconectado',
  error: null,
  obsVersion: null,
  websocketVersion: null,
  currentScene: null,
  scenes: []
}

let settings: ObsSettings | null = null
let overlayInput = ''
let linkedUrl = ''
let wanted = false
let attempt = 0
let timer: NodeJS.Timeout | null = null
let reloadTimer: NodeJS.Timeout | null = null
let reloads = 0

const listeners = new Set<(next: ObsState) => void>()
const renameListeners = new Set<(from: string, to: string) => void>()

export function obsState(): ObsState {
  return state
}

export function onObsState(listener: (next: ObsState) => void): void {
  listeners.add(listener)
}

export function onSceneRenamed(listener: (from: string, to: string) => void): void {
  renameListeners.add(listener)
}

function update(patch: Partial<ObsState>): void {
  state = { ...state, ...patch }
  for (const listener of listeners) listener(state)
}

function describe(cause: unknown): string {
  if (cause instanceof Error) return cause.message
  return String(cause)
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

async function syncInput(inputName: string, url: string): Promise<void> {
  if (!inputName) return
  try {
    const { inputSettings } = await obs.call('GetInputSettings', { inputName })
    const patch: Record<string, string | boolean> = {}
    if (inputSettings.shutdown !== false) patch.shutdown = false
    if (inputSettings.restart_when_active !== false) patch.restart_when_active = false
    if (url && !servedHere(inputSettings.url, url)) patch.url = url
    if (Object.keys(patch).length === 0) return
    await obs.call('SetInputSettings', { inputName, inputSettings: patch, overlay: true })
  } catch (cause) {
    void cause
  }
}

async function reloadInput(inputName: string): Promise<void> {
  if (!inputName) return
  try {
    await obs.call('PressInputPropertiesButton', { inputName, propertyName: 'refreshnocache' })
  } catch (cause) {
    void cause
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
  await reloadInput(overlayInput)
  queueReload()
}

function watchOverlay(): void {
  cancelReload()
  reloads = 0
  queueReload()
}

async function linkOverlay(): Promise<void> {
  const { url } = overlayState()
  linkedUrl = url
  await syncInput(overlayInput, url)
  watchOverlay()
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
    await linkOverlay()
  } catch (cause) {
    update({
      status: 'desconectado',
      error: describe(cause),
      obsVersion: null,
      websocketVersion: null
    })
    scheduleRetry()
  }
  return state
}

obs.on('ConnectionClosed', () => {
  cancelReload()
  if (state.status === 'desconectado') return
  update({
    status: 'desconectado',
    obsVersion: null,
    websocketVersion: null,
    scenes: [],
    currentScene: null
  })
  scheduleRetry()
})

obs.on('CurrentProgramSceneChanged', (event) => {
  update({ currentScene: event.sceneName })
})

obs.on('SceneNameChanged', (event) => {
  const from = event.oldSceneName
  const to = event.sceneName
  for (const listener of renameListeners) listener(from, to)
  const settings = getSettings()
  const patch: Partial<typeof settings> = {}
  if (settings.sceneName === from) patch.sceneName = to
  if (settings.returnScene === from) patch.returnScene = to
  if (Object.keys(patch).length) setSettings(patch)
  update({
    scenes: state.scenes.map((name) => (name === from ? to : name)),
    currentScene: state.currentScene === from ? to : state.currentScene
  })
})

obs.on('SceneListChanged', (event) => {
  update({ scenes: event.scenes.map((scene) => String(scene.sceneName)).reverse() })
})

onOverlayState((overlay) => {
  if (state.status !== 'conectado') return
  if (overlay.url !== linkedUrl) {
    void linkOverlay()
    return
  }
  if (overlay.clients === 0) watchOverlay()
})

export async function connectObs(next: ObsSettings, inputName: string): Promise<ObsState> {
  settings = next
  overlayInput = inputName
  wanted = true
  attempt = 0
  cancelRetry()
  cancelReload()
  await disconnectQuietly()
  return attemptConnect()
}

async function disconnectQuietly(): Promise<void> {
  try {
    await obs.disconnect()
  } catch {
    // ya estaba cerrado
  }
}

export async function disconnectObs(): Promise<ObsState> {
  wanted = false
  cancelRetry()
  cancelReload()
  await disconnectQuietly()
  update({
    status: 'desconectado',
    error: null,
    obsVersion: null,
    websocketVersion: null,
    scenes: [],
    currentScene: null
  })
  return state
}

export async function listScenes(): Promise<string[]> {
  if (state.status !== 'conectado') return state.scenes
  await refresh()
  return state.scenes
}

export async function setScene(sceneName: string): Promise<void> {
  await obs.call('SetCurrentProgramScene', { sceneName })
  update({ currentScene: sceneName })
}

async function placeInput(sceneName: string, inputName: string): Promise<void> {
  const { sceneItems } = await obs.call('GetSceneItemList', { sceneName })
  const item = sceneItems.find((entry) => String(entry.sourceName) === inputName)
  if (!item) {
    await obs.call('CreateSceneItem', { sceneName, sourceName: inputName, sceneItemEnabled: true })
    return
  }
  if (item.sceneItemEnabled === true) return
  await obs.call('SetSceneItemEnabled', {
    sceneName,
    sceneItemId: Number(item.sceneItemId),
    sceneItemEnabled: true
  })
}

export async function autoConfigure(
  sceneName: string,
  inputName: string,
  url: string
): Promise<AutoConfigureResult> {
  const scenes = await listScenes()
  let createdScene = false
  if (!scenes.includes(sceneName)) {
    await obs.call('CreateScene', { sceneName })
    createdScene = true
  }
  const inputSettings = {
    url,
    width: 1920,
    height: 1080,
    reroute_audio: false,
    ...ALWAYS_LIVE
  }
  let createdInput = false
  const inputs = await obs.call('GetInputList', {})
  const exists = inputs.inputs.some((input) => String(input.inputName) === inputName)
  if (exists) {
    await obs.call('SetInputSettings', { inputName, inputSettings, overlay: true })
    await placeInput(sceneName, inputName)
  } else {
    await obs.call('CreateInput', {
      sceneName,
      inputName,
      inputKind: 'browser_source',
      inputSettings,
      sceneItemEnabled: true
    })
    createdInput = true
  }
  overlayInput = inputName
  linkedUrl = url
  if (exists && overlayState().clients === 0) await reloadInput(inputName)
  watchOverlay()
  await refresh()
  return { sceneName, inputName, url, createdScene, createdInput }
}
