import { useEffect, useRef, useState, type RefObject } from 'react'
import type {
  AirState,
  BookInfo,
  ObsState,
  OverlayState,
  SearchResult,
  Settings,
  VersionInfo
} from '@shared/types'
import { hourOf } from '../lib/format'
import { chapterVerses } from '../lib/passage'
import BookBrowser from './BookBrowser'
import Buscador from './Buscador'
import OverlayFrame from './OverlayFrame'

const PREVIEW_MAX = 614
const STAGE_GAP = 12

interface Props {
  settings: Settings
  versions: VersionInfo[]
  books: BookInfo[]
  obs: ObsState
  air: AirState
  overlay: OverlayState
  query: string
  result: SearchResult | null
  blocked: string[] | null
  inputRef: RefObject<HTMLInputElement | null>
  canPrev: boolean
  canNext: boolean
  showNav: boolean
  prevQueue: string | null
  nextQueue: string | null
  prevVerse: string | null
  nextVerse: string | null
  onQuery: (value: string) => void
  onSubmit: () => void
  onVersion: (version: string) => void
  onAir: () => void
  onBack: () => void
  onPrev: () => void
  onNext: () => void
  onPrevVerse: () => void
  onNextVerse: () => void
  onClear: () => void
  onSettings: () => void
  onCandidate: (query: string) => void
  onSplit: () => void
}

