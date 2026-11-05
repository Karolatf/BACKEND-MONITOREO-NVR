// ── Servicio de dispositivos (NVRs, cámaras, pisos y Access Points) ──────────
// Todo lo que el sistema monitorea vive en la base de datos (tablas zonas,
// nvrs, camaras, pisos y access_points). Este archivo es el ÚNICO lugar que
// lee y escribe esas tablas desde la web: el controlador solo recibe la
// petición y llama a estas funciones.
//
// Cada función valida lo que llega ANTES de tocar la base de datos, y cuando
// algo no cuadra lanza un ErrorDispositivo con un mensaje en español listo
// para mostrarle a la persona (el controlador lo convierte en la respuesta).
// ─────────────────────────────────────────────────────────────────────────────
import { getPool } from '../db/conexion.js';

// Error "esperado": algo que la persona puede corregir (dato inválido, IP
// repetida, no existe...). Lleva el código HTTP que le corresponde.
export class ErrorDispositivo extends Error {
  constructor(mensaje, estado = 400) {
    super(mensaje);
    this.estado = estado;
  }
}

const MAX_CAMARAS_POR_LOTE = 200;

// IPv4 estricta: 4 números de 0 a 255, sin ceros a la izquierda (172.030.1.1
// se rechaza a propósito: algunas herramientas lo leen como octal).
const OCTETO    = '(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
const REGEX_IPV4 = new RegExp(`^${OCTETO}(\\.${OCTETO}){3}$`);

// ── Validadores de campos ─────────────────────────────────────────────────────
function textoObligatorio(valor, etiqueta, max) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  if (!texto) throw new ErrorDispositivo(`${etiqueta} es obligatorio.`);
  if (texto.length > max) {
    throw new ErrorDispositivo(`${etiqueta} no puede tener más de ${max} caracteres.`);
  }
  return texto;
}

function ipValida(valor) {
  const ip = typeof valor === 'string' ? valor.trim() : '';
  if (!ip) throw new ErrorDispositivo('La IP es obligatoria.');
  if (!REGEX_IPV4.test(ip)) {
    throw new ErrorDispositivo(`"${ip}" no es una IP válida (ejemplo: 172.30.162.246).`);
  }
  return ip;
}

function idPositivo(valor, etiqueta) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw new ErrorDispositivo(`${etiqueta} no es válido.`);
  return n;
}

function booleano(valor, etiqueta) {
  if (valor === true  || valor === 1 || valor === '1' || valor === 'true')  return 1;
  if (valor === false || valor === 0 || valor === '0' || valor === 'false') return 0;
  throw new ErrorDispositivo(`${etiqueta} debe ser verdadero o falso.`);
}

function enteroNoNegativo(valor, etiqueta) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 0) throw new ErrorDispositivo(`${etiqueta} debe ser un número entero, 0 o mayor.`);
  return n;
}

function datosComoObjeto(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw new ErrorDispositivo('No se recibieron datos válidos.');
  }
  return datos;
}

const tiene = (datos, campo) => Object.prototype.hasOwnProperty.call(datos, campo);

// ── Formato de salida (activo como true/false, no como 1/0) ──────────────────
const formatear = fila => ({ ...fila, activo: !!fila.activo });

