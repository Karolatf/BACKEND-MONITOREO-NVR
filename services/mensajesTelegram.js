// ── Textos de los mensajes de Telegram ───────────────────────────────────────
// Aquí vive SOLO la redacción de los mensajes: funciones puras (reciben datos,
// devuelven texto) sin enviar nada ni consultar nada. Así se pueden probar una
// por una, y cambiar la redacción sin tocar la lógica de cuándo se avisa
// (esa está en notificadorService.js).
//
// Formato "agrupado por NVR": un mensaje por NVR afectado, con la lista de sus
// cámaras adentro, la zona, desde cuándo y cuántas lleva caídas ese NVR.
// Los mensajes usan el formato HTML de Telegram (negrita en el título); todo
// lo que viene de la base de datos pasa por esc() para que un nombre con "<" o
// "&" nunca rompa el mensaje.
// ─────────────────────────────────────────────────────────────────────────────

export const ROJO    = '🔴';
export const VERDE   = '🟢';
export const NARANJA = '🟠';
export const SIRENA  = '🚨';
export const LUNA    = '🌙';

const MAX_LINEAS = 8; // lista más larga que esto: se corta con "… y N más"

// ── Utilidades ────────────────────────────────────────────────────────────────
export const esc = valor =>
  String(valor ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const negrita = texto => `<b>${esc(texto)}</b>`;
const plural  = (n, uno, varios) => (n === 1 ? uno : varios);

// "10:42 p. m." — y si no es de hoy, antepone el día ("13/10 10:42 p. m.")
export function hora(marca, ahora = Date.now()) {
  const f = new Date(marca), hoy = new Date(ahora);
  const soloHora = f.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true });
  if (f.toDateString() === hoy.toDateString()) return soloHora;
  const dd = String(f.getDate()).padStart(2, '0'), mm = String(f.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm} ${soloHora}`;
}

// 90 000 ms → "2 min" | 3 700 000 → "1 h 2 min" | 100 000 000 → "1 d 3 h"
export function duracion(ms) {
  if (!Number.isFinite(ms) || ms < 60000) return 'menos de 1 min';
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return m ? `${h} h ${m} min` : `${h} h`;
  const d = Math.floor(h / 24), hh = h % 24;
  return hh ? `${d} d ${hh} h` : `${d} d`;
}

function lista(items, enLinea, max = MAX_LINEAS) {
  const lineas = items.slice(0, max).map(enLinea);
  if (items.length > max) lineas.push(`… y ${items.length - max} más (ver dashboard)`);
  return lineas;
}

const lineaDashboard = url => (url ? `Dashboard: ${esc(url)}` : null);

// ═════════════════════════════════════════════════════════════════════════════
//  CAÍDAS
// ═════════════════════════════════════════════════════════════════════════════

// Cámaras caídas de UN NVR
//   items: [{ nombre, ip, desde, sostenida }]   resumenNvr: { camarasCaidas, totalCamaras }
//   otra:  ya se había avisado de otra cámara de este mismo NVR hace poco → "MÁS"
export function caidaCamaras({ nvrNombre, zonaNombre, items, otra = false, resumenNvr = null, ahora = Date.now() }) {
  const n = items.length;
  const titulo = n === 1
    ? (otra ? 'OTRA CÁMARA CAÍDA' : 'CÁMARA CAÍDA')
    : `${n} CÁMARAS ${otra ? 'MÁS ' : ''}CAÍDAS`;
  const desde = Math.min(...items.map(i => i.desde));

  let linea2 = `Zona: ${esc(zonaNombre)} · desde ${hora(desde, ahora)}`;
  if (items.every(i => i.sostenida)) {
    linea2 += ` · fuera de horario laboral (lleva ${duracion(ahora - desde)})`;
  }

  const lineas = [
    `${ROJO} ${negrita(`${titulo} · ${nvrNombre}`)}`,
    linea2,
    ...lista(items, i => `• ${esc(i.nombre)} · ${esc(i.ip)}`)
  ];
  if (resumenNvr && resumenNvr.totalCamaras > 0) {
    lineas.push(`Ese NVR: ${resumenNvr.camarasCaidas} de ${resumenNvr.totalCamaras} cámaras caídas`);
  }
  return lineas.join('\n');
}

// Uno o varios NVR caídos (todos los del mismo aviso van juntos)
//   items: [{ nombre, ip, zonaNombre, nvrId, desde, sostenida }]   porNvr: Map(nvrId → resumen)
export function caidaNvrs({ items, porNvr = new Map(), ahora = Date.now() }) {
  const desde = Math.min(...items.map(i => i.desde));
  const sostenida = items.every(i => i.sostenida);
  const fuera = sostenida ? `Fuera de horario laboral: lleva ${duracion(ahora - desde)} caído` : null;

  if (items.length === 1) {
    const nvr = items[0];
    const r = porNvr.get(nvr.nvrId);
    const lineas = [
      `${ROJO} ${negrita(`NVR CAÍDO · ${nvr.nombre}`)}`,
      `Zona: ${esc(nvr.zonaNombre)} · IP ${esc(nvr.ip)}`,
      `Desde: ${hora(desde, ahora)}`
    ];
    if (fuera) lineas.push(fuera);
    if (r && r.totalCamaras > 0) lineas.push(`Sus cámaras: ${r.camarasCaidas} de ${r.totalCamaras} caídas`);
    return lineas.join('\n');
  }

  const lineas = [
    `${ROJO} ${negrita(`${items.length} NVR CAÍDOS`)}`,
    ...lista(items, i => `• ${esc(i.nombre)} · ${esc(i.ip)} · ${esc(i.zonaNombre)}`),
    `Desde: ${hora(desde, ahora)}`
  ];
  if (fuera) lineas.push(fuera);
  return lineas.join('\n');
}

// ═════════════════════════════════════════════════════════════════════════════
//  RECUPERACIONES
// ═════════════════════════════════════════════════════════════════════════════
//   items: [{ nombre, ip, duracionMs }]
export function recuperacionCamaras({ nvrNombre, items, resumenNvr = null }) {
  const n = items.length;
  const lineas = [
    `${VERDE} ${negrita(`${n === 1 ? 'CÁMARA RECUPERADA' : `${n} CÁMARAS RECUPERADAS`} · ${nvrNombre}`)}`,
    ...lista(items, i => `• ${esc(i.nombre)} · ${esc(i.ip)} · estuvo caída ${duracion(i.duracionMs)}`)
  ];
  if (resumenNvr && resumenNvr.totalCamaras > 0) {
    lineas.push(resumenNvr.camarasCaidas === 0
      ? 'Ese NVR: ya no tiene cámaras caídas'
      : `Ese NVR: sigue con ${resumenNvr.camarasCaidas} ${plural(resumenNvr.camarasCaidas, 'cámara caída', 'cámaras caídas')}`);
  }
  return lineas.join('\n');
}

export function recuperacionNvrs({ items }) {
  if (items.length === 1) {
    const nvr = items[0];
    return [
      `${VERDE} ${negrita(`NVR RECUPERADO · ${nvr.nombre}`)}`,
      `Estuvo caído ${duracion(nvr.duracionMs)} · IP ${esc(nvr.ip)}`
    ].join('\n');
  }
  return [
    `${VERDE} ${negrita(`${items.length} NVR RECUPERADOS`)}`,
    ...lista(items, i => `• ${esc(i.nombre)} · ${esc(i.ip)} · estuvo caído ${duracion(i.duracionMs)}`)
  ].join('\n');
}

// ═════════════════════════════════════════════════════════════════════════════
//  VARIOS NVR A LA VEZ (para no mandar un mensaje por cada uno)
// ═════════════════════════════════════════════════════════════════════════════
//   grupos: [{ nvrNombre, zonaNombre, cantidad }]
export function otrosNvr({ tipo, grupos }) {
  const cae = tipo === 'caida';
  const lineas = [
    `${cae ? ROJO : VERDE} ${negrita(`CÁMARAS ${cae ? 'CAÍDAS' : 'RECUPERADAS'} EN ${grupos.length} NVR MÁS`)}`,
    ...lista(grupos, g => `• ${esc(g.nvrNombre)} · ${g.cantidad} ${plural(g.cantidad, 'cámara', 'cámaras')} · ${esc(g.zonaNombre)}`)
  ];
  lineas.push('Detalle en el dashboard.');
  return lineas.join('\n');
}

// ═════════════════════════════════════════════════════════════════════════════
//  EQUIPOS INESTABLES (parpadean: se dejan de avisar sus cambios uno por uno)
// ═════════════════════════════════════════════════════════════════════════════
//   items: [{ nombre, ip, tipoDispositivo, nvrNombre }]
const lineaEquipo = i => `• ${esc(i.nombre)} · ${esc(i.ip)} · ${i.tipoDispositivo === 'nvr' ? 'NVR' : esc(i.nvrNombre)}`;

export function inestables({ items }) {
  return [
    `${NARANJA} ${negrita(`${items.length} ${plural(items.length, 'EQUIPO INESTABLE', 'EQUIPOS INESTABLES')}`)}`,
    'Cambian de estado seguido: no se avisa cada cambio hasta que se estabilicen.',
    ...lista(items, lineaEquipo)
  ].join('\n');
}

export function estabilizados({ items }) {
  return [
    `${VERDE} ${negrita(`${items.length} ${plural(items.length, 'EQUIPO ESTABILIZADO', 'EQUIPOS ESTABILIZADOS')}`)}`,
    'Vuelven a avisarse sus cambios con normalidad.',
    ...lista(items, lineaEquipo)
  ].join('\n');
}

// ═════════════════════════════════════════════════════════════════════════════
//  INCIDENTE MASIVO
// ═════════════════════════════════════════════════════════════════════════════
// resumen: { nvrsCaidos, camarasCaidas, total, porNvr: Map, porZona: [{ nombre, total }] }
function fraseTotal(r) {
  const partes = [];
  if (r.nvrsCaidos > 0)    partes.push(`${r.nvrsCaidos} ${plural(r.nvrsCaidos, 'NVR', 'NVR')}`);
  if (r.camarasCaidas > 0) partes.push(`${r.camarasCaidas} ${plural(r.camarasCaidas, 'cámara', 'cámaras')}`);
  return `${r.total} ${plural(r.total, 'equipo caído', 'equipos caídos')} (${partes.join(' y ')})`;
}

function desglose(r) {
  const zonas = [...r.porZona].sort((a, b) => b.total - a.total).slice(0, 4)
    .map(z => `${esc(z.nombre)} (${z.total})`).join(' · ');
  const afectados = [...r.porNvr.values()]
    .map(n => ({ ...n, peso: n.camarasCaidas + (n.nvrCaido ? 1 : 0) }))
    .filter(n => n.peso > 0)
    .sort((a, b) => b.peso - a.peso).slice(0, 3)
    .map(n => n.nvrCaido && n.camarasCaidas === 0
      ? `${esc(n.nombre)} (NVR caído)`
      : `${esc(n.nombre)} (${n.camarasCaidas} ${plural(n.camarasCaidas, 'cámara', 'cámaras')}${n.nvrCaido ? ' y el NVR' : ''})`)
    .join(' · ');
  const lineas = [];
  if (zonas) lineas.push(`Zonas: ${zonas}`);
  if (afectados) lineas.push(`Más afectados: ${afectados}`);
  return lineas;
}

export function incidenteInicio({ resumen, desde, ahora = Date.now(), url = '' }) {
  return [
    `${SIRENA} ${negrita(`INCIDENTE EN CURSO · ${fraseTotal(resumen)}`)}`,
    ...desglose(resumen),
    `Desde: ${hora(desde, ahora)}`,
    'Mientras dure, solo se envía un resumen cada 10 min (no cada equipo).',
    lineaDashboard(url)
  ].filter(Boolean).join('\n');
}

export function incidenteActualizacion({ resumen, totalAnterior, desde, ahora = Date.now(), url = '' }) {
  return [
    `${SIRENA} ${negrita(`INCIDENTE EN CURSO · ${fraseTotal(resumen)}`)}`,
    `Antes: ${totalAnterior} · lleva ${duracion(ahora - desde)}`,
    ...desglose(resumen),
    lineaDashboard(url)
  ].filter(Boolean).join('\n');
}

export function incidenteCierre({ resumen, pico, desde, ahora = Date.now(), url = '' }) {
  const siguen = [...resumen.porNvr.values()]
    .map(n => ({ ...n, peso: n.camarasCaidas + (n.nvrCaido ? 1 : 0) }))
    .filter(n => n.peso > 0).sort((a, b) => b.peso - a.peso);

  const lineas = [
    `${VERDE} ${negrita(`INCIDENTE RESUELTO · duró ${duracion(ahora - desde)}`)}`,
    `Pico: ${pico} equipos caídos a la vez.`
  ];
  if (resumen.total === 0) {
    lineas.push('Todos los equipos se recuperaron.');
  } else {
    lineas.push(`Siguen caídos (${resumen.total}):`);
    lineas.push(...lista(siguen, n => n.nvrCaido && n.camarasCaidas === 0
      ? `• ${esc(n.nombre)} · NVR caído`
      : `• ${esc(n.nombre)} · ${n.camarasCaidas} ${plural(n.camarasCaidas, 'cámara', 'cámaras')}${n.nvrCaido ? ' y el NVR' : ''}`, 5));
  }
  lineas.push(lineaDashboard(url));
  return lineas.filter(Boolean).join('\n');
}

// ═════════════════════════════════════════════════════════════════════════════
//  RESUMEN DE LA NOCHE (al empezar el horario laboral)
// ═════════════════════════════════════════════════════════════════════════════
export function resumenNocturno({ inestabilidades, caidasSostenidas, recuperacionesSostenidas }) {
  const lineas = [`${LUNA} ${negrita('RESUMEN DE LA NOCHE')}`];
  if (caidasSostenidas.length > 0) {
    lineas.push(`Caídas sostenidas (${caidasSostenidas.length}):`);
    lineas.push(...lista(caidasSostenidas, c => `• ${esc(c)}`, 10));
    lineas.push(`De esas, ya recuperadas: ${recuperacionesSostenidas.length}`);
  }
  if (inestabilidades > 0) {
    lineas.push(`Equipos con parpadeo breve: ${inestabilidades}`);
  }
  lineas.push('Revisa el historial para el detalle completo.');
  return lineas.join('\n');
}

// ═════════════════════════════════════════════════════════════════════════════
//  CONEXIÓN CON TELEGRAM
// ═════════════════════════════════════════════════════════════════════════════
export function conexionRestablecida({ omitidos }) {
  return [
    '📡 ' + negrita('SE REANUDÓ LA CONEXIÓN CON TELEGRAM'),
    `Durante la desconexión se omitieron ${omitidos} ${plural(omitidos, 'aviso antiguo', 'avisos antiguos')}.`,
    'Revisa el historial y el dashboard para el estado actual.'
  ].join('\n');
}
