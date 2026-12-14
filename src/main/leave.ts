import { dialog, type BrowserWindow, type MessageBoxOptions } from 'electron'
import { airState, leaveAir } from './air'
import { getSettings } from './config'

export type LeaveAction = 'cerrar' | 'actualizar'

let asking: Promise<boolean> | null = null

async function ask(window: BrowserWindow | null, action: LeaveAction): Promise<boolean> {
  const closing = action === 'cerrar'
  const options: MessageBoxOptions = {
    type: 'warning',
    title: 'Hay un versículo al aire',
    message: 'Hay un versículo al aire',
    detail: closing
      ? 'Antes de cerrar, la app saca el texto del overlay y devuelve OBS a la escena anterior.'
      : 'Antes de instalar la actualización, la app saca el texto del overlay y devuelve OBS a la escena anterior.',
    buttons: [
      closing ? 'Sacar del aire y cerrar' : 'Sacar del aire y actualizar',
      'Seguir al aire'
    ],
    defaultId: 1,
    cancelId: 1,
    noLink: true
  }
  const { response } = window
    ? await dialog.showMessageBox(window, options)
    : await dialog.showMessageBox(options)
  if (response !== 0) return false
  await leaveAir(getSettings())
  return true
}

export function confirmLeave(window: BrowserWindow | null, action: LeaveAction): Promise<boolean> {
  if (!airState().onAir) return Promise.resolve(true)
  if (!asking) {
    asking = ask(window, action).finally(() => {
      asking = null
    })
  }
  return asking
}
