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
import Icono from './Icono'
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
  onClose: () => void
}

const TEXTOS: { valor: ColorTexto; nombre: string }[] = [
  { valor: 'auto', nombre: 'Automática' },
  { valor: 'oscuro', nombre: 'Oscura' },
  { valor: 'claro', nombre: 'Clara' }
]

const ESTILOS: { valor: EstiloCamara; nombre: string; detalle: string }[] = [
  {
    valor: 'franja',
    nombre: 'Franja',
    detalle: 'Una banda abajo, y al predicador se lo sigue viendo. Los pasajes largos se parten.'
  },
  {
    valor: 'velo',
    nombre: 'Velo',
    detalle: 'Ocupa toda la pantalla y la cámara queda de fondo, más tenue.'
  }
]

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

function CamaraEjemplo(): React.JSX.Element {
  const luz = `luz-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg
      className="monitor-camara camara-ejemplo"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={luz} cx="50%" cy="28%" r="62%">
          <stop offset="0" className="camara-ejemplo-luz" />
          <stop offset="1" className="camara-ejemplo-sombra" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${luz})`} />
      <rect className="camara-ejemplo-piso" y="140" width="320" height="40" />
      <circle className="camara-ejemplo-persona" cx="160" cy="58" r="16" />
      <path className="camara-ejemplo-persona" d="M124 136c0-26 16-43 36-43s36 17 36 43Z" />
      <path className="camara-ejemplo-atril" d="M136 114h48l-5 52h-38Z" />
      <rect className="camara-ejemplo-atril" x="130" y="108" width="60" height="8" rx="2" />
    </svg>
  )
}

interface VistaProps {
  titulo: string
  detalle?: string
  elegida: boolean
  apariencia: Datos
  passage: Passage | null
  captura: Captura | null
  ejemplo: boolean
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
          ) : props.ejemplo ? (
            <CamaraEjemplo />
          ) : (
            <span className="monitor-camara is-vacia" aria-hidden="true"></span>
          ))}
        <OverlayFrame passage={passage} visible={Boolean(passage)} look={look} />
      </div>
      <figcaption className="vista-titulo">
        <span>
          {props.titulo}
          {props.detalle && <span className="vista-detalle"> · {props.detalle}</span>}
        </span>
        {props.elegida && <span className="vista-elegida">Elegida</span>}
      </figcaption>
    </figure>
  )
}

