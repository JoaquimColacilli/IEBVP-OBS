---
name: Versículos IEBVP
description: Consola de emisión de versículos para OBS, cálida y sobria, pensada para usarse de reojo con el culto en marcha.
colors:
  desk: "#EAE2D4"
  paper: "#F6F2E9"
  surface: "#FFFDF9"
  surface-sunk: "#F0EADD"
  ink: "#241F19"
  ink-2: "#564C40"
  ink-3: "#8A7E6D"
  line: "#E4DBCB"
  line-strong: "#CFC4AF"
  clay: "#A9714F"
  clay-deep: "#8B5A3C"
  clay-soft: "#F5E8DD"
  clay-line: "#E3CDB9"
  sage: "#5F7A5C"
  sage-soft: "#E7EEE3"
  sage-line: "#CBD9C4"
  amber: "#9A6B21"
  amber-soft: "#F7ECD8"
  amber-line: "#E6D2AE"
  live: "#C33A2E"
  live-deep: "#9E2A20"
  live-soft: "#FBE7E3"
  live-line: "#EFC4BD"
  ov-bg: "#F7F3EA"
  ov-ink: "#211D17"
  ov-ref: "#8A7B66"
  ov-muted: "#A2957F"
  ov-line: "#DED3BF"
typography:
  display:
    fontFamily: "Spectral, Georgia, 'Times New Roman', serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1.2
  headline:
    fontFamily: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    letterSpacing: "0.18em"
  title:
    fontFamily: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.18em"
  mono:
    fontFamily: "'IBM Plex Mono', Consolas, 'Courier New', monospace"
    fontSize: "11px"
    fontWeight: 400
    letterSpacing: "0.06em"
  scripture:
    fontFamily: "Spectral, Georgia, 'Times New Roman', serif"
    fontSize: "72px"
    fontWeight: 400
    lineHeight: 1.32
    letterSpacing: "-0.004em"
  scripture-meta:
    fontFamily: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    letterSpacing: "0.18em"
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "14px"
  pill: "999px"
spacing:
  "1": "2px"
  "2": "4px"
  "3": "8px"
  "4": "12px"
  "5": "16px"
  "6": "20px"
  "7": "24px"
  "8": "32px"
  "9": "40px"
  "10": "48px"
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 20px"
    height: "36px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0 20px"
    height: "36px"
  button-clay:
    backgroundColor: "{colors.clay}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    padding: "0 20px"
    height: "36px"
  button-disabled:
    backgroundColor: "{colors.surface-sunk}"
    textColor: "{colors.ink-3}"
  air:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.headline}"
    rounded: "{rounded.md}"
    height: "76px"
  air-live:
    backgroundColor: "{colors.live}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    height: "76px"
  back:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-3}"
    rounded: "{rounded.md}"
    height: "76px"
    width: "208px"
  back-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    height: "76px"
  search-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "52px"
  chip:
    backgroundColor: "{colors.clay-soft}"
    textColor: "{colors.clay-deep}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "24px"
  status-ok:
    backgroundColor: "{colors.sage-soft}"
    textColor: "{colors.sage}"
    rounded: "{rounded.pill}"
    height: "26px"
  status-off:
    backgroundColor: "{colors.amber-soft}"
    textColor: "{colors.amber}"
    rounded: "{rounded.pill}"
    height: "26px"
  status-live:
    backgroundColor: "{colors.live}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
    height: "26px"
  banner:
    backgroundColor: "{colors.amber-soft}"
    textColor: "{colors.amber}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "20px"
  queue-item-selected:
    backgroundColor: "{colors.clay-soft}"
    textColor: "{colors.ink}"
    padding: "12px 16px"
  queue-item-live:
    backgroundColor: "{colors.live-soft}"
    textColor: "{colors.live-deep}"
    padding: "12px 16px"
  overlay:
    backgroundColor: "{colors.ov-bg}"
    textColor: "{colors.ov-ink}"
    typography: "{typography.scripture}"
    width: "1920px"
    height: "1080px"
---

