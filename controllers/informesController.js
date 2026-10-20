// ── Controlador de Gráficas e Informes ───────────────────────────────────────
// Rutas en routes/informes.routes.js:
//   GET /api/informes/meses       → meses que se pueden consultar
//   GET /api/informes?mes=AAAA-MM → datos de las gráficas de ese mes
//   GET /api/informes/pdf?mes=AAAA-MM → informe mensual en PDF
// Ver las gráficas exige "ver_graficas"; descargar el PDF exige además
// "exportar_reportes" (el mismo permiso de exportar del dashboard).
import { generarInforme, obtenerMesesDisponibles, ErrorInforme } from '../services/informesService.js';
import { generarPDFInforme } from '../services/informePdfService.js';

// ── GET /api/informes/meses ───────────────────────────────────────────────────
export async function getMeses(req, res) {
  try {
    res.json(await obtenerMesesDisponibles());
  } catch (err) {
    console.error('Error al listar los meses de informes:', err.message);
    res.status(500).json({ error: 'No se pudieron cargar los meses disponibles.' });
  }
}

// ── GET /api/informes?mes=AAAA-MM ─────────────────────────────────────────────
export async function getInforme(req, res) {
  try {
    res.json(await generarInforme(req.query.mes));
  } catch (err) {
    if (err instanceof ErrorInforme) return res.status(400).json({ error: err.message });
    console.error('Error al generar el informe:', err.message);
    res.status(500).json({ error: 'No se pudo generar el informe.' });
  }
}

// ── GET /api/informes/pdf?mes=AAAA-MM ─────────────────────────────────────────
export async function getInformePdf(req, res) {
  try {
    const informe = await generarInforme(req.query.mes);
    const buffer  = await generarPDFInforme(informe);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="informe-mensual-nvr-${informe.mes}.pdf"`);
    res.send(buffer);
  } catch (err) {
    if (err instanceof ErrorInforme) return res.status(400).json({ error: err.message });
    console.error('Error al generar el informe PDF:', err.message);
    res.status(500).json({ error: 'No se pudo generar el informe en PDF.' });
  }
}