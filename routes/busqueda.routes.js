// ── Rutas de la búsqueda global ───────────────────────────────────────────────
// Solo exige sesión: cualquier usuario que pueda ver el dashboard puede buscar.
import { Router } from 'express';
import { requiereAuth } from '../middleware/authMiddleware.js';
import { getBusqueda }  from '../controllers/busquedaController.js';

const router = Router();

router.get('/', requiereAuth, getBusqueda);

export default router;