# Design System: Versículos IEBVP

Estado del sistema tal como está implementado en la v1.2.1, documentado el 14/12/2026 antes de
la revisión de UX y apariencia. Los tokens de la app viven en `src/renderer/src/styles/tokens.css`
y los del overlay en `resources/overlay/tokens.css`. `design-reference/` queda como referencia
histórica de la v1.

## Overview

**Creative North Star: "El atril de transmisión"**

Un atril donde se apoya la Escritura dentro de una cabina de control: papel cálido, tinta oscura
y una sola luz roja que se prende cuando algo sale al aire. La interfaz trabaja como un
instrumento: densa pero tranquila, con superficies de papel en capas y detalles precisos en vez
de decoración. Lo que se lee en voz alta, el versículo, va en serif; todo lo que se opera va en
sans y mono.

El overlay es la otra mitad del sistema: una hoja de pergamino a pantalla completa con el
versículo centrado en Spectral, la referencia en mayúsculas espaciadas debajo y el crédito de la
versión al pie. Entra subiendo apenas y desvaneciéndose; nunca se reemplaza en caliente.

**Key Characteristics:**

- Paleta cálida de papel, tinta y arcilla; el verde salvia y el ámbar solo informan estado.
- El rojo existe únicamente para _al aire_: botón, chip, fila de la cola, borde de la ventana.
- Spectral para Escritura y títulos, IBM Plex Sans para operar, IBM Plex Mono para atajos y
  etiquetas técnicas.
- Superficies planas con capas tonales y bordes finos; sombras muy suaves.
- Densidad de escritorio pensada para 1100×720, que se achica por pasos hasta 360×240.

## Colors

Papel y tinta como base, arcilla como único acento de interacción y tres colores de estado con
significados que no se mezclan.

### Primary

- **Arcilla** (`clay`): acento de interacción. Borde de foco del buscador, selección en la cola,
  pasos activos del wizard, botón secundario de acción (`button-clay`). Su versión profunda
  (`clay-deep`) es el color de los enlaces y del texto de los chips; la suave (`clay-soft`)
  pinta el fondo de lo seleccionado.

### Secondary

- **Salvia** (`sage`): conexión establecida y confirmaciones. Pill de _OBS conectado_, badge
  _Predeterminada_, pasos hechos del wizard.

### Tertiary

- **Ámbar** (`amber`): avisos que piden atención sin ser error. Sin conexión a OBS, pasaje que
  no entra en pantalla.

### Live

- **Rojo al aire** (`live`, `live-deep`, `live-soft`, `live-line`): exclusivo de la emisión.

### Neutral

- **Escritorio** (`desk`): el fondo más hundido, detrás de todo.
- **Papel** (`paper`): fondo de la ventana y de los campos en formularios.
- **Hoja** (`surface`): barra de título, cola, tarjetas, botones.
- **Papel hundido** (`surface-sunk`): estados deshabilitados, pills neutras, hover de filas.
- **Tinta** (`ink`), **tinta media** (`ink-2`) y **tinta suave** (`ink-3`): texto principal,
  secundario y terciario. `ink` también rellena el botón primario y AL AIRE en reposo.
- **Línea** (`line`) y **línea marcada** (`line-strong`): separadores y bordes de controles.

### Overlay

- **Pergamino** (`ov-bg`) con un brillo radial blanco arriba, **tinta del versículo**
  (`ov-ink`), **referencia** (`ov-ref`) para la versión y los números de versículo, **crédito**
  (`ov-muted`) y **filete** (`ov-line`) para el rombo separador.

### Named Rules

**La regla del rojo.** El rojo significa _al aire_ y nada más. Ningún error, borrado ni alerta
usa la familia `live`.

**La regla del papel.** Las superficies son tonos de papel, nunca blanco puro ni gris frío; el
blanco puro aparece solo como texto sobre rojo o arcilla.

