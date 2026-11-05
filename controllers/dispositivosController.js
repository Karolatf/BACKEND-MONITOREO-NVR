// ── Controlador de dispositivos (NVRs, cámaras, pisos y Access Points) ───────
// Recibe la petición, llama al servicio y responde. Toda la lógica y las
// validaciones viven en services/dispositivosService.js.
//
// Cada vez que algo se guarda, borra o cambia, se le avisa al motor de
// monitoreo (refrescarEstructura) para que el dashboard muestre el cambio de
// inmediato, sin esperar al siguiente chequeo y sin reiniciar el servidor.
// ─────────────────────────────────────────────────────────────────────────────
import * as servicio from '../services/dispositivosService.js';
import { ErrorDispositivo } from '../services/dispositivosService.js';
import { refrescarEstructura } from '../services/monitorService.js';
import { refrescarRed } from '../services/redMonitorService.js';

async function ejecutar(res, { exito = 200, refrescar = false } = {}, accion) {
  try {
    const cuerpo = await accion();
    // Se espera a que el monitor tome el cambio ANTES de responder: así, cuando la
    // pantalla recibe el "guardado", el dashboard ya lo refleja (son unos milisegundos).
    // refrescarEstructura nunca lanza error: si algo falla, lo registra y sigue.
    if (refrescar) await Promise.all([refrescarEstructura(), refrescarRed()]);
    res.status(exito).json(cuerpo);
  } catch (err) {
    if (err instanceof ErrorDispositivo) {
      return res.status(err.estado).json({ error: err.message });
    }
    console.error('Error en dispositivos:', err.message);
    res.status(500).json({ error: 'No se pudo completar la operación. Intenta de nuevo.' });
  }
}

const escritura = { exito: 201, refrescar: true };
const cambio    = { exito: 200, refrescar: true };

// ── Lectura ───────────────────────────────────────────────────────────────────
export const getDispositivos = (req, res) => ejecutar(res, {}, () => servicio.obtenerArbol());

// ── NVRs ──────────────────────────────────────────────────────────────────────
export const postNvr   = (req, res) => ejecutar(res, escritura, () => servicio.crearNvr(req.body, req.usuario.id));
export const putNvr    = (req, res) => ejecutar(res, cambio,    () => servicio.actualizarNvr(req.params.id, req.body, req.usuario.id));
export const deleteNvr = (req, res) => ejecutar(res, cambio,    () => servicio.eliminarNvr(req.params.id));

// ── Cámaras ───────────────────────────────────────────────────────────────────
export const postCamara      = (req, res) => ejecutar(res, escritura, () => servicio.crearCamara(req.body, req.usuario.id));
export const postCamarasLote = (req, res) => ejecutar(res, escritura, () => servicio.crearCamarasLote(req.body, req.usuario.id));
export const putCamara       = (req, res) => ejecutar(res, cambio,    () => servicio.actualizarCamara(req.params.id, req.body, req.usuario.id));
export const deleteCamara    = (req, res) => ejecutar(res, cambio,    () => servicio.eliminarCamara(req.params.id));

// ── Pisos ─────────────────────────────────────────────────────────────────────
export const postPiso   = (req, res) => ejecutar(res, escritura, () => servicio.crearPiso(req.body));
export const putPiso    = (req, res) => ejecutar(res, cambio,    () => servicio.actualizarPiso(req.params.id, req.body));
export const deletePiso = (req, res) => ejecutar(res, cambio,    () => servicio.eliminarPiso(req.params.id));

// ── Access Points ─────────────────────────────────────────────────────────────
export const postAccessPoint   = (req, res) => ejecutar(res, escritura, () => servicio.crearAccessPoint(req.body, req.usuario.id));
export const putAccessPoint    = (req, res) => ejecutar(res, cambio,    () => servicio.actualizarAccessPoint(req.params.id, req.body, req.usuario.id));
export const deleteAccessPoint = (req, res) => ejecutar(res, cambio,    () => servicio.eliminarAccessPoint(req.params.id));