# 10. Solución de problemas comunes

## "No me deja entrar, dice usuario o contraseña incorrectos"

1. Revisa que Bloq Mayús no esté activado
2. Prueba escribiéndola de nuevo directo, sin copiar/pegar (a veces se cuela un espacio o salto de línea invisible)
3. Si sigue fallando, lo más confiable es recrear el usuario:
   ```sql
   DELETE FROM usuarios WHERE username = 'el_usuario';
   ```
   y volver a correr `npm run crear-admin`

## "Dice: Demasiados intentos fallidos, espera 10 minutos"

Es el bloqueo anti-fuerza-bruta (ver doc 5). Para limpiarlo al instante sin esperar:
```cmd
taskkill /F /IM node.exe
schtasks /run /tn "NVR Monitor - Servidor"
```
(el contador de intentos vive en memoria, reiniciar el proceso lo borra)

## "El dashboard no carga / no responde"

1. Verificar que el proceso de Node esté corriendo: Administrador de tareas (`Ctrl+Shift+Esc`) → pestaña "Detalles" → buscar `node.exe`
2. Si no aparece, levantarlo: `schtasks /run /tn "NVR Monitor - Servidor"`
3. Revisar la consola/logs por errores de conexión a la base de datos

## "El dashboard dice «Sin conectividad con los dispositivos»"

El equipo de monitoreo no alcanza la red de NVRs y cámaras (más del 80 % falló en el mismo chequeo). Es lo esperado si se está programando desde casa o fuera de la red del hospital. Si pasa en el equipo servidor, revisar su cable de red o WiFi. Mientras dure, no se registran eventos ni se envían alertas, y el aviso desaparece solo cuando vuelve la conectividad.

## "Todos los dispositivos aparecen en gris («Sin verificar»)"

El primer chequeo todavía no termina (con dispositivos que no responden puede tardar varios minutos) o el equipo no alcanza la red de cámaras. El login y el resto de secciones funcionan normal mientras tanto. Para programar desde casa sin que el monitoreo corra, poner `MONITOREO_ACTIVO=false` en el `.env` (ver doc 8).

## "Las alertas de Telegram no llegan"

1. Confirmar que `TELEGRAM_TOKEN` y `TELEGRAM_CHAT_ID` estén bien puestos en el `.env`
2. Probar manualmente:
   ```bash
   curl -X POST "https://api.telegram.org/bot<TOKEN>/sendMessage" -d "chat_id=<CHAT_ID>" -d "text=prueba"
   ```
3. Si el problema fue que no había internet en el momento de la caída, no hay que hacer nada — el sistema reintenta solo (ver doc 6)
4. Si no hay `TELEGRAM_TOKEN` o `TELEGRAM_CHAT_ID` en el `.env`, el sistema NO envía nada: escribe los mensajes en la consola con el prefijo `[Telegram pendiente]`
5. Si la consola dice que Telegram rechazó el mensaje (por ejemplo "Unauthorized"), el token es inválido o fue revocado: ponerlo de nuevo en el `.env` y reiniciar

## "Llegan pocos mensajes de Telegram aunque se cayeron varias cámaras"

Es lo normal: los avisos se agrupan. Si varias cámaras de un mismo NVR caen juntas, llegan en **un** mensaje; si caen más cámaras del mismo NVR justo después, esperan hasta 60 segundos (ventana de agrupación) y salen juntas. Si se cayeron 15 equipos o más a la vez, llega un solo mensaje de incidente. Un equipo que cae y se recupera enseguida puede no avisar nada. Todo queda siempre en el historial del dashboard. Los tiempos se ajustan en Configuración → Alertas y estabilidad (ver doc 6 y 11).

## "Agregué un NVR/cámara nueva y no aparece"

1. Esperar hasta 20 segundos: el monitor lee la base de datos en cada chequeo (no hace falta reiniciar el servidor)
2. Revisar que el dispositivo no esté en pausa (`activo = 0`): los pausados no aparecen. Un NVR en pausa oculta también todas sus cámaras
3. Confirmar que el NVR o la cámara quedó guardado con la IP y la zona correctas (consultas en el doc 3)

## "El servidor se detuvo y no sé por qué"

1. Revisar si el PC se suspendió (no es lo mismo que bloqueo de pantalla — ver más abajo)
2. Revisar el Administrador de tareas si `node.exe` sigue en la lista
3. Volver a levantarlo: `schtasks /run /tn "NVR Monitor - Servidor"`

## Diferencia entre "bloqueo de pantalla" y "suspensión real"

| | Bloqueo (Lock) | Suspensión (Sleep) |
|---|---|---|
| Se ve | Pantalla de login de Windows | Pantalla negra |
| ¿El servidor sigue corriendo? | ✅ Sí | ❌ No, se detiene todo |

Si el PC entra en **suspensión real**, no hay ningún ajuste de software (ni este proyecto, ni tareas programadas, ni servicios de Windows) que lo evite — hay que desactivar la suspensión en Configuración de Windows, o usar un equipo dedicado que no la tenga.

## Errores en la consola al arrancar

- `Error: connect ECONNREFUSED 127.0.0.1:3306` → MySQL no está corriendo o los datos del `.env` están mal
- `Falta JWT_SECRET` → esto ya no debería pasar (se genera solo), si aparece es que quedó código viejo
- `Cannot find module '...'` → falta correr `npm install`
- `el puerto 3000 ya está en uso` → ya hay otra terminal con el servidor abierto: cerrarla (`Ctrl + C`) y volver a ejecutar `npm start`