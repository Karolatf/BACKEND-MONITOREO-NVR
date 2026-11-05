// ── Controlador de la API ─────────────────────────────────────────────────────
import {
  getUltimoEstado,
  getEstadoMonitoreo,
  consumirEventosPendientes,
  obtenerHistorialFiltrado,
  obtenerHistorialPaginado,
  getVerificacion,
  solicitarVerificacionInmediata
} from '../services/monitorService.js';
import { generarExcelHistorial, generarPDFHistorial } from '../services/exportService.js';
import { getEstadoRed, verificarRedAhora } from '../services/redMonitorService.js';

// ── GET /api/status ───────────────────────────────────────────────────────────
// Además del estado de las zonas, devuelve `monitoreo` (fase y último chequeo
// completo) para que el dashboard sepa si lo que muestra es actual o no.
export async function getStatus(req, res) {
  const estado    = getUltimoEstado();
  const monitoreo = getEstadoMonitoreo();
  if (!estado) {
    return res.json({ inicializando: true, monitoreo, mensaje: 'Ejecutando primer chequeo...' });
  }
  const eventosPendientes = consumirEventosPendientes();
  res.json({ ...estado, eventosPendientes, monitoreo, verificacion: getVerificacion() });
}

// ── POST /api/verificar ───────────────────────────────────────────────────────
// Botón "Actualizar" del dashboard: pide un chequeo inmediato. Responde enseguida
// (no espera a que termine); el resultado llega a todos por WebSocket.
// estado: 'iniciado' | 'en_curso' | 'reciente' (con `segundos`) | 'desactivado'
export async function postVerificar(req, res) {
  res.json(solicitarVerificacionInmediata());
}

// ── Historial: reglas de paginación ───────────────────────────────────────────
// - Cada página trae 100 eventos.
// - Sin rango de fechas, se muestran solo los eventos de los últimos
//   DIAS_SIN_FILTRO_FECHA días, para que la vista cargue rápido.
// - Con rango de fechas, se puede llegar a TODO lo guardado en ese rango,
//   aunque sea de hace meses.
const EVENTOS_POR_PAGINA    = 100;
const DIAS_SIN_FILTRO_FECHA = 7;

