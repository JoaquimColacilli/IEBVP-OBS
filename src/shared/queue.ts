import type { QueueItem, SavedQueue } from './types'

export const QUEUE_LIMIT = 300

export const QUEUE_FRESH_FOR = 24 * 60 * 60 * 1000

const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max

export function cleanQueue(raw: unknown): QueueItem[] | null {
  if (!Array.isArray(raw) || raw.length > QUEUE_LIMIT) return null
  const items: QueueItem[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') return null
    const { reference, version } = entry as Record<string, unknown>
    if (!isText(reference, 120) || !isText(version, 40)) return null
    items.push({ reference, version })
  }
  return items
}

export function readSavedQueue(raw: unknown, now: number): SavedQueue | null {
  if (!raw || typeof raw !== 'object') return null
  const { at, items } = raw as Record<string, unknown>
  if (typeof at !== 'number' || !Number.isFinite(at)) return null
  if (now - at > QUEUE_FRESH_FOR || at - now > 60_000) return null
  const clean = cleanQueue(items)
  return clean?.length ? { at, items: clean } : null
}
