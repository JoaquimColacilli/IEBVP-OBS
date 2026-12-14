import type { AirState, ObsState, UpdateState } from '@shared/types'
import Brand from './Brand'
import Icono from './Icono'
import { clock } from '../lib/format'

interface Props {
  obs: ObsState
  air: AirState
  update: UpdateState
  elapsed: number
  compact?: boolean
  onSettings?: () => void
  onInstall: () => void
  onCompact?: () => void
}

export default function Titlebar(props: Props): React.JSX.Element {
  const { obs, air, update, elapsed, compact = false } = props
  const estado = obs.status === 'conectado' ? 'ok' : obs.status === 'conectando' ? 'espera' : 'off'
  const largo =
    estado === 'ok' ? 'OBS conectado' : estado === 'espera' ? 'Conectando a OBS' : 'Sin OBS'
  const corto = estado === 'ok' ? 'OBS' : estado === 'espera' ? 'OBS…' : 'Sin OBS'

  return (
    <header className="barra" data-compact={compact || undefined}>
      <Brand />
      <p className="barra-obs" data-estado={estado}>
        <span className="punto" aria-hidden="true"></span>
        <span className="barra-largo">{largo}</span>
        <span className="barra-corto" aria-hidden="true">
          {corto}
        </span>
      </p>
      {air.onAir && (
        <p className="barra-aire">
          <span className="faro" aria-hidden="true"></span>
          <span className="barra-aire-texto">Al aire</span>
          {air.passage && <span className="barra-aire-ref">{air.passage.reference}</span>}
          <time className="barra-reloj">{clock(elapsed)}</time>
        </p>
      )}
      <span className="barra-espacio"></span>
      {update.status === 'listo' && (
        <button className="barra-boton is-update" type="button" onClick={props.onInstall}>
          Instalar v{update.version}
        </button>
      )}
      {props.onSettings && !compact && (
        <button
          className="barra-boton"
          type="button"
          aria-label="Configuración"
          onClick={props.onSettings}
        >
          <Icono name="engranaje" />
          <span className="barra-largo">Configuración</span>
        </button>
      )}
      {props.onCompact && (
        <button
          className="barra-boton"
          type="button"
          aria-label="Ventana compacta"
          aria-pressed={compact}
          onClick={props.onCompact}
        >
          <Icono name={compact ? 'ampliar' : 'compacta'} />
          <span className="barra-largo">Compacta</span>
        </button>
      )}
      <div className="ventana">
        <button
          className="ventana-boton"
          type="button"
          aria-label="Minimizar"
          onClick={() => void window.versiculos.window.minimize()}
        >
          <Icono name="minimizar" />
        </button>
        {!compact && (
          <button
            className="ventana-boton"
            type="button"
            aria-label="Maximizar"
            onClick={() => void window.versiculos.window.maximize()}
          >
            <Icono name="maximizar" />
          </button>
        )}
        <button
          className="ventana-boton is-cerrar"
          type="button"
          aria-label="Cerrar"
          onClick={() => void window.versiculos.window.close()}
        >
          <Icono name="cerrar" />
        </button>
      </div>
    </header>
  )
}
