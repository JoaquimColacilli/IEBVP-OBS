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
          <h1 id={titleId}>Qué cambia en esta versión</h1>
          <p>
            Hay cosas que hacés de memoria que ahora funcionan distinto. Leelo una vez antes del
            culto.
          </p>
        </header>
        <div className="novedades-cuerpo" role="region" aria-label="Cambios" tabIndex={0}>
          <h2>Atajos y al aire</h2>
          <ul className="novedades-lista">
            <li>
              <strong>
                <kbd>Esc</kbd>, <kbd>↑ ↓</kbd> y <kbd>Alt</kbd> + <kbd>← →</kbd> andan desde el
                buscador.
              </strong>{' '}
              Si quedaste parado en un botón, el primer <kbd>Esc</kbd> te trae de vuelta al
              buscador.
            </li>
            <li>
              <strong>Limpiar ya no saca el texto del aire.</strong> Para eso está el botón Ocultar
              texto.
            </li>
            <li>
              <strong>Cambiar la versión no saca nada al aire.</strong> La cita en la versión nueva
              queda en la vista previa hasta que apretes AL AIRE.
            </li>
            <li>
              <strong>Apretar AL AIRE con la misma cita que ya está al aire no hace nada.</strong>{' '}
              Así el texto no parpadea.
            </li>
            <li>
              <strong>Si un pasaje no entra en pantalla, no sale entero.</strong> La app te ofrece
              partirlo.
            </li>
            <li>
              <strong>Después de Enter, lo que escribiste queda seleccionado.</strong> Escribí la
              próxima cita directamente, sin borrar.
            </li>
            <li>
              <strong>Si cambiás de escena en OBS, el versículo sale del aire solo.</strong> Y
              VOLVER no te pisa la escena que elegiste.
            </li>
            <li>
              <strong>Si cerrás o actualizás la app con algo al aire, te pregunta antes.</strong>
            </li>
            <li>
              <strong>En la cola, cada cita tiene flechas para subirla o bajarla.</strong> Parado en
              una cita, también con <kbd>Alt</kbd> + <kbd>↑ ↓</kbd>.
            </li>
          </ul>
          <h2>Y además</h2>
          <ul className="novedades-lista">
            <li>
              <strong>Fondo y cámara.</strong> Elegís el color del fondo y de la letra, y podés
              poner la cámara atrás del versículo. Está en el botón <strong>Fondo y cámara</strong>,
              el de la paleta, arriba a la derecha de la vista previa.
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
              agrandan o achican la app. Y la ventana se acuerda de dónde la dejaste.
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
