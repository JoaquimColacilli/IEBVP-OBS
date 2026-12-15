# Versículos IEBVP

App de escritorio para el operador de transmisión de la iglesia. Durante el vivo, cuando el
pastor menciona un versículo, el operador lo busca por referencia y lo saca al aire con un
botón: la app manda el texto a un overlay local y cambia la escena de OBS a la escena del
versículo. Con **VOLVER** se restaura la escena anterior.

Todo corre local y sin internet: las biblias están embebidas en la app, las fuentes están
empaquetadas y el overlay es una página servida por `localhost` que OBS muestra como
Browser Source.

## Stack

- **Electron** scaffoldeado con [electron-vite](https://electron-vite.org) (main / preload / renderer con HMR).
- **React + TypeScript** en el renderer, con CSS propio sobre tokens. Sin Tailwind ni UI kits.
- **obs-websocket-js** en el main para hablar con OBS (protocolo v5, puerto 4455).
- **express + ws** en el main para servir el overlay y pushearle el versículo en tiempo real.
- **bible-passage-reference-parser** (build `es`) para parsear referencias.
- **electron-store** para persistir la configuración, la ventana y la cola.
- Biblias en JSON embebido con carga lazy. Sin módulos nativos, así que no hay rebuilds de Electron.
- Tests unitarios con `node --test`, que corre TypeScript directo desde `src/shared/`.

Seguridad estándar de Electron: `contextIsolation` prendido, `nodeIntegration` apagado y todo
el tráfico renderer ↔ main pasa por el preload con `contextBridge`. Lo que llega del renderer
(ajustes, apariencia, cola) se valida en el main antes de usarlo o guardarlo.

## Cómo correrla

```bash
npm install
npm run dev
```

`npm run build` corre el typecheck y compila los tres procesos; `npm test` corre los tests
unitarios; `npm run build:win` arma el instalador (ver _Versiones y actualizaciones_).

En el primer arranque la app abre el **asistente de primer uso**. Si OBS no está corriendo, el
botón _Configuración_ de la barra de título sale del asistente y deja la app en la pantalla
principal, en estado desconectado: buscar versículos funciona sin OBS, solo emitir requiere
conexión.

### Atajos

| Tecla               | Acción                                                                    |
| ------------------- | ------------------------------------------------------------------------- |
| `Enter`             | buscar la referencia escrita; si hay algo al aire, además la saca al aire |
| `Ctrl + Enter`      | sacar al aire lo que está en la vista previa                              |
| `Esc`               | VOLVER; si el foco está en otro control, primero vuelve al buscador       |
| `↑` `↓`             | anterior o siguiente de la cola; si hay algo al aire, cambia en vivo      |
| `Alt + ←` `→`       | versículo anterior o siguiente del capítulo; si hay algo al aire, en vivo |
| `Ctrl + F`          | ir al buscador desde donde sea, con lo escrito seleccionado               |
| `Ctrl + +` `−` `0`  | agrandar, achicar o volver al tamaño normal de la app (de 80 % a 200 %)   |
| `↑` `↓` en una fila | pasar a otra fila de la cola                                              |
| `Alt + ↑` `↓`       | con el foco en una fila, moverla                                          |

`Esc`, `↑` `↓` y `Alt + ←` `→` actúan solo con el foco en el buscador o fuera de los controles.
Con el foco en un botón, una lista o un campo, `Esc` primero devuelve el foco al buscador y las
flechas hacen lo suyo en ese control, así que recorrer la cola con el teclado, elegir versión o
pegar una lista nunca dispara nada al aire. `Ctrl + F` y `Ctrl + Enter` funcionan siempre. En
Configuración, `Esc` también hace VOLVER y te trae a la consola; si estás en un campo, el primer
`Esc` sale del campo y el segundo hace VOLVER. El botón `?` junto a los atajos muestra la lista
completa.

## Durante el culto

**Buscar.** El campo entiende abreviaturas (`jn 3 16`), referencias completas
(`Juan 3:16-18`), rangos y capítulos enteros (`salmo 23`, `1co 13`). Mientras se escribe el
nombre de un libro pasan dos cosas: si lo tipeado deja **una sola** opción posible, la app
escribe el nombre entero en el campo (`salm` pasa a ser `Salmos `, listo para tipear el
capítulo) y si el operador sigue escribiendo el nombre de memoria esas letras se absorben en
vez de duplicarse; si quedan **varias** opciones, se despliega la lista de libros que empiezan
así (`j` muestra Josué, Jueces, Job, Jeremías, Joel, Jonás y Juan) y se elige con `↑` `↓` +
`Enter` o con el mouse. Después de `Enter` lo escrito queda seleccionado: la próxima cita se
tipea encima, sin borrar.

**Navegador de libros.** El botón _Libros_ (en la columna angosta, el icono del libro) abre un
panel con los 66 libros (con filtro), sus capítulos y sus versículos, para llegar a una cita sin
escribir nada. También hay un atajo a _capítulo completo_.

**Cola del culto.** Cada referencia que se resuelve entra en la cola. Cada fila tiene flechas
para subirla o bajarla y una `×` para quitarla; también se reordena arrastrando o, con el foco
en la fila, con `Alt + ↑` `↓`. _Vaciar_ borra la cola entera (pide confirmación) e _Importar_
abre un cuadro donde pegar la lista que pasa el pastor: una referencia por línea, admite viñetas
(`-`, `•`) y numeración (`1.`, `2)`). Al confirmar informa cuántas entraron, cuántas ya estaban y
cuáles no pudo resolver.

La cola **se guarda sola** en cada cambio. Si la app se cierra —a propósito, por una
actualización o porque se colgó la PC—, al volver a abrirla la cola arranca vacía pero arriba
aparece _Cola de las 19:42 · 12 citas_ con un botón **Restaurar**. Restaurar vuelve a buscar
cada cita en su versión y las suma al final de lo que haya, sin repetir y **sin emitir nada**.
La `×` descarta la oferta. Solo se ofrecen colas de las últimas 24 horas.

Un **clic** en una fila la trae a la vista previa y, si ya hay algo al aire, la manda al aire
en el acto: es el camino corto cuando el pastor saltea el orden de la lista. Con nada al aire
el clic solo llena la vista previa, para que no se arranque una emisión sin querer.

**Cambiar de versículo.** Debajo de AL AIRE hay dos grupos de flechas, y cada flecha dice a
dónde lleva antes de tocarla:

- **Versículo** recorre el capítulo que está en pantalla: a la izquierda el anterior, a la
  derecha el siguiente, con la referencia exacta. `Alt + ←` y `Alt + →` son el atajo. Al
  principio o al final del capítulo la flecha se apaga: la barra no salta de capítulo.
- **Cola** pasa a la fila anterior o siguiente y muestra la posición (_COLA 3/5_). `↑` `↓`
  hacen lo mismo.

Si hay algo al aire, las flechas cambian el versículo **en vivo**: sale el actual y entra el
siguiente, sin tocar la escena de OBS. El paso respeta el largo de la cita: desde `Juan 3:16` el
siguiente es `Juan 3:17`, y desde `Juan 3:16-18` es `Juan 3:19-21`.

**AL AIRE.** Saca al aire lo que está en la vista previa y cambia OBS a la escena del
versículo. El botón se apaga y dice por qué cuando no se puede: _Falta conectar OBS_ sin
conexión, _Falta cargar el overlay_ si la Browser Source no está mostrando la página, _No entra
entero_ si el pasaje no cabe. Apretarlo con la misma cita que ya está al aire no hace nada: no parpadea ni
reinicia el reloj. Si OBS no confirma el cambio de escena, el versículo no cuenta como al aire
y la app lo avisa. Si OBS igual cambia de escena, pero tarde, la app lo toma como al aire con el
texto oculto y lo explica: `Enter` muestra la cita y VOLVER sale.

**Buscar estando al aire.** Con algo al aire, resolver una referencia la emite en el mismo
gesto: `Enter` en el buscador, elegir del navegador de libros o tocar una fila de la cola. Hay
dos excepciones: **cambiar la versión no emite** (la cita en la versión nueva queda en la vista
previa hasta que se presione AL AIRE) y un pasaje que no entra no sale.

**VOLVER.** Saca el texto y devuelve OBS a la escena anterior (o a la escena fija, según
Configuración). Si en el medio el operador cambió de escena a mano en OBS, la app lo nota: el
versículo sale del aire con un aviso y VOLVER ya no toca la escena que se eligió en OBS. VOLVER
siempre sale de la escena del versículo: si OBS ya estaba en ella al emitir, vuelve a la última
escena que se usó antes. También cancela un cambio de versículo que esté en curso.

**Ocultar texto.** Con algo al aire aparece el botón _Ocultar texto_: saca el texto y deja la
escena del versículo con el fondo, sin volver a la cámara. Desde ahí `Enter` emite la cita del
buscador y VOLVER sale del aire. El enlace _Limpiar_ de la línea de estado ya no toca el aire:
solo vacía el buscador y la vista previa.

**Pasajes largos.** La app mide cada pasaje con el mismo CSS del overlay. Si no entra en
pantalla no puede salir entero: la vista previa lo marca _NO ENTRA ENTERO_ y la línea de estado
ofrece **Partir en N**, que lo divide por versículos en partes que sí entran y las pone en la
cola en su lugar, listas para recorrer con `↑` `↓`. En la franja sobre la cámara el límite es
más corto: tres líneas.

**Cerrar o actualizar estando al aire.** La app pregunta antes. Si se confirma, hace lo mismo
que VOLVER antes de cerrar o de instalar la actualización.

**Historial.** Arranca colapsado para no comerse la columna; se abre desde su encabezado y
tiene un _Borrar historial_. No se guarda entre sesiones.

## Fondo y cámara

El botón **Fondo y cámara**, el de la paleta arriba a la derecha de la vista previa (con la
ventana angosta queda solo el ícono), abre un cuadro con todo lo que define cómo sale el texto en
el stream; también se llega desde Configuración. Arriba del cuadro hay dos vistas hechas con el
overlay real: el versículo a pantalla completa y sobre la cámara, con una foto de OBS o, si
todavía no hay, con un dibujo de ejemplo. La composición que está en uso lleva la marca
_Elegida_. Cada cambio se guarda al tocarlo, sin botón de guardar.

- **Color de fondo.** Seis colores (Pergamino, Arena, Noche, Tinta, Salvia y Arcilla) y _Otro_,
  que abre el selector de color de Windows. Un color con el que ninguna letra llega al mínimo se
  rechaza con un aviso y queda el anterior.
- **Color de la letra.** _Automática_ elige la que más contraste tiene con el fondo; también se
  puede forzar oscura o clara. La que no llega al mínimo aparece apagada y dice _no se lee con
  este fondo_.
- **La cámara atrás del versículo**, en cuatro pasos: qué va atrás (una cámara, un video o
  cualquier escena de OBS), cómo se ve (**franja**, una banda abajo que deja ver al predicador y
  parte los pasajes de más de tres líneas, o **velo**, toda la pantalla con la cámara atenuada
  detrás), cuánto tapa el fondo y el interruptor que pone el versículo sobre la cámara.

En ventanas de 600 px de alto o más, las dos vistas quedan fijas arriba mientras se recorren las
opciones; en ventanas más bajas se desplaza el cuadro entero. Si la consola está tan baja que
oculta el monitor, el cuadro se abre desde Configuración.

**El contraste mínimo es de 4,5:1 siempre**, aunque detrás haya una imagen muy clara o muy
oscura: la app calcula el peor caso (fondo mezclado con negro puro y con blanco puro) y no deja
bajar la opacidad de ahí. Con Pergamino el mínimo es 55 %; con Noche, 85 %; con Arcilla, 92 %.
El mismo cálculo corre en el main al guardar, así que un valor inválido nunca llega al overlay.

La app agrega la cámara **abajo de todo** en la escena «Versículo» y solo la prende cuando el
versículo va sobre la cámara, con el interruptor del cuadro o con el selector _Pantalla /
Cámara_ que aparece junto a la vista previa de la consola; nunca toca otras escenas, y conectar
dos veces no la duplica. La foto de la cámara es una captura de OBS que se pide solo cuando hace
falta y nunca al aire: al abrir el cuadro o elegir otra fuente, al elegir _Cámara_ en la consola
o al tocar _Sacar otra foto_.

Cambiar el fondo, la opacidad o el color del texto al aire se aplica en vivo, con un fundido y
sin parpadeo. Cambiar de composición (_Pantalla_ o _Cámara_, franja o velo) o de fuente de la
cámara **espera a que el versículo salga del aire** y OBS deje la escena del versículo: mientras
tanto la consola lo marca _cambia al volver_ y el cuadro lo avisa.

La referencia sale a 40 px y el versículo a 60 px o más en el lienzo de 1080 de alto, para que
se lea en un celular. La única excepción es un versículo solo que no entra ni así: como no se
puede partir, baja a 52 px.

## Ventana, tamaño y tema

**Barra de título nativa.** Minimizar, maximizar y cerrar son los botones de Windows, con
_Snap Layouts_ al pasar el mouse por maximizar. La altura de la barra (40 px) tiene que
coincidir con el token `--barra-h` de `src/renderer/src/styles/tokens.css`: si se cambia uno hay
que cambiar el otro, en `src/main/window.ts`.

**Recuerda dónde estaba.** La app vuelve a abrir en la posición y el tamaño en que se cerró, y
maximizada si lo estaba. Si esa posición ya no cae en ninguna pantalla (se desconectó un
monitor), abre centrada.

**Una columna para la ventana angosta.** La PC del culto tiene OBS, YouTube y esta app en la
misma pantalla, así que la ventana suele quedar en un tercio angosto y alto. Hasta 899 px de
ancho la consola es una sola columna: buscador, estado, vista previa, AL AIRE y VOLVER, los
pasos de versículo y de cola, y la cola abajo. Desde 900 px la cola pasa al costado. Las piezas
se adaptan con container queries a su propio ancho, probadas de 427 a 760 px: la vista previa
escala, las etiquetas se acortan y la cola, si queda muy baja, se vuelve un botón que la abre
flotando.

**Zoom.** `Ctrl + +` y `Ctrl + −` agrandan o achican toda la app en pasos de 80 % a 200 %, y
`Ctrl + 0` la vuelve al 100 %. Se guarda entre sesiones y la barra de título acompaña el tamaño.

**Modo compacto.** El botón _Compacta_ de la barra de título deja la ventana en 420 × 264,
pegada a donde estaba su borde derecho, con lo que se usa con el culto en marcha: el buscador,
AL AIRE y VOLVER, y los pasos de versículo y de cola. El estado usa textos cortos y el borde
rojo de _al aire_ sigue estando. En compacto no se puede maximizar y la ventana se achica hasta
320 × 190. El mismo botón, que en compacto muestra el icono de ampliar, vuelve al tamaño
anterior. El modo no se guarda: la app siempre abre en tamaño normal.

**Tema de la consola.** En Configuración: _Claro_ (el de siempre, por defecto), _Oscuro_ o
_Como Windows_. Cambia solo esta ventana; el versículo en el stream se ve igual en los tres.

## Configurar OBS

1. En OBS: menú **Herramientas → Configuración del servidor WebSocket** (no está en _Ajustes_).
   Tildar **Habilitar servidor WebSocket**, dejar el puerto en `4455` y copiar la contraseña
   con **Mostrar información de conexión**: la genera OBS solo, no hay que inventarla. Se puede
   reemplazar por una propia o desactivar la autenticación y dejar el campo vacío en la app.
2. En la app: cargar host, puerto y contraseña, y presionar _Conectar_ (o _Probar conexión_
   desde Configuración).
3. Presionar **Crear la escena**. La app lee el lienzo de OBS y crea:
   - una escena llamada `Versículo`;
   - una Browser Source llamada `Overlay versículo` **del tamaño del lienzo** (1920×1080,
     1280×720 o el que tenga OBS), apuntando a `http://localhost:4780/overlay.html?live=1`,
     con **Apagar la fuente cuando no esté visible** y **Refrescar el navegador cuando la
     escena se active** desactivados (`shutdown` y `restart_when_active` en `false`).

   Si la escena ya existe a mano, se puede elegir de la lista en lugar de crearla. Con algo al
   aire no se puede recrear: primero hay que volver.

4. Elegir qué hace **VOLVER**: restaurar la escena que estaba activa antes de emitir (default)
   o ir siempre a una escena fija. La escena de retorno se captura en el momento de emitir y
   nunca es la del versículo: si OBS ya estaba en esa escena, se toma la última que se usó antes.

Esos dos tildes son la diferencia entre una transición fluida y un freezazo: con cualquiera de
los dos activado, OBS levanta el Chromium embebido recién al cambiar a la escena y paga la
carga de la página, la conexión al websocket y las fuentes justo durante la transición. Por eso
la app no confía en cómo quedó configurada la fuente: **cada vez que se conecta a OBS lee los
settings de esa Browser Source y, si alguno de los dos está activado, los apaga**. Solo toca
esas dos claves y el puerto de la URL (ver abajo); el resto de la configuración (CSS propio,
audio) queda como estaba, y si ya estaban bien no escribe nada. Si en OBS se renombra la escena
o la fuente, la app sigue el nombre nuevo.

El server del overlay escucha en `127.0.0.1` en el puerto **4780**, configurable en
Configuración. Si el puerto está ocupado o Windows lo tiene reservado (pasa con Hyper-V, WSL o
Docker, y el rango reservado puede cambiar en cada arranque), la app prueba los diez siguientes
y, si ninguno sirve, usa uno libre que le asigna el sistema; en todos los casos muestra el que
quedó activo. Al cambiar el puerto el server viejo corta todas sus conexiones: el Chromium de
OBS deja sockets abiertos sin usar que, si no, lo dejaban esperando para siempre. Rutas útiles:
`/overlay.html?live=1` (la que va en OBS), `/overlay` (la misma página) y `/ws` (el websocket
por donde viaja el versículo).

### Si OBS se abre antes que la app

La Browser Source carga la página del overlay **una sola vez**: cuando se crea, que es al abrir
OBS o al autoconfigurar. Si en ese momento la app no está corriendo —lo normal después de
prender la PC, cuando se abre OBS primero—, la carga falla, OBS deja la fuente en blanco
transparente y no vuelve a intentar: la escena del versículo salía **negra** aunque la app se
abriera después.

La app se encarga sola. Cada vez que se conecta a OBS:

1. **Revisa la URL de la Browser Source.** Si no apunta a `localhost` o `127.0.0.1` en el puerto
   donde está escuchando el overlay, le corrige ese origen y OBS recarga la página. El camino y
   los parámetros (`&debug=1`, por ejemplo) se respetan.
2. **Revisa que la página esté conectada.** Si a los 2 s ninguna página está conectada al
   websocket del overlay, aprieta el _Actualizar_ de la Browser Source (`refreshnocache` por
   obs-websocket) y vuelve a mirar a los 4, 8, 15 y 30 s. Son cinco recargas como mucho; después
   espera al próximo evento.
3. **Revisa que la página sea la de esta versión.** Cada página se presenta con el build del
   overlay que tiene cargado; si quedó una de una versión anterior de la app, la recarga.

Lo mismo corre cuando la página se desconecta con OBS conectado y cuando el server del overlay
cambia de puerto. Solo recarga si **no hay ninguna página al día conectada**, así que nunca
interrumpe un versículo al aire. Mientras no haya ninguna, AL AIRE queda apagado con _Falta
cargar el overlay_: emitir a una escena negra es peor que no emitir.

_Crear la escena_ también repara sin borrar nada: si la Browser Source existe pero no está en la
escena la vuelve a agregar, si estaba oculta la muestra, si cambió el lienzo la vuelve a ajustar
y si la página no está conectada la recarga.

## Archivos que guarda la app

En `%APPDATA%\versiculos-iebvp\`:

| Archivo        | Qué guarda                                                          |
| -------------- | ------------------------------------------------------------------- |
| `ajustes.json` | conexión con OBS, escenas, puertos, versión, apariencia, tema, zoom |
| `ventana.json` | posición, tamaño y si estaba maximizada                             |
| `obs.json`     | qué fuente de cámara agregó la app a la escena del versículo        |
| `cola.json`    | la última cola, con la hora, para ofrecer restaurarla               |

Si alguno se daña, la app **abre igual**: lo descarta y arranca con los valores de fábrica de
ese archivo. Con `ajustes.json` eso significa volver al asistente y cargar de nuevo la
contraseña de OBS; con los otros tres, perder solo la ventana, la cámara o la cola guardadas.
Antes de la 1.3.0 un archivo dañado dejaba la app sin arrancar.

## Estructura

```
├── design-reference/          maqueta de la v1, congelada como historia
├── resources/
│   ├── bibles/                RVR1960.json, NVI.json, RVR1909.json + index.json
│   ├── fonts/                 woff2 locales + fonts.css
│   └── overlay/               la página que sirve express y muestra OBS
│       ├── tokens.css         tokens del overlay (--ov-*), compatibles con Chromium 103
│       ├── ov.css             el overlay en sí: lo usan OBS y la preview de la app
│       └── overlay.css        solo la página: fondo transparente y escalado
├── scripts/
│   ├── books.mjs              tabla canónica de los 66 libros en español
│   ├── build-bibles.mjs       baja y normaliza las biblias
│   └── build-fonts.mjs        baja los woff2 de Google Fonts
├── test/                      tests unitarios (node --test)
└── src/
    ├── main/
    │   ├── air.ts             flujo AL AIRE / VOLVER y seguimiento de la escena de OBS
    │   ├── bible/             carga lazy de versiones + parser y búsqueda
    │   ├── config.ts          ajustes en electron-store, validados
    │   ├── ipc.ts             canales expuestos al renderer
    │   ├── leave.ts           confirmación al cerrar o actualizar al aire
    │   ├── look.ts            apariencia del overlay y cambios que esperan a volver
    │   ├── obs/service.ts     conexión, escenas, autoconfiguración y cámara
    │   ├── overlay/server.ts  express + websocket, con el build de cada página
    │   ├── queue.ts           guardado de la cola
    │   ├── theme.ts           tema claro, oscuro o el de Windows
    │   ├── timing.ts          medición de los pasos del vivo, solo sin empaquetar
    │   ├── window.ts          barra nativa, tamaños, posición y modo compacto
    │   └── zoom.ts            Ctrl + y Ctrl −
    ├── preload/               contextBridge → window.versiculos
    ├── renderer/              React: consola, compacto, fondo y cámara, configuración, asistente y novedades
    └── shared/                tipos, contraste de la apariencia, pasajes y cola, para los tres procesos
```

## Datos de las biblias

`node scripts/build-bibles.mjs` baja las versiones originales (las cachea en
`scripts/.cache/`, ignorada por git) y las normaliza a un esquema propio.

**Fuentes.** RVR1960 y NVI salen de [mrk214/bible-data-es-spa](https://github.com/mrk214/bible-data-es-spa).
Ese repo no publica RVR1909, así que esa versión sale de la API pública de
[getbible v2](https://api.getbible.net/v2/valera.json) (`valera`, Reina-Valera 1909).

**`resources/bibles/index.json`** lista las versiones instaladas:

```json
{
  "schema": 1,
  "versions": [
    {
      "id": "RVR1960",
      "name": "Reina-Valera 1960",
      "publisher": "Sociedades Bíblicas Unidas",
      "credit": "RVR1960 © Sociedades Bíblicas Unidas",
      "source": "https://github.com/mrk214/bible-data-es-spa",
      "file": "RVR1960.json",
      "books": 66,
      "verses": 31104
    }
  ]
}
```

`credit` es el string que el overlay imprime al pie. `index.json` se lee al arrancar; cada
`<ID>.json` se lee recién cuando esa versión se usa por primera vez y queda en memoria.

**`resources/bibles/<ID>.json`** repite esa metadata y agrega los libros:

```json
{
  "schema": 1,
  "id": "RVR1960",
  "name": "Reina-Valera 1960",
  "publisher": "Sociedades Bíblicas Unidas",
  "credit": "RVR1960 © Sociedades Bíblicas Unidas",
  "source": "https://github.com/mrk214/bible-data-es-spa",
  "books": [
    {
      "id": "JHN",
      "osis": "John",
      "name": "Juan",
      "abbrevs": ["jn", "jua", "juan", "sjuan", "sanjuan"],
      "chapters": [["En el principio era el Verbo…", "…"], ["…"]]
    }
  ]
}
```

- `id` es el código USFM del libro y `osis` el que devuelve el parser de referencias.
- `name` y `abbrevs` son los de `scripts/books.mjs`, iguales en las tres versiones, para que
  una misma referencia se escriba y se lea igual sin importar la versión activa.
- `chapters[c-1][v-1]` es el texto del versículo `c:v`. Los versículos que una versión no
  trae (la NVI omite dieciséis) quedan como string vacío y la búsqueda los saltea.

## Búsqueda de referencias

El parser es `bible-passage-reference-parser` con el build de español, que entiende tanto
`jn 3 16` como `Juan 3:16`, `juan 3:16-18`, `salmo 23` o `1co 13`. Sobre eso hay una capa
propia (`src/main/bible/reference.ts`) que valida el rango contra la versión activa, arma el
HTML del pasaje (`<span class="ov-num">` para la numeración de los rangos) y, cuando no hay
match, genera el diagnóstico de la pantalla _sin resultados_: `jn 3 116` responde «Juan tiene
36 versículos en el capítulo 3» y ofrece _Juan 3:16_, _Juan 3:11_ y _Juan 11:6_.

Toda referencia que arma la app (la de cada pasaje, la de cada parte y la de cada paso) se
vuelve a encontrar igual al buscarla: eso es lo que permite guardar la cola como texto y
restaurarla después.

## Overlay

Su CSS está en un solo lugar: `ov.css` sobre los tokens `--ov-*` de `tokens.css`, y la preview
de la app importa esos mismos dos archivos, así que lo que se ve en la app es lo que sale en
OBS. Esos archivos tienen que andar en el Chromium 103 de OBS 30: nada de `color-mix()`,
`light-dark()`, nesting ni container queries. La app no manipula el DOM del overlay: le manda
mensajes por websocket (`contenido`, `mostrar`, `ocultar`, `apariencia`, y `estado` al
conectarse) y la página aplica las clases `is-visible` / `is-leaving`.

**Secuencia de emisión.** El versículo viaja al overlay apenas aparece en la vista previa, no al
apretar AL AIRE: la página lo pinta con el overlay todavía oculto, así que el HTML, el salto de
línea y las fuentes ya están resueltos antes del click. Apretar AL AIRE manda `mostrar` y
`SetCurrentProgramScene`, nada más —la escena que estaba activa sale del cache que alimentan
los eventos de obs-websocket, no de un pedido en el momento—. Del lado de la app el click son
**~1 ms**, y lo único que queda en el camino es el round trip del cambio de escena. La 1.3.0
no agregó nada a ese camino: el guardado de la cola, la apariencia y la captura de la cámara
van por fuera.

Si el versículo cambia estando al aire, la página hace la salida (280 ms), recién ahí pinta el
nuevo y hace la entrada: nunca reemplazo en caliente, y el texto no cambia mientras se
desvanece. Esa espera vive en el overlay, no en el handler del click. Lo que va a entrar queda
fijado cuando llega `mostrar`: si en esa espera la vista previa manda otro `contenido`, queda
cargado para el AL AIRE siguiente y no reemplaza al que se mandó, como pasaba en la 1.2.1.
VOLVER manda `ocultar` y restaura la escena 300 ms después, cuando terminó la salida. Un cambio
de color o de fondo al aire se hace con un fundido de la capa del fondo, sin sacar el texto.

**Tamaños.** El versículo usa uno de tres escalones según el largo del texto: 88, 72 o 60 px en
el lienzo de 1080 de alto, y 64 px en la franja. La medición usa el mismo CSS del overlay en un
nodo oculto, con dos límites por composición. Hasta el cómodo (820 px de alto de texto en
pantalla completa y en velo, 470 en la franja) un pasaje sale entero; si lo pasa y tiene varios
versículos, se ofrece partir. Un versículo solo puede llegar al máximo (852 y 540 px) y, si ni
así entra, baja a 52 px.

El overlay solo anima `opacity` y `transform`, con `will-change` en los elementos que se mueven,
y precarga las fuentes al abrir la página (`<link rel="preload">` más `document.fonts.load`) para
no pedir nada por red en el momento de mostrar. Abriendo la URL con `&debug=1` la página loguea
por consola cuánto tardó cada render y cada entrada, que en OBS se ve con el _Inspect_ de la
Browser Source.

Corriendo `npm run dev` la app loguea los tiempos de cada paso:

```
[tiempo] al aire · contenido ya listo 0.00 ms · mostrar 0.16 ms · escena 0.53 ms · total 0.78 ms
[tiempo] volver · ocultar 0.19 ms · total 0.23 ms
```

## Decisiones tomadas

- **Nombre visible**: «Versículos IEBVP». El wordmark de la barra de título es «Versículos».
- **Puerto del overlay**: 4780 por defecto (4455 es de OBS), configurable en Configuración. Si
  el puerto está ocupado la app prueba los diez siguientes y se queda con el primero libre.
- **Una sola instancia.** La app instalada no se abre dos veces: el segundo doble clic trae al
  frente la ventana que ya estaba. Con dos copias abiertas cada una levantaba su overlay en un
  puerto distinto y OBS mostraba el de la que no se estaba usando. En `npm run dev` no se
  aplica, porque electron-vite reinicia el proceso main matando el anterior y levantando el
  nuevo en el mismo instante.
- **Los atajos de navegación dependen del foco.** `Esc`, `↑` `↓` y `Alt + ←` `→` mueven cosas al
  aire, así que solo actúan desde el buscador o con el foco fuera de los controles. Con el foco
  en un control, la tecla es de ese control: es lo que espera alguien que navega con el teclado
  y evita emisiones sin querer.
- **Nada se re-emite solo, ni a mano.** Si lo que se elige ya es lo que está al aire, la app no
  manda nada: evita el parpadeo de salida y entrada y no reinicia el reloj. Desde la 1.3.0 eso
  vale también para AL AIRE apretado con la misma cita.
- **Cambiar la versión no emite.** Es un cambio de configuración, no una elección de qué
  mostrar: la versión nueva espera en la vista previa.
- **Un pasaje que no entra no sale entero.** Antes era un aviso que se podía ignorar, y lo que
  salía al aire era texto cortado. Ahora AL AIRE se apaga y la app ofrece partirlo.
- **Ocultar texto es un botón propio.** Antes lo hacía _Limpiar_ estando al aire, un enlace
  pensado para el buscador que en vivo tenía otro efecto.
- **Seguir a OBS.** Si el operador cambia de escena en OBS con el versículo al aire, la app lo
  toma como que el versículo salió, y VOLVER no le pisa la escena elegida. Y VOLVER siempre
  sale de la escena del versículo: si se emitía estando ya en ella (a mano, o con AL AIRE
  enseguida después de VOLVER), antes se quedaba ahí con la escena vacía.
- **Composiciones: pantalla, franja y velo.** La franja es una banda abajo, dentro de la zona
  segura del lienzo, con el texto a 64 px: deja ver al predicador y se sigue leyendo en un
  celular. El velo cubre todo con la cámara atenuada y es la que más se lee. La franja es la
  composición por defecto al prender la cámara.
- **Los cambios de composición esperan a volver.** Cambiar la geometría con el texto al aire es
  un salto visible en el stream; el color, en cambio, se funde sin que se note.
- **Tema claro por defecto.** El oscuro es opcional para no cambiar nada sin querer el primer
  domingo con la versión nueva. _Como Windows_ existe para quien ya lo usa así en la PC.
- **La cola se guarda en el main, 800 ms después del último cambio**, y lo pendiente se escribe
  al cerrar. Así el guardado nunca cae en medio de un click de AL AIRE. Se guardan solo
  referencia y versión: el texto se vuelve a buscar al restaurar.
- **Restaurar no reemplaza ni emite.** Suma al final lo que falte, como Importar, y deja la
  vista previa y el aire como estaban. La oferta sigue visible aunque ya se haya buscado algo,
  porque después de un corte lo primero que hace el operador es poner la cita del momento.
- **Las novedades se muestran una vez**, solo a quien ya usaba la app: una instalación nueva
  pasa por el asistente y no las ve. Se guarda qué notas se vieron, no la versión de la app,
  así que una 1.3.1 sin cambios de uso no las vuelve a mostrar.
- **Barra nativa en vez de frameless.** Los botones de Windows traen Snap Layouts, el rojo de
  cerrar y el comportamiento de teclado y lector de pantalla del sistema.
- **Rangos entre capítulos** (`jn 3:16-4:2`) no están soportados: la app pide elegir un rango
  dentro de un mismo capítulo.
- **El modo compacto no se persiste.** Guardarlo obligaría a abrir la app en 420 px cuando el
  operador ya no se acuerda de haberlo dejado prendido.
- **Las fuentes están empaquetadas** como `.woff2` locales con `@font-face`: el overlay corre
  sin internet dentro de OBS.
- `electron-store` queda en la 8.x, que es CommonJS y entra en el bundle CJS del main.

## Marca e iconos

El icono es una **Biblia abierta sobre su tapa**: dos páginas en color papel separadas por el
hueco del lomo, apoyadas sobre una banda arcilla que hace de tapa, todo dentro de un cuadrado de
esquinas redondeadas en tinta. Tres masas grandes y tres colores: la silueta se sostiene a 16 px,
que es el tamaño que importa en la barra de tareas, y el fondo oscuro evita que el icono se
pierda contra una barra clara.

El master vive en **`resources/icon.svg`** (sin fuentes, sin `<text>`, sin variables CSS: colores
literales, para que el rasterizador no dependa de nada). De ahí salen todos los tamaños:

```bash
npm run icons
```

que regenera `resources/icon.png` (1024), `resources/icons/icon-{16..1024}.png` y
`resources/icon.ico` con los siete tamaños que usa Windows. Es reproducible: se puede correr
las veces que haga falta y siempre parte del SVG.

Dentro de la app el icono **no se importa como PNG**: `src/renderer/src/components/Brand.tsx`
lo redibuja en SVG inline con `currentColor`, así hereda el color del texto y respeta los
tokens en cualquier fondo.

## Versiones y actualizaciones

La app se distribuye como instalador de Windows (NSIS, por usuario, sin permisos de
administrador):

```bash
npm run build:win   # arma dist/versiculos-iebvp-<version>-setup.exe
npm run release     # lo mismo y además publica la release en GitHub
```

`npm run release` necesita un `GH_TOKEN` con permiso de escritura sobre este repositorio y sube
el instalador, su `.blockmap` y `latest.yml`, con el texto de `build/release-notes.md` como
descripción de la release. Los tres archivos tienen que quedar en la release: `latest.yml` es lo
que consulta el actualizador y el `.blockmap` le permite bajar solo lo que cambió.

Ojo con la diferencia entre **tag** y **release**: el tag es un puntero a un commit y GitHub le
cuelga siempre un «Source code (zip)» automático; la release es lo que lleva el `.exe`. Se puede
publicar una release sobre un tag que ya existe, sin cambiar de versión.

Dentro de la app, `electron-updater` revisa si hay versión nueva al arrancar y cada 30 minutos.
La descarga arranca sola en segundo plano; el pie de la cola muestra el progreso y, cuando
termina, aparece un botón **Instalar vX.Y.Z** en la barra de título que reinicia la app sobre la
versión nueva (con algo al aire, primero pregunta). Si el operador no lo toca, la actualización
se aplica sola la próxima vez que cierre la app. En desarrollo el actualizador queda inactivo:
solo corre empaquetado. El repositorio es público, así que las apps instaladas consultan GitHub
sin credenciales.

El número de versión sale de `package.json` y se muestra al pie de la cola. Para publicar una
versión nueva: subir `version` en `package.json`, escribir `build/release-notes.md`, si cambia
algo que el operador hace de memoria actualizar el aviso de `Novedades.tsx` (y su constante
`NOVEDADES`), y `npm run release`.

### Volver a la 1.2.1 si algo falla un domingo

Para el culto alcanza con los pasos 1 a 3; el 4 evita que la app vuelva sola a la 1.3.0.

1. Con nada al aire, cerrar la app.
2. Bajar el instalador de la 1.2.1 desde la
   [release v1.2.1](https://github.com/JoaquimColacilli/IEBVP-OBS/releases/tag/v1.2.1)
   (`versiculos-iebvp-1.2.1-setup.exe`) y ejecutarlo. La conexión con OBS, las escenas y la
   versión de la Biblia se conservan; la 1.2.1 ignora lo que es solo de la 1.3.0 (apariencia,
   tema, zoom, cola guardada) y lo deja guardado para cuando se vuelva.
3. Abrir la app y confirmar que el pie de la cola dice **v1.2.1**. Si todavía dice v1.3.0,
   desinstalarla desde _Configuración de Windows → Aplicaciones → Versículos IEBVP_ (no borra
   los ajustes) y volver a ejecutar el instalador de la 1.2.1. Si se había usado la cámara
   detrás del versículo, en OBS ocultar esa fuente (el ojo) dentro de la escena «Versículo»: la
   1.2.1 no la maneja.
4. En GitHub, editar la [release v1.3.0](https://github.com/JoaquimColacilli/IEBVP-OBS/releases/tag/v1.3.0)
   y tildar **Set as a pre-release**. Mientras la 1.3.0 sea la última release, la 1.2.1 la baja y
   se actualiza sola al cerrarse; marcada como pre-release, el actualizador vuelve a ver la
   1.2.1 como la última y ninguna app instalada cambia de versión.

Para volver a la 1.3.0 después: destildar el pre-release (y marcarla como _latest_) y la app se
actualiza sola, o ejecutar a mano el instalador de la 1.3.0.

## Fuera de alcance por ahora

Tests end-to-end en el repo (hay unitarios; las pruebas de la interfaz y con OBS real se corren
aparte), instaladores de macOS y Linux, y firma de código: el instalador de Windows sale sin
firmar, así que SmartScreen va a avisar la primera vez.
