La consola ahora entra cómoda en la columna angosta de la notebook del stream, y el versículo se puede poner arriba de la cámara. Ojo, que algunas cosas que hacés de memoria cambian. Van primero en esta lista, y la app te las muestra en un cartel la primera vez que la abrís.

### Descarga

Bajá **`versiculos-iebvp-1.3.0-setup.exe`** y abrilo. Se instala para tu usuario, sin pedir permisos de administrador. Como el instalador no está firmado, Windows SmartScreen va a avisar la primera vez: tocá _Más información → Ejecutar de todas formas_. Si ya tenés una versión anterior, la app baja la nueva sola mientras trabajás y te aparece el botón **Instalar** en la barra de título. La conexión con OBS, las escenas y la versión de la Biblia quedan como estaban.

### Lo que hacés de memoria y ahora cambia

**`Esc`, `↑` `↓` y `Alt + ←` `→` andan desde el buscador.** Si quedaste parado en un botón, en una cita de la cola o en la lista de versiones, el primer `Esc` te trae de vuelta al buscador y el segundo hace VOLVER. Así, elegir una versión o recorrer la cola con el teclado nunca saca nada al aire sin querer. `Ctrl + F` y `Ctrl + Enter` andan siempre. En Configuración, `Esc` también hace VOLVER; si estás escribiendo en un campo, el primero sale del campo.

**Cambiar la versión no saca nada al aire.** Si estás al aire y cambiás de versión, la cita en la versión nueva queda en la vista previa hasta que apretes AL AIRE.

**Apretar AL AIRE con la misma cita que ya está al aire no hace nada.** El texto no parpadea y el reloj no vuelve a cero.

**Si un pasaje no entra en pantalla, no sale entero.** AL AIRE se apaga y dice _No entra entero_, y la consola te ofrece **Partir en N**. Eso lo divide por versículos y deja las partes en la cola, listas para pasar con `↓`.

**_Limpiar_ ya no saca el texto del aire.** Ahora solo vacía el buscador y la vista previa. Para sacar el texto y quedarte en la escena del versículo está el botón nuevo **Ocultar texto**, abajo de AL AIRE.

**Después de `Enter`, lo que escribiste queda seleccionado.** Escribís la próxima cita encima, sin borrar.

**Si cambiás de escena a mano en OBS, el versículo sale del aire solo.** La consola te avisa, y VOLVER ya no te pisa la escena que elegiste en OBS. VOLVER siempre te saca de la escena del versículo, aunque hayas entrado a ella a mano. Y si OBS no llega a pasar a la escena del versículo, la app no lo cuenta como al aire y te lo dice. Si OBS pasa igual pero tarde, la app queda al aire con el texto oculto: `Enter` lo muestra y VOLVER sale.

**Si cerrás o actualizás la app con algo al aire, te pregunta antes.** Si le decís que sí, primero saca el versículo, como si apretaras VOLVER.

**Cada cita de la cola tiene flechas para subirla o bajarla.** Parado en una cita, también con `Alt + ↑` `↓`. Arrastrar sigue andando.

**Si OBS no tiene cargado el overlay, AL AIRE no anda.** El botón dice _Falta cargar el overlay_ y arriba aparece **Recargar overlay**. Antes se podía sacar al aire una escena vacía.

### Lo que cambia en la transmisión

**Letra más grande, para que se lea en un celular.** La referencia sale más grande y el versículo nunca baja de 60 px. El crédito de la versión y los números de versículo tienen más contraste. Fuera de eso, el versículo por defecto se ve igual que en la 1.2.1.

**Fondo y cámara.** El botón nuevo **Fondo y cámara** (el de la paleta, arriba a la derecha de la vista previa) abre un cuadro con dos vistas que muestran cómo sale el versículo: a pantalla completa y sobre la cámara. Ahí elegís el fondo (Pergamino, Arena, Noche, Tinta, Salvia, Arcilla o un color propio) y el color de la letra. La app no te deja elegir una combinación que no se lea bien.

**El versículo sobre la cámara.** En el mismo cuadro, en cuatro pasos: elegís qué va atrás (una cámara o cualquier escena de OBS), si va como **franja** (una banda abajo que deja ver al predicador) o como **velo** (toda la pantalla, con la cámara más tenue atrás), cuánto tapa el fondo, y lo prendés. Después lo prendés y apagás desde la consola, con **Pantalla / Cámara** junto a la vista previa. Si cambiás un color al aire, se ve en vivo con un fundido suave; pasar a la cámara o cambiar entre franja y velo espera a que saques el versículo del aire.

**Autoconfigurar usa el tamaño real de tu lienzo de OBS**, en vez de suponer 1920×1080.

### Y además

- La consola entra en un tercio de la pantalla, con la vista previa arriba y la cola abajo. Si agrandás la ventana, la cola pasa al costado.
- La barra de título es la de Windows, así que maximizar, _Snap_ y el doble clic andan como en cualquier ventana. La ventana se acuerda de dónde la dejaste y de su tamaño.
- **Tema oscuro** para la consola, en Configuración (Claro, Oscuro o Como Windows). El versículo de la transmisión no cambia.
- **La cola se guarda sola.** Si la app se cierra, cuando la volvés a abrir aparece _Cola de las 19:42 · 12 citas_ con **Restaurar**, que la trae de vuelta sin sacar nada al aire.
- `Ctrl + +`, `Ctrl + −` y `Ctrl + 0` agrandan, achican o devuelven la app a su tamaño.
- Los avisos de OBS y de la app están escritos más claro y te dicen qué tocar para arreglar cada cosa.
- Si un archivo de ajustes se daña, la app abre igual con los valores de fábrica.
- Con algo al aire, si mandás otra cita y enseguida cambiás la vista previa, sale la que mandaste. En la 1.2.1, si lo hacías en menos de medio segundo, salía la de la vista previa.

### Si algo falla un domingo

Podés volver a la 1.2.1 en un par de minutos sin perder los ajustes. Los pasos están en el [README](https://github.com/JoaquimColacilli/IEBVP-OBS#volver-a-la-121-si-algo-falla-un-domingo).

### Sin cambios

`Ctrl + Enter`, `Enter` con algo al aire, las flechas de versículo y de cola, el clic en la cola, `Ctrl + F`, el navegador de libros, la conexión con OBS y la escena del versículo andan igual que en la 1.2.1.
