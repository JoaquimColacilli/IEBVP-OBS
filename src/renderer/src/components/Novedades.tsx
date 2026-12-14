import { useEffect, useId, useRef } from 'react'

export const NOVEDADES = '1.3.0'

interface Props {
  onClose: () => void
}

export default function Novedades(props: Props): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null)
  const okRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    okRef.current?.focus()
  }, [])

  return (
    <dialog className="novedades" ref={ref} aria-labelledby={titleId} onClose={props.onClose}>
      <form method="dialog">
        <header className="novedades-cabecera">
          <p className="insignia">Versión {NOVEDADES}</p>
          <h1 id={titleId}>Lo que cambia al operar</h1>
          <p>Algunas cosas que hacés de memoria ahora funcionan distinto.</p>
        </header>
        <div className="novedades-cuerpo" role="region" aria-label="Cambios" tabIndex={0}>
          <h2>Atajos y emisión</h2>
          <ul className="novedades-lista">
            <li>
              <strong>
                <kbd>Esc</kbd>, <kbd>↑ ↓</kbd> y <kbd>Alt</kbd> + <kbd>← →</kbd> actúan con el foco
                en el buscador o fuera de los controles.
              </strong>{' '}
              Si estás en un botón, <kbd>Esc</kbd> primero te devuelve al buscador.
            </li>
            <li>
              <strong>Limpiar ya no saca el texto del aire.</strong> Para eso está el botón Ocultar
              texto.
            </li>
            <li>
              <strong>Cambiar la versión no emite.</strong> La cita en la versión nueva queda en la
              vista previa hasta que presiones AL AIRE.
            </li>
            <li>
              <strong>AL AIRE con la misma cita que ya está al aire no hace nada.</strong> El texto
              no parpadea.
            </li>
            <li>
              <strong>Un pasaje que no entra en pantalla no sale entero.</strong> La app ofrece
              partirlo en partes.
            </li>
            <li>
              <strong>Después de Enter el texto queda seleccionado.</strong> Escribí la próxima cita
              sin borrar.
            </li>
            <li>
              <strong>Si cambiás de escena en OBS, el versículo sale del aire.</strong> VOLVER ya no
              te cambia la escena que elegiste.
            </li>
            <li>
              <strong>Cerrar o actualizar la app estando al aire pide confirmación.</strong>
            </li>
            <li>
              <strong>En la cola, cada fila tiene flechas para subirla o bajarla.</strong> Con el
              foco en una fila, también con <kbd>Alt</kbd> + <kbd>↑ ↓</kbd>.
            </li>
          </ul>
          <h2>También nuevo</h2>
          <ul className="novedades-lista">
            <li>
              <strong>Apariencia del versículo:</strong> fondo, transparencia y la cámara detrás, en
              Configuración.
            </li>
            <li>
              <strong>Tema oscuro</strong> para esta ventana, en Configuración.
            </li>
            <li>
              <strong>La cola se guarda sola.</strong> Si cerrás la app, al volver a abrirla podés
              restaurarla.
            </li>
            <li>
              <strong>
                <kbd>Ctrl</kbd> + <kbd>+</kbd> y <kbd>Ctrl</kbd> + <kbd>−</kbd>
              </strong>{' '}
              agrandan o achican la app, y la ventana recuerda su lugar.
            </li>
          </ul>
          <p className="novedades-nota">Todos los atajos están en el botón ? de la consola.</p>
        </div>
        <footer className="novedades-pie">
          <button className="btn is-primary" type="submit" ref={okRef}>
            Entendido
          </button>
        </footer>
      </form>
    </dialog>
  )
}
