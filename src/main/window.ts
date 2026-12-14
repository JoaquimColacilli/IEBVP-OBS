import { nativeTheme, screen, type BrowserWindow } from 'electron'
import Store from 'electron-store'

export const NORMAL_MIN = { width: 360, height: 240 }
export const NORMAL_SIZE = { width: 1100, height: 720 }
export const COMPACT_MIN = { width: 320, height: 190 }
export const COMPACT_SIZE = { width: 420, height: 264 }

const BARRA_ALTO = 40
const BARRA_COLORES = {
  claro: { color: 'rgba(255, 253, 249, 0)', symbolColor: '#564C40' },
  oscuro: { color: 'rgba(36, 32, 27, 0)', symbolColor: '#CBC1B0' }
}

interface Ventana {
  x: number
  y: number
  width: number
  height: number
  maximized: boolean
}

interface Inicial {
  bounds: Partial<Electron.Rectangle>
  maximized: boolean
}

const store = new Store<{ ventana: Ventana | null }>({
  name: 'ventana',
  defaults: { ventana: null },
  clearInvalidConfig: true
})
const previous = new WeakMap<BrowserWindow, Electron.Rectangle>()

export function titleBarFor(zoom: number): Electron.TitleBarOverlayOptions {
  const colores = nativeTheme.shouldUseDarkColors ? BARRA_COLORES.oscuro : BARRA_COLORES.claro
  return { ...colores, height: Math.floor((BARRA_ALTO - 1) * zoom) }
}

function isVentana(value: unknown): value is Ventana {
  if (!value || typeof value !== 'object') return false
  const input = value as Record<string, unknown>
  const numbers = ['x', 'y', 'width', 'height'].every(
    (key) => typeof input[key] === 'number' && Number.isFinite(input[key])
  )
  return numbers && typeof input.maximized === 'boolean'
}

function reachable(rect: Electron.Rectangle): boolean {
  return screen.getAllDisplays().some(({ workArea }) => {
    const left = Math.max(rect.x, workArea.x)
    const right = Math.min(rect.x + rect.width, workArea.x + workArea.width)
    const top = Math.max(rect.y, workArea.y)
    const bottom = Math.min(rect.y + BARRA_ALTO, workArea.y + workArea.height)
    return right - left >= 160 && bottom - top >= BARRA_ALTO / 2
  })
}

export function initialBounds(): Inicial {
  const saved = store.get('ventana')
  if (!isVentana(saved)) return { bounds: NORMAL_SIZE, maximized: false }
  const { workArea } = screen.getDisplayMatching(saved)
  const width = Math.min(Math.max(Math.round(saved.width), NORMAL_MIN.width), workArea.width)
  const height = Math.min(Math.max(Math.round(saved.height), NORMAL_MIN.height), workArea.height)
  const bounds = { x: Math.round(saved.x), y: Math.round(saved.y), width, height }
  if (!reachable(bounds)) return { bounds: { width, height }, maximized: saved.maximized }
  return { bounds, maximized: saved.maximized }
}

export function rememberBounds(window: BrowserWindow): void {
  let timer: NodeJS.Timeout | undefined
  const save = (): void => {
    clearTimeout(timer)
    if (window.isDestroyed()) return
    const normal = previous.get(window) ?? window.getNormalBounds()
    store.set('ventana', { ...normal, maximized: window.isMaximized() })
  }
  const soon = (): void => {
    clearTimeout(timer)
    timer = setTimeout(save, 500)
  }
  window.on('resize', soon)
  window.on('move', soon)
  window.on('maximize', save)
  window.on('unmaximize', save)
  window.on('close', save)
}

export function setCompact(window: BrowserWindow, on: boolean): void {
  if (on) {
    if (window.isMaximized()) window.unmaximize()
    const bounds = window.getBounds()
    if (!previous.has(window)) previous.set(window, bounds)
    window.setMaximizable(false)
    window.setMinimumSize(COMPACT_MIN.width, COMPACT_MIN.height)
    window.setBounds({
      x: bounds.x + Math.max(0, bounds.width - COMPACT_SIZE.width),
      y: bounds.y,
      width: COMPACT_SIZE.width,
      height: COMPACT_SIZE.height
    })
    return
  }
  window.setMinimumSize(NORMAL_MIN.width, NORMAL_MIN.height)
  window.setMaximizable(true)
  const restore = previous.get(window)
  previous.delete(window)
  if (restore) window.setBounds(restore)
}
