# 2. Estructura de carpetas del Backend

```
BACKEND/
├── config/
│   ├── permisos.js            ← Catálogo de permisos asignables a cada usuario
│   └── protecciones.js        ← Protecciones técnicas fijas (no se editan desde la web)
├── controllers/
│   ├── apiController.js       ← Responde las peticiones de /api/status y /api/historial
│   ├── authController.js      ← Responde el login y el refresco de sesión
│   ├── configuracionController.js ← Responde las peticiones de /api/configuracion
│   └── dispositivosController.js ← Responde las peticiones de /api/dispositivos
├── db/
│   ├── conexion.js            ← Crea la conexión a MySQL
│   ├── init.js                ← Se ejecuta al arrancar, conecta a la BD
│   ├── 01_root.sql … 08_datos_dispositivos.sql ← Crear la base de datos (una sola vez, EN ORDEN: ver doc 4)
├── middleware/
│   ├── authMiddleware.js      ← Revisa que el token de sesión sea válido
│   └── rateLimitLogin.js      ← Bloquea el login tras muchos intentos fallidos
├── routes/
│   ├── api.routes.js          ← Define las URLs /api/status y /api/historial
│   ├── auth.routes.js         ← Define las URLs /api/auth/login y /api/auth/refresh
│   ├── configuracion.routes.js ← Define las URLs /api/configuracion (horario y alertas)
│   └── dispositivos.routes.js ← Define las URLs /api/dispositivos (NVRs, cámaras, Access Points)
├── scripts/
│   └── crearAdmin.js          ← Script para crear usuarios administradores
├── services/
│   ├── authService.js         ← Lógica de login, contraseñas, tokens
│   ├── configuracionService.js ← Horario laboral y umbrales de alerta (valida, guarda y mantiene la caché)
│   ├── dispositivosService.js ← Lee y guarda NVRs, cámaras, pisos y Access Points (con sus validaciones)
│   ├── mensajesTelegram.js    ← La redacción de todos los mensajes de Telegram
│   ├── monitorService.js      ← El corazón: revisa NVRs/cámaras cada 20s
│   ├── notificadorService.js  ← Decide cuándo y cómo avisar por Telegram (agrupa, topes, incidente)
│   ├── socketService.js       ← Guarda la conexión de Socket.IO para usarla en otros archivos
│   └── telegramService.js     ← Envía los mensajes a Telegram (formato, reintentos, cola)
├── docs/                      ← Esta carpeta
├── .env                       ← Contraseñas y configuración (NO se sube a Git)
├── package.json                ← Lista de librerías que usa el proyecto
└── server.js                   ← El archivo que arranca todo
```

## La regla simple para saber dónde mirar

- ¿Quieres agregar/quitar un dispositivo? → la base de datos (ver doc 3)
- ¿Quieres cambiar el horario laboral o los tiempos de alerta? → Panel de Configuración en la web (ver doc 11)
- ¿Algo relacionado a Telegram? → `services/mensajesTelegram.js` (cómo se ven), `services/notificadorService.js` (cuándo avisa) o `services/telegramService.js` (el envío). Ver doc 6
- ¿Algo relacionado a quién puede entrar a la web? → `services/authService.js` y `scripts/crearAdmin.js`
- ¿La lógica de "cuándo se considera que algo cayó"? → `services/monitorService.js`
- ¿Configuración (contraseñas, tokens)? → `.env`