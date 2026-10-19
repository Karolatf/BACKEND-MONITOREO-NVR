// ── Servicio de configuración del sistema ────────────────────────────────────
// Los parámetros que se ajustan desde el "Panel de Configuración" viven en la
// tabla `configuracion` (una fila por parámetro). Este archivo es el ÚNICO
// que la lee y la escribe:
//
//   - Al arrancar (y después de cada cambio) carga la tabla a una caché en
//     memoria. Así, el monitor consulta los valores en cada chequeo sin ir a
//     la base de datos, y un cambio aplica de inmediato, sin reiniciar nada.
//   - Todo lo que llega desde la web se valida ANTES de guardarse.
//   - Si la tabla no se puede leer, o un valor quedó mal (por ejemplo, editado
//     a mano en Workbench), el sistema sigue funcionando con el valor
//     predeterminado de ese parámetro y lo avisa en la consola.
//
// Dos grupos, cada uno con su propio permiso (ver config/permisos.js):
//   horario → gestionar_horario_laboral
//   alertas → gestionar_umbrales_alerta
//
// OJO: las protecciones técnicas (chequeo de cordura del 80 %, límite de
// conexiones simultáneas, puertos de video) NO están aquí a propósito: viven en
// config/protecciones.js y en el código del monitor. Un valor mal puesto ahí
// podría hacer que el sistema deje de avisar caídas reales.
// ─────────────────────────────────────────────────────────────────────────────
import { getPool } from '../db/conexion.js';

// Error "esperado": algo que la persona puede corregir (dato fuera de rango...).
export class ErrorConfiguracion extends Error {
  constructor(mensaje, estado = 400) {
    super(mensaje);
    this.estado = estado;
  }
}

// Valores de fábrica. Son los mismos que carga 07_datos_iniciales.sql.
export const PREDETERMINADOS = Object.freeze({
  horario: Object.freeze({ diasLaborales: [1, 2, 3, 4, 5], horaInicio: '06:00', horaFin: '17:30' }),
  alertas: Object.freeze({
    minutosSostenidoNoLaboral: 3, ventanaInestableMinutos: 15, cambiosInestableUmbral: 4,
    telegramVentanaSegundos: 60, telegramTopeMensajesMinuto: 10
  })
});

// Rangos permitidos para los números (los muestra la pantalla y se validan aquí).
export const LIMITES = Object.freeze({
  minutosSostenidoNoLaboral: Object.freeze({ min: 1, max: 120 }),
  ventanaInestableMinutos:   Object.freeze({ min: 1, max: 180 }),
  cambiosInestableUmbral:    Object.freeze({ min: 2, max: 50 }),
  telegramVentanaSegundos:   Object.freeze({ min: 10, max: 600 }),
  telegramTopeMensajesMinuto: Object.freeze({ min: 3, max: 30 })
});

// clave en la tabla → [grupo, campo]
const CLAVES = {
  'horario.dias_laborales':               ['horario', 'diasLaborales'],
  'horario.hora_inicio':                  ['horario', 'horaInicio'],
  'horario.hora_fin':                     ['horario', 'horaFin'],
  'alertas.minutos_sostenido_no_laboral': ['alertas', 'minutosSostenidoNoLaboral'],
  'alertas.flapping_ventana_minutos':     ['alertas', 'ventanaInestableMinutos'],
  'alertas.flapping_cambios_umbral':      ['alertas', 'cambiosInestableUmbral'],
  'alertas.telegram_ventana_segundos':    ['alertas', 'telegramVentanaSegundos'],
  'alertas.telegram_tope_mensajes_minuto': ['alertas', 'telegramTopeMensajesMinuto']
};
const CLAVE_DE = Object.fromEntries(Object.entries(CLAVES).map(([clave, [g, c]]) => [`${g}.${c}`, clave]));

// ── Validación de cada campo ──────────────────────────────────────────────────
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function validarDias(valor) {
  if (!Array.isArray(valor) || valor.length === 0) {
    throw new ErrorConfiguracion('Elige al menos un día laboral.');
  }
  const dias = [...new Set(valor.map(Number))];
  if (dias.some(d => !Number.isInteger(d) || d < 0 || d > 6)) {
    throw new ErrorConfiguracion('Los días deben ser números del 0 (domingo) al 6 (sábado).');
  }
  return dias.sort((a, b) => a - b);
}

