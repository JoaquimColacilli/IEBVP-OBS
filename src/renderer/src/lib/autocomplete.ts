import type { BookInfo } from '@shared/types'

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .split('')
    .filter((char) => (char >= 'a' && char <= 'z') || (char >= '0' && char <= '9'))
    .join('')
}

export function matchingBooks(text: string, books: BookInfo[]): BookInfo[] {
  const typed = normalize(text)
  if (!typed) return []
  const matches = books.filter((book) => normalize(book.name).startsWith(typed))
  if (matches.length === 1 && normalize(matches[0].name) === typed) return []
  return matches
}

export function completeBook(text: string, books: BookInfo[]): string | null {
  const matches = matchingBooks(text, books)
  if (matches.length !== 1) return null
  const book = matches[0]
  if (normalize(text).length < 2 || book.name.length <= text.length) return null
  return book.name
}

export function splitLines(raw: string): string[] {
  return raw
    .split(/[\n\r;]+/)
    .map((line) => line.replace(/^\s*(?:[-*•–—]\s+|\d+[.)]\s+)/, '').trim())
    .filter(Boolean)
}
