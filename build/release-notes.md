Arregla la escena del versículo que salía negra después de prender la PC: la app ahora revive el overlay sola, sin borrar ni volver a crear nada.

### Descarga

Bajá **`versiculos-iebvp-1.2.1-setup.exe`** y ejecutalo. Se instala para el usuario actual, sin permisos de administrador. Como el instalador no está firmado, Windows SmartScreen va a avisar la primera vez: _Más información → Ejecutar de todas formas_. Las apps que ya tienen una versión anterior la levantan solas: la descargan en segundo plano y ofrecen el botón **Instalar** en la barra de título.

### Correcciones

**La escena del versículo ya no sale negra después de prender la PC.** OBS carga el overlay una sola vez, cuando se abre. Si se abría antes que la app —lo más común al arrancar el día—, esa carga fallaba y la escena quedaba negra hasta borrarla y volver a autoconfigurar. Ahora, cada vez que la app se conecta a OBS, revisa que el overlay esté cargado y, si no lo está, lo recarga sola en un par de segundos. OBS y la app se pueden abrir en cualquier orden y no hace falta borrar ninguna escena.

**_Probar conexión_ ya no deja la conexión con OBS saltando.** Tocarlo estando conectado hacía que la app se desconectara y reconectara cada segundo, sin parar, hasta cerrarla.

**Cambiar el puerto del overlay con OBS abierto ya no lo deja caído.** El server anterior no terminaba de cerrarse y el nuevo nunca arrancaba. Ahora el cambio es inmediato y OBS pasa solo al puerto nuevo, sin volver a autoconfigurar.

**La app se abre una sola vez.** Un segundo doble clic trae al frente la ventana que ya estaba. Antes quedaban dos copias, cada una con su propio overlay, y OBS podía estar mostrando el de la que no se usaba.

**Puertos que reserva Windows.** Si Windows se reservó el puerto del overlay (pasa en PCs con Hyper-V, WSL o Docker), la app usa otro libre y se lo indica a OBS, en vez de quedarse sin overlay.

**_Volver a crear la escena automáticamente_ repara sin borrar.** Si la Browser Source se había sacado de la escena o estaba oculta, la vuelve a poner y a mostrar, y recarga el overlay si hace falta.

### Sin cambios

Barra de versículos, flechas que dicen a dónde llevan, `Ctrl + F`, emisión directa en vivo, un clic en la cola y todo lo de la 1.2.0 queda igual.
