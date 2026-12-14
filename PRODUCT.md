# Product

<!-- impeccable:product-schema 1 -->

Escrito el 14/12/2026 con el pedido del dueño del proyecto y lo que ya documenta el repo, sin
entrevista aparte: el dueño pidió responder `init` con ese contexto.

## Platform

web

## Users

- **Operador de transmisión de la IEBVP**, durante el culto en vivo. Cuando el pastor menciona
  un versículo, lo busca por referencia y lo saca al aire en segundos, mirando la app de reojo
  mientras sigue la predicación. Nunca puede dudar de qué está al aire.
- **Quienes miran el stream**, muchos desde el celular. No usan la app: ven el overlay achicado
  dentro del video de YouTube.

## Product Purpose

App de escritorio que convierte una referencia escrita (`jn 3 16`, `Juan 3:16-18`, `salmo 23`)
en el versículo en pantalla: lo muestra en un preview a escala, lo emite a OBS con AL AIRE y
vuelve a la escena del culto con VOLVER. Todo corre local y sin internet.

Funciona bien cuando el versículo correcto sale en segundos, el operador sabe en todo momento
qué está al aire y el stream nunca muestra un error: ni negro, ni parpadeo, ni texto cortado o
ilegible.

## Positioning

Está hecha para el flujo concreto de la iglesia y no para presentaciones en general: escena
dedicada en OBS y VOLVER a la escena anterior, cola del culto armada con la lista que pasa el
pastor, emisión en ~1 ms porque el contenido ya está pintado en el overlay antes del click, y
biblias embebidas que no dependen de la red.

## Operating Context

- Notebook de transmisión con la pantalla dividida en tres: la transmisión de YouTube, OBS y
  esta app. La app vive en un tercio, en una ventana angosta y alta: 640×1032 en 1920×1080 al
  100%, 512×816 al 125%, 427×672 al 150% y 455×728 en 1366×768. Resolución y escala reales de
  la notebook: sin confirmar.
- Uso con el culto en marcha: mirada de reojo, lectura a distancia, segundos para actuar.
- Modo compacto de 420×244 para el vivo.
- OBS Studio con obs-websocket 5 en la misma máquina. El overlay es una Browser Source de
  1920×1080 que la app sirve por `localhost`. Versión de OBS de la iglesia: sin confirmar.
- Atajos con memoria muscular: `Enter`, `Ctrl + Enter`, `Esc`, `↑` `↓`, `Alt + ←` `→` y
  `Ctrl + F`.
- Las versiones nuevas llegan solas por auto-update a la notebook de la iglesia.

## Capabilities and Constraints

- Búsqueda por referencia con autocompletado del libro, navegador de libros, cola del culto
  (importar la lista del pastor, reordenar, quitar), historial, preview a escala, AL AIRE y
  VOLVER (a la escena anterior o a una fija), paso de versículo y de cola en vivo, aviso de
  pasaje largo con recorte sugerido, wizard de primer uso y autoconfiguración de la escena.
- La app se recupera sola si OBS abrió antes que ella y si el puerto del overlay está ocupado.
- El renderer corre en Electron 39 (Chromium 142). El overlay corre en el CEF de OBS:
  Chromium 103 en OBS 30, 127 en OBS 31 y 32, 150 en OBS 33. Mientras no se confirme la
  versión de la iglesia, el overlay tiene que funcionar en Chromium 103.
- Sin UI kits, sin Tailwind y sin módulos nativos. Sin comentarios en el código: el
  razonamiento va al `README.md` y al `DESIGN.md`.
- Atajos de teclado, reglas de emisión (qué se emite y cuándo) y el flujo AL AIRE / VOLVER no
  cambian sin el OK del dueño.
- Vocabulario: _al aire_, _VOLVER_, _preview_, _cola del culto_, _escena del versículo_,
  _overlay_, _pasaje largo_, _Browser Source_.
- Abierto: la apariencia del overlay sobre la cámara (composición por defecto y dónde se
  cambia), tema oscuro y que la cola sobreviva a un reinicio de la app.

## Brand Commitments

- Nombre: **Versículos IEBVP**. Icono: una Biblia abierta sobre su tapa (`resources/icon.svg`).
- La identidad actual es vinculante y se evoluciona, no se reemplaza: paleta cálida, Spectral
  más IBM Plex, y el rojo reservado solo para lo que está al aire.
- Textos en español rioplatense con voseo, directos y cortos.
- El overlay por defecto es el look de siempre: fondo pergamino opaco, pantalla completa y sin
  cámara. Nadie ve un cambio en el stream hasta elegirlo.

## Evidence on Hand

- Biblias embebidas en `resources/bibles/`, fuentes en `resources/fonts/`, icono en
  `resources/icon.svg`.
- `design-reference/`: maqueta de la v1, congelada como referencia histórica.
- No hay métricas de uso, analytics ni testimonios. No se inventan.

## Product Principles

1. **Nunca dudar de qué está al aire.** El estado de emisión se lee de reojo y a distancia, y
   el rojo significa una sola cosa.
2. **Nada entre el click y el aire.** Todo lo que se puede preparar antes se prepara antes; el
   click hace lo mínimo.
3. **El stream nunca muestra un error.** Ni negro, ni parpadeo, ni texto ilegible, tampoco en
   el celular.
4. **La memoria muscular se respeta.** Atajos y flujo de emisión cambian solo con acuerdo.
5. **Se arregla sola.** Funciona sin internet y se recupera sin que el operador toque OBS.

## Accessibility & Inclusion

- App: WCAG 2.2 AA, incluidos foco no tapado (2.4.11), alternativa al arrastre (2.5.7) y
  tamaño de objetivo (2.5.8). Operable solo con teclado, con foco visible también con temas de
  contraste de Windows y movimiento reducido. La interfaz se agranda a 150% y 200% sin romperse.
- Overlay: todo el texto llega a 4.5:1 contra el peor fondo posible, porque en el celular se lee
  chico.