function validarHora(valor, etiqueta) {
  if (typeof valor !== 'string' || !REGEX_HORA.test(valor.trim())) {
    throw new ErrorConfiguracion(`${etiqueta} no es una hora válida (formato HH:MM, de 00:00 a 23:59).`);
  }
  return valor.trim();
}

function validarEntero(campo, valor, etiqueta) {
  const { min, max } = LIMITES[campo];
  const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > max) {
    throw new ErrorConfiguracion(`${etiqueta} debe ser un número entero entre ${min} y ${max}.`);
  }
  return n;
}

const aMinutos = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

function validarCampo(grupo, campo, valor) {
  switch (`${grupo}.${campo}`) {
    case 'horario.diasLaborales':            return validarDias(valor);
    case 'horario.horaInicio':               return validarHora(valor, 'La hora de inicio');
    case 'horario.horaFin':                  return validarHora(valor, 'La hora de fin');
    case 'alertas.minutosSostenidoNoLaboral': return validarEntero(campo, valor, 'Los minutos de aviso fuera de horario');
    case 'alertas.ventanaInestableMinutos':   return validarEntero(campo, valor, 'La ventana de inestabilidad');
    case 'alertas.cambiosInestableUmbral':    return validarEntero(campo, valor, 'La cantidad de cambios');
    case 'alertas.telegramVentanaSegundos':   return validarEntero(campo, valor, 'El tiempo de agrupación de avisos');
    case 'alertas.telegramTopeMensajesMinuto': return validarEntero(campo, valor, 'El máximo de mensajes por minuto');
    default: throw new ErrorConfiguracion('Parámetro desconocido.');
  }
}

function validarGrupoHorario(datos) {
  const horario = {
    diasLaborales: validarCampo('horario', 'diasLaborales', datos?.diasLaborales),
    horaInicio:    validarCampo('horario', 'horaInicio',    datos?.horaInicio),
    horaFin:       validarCampo('horario', 'horaFin',       datos?.horaFin)
  };
  // El horario es de un mismo día (no cruza la medianoche): el inicio debe ser antes que el fin.
  if (aMinutos(horario.horaInicio) >= aMinutos(horario.horaFin)) {
    throw new ErrorConfiguracion('La hora de inicio debe ser anterior a la hora de fin.');
  }
  return horario;
}

function validarGrupoAlertas(datos) {
  return {
    minutosSostenidoNoLaboral: validarCampo('alertas', 'minutosSostenidoNoLaboral', datos?.minutosSostenidoNoLaboral),
    ventanaInestableMinutos:   validarCampo('alertas', 'ventanaInestableMinutos',   datos?.ventanaInestableMinutos),
    cambiosInestableUmbral:    validarCampo('alertas', 'cambiosInestableUmbral',    datos?.cambiosInestableUmbral),
    telegramVentanaSegundos:   validarCampo('alertas', 'telegramVentanaSegundos',   datos?.telegramVentanaSegundos),
    telegramTopeMensajesMinuto: validarCampo('alertas', 'telegramTopeMensajesMinuto', datos?.telegramTopeMensajesMinuto)
  };
}

// ── Caché en memoria ──────────────────────────────────────────────────────────
const copiar = grupo => JSON.parse(JSON.stringify(grupo));
let actual = { horario: copiar(PREDETERMINADOS.horario), alertas: copiar(PREDETERMINADOS.alertas) };
let meta   = { horario: null, alertas: null }; // { actualizadoEn, actualizadoPor } por grupo

// El valor de una columna JSON normalmente llega ya convertido; por si algún día
// llegara como texto ("\"06:00\"" o "3"), se intenta convertir.
function leerJson(valor) {
  if (typeof valor !== 'string') return valor;
  try { return JSON.parse(valor); } catch { return valor; }
}

