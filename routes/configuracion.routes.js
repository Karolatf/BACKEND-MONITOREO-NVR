// ── Rutas del Panel de Configuración ──────────────────────────────────────────
// Todas exigen sesión. Ver la configuración y cambiarla depende de dos permisos
// distintos (el súper admin siempre puede): ver controllers/configuracionController.js.
import { Router } from 'express';
import { requiereAuth }    from '../middleware/authMiddleware.js';
import { requierePermiso } from '../middleware/permisos.js';
import { getConfiguracion, putHorario, putAlertas } from '../controllers/configuracionController.js';

const router = Router();

router.use(requiereAuth);

router.get('/', getConfiguracion); // El propio controlador decide qué grupos puede ver cada quien
router.put('/horario', requierePermiso('gestionar_horario_laboral'), putHorario);
router.put('/alertas', requierePermiso('gestionar_umbrales_alerta'), putAlertas);

export default router;