**Deuda medida.** `ink-3` da entre 3.31:1 y 3.91:1 según el fondo y se usa como texto; salvia
sobre `sage-soft` da 4.01:1, ámbar sobre `amber-soft` 3.99:1, blanco sobre arcilla 4.07:1,
`line-strong` como borde de campo 1.70:1, y en el overlay `ov-ref` da 3.71:1 y `ov-muted`
2.66:1.

## Typography

**Display Font:** Spectral (con Georgia y Times New Roman)
**Body Font:** IBM Plex Sans (con Segoe UI y system-ui)
**Label/Mono Font:** IBM Plex Mono (con Consolas)

**Character:** Una serif de lectura con aire de libro para la Escritura, y una grotesca técnica
de la misma familia que su mono para todo lo que se opera. El contraste entre las dos separa
lo que se lee de lo que se toca.

### Hierarchy

- **Display** (Spectral 400, 28px, 1.2): títulos de Configuración y del wizard, y el título del
  panel de sin resultados.
- **Headline** (Plex Sans 600, 22px, tracking .18em, mayúsculas): la etiqueta de AL AIRE. El
  campo de búsqueda usa el mismo tamaño en 400.
- **Title** (Plex Sans 600, 16px): títulos de tarjetas y pasos.
- **Body** (Plex Sans 400, 14px, 1.5): descripciones y botones. Las descripciones de tarjeta
  bajan a 13px.
- **Body small** (Plex Sans, 12px): textos de estado, filas de la cola, leyendas.
- **Label** (Plex Sans 600, 11px, tracking .18em, mayúsculas): encabezados de la cola y del
  historial.
- **Mono** (Plex Mono, 11 a 12px): teclas, etiquetas del preview, versión de la app, URL del
  overlay.
- **Scripture** (Spectral 400, 72px a 1920×1080, 1.32): el versículo en el overlay. Escalones
  por largo del pasaje: 88px (`s`), 72px (`m`), 52px (`l`, 1.42) y 42px (`xl`, 1.42).
- **Scripture meta** (Plex Sans, 28px, tracking .18em, mayúsculas): referencia en 600 y
  versión en 500. El crédito va en 20px con tracking .06em.

La escala de la interfaz es 11, 12, 13, 14, 16, 18, 22 y 28px, en píxeles fijos.

### Named Rules

**La regla de la Escritura.** Spectral se reserva para el texto bíblico y los títulos; nunca
para controles.

**La regla de las mayúsculas.** Las mayúsculas van solo en etiquetas cortas y siempre con
tracking de .12em o más.

## Layout

La ventana arranca en 1100×720 y se puede achicar hasta 360×240. Debajo de una barra de título
de 44px hay dos columnas: la principal y la cola del culto, de 320px.

La columna principal apila, en orden: aviso de conexión, buscador con _Libros_ y versión,
línea de la referencia resuelta, aviso de pasaje largo, el escenario (preview 16:9 de hasta
614px de ancho que se mide contra el hueco libre, la barra de versículos y una leyenda), la fila
de AL AIRE y VOLVER (76px de alto, VOLVER de 208px) y los atajos.

La adaptación es por media queries del viewport, de escritorio hacia abajo: la cola pasa a
264px bajo 1080px, a 232px bajo 900px, a 204px bajo 700px y desaparece bajo 560px. Bajo 720px se
ocultan los atajos y la etiqueta de estado de OBS; por alto, bajo 620px y 520px se achican el
campo, AL AIRE y la barra de título.

El modo compacto lleva la ventana a 420×244 con buscador, referencia actual con flechas de la
cola, pasos de versículo y AL AIRE con VOLVER.

El ritmo de espaciado es 4, 8, 12, 16 y 20px dentro de componentes y 20 a 40px entre bloques.

## Elevation & Depth

Sistema plano con capas tonales: escritorio, papel y hoja marcan la profundidad, con bordes de
1px. Las sombras son mínimas y cálidas.

### Shadow Vocabulary

- **Apoyo** (`box-shadow: 0 1px 2px rgba(36,31,25,.06)`): campos, flechas del preview.
- **Flotante** (`box-shadow: 0 4px 14px rgba(36,31,25,.08)`): preview, sugerencias, navegador
  de libros.
