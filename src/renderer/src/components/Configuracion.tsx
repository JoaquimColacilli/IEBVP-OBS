import { useId, useState } from 'react'
import type {
  ObsSettings,
  ObsState,
  OverlayState,
  Settings,
  Tema,
  UpdateState,
  VersionInfo
} from '@shared/types'
import Icono from './Icono'

interface Props {
  settings: Settings
  versions: VersionInfo[]
  obs: ObsState
  overlay: OverlayState
  onAir: boolean
  update: UpdateState
  appVersion: string
  onSave: (patch: Partial<Settings>) => void
  onTest: (obs: ObsSettings) => Promise<void>
  onAutoconfigure: () => Promise<{ ok: boolean; message: string }>
  onFondo: () => void
  onBack: () => void
}

const TEMAS: { valor: Tema; nombre: string; detalle: string }[] = [
  { valor: 'claro', nombre: 'Claro', detalle: 'Fondo de papel, como siempre.' },
  { valor: 'oscuro', nombre: 'Oscuro', detalle: 'Encandila menos en una cabina con poca luz.' },
  { valor: 'sistema', nombre: 'Como Windows', detalle: 'Sigue el modo claro u oscuro de Windows.' }
]

function validPort(value: string): number | null {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed >= 1024 && parsed <= 65535 ? parsed : null
}