export default function Principal(props: Props): React.JSX.Element {
  const { settings, versions, books, obs, air, overlay, query, result, inputRef } = props
  const [reloading, setReloading] = useState(false)
  const [browsing, setBrowsing] = useState(false)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const captionRef = useRef<HTMLDivElement | null>(null)
  const stepperRef = useRef<HTMLDivElement | null>(null)
  const [previewWidth, setPreviewWidth] = useState(PREVIEW_MAX)

  const connected = obs.status === 'conectado'
  const attached = overlay.clients > 0
  const passage = air.onAir ? air.passage : result?.ok ? result.passage : null
  const miss = !air.onAir && result && !result.ok ? result : null
  const blocked = props.blocked
  const canAir = connected && attached && Boolean(result?.ok) && !blocked
  const stepping = !miss && Boolean(passage) && Boolean(props.prevVerse || props.nextVerse)
  const total = passage ? chapterVerses(books, passage) : 0

  useEffect(() => {
    const node = stageRef.current
    if (!node) return
    const measure = (): void => {
      const box = node.getBoundingClientRect()
      const stacked = [captionRef.current?.offsetHeight ?? 0, stepperRef.current?.offsetHeight ?? 0]
      const used = stacked.reduce((sum, height) => sum + (height ? height + STAGE_GAP : 0), 0)
      const free = Math.max(0, box.height - used)
      const next = Math.max(0, Math.min(PREVIEW_MAX, box.width, free * (16 / 9)))
      setPreviewWidth((current) => (Math.abs(current - next) < 0.5 ? current : next))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    measure()
    return () => observer.disconnect()
  }, [stepping])

  const previewStyle = {
    width: `${previewWidth}px`,
    '--preview-scale': `${previewWidth / 1920}`
  } as React.CSSProperties

  const airSub = air.onAir
    ? air.passage
      ? `${air.passage.reference} · ${air.passage.version}`
      : 'Pantalla limpia'
    : !connected
      ? 'Requiere OBS'
      : !attached
        ? 'Overlay sin conectar'
        : !result?.ok
          ? miss
            ? 'Sin versículo'
            : 'Buscá un versículo'
          : blocked
            ? 'No entra entero'
            : 'Ctrl + Enter'

  const caption = air.onAir ? (
    <>
      Escena <strong>{settings.sceneName}</strong> activa en OBS.
    </>
  ) : !connected ? (
    <>La escena del versículo se emite solo con OBS conectado.</>
  ) : result?.ok ? (
    <>Así se va a ver en el stream, a escala.</>
  ) : (
    <>
      Escena <strong>{settings.sceneName}</strong> lista. Nada al aire.
    </>
  )

  return (
    <main className="main">
      {!connected && (
        <div className="banner">
          <strong>Sin conexión a OBS.</strong>
          <span className="said">Podés buscar versículos, pero no sacarlos al aire.</span>
          <span className="spacer"></span>
          <button className="btn is-primary" type="button" onClick={props.onSettings}>
            Abrir configuración
          </button>
        </div>
      )}

      {connected && !attached && (
        <div className="banner" role="alert">
          <strong>El overlay no está conectado en OBS.</strong>
          <span className="said">AL AIRE queda bloqueado para no emitir una escena vacía.</span>
          <span className="spacer"></span>
          <button
            className="btn"
            type="button"
            disabled={reloading}
            onClick={() => {
              setReloading(true)
              void window.versiculos.obs.reloadOverlay().finally(() => setReloading(false))
            }}
          >
            Recargar overlay
          </button>
        </div>
      )}

      {connected && attached && obs.warning && (
        <div className="banner" role="status">
          <span>{obs.warning}</span>
        </div>
      )}

      <div className="search">
        <Buscador
          query={query}
          books={books}
          inputRef={inputRef}
          placeholder="Buscá una referencia — jn 3 16"
          onQuery={props.onQuery}
          onSubmit={props.onSubmit}
        />
        <button
          className={browsing ? 'ver is-on' : 'ver'}
          type="button"
          title="Ver todos los libros"
          onClick={() => setBrowsing((open) => !open)}
        >
          Libros
        </button>
        <select
          className="ver"
          value={settings.version}
          onChange={(event) => props.onVersion(event.target.value)}
        >
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              {version.id}
            </option>
          ))}
        </select>
      </div>

      <div className="resolved">
        {air.onAir && air.passage ? (
          <>
            <span className="chip">
              {air.passage.reference} · {air.passage.version}
            </span>
            {air.since !== null && (
              <span className="said">Al aire desde las {hourOf(air.since)}.</span>
            )}
          </>
        ) : air.onAir ? (
          <span>Pantalla limpia al aire, sin versículo.</span>
        ) : result?.ok ? (
          <>
            <span className="chip">
              {result.passage.reference} · {result.passage.version}
            </span>
            <span className="said">Listo para emitir.</span>
          </>
        ) : miss ? (
          <span>Sin coincidencias para esa referencia.</span>
        ) : air.notice ? (
          <span role="status">{air.notice}</span>
        ) : (
          <span>Escribí una referencia y presioná Enter.</span>
        )}
        <span className="spacer"></span>
        {(result || air.onAir) && (
          <button className="link" type="button" onClick={props.onClear}>
            {air.onAir ? 'Limpiar pantalla' : 'Limpiar preview'}
          </button>
        )}
      </div>

      {blocked && (
        <div className="banner" role="alert">
          <strong>No entra entero en pantalla.</strong>
          <span>
            Para emitirlo hay que partirlo en {blocked.length}: {blocked.slice(0, 3).join(' · ')}
            {blocked.length > 3 ? ' …' : ''}
          </span>
          <span className="spacer"></span>
          <button className="btn" type="button" onClick={props.onSplit}>
            Partir en {blocked.length}
          </button>
        </div>
      )}

      <div className="stage" ref={stageRef}>
        {browsing && (
          <BookBrowser
            books={books}
            onPick={(text) => props.onCandidate(text)}
            onClose={() => setBrowsing(false)}
          />
        )}
        {miss ? (
          <div className="panel">
            <h2>{miss.title}</h2>
            <p>{miss.detail}</p>
            {miss.candidates.length > 0 && (
              <div className="row">
                {miss.candidates.map((candidate) => (
                  <span
                    className="chip is-quiet"
                    key={candidate.reference}
                    onClick={() => props.onCandidate(candidate.query)}
                  >
                    {candidate.reference}
                  </span>
                ))}
              </div>
            )}
            <div className="fmt">
              Formatos que entiende: jn 3 16 · Juan 3:16-18 · salmo 23 · 1co 13
            </div>
          </div>
        ) : (
          <>
            <div className={air.onAir ? 'preview is-live' : 'preview'} style={previewStyle}>
              <span className={air.onAir ? 'tag is-live' : 'tag'}>
                {air.onAir ? 'Al aire' : passage ? 'Preview' : 'Preview · reposo'}
              </span>
              {props.showNav && (
                <>
                  <div className="navwrap is-prev">
                    {props.prevQueue && <span className="navtip">{props.prevQueue}</span>}
                    <button
                      className={air.onAir ? 'nav is-live' : 'nav'}
                      type="button"
                      disabled={!props.canPrev}
                      title={
                        props.prevQueue
                          ? `Anterior de la cola: ${props.prevQueue}`
                          : 'Anterior de la cola'
                      }
                      onClick={props.onPrev}
                    >
                      &#8249;
                    </button>
                  </div>
                  <div className="navwrap is-next">
                    {props.nextQueue && <span className="navtip">{props.nextQueue}</span>}
                    <button
                      className={air.onAir ? 'nav is-live' : 'nav'}
                      type="button"
                      disabled={!props.canNext}
                      title={
                        props.nextQueue
                          ? `Siguiente de la cola: ${props.nextQueue}`
                          : 'Siguiente de la cola'
                      }
                      onClick={props.onNext}
                    >
                      &#8250;
                    </button>
                  </div>
                </>
              )}
              <OverlayFrame passage={passage} visible={Boolean(passage)} />
            </div>
            {stepping && passage && (
              <div className="stepper" ref={stepperRef} style={{ width: `${previewWidth}px` }}>
                <button
                  className="vstep"
                  type="button"
                  disabled={!props.prevVerse}
                  title={
                    props.prevVerse
                      ? `Versículo anterior: ${props.prevVerse} (Alt + ←)`
                      : 'Ya estás en el principio del capítulo'
                  }
                  onClick={props.onPrevVerse}
                >
                  <span className="vstep-ref">{props.prevVerse ?? 'Principio del capítulo'}</span>
                  <span className="vstep-go">&#8249;</span>
                </button>
                <span className="stepper-mid">
                  {passage.book} {passage.chapter} · {total} versículos
                </span>
                <button
                  className="vstep is-next"
                  type="button"
                  disabled={!props.nextVerse}
                  title={
                    props.nextVerse
                      ? `Versículo siguiente: ${props.nextVerse} (Alt + →)`
                      : 'Ya estás en el final del capítulo'
                  }
                  onClick={props.onNextVerse}
                >
                  <span className="vstep-ref">{props.nextVerse ?? 'Final del capítulo'}</span>
                  <span className="vstep-go">&#8250;</span>
                </button>
              </div>
            )}
            <div className="caption" ref={captionRef}>
              {caption}
            </div>
          </>
        )}
      </div>

      <div className="actions">
        <button
          className={air.onAir ? 'air is-live' : 'air'}
          type="button"
          disabled={!canAir}
          onClick={props.onAir}
        >
          <span className="lbl">
            {air.onAir && <span className="beacon"></span>}
            Al aire
          </span>
          <span className="sub">{airSub}</span>
        </button>
        <button
          className={air.onAir ? 'back is-primary' : 'back'}
          type="button"
          disabled={!air.onAir}
          onClick={props.onBack}
        >
          <span className="lbl">Volver</span>
          <span className="sub">Esc</span>
        </button>
      </div>

      <div className="hints">
        <span className="hint">
          <span className="kbd">Enter</span> buscar
        </span>
        <span className="hint">
          <span className="kbd">Ctrl</span>
          <span className="kbd">Enter</span> al aire
        </span>
        <span className="hint">
          <span className="kbd">Esc</span> volver
        </span>
        <span className="hint">
          <span className="kbd">Ctrl</span>
          <span className="kbd">F</span> buscador
        </span>
        <span className="hint">
          <span className="kbd">Alt</span>
          <span className="kbd">&#8592;&#8594;</span> versículo
        </span>
      </div>
    </main>
  )
}
