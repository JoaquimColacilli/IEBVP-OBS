import { useEffect, useId, useRef, useState } from 'react'
import { PRESETS, legible, lectura, lookOf, parseHex } from '@shared/appearance'
import type {
  Apariencia as Datos,
  CameraSource,
  ColorTexto,
  EstiloCamara,
  ObsState,
  Passage,
  Settings
} from '@shared/types'
import { useEscala } from '../lib/escala'
import { prepared } from '../lib/fit'
import { hourOf, type Captura } from '../lib/format'
import OverlayFrame from './OverlayFrame'

interface Props {
  settings: Settings
  obs: ObsState
  onAir: boolean
  pendiente: boolean
  captura: Captura | null
  muestra: Passage | null
  onSave: (patch: Partial<Settings>) => void
  onCapturar: () => Promise<string | null>
}

const TEXTOS: { valor: ColorTexto; nombre: string }[] = [
  { valor: 'auto', nombre: 'Automático' },
  { valor: 'oscuro', nombre: 'Oscuro' },
  { valor: 'claro', nombre: 'Claro' }
]

const ESTILOS: { valor: EstiloCamara; nombre: string; detalle: string }[] = [
  {
    valor: 'franja',
    nombre: 'Franja',
    detalle:
      'Una banda abajo que deja ver al predicador. Los pasajes de más de tres líneas se parten.'
  },
  {
    valor: 'velo',
    nombre: 'Velo',
    detalle: 'Toda la pantalla, con la cámara atenuada detrás.'
  }
]

