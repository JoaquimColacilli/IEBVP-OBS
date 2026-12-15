import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { Passage, SavedQueue, UpdateState } from '@shared/types'
import { sameReference } from '@shared/passage'
import { splitLines } from '../lib/autocomplete'
import { hourOf } from '../lib/format'
import Icono from './Icono'

export interface HistoryEntry {
  reference: string
  version: string
  time: string
}

export interface ImportReport {
  added: number
  repeated: number
  failed: string[]
}

interface Props {
  queue: Passage[]
  history: HistoryEntry[]
  guardada: SavedQueue | null
  perdidas: string[]
  aviso: string
  selected: number
  live: Passage | null
  update: UpdateState
  appVersion: string
  onAir: boolean
  onPick: (index: number, fromPointer: boolean) => void
  onRemove: (index: number) => void
  onMove: (from: number, to: number) => void
  onClearQueue: () => void
  onClearHistory: () => void
  onImport: (queries: string[]) => Promise<ImportReport>
  onRestore: () => void
  onDiscard: () => void
}

const COLLAPSE_BELOW = 160

function cuando(at: number): string {
  const hora = hourOf(at)
  return new Date(at).toDateString() === new Date().toDateString()
    ? `de las ${hora}`
    : `de ayer a las ${hora}`
}

const citas = (count: number): string => (count === 1 ? '1 cita' : `${count} citas`)

function Importador(props: { onImport: Props['onImport']; onDone: () => void }): React.JSX.Element {
  const [raw, setRaw] = useState('')
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<ImportReport | null>(null)
  const fieldId = useId()
  const lines = splitLines(raw)

  const run = async (): Promise<void> => {
    if (!lines.length) return
    setBusy(true)
    const done = await props.onImport(lines)
    setBusy(false)
    setReport(done)
    if (!done.failed.length) {
      setRaw('')
      props.onDone()
    }
  }

  return (
    <div className="importador">
      <label className="importador-ayuda" htmlFor={fieldId}>
        Pegá la lista del pastor, una cita por renglón. Si viene con viñetas o números, no pasa
        nada.
      </label>
      <textarea
        id={fieldId}
        value={raw}
        rows={4}
        spellCheck={false}
        placeholder={'Salmos 23:1\nJuan 3:16-18\n1co 13'}
        onChange={(event) => setRaw(event.target.value)}
      />
      <div className="importador-fila">
        <button
          className="btn is-accent is-small"
          type="button"
          disabled={!lines.length || busy}
          onClick={() => void run()}
        >
          {busy ? 'Buscando…' : lines.length ? `Agregar ${lines.length}` : 'Agregar'}
        </button>
        {raw && (
          <button className="link" type="button" onClick={() => setRaw('')}>
            Borrar texto
          </button>
        )}
      </div>
      <p className="importador-informe" role="status">
        {report && (
          <>
            {report.added} agregadas
            {report.repeated > 0 && ` · ${report.repeated} ya estaban`}
            {report.failed.length > 0 && (
              <>
                {` · ${report.failed.length} sin encontrar: `}
                <span className="importador-fallas">{report.failed.join(' · ')}</span>
              </>
            )}
          </>
        )}
      </p>
    </div>
  )
}

