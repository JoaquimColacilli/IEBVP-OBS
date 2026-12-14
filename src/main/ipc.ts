import { app, BrowserWindow, ipcMain } from 'electron'
import type {
  AirState,
  AppearanceState,
  ObsState,
  OverlayState,
  Passage,
  SearchResult,
  Settings,
  UpdateState
} from '@shared/types'
import { airState, blankAir, goBack, goLive, onAirState, previewAir, resetAir } from './air'
import { defaultVersion, hasVersion, listBooks, listVersions } from './bible/library'
import { search } from './bible/reference'
import { getSettings, onSettings, sanitize, sanitizeObs, setSettings } from './config'
import { appearanceState, onAppearanceState } from './look'
import {
  autoConfigure,
  connectObs,
  disconnectObs,
  listCameraSources,
  listScenes,
  obsState,
  onObsState,
  reloadOverlay,
  screenshotSource
} from './obs/service'
import { checkForUpdates, installUpdate, onUpdateState, updateState } from './updater'
import { setCompact } from './window'
import {
  onOverlayState,
  overlayState,
  startOverlayServer,
  type OverlayPaths
} from './overlay/server'

let paths: OverlayPaths | null = null

function broadcast(
  channel: string,
  payload: ObsState | AirState | OverlayState | UpdateState | Settings | AppearanceState
): void {
  for (const window of BrowserWindow.getAllWindows()) window.webContents.send(channel, payload)
}

function activeVersion(): string {
  const id = getSettings().version
  return hasVersion(id) ? id : defaultVersion()
}

export function registerIpc(overlayPaths: OverlayPaths): void {
  paths = overlayPaths

  onObsState((state) => broadcast('obs:state', state))
  onAirState((state) => broadcast('air:state', state))
  onOverlayState((state) => broadcast('overlay:state', state))
  onUpdateState((state) => broadcast('update:state', state))
  onSettings((settings) => broadcast('settings:state', settings))
  onAppearanceState((state) => broadcast('appearance:state', state))

  ipcMain.handle('settings:get', () => getSettings())

  ipcMain.handle('settings:set', async (_event, patch: Partial<Settings>) => {
    const before = getSettings()
    const after = setSettings(sanitize(patch))
    if (after.overlayPort !== before.overlayPort && paths) {
      await startOverlayServer(paths, after.overlayPort)
    }
    return after
  })

  ipcMain.handle('versions:list', () => listVersions())

  ipcMain.handle('bible:search', (_event, query: string, version?: string) =>
    search(query, version && hasVersion(version) ? version : activeVersion())
  )

  ipcMain.handle('bible:searchMany', async (_event, queries: string[], version?: string) => {
    const id = version && hasVersion(version) ? version : activeVersion()
    const results: SearchResult[] = []
    for (const query of queries) results.push(await search(query, id))
    return results
  })

  ipcMain.handle('bible:books', (_event, version?: string) =>
    listBooks(version && hasVersion(version) ? version : activeVersion())
  )

  ipcMain.handle('obs:state', () => obsState())
  ipcMain.handle('obs:connect', (_event, patch?: Settings['obs']) => {
    const settings = patch
      ? setSettings({ obs: { ...getSettings().obs, ...sanitizeObs(patch) } })
      : getSettings()
    return connectObs(settings.obs)
  })
  ipcMain.handle('obs:reloadOverlay', () => reloadOverlay())
  ipcMain.handle('obs:disconnect', () => disconnectObs())
  ipcMain.handle('obs:scenes', () => listScenes())
  ipcMain.handle('obs:autoconfigure', async () => {
    if (airState().onAir) throw new Error('Primero sacá el versículo del aire con VOLVER.')
    const settings = getSettings()
    const result = await autoConfigure(settings.sceneName, settings.inputName, overlayState().url)
    return result
  })

  ipcMain.handle('obs:cameraSources', () => listCameraSources())
  ipcMain.handle('obs:screenshot', () => {
    if (airState().onAir) throw new Error('La imagen de la cámara se actualiza fuera del aire.')
    return screenshotSource(getSettings().apariencia.fuente)
  })

  ipcMain.handle('overlay:state', () => overlayState())
  ipcMain.handle('appearance:state', () => appearanceState())

  ipcMain.handle('air:state', () => airState())
  ipcMain.handle('air:preview', (_event, passage: Passage | null) => {
    previewAir(passage)
  })
  ipcMain.handle('air:show', (_event, passage: Passage) => goLive(passage, getSettings()))
  ipcMain.handle('air:back', () => goBack(getSettings()))
  ipcMain.handle('air:blank', () => blankAir())
  ipcMain.handle('air:reset', () => {
    resetAir()
    return airState()
  })

  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    repository: 'https://github.com/JoaquimColacilli/IEBVP-OBS'
  }))

  ipcMain.handle('update:state', () => updateState())
  ipcMain.handle('update:check', () => checkForUpdates())
  ipcMain.handle('update:install', (event) =>
    installUpdate(BrowserWindow.fromWebContents(event.sender))
  )

  ipcMain.handle('window:minimize', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })
  ipcMain.handle('window:maximize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return
    if (window.isMaximized()) window.unmaximize()
    else window.maximize()
  })
  ipcMain.handle('window:compact', (event, on: boolean) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (window) setCompact(window, on)
  })
  ipcMain.handle('window:close', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })
}
