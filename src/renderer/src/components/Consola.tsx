import { useRef, useState, type RefObject } from 'react'
import type {
  AirState,
  BookInfo,
  Look,
  ObsState,
  OverlayState,
  Passage,
  SavedQueue,
  SearchResult,
  Settings,
  UpdateState,
  VersionInfo
} from '@shared/types'
import { sameReference } from '@shared/passage'
import { hourOf, type Captura } from '../lib/format'
import { shortReference } from '../lib/passage'
import Atajos from './Atajos'
import BookBrowser from './BookBrowser'
import Buscador from './Buscador'
import Cola, { type HistoryEntry, type ImportReport } from './Cola'
import Icono from './Icono'
import Monitor from './Monitor'

interface Props {
  compact: boolean
  settings: Settings
  versions: VersionInfo[]
  books: BookInfo[]
  obs: ObsState
  air: AirState
  overlay: OverlayState
  update: UpdateState
  appVersion: string
  query: string
  result: SearchResult | null
  staged: Passage | null
  shown: Passage | null
  blocked: string[] | null
  failure: string | null
  queue: Passage[]
  history: HistoryEntry[]
  guardada: SavedQueue | null
  perdidas: string[]
  avisoCola: string
  selected: number
  prevVerse: string | null
  nextVerse: string | null
  inputRef: RefObject<HTMLInputElement | null>
  look: Look
  captura: Captura | null
  pendiente: boolean
  onSobreCamara: (on: boolean) => void
  onQuery: (value: string) => void
  onSubmit: () => void
  onVersion: (version: string) => void
  onCandidate: (query: string) => void
  onAir: () => void
  onBack: () => void
  onHide: () => void
  onClear: () => void
  onSplit: () => void
  onStep: (delta: 1 | -1) => void
  onStepVerse: (delta: 1 | -1) => void
  onPick: (index: number, fromPointer: boolean) => void
  onRemove: (index: number) => void
  onMove: (from: number, to: number) => void
  onClearQueue: () => void
  onClearHistory: () => void
  onImport: (queries: string[]) => Promise<ImportReport>
  onRestore: () => void
  onDiscard: () => void
  onReloadOverlay: () => Promise<void>
  onSettings: () => void
  onFondo: () => void
}

function Aviso(props: Props): React.JSX.Element | null {
  const { obs, overlay } = props
  const [reloading, setReloading] = useState(false)
  if (obs.status !== 'conectado') {
    return (
      <div className="aviso" role="status">
        <p>
          <strong>OBS no está conectado.</strong>{' '}
          {obs.status === 'conectando'
            ? 'Conectando…'
            : 'Podés buscar igual, pero no sacar nada al aire.'}
        </p>
        <button className="btn is-small" type="button" onClick={props.onSettings}>
          Configurar
        </button>
      </div>
    )
  }
  if (overlay.clients === 0) {
    return (
      <div className="aviso is-alert" role="alert">
        <p>
          <strong>OBS no tiene cargado el overlay.</strong> Hasta que lo cargue, AL AIRE no anda.
        </p>
        <button
          className="btn is-small"
          type="button"
          disabled={reloading}
          onClick={() => {
            setReloading(true)
            void props.onReloadOverlay().finally(() => setReloading(false))
          }}
        >
          Recargar overlay
        </button>
      </div>
    )
  }
  if (obs.warning) {
    return (
      <div className="aviso" role="status">
        <p>{obs.warning}</p>
        <button className="btn is-small" type="button" onClick={props.onSettings}>
          Configurar
        </button>
      </div>
    )
  }
  return null
}

