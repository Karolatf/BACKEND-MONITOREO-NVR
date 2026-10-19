// ── Controlador del Panel de Configuración ────────────────────────────────────
// Recibe la petición, llama al servicio y responde. Las validaciones viven en
// services/configuracionService.js.
//
// Permisos (el súper administrador siempre puede todo):
//   gestionar_horario_laboral  → ver y cambiar el horario laboral
//   gestionar_umbrales_alerta  → ver y cambiar los tiempos y umbrales de alerta
// Quien tenga solo uno de los dos ve únicamente su tarjeta.
// ─────────────────────────────────────────────────────────────────────────────
import * as servicio from '../services/configuracionService.js';
import { ErrorConfiguracion, PREDETERMINADOS, LIMITES } from '../services/configuracionService.js';
import { esHorarioLaboral } from '../services/horarioService.js';

const PERMISO_HORARIO = 'gestionar_horario_laboral';
const PERMISO_ALERTAS = 'gestionar_umbrales_alerta';

const tienePermiso = (usuario, clave) =>
  usuario?.rol === 'superadmin' || (Array.isArray(usuario?.permisos) && usuario.permisos.includes(clave));

// Cómo ve el servidor "este momento" con la configuración vigente: sirve para
// comprobar de un vistazo que el horario quedó como se esperaba.
function ahora() {
  const d   = new Date();
  const dos = n => String(n).padStart(2, '0');
  return { esLaboral: esHorarioLaboral(d), hora: `${dos(d.getHours())}:${dos(d.getMinutes())}`, dia: d.getDay() };
}

function responderError(res, err) {
  if (err instanceof ErrorConfiguracion) return res.status(err.estado).json({ error: err.message });
  console.error('Error en configuración:', err.message);
  res.status(500).json({ error: 'No se pudo guardar la configuración. Intenta de nuevo.' });
}

export function getConfiguracion(req, res) {
  const puedeHorario = tienePermiso(req.usuario, PERMISO_HORARIO);
  const puedeAlertas = tienePermiso(req.usuario, PERMISO_ALERTAS);
  if (!puedeHorario && !puedeAlertas) {
    return res.status(403).json({ error: 'No tienes permiso para ver la configuración.' });
  }
  res.json({
    horario:         puedeHorario ? servicio.obtenerGrupoParaApi('horario') : null,
    alertas:         puedeAlertas ? servicio.obtenerGrupoParaApi('alertas') : null,
    predeterminados: PREDETERMINADOS,
    limites:         LIMITES,
    ahora:           ahora()
  });
}

export async function putHorario(req, res) {
  try {
    const horario = await servicio.guardarHorario(req.body, req.usuario.id);
    res.json({ horario, ahora: ahora() });
  } catch (err) { responderError(res, err); }
}

export async function putAlertas(req, res) {
  try {
    const alertas = await servicio.guardarAlertas(req.body, req.usuario.id);
    res.json({ alertas, ahora: ahora() });
  } catch (err) { responderError(res, err); }
}