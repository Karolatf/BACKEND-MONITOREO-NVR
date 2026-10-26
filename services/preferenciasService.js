// ── Preferencias de interfaz por usuario ──────────────────────────────────────
// Tema, idioma y notificaciones en pantalla, guardados en la cuenta de cada
// persona (tabla `preferencias_usuario`, ver db/09_schema_preferencias.sql).
//
// Si la tabla todavía no existe (no se ha ejecutado el .sql en ese equipo), el
// sistema sigue funcionando como antes —preferencias solo en el navegador— y
// se avisa una vez en la consola. Por eso estas funciones nunca lanzan error.
import { getPool } from '../db/conexion.js';

export const TEMAS   = ['oscuro', 'claro'];
export const IDIOMAS = ['es', 'en'];

let avisoTablaFaltante = false;

function tablaFaltante(err) {
  if (err?.code !== 'ER_NO_SUCH_TABLE') return false;
  if (!avisoTablaFaltante) {
    avisoTablaFaltante = true;
    console.warn(
      'AVISO: no existe la tabla preferencias_usuario. Las preferencias (tema, idioma, ' +
      'notificaciones) se guardan solo en el navegador. Ejecuta db/09_schema_preferencias.sql ' +
      'en MySQL Workbench para guardarlas por usuario.'
    );
  }
  return true;
}

// Devuelve { disponible, preferencias }:
// - disponible: false si la tabla no existe (el navegador decide, como antes)
// - preferencias: null si el usuario nunca ha cambiado nada (valores de fábrica)
export async function obtenerPreferencias(usuarioId) {
  try {
    const [rows] = await getPool().query(
      'SELECT tema, idioma, notificaciones FROM preferencias_usuario WHERE usuario_id = ?',
      [usuarioId]
    );
    if (!rows.length) return { disponible: true, preferencias: null };
    const p = rows[0];
    return {
      disponible: true,
      preferencias: { tema: p.tema, idioma: p.idioma, notificaciones: !!p.notificaciones }
    };
  } catch (err) {
    if (tablaFaltante(err)) return { disponible: false, preferencias: null };
    console.error('Error al leer preferencias:', err.message);
    return { disponible: false, preferencias: null };
  }
}

// Guarda solo los campos que vienen en `cambios`; los demás se conservan (o
// toman el valor de fábrica si es la primera vez).
export async function guardarPreferencias(usuarioId, cambios) {
  const tema           = TEMAS.includes(cambios.tema)     ? cambios.tema   : null;
  const idioma         = IDIOMAS.includes(cambios.idioma) ? cambios.idioma : null;
  const notificaciones = typeof cambios.notificaciones === 'boolean' ? (cambios.notificaciones ? 1 : 0) : null;

  try {
    await getPool().execute(
      `INSERT INTO preferencias_usuario (usuario_id, tema, idioma, notificaciones)
       VALUES (?, COALESCE(?, 'oscuro'), COALESCE(?, 'es'), COALESCE(?, 1))
       ON DUPLICATE KEY UPDATE
         tema           = COALESCE(?, tema),
         idioma         = COALESCE(?, idioma),
         notificaciones = COALESCE(?, notificaciones)`,
      [usuarioId, tema, idioma, notificaciones, tema, idioma, notificaciones]
    );
    return { ok: true };
  } catch (err) {
    if (tablaFaltante(err)) return { ok: false, disponible: false };
    console.error('Error al guardar preferencias:', err.message);
    return { ok: false };
  }
}