// ── Servicio de Gráficas e Informes ──────────────────────────────────────────
// Calcula, a partir de la tabla `eventos`, los indicadores mensuales que se
// muestran en la sección "Gráficas e Informes" y en el informe PDF:
//
//   1. Disponibilidad por zona y por NVR
//   2. Caídas por día (NVRs y cámaras)
//   3. Comparativo contra el mes anterior
//   4. Ranking de los dispositivos más problemáticos
//   5. Tiempo de inactividad acumulado a lo largo del mes
//
// Cómo se mide el tiempo caído: cada dispositivo está "caído" desde su evento
// de caída hasta su evento de recuperación. Si al empezar el mes ya venía
// caído (su último evento ANTERIOR al mes fue una caída), se cuenta desde el
// primer instante del mes. Si sigue caído, se cuenta hasta el final del
// periodo (fin de mes, o ahora mismo si es el mes en curso).
//
// Disponibilidad = 1 − (tiempo caído / tiempo total del periodo).
//
// Alcance (se explica también en pantalla y en el PDF):
//   - Se incluyen los NVRs y cámaras registrados HOY y habilitados. Los que
//     están en pausa no se cuentan; los eliminados tampoco (su historial se
//     conserva en `eventos`, pero ya no pertenecen a ninguna zona).
//   - Solo se usan eventos con `dispositivo_id` (los registrados desde que los
//     dispositivos viven en la base de datos).
//   - El sistema solo sabe lo que registró: si el servidor estuvo apagado o
//     sin conectividad, ese tiempo no aparece como caída.
import { getPool }                    from '../db/conexion.js';
import { cargarZonasConDispositivos } from './dispositivosService.js';

const MS_HORA = 60 * 60 * 1000;
const MS_DIA  = 24 * MS_HORA;
const TOP_RANKING = 10;

// ── Errores de validación (el controlador los devuelve como 400) ──────────────
export class ErrorInforme extends Error {}

// ── Utilidades de fechas ──────────────────────────────────────────────────────
const pad = n => String(n).padStart(2, '0');

export function claveMes(fecha) {
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}`;
}

function claveDia(fecha) {
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`;
}

// 'YYYY-MM' → { inicio, finMes } en hora local del servidor (la misma en la
// que MySQL guarda `fecha`).
function rangoDelMes(mes) {
  const coincide = /^(\d{4})-(\d{2})$/.exec(String(mes || ''));
  if (!coincide) throw new ErrorInforme('Mes inválido. Usa el formato AAAA-MM.');
  const anio = Number(coincide[1]);
  const num  = Number(coincide[2]);
  if (num < 1 || num > 12) throw new ErrorInforme('Mes inválido. Usa el formato AAAA-MM.');
  return { inicio: new Date(anio, num - 1, 1), finMes: new Date(anio, num, 1) };
}

function mesAnterior(mes) {
  const { inicio } = rangoDelMes(mes);
  return claveMes(new Date(inicio.getFullYear(), inicio.getMonth() - 1, 1));
}

const redondear = (valor, decimales = 2) => {
  const f = 10 ** decimales;
  return Math.round(valor * f) / f;
};

// ── Universo de dispositivos (los registrados hoy y habilitados) ──────────────
async function cargarDispositivos() {
  const zonas = await cargarZonasConDispositivos();
  const dispositivos = new Map(); // 'nvr:12' | 'camara:345' → datos
  const zonasInfo = zonas.map(z => ({ clave: z.clave, nombre: z.nombre }));
  const nvrsInfo  = [];

  for (const zona of zonas) {
    for (const nvr of zona.nvrs) {
      if (!nvr.activo) continue;
      const camaras = nvr.camaras.filter(c => c.activo);
      dispositivos.set(`nvr:${nvr.id}`, {
        tipo: 'nvr', id: nvr.id, nombre: nvr.nombre, ip: nvr.ip,
        zona: zona.clave, zonaNombre: zona.nombre, nvrId: nvr.id, nvrNombre: nvr.nombre
      });
      for (const cam of camaras) {
        dispositivos.set(`camara:${cam.id}`, {
          tipo: 'camara', id: cam.id, nombre: cam.nombre, ip: cam.ip,
          zona: zona.clave, zonaNombre: zona.nombre, nvrId: nvr.id, nvrNombre: nvr.nombre
        });
      }
      nvrsInfo.push({ id: nvr.id, nombre: nvr.nombre, ip: nvr.ip, zona: zona.clave, zonaNombre: zona.nombre, camaras: camaras.map(c => c.id) });
    }
  }
  return { dispositivos, zonasInfo, nvrsInfo };
}

