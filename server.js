// ── Punto de entrada principal del servidor ───────────────────────────────────
import 'dotenv/config';
import express              from 'express';
import { createServer }     from 'http';
import { Server }           from 'socket.io';
import { fileURLToPath }    from 'url';
import { dirname, join }    from 'path';

import { inicializarDB }                                          from './db/init.js';
import {
  inicializarEstados, sincronizarEstadosDesdeDB, prepararEstadoInicial,
  iniciarMonitoreo, marcarMonitoreoDesactivado, getUltimoEstado, getEstadoMonitoreo
} from './services/monitorService.js';
import { inicializarRed, iniciarMonitoreoRed, getEstadoRed } from './services/redMonitorService.js';
import apiRoutes                                                  from './routes/api.routes.js';
import authRoutes                                                 from './routes/auth.routes.js';
import usuariosRoutes                                             from './routes/usuarios.routes.js';
import perfilRoutes                                               from './routes/perfil.routes.js';
import dispositivosRoutes                                         from './routes/dispositivos.routes.js';
import configuracionRoutes                                        from './routes/configuracion.routes.js';
import informesRoutes                                             from './routes/informes.routes.js';
import busquedaRoutes                                             from './routes/busqueda.routes.js';
import { cargarConfiguracion }                                    from './services/configuracionService.js';
import { setIO }                                                  from './services/socketService.js';
import { verificarToken }                                         from './services/authService.js';

// ── Configuración de __dirname para ES modules ────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

// ── Variables de configuración ────────────────────────────────────────────────
const app       = express();
const PORT      = process.env.PORT || 3000;
const INTERVALO = (parseInt(process.env.INTERVALO_SEGUNDOS) || 20) * 1000;

// Monitoreo encendido por defecto: si la variable no existe en el .env, se
// monitorea. Solo se apaga con MONITOREO_ACTIVO=false, pensado para programar
// fuera de la red del hospital (nunca en el equipo que hace de servidor).
const MONITOREO_ACTIVO = (process.env.MONITOREO_ACTIVO ?? 'true').trim().toLowerCase() !== 'false';

// ── Middlewares globales ──────────────────────────────────────────────────────
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  next();
});

// ── Archivos estáticos del frontend ──────────────────────────────────────────
app.use(express.static(join(__dirname, '..', 'FRONTEND', 'public')));

// ── Rutas de la API ───────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);     // Login/recuperación: públicas, sin JWT
app.use('/api/usuarios', usuariosRoutes); // Gestión de usuarios: exclusiva superadmin
app.use('/api/perfil',   perfilRoutes);   // Mi Perfil: cualquier usuario logueado
app.use('/api/dispositivos', dispositivosRoutes); // NVRs, cámaras y Access Points: permiso gestionar_dispositivos
app.use('/api/configuracion', configuracionRoutes); // Panel de Configuración: horario y alertas (2 permisos)
app.use('/api/informes',      informesRoutes);      // Gráficas e Informes: ver_graficas (+ exportar_reportes para el PDF)
app.use('/api/busqueda',      busquedaRoutes);      // Búsqueda global del header: cualquier usuario con sesión
app.use('/api',          apiRoutes);      // Status/historial: protegidas por JWT

// ── Servidor HTTP + WebSockets (tiempo real) ──────────────────────────────────
// Se envuelve la app de Express en un servidor http nativo porque Socket.IO
// necesita ese servidor para poder "escuchar" conexiones WebSocket además
// de las peticiones HTTP normales.
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' }
});

// Cada cliente debe mandar su JWT al conectarse (socket.handshake.auth.token).
// Sin un token válido, no se le permite unirse: así nadie recibe datos del
// monitor por WebSocket sin haber iniciado sesión primero.
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('No autenticado'));
  try {
    socket.usuario = verificarToken(token);
    next();
  } catch {
    next(new Error('Sesión inválida o expirada'));
  }
});

io.on('connection', socket => {
  // Al conectarse, le mandamos el último estado conocido de una vez,
  // para que no tenga que esperar al siguiente chequeo periódico, junto con
  // la situación del monitoreo (iniciando, activo, sin conectividad...).
  const estado = getUltimoEstado();
  if (estado) socket.emit('estado', estado);
  socket.emit('monitoreo', getEstadoMonitoreo());
  const red = getEstadoRed();
  if (red) socket.emit('estadoRed', red);
});

setIO(io);

// ── Abrir el puerto HTTP ──────────────────────────────────────────────────────
// Envuelto en una promesa para poder esperar a que el puerto quede abierto y
// atrapar el error si no se puede abrir (por ejemplo, si ya está en uso).
function escucharHTTP() {
  return new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(PORT, () => {
      httpServer.off('error', reject);
      resolve();
    });
  });
}

// ── Función de arranque ───────────────────────────────────────────────────────
// Orden pensado para que el servidor web NUNCA dependa de la red que vigila:
//   1. Lo que el servidor necesita para atender (base de datos, configuración,
//      lista de dispositivos): es local y tarda menos de un segundo.
//   2. Abrir el puerto: desde aquí ya funcionan el login, los reportes, la
//      gestión de usuarios y dispositivos, y el dashboard.
//   3. Arrancar el monitoreo en segundo plano. El primer chequeo puede tardar
//      varios minutos si los dispositivos no responden (cada IP espera su
//      timeout); mientras tanto el dashboard los muestra como "Sin verificar".
async function iniciar() {
  try {
    await inicializarDB();
    await cargarConfiguracion();       // Horario laboral y umbrales de alerta (Panel de Configuración)
    await inicializarEstados();        // Lee los dispositivos de la base de datos
    await sincronizarEstadosDesdeDB(); // Lo que seguía caído antes de reiniciar, sigue caído
    prepararEstadoInicial();           // El dashboard ya tiene qué mostrar antes del primer chequeo
    await inicializarRed();            // Access Points y Equipos de red: lo caído sigue caído

    await escucharHTTP();
    console.log(`Servidor corriendo en http://localhost:${PORT}`);

  } catch (err) {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Error al iniciar el servidor: el puerto ${PORT} ya está en uso. Lo más probable es que ` +
        `haya otra terminal con el servidor abierto: ciérrala (Ctrl + C) y vuelve a intentar.`
      );
    } else {
      console.error('Error al iniciar el servidor:', err.message);
    }
    process.exit(1);
  }

  if (!MONITOREO_ACTIVO) {
    marcarMonitoreoDesactivado();
    console.warn(
      'AVISO: monitoreo DESACTIVADO (MONITOREO_ACTIVO=false en el .env). No se chequean ' +
      'dispositivos, no se registran eventos y no se envían alertas. Solo para desarrollo: ' +
      'en el equipo servidor esta variable debe quedar en true o no existir.'
    );
    return;
  }

  iniciarMonitoreo(INTERVALO);
  iniciarMonitoreoRed(INTERVALO);   // Access Points y Equipos de red (ping), en su propio ciclo
  console.log(`Monitoreo iniciado en segundo plano (un chequeo cada ${INTERVALO / 1000} s).`);
}

iniciar();