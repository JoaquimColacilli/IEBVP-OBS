import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import type { BookInfo } from '@shared/types'
import { normalize } from '../lib/autocomplete'
import Icono from './Icono'

interface Props {
  ref: RefObject<HTMLDialogElement | null>
  books: BookInfo[]
  onPick: (query: string) => void
}

export default function BookBrowser({ ref, books, onPick }: Props): React.JSX.Element {
  const titleId = useId()
  const [book, setBook] = useState<BookInfo | null>(null)
  const [chapter, setChapter] = useState(0)
  const [filter, setFilter] = useState('')
  const [range, setRange] = useState(false)
  const [anchor, setAnchor] = useState(0)
  const [hover, setHover] = useState(0)
  const bodyRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog?.open) return
    const target = book
      ? bodyRef.current?.querySelector<HTMLElement>('button')
      : dialog.querySelector<HTMLElement>('.libros-filtro input')
    target?.focus()
  }, [book, chapter, ref])

  const typed = normalize(filter)
  const visible = typed ? books.filter((item) => normalize(item.name).includes(typed)) : books

  const resetRange = (): void => {
    setAnchor(0)
    setHover(0)
  }

  const resetAll = (): void => {
    resetRange()
    setBook(null)
    setChapter(0)
    setFilter('')
    setRange(false)
  }

  const finish = (query: string): void => {
    ref.current?.close()
    onPick(query)
  }

  const back = (): void => {
    resetRange()
    if (chapter) setChapter(0)
    else setBook(null)
  }

  const pickVerse = (verse: number, withShift: boolean): void => {
    if (!book) return
    if (!range && !withShift) {
      finish(`${book.name} ${chapter}:${verse}`)
      return
    }
    if (!anchor) {
      setAnchor(verse)
      setHover(verse)
      return
    }
    const from = Math.min(anchor, verse)
    const to = Math.max(anchor, verse)
    resetRange()
    finish(
      from === to ? `${book.name} ${chapter}:${from}` : `${book.name} ${chapter}:${from}-${to}`
    )
  }

  const marked = (verse: number): boolean => {
    if (!anchor) return false
    const edge = hover || anchor
    return verse >= Math.min(anchor, edge) && verse <= Math.max(anchor, edge)
  }

  const title = book ? (chapter ? `${book.name} ${chapter}` : book.name) : 'Libros'

  return (
    <dialog
      ref={ref}
      className="libros"
      aria-labelledby={titleId}
      closedby="any"
      onClose={resetAll}
    >
      <header className="libros-cabecera">
        {book && (
          <button className="icono" type="button" aria-label="Atrás" onClick={back}>
            <Icono name="atras" />
          </button>
        )}
        <h1 id={titleId}>{title}</h1>
        <form method="dialog">
          <button className="icono" type="submit" aria-label="Cerrar">
            <Icono name="cerrar" />
          </button>
        </form>
      </header>

      {!book && (
        <label className="libros-filtro">
          <span className="sr-only">Filtrar libros</span>
          <input
            type="search"
            value={filter}
            placeholder="Filtrar libro"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setFilter(event.target.value)}
          />
        </label>
      )}

      {book && chapter > 0 && (
        <div className="libros-modo">
          <label className="interruptor">
            <input
              type="checkbox"
              role="switch"
              checked={range}
              onChange={() => {
                resetRange()
                setRange((on) => !on)
              }}
            />
            Rango
          </label>
          <span className="libros-ayuda" aria-live="polite">
            {range
              ? anchor
                ? `Desde el ${anchor}. Ahora tocá el último`
                : 'Tocá el primer versículo'
              : 'Con Shift + clic también elegís un rango'}
          </span>
        </div>
      )}

      <div className="libros-cuerpo" ref={bodyRef}>
        {!book && (
          <ul className="libros-lista">
            {visible.map((item) => (
              <li key={item.id}>
                <button
                  className="libros-libro"
                  type="button"
                  onClick={() => {
                    setBook(item)
                    setChapter(0)
                  }}
                >
                  <span>{item.name}</span>
                  <span className="libros-dato">{item.verses.length} cap.</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {book && !chapter && (
          <div className="libros-grilla" role="group" aria-label="Capítulos">
            {book.verses.map((_, index) => (
              <button
                className="libros-num"
                type="button"
                key={index}
                onClick={() => setChapter(index + 1)}
              >
                {index + 1}
              </button>
            ))}
          </div>
        )}

        {book && chapter > 0 && (
          <>
            <button
              className="btn libros-entero"
              type="button"
              onClick={() => finish(`${book.name} ${chapter}`)}
            >
              Capítulo entero · {book.verses[chapter - 1]} versículos
            </button>
            <div
              className="libros-grilla"
              role="group"
              aria-label="Versículos"
              onMouseLeave={() => setHover(0)}
            >
              {Array.from({ length: book.verses[chapter - 1] }, (_, index) => {
                const verse = index + 1
                return (
                  <button
                    className="libros-num"
                    type="button"
                    key={verse}
                    data-marcado={marked(verse) || undefined}
                    aria-pressed={range ? anchor === verse : undefined}
                    onMouseEnter={() => anchor && setHover(verse)}
                    onFocus={() => anchor && setHover(verse)}
                    onClick={(event) => pickVerse(verse, event.shiftKey)}
                  >
                    {verse}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>

      {anchor > 0 && book && (
        <footer className="libros-pie">
          <span className="chip is-static">
            {book.name} {chapter}:{Math.min(anchor, hover || anchor)}
            {(hover || anchor) !== anchor && `-${Math.max(anchor, hover)}`}
          </span>
          <button className="link" type="button" onClick={resetRange}>
            Cancelar rango
          </button>
        </footer>
      )}
    </dialog>
  )
}
