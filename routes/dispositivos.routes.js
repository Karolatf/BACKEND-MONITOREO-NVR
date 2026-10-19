// ── Rutas de gestión de dispositivos ──────────────────────────────────────────
// Todas exigen sesión activa Y el permiso "gestionar_dispositivos" (el súper
// admin siempre puede; a un analista hay que otorgárselo desde Gestión de
// Usuarios). Una sola pestaña de la web cubre NVRs, cámaras y Access Points,
// por eso un solo permiso las protege a todas.
import { Router } from 'express';
import { requiereAuth }    from '../middleware/authMiddleware.js';
import { requierePermiso } from '../middleware/permisos.js';
import {
  getDispositivos,
  postNvr, putNvr, deleteNvr,
  postCamara, postCamarasLote, putCamara, deleteCamara,
  postPiso, putPiso, deletePiso,
  postAccessPoint, putAccessPoint, deleteAccessPoint
} from '../controllers/dispositivosController.js';

const router = Router();

router.use(requiereAuth, requierePermiso('gestionar_dispositivos'));

router.get('/', getDispositivos); // Árbol completo: zonas → NVRs → cámaras, y pisos → Access Points

router.post('/nvrs',       postNvr);
router.put('/nvrs/:id',    putNvr);
router.delete('/nvrs/:id', deleteNvr);

router.post('/camaras',        postCamara);
router.post('/camaras/lote',   postCamarasLote); // Antes que '/camaras/:id' (no hay conflicto: es POST)
router.put('/camaras/:id',     putCamara);
router.delete('/camaras/:id',  deleteCamara);

router.post('/pisos',        postPiso);
router.put('/pisos/:id',     putPiso);
router.delete('/pisos/:id',  deletePiso);

router.post('/access-points',        postAccessPoint);
router.put('/access-points/:id',     putAccessPoint);
router.delete('/access-points/:id',  deleteAccessPoint);

export default router;