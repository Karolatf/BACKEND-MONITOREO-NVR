// ── Rutas de Gráficas e Informes ──────────────────────────────────────────────
// Todas exigen sesión y el permiso "ver_graficas" (el súper admin siempre
// puede). Descargar el PDF exige además "exportar_reportes", el mismo permiso
// que ya controla el botón Exportar del dashboard.
import { Router } from 'express';
import { requiereAuth }    from '../middleware/authMiddleware.js';
import { requierePermiso } from '../middleware/permisos.js';
import { getMeses, getInforme, getInformePdf } from '../controllers/informesController.js';

const router = Router();

router.use(requiereAuth, requierePermiso('ver_graficas'));

router.get('/meses', getMeses);
router.get('/pdf',   requierePermiso('exportar_reportes'), getInformePdf);
router.get('/',      getInforme);

export default router;