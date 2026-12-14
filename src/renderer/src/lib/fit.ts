import type { Composicion, Fit, Passage, PassageVerse } from '@shared/types'
import { fitFor, referenceOf, versesHtml, versesText } from '@shared/passage'

interface Limits {
  comfort: number
  limit: number
}

const LIMITS: Record<Composicion, Limits> = {
  pantalla: { comfort: 820, limit: 852 },
  velo: { comfort: 820, limit: 852 },
  franja: { comfort: 470, limit: 540 }
}

const MAX_PART_TEXT = 1200

export interface Plan {
  fit: Fit
  fits: boolean
  parts: PassageVerse[][]
}

interface Probe {
  frame: HTMLDivElement
  inner: HTMLDivElement
  verse: HTMLParagraphElement
  reference: HTMLSpanElement
  version: HTMLSpanElement
}

let probe: Probe | null = null
const plans = new Map<string, Plan>()

function child<T extends HTMLElement>(parent: HTMLElement, tag: string, className: string): T {
  const node = document.createElement(tag) as T
  node.className = className
  parent.append(node)
  return node
}

function ensureProbe(): Probe {
  if (probe) return probe
  const root = child<HTMLDivElement>(document.body, 'div', 'ov-probe')
  root.setAttribute('aria-hidden', 'true')
  const frame = child<HTMLDivElement>(root, 'div', 'ov')
  const inner = child<HTMLDivElement>(frame, 'div', 'ov-inner')
  const verse = child<HTMLParagraphElement>(inner, 'p', 'ov-verse')
  const meta = child<HTMLDivElement>(inner, 'div', 'ov-meta')
  const reference = child<HTMLSpanElement>(meta, 'span', 'ov-ref')
  child(meta, 'span', 'ov-sep')
  const version = child<HTMLSpanElement>(meta, 'span', 'ov-ver')
  probe = { frame, inner, verse, reference, version }
  return probe
}

function heightOf(passage: Passage, verses: PassageVerse[], fit: Fit, comp: Composicion): number {
  const box = ensureProbe()
  box.frame.dataset.fit = fit
  box.frame.dataset.comp = comp
  box.verse.innerHTML = versesHtml(verses)
  box.reference.textContent = referenceOf(
    passage.book,
    passage.chapter,
    verses[0].number,
    verses[verses.length - 1].number
  )
  box.version.textContent = passage.version
  return box.inner.offsetHeight
}

function naturalFit(verses: PassageVerse[]): Fit {
  return fitFor(versesText(verses).length)
}

function greedyParts(passage: Passage, comp: Composicion): PassageVerse[][] {
  const { comfort } = LIMITS[comp]
  const verses = passage.verses
  const parts: PassageVerse[][] = []
  let start = 0
  while (start < verses.length) {
    let end = start + 1
    for (let next = start + 2; next <= verses.length; next++) {
      const slice = verses.slice(start, next)
      const fit = naturalFit(slice)
      if (heightOf(passage, slice, fit, comp) <= comfort) end = next
      else if (comp === 'franja' || fit === 'l' || versesText(slice).length > MAX_PART_TEXT) break
    }
    parts.push(verses.slice(start, end))
    start = end
  }
  return parts
}

function evenParts(verses: PassageVerse[], count: number): PassageVerse[][] {
  const total = verses.length
  const prefix = [0]
  for (const verse of verses) prefix.push(prefix[prefix.length - 1] + verse.text.length + 1)
  const best = Array.from({ length: count + 1 }, () => new Array<number>(total + 1).fill(Infinity))
  const cut = Array.from({ length: count + 1 }, () => new Array<number>(total + 1).fill(-1))
  best[0][total] = 0
  for (let part = 1; part <= count; part++) {
    for (let start = total - 1; start >= 0; start--) {
      for (let end = start + 1; end <= total - part + 1; end++) {
        const rest = best[part - 1][end]
        if (rest === Infinity) continue
        const value = (prefix[end] - prefix[start]) ** 2 + rest
        if (value < best[part][start]) {
          best[part][start] = value
          cut[part][start] = end
        }
      }
    }
  }
  const parts: PassageVerse[][] = []
  let start = 0
  for (let part = count; part > 0; part--) {
    const end = cut[part][start]
    parts.push(verses.slice(start, end))
    start = end
  }
  return parts
}

function partsOf(passage: Passage, comp: Composicion): PassageVerse[][] {
  const greedy = greedyParts(passage, comp)
  if (greedy.length < 2) return greedy
  const even = evenParts(passage.verses, greedy.length)
  const fits = even.every(
    (part) =>
      part.length === 1 || heightOf(passage, part, naturalFit(part), comp) <= LIMITS[comp].comfort
  )
  return fits ? even : greedy
}

function singleVerse(passage: Passage, comp: Composicion): Fit {
  const fit = naturalFit(passage.verses)
  return heightOf(passage, passage.verses, fit, comp) <= LIMITS[comp].limit ? fit : 'xl'
}

export function planFor(passage: Passage, comp: Composicion = 'pantalla'): Plan {
  const key = `${comp}|${passage.version}|${passage.reference}`
  const known = plans.get(key)
  if (known) return known
  const fit = naturalFit(passage.verses)
  let plan: Plan
  if (heightOf(passage, passage.verses, fit, comp) <= LIMITS[comp].comfort) {
    plan = { fit, fits: true, parts: [] }
  } else if (passage.verses.length === 1) {
    plan = { fit: singleVerse(passage, comp), fits: true, parts: [] }
  } else {
    plan = { fit, fits: false, parts: partsOf(passage, comp) }
  }
  plans.set(key, plan)
  return plan
}

export function prepared(passage: Passage, comp: Composicion = 'pantalla'): Passage {
  const { fit } = planFor(passage, comp)
  return fit === passage.fit ? passage : { ...passage, fit }
}

export function partReferences(passage: Passage, parts: PassageVerse[][]): string[] {
  return parts.map((part) =>
    referenceOf(passage.book, passage.chapter, part[0].number, part[part.length - 1].number)
  )
}