// Fecha local "YYYY-MM-DD 00:00:00" de hace N días (mismo formato que envía
// el frontend en desde/hasta).
function inicioDeHaceDias(dias) {
  const d   = new Date();
  d.setDate(d.getDate() - dias);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 00:00:00`;
}

// Si no se eligió rango de fechas, limita la consulta a los últimos días.
function aplicarVentanaPorDefecto(desde, hasta) {
  if (desde || hasta) return { desde, hasta, ventanaDias: null };
  return { desde: inicioDeHaceDias(DIAS_SIN_FILTRO_FECHA), hasta, ventanaDias: DIAS_SIN_FILTRO_FECHA };
}

// ── GET /api/historial ────────────────────────────────────────────────────────
// Params opcionales: desde, hasta (YYYY-MM-DD HH:MM:SS), ip, tipo,
//                    tipoDispositivo, hora (0-23), pagina (1, 2, 3...)
// Responde: { eventos, total, pagina, porPagina, totalPaginas, ventanaDias }
// `ventanaDias` es null cuando hay rango de fechas, o el número de días que se
// están mostrando cuando no lo hay (el frontend lo usa para avisarlo).
export async function getHistorial(req, res) {
  const { ip, tipo, tipoDispositivo, hora } = req.query;
  const { desde, hasta, ventanaDias } = aplicarVentanaPorDefecto(req.query.desde, req.query.hasta);

  const paginaPedida = Math.max(1, parseInt(req.query.pagina, 10) || 1);

  let { eventos, total } = await obtenerHistorialPaginado({
    desde, hasta, ip, tipo, tipoDispositivo, hora,
    pagina: paginaPedida, porPagina: EVENTOS_POR_PAGINA
  });

  const totalPaginas = Math.max(1, Math.ceil(total / EVENTOS_POR_PAGINA));

  // Si se pidió una página que ya no existe (ej. cambió el filtro y ahora hay
  // menos resultados), se devuelve la última que sí existe.
  let pagina = paginaPedida;
  if (pagina > totalPaginas) {
    pagina = totalPaginas;
    ({ eventos } = await obtenerHistorialPaginado({
      desde, hasta, ip, tipo, tipoDispositivo, hora,
      pagina, porPagina: EVENTOS_POR_PAGINA
    }));
  }

  res.json({ eventos, total, pagina, porPagina: EVENTOS_POR_PAGINA, totalPaginas, ventanaDias });
}

// ── GET /api/historial/exportar?formato=excel|pdf ─────────────────────────────
// Respeta los mismos filtros que la vista de historial (incluida la ventana de
// los últimos días cuando no hay rango de fechas), pero sin paginar: exporta
// todas las páginas juntas, hasta 5000 filas.
export async function exportarHistorial(req, res) {
  const { ip, tipo, tipoDispositivo, hora, formato } = req.query;
  const { desde, hasta, ventanaDias } = aplicarVentanaPorDefecto(req.query.desde, req.query.hasta);

  if (formato !== 'excel' && formato !== 'pdf') {
    return res.status(400).json({ error: 'Formato inválido. Usa formato=excel o formato=pdf.' });
  }

  try {
    const eventos = await obtenerHistorialFiltrado({ desde, hasta, ip, tipo, tipoDispositivo, hora, limite: 5000 });

    const partesFiltro = [];
    if (ventanaDias)    partesFiltro.push(`Últimos ${ventanaDias} días`);
    else                partesFiltro.push(`Fecha: ${desde || '...'} a ${hasta || '...'}`);
    if (ip)             partesFiltro.push(`IP/Nombre: ${ip}`);
    if (tipo)           partesFiltro.push(`Tipo: ${tipo === 'caida' ? 'Caída' : 'Recuperación'}`);
    const NOMBRE_TIPO = { nvr: 'NVR', camara: 'Cámara', access_point: 'Access Point', equipo_red: 'Equipo de red' };
    if (tipoDispositivo) partesFiltro.push(`Dispositivo: ${String(tipoDispositivo).split(',').map(x => NOMBRE_TIPO[x] || x).join(' y ')}`);
    if (hora !== undefined && hora !== '') partesFiltro.push(`Hora: ${hora}:00`);
    const descripcionFiltros = partesFiltro.length > 0 ? partesFiltro.join(' · ') : 'Sin filtros aplicados';

    const fechaArchivo = new Date().toISOString().slice(0, 10);

    if (formato === 'excel') {
      const buffer = await generarExcelHistorial(eventos, descripcionFiltros);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="historial-nvr-${fechaArchivo}.xlsx"`);
      res.send(buffer);
    } else {
      const buffer = await generarPDFHistorial(eventos, descripcionFiltros);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="historial-nvr-${fechaArchivo}.pdf"`);
      res.send(buffer);
    }
  } catch (err) {
    console.error('Error al exportar historial:', err.message);
    res.status(500).json({ error: 'No se pudo generar el archivo de exportación.' });
  }
}

// ── GET /api/red ──────────────────────────────────────────────────────────────
// Access Points y Equipos de red / Proveedores (monitoreados por ping), por
// piso o ubicación. Cada página filtra la categoría que le corresponde. Lo puede
// ver cualquier usuario con sesión, igual que el dashboard de NVRs.
export async function getRed(req, res) {
  res.json({ ...(getEstadoRed() || { pisos: [], ultimoChequeo: null }), monitoreo: getEstadoMonitoreo() });
}

// ── POST /api/red/verificar ───────────────────────────────────────────────────
// Botón "Actualizar" de esas páginas: ping inmediato a todos sus equipos.
export async function postVerificarRed(req, res) {
  res.json(verificarRedAhora());
}