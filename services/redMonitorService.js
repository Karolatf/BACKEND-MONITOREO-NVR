// ── Monitoreo por ping: Access Points y Equipos de red / Proveedores ─────────
// Revisa con ping los equipos de la tabla `access_points` (las dos categorías:
// 'access_point' y 'equipo_red'). Corre en su PROPIO ciclo, separado del de
// NVRs y cámaras, porque:
//   - es mucho más rápido (un ping de 3 paquetes por equipo, unos 3 segundos);
//   - estos equipos pueden estar en otras redes (ej. el TDT en 172.30.9.x), y
//     un problema en la red de cámaras no debe frenar su monitoreo, ni al revés.
//
// Usa las mismas reglas que las cámaras (monitorService.procesarChequeo):
// 2 chequeos fallidos seguidos → caída, 2 exitosos → recuperación, y 2 de 3
// paquetes → "degradado". Las caídas y recuperaciones se guardan en el historial
// de eventos y se avisan por Telegram:
//   - en horario laboral, de inmediato;
//   - fuera de horario, solo si la caída dura más de los minutos configurados
//     ("caída sostenida", el mismo valor que se usa para las cámaras).
import { execFile } from 'child_process';
import { getPool }        from '../db/conexion.js';
import { getIO }          from './socketService.js';
import { enviarMensaje }  from './telegramService.js';
import { esHorarioLaboral } from './horarioService.js';
import { obtenerAlertas }   from './configuracionService.js';
import { cargarPisosConAccessPoints } from './dispositivosService.js';
import { estadoInicial, procesarChequeo, getEstadoMonitoreo } from './monitorService.js';
import { esc, hora, duracion, ROJO, VERDE } from './mensajesTelegram.js';

const estados = new Map();      // id del equipo → estado (mismo formato que NVRs y cámaras)
let pisosActuales = [];
let ultimoEstadoRed = null;
let chequeoEnCurso = false;
let ultimoChequeo = null;       // fecha ISO del último ciclo completo

const NOMBRE_CATEGORIA = { access_point: 'Access Point', equipo_red: 'Equipo de red' };
const LIMITE_CONCURRENCIA = 20;

// ── Ping (3 paquetes) ─────────────────────────────────────────────────────────
// Se usa el comando ping del sistema (no necesita permisos de administrador).
// Se cuentan las respuestas buscando "TTL" en la salida, y no el código de
// salida: en Windows, ping termina "bien" aunque la respuesta sea "Host de
// destino inaccesible" desde un router, y eso no es una respuesta real.
function argumentosPing(ip) {
  if (process.platform === 'win32')  return ['-n', '3', '-w', '1000', ip];
  if (process.platform === 'darwin') return ['-c', '3', '-W', '1000', ip];
  return ['-c', '3', '-W', '1', ip];
}

function hacerPing(ip) {
  return new Promise(resolve => {
    execFile('ping', argumentosPing(ip), { timeout: 10000, windowsHide: true }, (_err, stdout = '') => {
      const respuestas = (String(stdout).match(/ttl[=:]\s*\d+/gi) || []).length;
      resolve(Math.min(respuestas, 3));
    });
  });
}

async function conLimite(items, limite, fn) {
  const resultados = new Array(items.length);
  let i = 0;
  const trabajador = async () => { while (i < items.length) { const k = i++; resultados[k] = await fn(items[k]); } };
  await Promise.all(Array.from({ length: Math.min(limite, items.length) }, trabajador));
  return resultados;
}

// ── Estructura y estados ──────────────────────────────────────────────────────
function listaEquipos(pisos) {
  const lista = [];
  for (const piso of pisos) for (const eq of piso.accessPoints) lista.push({ ...eq, piso });
  return lista;
}

function reconciliar(pisos) {
  const ids = new Set();
  for (const eq of listaEquipos(pisos)) {
    ids.add(eq.id);
    if (!estados.has(eq.id)) estados.set(eq.id, estadoInicial());
  }
  for (const id of [...estados.keys()]) if (!ids.has(id)) estados.delete(id);
}