export default function Cola(props: Props): React.JSX.Element {
  const { queue, history, selected, live } = props
  const sectionRef = useRef<HTMLElement | null>(null)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  const titleId = useId()
  const floatId = useId()
  const savedId = useId()
  const [collapsed, setCollapsed] = useState(false)
  const [importing, setImporting] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [cursor, setCursor] = useState(0)
  const [dragging, setDragging] = useState(-1)
  const [over, setOver] = useState(-1)

  useLayoutEffect(() => {
    const node = sectionRef.current
    if (!node) return
    const measure = (): void => setCollapsed(node.clientHeight < COLLAPSE_BELOW)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (selected >= 0) setCursor(selected)
  }, [selected])

  const active = queue.length ? Math.min(Math.max(cursor, 0), queue.length - 1) : -1
  const nextIndex = selected >= 0 && selected < queue.length - 1 ? selected + 1 : -1
  const next = nextIndex >= 0 ? queue[nextIndex] : selected < 0 ? queue[0] : null

  const focusRow = (index: number): void => {
    setCursor(index)
    requestAnimationFrame(() => rowRefs.current[index]?.focus())
  }

  const onRowKey = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const down = event.key === 'ArrowDown'
    if (down || event.key === 'ArrowUp') {
      event.preventDefault()
      event.stopPropagation()
      const target = index + (down ? 1 : -1)
      if (target < 0 || target >= queue.length) return
      if (event.altKey) props.onMove(index, target)
      focusRow(target)
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      event.stopPropagation()
      focusRow(event.key === 'Home' ? 0 : queue.length - 1)
    }
  }

  const header = (named: boolean): React.JSX.Element => (
    <header className="cola-cabecera">
      <h2 id={named ? titleId : undefined}>
        Cola <span className="cola-cuenta">{queue.length}</span>
      </h2>
      <button
        className="btn is-small"
        type="button"
        aria-expanded={importing}
        onClick={() => setImporting((open) => !open)}
      >
        {importing ? 'Cerrar' : 'Importar'}
      </button>
      {queue.length > 0 && (
        <button
          className="btn is-small"
          type="button"
          aria-expanded={confirmClear}
          onClick={() => setConfirmClear((open) => !open)}
        >
          Vaciar
        </button>
      )}
    </header>
  )

  const body = (
    <>
      {(props.guardada || props.perdidas.length > 0) && (
        <div
          className="cola-guardada"
          role="group"
          aria-labelledby={savedId}
          data-tono={props.guardada ? undefined : 'aviso'}
        >
          <p id={savedId}>
            {props.guardada ? (
              <>
                <strong>Cola {cuando(props.guardada.at)}</strong> ·{' '}
                {citas(props.guardada.items.length)}
              </>
            ) : (
              <>
                <strong>No se pudieron restaurar:</strong> {props.perdidas.join(' · ')}
              </>
            )}
          </p>
          {props.guardada && (
            <button className="btn is-small" type="button" onClick={props.onRestore}>
              Restaurar
            </button>
          )}
          <button
            className="icono is-small"
            type="button"
            aria-label={props.guardada ? 'Descartar la cola guardada' : 'Cerrar el aviso'}
            onClick={props.onDiscard}
          >
            <Icono name="cerrar" />
          </button>
        </div>
      )}

      {confirmClear && queue.length > 0 && (
        <div className="cola-confirmar" role="group" aria-label="Vaciar la cola">
          <p>¿Vaciar las {queue.length} citas de la cola?</p>
          <button
            className="btn is-small"
            type="button"
            onClick={() => {
              props.onClearQueue()
              setConfirmClear(false)
            }}
          >
            Vaciar
          </button>
          <button
            className="btn is-small"
            type="button"
            autoFocus
            onClick={() => setConfirmClear(false)}
          >
            Cancelar
          </button>
        </div>
      )}

      {importing && <Importador onImport={props.onImport} onDone={() => setImporting(false)} />}

      {queue.length === 0 ? (
        <p className="cola-vacia">
          Cada cita que buscás se va sumando acá. Si el pastor te pasó la lista, pegala con
          Importar.
        </p>
      ) : (
        <ol className="cola-lista" aria-labelledby={titleId}>
          {queue.map((passage, index) => {
            const isLive = sameReference(live, passage)
            const isNext = index === nextIndex || (selected < 0 && index === 0)
            return (
              <li
                className="fila"
                key={`${passage.version}-${passage.reference}`}
                data-aire={isLive || undefined}
                data-elegida={index === selected || undefined}
                data-arrastre={index === dragging || undefined}
                data-destino={
                  dragging >= 0 && index === over && index !== dragging
                    ? index > dragging
                      ? 'abajo'
                      : 'arriba'
                    : undefined
                }
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', String(index))
                  setDragging(index)
                }}
                onDragOver={(event) => {
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'move'
                  setOver(index)
                }}
                onDrop={(event) => {
                  event.preventDefault()
                  if (dragging >= 0 && dragging !== index) props.onMove(dragging, index)
                  setDragging(-1)
                  setOver(-1)
                }}
                onDragEnd={() => {
                  setDragging(-1)
                  setOver(-1)
                }}
              >
                <button
                  className="fila-principal"
                  type="button"
                  ref={(node) => {
                    rowRefs.current[index] = node
                  }}
                  tabIndex={index === active ? 0 : -1}
                  aria-current={index === selected ? 'true' : undefined}
                  aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                  onFocus={() => setCursor(index)}
                  onKeyDown={(event) => onRowKey(event, index)}
                  onClick={(event) => props.onPick(index, event.detail > 0)}
                >
                  <span className="fila-num">{index + 1}</span>
                  <span className="fila-ref">{passage.reference}</span>
                  {isLive && <span className="fila-marca is-aire">al aire</span>}
                  {!isLive && isNext && <span className="fila-marca">sigue</span>}
                  <span className="fila-texto">
                    <span className="fila-version">{passage.version}</span> {passage.text}
                  </span>
                </button>
                <span className="fila-herramientas">
                  <button
                    className="icono is-small"
                    type="button"
                    tabIndex={index === active ? 0 : -1}
                    disabled={index === 0}
                    aria-label={`Subir ${passage.reference}`}
                    onClick={() => props.onMove(index, index - 1)}
                  >
                    <Icono name="arriba" />
                  </button>
                  <button
                    className="icono is-small"
                    type="button"
                    tabIndex={index === active ? 0 : -1}
                    disabled={index === queue.length - 1}
                    aria-label={`Bajar ${passage.reference}`}
                    onClick={() => props.onMove(index, index + 1)}
                  >
                    <Icono name="abajo" />
                  </button>
                  <button
                    className="icono is-small"
                    type="button"
                    tabIndex={index === active ? 0 : -1}
                    aria-label={`Quitar ${passage.reference}`}
                    onClick={() => props.onRemove(index)}
                  >
                    <Icono name="cerrar" />
                  </button>
                </span>
              </li>
            )
          })}
        </ol>
      )}

      <details className="historial">
        <summary>
          Historial <span className="cola-cuenta">{history.length}</span>
        </summary>
        {history.length === 0 ? (
          <p className="cola-vacia">Todavía no salió nada al aire.</p>
        ) : (
          <>
            <ol className="historial-lista">
              {history.map((entry, index) => (
                <li key={`${entry.time}-${entry.reference}-${index}`}>
                  <span className="historial-hora">{entry.time}</span>
                  <span className="historial-ref">{entry.reference}</span>
                  <span className="fila-version">{entry.version}</span>
                </li>
              ))}
            </ol>
            <button className="link" type="button" onClick={props.onClearHistory}>
              Borrar historial
            </button>
          </>
        )}
      </details>
    </>
  )

  const versionText =
    props.update.status === 'descargando'
      ? `bajando v${props.update.version} · ${props.update.percent}%`
      : props.update.status === 'listo'
        ? `v${props.update.version} lista para instalar`
        : props.appVersion
          ? `v${props.appVersion}`
          : ''

  return (
    <section
      className="cola"
      ref={sectionRef}
      aria-labelledby={titleId}
      data-colapsada={collapsed || undefined}
    >
      <p className="sr-only" role="status">
        {props.aviso}
      </p>
      {collapsed ? (
        <>
          <h2 id={titleId} className="sr-only">
            Cola
          </h2>
          <button className="cola-resumen" type="button" popoverTarget={floatId}>
            <span className="cola-resumen-nombre">Cola</span>
            <span className="cola-cuenta">{queue.length}</span>
            {next ? (
              <span className="cola-resumen-sigue">sigue {next.reference}</span>
            ) : (
              props.guardada && (
                <span className="cola-resumen-sigue">guardada {cuando(props.guardada.at)}</span>
              )
            )}
            <span className="cola-resumen-abrir">
              <Icono name="arriba" />
            </span>
          </button>
          <div className="cola-flotante" id={floatId} popover="auto">
            {header(false)}
            {body}
          </div>
        </>
      ) : (
        <>
          {header(true)}
          <div className="cola-cuerpo">{body}</div>
          <footer className="cola-pie">
            <a
              className="firma"
              href="https://github.com/JoaquimColacilli"
              target="_blank"
              rel="noreferrer"
            >
              JoaquimColacilli
            </a>
            <span className="cola-version">{versionText}</span>
          </footer>
        </>
      )}
    </section>
  )
}