export default function Apariencia(props: Props): React.JSX.Element {
  const { settings, obs, onCapturar } = props
  const guardada = settings.apariencia
  const base = useId()
  const id = (name: string): string => `${base}-${name}`
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const [draft, setDraft] = useState<Datos | null>(null)
  const [fuentes, setFuentes] = useState<CameraSource[]>([])
  const [rechazo, setRechazo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [ejemplo, setEjemplo] = useState<Passage | null>(null)
  const capturada = useRef<string | null>(null)

  const actual = draft ?? guardada
  const info = lectura(actual)
  const connected = obs.status === 'conectado'
  const puedeCapturar = connected && Boolean(guardada.fuente) && !props.onAir
  const muestra = props.muestra ?? ejemplo
  const escenas = fuentes.filter((fuente) => fuente.kind === 'escena')
  const entradas = fuentes.filter((fuente) => fuente.kind === 'entrada')
  const listada = fuentes.some((fuente) => fuente.name === guardada.fuente)
  const preset = PRESETS.find((item) => item.color === actual.fondo)
  const sobreCamara = guardada.camara && Boolean(guardada.fuente)
  const imagen = guardada.fuente ? props.captura : null
  const estilo = actual.estilo === 'franja' ? 'franja' : 'velo'

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    const primero =
      dialog.querySelector<HTMLInputElement>('.muestras input:checked') ??
      dialog.querySelector<HTMLInputElement>('.muestras input')
    primero?.focus()
  }, [])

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
    if (!puedeCapturar || capturada.current === guardada.fuente) return
    capturada.current = guardada.fuente
    void onCapturar().then(setAviso)
  }, [guardada.fuente, onCapturar, puedeCapturar])

  const cerrar = (): void => dialogRef.current?.close()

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
        'Con ese color la letra no se leería bien, ni clara ni oscura. Probá uno más claro o más oscuro.'
      )
      return
    }
    setRechazo(null)
    guardar({ fondo: color })
  })

  const opacidadRef = useAlSoltar((value) => guardar({ opacidad: Number(value) }))

  return (
    <dialog
      className="fondo"
      ref={dialogRef}
      aria-labelledby={id('titulo')}
      aria-describedby={id('bajada')}
      onClose={props.onClose}
    >
      <header className="fondo-cabecera">
        <div>
          <h1 id={id('titulo')}>Fondo y cámara</h1>
          <p id={id('bajada')}>
            Así se ve el versículo en la transmisión. Lo que cambies se guarda solo.
          </p>
        </div>
        <button className="icono" type="button" aria-label="Cerrar" onClick={cerrar}>
          <Icono name="cerrar" />
        </button>
      </header>

      <div className="vistas">
        <Vista
          titulo="Pantalla completa"
          elegida={!sobreCamara}
          apariencia={{ ...actual, camara: false }}
          passage={muestra}
          captura={null}
          ejemplo={false}
        />
        <Vista
          titulo="Sobre la cámara"
          detalle={imagen ? estilo : 'ejemplo'}
          elegida={sobreCamara}
          apariencia={{ ...actual, camara: true, fuente: actual.fuente || 'ejemplo' }}
          passage={muestra}
          captura={imagen}
          ejemplo={!imagen}
        />
      </div>

      <div className="fondo-cuerpo">
        {props.onAir && (
          <p className="fondo-aire" role="status">
            <span className="faro" aria-hidden="true"></span>
            Estás al aire. Los colores que elijas se ven en vivo, con un fundido suave.
          </p>
        )}

        <fieldset className="grupo">
          <legend className="grupo-titulo">Color de fondo</legend>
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
            <label className="muestra" data-propio={preset ? undefined : ''}>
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
          <legend className="grupo-titulo">Color de la letra</legend>
          <div className="elecciones">
            {TEXTOS.map((texto) => {
              const posible = texto.valor === 'auto' || info.opciones[texto.valor].minima !== null
              const dato =
                texto.valor === 'auto'
                  ? info.tinta === 'oscuro'
                    ? 'ahora va oscura'
                    : 'ahora va clara'
                  : posible
                    ? null
                    : 'no se lee con este fondo'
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
                    {dato && <span className="eleccion-dato">{dato}</span>}
                  </span>
                </label>
              )
            })}
          </div>
          <p className="tarjeta-ayuda">
            La app no te deja elegir una combinación que no se lea bien en un celular.
          </p>
        </fieldset>

        <section className="grupo" aria-labelledby={id('camara')}>
          <h2 className="grupo-titulo" id={id('camara')}>
            La cámara atrás del versículo
          </h2>
          <p className="tarjeta-ayuda">
            Podés poner la cámara, o cualquier escena de OBS, atrás del versículo. Se configura una
            sola vez, en cuatro pasos.
          </p>
          <ol className="instrucciones">
            <li className="instruccion">
              <label className="instruccion-titulo" htmlFor={id('fuente')}>
                Elegí qué va atrás
              </label>
              <select
                id={id('fuente')}
                value={guardada.fuente}
                disabled={!connected && !guardada.fuente}
                aria-describedby={id('fuente-ayuda')}
                onChange={(event) =>
                  guardar({
                    fuente: event.target.value,
                    camara: event.target.value ? guardada.camara : false
                  })
                }
              >
                <option value="">Nada</option>
                {guardada.fuente && !listada && (
                  <option value={guardada.fuente}>{guardada.fuente}</option>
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
                {escenas.length > 0 && (
                  <optgroup label="Escenas">
                    {escenas.map((fuente) => (
                      <option key={`e-${fuente.name}`} value={fuente.name}>
                        {fuente.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <p className="campo-ayuda" id={id('fuente-ayuda')}>
                {connected
                  ? 'Si tu cámara no aparece, agregala primero en OBS, en cualquier escena.'
                  : 'Conectá OBS para ver tus cámaras y escenas.'}
              </p>
            </li>
            <li className="instruccion">
              <fieldset>
                <legend className="instruccion-titulo">Elegí cómo se ve</legend>
                <div className="opciones opciones-par">
                  {ESTILOS.map((item) => (
                    <label className="opcion opcion-esquema" key={item.valor}>
                      <input
                        type="radio"
                        name={id('estilo')}
                        checked={actual.estilo === item.valor}
                        onChange={() => guardar({ estilo: item.valor })}
                      />
                      <span>
                        <span className="opcion-titulo">{item.nombre}</span>
                        <span className="opcion-detalle">{item.detalle}</span>
                      </span>
                      <span className="esquema" data-estilo={item.valor} aria-hidden="true">
                        <span
                          style={{ background: actual.fondo, opacity: actual.opacidad / 100 }}
                        ></span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </li>
            <li className="instruccion">
              <label className="instruccion-titulo" htmlFor={id('opacidad')}>
                Elegí cuánto tapa el fondo{' '}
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
                onChange={(event) =>
                  setDraft({ ...guardada, opacidad: Number(event.target.value) })
                }
              />
              <p className="campo-ayuda" id={id('opacidad-ayuda')}>
                {`Con este color no baja de ${info.minima}\u00a0%. Más transparente, la letra ya no se leería bien.`}
              </p>
            </li>
            <li className="instruccion">
              <label className="interruptor">
                <input
                  type="checkbox"
                  role="switch"
                  checked={guardada.camara}
                  disabled={!guardada.fuente}
                  aria-describedby={id('prender-ayuda')}
                  onChange={(event) => guardar({ camara: event.target.checked })}
                />
                Poner el versículo sobre la cámara
              </label>
              <p className="campo-ayuda" id={id('prender-ayuda')}>
                {guardada.fuente
                  ? 'Después lo prendés y apagás desde la consola, con los botones Pantalla y Cámara.'
                  : 'Primero elegí qué va atrás, en el paso 1.'}
              </p>
            </li>
          </ol>
          <p className="tarjeta-ayuda">
            La cámara se agrega al fondo de la escena «{settings.sceneName}». Tus otras escenas
            quedan como están.
          </p>
          {props.pendiente && (
            <p className="campo-error" role="status">
              El cambio de cámara se va a ver cuando saques el versículo del aire.
            </p>
          )}
          {guardada.fuente && (
            <div className="fila-acciones">
              <button
                className="btn"
                type="button"
                disabled={!puedeCapturar}
                onClick={() => void onCapturar().then(setAviso)}
              >
                {props.captura ? 'Sacar otra foto' : 'Sacar una foto'}
              </button>
              <p className="tarjeta-ayuda">
                {props.captura
                  ? `Foto de la cámara de las ${hourOf(props.captura.at)}.`
                  : 'Todavía no hay foto de la cámara.'}
                {props.onAir && ' Se puede sacar otra cuando no haya nada al aire.'}
              </p>
              {aviso && (
                <p className="campo-error" role="alert">
                  {aviso}
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      <footer className="fondo-pie">
        <button className="btn is-primary" type="button" onClick={cerrar}>
          Listo
        </button>
      </footer>
    </dialog>
  )
}