// ── ¿Esa IP ya está en uso? ───────────────────────────────────────────────────
// Reglas:
//  - La IP de un NVR y la de un Access Point son únicas entre sí.
//  - Ninguna cámara puede tener la IP de un NVR o de un Access Point (sería
//    revisar el mismo equipo dos veces, casi seguro un error de digitación).
//  - Una cámara SÍ puede repetirse entre NVRs distintos (hoy hay cámaras
//    grabadas por dos NVR a la vez), pero no dos veces dentro del mismo NVR.
// Devuelve el mensaje del conflicto, o null si la IP está libre.
// `q` es el pool o una conexión de transacción (ambos tienen .query).
async function conflictoDeIp(q, ip, { tipo, excluirId = null, nvrId = null }) {
  if (tipo === 'camara') {
    const [nvr] = await q.query('SELECT nombre FROM nvrs WHERE ip = ? LIMIT 1', [ip]);
    if (nvr.length) return `Esa IP ya pertenece al NVR "${nvr[0].nombre}".`;

    const [ap] = await q.query('SELECT nombre FROM access_points WHERE ip = ? LIMIT 1', [ip]);
    if (ap.length) return `Esa IP ya pertenece al Access Point "${ap[0].nombre}".`;

    const [repetida] = await q.query(
      `SELECT c.nombre, n.nombre AS nvr FROM camaras c JOIN nvrs n ON n.id = c.nvr_id
        WHERE c.nvr_id = ? AND c.ip = ? AND c.id <> ? LIMIT 1`,
      [nvrId, ip, excluirId ?? 0]
    );
    if (repetida.length) {
      return `El NVR "${repetida[0].nvr}" ya tiene una cámara con esa IP ("${repetida[0].nombre}").`;
    }
    return null;
  }

  // NVR o Access Point
  const [nvr] = await q.query(
    'SELECT nombre FROM nvrs WHERE ip = ? AND id <> ? LIMIT 1',
    [ip, tipo === 'nvr' ? (excluirId ?? 0) : 0]
  );
  if (nvr.length) return `Esa IP ya está registrada como NVR "${nvr[0].nombre}".`;

  const [ap] = await q.query(
    'SELECT nombre FROM access_points WHERE ip = ? AND id <> ? LIMIT 1',
    [ip, tipo === 'ap' ? (excluirId ?? 0) : 0]
  );
  if (ap.length) return `Esa IP ya está registrada como Access Point "${ap[0].nombre}".`;

  const [cam] = await q.query(
    `SELECT c.nombre, n.nombre AS nvr FROM camaras c JOIN nvrs n ON n.id = c.nvr_id WHERE c.ip = ? LIMIT 1`,
    [ip]
  );
  if (cam.length) return `Esa IP ya está registrada como cámara "${cam[0].nombre}" del NVR "${cam[0].nvr}".`;

  return null;
}

async function exigirIpLibre(q, ip, opciones) {
  const conflicto = await conflictoDeIp(q, ip, opciones);
  if (conflicto) throw new ErrorDispositivo(conflicto, 409);
}

// ── Utilidades de base de datos ───────────────────────────────────────────────
async function buscarPorId(tabla, id, etiqueta) {
  // `tabla` solo viene de este mismo archivo (nunca de lo que escribe la persona).
  const [filas] = await getPool().query(`SELECT * FROM ${tabla} WHERE id = ?`, [id]);
  if (!filas.length) throw new ErrorDispositivo(`${etiqueta} no existe.`, 404);
  return filas[0];
}

async function siguienteOrden(q, tabla, columnaPadre, idPadre) {
  const [[fila]] = await q.query(
    `SELECT COALESCE(MAX(orden), 0) + 1 AS siguiente FROM ${tabla} WHERE ${columnaPadre} = ?`,
    [idPadre]
  );
  return fila.siguiente;
}

// UPDATE parcial: solo toca las columnas que llegaron. Los nombres de columna
// vienen de este archivo, nunca de la petición; los valores van como parámetros.
async function aplicarCambios(tabla, id, campos, usuarioId) {
  const columnas = Object.keys(campos);
  if (columnas.length === 0) throw new ErrorDispositivo('No se envió ningún dato para modificar.');
  const asignaciones = columnas.map(c => `${c} = ?`);
  const valores      = columnas.map(c => campos[c]);
  asignaciones.push('actualizado_por = ?');
  valores.push(usuarioId ?? null);
  await getPool().query(`UPDATE ${tabla} SET ${asignaciones.join(', ')} WHERE id = ?`, [...valores, id]);
}

// Si dos personas guardan la misma IP casi al mismo tiempo, la restricción
// UNIQUE de la base de datos es la última barrera: se traduce a un mensaje claro.
function traducirErrorDeBD(err, mensajeDuplicado) {
  if (err && err.code === 'ER_DUP_ENTRY') return new ErrorDispositivo(mensajeDuplicado, 409);
  return err;
}

