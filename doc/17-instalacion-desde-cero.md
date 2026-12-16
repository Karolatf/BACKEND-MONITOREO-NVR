# 17. Instalar y poner en marcha el proyecto desde cero

Este documento es para **alguien que llega nuevo** (otro desarrollador, un técnico de sistemas, nuevo practicante) y quiere dejar el sistema funcionando desde cero. Está escrito paso a paso y sin dar por sentado que la persona sabe programar. Si algo necesita más detalle, lo remito a los otros documentos de esta carpeta.

> **Antes de empezar, entiende una cosa:** este sistema **tiene que correr dentro de la red del hospital**. Le hace ping a IPs privadas (`172.30.x.x`) que solo existen ahí. No sirve montarlo en la nube ni en una red de la casa (ver doc 1). Para programar y probar sí se puede desde fuera, apagando el monitoreo (ver doc 15).

---

## Lo que hay que instalar antes (una sola vez por equipo)

| Programa | Para qué | De dónde |
|---|---|---|
| **Node.js** (versión LTS) | Corre el servidor | nodejs.org — botón "LTS" |
| **MySQL 8** + **MySQL Workbench** | Guarda los datos y se administra con ventana | dev.mysql.com (MySQL Community Server + Workbench) |
| **Git** | Descarga y actualiza el proyecto | git-scm.com |
| **Un editor** (VSCode) | Para ver y editar el código | code.visualstudio.com |

> En el PC de producción yo probé con Node v24. **Ojo:** la v24.22.1 traía un error de red que tumbaba el servidor al arrancar; con la v24.11.1 (la de la Mac) no fallaba. Si el servidor se cae apenas arranca, revisa la versión de Node (ver doc 10).

---

## Paso 1 — Descargar el proyecto

El proyecto son **dos repositorios separados**: `BACKEND` (el motor) y `FRONTEND` (la página web). Hay que bajar los dos y dejarlos **uno al lado del otro**, dentro de la misma carpeta.

En Windows conviene usar `C:\PROYECTO MONITOREO NVR\` como carpeta madre, porque los archivos de arranque automático (ver doc 9) asumen esa ruta.

```bash
cd "C:\PROYECTO MONITOREO NVR"
git clone <URL-del-repo-BACKEND> BACKEND
git clone <URL-del-repo-FRONTEND> FRONTEND
```

Queda así:

```
PROYECTO MONITOREO NVR/
├── BACKEND/     ← el servidor
└── FRONTEND/    ← la página web
```

> El FRONTEND **no se arranca solo**. El BACKEND, al correr, le sirve la página automáticamente. Solo se arranca el BACKEND y todo funciona junto (ver doc 1).

---

## Paso 2 — Instalar las dependencias del servidor

```bash
cd "C:\PROYECTO MONITOREO NVR\BACKEND"
npm install
```

Esto descarga las librerías que usa el servidor (Express, MySQL, Socket.IO, etc.). Se hace una sola vez, y de nuevo solo si en el futuro cambia el `package.json`.

---

## Paso 3 — Crear la base de datos

El detalle completo está en el **doc 4**. En resumen: se abre MySQL Workbench y se corren, **en orden**, los archivos de la carpeta `BACKEND/db/` (copiar el contenido, pegarlo en Workbench y ejecutarlo con el rayo ⚡):

| Orden | Archivo | Conexión |
|---|---|---|
| 1 | `01_root.sql` | **root** (crea la base y el usuario `app_user`) |
| 2 → 10 | `02_...` hasta `10_...` | **app_user** |

El `08_datos_dispositivos.sql` es el que carga los **40 NVRs y las 1011 cámaras** con sus nombres reales, ya sin duplicados. Para comprobar que quedó bien:

```sql
SELECT
  (SELECT COUNT(*) FROM zonas)   AS zonas,     -- 4
  (SELECT COUNT(*) FROM nvrs)    AS nvrs,      -- 40
  (SELECT COUNT(*) FROM camaras) AS camaras;   -- 1011
```

> **Importante:** la carpeta `db/` es **solo para instalar desde cero**: se corre `01` → `10` y ya. No hay que correr nada más. Los archivos de "migración" (`11`, `12`, `13`, `14`) **no** van aquí: esos fueron parches de una sola vez para arreglar las bases que ya tenían datos, y su contenido ya está incluido en el `08`. Quien instala desde cero no los necesita (ver doc 4).

---

## Paso 4 — Configurar el archivo `.env`

El servidor lee sus claves y contraseñas de un archivo `.env` que **no se sube a GitHub** (por seguridad). El repo trae un `.env.example` como plantilla. El detalle de cada variable está en el **doc 8**. En resumen:

1. Copiar `.env.example` y renombrar la copia a `.env`.
2. Llenar como mínimo la contraseña de MySQL (`DB_PASSWORD`) para que el servidor se conecte a la base.
3. Lo demás (Telegram, JWT, correo) depende del ambiente: en producción se llena todo, en desarrollo se deja parte comentada (ver doc 15).

---

## Paso 5 — Crear el primer usuario administrador

La base queda sin usuarios. Para crear el primer súper admin (ver doc 5):

```bash
npm run crear-admin
```

Pide usuario, nombre y contraseña, y los guarda cifrados. Con ese usuario ya se puede entrar a la web.

---

## Paso 6 — Arrancar y entrar

```bash
npm start
```

Cuando la consola diga que el servidor está escuchando, abrir en el navegador:

```
http://localhost:3000
```

Entrar con el usuario del paso 5. Si se ve el dashboard y los dispositivos empiezan a aparecer en verde/rojo, **quedó funcionando**. 🎉

---

## Dejarlo ya en producción (lo que hice en el PC de la empresa)

Lo de arriba sirve para arrancarlo a mano. Para que sea el **servidor real** del hospital, que esté prendido siempre, hay que hacer unos pasos más. Esto es exactamente lo que configuré yo en el PC:

1. **Dos ambientes separados** — Programo en la Mac (desarrollo) y dejo el PC corriendo 24/7 (producción). Cada uno con su propia base de datos. El PC nunca se edita a mano: solo recibe cambios con `git pull`. Todo el detalle y las reglas de "qué nunca hacer" están en el **doc 15**.

2. **Arranque automático** — El servidor arranca solo al iniciar sesión en Windows y se vuelve a levantar si se cae, usando `iniciar-servidor.bat` + `iniciar-servidor-oculto.vbs` (ya vienen en el repo). La configuración paso a paso está en el **doc 9**.

3. **Alertas de Telegram** — El bot que avisa las caídas al celular se configura **solo en el PC** (su token va en el `.env` del PC). En la Mac se deja apagado para que las alertas no lleguen dobles. Ver **doc 6**.

4. **Actualizar producción** — Cuando subo un cambio desde la Mac, en el PC hago `git pull` de los dos repos, corro cualquier `.sql` nuevo en Workbench, y reinicio el servidor con `taskkill /F /IM node.exe` (se levanta solo con el código nuevo). Paso a paso en el **doc 15**.

> Lo que todavía está pendiente para que el servidor quede 100% robusto y accesible para todos (dominio, red/VLAN, arranque a prueba de reinicios, etc.) está en el **doc 18**, con la explicación de por qué cada cosa depende de sistemas o de terceros.

---

## Si algo sale mal

El **doc 10** (solución de problemas comunes) reúne los errores típicos y cómo salir de ellos: el servidor que no arranca, la base que no conecta, el puerto ocupado, etc. Y el registro `logs/servidor.log` del PC es lo primero que hay que mirar cuando algo deja de funcionar (ver doc 9).