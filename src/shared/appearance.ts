import type { Apariencia, ColorTexto, Composicion, Look } from './types'

export type Rgb = readonly [number, number, number]

export type Tinta = Exclude<ColorTexto, 'auto'>

export interface Preset {
  id: string
  nombre: string
  color: string
}

export interface Opcion {
  minima: number | null
  contraste: number
}

export interface Lectura {
  tinta: Tinta
  minima: number
  pantalla: number
  camara: number
  opciones: Record<Tinta, Opcion>
}

export const MINIMO_CONTRASTE = 4.5

export const TINTA_OSCURA = '#211D17'
export const TINTA_CLARA = '#F7F3EA'

export const PRESETS: readonly Preset[] = [
  { id: 'pergamino', nombre: 'Pergamino', color: '#F7F3EA' },
  { id: 'arena', nombre: 'Arena', color: '#E7DDCB' },
  { id: 'noche', nombre: 'Noche', color: '#1B1813' },
  { id: 'tinta', nombre: 'Tinta', color: '#2B241D' },
  { id: 'salvia', nombre: 'Salvia', color: '#2F3D31' },
  { id: 'arcilla', nombre: 'Arcilla', color: '#6E4630' }
]

export const APARIENCIA_INICIAL: Apariencia = {
  camara: false,
  estilo: 'franja',
  fuente: '',
  fondo: '#F7F3EA',
  opacidad: 90,
  texto: 'auto'
}

const SUAVE: Record<Tinta, string> = { oscuro: '#796C5A', claro: '#CDBFA8' }
const APAGADO: Record<Tinta, string> = { oscuro: '#766D5D', claro: '#C2B6A2' }
const LINEA_INICIAL = '#DED3BF'
const BRILLO = '0.75'
const NEGRO: Rgb = [0, 0, 0]
const BLANCO: Rgb = [1, 1, 1]
const PASOS = 20