// ═════════════════════════════════════════════════════════════════════════════
//  LECTURA
// ═════════════════════════════════════════════════════════════════════════════

// Zonas con sus NVRs y las cámaras de cada NVR, en el orden de pantalla.
// También la usa el motor de monitoreo en cada ciclo.
export async function cargarZonasConDispositivos() {
  const pool = getPool();
  const [zonas]   = await pool.query('SELECT id, clave, nombre, icono, orden FROM zonas ORDER BY orden, id');
  const [nvrs]    = await pool.query('SELECT id, zona_id, nombre, ip, orden, activo FROM nvrs ORDER BY orden, id');
  const [camaras] = await pool.query('SELECT id, nvr_id, nombre, ip, orden, activo FROM camaras ORDER BY orden, id');

  const camarasPorNvr = new Map();
  for (const c of camaras) {
    if (!camarasPorNvr.has(c.nvr_id)) camarasPorNvr.set(c.nvr_id, []);
    camarasPorNvr.get(c.nvr_id).push(formatear(c));
  }
  const nvrsPorZona = new Map();
  for (const n of nvrs) {
    if (!nvrsPorZona.has(n.zona_id)) nvrsPorZona.set(n.zona_id, []);
    nvrsPorZona.get(n.zona_id).push({ ...formatear(n), camaras: camarasPorNvr.get(n.id) || [] });
  }
  return zonas.map(z => ({ ...z, nvrs: nvrsPorZona.get(z.id) || [] }));
}

// Pisos con sus Access Points.
export async function cargarPisosConAccessPoints() {
  const pool = getPool();
  const [pisos] = await pool.query('SELECT id, nombre, orden FROM pisos ORDER BY orden, id');
  const [aps]   = await pool.query('SELECT id, piso_id, categoria, nombre, ip, proveedor, orden, activo FROM access_points ORDER BY orden, id');

  const apsPorPiso = new Map();
  for (const a of aps) {
    if (!apsPorPiso.has(a.piso_id)) apsPorPiso.set(a.piso_id, []);
    apsPorPiso.get(a.piso_id).push(formatear(a));
  }
  return pisos.map(p => ({ ...p, accessPoints: apsPorPiso.get(p.id) || [] }));
}

// Todo junto, para la pantalla de "Gestionar Dispositivos".
export async function obtenerArbol() {
  const [zonas, pisos] = await Promise.all([cargarZonasConDispositivos(), cargarPisosConAccessPoints()]);
  return { zonas, pisos };
}

// ═════════════════════════════════════════════════════════════════════════════
//  NVRs
// ═════════════════════════════════════════════════════════════════════════════

export async function crearNvr(datos, usuarioId) {
  datos = datosComoObjeto(datos);
  const zonaId = idPositivo(datos.zona_id, 'La zona');
  const nombre = textoObligatorio(datos.nombre, 'El nombre', 100);
  const ip     = ipValida(datos.ip);
  const activo = tiene(datos, 'activo') ? booleano(datos.activo, 'activo') : 1;

  const pool = getPool();
  const [zona] = await pool.query('SELECT id FROM zonas WHERE id = ?', [zonaId]);
  if (!zona.length) throw new ErrorDispositivo('La zona indicada no existe.', 404);

  await exigirIpLibre(pool, ip, { tipo: 'nvr' });
  const orden = tiene(datos, 'orden')
    ? enteroNoNegativo(datos.orden, 'El orden')
    : await siguienteOrden(pool, 'nvrs', 'zona_id', zonaId);

  try {
    const [r] = await pool.query(
      'INSERT INTO nvrs (zona_id, nombre, ip, orden, activo, actualizado_por) VALUES (?, ?, ?, ?, ?, ?)',
      [zonaId, nombre, ip, orden, activo, usuarioId ?? null]
    );
    return formatear(await buscarPorId('nvrs', r.insertId, 'El NVR'));
  } catch (err) {
    throw traducirErrorDeBD(err, 'Ya existe un dispositivo con esa IP.');
  }
}