// ── Intervalos de caída de cada dispositivo dentro del periodo ────────────────
async function calcularIntervalos(inicio, fin, dispositivos) {
  const pool = getPool();

  // Estado de cada dispositivo justo antes de empezar el periodo
  const [previos] = await pool.query(`
    SELECT e.tipo_dispositivo, e.dispositivo_id, e.tipo
      FROM eventos e
      JOIN (SELECT MAX(id) AS max_id FROM eventos
             WHERE dispositivo_id IS NOT NULL
               AND tipo_dispositivo IN ('nvr','camara')
               AND fecha < ?
             GROUP BY tipo_dispositivo, dispositivo_id) u ON u.max_id = e.id
  `, [inicio]);

  // Eventos dentro del periodo, en orden
  const [eventos] = await pool.query(`
    SELECT tipo_dispositivo, dispositivo_id, tipo, fecha
      FROM eventos
     WHERE dispositivo_id IS NOT NULL
       AND tipo_dispositivo IN ('nvr','camara')
       AND fecha >= ? AND fecha < ?
     ORDER BY fecha, id
  `, [inicio, fin]);

  const caidoDesde = new Map(); // clave → timestamp en que empezó la caída abierta
  for (const fila of previos) {
    const clave = `${fila.tipo_dispositivo}:${fila.dispositivo_id}`;
    if (fila.tipo === 'caida' && dispositivos.has(clave)) caidoDesde.set(clave, inicio.getTime());
  }

  const intervalos = new Map(); // clave → [[desde, hasta], ...]
  const caidas     = new Map(); // clave → número de caídas en el periodo
  const caidasPorDia = new Map(); // 'YYYY-MM-DD' → { nvr, camara }

  const agregarIntervalo = (clave, desde, hasta) => {
    if (hasta <= desde) return;
    if (!intervalos.has(clave)) intervalos.set(clave, []);
    intervalos.get(clave).push([desde, hasta]);
  };

  for (const ev of eventos) {
    const clave = `${ev.tipo_dispositivo}:${ev.dispositivo_id}`;
    if (!dispositivos.has(clave)) continue;
    const momento = new Date(ev.fecha).getTime();

    if (ev.tipo === 'caida') {
      caidas.set(clave, (caidas.get(clave) || 0) + 1);
      const dia = claveDia(new Date(ev.fecha));
      if (!caidasPorDia.has(dia)) caidasPorDia.set(dia, { nvr: 0, camara: 0 });
      caidasPorDia.get(dia)[ev.tipo_dispositivo]++;
      if (!caidoDesde.has(clave)) caidoDesde.set(clave, momento);
    } else if (caidoDesde.has(clave)) {
      agregarIntervalo(clave, caidoDesde.get(clave), momento);
      caidoDesde.delete(clave);
    }
  }

  // Lo que sigue caído al cerrar el periodo
  for (const [clave, desde] of caidoDesde) agregarIntervalo(clave, desde, fin.getTime());

  return { intervalos, caidas, caidasPorDia };
}

const sumarIntervalos = lista => (lista || []).reduce((total, [a, b]) => total + (b - a), 0);

// Reparte los intervalos por día: Map 'YYYY-MM-DD' → ms caídos ese día
function repartirPorDia(lista, mapa) {
  for (const [desde, hasta] of lista || []) {
    let cursor = desde;
    while (cursor < hasta) {
      const d = new Date(cursor);
      const finDia = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
      const tramo  = Math.min(hasta, finDia) - cursor;
      const dia    = claveDia(d);
      mapa.set(dia, (mapa.get(dia) || 0) + tramo);
      cursor += tramo;
    }
  }
}

