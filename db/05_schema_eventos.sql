-- [Paso 5 de 8] Ejecutar como app_user (conexion nvr_monitor en Workbench)
-- Historial de caídas y recuperaciones de NVRs, cámaras y Access Points.
--
-- Las primeras 7 columnas son las mismas de siempre (el código actual sigue
-- funcionando sin cambios). Las 3 últimas son nuevas y NULL por defecto:
--   dispositivo_id  id del dispositivo en su tabla (nvrs / camaras /
--                   access_points, según tipo_dispositivo). Sin llave foránea
--                   a propósito: el historial debe sobrevivir aunque el
--                   dispositivo se borre o se le cambie la IP.
--   zona            clave de la zona (fisica, paciente, cx, ucis) EN ESE
--                   MOMENTO. Solo NVRs y cámaras. Sirve para las gráficas
--                   por zona aunque el NVR luego se mueva o se borre.
--   piso            nombre del piso EN ESE MOMENTO. Solo Access Points.
--
-- Igual que `nombre`, `ip` y `nvr_nombre`, estas columnas guardan una
-- "foto" del momento del evento, no un enlace vivo.

USE nvr_monitor;

CREATE TABLE IF NOT EXISTS eventos (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  nombre           VARCHAR(100)                             NOT NULL,
  ip               VARCHAR(50)                              NOT NULL,
  tipo             ENUM('caida','recuperacion')             NOT NULL,
  tipo_dispositivo ENUM('nvr','camara','access_point')      NOT NULL,
  nvr_nombre       VARCHAR(100)                             NULL,
  fecha            DATETIME DEFAULT CURRENT_TIMESTAMP,
  dispositivo_id   INT                                      NULL,
  zona             VARCHAR(20)                              NULL,
  piso             VARCHAR(40)                              NULL
);

-- Indices: aceleran los filtros del historial y las gráficas
CREATE INDEX idx_fecha          ON eventos (fecha);
CREATE INDEX idx_ip             ON eventos (ip);
CREATE INDEX idx_nombre         ON eventos (nombre);
CREATE INDEX idx_tipo_fecha     ON eventos (tipo, fecha);
CREATE INDEX idx_tipodisp_fecha ON eventos (tipo_dispositivo, fecha);
CREATE INDEX idx_zona_fecha     ON eventos (zona, fecha);
CREATE INDEX idx_dispositivo    ON eventos (tipo_dispositivo, dispositivo_id, fecha);