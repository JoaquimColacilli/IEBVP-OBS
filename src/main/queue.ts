import Store from 'electron-store'
import { cleanQueue, readSavedQueue } from '@shared/queue'
import type { SavedQueue } from '@shared/types'

const SAVE_AFTER = 800

const store = new Store<{ cola: SavedQueue | null }>({
  name: 'cola',
  defaults: { cola: null },
  clearInvalidConfig: true
})

let pending: SavedQueue | null = null
let timer: NodeJS.Timeout | undefined

export function savedQueue(): SavedQueue | null {
  return readSavedQueue(pending ?? store.get('cola'), Date.now())
}

export function flushQueue(): void {
  clearTimeout(timer)
  if (!pending) return
  store.set('cola', pending)
  pending = null
}

export function saveQueue(raw: unknown): void {
  const items = cleanQueue(raw)
  if (!items) return
  pending = { at: Date.now(), items }
  clearTimeout(timer)
  timer = setTimeout(flushQueue, SAVE_AFTER)
}