function limitar(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function parseHex(value: unknown): Rgb | null {
  if (typeof value !== 'string') return null
  const match = /^#?([0-9a-f]{6})$/i.exec(value.trim())
  if (!match) return null
  const n = Number.parseInt(match[1], 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function toHex(color: Rgb): string {
  const canal = (c: number): string =>
    Math.round(limitar(c, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${canal(color[0])}${canal(color[1])}${canal(color[2])}`.toUpperCase()
}

function rgba(color: Rgb, alfa: number): string {
  const canal = (c: number): number => Math.round(limitar(c, 0, 1) * 255)
  return `rgba(${canal(color[0])}, ${canal(color[1])}, ${canal(color[2])}, ${Number(alfa.toFixed(2))})`
}

function lineal(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export function luminancia(color: Rgb): number {
  return 0.2126 * lineal(color[0]) + 0.7152 * lineal(color[1]) + 0.0722 * lineal(color[2])
}

export function contraste(una: number, otra: number): number {
  return (Math.max(una, otra) + 0.05) / (Math.min(una, otra) + 0.05)
}

function mezcla(desde: Rgb, hacia: Rgb, t: number): Rgb {
  return [
    desde[0] + (hacia[0] - desde[0]) * t,
    desde[1] + (hacia[1] - desde[1]) * t,
    desde[2] + (hacia[2] - desde[2]) * t
  ]
}

function rangos(fondo: Rgb, alfa: number): Array<readonly [number, number]> {
  const propia = luminancia(fondo) * alfa
  return [
    [luminancia(mezcla(NEGRO, fondo, alfa)), luminancia(mezcla(BLANCO, fondo, alfa))],
    [propia, propia + (1 - alfa)]
  ]
}

export function peorContraste(texto: Rgb, fondo: Rgb, alfa: number): number {
  const propia = luminancia(texto)
  let peor = Infinity
  for (const [baja, alta] of rangos(fondo, alfa)) {
    const valor =
      propia <= baja ? contraste(propia, baja) : propia >= alta ? contraste(propia, alta) : 1
    peor = Math.min(peor, valor)
  }
  return peor
}

export function opacidadMinima(fondo: Rgb, texto: Rgb): number | null {
  for (let percent = 0; percent <= 100; percent++) {
    if (peorContraste(texto, fondo, percent / 100) >= MINIMO_CONTRASTE) return percent
  }
  return null
}

export function colorDeTinta(tinta: Tinta): Rgb {
  return parseHex(tinta === 'oscuro' ? TINTA_OSCURA : TINTA_CLARA) as Rgb
}

export function tintaAutomatica(fondo: Rgb): Tinta {
  const propia = luminancia(fondo)
  const oscura = contraste(luminancia(colorDeTinta('oscuro')), propia)
  const clara = contraste(luminancia(colorDeTinta('claro')), propia)
  return oscura >= clara ? 'oscuro' : 'claro'
}

export function legible(fondo: Rgb): boolean {
  return opacidadMinima(fondo, colorDeTinta(tintaAutomatica(fondo))) !== null
}

export function composicionDe(apariencia: Apariencia): Composicion {
  return apariencia.camara && apariencia.fuente ? apariencia.estilo : 'pantalla'
}

function fondoDe(apariencia: Apariencia): Rgb {
  return parseHex(apariencia.fondo) ?? (parseHex(APARIENCIA_INICIAL.fondo) as Rgb)
}

function tintaDe(apariencia: Apariencia, fondo: Rgb): Tinta {
  return apariencia.texto === 'auto' ? tintaAutomatica(fondo) : apariencia.texto
}

function secundario(tinta: Rgb, deseado: Rgb, fondo: Rgb, alfa: number): Rgb {
  for (let paso = 0; paso <= PASOS; paso++) {
    const color = parseHex(toHex(mezcla(deseado, tinta, paso / PASOS))) as Rgb
    if (peorContraste(color, fondo, alfa) >= MINIMO_CONTRASTE) return color
  }
  return tinta
}

export function alfaDe(
  apariencia: Apariencia,
  comp: Composicion = composicionDe(apariencia)
): number {
  return comp === 'pantalla' ? 1 : limitar(apariencia.opacidad, 0, 100) / 100
}

export function lookOf(apariencia: Apariencia): Look {
  const comp = composicionDe(apariencia)
  const fondo = fondoDe(apariencia)
  const elegida = tintaDe(apariencia, fondo)
  const tinta = colorDeTinta(elegida)
  const alfa = alfaDe(apariencia, comp)
  const inicial = toHex(fondo) === APARIENCIA_INICIAL.fondo && elegida === 'oscuro'
  return {
    comp,
    vars: {
      '--ov-bg': rgba(fondo, alfa),
      '--ov-ink': toHex(tinta),
      '--ov-ink-soft': toHex(secundario(tinta, parseHex(SUAVE[elegida]) as Rgb, fondo, alfa)),
      '--ov-ink-muted': toHex(secundario(tinta, parseHex(APAGADO[elegida]) as Rgb, fondo, alfa)),
      '--ov-line': inicial ? LINEA_INICIAL : toHex(mezcla(tinta, fondo, 0.72)),
      '--ov-glow': comp === 'pantalla' && elegida === 'oscuro' ? BRILLO : '0'
    }
  }
}

export function sameLook(one: Look, other: Look): boolean {
  if (one.comp !== other.comp) return false
  const keys = Object.keys(one.vars)
  return (
    keys.length === Object.keys(other.vars).length &&
    keys.every((key) => one.vars[key] === other.vars[key])
  )
}

export function lectura(apariencia: Apariencia): Lectura {
  const fondo = fondoDe(apariencia)
  const tinta = tintaDe(apariencia, fondo)
  const alfa = limitar(apariencia.opacidad, 0, 100) / 100
  const opcion = (cual: Tinta): Opcion => ({
    minima: opacidadMinima(fondo, colorDeTinta(cual)),
    contraste: peorContraste(colorDeTinta(cual), fondo, 1)
  })
  const opciones = { oscuro: opcion('oscuro'), claro: opcion('claro') }
  return {
    tinta,
    minima: opciones[tinta].minima ?? 100,
    pantalla: peorContraste(colorDeTinta(tinta), fondo, 1),
    camara: peorContraste(colorDeTinta(tinta), fondo, alfa),
    opciones
  }
}

export function normalizarApariencia(
  raw: unknown,
  base: Apariencia = APARIENCIA_INICIAL
): Apariencia {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const camara = typeof input.camara === 'boolean' ? input.camara : base.camara
  const estilo = input.estilo === 'velo' || input.estilo === 'franja' ? input.estilo : base.estilo
  const fuente =
    typeof input.fuente === 'string' && input.fuente.length <= 200 ? input.fuente : base.fuente
  const pedido = parseHex(input.fondo)
  const previo = parseHex(base.fondo)
  const fondo =
    pedido && legible(pedido)
      ? pedido
      : previo && legible(previo)
        ? previo
        : (parseHex(APARIENCIA_INICIAL.fondo) as Rgb)
  let texto: ColorTexto =
    input.texto === 'auto' || input.texto === 'oscuro' || input.texto === 'claro'
      ? input.texto
      : base.texto
  if (texto !== 'auto' && opacidadMinima(fondo, colorDeTinta(texto)) === null) texto = 'auto'
  const tinta = texto === 'auto' ? tintaAutomatica(fondo) : texto
  const minima = opacidadMinima(fondo, colorDeTinta(tinta)) ?? 100
  const pedida =
    typeof input.opacidad === 'number' && Number.isFinite(input.opacidad)
      ? Math.round(input.opacidad)
      : base.opacidad
  return {
    camara,
    estilo,
    fuente,
    fondo: toHex(fondo),
    opacidad: limitar(Math.max(pedida, minima), 0, 100),
    texto
  }
}