function proporcion(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}:1`
}

function useAlSoltar(onCommit: (value: string) => void): React.RefObject<HTMLInputElement | null> {
  const ref = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const commit = (): void => onCommit(node.value)
    node.addEventListener('change', commit)
    return () => node.removeEventListener('change', commit)
  }, [onCommit])
  return ref
}

interface VistaProps {
  titulo: string
  apariencia: Datos
  passage: Passage | null
  captura: Captura | null
}

function Vista(props: VistaProps): React.JSX.Element {
  const [ref, scale] = useEscala<HTMLDivElement>()
  const look = lookOf(props.apariencia)
  const passage = props.passage ? prepared(props.passage, look.comp) : null
  const camara = look.comp !== 'pantalla'
  return (
    <figure className="vista">
      <div
        className="monitor-pantalla"
        data-comp={look.comp}
        ref={ref}
        style={{ '--escala': scale } as React.CSSProperties}
      >
        {camara &&
          (props.captura ? (
            <img className="monitor-camara" src={props.captura.url} alt="" />
          ) : (
            <span className="monitor-camara is-vacia" aria-hidden="true"></span>
          ))}
        <OverlayFrame passage={passage} visible={Boolean(passage)} look={look} />
      </div>
      <figcaption className="vista-titulo">{props.titulo}</figcaption>
    </figure>
  )
}

export default function Apariencia(props: Props): React.JSX.Element {
  const { settings, obs, onCapturar } = props
  const guardada = settings.apariencia
  const base = useId()
  const id = (name: string): string => `${base}-${name}`
  const [draft, setDraft] = useState<Datos | null>(null)
  const [fuentes, setFuentes] = useState<CameraSource[]>([])
  const [rechazo, setRechazo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [ejemplo, setEjemplo] = useState<Passage | null>(null)
  const pedida = useRef(false)

  const actual = draft ?? guardada
  const info = lectura(actual)
  const connected = obs.status === 'conectado'
  const puedeCapturar = connected && Boolean(guardada.fuente) && !props.onAir
  const muestra = props.muestra ?? ejemplo
  const escenas = fuentes.filter((fuente) => fuente.kind === 'escena')
  const entradas = fuentes.filter((fuente) => fuente.kind === 'entrada')
  const listada = fuentes.some((fuente) => fuente.name === guardada.fuente)
  const preset = PRESETS.find((item) => item.color === actual.fondo)

  useEffect(() => {
    if (!connected) return
    let vivo = true
    window.versiculos.obs.cameraSources().then(
      (lista) => {
        if (vivo) setFuentes(lista)
      },
      () => undefined
    )
    return () => {
      vivo = false
    }
  }, [connected, obs.scenes, settings.sceneName])

  useEffect(() => {
    if (props.muestra) return
    let vivo = true
    void window.versiculos.bible.search('Juan 3:16', settings.version).then((found) => {
      if (vivo && found.ok) setEjemplo(found.passage)
    })
    return () => {
      vivo = false
    }
  }, [props.muestra, settings.version])

  useEffect(() => {
    if (pedida.current || !puedeCapturar) return
    pedida.current = true
    void onCapturar().then(setAviso)
  }, [onCapturar, puedeCapturar])

  const guardar = (patch: Partial<Datos>): void => {
    setDraft(null)
    props.onSave({ apariencia: { ...guardada, ...patch } })
  }

  const colorRef = useAlSoltar((value) => {
    const color = value.toUpperCase()
    const rgb = parseHex(color)
    if (!rgb) return
    if (!legible(rgb)) {
      setDraft(null)
      setRechazo(
        `Con ${color} ningún color de texto llega a 4,5:1. Probá uno más claro o más oscuro.`
      )
      return
    }
    setRechazo(null)
    guardar({ fondo: color })
  })

  const opacidadRef = useAlSoltar((value) => guardar({ opacidad: Number(value) }))

  return (
    <section className="tarjeta" aria-labelledby={id('titulo')}>
      <h2 id={id('titulo')}>Apariencia del versículo</h2>
      <p className="tarjeta-ayuda">
        Así sale en el stream. El texto queda siempre con 4,5:1 de contraste o más, aunque detrás
        haya una imagen muy clara o muy oscura.
      </p>

      <div className="vistas">
        <Vista
          titulo="A pantalla completa"
          apariencia={{ ...actual, camara: false }}
          passage={muestra}
          captura={null}
        />
        {actual.fuente && (
          <Vista
            titulo={`Sobre la cámara · ${actual.estilo === 'franja' ? 'franja' : 'velo'}`}
            apariencia={{ ...actual, camara: true }}
            passage={muestra}
            captura={props.captura}
          />
        )}
      </div>

      <fieldset className="grupo">
        <legend className="grupo-titulo">Fondo</legend>
        <div className="muestras">
          {PRESETS.map((item) => (
            <label className="muestra" key={item.id}>
              <input
                type="radio"
                name={id('fondo')}
                checked={actual.fondo === item.color}
                onChange={() => {
                  setRechazo(null)
                  guardar({ fondo: item.color })
                }}
              />
              <span className="muestra-color" style={{ background: item.color }}></span>
              <span className="muestra-nombre">{item.nombre}</span>
            </label>
          ))}
          <label className="muestra">
            <input
              ref={colorRef}
              type="color"
              value={actual.fondo.toLowerCase()}
              aria-describedby={rechazo ? id('rechazo') : undefined}
              onChange={(event) =>
                setDraft({ ...guardada, fondo: event.target.value.toUpperCase() })
              }
            />
            <span className="muestra-nombre">{preset ? 'Otro' : actual.fondo}</span>
          </label>
        </div>
        {rechazo && (
          <p className="campo-error" id={id('rechazo')} role="alert">
            {rechazo}
          </p>
        )}
      </fieldset>

      <fieldset className="grupo">
        <legend className="grupo-titulo">Color del texto</legend>
        <div className="elecciones">
          {TEXTOS.map((texto) => {
            const opcion = texto.valor === 'auto' ? null : info.opciones[texto.valor]
            const posible = !opcion || opcion.minima !== null
            return (
              <label className="eleccion" key={texto.valor}>
                <input
                  type="radio"
                  name={id('texto')}
                  checked={actual.texto === texto.valor}
                  disabled={!posible}
                  onChange={() => guardar({ texto: texto.valor })}
                />
                <span>
                  {texto.nombre}
                  <span className="eleccion-dato">
                    {opcion
                      ? posible
                        ? proporcion(opcion.contraste)
                        : `${proporcion(opcion.contraste)}, no llega`
                      : info.tinta === 'oscuro'
                        ? 'oscuro'
                        : 'claro'}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
        <p className="tarjeta-ayuda">
          Contraste del texto: {proporcion(info.pantalla)} a pantalla completa
          {actual.fuente && `, ${proporcion(info.camara)} sobre la cámara en el peor caso`}.
        </p>
      </fieldset>

      <fieldset className="grupo">
        <legend className="grupo-titulo">Sobre la cámara</legend>
        <p className="tarjeta-ayuda">
          Pone una escena o una cámara de OBS detrás del versículo. La app la agrega abajo de todo
          en la escena «{settings.sceneName}» y solo la prende cuando elegís <strong>Cámara</strong>{' '}
          junto a la vista previa.
        </p>
        <div className="campos">
          <div className="campo">
            <label htmlFor={id('fuente')}>Fuente de la cámara</label>
            <select
              id={id('fuente')}
              value={guardada.fuente}
              disabled={!connected && !guardada.fuente}
              onChange={(event) =>
                guardar({
                  fuente: event.target.value,
                  camara: event.target.value ? guardada.camara : false
                })
              }
            >
              <option value="">Ninguna</option>
              {guardada.fuente && !listada && (
                <option value={guardada.fuente}>{guardada.fuente}</option>
              )}
              {escenas.length > 0 && (
                <optgroup label="Escenas">
                  {escenas.map((fuente) => (
                    <option key={`e-${fuente.name}`} value={fuente.name}>
                      {fuente.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {entradas.length > 0 && (
                <optgroup label="Cámaras y videos">
                  {entradas.map((fuente) => (
                    <option key={`d-${fuente.name}`} value={fuente.name}>
                      {fuente.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={id('opacidad')}>
              Opacidad del fondo{' '}
              <output htmlFor={id('opacidad')}>{`${actual.opacidad}\u00a0%`}</output>
            </label>
            <input
              ref={opacidadRef}
              id={id('opacidad')}
              className="rango"
              type="range"
              min={info.minima}
              max={100}
              step={1}
              value={Math.max(actual.opacidad, info.minima)}
              aria-describedby={id('opacidad-ayuda')}
              onChange={(event) => setDraft({ ...guardada, opacidad: Number(event.target.value) })}
            />
            <p className="campo-ayuda" id={id('opacidad-ayuda')}>
              {`Con este fondo, el mínimo es ${info.minima}\u00a0%.`}
            </p>
          </div>
        </div>
        <div
          className="opciones opciones-par"
          role="radiogroup"
          aria-label="Cómo se ve sobre la cámara"
        >
          {ESTILOS.map((estilo) => (
            <label className="opcion" key={estilo.valor}>
              <input
                type="radio"
                name={id('estilo')}
                checked={actual.estilo === estilo.valor}
                onChange={() => guardar({ estilo: estilo.valor })}
              />
              <span>
                <span className="opcion-titulo">{estilo.nombre}</span>
                <span className="opcion-detalle">{estilo.detalle}</span>
              </span>
            </label>
          ))}
        </div>
        <label className="interruptor">
          <input
            type="checkbox"
            role="switch"
            checked={guardada.camara}
            disabled={!guardada.fuente}
            onChange={(event) => guardar({ camara: event.target.checked })}
          />
          Mostrar el versículo sobre la cámara
        </label>
        {props.pendiente && (
          <p className="campo-error" role="status">
            {`El cambio se aplica cuando el versículo salga del aire y OBS deje la escena «${settings.sceneName}».`}
          </p>
        )}
        <div className="fila-acciones">
          <button
            className="btn"
            type="button"
            disabled={!puedeCapturar}
            onClick={() => void onCapturar().then(setAviso)}
          >
            Actualizar imagen
          </button>
          <p className="tarjeta-ayuda">
            {props.captura
              ? `Imagen de la cámara de las ${hourOf(props.captura.at)}.`
              : 'Sin imagen de la cámara todavía.'}
            {props.onAir && ' Se actualiza fuera del aire.'}
          </p>
          {aviso && (
            <p className="campo-error" role="alert">
              {aviso}
            </p>
          )}
        </div>
      </fieldset>
    </section>
  )
}
