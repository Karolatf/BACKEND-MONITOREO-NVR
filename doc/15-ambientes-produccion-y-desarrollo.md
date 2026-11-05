# 15. Ambientes: producción y desarrollo

El sistema corre en **dos ambientes separados**, cada uno con su propio servidor y su propia base de datos. Es a propósito: así se puede programar y probar sin tocar los datos reales ni el monitoreo del hospital.

| | **Producción** | **Desarrollo** |
|---|---|---|
| **Equipo** | PC de la empresa (Windows) | Mac del desarrollador |
| **Para qué** | El sistema real que usa todo el equipo | Programar y probar cambios |
| **Base de datos** | La única que vale: eventos, usuarios, dispositivos y configuración reales | Una copia de trabajo; puede tener datos distintos o de prueba |
| **Corre** | 24/7, en segundo plano (`iniciar-servidor-oculto.vbs`, ver doc 9) | Solo mientras se programa (`npm start`) |
| **Alertas de Telegram** | Activas (`TELEGRAM_TOKEN` y `TELEGRAM_CHAT_ID` con valor) | Apagadas (esas líneas comentadas en el `.env`) |
| **`JWT_SECRET`** | Configurado (las sesiones sobreviven a los reinicios) | Puede quedar vacío |
| **`MONITOREO_ACTIVO`** | Siempre `true` | `true` en el hospital, `false` desde casa |
| **Cambios de código** | Solo llegan con `git pull` | Aquí se programan y se suben con `git push` |

## Cómo entra cada persona

**Todos los usuarios entran al servidor de producción**, desde el navegador, con la IP del PC de la empresa:

```
http://IP-DEL-PC:3000
```

Esto incluye al desarrollador cuando quiere ver los datos reales: basta con abrir esa dirección desde la Mac. **No hace falta conectar la Mac a la base del PC** para eso.

Cuando se configure el dominio (`monitoreocctv.hic.local`), esa será la dirección para todos.

## Lo que nunca se debe hacer

- **No apuntar el servidor de la Mac a la base de datos del PC** (`DB_HOST` con la IP del PC). Si el servidor de la Mac también monitorea, los dos equipos chequearían las mismas cámaras y escribirían en la misma tabla: los eventos saldrían **duplicados**, y cualquier prueba quedaría mezclada con los datos reales.
- **No activar Telegram en los dos equipos a la vez.** Cada caída llegaría dos veces al grupo. Si alguna vez hace falta probar el bot desde la Mac, usar un bot y un grupo de pruebas distintos (ver doc 6).
- **No editar código directamente en el PC.** Todo cambio se hace en la Mac y llega al PC con `git pull`; así el PC siempre tiene exactamente lo que está en GitHub.
- **No copiar la base de la Mac al PC.** La copia va solo en un sentido: de producción a desarrollo (ver abajo).

## Pasar un cambio de desarrollo a producción

1. **En la Mac:** programar, probar y subir a GitHub (`git add .`, `git commit -m "..."`, `git push`), en FRONTEND y/o BACKEND.
2. **En el PC, Git Bash:** bajar los cambios.
   ```bash
   cd "/c/PROYECTO MONITOREO NVR/FRONTEND"
   git pull
   cd "/c/PROYECTO MONITOREO NVR/BACKEND"
   git pull
   ```
3. **Si el cambio trae un archivo `.sql` nuevo** en `BACKEND/db/` (por ejemplo, una tabla nueva): ejecutarlo en MySQL Workbench del PC, conectado como `app_user`. Los `.sql` del proyecto usan `CREATE TABLE IF NOT EXISTS`, así que ejecutarlos dos veces no daña nada.
4. **Si el cambio trae una variable nueva en `.env.example`:** agregarla también al `.env` del PC.
5. **Reiniciar el servidor del PC**, en `cmd` (Símbolo del sistema):
   ```
   taskkill /F /IM node.exe
   ```
   El servidor se vuelve a levantar solo a los 10 segundos, ya con el código nuevo (ver doc 9). Para confirmarlo:
   ```
   netstat -ano | findstr :3000
   ```
   Debe mostrar `LISTENING`.
6. **Verificar** abriendo el dashboard y recargando con **Ctrl + Shift + R**.

Si el cambio es solo del FRONTEND (HTML, CSS o JavaScript de `public/`), basta con el `git pull` y recargar el navegador; no hace falta reiniciar el servidor.

## Copiar los datos reales a desarrollo (opcional)

A veces conviene probar en la Mac con los datos reales (por ejemplo, para revisar la paginación con miles de eventos). La copia se hace **solo de producción a desarrollo**, y **reemplaza** la base de la Mac.

**1. Exportar en el PC (MySQL Workbench):**
1. Conectarse como `app_user`.
2. Menú **Server → Data Export**.
3. Marcar la base `nvr_monitor`.
4. Elegir **Export to Self-Contained File** y una ruta, por ejemplo `respaldo_nvr.sql` en el Escritorio.
5. **Start Export**.

**2. Importar en la Mac (MySQL Workbench):**
1. Detener el servidor de la Mac (**Ctrl + C**).
2. Conectarse como `app_user`.
3. Menú **Server → Data Import**.
4. Elegir **Import from Self-Contained File** y el archivo copiado.
5. En **Default Target Schema**, elegir `nvr_monitor`.
6. **Start Import**.
7. Volver a arrancar el servidor (`npm start`).

Si Workbench muestra un error de privilegios al exportar, hacerlo con la conexión de **root**.

**Cuidados con el archivo de respaldo:**
- Contiene usuarios, correos personales y todo el historial: **no subirlo a GitHub** ni compartirlo. Borrarlo cuando ya no se use.
- Después de importar, en la Mac quedan los mismos usuarios y contraseñas que en el PC.
- El `.env` de la Mac **no cambia**: sigue sin Telegram, así que no se mandan alertas desde ahí aunque tenga los datos reales.