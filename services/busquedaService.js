// ── Búsqueda global de dispositivos ──────────────────────────────────────────
// La usa la barra de búsqueda del header (todas las páginas). Busca a la vez
// en NVRs, cámaras y Access Points por nombre o por IP, y devuelve cada
// coincidencia con su contexto (zona, NVR o piso) y su estado actual.
//
// Orden de los resultados (lo más probable primero):
//   1. IP exacta          (172.30.162.246)
//   2. IP que empieza así (172.30.162.)
//   3. Nombre exacto
//   4. Nombre que empieza así
//   5. Nombre o IP que lo contiene en cualquier parte
// A igual relevancia: NVR, luego cámara, luego Access Point, y por nombre.
import { getEstadoRed } from './redMonitorService.js';
import { getPool }         from '../db/conexion.js';
import { getUltimoEstado } from './monitorService.js';

export const LARGO_MINIMO = 2;
const LARGO_MAXIMO = 60;
const POR_TIPO     = 25; // candidatos por tipo antes de ordenar
const LIMITE       = 12; // resultados que se devuelven

export class ErrorBusqueda extends Error {}

// Los comodines de LIKE (% y _) se escapan: buscar "1_2" debe buscar ese
// texto literal, no "1 + cualquier carácter + 2".
const escaparLike = texto => texto.replace(/[\\%_]/g, c => `\\${c}`);

// Estado actual de NVRs y cámaras según el último chequeo del monitor
function mapaDeEstados() {
  const estado = getUltimoEstado();
  const nvrs = new Map(), camaras = new Map(), red = new Map();
  for (const piso of getEstadoRed()?.pisos || []) {
    for (const eq of piso.equipos) red.set(eq.id, eq.estadoVisual);
  }
  if (!estado) return { nvrs, camaras, red };
  for (const lista of Object.values(estado)) {
    if (!Array.isArray(lista)) continue;
    for (const nvr of lista) {
      nvrs.set(nvr.id, nvr.estadoVisual);
      for (const cam of nvr.camaras || []) camaras.set(cam.id, cam.estadoVisual);
    }
  }
  return { nvrs, camaras, red };
}

function relevancia(texto, { nombre, ip }) {
  const t  = texto.toLowerCase();
  const n  = String(nombre).toLowerCase();
  const i  = String(ip).toLowerCase();
  if (i === t)          return 0;
  if (i.startsWith(t))  return 1;
  if (n === t)          return 2;
  if (n.startsWith(t))  return 3;
  return 4;
}

const ORDEN_TIPO = { nvr: 0, camara: 1, access_point: 2, equipo_red: 3 };

export async function buscarDispositivos(consulta) {
  const texto = String(consulta ?? '').trim();
  if (texto.length < LARGO_MINIMO) throw new ErrorBusqueda(`Escribe al menos ${LARGO_MINIMO} caracteres.`);
  if (texto.length > LARGO_MAXIMO) throw new ErrorBusqueda(`La búsqueda admite máximo ${LARGO_MAXIMO} caracteres.`);

  const patron = `%${escaparLike(texto)}%`;
  const pool   = getPool();

  const [[nvrs], [camaras], [aps]] = await Promise.all([
    pool.query(`
      SELECT n.id, n.nombre, n.ip, n.activo, z.clave AS zona, z.nombre AS zona_nombre
        FROM nvrs n JOIN zonas z ON z.id = n.zona_id
       WHERE n.nombre LIKE ? OR n.ip LIKE ?
       LIMIT ${POR_TIPO}`, [patron, patron]),
    pool.query(`
      SELECT c.id, c.nombre, c.ip, c.activo, n.id AS nvr_id, n.nombre AS nvr_nombre, n.activo AS nvr_activo,
             z.clave AS zona, z.nombre AS zona_nombre
        FROM camaras c JOIN nvrs n ON n.id = c.nvr_id JOIN zonas z ON z.id = n.zona_id
       WHERE c.nombre LIKE ? OR c.ip LIKE ?
       LIMIT ${POR_TIPO}`, [patron, patron]),
    pool.query(`
      SELECT a.id, a.nombre, a.ip, a.activo, a.categoria, p.nombre AS piso
        FROM access_points a JOIN pisos p ON p.id = a.piso_id
       WHERE a.nombre LIKE ? OR a.ip LIKE ?
       LIMIT ${POR_TIPO}`, [patron, patron])
  ]);

  const estados = mapaDeEstados();

  // estado: normal | degradado | caido | sin_verificar  (lo que muestra el dashboard)
  //         en_pausa        → no se monitorea, no aparece en el dashboard
  const resultados = [
    ...nvrs.map(n => ({
      tipo: 'nvr', id: n.id, nombre: n.nombre, ip: n.ip,
      zona: n.zona, zonaNombre: n.zona_nombre,
      estado: !n.activo ? 'en_pausa' : (estados.nvrs.get(n.id) || 'sin_verificar')
    })),
    ...camaras.map(c => ({
      tipo: 'camara', id: c.id, nombre: c.nombre, ip: c.ip,
      nvrId: c.nvr_id, nvrNombre: c.nvr_nombre,
      zona: c.zona, zonaNombre: c.zona_nombre,
      estado: (!c.activo || !c.nvr_activo) ? 'en_pausa' : (estados.camaras.get(c.id) || 'sin_verificar')
    })),
    ...aps.map(a => ({
      tipo: a.categoria || 'access_point', id: a.id, nombre: a.nombre, ip: a.ip, piso: a.piso,
      estado: !a.activo ? 'en_pausa' : (estados.red.get(a.id) || 'sin_verificar')
    }))
  ];

  resultados.sort((a, b) =>
    relevancia(texto, a) - relevancia(texto, b) ||
    ORDEN_TIPO[a.tipo] - ORDEN_TIPO[b.tipo] ||
    String(a.nombre).localeCompare(String(b.nombre), 'es', { numeric: true }));

  return { consulta: texto, total: resultados.length, resultados: resultados.slice(0, LIMITE) };
}