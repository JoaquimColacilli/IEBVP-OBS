import { BrowserWindow, nativeTheme } from 'electron'
import type { Tema } from '@shared/types'
import { getSettings, onSettings } from './config'
import { titleBarFor } from './window'

const FUENTES = { claro: 'light', oscuro: 'dark', sistema: 'system' } as const

export function paperColor(): string {
  return nativeTheme.shouldUseDarkColors ? '#1B1814' : '#F6F2E9'
}

function apply(tema: Tema): void {
  const source = FUENTES[tema]
  if (nativeTheme.themeSource !== source) nativeTheme.themeSource = source
}

export function startTheme(): void {
  apply(getSettings().tema)
  onSettings((settings) => apply(settings.tema))
  nativeTheme.on('updated', () => {
    for (const window of BrowserWindow.getAllWindows()) {
      window.setBackgroundColor(paperColor())
      window.setTitleBarOverlay(titleBarFor(window.webContents.getZoomFactor()))
    }
  })
}