export async function cargarConfiguracion() {
  try {
    const [filas] = await getPool().query(
      `SELECT c.clave, c.valor, c.actualizado_en, u.nombre AS usuario
         FROM configuracion c LEFT JOIN usuarios u ON u.id = c.actualizado_por`
    );

    const nuevo     = { horario: copiar(PREDETERMINADOS.horario), alertas: copiar(PREDETERMINADOS.alertas) };
    const nuevaMeta = { horario: null, alertas: null };

    for (const fila of filas) {
      const destino = CLAVES[fila.clave];
      if (!destino) continue; // una fila que este sistema no usa
      const [grupo, campo] = destino;
      try {
        nuevo[grupo][campo] = validarCampo(grupo, campo, leerJson(fila.valor));
      } catch (err) {
        console.warn(`Configuración "${fila.clave}" inválida en la base de datos (${err.message}) — se usa el valor predeterminado.`);
      }
      // "Última modificación" del grupo: la fila más reciente
      const fecha = fila.actualizado_en ? new Date(fila.actualizado_en) : null;
      const previa = nuevaMeta[grupo];
      if (fecha && (!previa || fecha > previa.actualizadoEn)) {
        nuevaMeta[grupo] = { actualizadoEn: fecha, actualizadoPor: fila.usuario || null };
      }
    }

    // Una combinación imposible (inicio ≥ fin) también se descarta
    if (aMinutos(nuevo.horario.horaInicio) >= aMinutos(nuevo.horario.horaFin)) {
      console.warn('Horario laboral inválido en la base de datos (inicio no es anterior al fin) — se usa el predeterminado.');
      nuevo.horario = copiar(PREDETERMINADOS.horario);
    }

    actual = nuevo;
    meta   = nuevaMeta;
  } catch (err) {
    console.error('No se pudo leer la configuración; se usan los valores predeterminados:', err.message);
  }
}

// ── Lectura (rápida, sin base de datos: se usa en cada chequeo del monitor) ──
export function obtenerHorario() {
  const h = actual.horario;
  return {
    diasLaborales: h.diasLaborales,
    horaInicio:    h.horaInicio,
    horaFin:       h.horaFin,
    minutosInicio: aMinutos(h.horaInicio),
    minutosFin:    aMinutos(h.horaFin)
  };
}
export const obtenerAlertas = () => actual.alertas;

// Un grupo tal como lo ve la pantalla: valores + quién lo modificó por última vez
export function obtenerGrupoParaApi(grupo) {
  const m = meta[grupo];
  return {
    ...copiar(actual[grupo]),
    actualizadoEn:  m ? m.actualizadoEn : null,
    actualizadoPor: m ? m.actualizadoPor : null
  };
}

// ── Escritura ─────────────────────────────────────────────────────────────────
async function guardar(grupo, valores, usuarioId) {
  const conexion = await getPool().getConnection();
  try {
    await conexion.beginTransaction();
    for (const [campo, valor] of Object.entries(valores)) {
      const clave = CLAVE_DE[`${grupo}.${campo}`];
      const json  = JSON.stringify(valor);
      const [r] = await conexion.query(
        'UPDATE configuracion SET valor = ?, actualizado_por = ? WHERE clave = ?',
        [json, usuarioId ?? null, clave]
      );
      if (r.affectedRows === 0) { // la fila no existía (base de datos antigua): se crea
        await conexion.query(
          'INSERT INTO configuracion (clave, valor, actualizado_por) VALUES (?, ?, ?)',
          [clave, json, usuarioId ?? null]
        );
      }
    }
    await conexion.commit();
  } catch (err) {
    try { await conexion.rollback(); } catch { /* sin transacción abierta */ }
    throw err;
  } finally {
    conexion.release();
  }
  await cargarConfiguracion(); // la caché toma el cambio de inmediato
  return obtenerGrupoParaApi(grupo);
}

export async function guardarHorario(datos, usuarioId) {
  return guardar('horario', validarGrupoHorario(datos), usuarioId);
}

export async function guardarAlertas(datos, usuarioId) {
  return guardar('alertas', validarGrupoAlertas(datos), usuarioId);
}