function vista(est) {
  if (!est.verificado && !est.enCaida) return { activo: null,  estadoVisual: 'sin_verificar' };
  if (!est.verificado)                 return { activo: false, estadoVisual: 'caido' };
  return { activo: est.exitos >= 2, estadoVisual: est.estadoVisual };
}

// Lo que recibe la web: pisos con sus equipos (solo los habilitados), con la
// categoría de cada uno. Cada página filtra la categoría que le corresponde.
function construirResultado(pisos) {
  return {
    ultimoChequeo,
    pisos: pisos.map(p => ({
      id: p.id, nombre: p.nombre,
      equipos: p.accessPoints.filter(eq => eq.activo).map(eq => {
        const est = estados.get(eq.id) || estadoInicial();
        return {
          id: eq.id, nombre: eq.nombre, ip: eq.ip, categoria: eq.categoria, proveedor: eq.proveedor,
          ...vista(est), enCaida: est.enCaida, numCaidas: est.numCaidas, inestable: est.inestable,
          cayoDesde: est.cayoDesde
        };
      })
    }))
  };
}

function publicar() {
  ultimoEstadoRed = construirResultado(pisosActuales);
  getIO()?.emit('estadoRed', ultimoEstadoRed);
}

// ── Al arrancar: lo que estaba caído sigue caído ──────────────────────────────
export async function inicializarRed() {
  try {
    pisosActuales = await cargarPisosConAccessPoints();
    reconciliar(pisosActuales);
    const [filas] = await getPool().query(`
      SELECT e.dispositivo_id, e.fecha
        FROM eventos e
        JOIN (SELECT MAX(id) AS max_id FROM eventos
               WHERE dispositivo_id IS NOT NULL AND tipo_dispositivo IN ('access_point', 'equipo_red')
               GROUP BY dispositivo_id) u ON u.max_id = e.id
       WHERE e.tipo = 'caida'`);
    for (const f of filas) {
      const est = estados.get(f.dispositivo_id);
      if (!est) continue;
      est.enCaida = true; est.estadoVisual = 'caido';
      est.cayoDesde = new Date(f.fecha).getTime(); est.caidaNotificada = true;
    }
  } catch (err) {
    console.error('No se pudo inicializar el monitoreo de equipos de red:', err.message);
  }
  ultimoEstadoRed = construirResultado(pisosActuales);
}

export function getEstadoRed() { return ultimoEstadoRed; }

// Lo llama el controlador de Gestionar Dispositivos al agregar, editar o
// eliminar: la página se actualiza sin esperar al siguiente ciclo.
export async function refrescarRed() {
  try {
    pisosActuales = await cargarPisosConAccessPoints();
    reconciliar(pisosActuales);
    publicar();
  } catch (err) {
    console.error('No se pudo refrescar los equipos de red:', err.message);
  }
}

