-- [Paso 10] Ejecutar como app_user (conexion nvr_monitor en Workbench)
-- Monitoreo por ping de Access Points y de Equipos de red / Proveedores
-- (TDT, routers de proveedores, etc.).
--
-- Los dos tipos viven en la misma tabla `access_points` (misma estructura:
-- piso o ubicación, nombre, IP), diferenciados por la columna `categoria`:
--   'access_point' → se muestra en la página "Access Points"
--   'equipo_red'   → se muestra en la página "Equipos de red / Proveedores"
-- `proveedor` es opcional (ej. "Tigo", "TP-Link", "Claro").
--
-- También se agrega 'equipo_red' a los tipos de dispositivo del historial de
-- eventos, para que sus caídas y recuperaciones queden registradas.
--
-- Se ejecuta UNA sola vez en cada base de datos (Mac y PC). Si se ejecuta dos
-- veces, MySQL responde "Duplicate column name 'categoria'": es normal, quiere
-- decir que ya estaba aplicado y no cambió nada.

USE nvr_monitor;

ALTER TABLE access_points
  ADD COLUMN categoria ENUM('access_point', 'equipo_red') NOT NULL DEFAULT 'access_point' AFTER piso_id,
  ADD COLUMN proveedor VARCHAR(60) NULL AFTER ip,
  ADD KEY idx_access_points_categoria (categoria, piso_id, orden);

ALTER TABLE eventos
  MODIFY tipo_dispositivo ENUM('nvr', 'camara', 'access_point', 'equipo_red') NOT NULL;