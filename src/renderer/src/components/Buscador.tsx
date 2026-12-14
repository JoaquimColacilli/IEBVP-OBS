import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react'
import type { BookInfo } from '@shared/types'
import { completeBook, matchingBooks } from '../lib/autocomplete'

const MAX_SUGGESTIONS = 7

interface Props {
  query: string
  books: BookInfo[]
  inputRef: RefObject<HTMLInputElement | null>
  placeholder: string
  onQuery: (value: string) => void
  onSubmit: () => void
}

export default function Buscador(props: Props): React.JSX.Element {
  const { query, books, inputRef } = props
  const listId = useId()
  const [focused, setFocused] = useState(false)
  const [highlight, setHighlight] = useState(-1)
  const [closedList, setClosedList] = useState(false)
  const typedRef = useRef(query)
  const pushedRef = useRef(query)
  const absorbRef = useRef('')

  const suggestions = useMemo(
    () => matchingBooks(query, books).slice(0, MAX_SUGGESTIONS),
    [books, query]
  )
  const listOpen = focused && !closedList && suggestions.length > 0
  const optionId = (index: number): string => `${listId}-${index}`

  useEffect(() => {
    if (query !== pushedRef.current) {
      typedRef.current = query
      absorbRef.current = ''
    }
  }, [query])

  const caretToEnd = (text: string): void => {
    queueMicrotask(() => {
      const node = inputRef.current
      if (!node) return
      if (node.value !== text) node.value = text
      node.setSelectionRange(text.length, text.length)
    })
  }

  const push = (text: string): void => {
    typedRef.current = text
    pushedRef.current = text
    props.onQuery(text)
  }

  const change = (value: string): void => {
    const previous = typedRef.current
    const appended = value.length === previous.length + 1 && value.startsWith(previous)
    const inserted = appended ? value[previous.length] : ''

    if (
      appended &&
      inserted &&
      absorbRef.current.toLowerCase().startsWith(inserted.toLowerCase())
    ) {
      absorbRef.current = absorbRef.current.slice(1)
      push(previous)
      caretToEnd(previous)
      return
    }
    if (appended && inserted === ' ' && previous.endsWith(' ')) {
      absorbRef.current = ''
      push(previous)
      caretToEnd(previous)
      return
    }

    absorbRef.current = ''
    setClosedList(false)
    setHighlight(-1)

    if (value.length > previous.length) {
      const completion = completeBook(value, books)
      if (completion) {
        absorbRef.current = completion.slice(value.length)
        const next = `${completion} `
        push(next)
        caretToEnd(next)
        return
      }
    }
    push(value)
    if (value === query) caretToEnd(value)
  }

  const choose = (name: string): void => {
    absorbRef.current = ''
    setClosedList(true)
    setHighlight(-1)
    const next = `${name} `
    push(next)
    caretToEnd(next)
    inputRef.current?.focus()
  }

  return (
    <div className="combo">
      <input
        ref={inputRef}
        className="combo-campo"
        type="text"
        role="combobox"
        aria-label="Referencia"
        aria-expanded={listOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={listOpen && highlight >= 0 ? optionId(highlight) : undefined}
        autoComplete="off"
        spellCheck={false}
        value={query}
        placeholder={props.placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          if (listOpen) {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              event.stopPropagation()
              const delta = event.key === 'ArrowDown' ? 1 : -1
              setHighlight((current) => {
                const next = current + delta
                if (next < 0) return suggestions.length - 1
                if (next >= suggestions.length) return 0
                return next
              })
              return
            }
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              setClosedList(true)
              setHighlight(-1)
              return
            }
            if (event.key === 'Enter' && highlight >= 0) {
              event.preventDefault()
              event.stopPropagation()
              choose(suggestions[highlight].name)
              return
            }
          }
          if (event.key === 'Enter' && !event.ctrlKey && !event.altKey) {
            event.preventDefault()
            setClosedList(true)
            props.onSubmit()
          }
        }}
      />
      <kbd className="combo-tecla" aria-hidden="true">
        Enter
      </kbd>
      <ul className="combo-lista" id={listId} role="listbox" aria-label="Libros" hidden={!listOpen}>
        {suggestions.map((book, index) => (
          <li
            className="combo-opcion"
            id={optionId(index)}
            role="option"
            aria-selected={index === highlight}
            key={book.id}
            onMouseEnter={() => setHighlight(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(book.name)}
          >
            <span>{book.name}</span>
            <span className="combo-dato">{book.verses.length} cap.</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
