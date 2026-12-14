import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QUEUE_FRESH_FOR, QUEUE_LIMIT, cleanQueue, readSavedQueue } from '../src/shared/queue.ts'

const NOW = Date.UTC(2026, 11, 13, 22, 0)
const ITEMS = [
  { reference: 'Juan 3:16', version: 'RVR1960' },
  { reference: 'Salmos 23:1-6', version: 'NVI' }
]

test('una cola reciente se ofrece tal como se guardó', () => {
  const saved = { at: NOW - 60_000, items: ITEMS }
  assert.deepEqual(readSavedQueue(saved, NOW), saved)
})

test('una cola vacía no se ofrece', () => {
  assert.equal(readSavedQueue({ at: NOW, items: [] }, NOW), null)
})

test('una cola de hace más de un día no se ofrece', () => {
  assert.equal(readSavedQueue({ at: NOW - QUEUE_FRESH_FOR - 1, items: ITEMS }, NOW), null)
  assert.notEqual(readSavedQueue({ at: NOW - QUEUE_FRESH_FOR, items: ITEMS }, NOW), null)
})

test('una cola con hora futura no se ofrece', () => {
  assert.equal(readSavedQueue({ at: NOW + 120_000, items: ITEMS }, NOW), null)
})

test('un archivo dañado no se ofrece', () => {
  const malos = [
    null,
    'Juan 3:16',
    {},
    { at: 'hoy', items: ITEMS },
    { at: Number.NaN, items: ITEMS },
    { at: NOW, items: 'Juan 3:16' },
    { at: NOW, items: [null] },
    { at: NOW, items: [{ reference: '', version: 'RVR1960' }] },
    { at: NOW, items: [{ reference: '   ', version: 'RVR1960' }] },
    { at: NOW, items: [{ reference: 'Juan 3:16' }] },
    { at: NOW, items: [{ reference: 'x'.repeat(121), version: 'RVR1960' }] },
    { at: NOW, items: [ITEMS[0], { reference: 7, version: 'RVR1960' }] }
  ]
  for (const malo of malos) assert.equal(readSavedQueue(malo, NOW), null, JSON.stringify(malo))
})

test('de cada cita se guardan solo la referencia y la versión', () => {
  const passage = { ...ITEMS[0], text: 'Porque de tal manera…', html: '<sup>16</sup>', fit: 'm' }
  assert.deepEqual(cleanQueue([passage]), [ITEMS[0]])
})

test('una cola más larga que el límite se rechaza', () => {
  assert.equal(cleanQueue(Array.from({ length: QUEUE_LIMIT }, () => ITEMS[0])).length, QUEUE_LIMIT)
  assert.equal(cleanQueue(Array.from({ length: QUEUE_LIMIT + 1 }, () => ITEMS[0])), null)
})
