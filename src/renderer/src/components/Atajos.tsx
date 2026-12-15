import { useId } from 'react'
import Icono from './Icono'

const GLOBAL: [string[], string][] = [
  [['Enter'], 'Buscar. Si ya estás al aire, la muestra directo'],
  [['Ctrl', 'Enter'], 'Sacar al aire'],
  [['Esc'], 'VOLVER. Si estás parado en un botón, primero te trae al buscador'],
  [['↑ ↓'], 'Cita anterior o siguiente de la cola'],
  [['Alt', '← →'], 'Versículo anterior o siguiente'],
  [['Ctrl', 'F'], 'Ir al buscador'],
  [['Ctrl', '+'], 'Agrandar la app'],
  [['Ctrl', '−'], 'Achicar la app'],
  [['Ctrl', '0'], 'Volver al tamaño normal']
]

const QUEUE: [string[], string][] = [
  [['↑ ↓'], 'Moverte entre las citas'],
  [['Alt', '↑ ↓'], 'Subir o bajar la cita'],
  [['Enter'], 'Elegirla. Si estás al aire, la muestra']
]

function Lista({ items }: { items: [string[], string][] }): React.JSX.Element {
  return (
    <dl className="atajos-lista">
      {items.map(([keys, text]) => (
        <div className="atajos-item" key={`${keys.join('+')}-${text}`}>
          <dt>
            {keys.map((key, index) => (
              <span key={key}>
                {index > 0 && ' + '}
                <kbd>{key}</kbd>
              </span>
            ))}
          </dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function Atajos(): React.JSX.Element {
  const id = useId()
  const titleId = useId()
  return (
    <>
      <button className="icono atajos-boton" type="button" popoverTarget={id}>
        <span aria-hidden="true">?</span>
        <span className="sr-only">Atajos de teclado</span>
      </button>
      <dialog className="atajos" id={id} popover="auto" aria-labelledby={titleId}>
        <header className="atajos-cabecera">
          <h2 id={titleId}>Atajos de teclado</h2>
          <button className="icono" type="button" popoverTarget={id} popoverTargetAction="hide">
            <Icono name="cerrar" />
            <span className="sr-only">Cerrar</span>
          </button>
        </header>
        <p className="atajos-nota">
          Andan desde el buscador, o cuando no estás parado en ningún botón.
        </p>
        <Lista items={GLOBAL} />
        <h3>En una fila de la cola</h3>
        <Lista items={QUEUE} />
      </dialog>
    </>
  )
}
