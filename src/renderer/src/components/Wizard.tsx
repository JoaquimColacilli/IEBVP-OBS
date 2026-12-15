import { useId, useState } from 'react'
import type { ObsSettings, ObsState, OverlayState, Settings } from '@shared/types'
import Icono from './Icono'

interface Props {
  settings: Settings
  obs: ObsState
  overlay: OverlayState
  onSave: (patch: Partial<Settings>) => void
  onTest: (obs: ObsSettings) => Promise<void>
  onAutoconfigure: () => Promise<{ ok: boolean; message: string }>
  onFinish: () => void
}

export default function Wizard(props: Props): React.JSX.Element {
  const { settings, obs, overlay } = props
  const base = useId()
  const id = (name: string): string => `${base}-${name}`
  const [form, setForm] = useState({ ...settings.obs, port: String(settings.obs.port) })
  const [portError, setPortError] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [manual, setManual] = useState(false)
  const [pick, setPick] = useState('')
  const [auto, setAuto] = useState<{ ok: boolean; message: string } | null>(null)
  const [working, setWorking] = useState(false)

  const connected = obs.status === 'conectado'
  const step = !connected ? 1 : !sceneReady ? 2 : 3
  const state = (index: number): 'hecho' | 'actual' | 'pendiente' =>
    index < step ? 'hecho' : index === step ? 'actual' : 'pendiente'

  const connect = (): void => {
    const port = Number(form.port)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      setPortError(true)
      return
    }
    setPortError(false)
    void props.onTest({ host: form.host.trim() || 'localhost', port, password: form.password })
  }

  return (
    <main className="doc">
      <header className="doc-cabecera">
        <h1>Primer uso</h1>
        <p className="insignia">Paso {step} de 3</p>
      </header>

      <ol className="pasos-guia">
        <li className="guia" data-estado={state(1)} aria-current={step === 1 ? 'step' : undefined}>
          <span className="guia-num" aria-hidden="true">
            {step > 1 ? <Icono name="check" /> : '1'}
          </span>
          <div className="guia-cuerpo">
            <h2>Conectar con OBS</h2>
            {connected ? (
              <p className="tarjeta-ayuda">Listo, la app ya está conectada con OBS.</p>
            ) : (
              <>
                <p className="tarjeta-ayuda">
                  En OBS andá a <strong>Herramientas → Configuración del servidor WebSocket</strong>
                  . Ojo, no está en Ajustes.
                </p>
                <ol className="guia-lista">
                  <li>
                    Tildá <strong>Habilitar servidor WebSocket</strong>.
                  </li>
                  <li>
                    Dejá el puerto en <strong>4455</strong>.
                  </li>
                  <li>
                    Tocá <strong>Mostrar información de conexión</strong> y copiá la contraseña. Si
                    preferís, borrala y escribí una propia.
                  </li>
                  <li>
                    Tocá <strong>Aplicar</strong> y <strong>Aceptar</strong>, y pegá los datos acá
                    abajo.
                  </li>
                </ol>
              </>
            )}
            <div className="campos">
              <div className="campo">
                <label htmlFor={id('host')}>Equipo</label>
                <input
                  id={id('host')}
                  type="text"
                  spellCheck={false}
                  value={form.host}
                  onChange={(event) => setForm({ ...form, host: event.target.value })}
                />
              </div>
              <div className="campo">
                <label htmlFor={id('port')}>Puerto</label>
                <input
                  id={id('port')}
                  type="text"
                  inputMode="numeric"
                  value={form.port}
                  aria-invalid={portError || undefined}
                  onChange={(event) => setForm({ ...form, port: event.target.value })}
                />
              </div>
              <div className="campo">
                <label htmlFor={id('password')}>Contraseña</label>
                <input
                  id={id('password')}
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                />
              </div>
            </div>
            {portError && (
              <p className="campo-error" role="alert">
                Tiene que ser un número entre 1 y 65535. Si no lo tocaste en OBS, es 4455.
              </p>
            )}
            <div className="fila-acciones">
              {!connected && (
                <button className="btn is-accent" type="button" onClick={connect}>
                  Conectar
                </button>
              )}
              <p className="pastilla" role="status" data-estado={connected ? 'ok' : obs.status}>
                {connected
                  ? `Conectado · OBS ${obs.obsVersion}`
                  : obs.status === 'conectando'
                    ? 'Conectando…'
                    : (obs.error ?? '')}
              </p>
            </div>
          </div>
        </li>

        <li className="guia" data-estado={state(2)} aria-current={step === 2 ? 'step' : undefined}>
          <span className="guia-num" aria-hidden="true">
            {step > 2 ? <Icono name="check" /> : '2'}
          </span>
          <div className="guia-cuerpo">
            <h2>Preparar la escena</h2>
            <p className="tarjeta-ayuda">
              La app arma todo en OBS por vos. No tenés que tocar nada.
            </p>
            <ul className="guia-lista is-plus">
              <li>
                Crea la escena <strong>{settings.sceneName}</strong>, al final de tu lista de
                escenas.
              </li>
              <li>
                Adentro pone la fuente <strong>{settings.inputName}</strong>, que muestra el
                versículo del tamaño de tu lienzo de OBS
                {obs.canvas ? ` (${obs.canvas.width}×${obs.canvas.height})` : ''}.
              </li>
              <li>Cuando apretás VOLVER, OBS vuelve a la escena que estaba antes del versículo.</li>
            </ul>
            {manual ? (
              <div className="fila-acciones">
                <div className="campo">
                  <label htmlFor={id('pick')}>Escena que ya armaste</label>
                  <select
                    id={id('pick')}
                    value={pick}
                    onChange={(event) => setPick(event.target.value)}
                  >
                    <option value="">Elegí la escena</option>
                    {obs.scenes.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  className="btn is-accent"
                  type="button"
                  disabled={!pick}
                  onClick={() => {
                    props.onSave({ sceneName: pick })
                    setSceneReady(true)
                  }}
                >
                  Usar esta escena
                </button>
              </div>
            ) : (
              <div className="fila-acciones">
                <button
                  className="btn is-accent"
                  type="button"
                  disabled={step !== 2 || working}
                  onClick={() => {
                    setWorking(true)
                    void props.onAutoconfigure().then((done) => {
                      setAuto(done)
                      setWorking(false)
                      if (done.ok) setSceneReady(true)
                    })
                  }}
                >
                  Crear la escena
                </button>
                <button
                  className="link"
                  type="button"
                  disabled={step !== 2}
                  onClick={() => setManual(true)}
                >
                  Ya la armé a mano
                </button>
              </div>
            )}
            <p className="dato">
              <code>{overlay.url || 'El overlay no arrancó. Cerrá la app y volvé a abrirla.'}</code>
            </p>
            <p className="pastilla" role="status" data-estado={auto?.ok ? 'ok' : 'off'}>
              {auto?.message ?? ''}
            </p>
          </div>
        </li>

        <li className="guia" data-estado={state(3)} aria-current={step === 3 ? 'step' : undefined}>
          <span className="guia-num" aria-hidden="true">
            3
          </span>
          <div className="guia-cuerpo">
            <h2>Listo para usar</h2>
            <p className="tarjeta-ayuda">
              Buscá una cita, mirala en la vista previa y sacala al aire con Ctrl + Enter. Con Esc
              volvés.
            </p>
            <div className="fila-acciones">
              <button
                className="btn is-primary"
                type="button"
                disabled={step !== 3}
                onClick={props.onFinish}
              >
                Empezar
              </button>
            </div>
          </div>
        </li>
      </ol>

      <p className="doc-pie">Todo esto lo podés cambiar después en Configuración.</p>
    </main>
  )
}
