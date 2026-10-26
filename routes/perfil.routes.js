// ── Rutas de "Mi Perfil" (cualquier usuario logueado) ─────────────────────────
import { Router } from 'express';
import { requiereAuth } from '../middleware/authMiddleware.js';
import { getPerfil, putEmailPerfil, getPreferencias, putPreferencias } from '../controllers/perfilController.js';

const router = Router();

router.use(requiereAuth);

router.get('/',       getPerfil);
router.put('/email',  putEmailPerfil);
router.get('/preferencias', getPreferencias); // Tema, idioma y notificaciones de la cuenta
router.put('/preferencias', putPreferencias);

export default router;