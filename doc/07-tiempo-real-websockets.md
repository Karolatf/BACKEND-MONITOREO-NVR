# 7. Tiempo real (WebSockets / Socket.IO)

La web **no** recarga ni pregunta "¿algo cambió?" cada cierto tiempo. En vez de eso, mantiene una conexión abierta (WebSocket) con el servidor, y el servidor le avisa **al instante** cuando algo cambia.

## Cómo funciona, en resumen

1. Cada 30 segundos (`INTERVALO_SEGUNDOS` en el `.env`), el servidor revisa todos los NVRs y cámaras. También se puede pedir una revisión al instante con el botón **Actualizar** (ver más abajo)
2. Si detecta un cambio (algo se cayó o se recuperó), se lo manda de inmediato a **todos los navegadores conectados** en ese momento (sin esperar a que ellos pregunten)
3. La web recibe ese mensaje y actualiza las tarjetas, el historial y muestra la notificación — todo sin recargar la página

## Seguridad de la conexión

Cada navegador que se conecta al WebSocket tiene que mandar su token de sesión (el mismo del login). Si el token no es válido o expiró, el servidor rechaza la conexión — nadie ve los datos del monitoreo sin haber iniciado sesión primero.

## Dónde vive esto en el código

- `services/socketService.js` — guarda la conexión de Socket.IO para que otros archivos la puedan usar
- `server.js` — configura el servidor de sockets y la validación del token
- `services/monitorService.js` — manda los mensajes (`estado`, `evento`, `monitoreo`, `verificacion`) cada vez que detecta algo

## Mensajes que envía el servidor

| Mensaje | Cuándo llega | Qué contiene |
|---|---|---|
| `estado` | Al conectarse y después de cada chequeo | Todas las zonas, con sus NVRs y cámaras |
| `evento` | Cuando algo se cae o se recupera | El dispositivo y el tipo de evento |
| `monitoreo` | Al conectarse y cada vez que cambia la situación del monitoreo | `fase` y `ultimoChequeoCompleto` |
| `verificacion` | Cuando alguien oprime **Actualizar**: al empezar y al terminar la revisión | `enCurso` (true/false) y `terminoEn` |

La `fase` puede ser `iniciando` (primer chequeo en curso), `activo` (todo normal), `sin_conectividad` (el equipo de monitoreo no alcanza los dispositivos; se muestra el último estado conocido) o `desactivado` (`MONITOREO_ACTIVO=false`). El dashboard la usa para mostrar un aviso arriba de las tarjetas, que desaparece cuando el monitoreo está `activo`.

## Botón "Actualizar" (verificación inmediata)

Cualquier usuario puede oprimir **Actualizar** en el header del dashboard para que el servidor revise todos los equipos **en ese momento**, sin esperar el siguiente ciclo (`POST /api/verificar`).

- La revisión **empieza al instante**, pero tarda lo que tarda un chequeo completo (unos 20 a 25 segundos). Mientras tanto el botón dice **"Verificando..."** con el ícono girando, en **todas** las pantallas conectadas, no solo en la de quien lo oprimió.
- Al terminar, las tarjetas se actualizan solas y quien lo pidió ve el aviso "Verificación completada" (si tiene activadas las notificaciones en pantalla).
- **Si ya hay un chequeo corriendo** (el automático o el que pidió otra persona), no se lanza otro: se espera ese mismo.
- **Si se verificó hace menos de 15 segundos**, no se repite; se avisa que el estado ya está al día. Así, si varias personas oprimen a la vez, la red de cámaras recibe una sola revisión.
- Con `MONITOREO_ACTIVO=false` el botón avisa que el monitoreo está desactivado.

Los 15 segundos están en `services/monitorService.js` (`ESPERA_ENTRE_VERIFICACIONES_MS`).

## "Sin verificar"

El servidor abre el puerto **antes** de hacer el primer chequeo, para que la web nunca dependa de que la red de cámaras responda. Mientras un dispositivo no se ha chequeado, se envía con `estadoVisual: 'sin_verificar'` y `activo: null`: se pinta en gris con borde punteado y no cuenta ni como activo ni como caído. Lo que ya estaba caído antes de reiniciar el servidor sigue apareciendo caído (es el último estado conocido).

## Si la web se ve "trabada" o no actualiza

Esto casi siempre es un problema de conexión, no de lógica. Revisar:
1. Que el servidor esté corriendo (`http://localhost:3000` debe cargar)
2. La consola del navegador (F12 → pestaña "Console") — ahí aparecen errores de conexión si los hay
3. Si el navegador dice "Sin conexión con el servidor — reconectando..." en la esquina, es que perdió la conexión y está intentando recuperarla sola