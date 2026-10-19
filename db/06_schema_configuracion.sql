-- [Paso 6 de 8] Ejecutar como app_user (conexion nvr_monitor en Workbench)
-- Parámetros del sistema que se ajustan desde el "Panel de Configuración"
-- (horario laboral, sensibilidad de "inestable", tiempos de espera).
--
-- Una fila por parámetro (clave → valor). Así, si en el futuro hay que
-- ajustar algo nuevo, es una fila más, sin tocar la estructura de la tabla.
-- `valor` es JSON: acepta números (3), texto ("06:00") y listas ([1,2,3]).
--
-- OJO: los parámetros de protección técnica (el límite de 80% del "chequeo
-- de cordura", las 40 conexiones simultáneas y los puertos de video) NO están
-- aquí a propósito: se quedan fijos en el código.

USE nvr_monitor;

CREATE TABLE IF NOT EXISTS configuracion (
  clave           VARCHAR(80)  NOT NULL PRIMARY KEY,
  valor           JSON         NOT NULL,
  descripcion     VARCHAR(255) NULL,
  actualizado_en  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  actualizado_por INT          NULL,
  CONSTRAINT fk_configuracion_usuario FOREIGN KEY (actualizado_por) REFERENCES usuarios(id) ON DELETE SET NULL
);