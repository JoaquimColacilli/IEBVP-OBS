import Store from 'electron-store'
import { APARIENCIA_INICIAL, normalizarApariencia } from '@shared/appearance'
import { ZOOM_STEPS, type Apariencia, type ObsSettings, type Settings } from '@shared/types'

export const DEFAULT_SETTINGS: Settings = {
  obs: { host: 'localhost', port: 4455, password: '' },
  sceneName: 'Versículo',
  inputName: 'Overlay versículo',
  returnMode: 'anterior',
  returnScene: '',
  version: 'RVR1960',
  overlayPort: 4780,
  wizardDone: false,
  zoom: 1,
  apariencia: APARIENCIA_INICIAL,
  tema: 'claro',
  novedades: ''
}

const store = new Store<Settings>({
  name: 'ajustes',
  defaults: DEFAULT_SETTINGS,
  clearInvalidConfig: true
})

let cache: Settings | null = null

const listeners = new Set<(next: Settings) => void>()

export function onSettings(listener: (next: Settings) => void): void {
  listeners.add(listener)
}

const isText = (value: unknown, max = 200): value is string =>
  typeof value === 'string' && value.length <= max

const isPort = (value: unknown, min: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= 65535

export function sanitizeObs(raw: unknown): Partial<ObsSettings> {
  if (!raw || typeof raw !== 'object') return {}
  const input = raw as Record<string, unknown>
  const clean: Partial<ObsSettings> = {}
  if (isText(input.host) && input.host.trim()) clean.host = input.host.trim()
  if (isPort(input.port, 1)) clean.port = input.port
  if (isText(input.password, 500)) clean.password = input.password
  return clean
}

function cleanFields(input: Record<string, unknown>, apariencia: Apariencia): Partial<Settings> {
  const clean: Partial<Settings> = {}
  if (isText(input.sceneName) && input.sceneName.trim()) clean.sceneName = input.sceneName
  if (isText(input.inputName) && input.inputName.trim()) clean.inputName = input.inputName
  if (input.returnMode === 'anterior' || input.returnMode === 'fija') {
    clean.returnMode = input.returnMode
  }
  if (isText(input.returnScene)) clean.returnScene = input.returnScene
  if (isText(input.version, 40) && input.version) clean.version = input.version
  if (isPort(input.overlayPort, 1024)) clean.overlayPort = input.overlayPort
  if (typeof input.wizardDone === 'boolean') clean.wizardDone = input.wizardDone
  if (typeof input.zoom === 'number' && ZOOM_STEPS.includes(input.zoom)) clean.zoom = input.zoom
  if (input.tema === 'claro' || input.tema === 'oscuro' || input.tema === 'sistema') {
    clean.tema = input.tema
  }
  if (isText(input.novedades, 20)) clean.novedades = input.novedades
  if ('apariencia' in input) clean.apariencia = normalizarApariencia(input.apariencia, apariencia)
  return clean
}

export function sanitize(raw: unknown): Partial<Settings> {
  if (!raw || typeof raw !== 'object') return {}
  const input = raw as Record<string, unknown>
  const clean = cleanFields(input, getSettings().apariencia)
  if ('obs' in input) clean.obs = { ...getSettings().obs, ...sanitizeObs(input.obs) }
  return clean
}

function read(): Settings {
  const stored = store.store as unknown as Record<string, unknown>
  return {
    ...DEFAULT_SETTINGS,
    ...cleanFields(stored, DEFAULT_SETTINGS.apariencia),
    obs: { ...DEFAULT_SETTINGS.obs, ...sanitizeObs(stored.obs) }
  }
}

export function getSettings(): Settings {
  if (!cache) cache = read()
  return cache
}

export function setSettings(patch: Partial<Settings>): Settings {
  const current = getSettings()
  const next: Settings = { ...current, ...patch, obs: { ...current.obs, ...patch.obs } }
  store.set(next)
  cache = next
  for (const listener of listeners) listener(next)
  return next
}