export default function Configuracion(props: Props): React.JSX.Element {
  const { settings, versions, obs, overlay } = props
  const base = useId()
  const id = (name: string): string => `${base}-${name}`
  const [form, setForm] = useState({ ...settings.obs, port: String(settings.obs.port) })
  const [port, setPort] = useState(String(settings.overlayPort))
  const [inputDraft, setInputDraft] = useState<string | null>(null)
  const [portError, setPortError] = useState(false)
  const [obsPortError, setObsPortError] = useState(false)
  const [tested, setTested] = useState(false)
  const [auto, setAuto] = useState<{ ok: boolean; message: string } | null>(null)
  const [working, setWorking] = useState(false)

  const connected = obs.status === 'conectado'
  const scenes = obs.scenes.includes(settings.sceneName)
    ? obs.scenes
    : [settings.sceneName, ...obs.scenes]
  const returnScenes = obs.scenes.length
    ? obs.scenes.filter((name) => name !== settings.sceneName)
    : settings.returnScene
      ? [settings.returnScene]
      : []

  const obsForm = (): ObsSettings | null => {
    const parsed = Number(form.port)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
      setObsPortError(true)
      return null
    }
    setObsPortError(false)
    return { host: form.host.trim() || 'localhost', port: parsed, password: form.password }
  }

  const saveObs = (): void => {
    const next = obsForm()
    if (next) props.onSave({ obs: next })
  }

  const saveOverlayPort = (): void => {
    const parsed = validPort(port)
    if (parsed === null) {
      setPortError(true)
      return
    }
    setPortError(false)
    if (parsed !== settings.overlayPort) props.onSave({ overlayPort: parsed })
  }

  return (
    <main className="doc">
      <header className="doc-cabecera">
        <button className="btn" type="button" onClick={props.onBack}>
          <Icono name="atras" /> Consola
        </button>
        <h1>Configuración</h1>
      </header>

      <section className="tarjeta" aria-labelledby={id('obs')}>
        <h2 id={id('obs')}>Conexión a OBS</h2>
        <p className="tarjeta-ayuda">
          En OBS andá a <strong>Herramientas → Configuración del servidor WebSocket</strong>. Ojo,
          no está en Ajustes. Tildá <strong>Habilitar servidor WebSocket</strong>, tocá{' '}
          <strong>Mostrar información de conexión</strong> y copiá la contraseña acá abajo.
        </p>
        <div className="campos">
          <div className="campo">
            <label htmlFor={id('host')}>Equipo</label>
            <input
              id={id('host')}
              type="text"
              spellCheck={false}
              value={form.host}
              onChange={(event) => setForm({ ...form, host: event.target.value })}
              onBlur={saveObs}
            />
          </div>
          <div className="campo">
            <label htmlFor={id('port')}>Puerto</label>
            <input
              id={id('port')}
              type="text"
              inputMode="numeric"
              value={form.port}
              aria-invalid={obsPortError || undefined}
              aria-describedby={obsPortError ? id('port-error') : undefined}
              onChange={(event) => setForm({ ...form, port: event.target.value })}
              onBlur={saveObs}
            />
          </div>
          <div className="campo">
            <label htmlFor={id('password')}>Contraseña</label>
            <input
              id={id('password')}
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              onBlur={saveObs}
            />
          </div>
        </div>
        {obsPortError && (
          <p className="campo-error" id={id('port-error')} role="alert">
            Tiene que ser un número entre 1 y 65535. Si no lo tocaste en OBS, es 4455.
          </p>
        )}
        <div className="fila-acciones">
          <button
            className="btn"
            type="button"
            onClick={() => {
              const next = obsForm()
              if (!next) return
              setTested(true)
              void props.onTest(next)
            }}
          >
            Probar conexión
          </button>
          <p className="pastilla" role="status" data-estado={connected ? 'ok' : obs.status}>
            {tested || connected
              ? connected
                ? `Conectado · OBS ${obs.obsVersion} · obs-websocket ${obs.websocketVersion}`
                : obs.status === 'conectando'
                  ? 'Conectando…'
                  : (obs.error ?? 'Sin conexión')
              : ''}
          </p>
        </div>
      </section>

      <section className="tarjeta" aria-labelledby={id('escena')}>
        <h2 id={id('escena')}>Escena del versículo</h2>
        <p className="tarjeta-ayuda">
          Es la escena que la app pone al aire cuando sacás un versículo. Adentro tiene la fuente
          que muestra el texto, que OBS carga como una página.
        </p>
        <div className="campos">
          <div className="campo">
            <label htmlFor={id('scene')}>Escena</label>
            <select
              id={id('scene')}
              value={settings.sceneName}
              onChange={(event) => props.onSave({ sceneName: event.target.value })}
            >
              {scenes.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={id('input')}>Fuente de navegador</label>
            <input
              id={id('input')}
              type="text"
              spellCheck={false}
              value={inputDraft ?? settings.inputName}
              onFocus={() => setInputDraft(settings.inputName)}
              onChange={(event) => setInputDraft(event.target.value)}
              onBlur={() => {
                const name = (inputDraft ?? '').trim()
                setInputDraft(null)
                if (name && name !== settings.inputName) props.onSave({ inputName: name })
              }}
            />
          </div>
          <div className="campo">
            <label htmlFor={id('overlay-port')}>Puerto del overlay</label>
            <input
              id={id('overlay-port')}
              type="text"
              inputMode="numeric"
              value={port}
              aria-invalid={portError || undefined}
              aria-describedby={portError ? id('overlay-port-error') : undefined}
              onChange={(event) => setPort(event.target.value)}
              onBlur={saveOverlayPort}
            />
          </div>
        </div>
        {portError && (
          <p className="campo-error" id={id('overlay-port-error')} role="alert">
            Tiene que ser un número entre 1024 y 65535. Por ahora sigue en el {settings.overlayPort}
            .
          </p>
        )}
        <p className="dato">
          <code>{overlay.url || 'El overlay no arrancó en ese puerto. Probá con otro.'}</code>
          {obs.canvas && <span> · lienzo de OBS {`${obs.canvas.width}×${obs.canvas.height}`}</span>}
        </p>
        <div className="fila-acciones">
          <button
            className="btn"
            type="button"
            disabled={!connected || props.onAir || working}
            aria-describedby={props.onAir ? id('aire') : undefined}
            onClick={() => {
              setWorking(true)
              void props.onAutoconfigure().then((done) => {
                setAuto(done)
                setWorking(false)
              })
            }}
          >
            Recrear la escena del versículo
          </button>
          {props.onAir && (
            <p className="tarjeta-ayuda" id={id('aire')}>
              Primero sacá el versículo del aire con VOLVER.
            </p>
          )}
          <p className="pastilla" role="status" data-estado={auto?.ok ? 'ok' : 'off'}>
            {auto?.message ?? ''}
          </p>
        </div>
      </section>

      <section className="tarjeta" aria-labelledby={id('fondo')}>
        <h2 id={id('fondo')}>Fondo y cámara del versículo</h2>
        <p className="tarjeta-ayuda">
          Elegí el color del fondo y de la letra, y si el versículo va arriba de la cámara. También
          lo tenés en la consola, en el botón de la paleta (<strong>Fondo y cámara</strong>) que
          está sobre la vista previa.
        </p>
        <div className="fila-acciones">
          <button className="btn" type="button" aria-haspopup="dialog" onClick={props.onFondo}>
            <Icono name="paleta" /> Elegir fondo y cámara
          </button>
        </div>
      </section>

      <section className="tarjeta" aria-labelledby={id('volver')}>
        <h2 id={id('volver')}>Al presionar VOLVER</h2>
        <fieldset className="opciones">
          <legend className="tarjeta-ayuda">
            Cuando apretás VOLVER (o Esc), OBS pasa a la escena que elijas acá.
          </legend>
          <label className="opcion">
            <input
              type="radio"
              name="volver"
              value="anterior"
              checked={settings.returnMode === 'anterior'}
              onChange={() => props.onSave({ returnMode: 'anterior' })}
            />
            <span>
              <span className="opcion-titulo">Volver a la escena anterior</span>
              <span className="opcion-detalle">
                La que estaba al aire justo antes del versículo. Es lo más común.
              </span>
            </span>
          </label>
          <label className="opcion">
            <input
              type="radio"
              name="volver"
              value="fija"
              checked={settings.returnMode === 'fija'}
              onChange={() => props.onSave({ returnMode: 'fija' })}
            />
            <span>
              <span className="opcion-titulo">Ir siempre a una escena fija</span>
              <span className="opcion-detalle">
                Sirve si después del versículo siempre vuelven a la misma cámara.
              </span>
            </span>
          </label>
          <div className="campo opcion-campo">
            <label htmlFor={id('return-scene')}>Escena fija</label>
            <select
              id={id('return-scene')}
              value={settings.returnScene}
              disabled={settings.returnMode !== 'fija'}
              onChange={(event) => props.onSave({ returnScene: event.target.value })}
            >
              <option value="">Elegí una escena</option>
              {returnScenes.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </fieldset>
      </section>

      <section className="tarjeta" aria-labelledby={id('versiones')}>
        <h2 id={id('versiones')}>Versiones de la Biblia</h2>
        <p className="tarjeta-ayuda">Vienen incluidas y andan sin internet.</p>
        <ul className="versiones">
          {versions.map((version) => (
            <li className="versiones-fila" key={version.id}>
              <span className="versiones-datos">
                <span className="versiones-nombre">{version.id}</span>
                <span className="versiones-detalle">
                  {version.name} · {version.books} libros · {version.publisher}
                </span>
              </span>
              {settings.version === version.id ? (
                <span className="insignia">Predeterminada</span>
              ) : (
                <button
                  className="btn is-small"
                  type="button"
                  onClick={() => props.onSave({ version: version.id })}
                >
                  Usar por defecto
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="tarjeta" aria-labelledby={id('tema')}>
        <h2 id={id('tema')}>Tema de la consola</h2>
        <fieldset className="opciones">
          <legend className="tarjeta-ayuda">
            Cambia solo los colores de esta ventana. En la transmisión el versículo se ve igual.
          </legend>
          {TEMAS.map((tema) => (
            <label className="opcion" key={tema.valor}>
              <input
                type="radio"
                name={id('tema-opcion')}
                value={tema.valor}
                checked={settings.tema === tema.valor}
                onChange={() => props.onSave({ tema: tema.valor })}
              />
              <span>
                <span className="opcion-titulo">{tema.nombre}</span>
                <span className="opcion-detalle">{tema.detalle}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </section>

      <p className="doc-pie">
        Versículos IEBVP{props.appVersion && ` v${props.appVersion}`}
        {props.update.status === 'descargando' &&
          ` · bajando v${props.update.version} (${props.update.percent}%)`}
        {props.update.status === 'listo' && ` · v${props.update.version} lista para instalar`} ·
        hecho por{' '}
        <a
          className="firma"
          href="https://github.com/JoaquimColacilli"
          target="_blank"
          rel="noreferrer"
        >
          JoaquimColacilli
        </a>
      </p>
    </main>
  )
}