export async function actualizarNvr(id, datos, usuarioId) {
  datos = datosComoObjeto(datos);
  id = idPositivo(id, 'El NVR');
  const actual = await buscarPorId('nvrs', id, 'El NVR');
  const pool   = getPool();
  const cambios = {};

  if (tiene(datos, 'nombre')) cambios.nombre = textoObligatorio(datos.nombre, 'El nombre', 100);
  if (tiene(datos, 'activo')) cambios.activo = booleano(datos.activo, 'activo');
  if (tiene(datos, 'orden'))  cambios.orden  = enteroNoNegativo(datos.orden, 'El orden');

  if (tiene(datos, 'ip')) {
    const ip = ipValida(datos.ip);
    if (ip !== actual.ip) {
      await exigirIpLibre(pool, ip, { tipo: 'nvr', excluirId: id });
      cambios.ip = ip;
    }
  }

  if (tiene(datos, 'zona_id')) {
    const zonaId = idPositivo(datos.zona_id, 'La zona');
    if (zonaId !== actual.zona_id) {
      const [zona] = await pool.query('SELECT id FROM zonas WHERE id = ?', [zonaId]);
      if (!zona.length) throw new ErrorDispositivo('La zona indicada no existe.', 404);
      cambios.zona_id = zonaId;
      // Al cambiarlo de zona va al final de la nueva, salvo que se indique otro orden
      if (!tiene(datos, 'orden')) cambios.orden = await siguienteOrden(pool, 'nvrs', 'zona_id', zonaId);
    }
  }

  try {
    await aplicarCambios('nvrs', id, cambios, usuarioId);
  } catch (err) {
    throw traducirErrorDeBD(err, 'Ya existe un dispositivo con esa IP.');
  }
  return formatear(await buscarPorId('nvrs', id, 'El NVR'));
}

export async function eliminarNvr(id) {
  id = idPositivo(id, 'El NVR');
  const nvr = await buscarPorId('nvrs', id, 'El NVR');
  const pool = getPool();
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM camaras WHERE nvr_id = ?', [id]);
  await pool.query('DELETE FROM nvrs WHERE id = ?', [id]); // sus cámaras se borran en cascada
  return { eliminado: formatear(nvr), camarasEliminadas: total };
}

// ═════════════════════════════════════════════════════════════════════════════
//  CÁMARAS
// ═════════════════════════════════════════════════════════════════════════════

export async function crearCamara(datos, usuarioId) {
  datos = datosComoObjeto(datos);
  const nvrId  = idPositivo(datos.nvr_id, 'El NVR');
  const nombre = textoObligatorio(datos.nombre, 'El nombre', 100);
  const ip     = ipValida(datos.ip);
  const activo = tiene(datos, 'activo') ? booleano(datos.activo, 'activo') : 1;

  const pool = getPool();
  const [nvr] = await pool.query('SELECT id FROM nvrs WHERE id = ?', [nvrId]);
  if (!nvr.length) throw new ErrorDispositivo('El NVR indicado no existe.', 404);

  await exigirIpLibre(pool, ip, { tipo: 'camara', nvrId });
  const orden = tiene(datos, 'orden')
    ? enteroNoNegativo(datos.orden, 'El orden')
    : await siguienteOrden(pool, 'camaras', 'nvr_id', nvrId);

  const [r] = await pool.query(
    'INSERT INTO camaras (nvr_id, nombre, ip, orden, activo, actualizado_por) VALUES (?, ?, ?, ?, ?, ?)',
    [nvrId, nombre, ip, orden, activo, usuarioId ?? null]
  );
  return formatear(await buscarPorId('camaras', r.insertId, 'La cámara'));
}

