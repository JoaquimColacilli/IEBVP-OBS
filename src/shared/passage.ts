import type { Fit, Passage, PassageVerse } from './types'

export const FITS: readonly Fit[] = ['s', 'm', 'l', 'xl']

export function fitFor(length: number): Fit {
  if (length <= 90) return 's'
  if (length <= 260) return 'm'
  return 'l'
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function versesText(verses: PassageVerse[]): string {
  return verses.map((verse) => verse.text).join(' ')
}

export function versesHtml(verses: PassageVerse[]): string {
  if (verses.length === 1) return escapeHtml(verses[0].text)
  return verses
    .map((verse) => `<span class="ov-num">${verse.number}</span>${escapeHtml(verse.text)}`)
    .join(' ')
}

export function referenceOf(book: string, chapter: number, from: number, to: number): string {
  return from === to ? `${book} ${chapter}:${from}` : `${book} ${chapter}:${from}-${to}`
}

export function sameReference(one: Passage | null | undefined, other: Passage): boolean {
  return Boolean(one) && one?.reference === other.reference && one?.version === other.version
}
