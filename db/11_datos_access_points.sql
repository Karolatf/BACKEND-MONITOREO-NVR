USE nvr_monitor;
SET NAMES utf8mb4;
-- [Paso 11] Access Points y Equipos de red (lo que se alcanzo a montar en desarrollo).
-- Carga: los pisos, 55 Access Points (proveedor Avaya) y el equipo de red TDT.
-- Los Access Points quedan EN PAUSA (activo=0) porque el ping a 172.30.160.x estaba
-- restringido (lo habilita sistemas en produccion); asi no inundan Telegram. El TDT
-- si responde al ping, por eso queda activo.
-- Sirve para instalacion desde cero (correr despues del 10) y para bases con datos
-- (es idempotente: no duplica). Respaldo recomendado antes.

-- 1) Pisos
INSERT INTO pisos (nombre, orden) SELECT 'Piso 9', 1 WHERE NOT EXISTS (SELECT 1 FROM pisos WHERE nombre='Piso 9');
UPDATE pisos SET orden=1 WHERE nombre='Piso 9';
INSERT INTO pisos (nombre, orden) SELECT 'Piso 8', 2 WHERE NOT EXISTS (SELECT 1 FROM pisos WHERE nombre='Piso 8');
UPDATE pisos SET orden=2 WHERE nombre='Piso 8';
INSERT INTO pisos (nombre, orden) SELECT 'Piso 7', 3 WHERE NOT EXISTS (SELECT 1 FROM pisos WHERE nombre='Piso 7');
UPDATE pisos SET orden=3 WHERE nombre='Piso 7';
INSERT INTO pisos (nombre, orden) SELECT 'Piso 5', 4 WHERE NOT EXISTS (SELECT 1 FROM pisos WHERE nombre='Piso 5');
UPDATE pisos SET orden=4 WHERE nombre='Piso 5';
INSERT INTO pisos (nombre, orden) SELECT 'Piso 4', 5 WHERE NOT EXISTS (SELECT 1 FROM pisos WHERE nombre='Piso 4');
UPDATE pisos SET orden=5 WHERE nombre='Piso 4';

-- 2) Equipo de red: TDT (responde al ping, queda activo)
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'equipo_red', 'TDT', '172.30.9.21', NULL, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.9.21');

-- 3) Access Points (Avaya) EN PAUSA (activo=0) hasta que haya ping
-- Piso 9
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 1', '172.30.160.11', 'Avaya', 2, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.11');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 2', '172.30.160.12', 'Avaya', 3, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.12');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 3', '172.30.160.13', 'Avaya', 4, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.13');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 4', '172.30.160.14', 'Avaya', 5, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.14');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 5', '172.30.160.15', 'Avaya', 6, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.15');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP9 - 6', '172.30.160.16', 'Avaya', 7, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.16');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 7', '172.30.160.17', 'Avaya', 8, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.17');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 8', '172.30.160.18', 'Avaya', 9, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.18');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 9', '172.30.160.19', 'Avaya', 10, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.19');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 10', '172.30.160.20', 'Avaya', 11, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.20');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 9'), 'access_point', 'AP 9 - 11', '172.30.160.21', 'Avaya', 12, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.21');
-- Piso 8
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 1', '172.30.160.157', 'Avaya', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.157');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 2', '172.30.160.158', 'Avaya', 2, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.158');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 3', '172.30.160.159', 'Avaya', 3, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.159');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 4', '172.30.160.160', 'Avaya', 4, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.160');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 5', '172.30.160.161', 'Avaya', 5, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.161');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 6', '172.30.160.162', 'Avaya', 6, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.162');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 7', '172.30.160.163', 'Avaya', 7, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.163');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 8', '172.30.160.164', 'Avaya', 8, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.164');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 9', '172.30.160.165', 'Avaya', 9, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.165');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 10', '172.30.160.166', 'Avaya', 10, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.166');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 8'), 'access_point', 'AP 8 - 11', '172.30.160.167', 'Avaya', 11, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.167');
-- Piso 7
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 1', '172.30.160.169', 'Avaya', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.169');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 2', '172.30.160.170', 'Avaya', 2, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.170');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 3', '172.30.160.171', 'Avaya', 3, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.171');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 4', '172.30.160.172', 'Avaya', 4, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.172');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 5', '172.30.160.173', 'Avaya', 5, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.173');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 6', '172.30.160.174', 'Avaya', 6, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.174');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 7', '172.30.160.175', 'Avaya', 7, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.175');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 8', '172.30.160.176', 'Avaya', 8, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.176');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 9', '172.30.160.177', 'Avaya', 9, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.177');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 10', '172.30.160.178', 'Avaya', 10, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.178');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 7'), 'access_point', 'AP 7 - 11', '172.30.160.179', 'Avaya', 11, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.179');
-- Piso 5
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 1', '172.30.160.22', 'Avaya', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.22');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 2', '172.30.160.23', 'Avaya', 2, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.23');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 3', '172.30.160.24', 'Avaya', 3, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.24');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 4', '172.30.160.25', 'Avaya', 4, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.25');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 5', '172.30.160.26', 'Avaya', 5, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.26');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 6', '172.30.160.27', 'Avaya', 6, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.27');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 7', '172.30.160.28', 'Avaya', 7, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.28');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 8', '172.30.160.29', 'Avaya', 8, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.29');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 9', '172.30.160.30', 'Avaya', 9, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.30');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 -10', '172.30.160.31', 'Avaya', 10, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.31');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 5'), 'access_point', 'AP 5 - 11', '172.30.160.32', 'Avaya', 11, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.32');
-- Piso 4
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 1', '172.30.160.135', 'Avaya', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.135');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 2', '172.30.160.136', 'Avaya', 2, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.136');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 3', '172.30.160.137', 'Avaya', 3, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.137');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 4', '172.30.160.138', 'Avaya', 4, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.138');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 5', '172.30.160.139', 'Avaya', 5, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.139');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 6', '172.30.160.140', 'Avaya', 6, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.140');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 7', '172.30.160.141', 'Avaya', 7, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.141');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 8', '172.30.160.142', 'Avaya', 8, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.142');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 9', '172.30.160.143', 'Avaya', 9, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.143');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 10', '172.30.160.145', 'Avaya', 10, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.145');
INSERT INTO access_points (piso_id, categoria, nombre, ip, proveedor, orden, activo)
SELECT (SELECT id FROM pisos WHERE nombre='Piso 4'), 'access_point', 'AP 4 - 11', '172.30.160.147', 'Avaya', 11, 0
WHERE NOT EXISTS (SELECT 1 FROM access_points WHERE ip='172.30.160.147');

-- 4) Verificacion
SELECT categoria, COUNT(*) AS cantidad, SUM(activo) AS activos FROM access_points GROUP BY categoria;

-- 5) Cuando sistemas habilite el ping, activar los AP:
-- UPDATE access_points SET activo=1 WHERE categoria='access_point' AND ip LIKE '172.30.160.%';