// Varias cámaras de una vez (por ejemplo, las 32 de un NVR nuevo). Es todo o
// nada: si UNA tiene un problema, no se guarda ninguna y el mensaje dice cuál.
export async function crearCamarasLote(datos, usuarioId) {
  datos = datosComoObjeto(datos);
  const nvrId = idPositivo(datos.nvr_id, 'El NVR');
  const lista = datos.camaras;
  if (!Array.isArray(lista) || lista.length === 0) {
    throw new ErrorDispositivo('Envía al menos una cámara en la lista "camaras".');
  }
  if (lista.length > MAX_CAMARAS_POR_LOTE) {
    throw new ErrorDispositivo(`Máximo ${MAX_CAMARAS_POR_LOTE} cámaras por envío.`);
  }

  const conexion = await getPool().getConnection();
  try {
    const [nvr] = await conexion.query('SELECT id FROM nvrs WHERE id = ?', [nvrId]);
    if (!nvr.length) throw new ErrorDispositivo('El NVR indicado no existe.', 404);

    const limpias = [];
    const vistas  = new Set();
    for (let i = 0; i < lista.length; i++) {
      const fila = `Cámara ${i + 1} de la lista`;
      const item = lista[i] || {};
      let nombre, ip;
      try {
        nombre = textoObligatorio(item.nombre, 'El nombre', 100);
        ip     = ipValida(item.ip);
      } catch (err) {
        throw new ErrorDispositivo(`${fila}: ${err.message}`);
      }
      if (vistas.has(ip)) throw new ErrorDispositivo(`${fila}: la IP ${ip} está repetida dentro de la misma lista.`);
      vistas.add(ip);
      const conflicto = await conflictoDeIp(conexion, ip, { tipo: 'camara', nvrId });
      if (conflicto) throw new ErrorDispositivo(`${fila} (${ip}): ${conflicto}`, 409);
      limpias.push({ nombre, ip });
    }

    await conexion.beginTransaction();
    let orden = await siguienteOrden(conexion, 'camaras', 'nvr_id', nvrId);
    const filas = limpias.map(c => [nvrId, c.nombre, c.ip, orden++, 1, usuarioId ?? null]);
    await conexion.query(
      'INSERT INTO camaras (nvr_id, nombre, ip, orden, activo, actualizado_por) VALUES ?',
      [filas]
    );
    await conexion.commit();
    return { creadas: limpias.length };
  } catch (err) {
    try { await conexion.rollback(); } catch { /* no había transacción abierta */ }
    throw err;
  } finally {
    conexion.release();
  }
}

export async function actualizarCamara(id, datos, usuarioId) {
  datos = datosComoObjeto(datos);
  id = idPositivo(id, 'La cámara');
  const actual = await buscarPorId('camaras', id, 'La cámara');
  const pool   = getPool();
  const cambios = {};

  if (tiene(datos, 'nombre')) cambios.nombre = textoObligatorio(datos.nombre, 'El nombre', 100);
  if (tiene(datos, 'activo')) cambios.activo = booleano(datos.activo, 'activo');
  if (tiene(datos, 'orden'))  cambios.orden  = enteroNoNegativo(datos.orden, 'El orden');

  const nvrFinal = tiene(datos, 'nvr_id') ? idPositivo(datos.nvr_id, 'El NVR') : actual.nvr_id;
  const ipFinal  = tiene(datos, 'ip')     ? ipValida(datos.ip)                 : actual.ip;

  if (nvrFinal !== actual.nvr_id) {
    const [nvr] = await pool.query('SELECT id FROM nvrs WHERE id = ?', [nvrFinal]);
    if (!nvr.length) throw new ErrorDispositivo('El NVR indicado no existe.', 404);
    cambios.nvr_id = nvrFinal;
    if (!tiene(datos, 'orden')) cambios.orden = await siguienteOrden(pool, 'camaras', 'nvr_id', nvrFinal);
  }
  if (ipFinal !== actual.ip) cambios.ip = ipFinal;

  // Solo se revisa la IP si cambió la IP o el NVR: así se puede renombrar una
  // cámara que ya tenía una IP repetida de antes sin que lo impida.
  if (cambios.ip !== undefined || cambios.nvr_id !== undefined) {
    await exigirIpLibre(pool, ipFinal, { tipo: 'camara', excluirId: id, nvrId: nvrFinal });
  }

  await aplicarCambios('camaras', id, cambios, usuarioId);
  return formatear(await buscarPorId('camaras', id, 'La cámara'));
}

