// ── Servicio de horario laboral ────────────────────────────────────────────────
// El horario (días y horas) se ajusta desde el Panel de Configuración y vive en
// la base de datos; aquí se lee de la caché en memoria (ver configuracionService.js),
// así que un cambio aplica en el siguiente chequeo, sin reiniciar el servidor.
import { obtenerHorario } from './configuracionService.js';

// ── ¿La fecha dada cae en horario laboral? ────────────────────────────────────
// Por defecto evalúa el momento actual. Recibe una fecha opcional para poder
// probar la función con fechas específicas.
export function esHorarioLaboral(fecha = new Date()) {
  const horario = obtenerHorario();
  if (!horario.diasLaborales.includes(fecha.getDay())) return false;

  const minutosActuales = fecha.getHours() * 60 + fecha.getMinutes();
  return minutosActuales >= horario.minutosInicio && minutosActuales < horario.minutosFin;
}