import type { AirState, Look, Passage, SearchResult } from '@shared/types'
import { sameReference } from '@shared/passage'
import { useEscala } from '../lib/escala'
import type { Captura } from '../lib/format'
import OverlayFrame from './OverlayFrame'

interface Props {
  air: AirState
  staged: Passage | null
  shown: Passage | null
  result: SearchResult | null
  blocked: boolean
  look: Look
  captura: Captura | null
  fuente: string
  sobreCamara: boolean
  pendiente: boolean
  onCandidate: (query: string) => void
  onSobreCamara: (on: boolean) => void
}

type Estado = 'aire' | 'oculto' | 'pendiente' | 'bloqueado' | 'previa' | 'reposo'

const LABELS: Record<Estado, string> = {
  aire: 'Al aire',
  oculto: 'Al aire · texto oculto',
  pendiente: 'Sin emitir',
  bloqueado: 'No entra entero',
  previa: 'Vista previa',
  reposo: 'Nada al aire'
}

export default function Monitor(props: Props): React.JSX.Element {
  const { air, staged, shown, result, blocked, look } = props
  const [screenRef, scale] = useEscala<HTMLDivElement>()

  const live = air.onAir ? air.passage : null
  const miss = !air.onAir && result && !result.ok ? result : null
  const estado: Estado = blocked
    ? 'bloqueado'
    : air.onAir
      ? !live
        ? 'oculto'
        : staged && !sameReference(live, staged)
          ? 'pendiente'
          : 'aire'
      : shown
        ? 'previa'
        : 'reposo'
  const framed = estado === 'oculto' ? null : shown
  const camara = look.comp !== 'pantalla'

  return (
    <figure className="monitor" data-estado={estado} data-comp={look.comp}>
      <figcaption className="monitor-barra">
        <span className="monitor-tag">
          {(estado === 'aire' || estado === 'oculto') && (
            <span className="faro" aria-hidden="true"></span>
          )}
          {LABELS[estado]}
        </span>
        {framed && (
          <span className="monitor-ref">
            {framed.reference} · {framed.version}
          </span>
        )}
        {props.fuente && (
          <span className="monitor-comp">
            {props.pendiente && (
              <span className="monitor-pendiente" role="status">
                al volver
              </span>
            )}
            <span className="segmentos" role="group" aria-label="Composición del versículo">
              <button
                className="segmento"
                type="button"
                aria-pressed={!props.sobreCamara}
                onClick={() => props.onSobreCamara(false)}
              >
                Pantalla
              </button>
              <button
                className="segmento"
                type="button"
                aria-pressed={props.sobreCamara}
                onClick={() => props.onSobreCamara(true)}
              >
                Cámara
              </button>
            </span>
          </span>
        )}
      </figcaption>
      <div
        className="monitor-pantalla"
        ref={screenRef}
        style={{ '--escala': scale } as React.CSSProperties}
      >
        {camara &&
          (props.captura ? (
            <img className="monitor-camara" src={props.captura.url} alt="" />
          ) : (
            <span className="monitor-camara is-vacia" aria-hidden="true"></span>
          ))}
        {miss ? (
          <div className="monitor-error">
            <h2>{miss.title}</h2>
            <p>{miss.detail}</p>
            {miss.candidates.length > 0 && (
              <ul className="chips" aria-label="Quizás quisiste decir">
                {miss.candidates.map((candidate) => (
                  <li key={candidate.reference}>
                    <button
                      className="chip"
                      type="button"
                      onClick={() => props.onCandidate(candidate.query)}
                    >
                      {candidate.reference}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="monitor-formatos">Entiende: jn 3 16 · Juan 3:16-18 · salmo 23 · 1co 13</p>
          </div>
        ) : (
          <OverlayFrame passage={framed} visible={Boolean(framed)} look={look} />
        )}
      </div>
    </figure>
  )
}
