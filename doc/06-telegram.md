# 6. Alertas por Telegram

El sistema avisa por Telegram cuando algo se cae o se recupera, **con pocos mensajes y con contexto**: agrupa por NVR, junta lo que ocurre seguido, ignora las falsas alarmas y, si se cae media red, manda un resumen en vez de cientos de mensajes.

## Cómo se ven los mensajes

**Cámaras caídas** (un mensaje por NVR afectado, con la lista adentro):
```
🔴 3 CÁMARAS CAÍDAS · MOE Piso 6
Zona: Seguridad Paciente · desde 10:42 p. m.
• Hab 601 · 172.30.165.217
• Hab 602 · 172.30.165.218
• Hab 605 · 172.30.165.221
Ese NVR: 3 de 32 cámaras caídas
```

**Recuperación** (con cuánto duró la caída):
```
🟢 2 CÁMARAS RECUPERADAS · MOE Piso 6
• Hab 601 · 172.30.165.217 · estuvo caída 14 min
• Hab 602 · 172.30.165.218 · estuvo caída 14 min
Ese NVR: ya no tiene cámaras caídas
```

**NVR caído:** `🔴 NVR CAÍDO · MOE Piso 6`, con la zona, la IP, desde cuándo y cuántas de sus cámaras están caídas.

**Equipo inestable** (cae y se recupera una y otra vez): `🟠 1 EQUIPO INESTABLE`. Mientras dure no se avisa cada cambio; cuando se estabiliza llega un `🟢 EQUIPO ESTABILIZADO`.

**Incidente masivo:**
```
🚨 INCIDENTE EN CURSO · 18 equipos caídos (1 NVR y 17 cámaras)
Zonas: Seguridad Paciente (15) · UCIS (3)
Más afectados: MOE Piso 6 (12 cámaras) · NVR Paciente 5 (3 cámaras)
Desde: 10:42 p. m.
```
Al terminar llega `🟢 INCIDENTE RESUELTO · duró 35 min`, con el pico y lo que siga caído.

**Resumen de la noche** (`🌙`): al empezar el horario laboral, si hubo caídas sostenidas o equipos con parpadeo durante la noche.

## Cuándo avisa y cuándo NO

- **Dentro del horario laboral:** la **primera** caída de cada NVR se avisa al instante (en cuanto se confirma con 2 chequeos seguidos, unos 40 segundos).
- **Fuera del horario laboral:** solo se avisa si el equipo sigue caído el tiempo configurado (por defecto 3 minutos). Los cortes breves de madrugada no mandan nada. Se avisa su recuperación solo si se avisó su caída.
- **Agrupación:** lo que llegue después del mismo NVR, dentro de la "ventana de agrupación" (60 segundos por defecto), espera y sale **junto** en un solo mensaje ("OTRA CÁMARA CAÍDA" o "N CÁMARAS MÁS CAÍDAS").
- **Falsas alarmas:** si un equipo cae y se recupera mientras su aviso esperaba, **no se manda nada** (ni la caída ni la recuperación). Sigue quedando en el historial del dashboard.
- **Una cámara registrada en dos NVR** es un solo equipo: se avisa una sola vez.
- **Muchos NVR a la vez:** salen por separado los 4 más afectados y el resto se junta en un solo mensaje.
- **Tope por minuto:** nunca salen más de N mensajes por minuto (10 por defecto); lo que no cabe se junta y sale después, sin perderse.
- **Incidente masivo:** con **15 o más equipos caídos a la vez** se manda un solo resumen y se dejan de mandar los avisos individuales; si el incidente dura, un resumen nuevo cada 10 minutos (solo si cambió algo). Se da por terminado cuando lleva 3 chequeos seguidos bajo el umbral. De noche, el incidente se declara solo si se mantiene el tiempo configurado.

## Qué se ajusta desde la web

En **Configuración → Alertas y estabilidad** (ver doc 11):

| Ajuste | Valor de fábrica | Efecto |
|---|---|---|
| Aviso por caída fuera de horario laboral | 3 minutos | Cuánto debe seguir caído un equipo, de noche, antes de avisar |
| Agrupar los avisos de un mismo NVR durante | 60 segundos | Ventana en la que lo que llega después del primer aviso se junta |
| Máximo de mensajes por minuto | 10 | Tope de seguridad contra avalanchas |
| Ventana y cambios para "inestable" | 15 min / 4 cambios | Cuándo un equipo se considera inestable |

El horario laboral también se ajusta ahí. Los cambios aplican en el siguiente chequeo, sin reiniciar.

