# 9. Arranque automático en Windows

## Qué resuelve

En el PC de producción (ver doc 15), el servidor tiene que estar corriendo siempre, sin depender de una ventana abierta ni de que alguien lo arranque a mano. Esta configuración logra tres cosas:

1. **Arranca solo** cada vez que se inicia sesión en Windows (por ejemplo, después de un reinicio por actualizaciones).
2. **Se vuelve a levantar solo** si el servidor se cae por cualquier motivo, a los 10 segundos.
3. **Deja un registro** (`logs/servidor.log`) con todo lo que pasó, incluidos los errores, aunque la ventana sea invisible.

> **Importante:** arranca al **iniciar sesión**. Si Windows se reinicia y nadie inicia sesión, el servidor no arranca hasta que alguien entre. Lo ideal es que sistemas configure el PC para que no se reinicie solo por actualizaciones o para que inicie sesión automáticamente. Tampoco resuelve que el equipo entre en **suspensión** (ver la sección final).

---

## Los archivos (ya vienen en el repositorio)

Están en la raíz de `BACKEND`. Solo se usan en el PC de Windows; en la Mac de desarrollo se sigue arrancando con `npm start`.

| Archivo | Para qué |
|---|---|
| `iniciar-servidor.bat` | Arranca el servidor con `node server.js`, lo vuelve a levantar si se cae y guarda todo en `logs/servidor.log`. Si ya hay un servidor corriendo en el puerto 3000, no arranca otro |
| `iniciar-servidor-oculto.vbs` | Ejecuta el `.bat` sin mostrar ninguna ventana |

Las rutas de los dos archivos asumen que el proyecto está en `C:\PROYECTO MONITOREO NVR\BACKEND`. Si está en otra ubicación, hay que ajustar la ruta dentro de cada uno.

> Antes se arrancaba con `npm run dev` (nodemon). Nodemon es una herramienta de **desarrollo**: reinicia el servidor cuando cambia un archivo, pero si el servidor se cae, se queda esperando un cambio de archivo y **no lo vuelve a levantar**. En producción se usa `node server.js` directamente, con el reinicio automático del `.bat`.

---

## Configurar el arranque automático (una sola vez por PC)

Hay dos formas. Basta con **una** de las dos; no hacer ambas.

> **En el PC de producción actual se usa la opción B** (carpeta de Inicio), porque el usuario no tiene permisos de administrador y la opción A responde `Acceso denegado`.

### Opción A — Tarea programada (requiere permisos)

En **cmd** (Símbolo del sistema):

```cmd
schtasks /create /tn "NVR Monitor - Servidor" /tr "wscript.exe \"C:\PROYECTO MONITOREO NVR\BACKEND\iniciar-servidor-oculto.vbs\"" /sc onlogon /f
```

Respuesta esperada: `CORRECTO: La tarea programada "NVR Monitor - Servidor" se ha creado correctamente.`

Si sale `Acceso denegado`, el usuario no tiene permisos para crear tareas: usar la opción B.

### Opción B — Carpeta de Inicio (no necesita permisos de administrador) ✅ en uso

1. **Windows + R**, escribir `shell:startup` y Enter. Se abre la carpeta de Inicio del usuario.
2. En otra ventana del Explorador, ir a `C:\PROYECTO MONITOREO NVR\BACKEND`.
3. Clic derecho en `iniciar-servidor-oculto.vbs` → **Mostrar más opciones** → **Crear acceso directo**.
4. Arrastrar ese acceso directo a la carpeta de Inicio.

---

## Uso diario

Todos los comandos van en **cmd** (Símbolo del sistema), no en Git Bash: Git Bash interpreta `/F` como una ruta y `taskkill` falla.

| Acción | Comando |
|---|---|
| **Arrancar** (si está detenido) | `wscript "C:\PROYECTO MONITOREO NVR\BACKEND\iniciar-servidor-oculto.vbs"` |
| **Reiniciar** (ej. después de `git pull`) | `taskkill /F /IM node.exe` → se vuelve a levantar solo a los 10 segundos, con el código nuevo |
| **Detener del todo** | Ver "Detener del todo" más abajo |
| **Ver si está corriendo** | `netstat -ano \| findstr :3000` → debe salir `LISTENING` |
| **Ver el registro** | `type "C:\PROYECTO MONITOREO NVR\BACKEND\logs\servidor.log"` (o abrirlo con el Bloc de notas) |

Para reiniciar **ya no hace falta** ejecutar el `wscript` después del `taskkill`: el `.bat` lo vuelve a levantar solo. Si igual se ejecuta, no pasa nada: detecta que el puerto 3000 está ocupado y no arranca un segundo servidor.

### Probar con la consola visible

Para ver los mensajes en vivo (por ejemplo, después de un cambio importante):

1. Detener del todo (ver la sección siguiente).
2. Arrancar a mano:
   ```cmd
   cd /d "C:\PROYECTO MONITOREO NVR\BACKEND"
   npm start
   ```
3. Al terminar: **Ctrl + C** y volver a arrancarlo oculto con el `wscript`.

### Detener del todo

Como el `.bat` vuelve a levantar el servidor cada vez que se cierra, un `taskkill` solo **no** lo apaga: a los 10 segundos vuelve. Para apagarlo de verdad hay que avisarle primero al `.bat`, creando un archivo `detener.flag`. En **cmd**:

```cmd
cd /d "C:\PROYECTO MONITOREO NVR\BACKEND"
echo detener > detener.flag
taskkill /F /IM node.exe
```

El `.bat` ve el archivo, lo borra y termina sin reiniciar el servidor. En el registro queda la línea *"Servidor detenido a propósito."* Para volver a arrancarlo, usar el `wscript` de la tabla.

---

## El registro (`logs/servidor.log`)

Guarda todo lo que el servidor escribe en la consola, con una línea de fecha y hora cada vez que arranca o se cae. Si el monitoreo dejó de funcionar o llegaron alertas raras, es lo primero que hay que revisar: el final del archivo muestra lo último que pasó.

- La carpeta `logs/` no se sube a GitHub (está en `.gitignore`).
- El archivo crece con el tiempo. Si se vuelve muy grande, se puede borrar con el servidor detenido; se crea de nuevo al arrancar.

---

## Pendiente: suspensión real del equipo (fuera del alcance de esta solución)

Si el PC entra en **suspensión real** (no solo bloqueo de pantalla), ninguna tarea programada, servicio de Windows ni cambio de código lo soluciona: mientras el equipo está suspendido, nada se ejecuta en él.

Para confirmar si es bloqueo o suspensión real:
```cmd
gpresult /h resultado.html
```
Abrir el `.html` generado y buscar (Ctrl+F) "Power" o "Energía". Si no aparece ninguna política relacionada, la suspensión no está forzada por GPO y se puede desactivar en:

**Configuración → Sistema → Energía y batería → Pantalla y suspensión → "Suspender el dispositivo" → Nunca**

Si la suspensión sí está forzada y no se puede desactivar, la solución pasa por un equipo dedicado que no la tenga (mini PC, Raspberry Pi, VM, o el servidor oficial del hospital), no por ajustes de software adicionales.