// ── Historial y Telegram ──────────────────────────────────────────────────────
async function guardarEvento(eq, tipo) {
  try {
    await getPool().execute(
      `INSERT INTO eventos (nombre, ip, tipo, tipo_dispositivo, dispositivo_id, piso)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [eq.nombre, eq.ip, tipo, eq.categoria, eq.id, eq.piso.nombre]
    );
  } catch (err) {
    console.error('Error al guardar evento de equipo de red:', err.message);
  }
}

function lineaEquipo(eq) {
  const proveedor = eq.proveedor ? ` · ${esc(eq.proveedor)}` : '';
  return `${esc(NOMBRE_CATEGORIA[eq.categoria])}: <b>${esc(eq.nombre)}</b>${proveedor}\nUbicación: ${esc(eq.piso.nombre)} · ${esc(eq.ip)}`;
}

function avisarCaida(eq, est) {
  const titulo = eq.categoria === 'equipo_red' ? 'EQUIPO DE RED CAÍDO' : 'ACCESS POINT CAÍDO';
  enviarMensaje(`${ROJO} <b>${titulo}</b>\n${lineaEquipo(eq)}\nDesde: ${hora(est.cayoDesde)}`).catch(() => {});
}

function avisarRecuperacion(eq, duracionMs) {
  const titulo = eq.categoria === 'equipo_red' ? 'EQUIPO DE RED RECUPERADO' : 'ACCESS POINT RECUPERADO';
  enviarMensaje(`${VERDE} <b>${titulo}</b>\n${lineaEquipo(eq)}\nEstuvo caído: ${duracion(duracionMs)}`).catch(() => {});
}

// ── Ciclo de chequeo ──────────────────────────────────────────────────────────
export async function chequearRed() {
  if (chequeoEnCurso) return;
  chequeoEnCurso = true;
  try {
    // Si el equipo de monitoreo perdió la conectividad (lo detecta el ciclo de
    // NVRs y cámaras), no se actualiza nada: se evitan alertas falsas.
    if (getEstadoMonitoreo().fase === 'sin_conectividad') return;

    pisosActuales = await cargarPisosConAccessPoints();
    reconciliar(pisosActuales);
    const equipos = listaEquipos(pisosActuales).filter(eq => eq.activo);
    if (equipos.length === 0) { ultimoChequeo = new Date().toISOString(); publicar(); return; }

    const ips = [...new Set(equipos.map(eq => eq.ip))];
    const medidas = await conLimite(ips, LIMITE_CONCURRENCIA, hacerPing);
    const exitosPorIp = new Map(ips.map((ip, i) => [ip, medidas[i]]));
    const laboral = esHorarioLaboral();
    const minutosSostenido = obtenerAlertas().minutosSostenidoNoLaboral;

    for (const eq of equipos) {
      const est = estados.get(eq.id);
      if (!est) continue;
      const exitos = exitosPorIp.get(eq.ip);
      est.exitos = exitos;
      est.verificado = true;
      const r = procesarChequeo(est, exitos);

      if (r.huboCaida) {
        est.numCaidas++;
        await guardarEvento(eq, 'caida');
        getIO()?.emit('eventoRed', { tipo: 'caida', categoria: eq.categoria, nombre: eq.nombre, ip: eq.ip, piso: eq.piso.nombre });
        est.caidaNotificada = laboral && !est.inestable;
        if (est.caidaNotificada) avisarCaida(eq, est);
      }
      if (r.huboRecuperacion) {
        await guardarEvento(eq, 'recuperacion');
        getIO()?.emit('eventoRed', { tipo: 'recuperacion', categoria: eq.categoria, nombre: eq.nombre, ip: eq.ip, piso: eq.piso.nombre });
        if (est.caidaNotificada && !est.inestable) avisarRecuperacion(eq, r.duracionCaidaMs);
        est.caidaNotificada = false;
      }
      // Fuera de horario: avisar solo cuando la caída ya es sostenida
      if (!laboral && est.enCaida && !est.caidaNotificada && !est.inestable && est.cayoDesde
          && (Date.now() - est.cayoDesde) / 60000 >= minutosSostenido) {
        est.caidaNotificada = true;
        avisarCaida(eq, est);
      }
    }

    ultimoChequeo = new Date().toISOString();
    publicar();
  } catch (err) {
    console.error('Error en el chequeo de equipos de red:', err.message);
  } finally {
    chequeoEnCurso = false;
  }
}

// Botón "Actualizar" de las páginas de Access Points y Equipos de red
export function verificarRedAhora() {
  if (getEstadoMonitoreo().fase === 'desactivado') return { estado: 'desactivado' };
  if (chequeoEnCurso) return { estado: 'en_curso' };
  chequearRed();
  return { estado: 'iniciado' };
}

export function iniciarMonitoreoRed(intervaloMs) {
  const ejecutar = () => chequearRed().catch(err => console.error('Error en el ciclo de equipos de red:', err.message));
  ejecutar();
  setInterval(ejecutar, intervaloMs);
}