Lo que **no** se ajusta desde la web (está fijo en `services/notificadorService.js`): el umbral de incidente (15 equipos, igual que la barra roja del dashboard), la actualización cada 10 minutos y los 4 NVR con mensaje propio por chequeo.

## Configuración del bot

Valores en el `.env` (ver doc 8):
```
TELEGRAM_TOKEN=el-token-del-bot
TELEGRAM_CHAT_ID=el-id-del-grupo
DASHBOARD_URL=http://172.30.29.170:3000     ← opcional: pone el enlace al dashboard en los mensajes de incidente
```
Sin `TELEGRAM_TOKEN` o sin `TELEGRAM_CHAT_ID` el sistema funciona en **modo desarrollo**: no envía nada y escribe cada mensaje en la consola con el prefijo `[Telegram pendiente]`.

Para crear el bot y el grupo desde cero:
1. Hablarle a `@BotFather` en Telegram → `/newbot` → seguir los pasos → te da el `TELEGRAM_TOKEN`
2. Crear un grupo, agregar el bot, escribir un mensaje mencionándolo (`@nombre_del_bot hola`)
3. Correr `curl "https://api.telegram.org/bot<TOKEN>/getUpdates"` para sacar el `chat_id` del grupo

## Comprobar que funciona (sin esperar a que se caiga algo)

Desde la carpeta `BACKEND`:
```
node scripts/probarTelegram.js            → muestra en la consola cómo se ve cada tipo de mensaje (no envía nada; sirve en cualquier equipo)
node scripts/probarTelegram.js --enviar   → manda UN mensaje de prueba al grupo (verifica que el TOKEN y el CHAT_ID estén bien)
```
Si algo falla, el segundo comando dice qué es: token inválido, chat equivocado o sin internet.

## Si se desarrolla en un equipo y el servidor es otro

El token de Telegram va **solo en el equipo servidor** (el que queda corriendo las 24 horas). En el equipo de desarrollo (por ejemplo, una Mac) deja `TELEGRAM_TOKEN` y `TELEGRAM_CHAT_ID` vacíos o sin definir:
- No se duplican las alertas (solo manda el servidor).
- Si ese equipo no alcanza la red de cámaras, no manda avisos falsos; los mensajes solo se escriben en la consola con `[Telegram pendiente]`.

`DASHBOARD_URL` también va solo en el servidor. Cada equipo tiene además su **propia base de datos**: los ajustes de la pantalla de Configuración se guardan en la de ese equipo.

## Qué pasa si no hay internet o Telegram falla

- Si falla el envío, el mensaje espera en una cola y se reintenta en cada chequeo (cada 20 segundos). Se prueba con **un** mensaje: si todavía no hay conexión, no se insiste con el resto.
- La cola guarda como máximo **20** avisos. Si la desconexión es larga, se descartan los más viejos y, al volver la conexión, llega **un** mensaje (`📡 SE REANUDÓ LA CONEXIÓN CON TELEGRAM`) que dice cuántos se omitieron, en vez de decenas de avisos antiguos de golpe.
- Si Telegram pide esperar (límite de velocidad), se espera el tiempo que pide.
- Si Telegram no entiende el formato de un mensaje, se manda igual en texto plano.
- Si el token o el chat son inválidos, el mensaje se descarta y queda el error en la consola (reintentar no ayudaría).

La cola vive en memoria: si el servidor se reinicia mientras no hay conexión con Telegram, lo que esperaba se pierde (el historial del dashboard no se pierde).

## Revocar y regenerar el token (si se expuso por accidente)

En Telegram, hablarle a `@BotFather`:
```
/mybots → seleccionar el bot → API Token → Revoke current token
```
Te da un token nuevo — hay que actualizarlo en el `.env` y reiniciar el servidor.

## Para quien programe

| Archivo | Qué hace |
|---|---|
| `services/mensajesTelegram.js` | **La redacción** de todos los mensajes (funciones puras). Para cambiar cómo se ve un mensaje, es aquí. |
| `services/notificadorService.js` | **Cuándo y cómo avisar**: agrupación, ventana, falsas alarmas, tope por minuto e incidente. |
| `services/telegramService.js` | **El envío**: formato, reintentos, cola y límites de Telegram. |
| `services/monitorService.js` | Cuenta lo que pasa (cayó, se recuperó, inestable) y al final de cada chequeo llama a `notificador.cerrarCiclo()`. |

Para probar sin Telegram real, `TELEGRAM_API_URL` permite apuntar el envío a un servidor falso (en producción no se define).