- **Anillo de foco** (`box-shadow: 0 0 0 3px #F5E8DD`): campo del buscador y paso activo.
- **Anillo al aire** (`box-shadow: 0 0 0 4px #FBE7E3`): AL AIRE y preview cuando hay emisión.

### Named Rules

**La regla del borde rojo.** Con algo al aire, la ventana entera lleva un borde rojo de 3px.

## Shapes

Esquinas suaves y consistentes: 4px para teclas, etiquetas y botones chicos, 6px para botones y
campos de formulario, 10px para el buscador, AL AIRE, tarjetas y el preview, y pill para estados,
chips y botones de la barra de título. Las flechas del preview son círculos de 34px. En el
overlay, el separador entre referencia y versión es un rombo de 6px.

## Components

### Buttons

- **Shape:** esquinas de 6px, 36px de alto.
- **Default:** hoja con borde `line-strong` y texto tinta.
- **Primary:** relleno tinta con texto papel. **Clay:** relleno arcilla con texto blanco.
- **Disabled:** papel hundido con texto `ink-3`.
- **Link:** texto `clay-deep` subrayado, sin caja.

### AL AIRE y VOLVER

El par central de la app. AL AIRE ocupa todo el ancho libre y 76px de alto: en reposo es tinta
con la etiqueta en mayúsculas y una línea mono debajo que explica su estado (_Ctrl + Enter_,
_Requiere OBS_, _Buscá un versículo_). Al aire se pone rojo, suma un anillo rojo suave y una
baliza blanca que late. VOLVER es una caja de hoja con texto suave que pasa a tinta cuando hay
algo al aire.

### Chips

- **Style:** pill de 24px en `clay-soft` con texto `clay-deep` para la referencia resuelta;
  variante quieta en hoja con borde para los candidatos de sin resultados.

### Estado en la barra de título

Pills de 26px: salvia para _OBS conectado_, ámbar para desconectado, rojo con reloj mono para
_al aire_. En anchos chicos queda solo el punto de color.

### Cola del culto

Filas con número mono, referencia en 13px semibold y un renglón del texto. La seleccionada lleva
fondo `clay-soft` y un filete de 3px a la izquierda; la que está al aire, lo mismo en rojo. Se
reordena arrastrando y cada fila tiene una × que aparece al pasar el mouse.

### Inputs / Fields

- **Style:** el buscador es una caja de hoja de 52px con borde `line-strong` y texto de 22px;
  los campos de formulario son de 38px sobre papel.
- **Focus:** borde arcilla más anillo `clay-soft` de 3px.

### Preview

Marco 16:9 con borde, esquinas de 10px y sombra flotante que contiene el mismo overlay escalado.
Arriba a la izquierda, una etiqueta mono (_Preview_, _Al aire_); a los costados, las flechas de
la cola con la referencia vecina encima.

### Overlay

Hoja de pergamino de 1920×1080 con el versículo centrado en 1500px de medida, la referencia
debajo y el crédito a 64px del borde inferior. Entra en 420ms con una subida de 14px; sale en
280ms. Cambiar de versículo al aire hace la salida completa antes de pintar el siguiente.

## Do's and Don'ts

### Do:

- **Do** usar los tokens de `src/renderer/src/styles/tokens.css` (app) y `resources/overlay/tokens.css` (overlay) para todo color, tamaño, radio y sombra.
- **Do** reservar la familia `live` para lo que está al aire.
- **Do** usar Spectral para el texto bíblico y los títulos, y Plex para los controles.
- **Do** acompañar cada estado de color con una palabra.
- **Do** animar el overlay solo con `opacity` y `transform`.

### Don't:

- **Don't** usar rojo para errores, borrados o alertas.
- **Don't** usar blanco puro ni grises fríos como superficie.
- **Don't** reemplazar el versículo al aire en caliente: siempre salida y entrada.
- **Don't** usar `ink-3` para texto que haya que leer: no llega a 4.5:1.
