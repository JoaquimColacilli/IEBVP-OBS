import type { BrowserWindow, Input } from 'electron'
import { ZOOM_STEPS } from '@shared/types'
import { getSettings, setSettings } from './config'

function nearest(value: number): number {
  return ZOOM_STEPS.reduce((best, step) =>
    Math.abs(step - value) < Math.abs(best - value) ? step : best
  )
}

function direction(input: Input): 1 | -1 | 0 | null {
  if (input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) return null
  if (input.key === '+' || input.key === '=' || input.code === 'NumpadAdd') return 1
  if (input.key === '-' || input.code === 'NumpadSubtract') return -1
  if (input.key === '0' || input.code === 'Numpad0') return 0
  return null
}

export function watchZoom(window: BrowserWindow): void {
  const { webContents } = window
  webContents.on('did-finish-load', () => webContents.setZoomFactor(getSettings().zoom))
  webContents.on('before-input-event', (event, input) => {
    const step = direction(input)
    if (step === null) return
    event.preventDefault()
    const index = ZOOM_STEPS.indexOf(nearest(webContents.getZoomFactor()))
    const next =
      step === 0 ? 1 : ZOOM_STEPS[Math.min(Math.max(index + step, 0), ZOOM_STEPS.length - 1)]
    webContents.setZoomFactor(next)
    if (getSettings().zoom !== next) setSettings({ zoom: next })
  })
}
