// ── Marca institucional FCV / HIC para los PDF ───────────────────────────────
// Paleta, nombre del hospital y logo validado, para que todos los documentos
// que genera el sistema se vean iguales. Lo usa el informe mensual
// (informePdfService.js). El historial de eventos (exportService.js) tiene su
// propia copia de estos mismos valores, idéntica.
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath }            from 'url';
import { dirname, join }            from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);
const RUTA_LOGO  = join(__dirname, '..', 'assets', 'logo-hic.png');

// ── Paleta institucional (estricta) ───────────────────────────────────────────
export const COLOR = {
  vino:       '#98183a',
  vinoSuave:  '#d9a3b1',
  grisOscuro: '#2b2b2b',
  grisTexto:  '#595959',
  grisClaro:  '#8c8c8c',
  grisBorde:  '#e5e5e5',
  grisFondo:  '#f8f9fa',
  blanco:     '#ffffff',
  rojo:       '#d32f2f',
  verde:      '#2e7d32',
  ambar:      '#b7791f'
};

export const NOMBRE_HOSPITAL = 'Fundación Cardiovascular de Colombia — Hospital Internacional de Colombia';

// ── Validación manual del PNG ─────────────────────────────────────────────────
// No basta con que el archivo se llame .png: se revisa la firma, el bloque
// IHDR y que la cadena de bloques termine exactamente en IEND. Un logo dañado
// haría fallar el PDF completo; así, si está dañado, el PDF sale sin logo.
function validarPNG(buffer) {
  const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buffer || buffer.length < 33) return null;
  if (!buffer.subarray(0, 8).equals(FIRMA_PNG)) return null;
  if (buffer.toString('ascii', 12, 16) !== 'IHDR') return null;

  const ancho = buffer.readUInt32BE(16);
  const alto  = buffer.readUInt32BE(20);
  if (ancho <= 0 || alto <= 0 || ancho > 10000 || alto > 10000) return null;

  let pos = 8;
  while (pos + 8 <= buffer.length) {
    const longitudChunk = buffer.readUInt32BE(pos);
    const tipoChunk     = buffer.toString('ascii', pos + 4, pos + 8);
    const finChunk      = pos + 8 + longitudChunk + 4;
    if (finChunk > buffer.length) return null;
    if (tipoChunk === 'IEND') return finChunk === buffer.length ? { ancho, alto } : null;
    pos = finChunk;
  }
  return null;
}

// ── Logo (se lee una sola vez al arrancar) ────────────────────────────────────
let bufferLogo = null;
let ratioLogo  = 1;

if (existsSync(RUTA_LOGO)) {
  try {
    const candidato   = readFileSync(RUTA_LOGO);
    const dimensiones = validarPNG(candidato);
    if (dimensiones) {
      bufferLogo = candidato;
      ratioLogo  = dimensiones.ancho / dimensiones.alto;
    } else {
      console.error(`El logo en ${RUTA_LOGO} no es un PNG válido. El informe mensual se generará sin logo.`);
    }
  } catch (err) {
    console.error('No se pudo leer el logo para el informe mensual:', err.message);
  }
}

export function obtenerLogo() {
  return bufferLogo ? { buffer: bufferLogo, ratio: ratioLogo } : null;
}