export async function eliminarCamara(id) {
  id = idPositivo(id, 'La cámara');
  const camara = await buscarPorId('camaras', id, 'La cámara');
  await getPool().query('DELETE FROM camaras WHERE id = ?', [id]);
  return { eliminado: formatear(camara) };
}

// ═════════════════════════════════════════════════════════════════════════════
//  PISOS
// ═════════════════════════════════════════════════════════════════════════════

async function exigirNombreDePisoLibre(nombre, excluirId = 0) {
  const [r] = await getPool().query('SELECT id FROM pisos WHERE nombre = ? AND id <> ? LIMIT 1', [nombre, excluirId]);
  if (r.length) throw new ErrorDispositivo(`Ya existe un piso llamado "${nombre}".`, 409);
}

export async function crearPiso(datos) {
  datos = datosComoObjeto(datos);
  const nombre = textoObligatorio(datos.nombre, 'El nombre del piso', 40);
  await exigirNombreDePisoLibre(nombre);

  const pool = getPool();
  let orden;
  if (tiene(datos, 'orden')) {
    orden = enteroNoNegativo(datos.orden, 'El orden');
  } else {
    const [[fila]] = await pool.query('SELECT COALESCE(MAX(orden), 0) + 1 AS siguiente FROM pisos');
    orden = fila.siguiente;
  }
  try {
    const [r] = await pool.query('INSERT INTO pisos (nombre, orden) VALUES (?, ?)', [nombre, orden]);
    return await buscarPorId('pisos', r.insertId, 'El piso');
  } catch (err) {
    throw traducirErrorDeBD(err, `Ya existe un piso llamado "${nombre}".`);
  }
}

export async function actualizarPiso(id, datos) {
  datos = datosComoObjeto(datos);
  id = idPositivo(id, 'El piso');
  await buscarPorId('pisos', id, 'El piso');
  const cambios = {};
  if (tiene(datos, 'nombre')) {
    cambios.nombre = textoObligatorio(datos.nombre, 'El nombre del piso', 40);
    await exigirNombreDePisoLibre(cambios.nombre, id);
  }
  if (tiene(datos, 'orden')) cambios.orden = enteroNoNegativo(datos.orden, 'El orden');
  if (Object.keys(cambios).length === 0) throw new ErrorDispositivo('No se envió ningún dato para modificar.');

  const columnas = Object.keys(cambios);
  try {
    await getPool().query(
      `UPDATE pisos SET ${columnas.map(c => `${c} = ?`).join(', ')} WHERE id = ?`,
      [...columnas.map(c => cambios[c]), id]
    );
  } catch (err) {
    throw traducirErrorDeBD(err, 'Ya existe un piso con ese nombre.');
  }
  return buscarPorId('pisos', id, 'El piso');
}

export async function eliminarPiso(id) {
  id = idPositivo(id, 'El piso');
  const piso = await buscarPorId('pisos', id, 'El piso');
  const pool = getPool();
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM access_points WHERE piso_id = ?', [id]);
  if (total > 0) {
    throw new ErrorDispositivo(
      `El piso "${piso.nombre}" tiene ${total} Access Point${total === 1 ? '' : 's'}. Muévelos a otro piso o elimínalos primero.`,
      409
    );
  }
  await pool.query('DELETE FROM pisos WHERE id = ?', [id]);
  return { eliminado: piso };
}

// ═════════════════════════════════════════════════════════════════════════════
//  ACCESS POINTS
// ═════════════════════════════════════════════════════════════════════════════