function Estado(props: Props): React.JSX.Element {
  const { air, result, staged, blocked, failure } = props
  const miss = result && !result.ok ? result : null
  const live = air.onAir ? air.passage : null
  const pending = air.onAir && staged && !sameReference(live, staged)
  const target =
    props.settings.returnMode === 'fija'
      ? props.settings.returnScene || 'la escena fija'
      : air.previousScene || 'la escena anterior'

  let message: React.ReactNode
  let actions: React.ReactNode = null
  if (miss) {
    message = (
      <>
        <strong>{miss.title}.</strong> {miss.detail}
      </>
    )
    actions = (air.onAir || props.compact ? miss.candidates.slice(0, 3) : []).map((candidate) => (
      <button
        className="chip"
        type="button"
        key={candidate.reference}
        onClick={() => props.onCandidate(candidate.query)}
      >
        {candidate.reference}
      </button>
    ))
  } else if (blocked && staged) {
    message = props.compact ? (
      <strong>{staged.reference} no entra entero.</strong>
    ) : (
      <>
        <strong>{staged.reference} no entra entero en pantalla.</strong> Partilo en {blocked.length}{' '}
        partes para sacarlo al aire.
      </>
    )
    actions = (
      <button className="chip is-accent" type="button" onClick={props.onSplit}>
        Partir en {blocked.length}
      </button>
    )
  } else if (air.notice && !air.onAir) {
    message = air.notice
  } else if (pending && staged) {
    message = (
      <>
        <strong>
          {staged.reference} · {staged.version}
        </strong>{' '}
        todavía no salió. Enter lo saca al aire.
      </>
    )
  } else if (air.onAir && live && props.compact) {
    message = (
      <>
        <strong>Al aire</strong>
        {air.since !== null && ` desde las ${hourOf(air.since)}`}. VOLVER lleva a {target}.
      </>
    )
  } else if (air.onAir && live) {
    message = (
      <>
        <strong>
          {live.reference} · {live.version}
        </strong>{' '}
        al aire{air.since !== null && ` desde las ${hourOf(air.since)}`}. VOLVER lleva a {target}.
      </>
    )
  } else if (air.onAir) {
    message = (
      <>Al aire con el texto oculto. Enter muestra la cita del buscador y VOLVER sale del aire.</>
    )
  } else if (staged) {
    message = (
      <>
        <strong>
          {staged.reference} · {staged.version}
        </strong>{' '}
        listo. Ctrl + Enter lo saca al aire.
      </>
    )
  } else if (props.compact) {
    message = <>Escribí una cita y apretá Enter.</>
  } else {
    message = <>Escribí una cita, por ejemplo jn 3 16 o salmo 23, y apretá Enter.</>
  }

  return (
    <div className="estado">
      <div className="estado-alerta" role="alert">
        {failure && (
          <p>
            <strong>No salió al aire.</strong> {failure}
          </p>
        )}
      </div>
      <div className="estado-texto" role="status" hidden={Boolean(failure)}>
        <p>{message}</p>
      </div>
      {(actions || props.result || air.onAir) && !failure && (
        <div className="estado-acciones">
          {actions}
          {props.result && (
            <button className="link" type="button" onClick={props.onClear}>
              Limpiar
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function Consola(props: Props): React.JSX.Element {
  const { compact, settings, versions, books, obs, air, overlay, staged, inputRef } = props
  const booksRef = useRef<HTMLDialogElement | null>(null)

  const openBooks = (): void => {
    const dialog = booksRef.current
    if (!dialog) return
    dialog.showModal()
    dialog.querySelector('input')?.focus()
  }

  const pickBook = (query: string): void => {
    props.onCandidate(query)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const connected = obs.status === 'conectado'
  const attached = overlay.clients > 0
  const live = air.onAir ? air.passage : null
  const repeat = air.onAir && staged !== null && sameReference(live, staged)
  const canAir = connected && attached && staged !== null && !props.blocked && !repeat

  const airSub = !connected ? (
    'Falta conectar OBS'
  ) : !attached ? (
    'Falta cargar el overlay'
  ) : props.blocked ? (
    'No entra entero'
  ) : repeat && live ? (
    `${live.reference} · ${live.version}`
  ) : staged ? (
    <>
      <span className="accion-atajo">Ctrl + Enter · </span>
      {staged.reference}
    </>
  ) : air.onAir ? (
    'Buscá otra cita'
  ) : (
    'Buscá un versículo'
  )

  const position = props.selected >= 0 ? `${props.selected + 1}/${props.queue.length}` : ''
  const rango = [props.prevVerse, props.nextVerse].some(
    (reference) => reference && shortReference(reference).includes('-')
  )
  const prevQueue = props.selected > 0 ? props.queue[props.selected - 1] : null
  const nextQueue =
    props.queue.length > 0 && props.selected < props.queue.length - 1
      ? props.queue[props.selected + 1]
      : null

  return (
    <main className="consola" data-compact={compact || undefined}>
      <h1 className="sr-only">Consola de versículos</h1>
      <div className="deck">
        <Aviso {...props} />

        <search className="buscar" aria-label="Buscar versículo">
          <Buscador
            query={props.query}
            books={books}
            inputRef={inputRef}
            placeholder="jn 3 16 · salmo 23 · 1co 13"
            onQuery={props.onQuery}
            onSubmit={props.onSubmit}
          />
          {!compact && (
            <button
              className="btn buscar-libros"
              type="button"
              aria-haspopup="dialog"
              onClick={openBooks}
            >
              <Icono name="libro" />
              <span className="buscar-libros-texto">Libros</span>
            </button>
          )}
          <select
            className="version"
            aria-label="Versión de la Biblia"
            value={settings.version}
            onChange={(event) => props.onVersion(event.target.value)}
          >
            {versions.map((version) => (
              <option key={version.id} value={version.id}>
                {version.id}
              </option>
            ))}
          </select>
        </search>

        <Estado {...props} />

        {!compact && (
          <Monitor
            air={air}
            staged={staged}
            shown={props.shown}
            result={props.result}
            blocked={Boolean(props.blocked)}
            look={props.look}
            captura={props.captura}
            fuente={settings.apariencia.fuente}
            sobreCamara={settings.apariencia.camara}
            pendiente={props.pendiente}
            onCandidate={props.onCandidate}
            onSobreCamara={props.onSobreCamara}
            onFondo={props.onFondo}
          />
        )}

        <div className="acciones">
          <button
            className="al-aire"
            type="button"
            data-live={air.onAir || undefined}
            disabled={!canAir}
            aria-describedby="al-aire-sub"
            aria-keyshortcuts="Control+Enter"
            onClick={props.onAir}
          >
            <span className="accion-nombre">
              {air.onAir && <span className="faro" aria-hidden="true"></span>}
              Al aire
            </span>
            <span className="accion-sub" id="al-aire-sub">
              {airSub}
            </span>
          </button>
          <button
            className="volver"
            type="button"
            data-live={air.onAir || undefined}
            disabled={!air.onAir}
            aria-keyshortcuts="Escape"
            onClick={props.onBack}
          >
            <span className="accion-nombre">Volver</span>
            <span className="accion-sub">Esc</span>
          </button>
        </div>

        {!compact && (
          <div className="subacciones">
            {air.onAir ? (
              <>
                <span className="subacciones-texto">
                  {air.passage
                    ? 'Enter muestra la cita del buscador'
                    : 'El texto está oculto en OBS'}
                </span>
                <button
                  className="btn is-small"
                  type="button"
                  disabled={!air.passage}
                  onClick={props.onHide}
                >
                  Ocultar texto
                </button>
              </>
            ) : (
              <>
                <span className="subacciones-texto">
                  <kbd>Enter</kbd> buscar <kbd>Ctrl</kbd>+<kbd>Enter</kbd> al aire <kbd>Esc</kbd>{' '}
                  volver
                </span>
                <Atajos />
              </>
            )}
          </div>
        )}

        <nav className="pasos" aria-label="Recorrer">
          <div
            className="pasos-grupo"
            role="group"
            aria-label="Versículo"
            data-rango={rango || undefined}
          >
            <button
              className="paso"
              type="button"
              disabled={!props.prevVerse}
              aria-label={
                props.prevVerse ? `Versículo anterior, ${props.prevVerse}` : 'Versículo anterior'
              }
              aria-keyshortcuts="Alt+ArrowLeft"
              onClick={() => props.onStepVerse(-1)}
            >
              <Icono name="izquierda" />
              <span className="paso-ref">
                {props.prevVerse ? shortReference(props.prevVerse) : '—'}
              </span>
            </button>
            <span className="pasos-nombre" aria-hidden="true">
              Versículo
            </span>
            <button
              className="paso"
              type="button"
              disabled={!props.nextVerse}
              aria-label={
                props.nextVerse ? `Versículo siguiente, ${props.nextVerse}` : 'Versículo siguiente'
              }
              aria-keyshortcuts="Alt+ArrowRight"
              onClick={() => props.onStepVerse(1)}
            >
              <span className="paso-ref">
                {props.nextVerse ? shortReference(props.nextVerse) : '—'}
              </span>
              <Icono name="derecha" />
            </button>
          </div>
          <div className="pasos-grupo" role="group" aria-label="Cola">
            <button
              className="paso"
              type="button"
              disabled={!prevQueue}
              aria-label={
                prevQueue ? `Anterior de la cola, ${prevQueue.reference}` : 'Anterior de la cola'
              }
              aria-keyshortcuts="ArrowUp"
              onClick={() => props.onStep(-1)}
            >
              <Icono name="arriba" />
            </button>
            <span className="pasos-nombre">
              Cola{position && <span className="pasos-pos"> {position}</span>}
            </span>
            <button
              className="paso"
              type="button"
              disabled={!nextQueue}
              aria-label={
                nextQueue ? `Siguiente de la cola, ${nextQueue.reference}` : 'Siguiente de la cola'
              }
              aria-keyshortcuts="ArrowDown"
              onClick={() => props.onStep(1)}
            >
              <Icono name="abajo" />
            </button>
          </div>
        </nav>
      </div>

      {!compact && (
        <Cola
          queue={props.queue}
          history={props.history}
          guardada={props.guardada}
          perdidas={props.perdidas}
          aviso={props.avisoCola}
          selected={props.selected}
          live={live}
          update={props.update}
          appVersion={props.appVersion}
          onAir={air.onAir}
          onPick={props.onPick}
          onRemove={props.onRemove}
          onMove={props.onMove}
          onClearQueue={props.onClearQueue}
          onClearHistory={props.onClearHistory}
          onImport={props.onImport}
          onRestore={props.onRestore}
          onDiscard={props.onDiscard}
        />
      )}

      <BookBrowser ref={booksRef} books={books} onPick={pickBook} />
    </main>
  )
}
