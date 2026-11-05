// ── Rutas de la API ───────────────────────────────────────────────────────────
import { Router }                  from 'express';
import { getStatus, getHistorial, exportarHistorial, postVerificar, getRed, postVerificarRed } from '../controllers/apiController.js';
import { requiereAuth }            from '../middleware/authMiddleware.js';
import { requierePermiso }         from '../middleware/permisos.js';

const router = Router();

router.get('/status',    requiereAuth, getStatus);    // Estado en tiempo real de NVRs
router.get('/historial', requiereAuth, getHistorial); // Historial con filtros
router.post('/verificar', requiereAuth, postVerificar); // Botón Actualizar: chequeo inmediato (cualquier usuario)
router.get('/red',            requiereAuth, getRed);           // Access Points y Equipos de red (cualquier usuario)
router.post('/red/verificar', requiereAuth, postVerificarRed); // Actualizar en esas páginas

// Exportar requiere el permiso "exportar_reportes" (el súper admin siempre
// puede; a un analista o al rol visualización hay que otorgárselo explícitamente
// desde Gestión de Usuarios)
router.get('/historial/exportar', requiereAuth, requierePermiso('exportar_reportes'), exportarHistorial);

export default router;