import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  APARIENCIA_INICIAL,
  MINIMO_CONTRASTE,
  PRESETS,
  colorDeTinta,
  composicionDe,
  lookOf,
  normalizarApariencia,
  opacidadMinima,
  parseHex,
  peorContraste,
  tintaAutomatica
} from '../src/shared/appearance.ts'

const MINIMAS = { pergamino: 55, arena: 60, noche: 85, tinta: 86, salvia: 88, arcilla: 92 }

function rgbaDe(texto) {
  const [r, g, b, a] = /rgba\(([^)]+)\)/.exec(texto)[1].split(',').map(Number)
  return { color: [r / 255, g / 255, b / 255], alfa: a }
}

test('la opacidad mínima de cada preset es la documentada', () => {
  for (const preset of PRESETS) {
    const fondo = parseHex(preset.color)
    const tinta = colorDeTinta(tintaAutomatica(fondo))
    assert.equal(opacidadMinima(fondo, tinta), MINIMAS[preset.id], preset.nombre)
  }
})

test('la opacidad mínima es el primer valor que llega a 4,5:1 contra negro y blanco', () => {
  for (const preset of PRESETS) {
    const fondo = parseHex(preset.color)
    const tinta = colorDeTinta(tintaAutomatica(fondo))
    const minima = opacidadMinima(fondo, tinta)
    assert.ok(peorContraste(tinta, fondo, minima / 100) >= MINIMO_CONTRASTE, preset.nombre)
    assert.ok(peorContraste(tinta, fondo, (minima - 1) / 100) < MINIMO_CONTRASTE, preset.nombre)
  }
})

test('el peor caso mira la mezcla en sRGB y en luz lineal', () => {
  const fondo = parseHex('#F7F3EA')
  const tinta = parseHex('#211D17')
  const alfa = 0.55
  const srgb = fondo.map((c) => c * alfa)
  const lineal = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const lum = (c) => 0.2126 * lineal(c[0]) + 0.7152 * lineal(c[1]) + 0.0722 * lineal(c[2])
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  const esperado = Math.min(ratio(lum(tinta), lum(srgb)), ratio(lum(tinta), lum(fondo) * alfa))
  assert.ok(Math.abs(peorContraste(tinta, fondo, alfa) - esperado) < 1e-9)
})

test('la apariencia inicial es idéntica a los tokens del overlay', () => {
  const look = lookOf(APARIENCIA_INICIAL)
  assert.equal(look.comp, 'pantalla')
  assert.deepEqual(look.vars, {
    '--ov-bg': 'rgba(247, 243, 234, 1)',
    '--ov-ink': '#211D17',
    '--ov-ink-soft': '#796C5A',
    '--ov-ink-muted': '#766D5D',
    '--ov-line': '#DED3BF',
    '--ov-glow': '0.75'
  })
})

test('todo texto del overlay llega a 4,5:1 en el peor caso', () => {
  const fondos = [...PRESETS.map((preset) => preset.color), '#FFFFFF', '#000000', '#C8102E']
  for (const fondo of fondos) {
    for (const estilo of ['velo', 'franja']) {
      for (const camara of [false, true]) {
        for (const opacidad of [0, 40, 70, 90, 100]) {
          for (const texto of ['auto', 'oscuro', 'claro']) {
            const apariencia = normalizarApariencia({
              ...APARIENCIA_INICIAL,
              fondo,
              estilo,
              camara,
              fuente: 'Culto',
              opacidad,
              texto
            })
            const look = lookOf(apariencia)
            const { color, alfa } = rgbaDe(look.vars['--ov-bg'])
            for (const rol of ['--ov-ink', '--ov-ink-soft', '--ov-ink-muted']) {
              const ratio = peorContraste(parseHex(look.vars[rol]), color, alfa)
              assert.ok(
                ratio >= MINIMO_CONTRASTE,
                `${fondo} ${estilo} ${camara} ${opacidad} ${texto} ${rol} ${ratio.toFixed(2)}`
              )
            }
          }
        }
      }
    }
  }
})

test('sin cámara el fondo es opaco y sin fuente no hay composición sobre cámara', () => {
  const sinFuente = { ...APARIENCIA_INICIAL, camara: true, fuente: '', opacidad: 60 }
  assert.equal(composicionDe(sinFuente), 'pantalla')
  assert.match(lookOf(sinFuente).vars['--ov-bg'], /, 1\)$/)
  const conFuente = { ...sinFuente, fuente: 'Culto', estilo: 'velo' }
  assert.equal(composicionDe(conFuente), 'velo')
  assert.match(lookOf(conFuente).vars['--ov-bg'], /, 0\.6\)$/)
  assert.equal(lookOf(conFuente).vars['--ov-glow'], '0')
})

test('normalizar sube la opacidad al mínimo del color', () => {
  const noche = normalizarApariencia({ ...APARIENCIA_INICIAL, fondo: '#1b1813', opacidad: 40 })
  assert.equal(noche.fondo, '#1B1813')
  assert.equal(noche.opacidad, 85)
  const arcilla = normalizarApariencia({ fondo: '#6E4630' }, noche)
  assert.equal(arcilla.opacidad, 92)
})

test('normalizar rechaza un color con el que ningún texto llega a 4,5:1', () => {
  const gris = normalizarApariencia({ ...APARIENCIA_INICIAL, fondo: '#808080' })
  assert.equal(gris.fondo, APARIENCIA_INICIAL.fondo)
  const previo = normalizarApariencia(
    { fondo: '#808080' },
    { ...APARIENCIA_INICIAL, fondo: '#2F3D31', opacidad: 95 }
  )
  assert.equal(previo.fondo, '#2F3D31')
})

test('normalizar no guarda un color de texto forzado que no llega', () => {
  const claroSobreClaro = normalizarApariencia({ ...APARIENCIA_INICIAL, texto: 'claro' })
  assert.equal(claroSobreClaro.texto, 'auto')
  const oscuroSobreArcilla = normalizarApariencia({
    ...APARIENCIA_INICIAL,
    fondo: '#6E4630',
    texto: 'oscuro'
  })
  assert.equal(oscuroSobreArcilla.texto, 'auto')
  const claroSobreNoche = normalizarApariencia({
    ...APARIENCIA_INICIAL,
    fondo: '#1B1813',
    texto: 'claro'
  })
  assert.equal(claroSobreNoche.texto, 'claro')
})

test('normalizar ignora basura y conserva lo válido', () => {
  const base = { ...APARIENCIA_INICIAL, fuente: 'Culto', camara: true }
  const limpio = normalizarApariencia(
    {
      camara: 'si',
      estilo: 'tarjeta',
      fuente: 42,
      fondo: 'rojo',
      opacidad: Number.NaN,
      texto: 'negro'
    },
    base
  )
  assert.deepEqual(limpio, base)
  assert.deepEqual(normalizarApariencia(null), APARIENCIA_INICIAL)
  assert.equal(normalizarApariencia({ opacidad: 250 }).opacidad, 100)
})
