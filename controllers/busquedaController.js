// ── Controlador de la búsqueda global ────────────────────────────────────────
// GET /api/busqueda?q=texto → coincidencias en NVRs, cámaras y Access Points.
// Lo puede usar cualquier usuario con sesión: solo devuelve lo mismo que ya se
// ve en el dashboard (nombre, IP, zona y estado), sin datos de configuración.
import { buscarDispositivos, ErrorBusqueda } from '../services/busquedaService.js';

export async function getBusqueda(req, res) {
  try {
    res.json(await buscarDispositivos(req.query.q));
  } catch (err) {
    if (err instanceof ErrorBusqueda) return res.status(400).json({ error: err.message });
    console.error('Error en la búsqueda global:', err.message);
    res.status(500).json({ error: 'No se pudo realizar la búsqueda.' });
  }
}