import { useId } from 'react'
import Icono from './Icono'

const GLOBAL: [string[], string][] = [
  [['Enter'], 'Buscar. Al aire, emite la cita del buscador'],
  [['Ctrl', 'Enter'], 'Al aire'],
  [['Esc'], 'Volver. Si estás en otro control, primero vuelve al buscador'],
  [['↑ ↓'], 'Anterior o siguiente de la cola'],
  [['Alt', '← →'], 'Versículo anterior o siguiente'],
  [['Ctrl', 'F'], 'Ir al buscador'],
  [['Ctrl', '+'], 'Agrandar la app'],
  [['Ctrl', '−'], 'Achicar la app'],
  [['Ctrl', '0'], 'Tamaño normal de la app']
]

const QUEUE: [string[], string][] = [
  [['↑ ↓'], 'Pasar a otra fila'],
  [['Alt', '↑ ↓'], 'Mover la fila'],
  [['Enter'], 'Elegir la cita. Al aire, la emite']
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
          Funcionan con el foco en el buscador o fuera de los controles.
        </p>
        <Lista items={GLOBAL} />
        <h3>En una fila de la cola</h3>
        <Lista items={QUEUE} />
      </dialog>
    </>
  )
}
