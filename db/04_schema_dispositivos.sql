-- [Paso 4 de 8] Ejecutar como app_user (conexion nvr_monitor en Workbench)
-- Se ejecuta DESPUES de 02_schema_auth.sql (usa la tabla `usuarios`).
--
-- Dispositivos que monitorea el sistema. Reemplaza al archivo
-- config/dispositivos.js: ahora se administran desde la web.
--
--   zonas          → las 4 secciones de seguridad (Física, Paciente, CX, UCIS)
--                    que agrupan NVRs y cámaras
--   pisos          → agrupación de los Access Points (Piso 1, Piso 2...);
--                    es independiente de las zonas
--   nvrs           → pertenece a una zona
--   camaras        → pertenece a un NVR
--   access_points  → pertenece a un piso
--
-- Columnas comunes de los tres tipos de dispositivo:
--   orden           posición en pantalla (dentro de su zona / NVR / piso)
--   activo          1 = se monitorea | 0 = en pausa (mantenimiento), sin
--                   borrar su configuración ni generar alertas
--   actualizado_por último usuario que lo modificó desde la web
--
-- Borrados:
--   - Borrar un NVR borra también sus cámaras (ON DELETE CASCADE).
--   - No se puede borrar una zona o un piso que todavía tenga dispositivos
--     (ON DELETE RESTRICT): primero hay que mover o borrar esos dispositivos.
--   - Borrar un dispositivo NO borra su historial: la tabla `eventos`
--     guarda su propia copia del nombre y la IP.
--
-- La IP de un NVR y la de un Access Point son únicas. La de una cámara NO lo
-- es a propósito: hoy hay cámaras registradas en dos NVR a la vez (la misma
-- cámara física grabada por dos equipos), y eso debe seguir siendo posible.

USE nvr_monitor;

CREATE TABLE IF NOT EXISTS zonas (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  clave  VARCHAR(20) NOT NULL,                  -- 'fisica' | 'paciente' | 'cx' | 'ucis'
  nombre VARCHAR(60) NOT NULL,                  -- texto que se ve en pantalla
  icono  VARCHAR(40) NOT NULL DEFAULT 'shield', -- nombre del ícono Lucide
  orden  INT         NOT NULL DEFAULT 0,
  UNIQUE KEY uq_zonas_clave (clave)
);

CREATE TABLE IF NOT EXISTS pisos (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(40) NOT NULL,                  -- 'Piso 1', 'Piso 2', 'Sótano'...
  orden  INT         NOT NULL DEFAULT 0,
  UNIQUE KEY uq_pisos_nombre (nombre)
);

CREATE TABLE IF NOT EXISTS nvrs (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  zona_id         INT          NOT NULL,
  nombre          VARCHAR(100) NOT NULL,
  ip              VARCHAR(45)  NOT NULL,
  orden           INT          NOT NULL DEFAULT 0,
  activo          TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  actualizado_por INT          NULL,
  UNIQUE KEY uq_nvrs_ip (ip),
  KEY idx_nvrs_zona (zona_id, orden),
  CONSTRAINT fk_nvrs_zona    FOREIGN KEY (zona_id)         REFERENCES zonas(id)    ON DELETE RESTRICT,
  CONSTRAINT fk_nvrs_usuario FOREIGN KEY (actualizado_por) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS camaras (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  nvr_id          INT          NOT NULL,
  nombre          VARCHAR(100) NOT NULL,
  ip              VARCHAR(45)  NOT NULL,
  orden           INT          NOT NULL DEFAULT 0,
  activo          TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  actualizado_por INT          NULL,
  KEY idx_camaras_nvr (nvr_id, orden),
  KEY idx_camaras_ip  (ip),
  CONSTRAINT fk_camaras_nvr     FOREIGN KEY (nvr_id)          REFERENCES nvrs(id)     ON DELETE CASCADE,
  CONSTRAINT fk_camaras_usuario FOREIGN KEY (actualizado_por) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS access_points (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  piso_id         INT          NOT NULL,
  nombre          VARCHAR(100) NOT NULL,
  ip              VARCHAR(45)  NOT NULL,
  orden           INT          NOT NULL DEFAULT 0,
  activo          TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  actualizado_por INT          NULL,
  UNIQUE KEY uq_access_points_ip (ip),
  KEY idx_access_points_piso (piso_id, orden),
  CONSTRAINT fk_access_points_piso    FOREIGN KEY (piso_id)         REFERENCES pisos(id)    ON DELETE RESTRICT,
  CONSTRAINT fk_access_points_usuario FOREIGN KEY (actualizado_por) REFERENCES usuarios(id) ON DELETE SET NULL
);