// ── Cálculo de un mes ─────────────────────────────────────────────────────────
async function calcularMes(mes, universo) {
  const { inicio, finMes } = rangoDelMes(mes);
  const ahora = new Date();
  if (inicio > ahora) throw new ErrorInforme('No se puede generar un informe de un mes que todavía no empieza.');
  const fin = finMes < ahora ? finMes : ahora;
  const duracion = fin.getTime() - inicio.getTime();

  const { dispositivos, zonasInfo, nvrsInfo } = universo;
  const { intervalos, caidas, caidasPorDia } = await calcularIntervalos(inicio, fin, dispositivos);

  const caidoMs       = clave => sumarIntervalos(intervalos.get(clave));
  const disponibilidad = msCaido => duracion > 0 ? Math.max(0, 1 - msCaido / duracion) * 100 : 100;

  // ── Por zona ──
  const zonas = zonasInfo.map(z => {
    let total = 0, msCaidoTotal = 0, numCaidas = 0;
    for (const [clave, d] of dispositivos) {
      if (d.zona !== z.clave) continue;
      total++;
      msCaidoTotal += caidoMs(clave);
      numCaidas    += caidas.get(clave) || 0;
    }
    return {
      clave: z.clave, nombre: z.nombre, dispositivos: total,
      disponibilidad:   total > 0 ? redondear(disponibilidad(msCaidoTotal / total), 3) : null,
      caidas:           numCaidas,
      horasInactividad: redondear(msCaidoTotal / MS_HORA, 2)
    };
  });

  // ── Global ──
  let msCaidoGlobal = 0, totalCaidas = 0, afectados = 0;
  for (const clave of dispositivos.keys()) {
    const ms = caidoMs(clave);
    msCaidoGlobal += ms;
    totalCaidas   += caidas.get(clave) || 0;
    if (ms > 0 || caidas.get(clave)) afectados++;
  }
  const totalDispositivos = dispositivos.size;

  // ── Por NVR (el NVR solo, y el promedio de sus cámaras) ──
  const nvrs = nvrsInfo.map(n => {
    const msNvr = caidoMs(`nvr:${n.id}`);
    const msCamaras = n.camaras.reduce((s, id) => s + caidoMs(`camara:${id}`), 0);
    const caidasCamaras = n.camaras.reduce((s, id) => s + (caidas.get(`camara:${id}`) || 0), 0);
    return {
      id: n.id, nombre: n.nombre, ip: n.ip, zona: n.zona, zonaNombre: n.zonaNombre,
      camaras: n.camaras.length,
      disponibilidadNvr:     redondear(disponibilidad(msNvr), 3),
      disponibilidadCamaras: n.camaras.length > 0 ? redondear(disponibilidad(msCamaras / n.camaras.length), 3) : null,
      caidasNvr:     caidas.get(`nvr:${n.id}`) || 0,
      caidasCamaras,
      horasInactividad: redondear((msNvr + msCamaras) / MS_HORA, 2)
    };
  });

  // ── Ranking ──
  const ranking = [...dispositivos.entries()]
    .map(([clave, d]) => ({
      tipo: d.tipo, nombre: d.nombre, ip: d.ip, nvrNombre: d.tipo === 'camara' ? d.nvrNombre : null,
      zonaNombre: d.zonaNombre, caidas: caidas.get(clave) || 0, msCaido: caidoMs(clave)
    }))
    .filter(r => r.caidas > 0 || r.msCaido > 0)
    .sort((a, b) => b.caidas - a.caidas || b.msCaido - a.msCaido || a.nombre.localeCompare(b.nombre))
    .slice(0, TOP_RANKING)
    .map(({ msCaido, ...r }) => ({ ...r, horasInactividad: redondear(msCaido / MS_HORA, 2) }));

  // ── Días del periodo (para las dos gráficas diarias) ──
  const dias = [];
  for (let d = new Date(inicio); d < fin; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    dias.push(claveDia(d));
  }

  const porDia = dias.map(dia => ({ dia, nvr: caidasPorDia.get(dia)?.nvr || 0, camara: caidasPorDia.get(dia)?.camara || 0 }));

  // ── Inactividad acumulada por zona (horas, sumando día a día) ──
  const inactividadAcumulada = zonasInfo.map(z => {
    const mapa = new Map();
    for (const [clave, d] of dispositivos) {
      if (d.zona === z.clave) repartirPorDia(intervalos.get(clave), mapa);
    }
    let acumulado = 0;
    return {
      clave: z.clave, nombre: z.nombre,
      valores: dias.map(dia => { acumulado += mapa.get(dia) || 0; return redondear(acumulado / MS_HORA, 2); })
    };
  });

  return {
    mes,
    periodo: { inicio: inicio.toISOString(), fin: fin.toISOString(), enCurso: fin < finMes, dias: dias.length },
    kpis: {
      disponibilidad:        totalDispositivos > 0 ? redondear(disponibilidad(msCaidoGlobal / totalDispositivos), 3) : null,
      caidas:                totalCaidas,
      horasInactividad:      redondear(msCaidoGlobal / MS_HORA, 2),
      dispositivosAfectados: afectados,
      totalDispositivos
    },
    zonas, nvrs, ranking,
    caidasPorDia: porDia,
    inactividadAcumulada: { dias, series: inactividadAcumulada }
  };
}

