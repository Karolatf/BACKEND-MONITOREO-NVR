// ── Protecciones técnicas del monitoreo (FIJAS, no editables desde la web) ───
// Estos valores NO están en el Panel de Configuración a propósito: no son
// decisiones de negocio sino mecanismos para que el sistema no se engañe a sí
// mismo. Un valor mal puesto aquí podría hacer que se dejen de avisar caídas
// reales (justo el peor escenario para un sistema de seguridad hospitalaria).
//
// Lo que SÍ se ajusta desde la web (horario laboral, minutos de aviso fuera de
// horario, sensibilidad de "inestable") vive en la base de datos: ver
// services/configuracionService.js.

// % de dispositivos fallando AL MISMO TIEMPO, en un mismo chequeo, para
// sospechar que el problema es del propio equipo de monitoreo (sin red/
// internet) y no de los NVRs/cámaras reales. Si se supera, el chequeo se
// omite por completo: no se actualiza ningún estado ni se manda ninguna
// alerta falsa.
export const UMBRAL_CORDURA_PORCENTAJE = 80;