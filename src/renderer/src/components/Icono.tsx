const PATHS = {
  izquierda: 'M9.5 3.5 5 8l4.5 4.5',
  derecha: 'M6.5 3.5 11 8l-4.5 4.5',
  arriba: 'M3.5 10 8 5.5l4.5 4.5',
  abajo: 'M3.5 6 8 10.5 12.5 6',
  cerrar: 'M4.5 4.5l7 7m0-7-7 7',
  atras: 'M13 8H3.5M7.5 4 3.5 8l4 4',
  check: 'M3.5 8.5l3 3 6-7',
  libro:
    'M8 4.6C6.6 3.5 4.6 3.2 2.5 3.6v8.6c2.1-.4 4.1-.1 5.5 1 1.4-1.1 3.4-1.4 5.5-1V3.6c-2.1-.4-4.1-.1-5.5 1Zm0 0v8.6',
  engranaje:
    'M8 5.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8ZM6.9 1.5h2.2l.4 1.8 1.2.7 1.8-.6 1.1 1.9-1.4 1.2v1.4l1.4 1.2-1.1 1.9-1.8-.6-1.2.7-.4 1.8H6.9l-.4-1.8-1.2-.7-1.8.6-1.1-1.9 1.4-1.2V7.3L2.4 6.1l1.1-1.9 1.8.6 1.2-.7Z',
  compacta: 'M2.5 4.5h11v7h-11Zm4 4h5v1.5h-5Z',
  ampliar: 'M2.5 3.5h11v9h-11Zm2 2h7v5h-7Z',
  paleta:
    'M8 2.5c-3.3 0-6 2.4-6 5.4 0 2.6 2 4.6 4.5 4.6.9 0 1.4-.5 1.4-1.2 0-.6-.4-1-.4-1.6 0-.7.5-1.2 1.2-1.2h1.5c2.1 0 3.8-1.5 3.8-3.4 0-2.5-2.7-4.6-6-4.6ZM5.2 7.6h.01M7.2 5.3h.01M10.2 5.5h.01'
} as const

export type IconoNombre = keyof typeof PATHS

export default function Icono({ name }: { name: IconoNombre }): React.JSX.Element {
  return (
    <svg className="glifo" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d={PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
