# 8. Variables de entorno (.env)

El archivo `.env` (en la raíz de `BACKEND`) guarda toda la configuración sensible: contraseñas, tokens, tiempos. **Nunca se sube a Git** — cada máquina donde corra el proyecto necesita su propio `.env`.

## Variables actuales

| Variable | Qué es | Ejemplo |
|---|---|---|
| `DB_HOST` | Dónde está la base de datos MySQL | `localhost` |
| `DB_USER` | Usuario de MySQL para la app | `app_user` |
| `DB_PASS` | Contraseña de ese usuario | (la que se definió al crearlo) |
| `DB_NAME` | Nombre de la base de datos | `nvr_monitor` |
| `PORT` | Puerto donde corre el servidor web | `3000` |
| `INTERVALO_SEGUNDOS` | Cada cuánto revisa los NVRs/cámaras | `20` |
| `MONITOREO_ACTIVO` | Si el servidor chequea los dispositivos. Solo se pone en `false` para programar fuera de la red del hospital | `true` |
| `TELEGRAM_TOKEN` | Token del bot de Telegram (ver doc 6) | `123456:ABC...` |
| `TELEGRAM_CHAT_ID` | ID del grupo que recibe las alertas | `-100123456789` |
| `JWT_SECRET` | Clave con la que se firman las sesiones de login. Distinta en cada equipo | (texto aleatorio de 128 caracteres) |
| `JWT_EXPIRES_IN` | Cuánto dura una sesión de login | `20m` |

## Notas importantes

- **`JWT_SECRET`** se genera con `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` y se pega en el `.env`. Con una clave fija, las sesiones siguen abiertas aunque el servidor se reinicie. Si queda vacía (o tiene menos de 32 caracteres), el servidor usa una clave temporal: funciona igual, pero cada reinicio cierra todas las sesiones, y la consola lo avisa al arrancar. En el PC que hace de servidor **debe estar configurada**; en un equipo de desarrollo puede quedar vacía (ver doc 5).
- Si `TELEGRAM_TOKEN` o `TELEGRAM_CHAT_ID` quedan vacíos, el sistema sigue funcionando normal — simplemente no manda nada a Telegram, y en su lugar imprime el mensaje en la consola (útil para pruebas).
- `MONITOREO_ACTIVO` es opcional: si no existe, el monitoreo queda **encendido**. Con `false`, el servidor arranca normal (login, reportes, gestión de usuarios y dispositivos) pero no chequea nada, no registra eventos ni envía alertas; la consola y el dashboard lo avisan. **En el equipo que hace de servidor debe quedar en `true` o no existir.**
- Después de cambiar cualquier valor del `.env`, hay que **reiniciar el servidor** para que tome el cambio (no se recarga solo).

## Archivo de ejemplo

En `.env.example` hay una plantilla sin valores reales, para saber qué variables existen sin exponer contraseñas — útil si hay que configurar el proyecto en otra máquina desde cero.