// Categoría (Access Point o Equipo de red / Proveedor) y proveedor opcional
const CATEGORIAS = ['access_point', 'equipo_red'];
function categoriaValida(valor) {
  if (!CATEGORIAS.includes(valor)) throw new ErrorDispositivo('El tipo de equipo no es válido.', 400);
  return valor;
}
function proveedorOpcional(valor) {
  if (valor === null || valor === undefined) return null;
  const texto = String(valor).trim();
  if (!texto) return null;
  if (texto.length > 60) throw new ErrorDispositivo('El proveedor no puede tener más de 60 caracteres.', 400);
  return texto;
}

export async function crearAccessPoint(datos, usuarioId) {
  datos = datosComoObjeto(datos);
  const pisoId = idPositivo(datos.piso_id, 'El piso');
  const nombre = textoObligatorio(datos.nombre, 'El nombre', 100);
  const ip     = ipValida(datos.ip);
  const activo = tiene(datos, 'activo') ? booleano(datos.activo, 'activo') : 1;
  const categoria = tiene(datos, 'categoria') ? categoriaValida(datos.categoria) : 'access_point';
  const proveedor = proveedorOpcional(datos.proveedor);

  const pool = getPool();
  const [piso] = await pool.query('SELECT id FROM pisos WHERE id = ?', [pisoId]);
  if (!piso.length) throw new ErrorDispositivo('El piso indicado no existe.', 404);

  await exigirIpLibre(pool, ip, { tipo: 'ap' });
  const orden = tiene(datos, 'orden')
    ? enteroNoNegativo(datos.orden, 'El orden')
    : await siguienteOrden(pool, 'access_points', 'piso_id', pisoId);

  try {
    const [r] = await pool.query(
      'INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo, actualizado_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [pisoId, categoria, nombre, ip, proveedor, orden, activo, usuarioId ?? null]
    );
    return formatear(await buscarPorId('access_points', r.insertId, 'El Access Point'));
  } catch (err) {
    throw traducirErrorDeBD(err, 'Ya existe un dispositivo con esa IP.');
  }
}

export async function actualizarAccessPoint(id, datos, usuarioId) {
  datos = datosComoObjeto(datos);
  id = idPositivo(id, 'El Access Point');
  const actual = await buscarPorId('access_points', id, 'El Access Point');
  const pool   = getPool();
  const cambios = {};

  if (tiene(datos, 'nombre')) cambios.nombre = textoObligatorio(datos.nombre, 'El nombre', 100);
  if (tiene(datos, 'activo')) cambios.activo = booleano(datos.activo, 'activo');
  if (tiene(datos, 'orden'))  cambios.orden  = enteroNoNegativo(datos.orden, 'El orden');
  if (tiene(datos, 'categoria')) cambios.categoria = categoriaValida(datos.categoria);
  if (tiene(datos, 'proveedor')) cambios.proveedor = proveedorOpcional(datos.proveedor);

  if (tiene(datos, 'ip')) {
    const ip = ipValida(datos.ip);
    if (ip !== actual.ip) {
      await exigirIpLibre(pool, ip, { tipo: 'ap', excluirId: id });
      cambios.ip = ip;
    }
  }

  if (tiene(datos, 'piso_id')) {
    const pisoId = idPositivo(datos.piso_id, 'El piso');
    if (pisoId !== actual.piso_id) {
      const [piso] = await pool.query('SELECT id FROM pisos WHERE id = ?', [pisoId]);
      if (!piso.length) throw new ErrorDispositivo('El piso indicado no existe.', 404);
      cambios.piso_id = pisoId;
      if (!tiene(datos, 'orden')) cambios.orden = await siguienteOrden(pool, 'access_points', 'piso_id', pisoId);
    }
  }

  try {
    await aplicarCambios('access_points', id, cambios, usuarioId);
  } catch (err) {
    throw traducirErrorDeBD(err, 'Ya existe un dispositivo con esa IP.');
  }
  return formatear(await buscarPorId('access_points', id, 'El Access Point'));
}

export async function eliminarAccessPoint(id) {
  id = idPositivo(id, 'El Access Point');
  const ap = await buscarPorId('access_points', id, 'El Access Point');
  await getPool().query('DELETE FROM access_points WHERE id = ?', [id]);
  return { eliminado: formatear(ap) };
}