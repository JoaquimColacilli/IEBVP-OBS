import { app, shell, BrowserWindow } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { airState } from './air'
import { setBiblesDir } from './bible/library'
import { getSettings } from './config'
import { registerIpc } from './ipc'
import { confirmLeave } from './leave'
import { startLook } from './look'
import { connectObs } from './obs/service'
import { startOverlayServer, stopOverlayServer, type OverlayPaths } from './overlay/server'
import { flushQueue } from './queue'
import { resourcePath } from './resources'
import { paperColor, startTheme } from './theme'
import { startUpdater } from './updater'
import { NORMAL_MIN, initialBounds, rememberBounds, titleBarFor } from './window'
import { watchZoom } from './zoom'

function createWindow(): void {
  const { bounds, maximized } = initialBounds()
  const mainWindow = new BrowserWindow({
    ...bounds,
    minWidth: NORMAL_MIN.width,
    minHeight: NORMAL_MIN.height,
    show: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: titleBarFor(getSettings().zoom),
    autoHideMenuBar: true,
    backgroundColor: paperColor(),
    ...(process.platform === 'darwin' ? {} : { icon }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      zoomFactor: getSettings().zoom
    }
  })

  rememberBounds(mainWindow)
  watchZoom(mainWindow)

  mainWindow.on('ready-to-show', () => {
    if (maximized) mainWindow.maximize()
    mainWindow.show()
  })

  mainWindow.on('close', (event) => {
    if (!airState().onAir) return
    event.preventDefault()
    void confirmLeave(mainWindow, 'cerrar').then((leave) => {
      if (leave) mainWindow.close()
    })
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    void shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    void mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function focusWindow(): void {
  const [window] = BrowserWindow.getAllWindows()
  if (!window) return
  if (window.isMinimized()) window.restore()
  window.show()
  window.focus()
}

async function start(): Promise<void> {
  electronApp.setAppUserModelId('ar.org.iebvp.versiculos')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  setBiblesDir(resourcePath('bibles'))

  const paths: OverlayPaths = {
    overlayDir: resourcePath('overlay'),
    fontsDir: resourcePath('fonts')
  }

  registerIpc(paths)
  startLook()
  startTheme()

  const settings = getSettings()
  await startOverlayServer(paths, settings.overlayPort)
  createWindow()

  startUpdater()

  if (settings.wizardDone) void connectObs(settings.obs)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}

if (is.dev || app.requestSingleInstanceLock()) {
  app.on('second-instance', focusWindow)
  void app.whenReady().then(start)
} else {
  app.quit()
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  flushQueue()
  void stopOverlayServer()
})