// ── Primer mes con eventos registrados ────────────────────────────────────────
async function primerMesConEventos() {
  const [[fila]] = await getPool().query(
    `SELECT MIN(fecha) AS primera FROM eventos WHERE dispositivo_id IS NOT NULL AND tipo_dispositivo IN ('nvr','camara')`
  );
  return fila?.primera ? claveMes(new Date(fila.primera)) : null;
}

// ── Meses disponibles para elegir (del primer evento al mes actual) ───────────
export async function obtenerMesesDisponibles() {
  const actual  = claveMes(new Date());
  const primero = (await primerMesConEventos()) || actual;
  const meses = [];
  let cursor = rangoDelMes(actual).inicio;
  const limite = rangoDelMes(primero < actual ? primero : actual).inicio;
  while (cursor >= limite) {
    meses.push(claveMes(cursor));
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1);
  }
  return { meses, actual };
}

// ── Informe completo de un mes (lo que usan la pantalla y el PDF) ─────────────
export async function generarInforme(mes) {
  const universo = await cargarDispositivos();
  const actual   = await calcularMes(mes, universo);

  // Comparativo: el mes anterior solo tiene sentido si para entonces ya se
  // registraban eventos. Si no, se marca como "sin datos" en vez de mostrar
  // un 100 % que no significa nada.
  const claveAnterior = mesAnterior(mes);
  const primero       = await primerMesConEventos();
  const hayAnterior   = primero !== null && primero <= claveAnterior;
  const anterior      = hayAnterior ? await calcularMes(claveAnterior, universo) : null;

  const comparativo = {
    mesAnterior: claveAnterior,
    hayDatos:    hayAnterior,
    global: {
      disponibilidadActual:   actual.kpis.disponibilidad,
      disponibilidadAnterior: anterior?.kpis.disponibilidad ?? null,
      caidasActual:           actual.kpis.caidas,
      caidasAnterior:         anterior?.kpis.caidas ?? null
    },
    zonas: actual.zonas.map(z => {
      const previa = anterior?.zonas.find(p => p.clave === z.clave);
      return {
        clave: z.clave, nombre: z.nombre,
        disponibilidadActual:   z.disponibilidad,
        disponibilidadAnterior: previa?.disponibilidad ?? null,
        caidasActual:           z.caidas,
        caidasAnterior:         previa?.caidas ?? null
      };
    })
  };

  return { ...actual, comparativo, generado: new Date().toISOString() };
}