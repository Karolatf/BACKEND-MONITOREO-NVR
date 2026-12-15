-- [Paso 8 de 8] Ejecutar como app_user (conexion nvr_monitor en Workbench)
-- Carga los NVRs y cámaras con sus NOMBRES REALES, ya sin cámaras duplicadas ni
-- obsoletas (regenerado desde la base en vivo tras la limpieza de la migración 11).
-- Si se corre dos veces, MySQL responde "Duplicate entry": es la protección normal.

USE nvr_monitor;
SET NAMES utf8mb4;

-- ═══════════════ Seguridad Física (14 NVRs) ═══════════════
SET @zona_id = (SELECT id FROM zonas WHERE clave = 'fisica');

-- NVR Física 1 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 1', '172.30.162.246', 1);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Terraza ugencias', '172.30.162.142', 1),
  (@nvr_id, 'PTZ Plazoleta Alfa 15', '172.30.162.141', 2),
  (@nvr_id, 'PTZ Tramo tres externa', '172.30.162.132', 3),
  (@nvr_id, 'PTZ Plazoleta CSH', '172.30.162.133', 4),
  (@nvr_id, 'Parte alta PTAR', '172.30.162.143', 5),
  (@nvr_id, 'Externa lobby', '172.30.162.134', 6),
  (@nvr_id, 'Externa Urgencias', '172.30.162.130', 7),
  (@nvr_id, 'IPCamera 08', '172.30.162.232', 8),
  (@nvr_id, 'Tunel PTAR', '172.30.162.129', 9),
  (@nvr_id, 'D 10 Ascensor 3 inter', '172.30.163.164', 10),
  (@nvr_id, 'Front Admisiones S3', '172.30.162.69', 11),
  (@nvr_id, 'Oratorio-Admisiones- Sotano 3', '172.30.162.68', 12),
  (@nvr_id, 'Salida morgue S3', '172.30.162.14', 13),
  (@nvr_id, 'Alfa 16', '172.30.162.165', 14),
  (@nvr_id, 'Pasillo Morgue S3', '172.30.162.6', 15),
  (@nvr_id, 'Zona descargue bodega S3', '172.30.162.13', 16),
  (@nvr_id, 'Zona descargue S3', '172.30.163.93', 17),
  (@nvr_id, 'Entrada bodega s3', '172.30.162.174', 18),
  (@nvr_id, 'Vestier-Logistica S3', '172.30.163.98', 19),
  (@nvr_id, 'Recepcion Logistica S3', '172.30.163.100', 20),
  (@nvr_id, 'Salon bodega S3', '172.30.162.31', 21),
  (@nvr_id, 'Logistica S3', '172.30.163.92', 22),
  (@nvr_id, 'Area de Control-Logistica S3', '172.30.163.97', 23),
  (@nvr_id, 'Pasillo 1 bodega S3', '172.30.162.34', 24),
  (@nvr_id, 'Pasillo 3 bodega S3', '172.30.162.32', 25),
  (@nvr_id, 'Bodega Ropa-Logistica S3', '172.30.163.88', 26),
  (@nvr_id, 'Bodega Ropa2-Logistica S3', '172.30.163.94', 27),
  (@nvr_id, 'Logistica S3', '172.30.163.95', 28),
  (@nvr_id, 'Tunel parqueadero', '172.30.163.170', 29),
  (@nvr_id, 'Urgencias', '172.30.163.174', 30),
  (@nvr_id, 'Lobby', '172.30.163.175', 31),
  (@nvr_id, 'Salida Planta PTAR', '172.30.162.121', 32);

-- NVR Física 2 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 2', '172.30.162.249', 2);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Recepcion patologia s3', '172.30.163.104', 1),
  (@nvr_id, 'Robot calypso s3', '172.30.162.30', 2),
  (@nvr_id, 'Entrada robot calypso s3', '172.30.162.74', 3),
  (@nvr_id, 'Farmacia offimedicas S3', '172.30.162.80', 4),
  (@nvr_id, 'Farmacia offimedicas 1 S3', '172.30.162.79', 5),
  (@nvr_id, 'Desechos hospitalarios S3', '172.30.162.11', 6),
  (@nvr_id, 'Roperia Sotano 3', '172.30.162.77', 7),
  (@nvr_id, 'Pasillo comedor S3', '172.30.162.131', 8),
  (@nvr_id, 'Vestier mujeres Casa Limpia', '172.30.163.7', 9),
  (@nvr_id, 'Vestier Hombres Casa Limpia', '172.30.163.10', 10),
  (@nvr_id, 'Comedor 1 Sotano 3', '172.30.162.113', 11),
  (@nvr_id, 'Comedor 2 Sotano 3', '172.30.162.114', 12),
  (@nvr_id, 'Comedor 3 Sotano 3', '172.30.162.115', 13),
  (@nvr_id, 'Comedor 4 Sotano 3', '172.30.162.116', 14),
  (@nvr_id, 'Comedor 5 Hornos Sotano 3', '172.30.162.117', 15),
  (@nvr_id, 'Cortafuego sur occ S2', '172.30.162.181', 16),
  (@nvr_id, 'Ingenieria hospitalaria S2', '172.30.162.23', 17),
  (@nvr_id, 'Taller ing hospitalaria s2', '172.30.162.21', 18),
  (@nvr_id, 'Salon taller s2', '172.30.162.22', 19),
  (@nvr_id, 'Bodega clinica Sotano 2', '172.30.162.3', 20),
  (@nvr_id, 'Oficina bodega S2', '172.30.163.26', 21),
  (@nvr_id, 'Bodega Sótano 2', '172.30.163.25', 22),
  (@nvr_id, 'Messer externa S2', '172.30.162.40', 23),
  (@nvr_id, 'Salida Alfa 15 S2', '172.30.162.44', 24),
  (@nvr_id, 'Bodega 1 Cocina S2', '172.30.162.54', 25),
  (@nvr_id, 'Bodega 2 Cocina S2', '172.30.162.57', 26),
  (@nvr_id, 'Neveras Cocina S2', '172.30.162.50', 27),
  (@nvr_id, 'Pasillo 1 Cocina S2', '172.30.162.52', 28),
  (@nvr_id, 'Pasillo 2 Cocina S2', '172.30.162.59', 29),
  (@nvr_id, 'Cartelera Cocina S2', '172.30.162.64', 30),
  (@nvr_id, 'Cocina Sotano 2', '172.30.162.63', 31),
  (@nvr_id, 'Servicio Comedor', '172.30.162.12', 32);

-- NVR Física 3 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 3', '172.30.162.250', 3);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'IPC', '172.30.162.8', 1),
  (@nvr_id, 'Pasillo Pegasus s2', '172.30.162.26', 2),
  (@nvr_id, 'Pegasus robot S2', '172.30.162.73', 3),
  (@nvr_id, 'Estantes farmacia s2', '172.30.163.126', 4),
  (@nvr_id, 'Estantes 2 farm S2', '172.30.162.27', 5),
  (@nvr_id, 'OF Jefe Farmacia S2', '172.30.162.20', 6),
  (@nvr_id, 'Gases S2', '172.30.162.177', 7),
  (@nvr_id, 'Roperia Sotano 2', '172.30.162.76', 8),
  (@nvr_id, 'Pasillo Central de Monitoreo', '172.30.162.189', 9),
  (@nvr_id, 'Auditorias S2', '172.30.163.206', 10),
  (@nvr_id, 'Central de Monitoreo Sotano 2', '172.30.163.207', 11),
  (@nvr_id, 'Oficina Sistemas S2', '172.30.163.103', 12),
  (@nvr_id, 'Bodega Sistemas S2', '172.30.163.101', 13),
  (@nvr_id, 'Alfa 17 S1', '172.30.162.156', 14),
  (@nvr_id, 'Front Radiologia S1', '172.30.162.228', 15),
  (@nvr_id, 'Sala VIP Barichara S1', '172.30.162.109', 16),
  (@nvr_id, 'Entrda ecografia S1', '172.30.163.2', 17),
  (@nvr_id, 'Entrada RX S1', '172.30.162.152', 18),
  (@nvr_id, 'Pasillo RX S1', '172.30.163.5', 19),
  (@nvr_id, 'Front Tomografo S1', '172.30.163.6', 20),
  (@nvr_id, 'Pasillo Sala Procedimientos', '172.30.163.4', 21),
  (@nvr_id, 'Fluoroscopia S1', '172.30.163.3', 22),
  (@nvr_id, 'Front Laboratorio S1', '172.30.163.127', 23),
  (@nvr_id, 'Entrada dialisis S1', '172.30.162.155', 24),
  (@nvr_id, 'Cortafuego oncologia S1', '172.30.162.154', 25),
  (@nvr_id, 'Front oncologia s1', '172.30.163.57', 26),
  (@nvr_id, 'Sala espera onco S1', '172.30.162.184', 27),
  (@nvr_id, 'Sala VIP Charala S1', '172.30.162.108', 28),
  (@nvr_id, 'Pasillo ba#os Onco S1', '172.30.163.28', 29),
  (@nvr_id, 'Vestier Oncologia S1', '172.30.163.30', 30),
  (@nvr_id, 'Lockers Oncologia S1', '172.30.163.27', 31),
  (@nvr_id, 'Consultorios Onco S1', '172.30.163.29', 32);

-- NVR Física 4 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 4', '172.30.162.251', 4);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Entrada sur consul exte s1', '172.30.162.206', 1),
  (@nvr_id, 'Pasillo messer S1', '172.30.162.193', 2),
  (@nvr_id, 'Gama Camara', '172.30.162.151', 3),
  (@nvr_id, 'Pet/ct S1', '172.30.162.207', 4),
  (@nvr_id, 'Entrada sur pet/ct S1', '172.30.162.195', 5),
  (@nvr_id, 'Sala de Espera RT S1', '172.30.163.38', 6),
  (@nvr_id, 'Sala VIP Pinchote s1', '172.30.163.35', 7),
  (@nvr_id, 'REC Bunker', '172.30.162.150', 8),
  (@nvr_id, 'Sala juntas RT S1', '172.30.163.39', 9),
  (@nvr_id, 'Vestier Radioterapia S1', '172.30.163.40', 10),
  (@nvr_id, 'Consultorios RT S1', '172.30.163.41', 11),
  (@nvr_id, 'Bunker S1', '172.30.162.190', 12),
  (@nvr_id, 'Entrada bunker 2 S1', '172.30.163.42', 13),
  (@nvr_id, 'Dosimetria', '172.30.162.194', 14),
  (@nvr_id, 'Entrada trauma P1', '172.30.162.10', 15),
  (@nvr_id, 'Front Urgencias', '172.30.162.199', 16),
  (@nvr_id, 'Shoko', '172.30.162.176', 17),
  (@nvr_id, 'Urgencias P1', '172.30.162.197', 18),
  (@nvr_id, 'Pasillo consultorio UET', '172.30.162.41', 19),
  (@nvr_id, 'Sala espera intern', '172.30.162.45', 20),
  (@nvr_id, 'Triage Sala 5 UET', '172.30.162.47', 21),
  (@nvr_id, 'Pasillo 2 sala 1', '172.30.162.43', 22),
  (@nvr_id, 'Pasillo 1 sala 1', '172.30.162.39', 23),
  (@nvr_id, 'Pasillo Reanimacion', '172.30.162.42', 24),
  (@nvr_id, 'Tomografo P1', '172.30.162.178', 25),
  (@nvr_id, 'Pasillo farmacia piso 1', '172.30.162.15', 26),
  (@nvr_id, 'Pasillo 1 sala 2', '172.30.162.49', 27),
  (@nvr_id, 'PAS 2 Sala 2', '172.30.162.179', 28),
  (@nvr_id, 'Estacion sala 2', '172.30.162.48', 29),
  (@nvr_id, 'Pasillo costado Sur', '172.30.162.53', 30),
  (@nvr_id, 'Pasillo 2 sala 3 P1', '172.30.162.180', 31),
  (@nvr_id, 'Pasillo 1 sala 4', '172.30.162.46', 32);

-- NVR Física 5 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 5', '172.30.162.252', 5);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Escaleras Salida-15', '172.30.163.85', 1),
  (@nvr_id, 'Escaleras messer S2', '172.30.162.7', 2),
  (@nvr_id, 'Escaleras Urgencias P1', '172.30.163.87', 3),
  (@nvr_id, 'Escaleras piano P1', '172.30.162.16', 4),
  (@nvr_id, 'Balcon enamorados P2', '172.30.163.102', 5),
  (@nvr_id, 'Maquinas P10', '172.30.163.18', 6),
  (@nvr_id, 'Patologia S3.', '172.30.162.25', 7),
  (@nvr_id, 'Ascensores 1 y 2 S2', '172.30.162.28', 8),
  (@nvr_id, 'Cajero P1', '172.30.162.183', 9),
  (@nvr_id, 'Ascensores 1 y 2 P2', '172.30.162.62', 10),
  (@nvr_id, 'Ascensores 1 y 2 p3', '172.30.162.166', 11),
  (@nvr_id, 'Asce EX P 5', '172.30.162.70', 12),
  (@nvr_id, 'Asce EX P 5', '172.30.162.158', 13),
  (@nvr_id, 'Ascensores 1 y 2 P6', '172.30.166.10', 14),
  (@nvr_id, 'Ascensores 1 y 2 p7', '172.30.162.214', 15),
  (@nvr_id, 'Ascensores 1 y 2 p8', '172.30.162.89', 16),
  (@nvr_id, 'Ascen ext P9', '172.30.162.173', 17),
  (@nvr_id, 'Ascensores 11 y 12 S3', '172.30.162.29', 18),
  (@nvr_id, 'Ascen INT S2', '172.30.162.191', 19),
  (@nvr_id, 'Ascensores 11 y 12 S1', '172.30.162.192', 20),
  (@nvr_id, 'Ascensores 11 y 12 P2', '172.30.162.120', 21),
  (@nvr_id, 'ASC INT P3', '172.30.162.202', 22),
  (@nvr_id, 'Ascensores 11 y 12 P4', '172.30.162.61', 23),
  (@nvr_id, 'Ascensores 11 y 12 P5', '172.30.162.56', 24),
  (@nvr_id, 'Ascensores 11 y 12 P6', '172.30.166.13', 25),
  (@nvr_id, 'Ascensores 11 y 12 P7', '172.30.162.95', 26),
  (@nvr_id, 'Ascensores 11 y 12 P8', '172.30.162.87', 27),
  (@nvr_id, 'Ascensores 11 y 12 P9', '172.30.162.167', 28),
  (@nvr_id, 'Ascensores 11 y 12 P10', '172.30.163.17', 29),
  (@nvr_id, 'Teatrino sotano 3', '172.30.163.203', 30),
  (@nvr_id, 'Ascensores 14 y 15 S3', '172.30.162.144', 31),
  (@nvr_id, 'Ascensores 14 y 15 S2', '172.30.162.145', 32);

-- NVR Física 6 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 6', '172.30.162.253', 6);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Asc 14 y 15 S1', '172.30.162.146', 1),
  (@nvr_id, 'Asc 14 y 15 P1', '172.30.162.147', 2),
  (@nvr_id, 'Asc 14 y 15 P2', '172.30.162.148', 3),
  (@nvr_id, 'Asc 14 y 15 P3', '172.30.162.149', 4),
  (@nvr_id, 'Ascensores 14 y 15 P4 VIP', '172.30.163.56', 5),
  (@nvr_id, 'ASCE3 Y 4 S1', '172.30.162.153', 6),
  (@nvr_id, 'Sala Espera From-P4 VIP', '172.30.163.68', 7),
  (@nvr_id, 'Front VIP p4', '172.30.163.72', 8),
  (@nvr_id, 'Laboratorio Patología S3', '172.30.162.9', 9),
  (@nvr_id, 'Ascensor 4', '172.30.162.236', 10),
  (@nvr_id, 'Ascensor 11 Interno', '172.30.162.233', 11),
  (@nvr_id, 'Ascensor 12 Interno', '172.30.162.234', 12),
  (@nvr_id, 'Ascensor 14', '172.30.163.36', 13),
  (@nvr_id, 'Ascensor 15', '172.30.163.37', 14),
  (@nvr_id, 'PAS 2 Sala 4', '172.30.162.198', 15),
  (@nvr_id, 'Estacion sala 4', '172.30.162.38', 16),
  (@nvr_id, 'Pasillo Observacion 4', '172.30.162.182', 17),
  (@nvr_id, 'Consultorios VIP Piso 1', '172.30.162.36', 18),
  (@nvr_id, 'Lobby principal', '172.30.162.208', 19),
  (@nvr_id, 'Salida Lobby', '172.30.163.129', 20),
  (@nvr_id, 'Caja principal', '172.30.162.24', 21),
  (@nvr_id, 'Sala VIP Zapatoca Piso 1', '172.30.162.112', 22),
  (@nvr_id, 'Oficina Internacional P1', '172.30.162.37', 23),
  (@nvr_id, 'Auditorio P1', '172.30.162.186', 24),
  (@nvr_id, 'Auditorio - Sala de Espera', '172.30.163.11', 25),
  (@nvr_id, 'Auditorio - Cuarto Consola', '172.30.163.13', 26),
  (@nvr_id, 'Auditorio', '172.30.163.15', 27),
  (@nvr_id, 'Auditorio Tarima', '172.30.163.14', 28),
  (@nvr_id, 'Auditorio Atril', '172.30.163.12', 29),
  (@nvr_id, 'P Quemados P2', '172.30.162.66', 30),
  (@nvr_id, 'Sala espera quemados P2', '172.30.162.185', 31),
  (@nvr_id, 'Sala VIP Curiti Piso 2', '172.30.162.107', 32);

-- NVR Física 7 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 7', '172.30.162.254', 7);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Front Clinica del dolor P 2.', '172.30.163.58', 1),
  (@nvr_id, 'Front Neumología P2', '172.30.163.44', 2),
  (@nvr_id, 'Pasillo Neumología', '172.30.163.45', 3),
  (@nvr_id, 'Pasillo ascen 14 y 15 P2', '172.30.162.81', 4),
  (@nvr_id, 'Sala espera consulta ext P2', '172.30.162.60', 5),
  (@nvr_id, 'Front Neurologia Piso 2', '172.30.162.229', 6),
  (@nvr_id, 'Pasillo A', '172.30.162.201', 7),
  (@nvr_id, 'Pasillo B', '172.30.163.22', 8),
  (@nvr_id, 'Pasillo C', '172.30.163.21', 9),
  (@nvr_id, 'Pasillo D', '172.30.163.23', 10),
  (@nvr_id, 'Pasillo E', '172.30.163.20', 11),
  (@nvr_id, 'Pasillo F', '172.30.162.187', 12),
  (@nvr_id, 'Lokers P2', '172.30.162.188', 13),
  (@nvr_id, 'Front Gerencia P2', '172.30.163.19', 14),
  (@nvr_id, 'DR Castillo', '172.30.162.200', 15),
  (@nvr_id, 'S ESP CIR P3', '172.30.162.203', 16),
  (@nvr_id, 'Cafereria VIP Velez Piso 3', '172.30.162.106', 17),
  (@nvr_id, 'Sala VIP Velez Piso 3', '172.30.162.103', 18),
  (@nvr_id, 'PAS UCI P3', '172.30.162.164', 19),
  (@nvr_id, 'EN Cirug P3', '172.30.162.175', 20),
  (@nvr_id, 'Maletero Piso 3', '172.30.163.123', 21),
  (@nvr_id, 'Vestier UCI 2 P3', '172.30.162.98', 22),
  (@nvr_id, 'Cafetin UCI 2 P3', '172.30.162.99', 23),
  (@nvr_id, 'Costado sur cirug P3', '172.30.162.205', 24),
  (@nvr_id, 'Devolucion de Uniformes', '172.30.163.16', 25),
  (@nvr_id, 'Comedor Piso 3', '172.30.162.65', 26),
  (@nvr_id, 'Comedor Piso 3', '172.30.162.67', 27),
  (@nvr_id, 'Cuarto residuos P3', '172.30.162.78', 28),
  (@nvr_id, 'Pasillo Sucio P3', '172.30.162.140', 29),
  (@nvr_id, 'Pasillo Sucio P3', '172.30.162.227', 30),
  (@nvr_id, 'NOR Orie P4', '172.30.162.58', 31),
  (@nvr_id, 'Front sur oriente P4', '172.30.162.55', 32);

-- NVR Física 8 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 8', '172.30.162.247', 8);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Front sur occidente . p 4.', '172.30.162.51', 1),
  (@nvr_id, 'NOR Occi P4', '172.30.162.19', 2),
  (@nvr_id, 'S E Piso 4', '172.30.162.17', 3),
  (@nvr_id, 'Canal4', '172.30.163.70', 4),
  (@nvr_id, 'Pasillo From-P4 VIP', '172.30.163.69', 5),
  (@nvr_id, 'Sala Espera P4-VIP', '172.30.163.67', 6),
  (@nvr_id, 'Pasillo LavaPatos-P4 VIP', '172.30.163.66', 7),
  (@nvr_id, 'Canal8', '172.30.163.65', 8),
  (@nvr_id, 'Entrada 2- P4 VIP', '172.30.163.71', 9),
  (@nvr_id, 'Pasillo Piso 4 VIP', '172.30.163.55', 10),
  (@nvr_id, 'Bienestar Piso 4', '172.30.163.32', 11),
  (@nvr_id, 'Bienestar Piso 4', '172.30.163.31', 12),
  (@nvr_id, 'PAS NOR P5', '172.30.162.159', 13),
  (@nvr_id, 'PAS SUR P5', '172.30.162.204', 14),
  (@nvr_id, 'Front oriental P5', '172.30.162.172', 15),
  (@nvr_id, 'EST S OCC P5', '172.30.162.162', 16),
  (@nvr_id, 'Vestier occ p5', '172.30.163.33', 17),
  (@nvr_id, 'Pasillo Occidental P5', '172.30.162.161', 18),
  (@nvr_id, 'Sala de espera Piso 5', '172.30.162.157', 19),
  (@nvr_id, 'Pasillo NOR Oriente P6', '172.30.166.11', 20),
  (@nvr_id, 'Front sur oriente p6', '172.30.166.12', 21),
  (@nvr_id, 'Staff medico p6', '172.30.162.221', 22),
  (@nvr_id, 'Pasillo sur occ p6', '172.30.162.222', 23),
  (@nvr_id, 'Front sur occ p6', '172.30.162.223', 24),
  (@nvr_id, 'Vestier Piso 6', '172.30.163.24', 25),
  (@nvr_id, 'P Norocc P6', '172.30.162.225', 26),
  (@nvr_id, 'Sala espera p6', '172.30.162.226', 27),
  (@nvr_id, 'P nororient p7', '172.30.162.217', 28),
  (@nvr_id, 'Front sur oriente p7', '172.30.162.210', 29),
  (@nvr_id, 'Pasillo sur oriente P7', '172.30.162.211', 30),
  (@nvr_id, 'Staff medicos p7', '172.30.162.218', 31),
  (@nvr_id, 'Staff medicos p7', '172.30.162.100', 32);

-- NVR Física 9 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 9', '172.30.162.239', 9);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, '5D08C26PAG779C8', '172.30.162.215', 1),
  (@nvr_id, '5D08C26PAGAAEDC', '172.30.162.216', 2),
  (@nvr_id, '5D08C26PAG2EF34', '172.30.162.213', 3),
  (@nvr_id, '5D08C26PAG0867E', '172.30.162.212', 4),
  (@nvr_id, '6B036F1PBZ0CE164', '172.30.162.92', 5),
  (@nvr_id, '5K0811CPAG9E88F', '172.30.162.94', 6),
  (@nvr_id, '6B036F0PAGA147E4', '172.30.162.96', 7),
  (@nvr_id, '6L01A11PAG5418B1-S5', '172.30.162.104', 8),
  (@nvr_id, '6B036F1PBZD10FB4', '172.30.162.86', 9),
  (@nvr_id, '3H06E83PAG00019', '172.30.162.97', 10),
  (@nvr_id, '6L01A11PAG97AD41-S5', '172.30.162.105', 11),
  (@nvr_id, '6L01A11PAG15F081-S5', '172.30.162.101', 12),
  (@nvr_id, '6L01A11PAGEF2DC1-S5', '172.30.162.102', 13),
  (@nvr_id, '6B036F1PBZ3E5414', '172.30.162.88', 14),
  (@nvr_id, '1D0278CPAF00070N', '172.30.162.163', 15),
  (@nvr_id, '1D0278CPAF00111N', '172.30.162.171', 16),
  (@nvr_id, 'AJ00083PAGB9ECA1-A-IL', '172.30.163.86', 17),
  (@nvr_id, 'AE03D3CPAG68BFF1-S5', '172.30.162.160', 18),
  (@nvr_id, '1D0278CPAF00636N', '172.30.162.170', 19),
  (@nvr_id, '6L01A11PAG564A51-S5', '172.30.165.106', 20),
  (@nvr_id, '6L01A11PAG144D41-S5', '172.30.165.105', 21),
  (@nvr_id, '3H06E83PAG00038', '172.30.165.102', 22),
  (@nvr_id, '3H06E83PAG00002', '172.30.165.101', 23),
  (@nvr_id, '3H06E83PAG00081', '172.30.165.107', 24),
  (@nvr_id, '3H06E83PAG00054', '172.30.165.104', 25),
  (@nvr_id, '3H06E83PAG00087', '172.30.165.100', 26),
  (@nvr_id, '3H06E83PAG00056', '172.30.165.103', 27),
  (@nvr_id, 'AD0DC64PAGAF8261-S5', '172.30.162.138', 28),
  (@nvr_id, '8B003D8PAGCC0931-S5', '172.30.163.9', 29),
  (@nvr_id, '8B003D8PAGA8EA41-S5', '172.30.163.8', 30),
  (@nvr_id, 'AD0DC64PAGEE1801-S5', '172.30.162.136', 31),
  (@nvr_id, 'AD0DC64PAGF8C9A1-S5', '172.30.162.135', 32);

-- NVR Física 10 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 10', '172.30.162.245', 10);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Central de Mezclas', '172.30.163.160', 1),
  (@nvr_id, 'Central de Mezclas', '172.30.163.161', 2),
  (@nvr_id, 'Central de Mezclas', '172.30.163.162', 3),
  (@nvr_id, 'CC3', '172.30.163.163', 4),
  (@nvr_id, 'Cocina Sotano2', '172.30.163.184', 5),
  (@nvr_id, 'Experiencia paciente Piso 1', '172.30.163.165', 6),
  (@nvr_id, 'Oratorio', '172.30.163.166', 7),
  (@nvr_id, 'Sala Temporal', '172.30.163.168', 8),
  (@nvr_id, 'Pasillo Oratorio', '172.30.163.169', 9),
  (@nvr_id, 'Vestier1 Neurologia P2', '172.30.163.180', 10),
  (@nvr_id, 'Entrada Clínica del dolor- P2', '172.30.163.144', 11),
  (@nvr_id, 'Front Clinica del Dolor', '172.30.163.159', 12),
  (@nvr_id, 'Vestier2 Neurologia P2', '172.30.163.183', 13),
  (@nvr_id, 'Entrada Piso 2 Administrativo', '172.30.163.128', 14),
  (@nvr_id, 'Pasillo InstitutoNeurologico P2', '172.30.163.178', 15),
  (@nvr_id, 'Front VIP p4', '172.30.163.72', 16),
  (@nvr_id, 'Cafeteria Lobby Piso 1', '172.30.162.91', 17),
  (@nvr_id, 'Pasillo Central Neumologia', '172.30.163.177', 18),
  (@nvr_id, 'Ascensor 3 y 4 P2', '172.30.163.181', 19),
  (@nvr_id, 'Pasillo Urologia P2', '172.30.163.185', 20),
  (@nvr_id, 'Pasillo Consultorio Neurilogia', '172.30.163.186', 21),
  (@nvr_id, 'Pasillo Vestier Neurologia P2', '172.30.163.187', 22),
  (@nvr_id, 'Cuarto Electrico Neurologia P2', '172.30.163.179', 23),
  (@nvr_id, 'Sala Recuperacion Neurologia', '172.30.163.189', 24),
  (@nvr_id, 'Front Urologia Piso2', '172.30.163.188', 25),
  (@nvr_id, 'Pasillo Sur - Neurologia', '172.30.163.182', 26),
  (@nvr_id, 'Pasillo Final Neurologia P2', '172.30.163.190', 27),
  (@nvr_id, 'Pasillo Consultorios Neurologia', '172.30.163.191', 28),
  (@nvr_id, 'Torniquetes Salida CIE S1', '172.30.163.192', 29),
  (@nvr_id, 'Torniquetes Salida UET P1', '172.30.163.193', 30),
  (@nvr_id, 'COH Piso 2 Administrativo', '172.30.163.194', 31),
  (@nvr_id, 'Entrada Facial Pediatrico P5', '172.30.163.167', 32);

-- NVR Física 11 (15 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 11', '172.30.163.254', 11);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Sala de Médicos Piso 3', '172.30.163.110', 1),
  (@nvr_id, 'Bienestar Entrada S.Descanso P1', '172.30.163.111', 2),
  (@nvr_id, 'Entrada bienestar P1- Torniquet', '172.30.163.143', 3),
  (@nvr_id, 'Bienestar Sala Lectura P1', '172.30.163.113', 4),
  (@nvr_id, 'Bienestar Entrada S Masajes P1', '172.30.163.114', 5),
  (@nvr_id, 'Coworking Sillas Naranja P1', '172.30.163.115', 6),
  (@nvr_id, 'Sala de Médicos Piso 3', '172.30.163.116', 7),
  (@nvr_id, 'Bienestar Sala Descanso P1', '172.30.163.117', 8),
  (@nvr_id, 'Coworking Sillas Naranja P1', '172.30.163.118', 9),
  (@nvr_id, 'Bienestar P1 Pin Pon', '172.30.163.119', 10),
  (@nvr_id, 'Coworking Sillas Verdes P1', '172.30.163.120', 11),
  (@nvr_id, 'Bienestar P1 VideoJuegos', '172.30.163.121', 12),
  (@nvr_id, 'Bienestar P1 Video Juegos', '172.30.163.122', 13),
  (@nvr_id, 'Bienestar P1 Sala Star', '172.30.163.108', 14),
  (@nvr_id, 'Bienestar P1 Entrada', '172.30.163.109', 15);

-- NVR Física 12 (19 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 12', '172.30.163.251', 12);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Pasillo 1 UCI 1', '172.30.163.154', 1),
  (@nvr_id, 'Pasillo 2 UCI 1', '172.30.163.148', 2),
  (@nvr_id, 'UCI', '172.30.163.146', 3),
  (@nvr_id, 'Pasillo 2 UCI 2', '172.30.163.156', 4),
  (@nvr_id, 'Pasillo 1 UCI 2', '172.30.163.147', 5),
  (@nvr_id, 'UCI', '172.30.163.145', 6),
  (@nvr_id, 'Ingreso ucis 3 y 4 p3', '172.30.163.157', 7),
  (@nvr_id, 'UCI', '172.30.163.151', 8),
  (@nvr_id, 'Pasillo 1 UCI 3', '172.30.163.149', 9),
  (@nvr_id, 'UCI', '172.30.163.153', 10),
  (@nvr_id, 'UCI', '172.30.163.152', 11),
  (@nvr_id, 'UCI', '172.30.163.158', 12),
  (@nvr_id, 'UCI', '172.30.163.150', 13),
  (@nvr_id, 'Pasillo Consignacion-Logistica', '172.30.163.89', 14),
  (@nvr_id, 'Logistica S3', '172.30.163.99', 15),
  (@nvr_id, 'Vienes Devolutivos-Logistica S3', '172.30.163.91', 16),
  (@nvr_id, 'Cafetin B de Sangre Sotano S1', '172.30.162.168', 17),
  (@nvr_id, 'Pasillo Interno TMO Nuevo P9', '172.30.163.195', 18),
  (@nvr_id, 'Pasillo Interno TMO Nuevo P9', '172.30.163.196', 19);

-- NVR Física 13 (16 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 13', '172.30.163.252', 13);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Banco de Sangre S1', '172.30.162.196', 1),
  (@nvr_id, 'La boutique 1', '172.30.163.52', 2),
  (@nvr_id, 'La boutique 2', '172.30.163.53', 3),
  (@nvr_id, 'La boutique 3', '172.30.163.54', 4),
  (@nvr_id, 'Restaurante Lobby Piso 1', '172.30.162.85', 5),
  (@nvr_id, 'Comedor Lobby Piso 1', '172.30.162.90', 6),
  (@nvr_id, 'Cafeteria Lobby Piso 1', '172.30.162.91', 7),
  (@nvr_id, 'Oficina Restaurante Piso 1', '172.30.162.75', 8),
  (@nvr_id, 'Bodega Restaurante Piso 1', '172.30.162.82', 9),
  (@nvr_id, 'Neveras 1 Cocina Piso 1', '172.30.162.83', 10),
  (@nvr_id, 'Neveras 2 Cocina Piso 1', '172.30.162.84', 11),
  (@nvr_id, 'Maletero Experiencia del P . p1', '172.30.163.43', 12),
  (@nvr_id, 'IPC', '172.30.162.72', 13),
  (@nvr_id, 'IPC', '172.30.162.71', 14),
  (@nvr_id, 'Cafetria VIP Piso 4', '172.30.162.111', 15),
  (@nvr_id, 'Cafeteria VIP Piso 6', '172.30.162.110', 16);

-- NVR Física 14 (16 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Física 14', '172.30.163.253', 14);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Bodega Casa Limpia Sotano 3', '172.30.162.128', 1),
  (@nvr_id, 'Central de Esterilización', '172.30.163.46', 2),
  (@nvr_id, 'Central de Esterilización', '172.30.163.47', 3),
  (@nvr_id, 'Central de Esterilización', '172.30.163.48', 4),
  (@nvr_id, 'Central de Esterilización', '172.30.163.49', 5),
  (@nvr_id, 'Central de Esterilización', '172.30.163.50', 6),
  (@nvr_id, 'Central de Esterilización', '172.30.163.51', 7),
  (@nvr_id, 'Recepción Banco Sangre S1', '172.30.163.124', 8),
  (@nvr_id, 'Sala Laboratorio 2 Sotano 1', '172.30.162.126', 9),
  (@nvr_id, 'Sala Laboratorio 1 Sotano 1', '172.30.162.124', 10),
  (@nvr_id, 'Neveras Laboratorio Sotano 1', '172.30.162.125', 11),
  (@nvr_id, 'Vestier Laboratorio Sotano 1', '172.30.162.119', 12),
  (@nvr_id, 'Banco de Sangre S1', '172.30.162.219', 13),
  (@nvr_id, 'Banco de Sangre S1', '172.30.162.220', 14),
  (@nvr_id, 'Banco de Sangre Laboratorio', '172.30.163.125', 15),
  (@nvr_id, 'Banco de Sangre S1', '172.30.162.224', 16);

-- ═══════════════ Seguridad Paciente (16 NVRs) ═══════════════
SET @zona_id = (SELECT id FROM zonas WHERE clave = 'paciente');

-- NVR Paciente 1 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 1', '172.30.165.236', 1);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 801', '172.30.165.108', 1),
  (@nvr_id, 'Hab 802', '172.30.165.109', 2),
  (@nvr_id, 'Hab 803', '172.30.165.110', 3),
  (@nvr_id, 'Hab 804', '172.30.165.111', 4),
  (@nvr_id, 'Hab 805', '172.30.165.112', 5),
  (@nvr_id, 'Hab 806', '172.30.165.113', 6),
  (@nvr_id, 'Hab 807', '172.30.165.114', 7),
  (@nvr_id, 'Hab 808', '172.30.165.115', 8),
  (@nvr_id, 'Hab 809', '172.30.165.116', 9),
  (@nvr_id, 'Hab 810', '172.30.165.117', 10),
  (@nvr_id, 'Hab 811', '172.30.165.118', 11),
  (@nvr_id, 'Hab 812', '172.30.165.119', 12),
  (@nvr_id, 'Hab 813', '172.30.165.120', 13),
  (@nvr_id, 'Hab 814', '172.30.165.121', 14),
  (@nvr_id, 'Hab 815', '172.30.165.122', 15),
  (@nvr_id, 'Hab 816', '172.30.165.123', 16),
  (@nvr_id, 'Hab 817', '172.30.165.124', 17),
  (@nvr_id, 'Hab 818', '172.30.165.125', 18),
  (@nvr_id, 'Hab 819', '172.30.165.126', 19),
  (@nvr_id, 'Hab 820', '172.30.165.127', 20),
  (@nvr_id, 'Hab 821', '172.30.165.128', 21),
  (@nvr_id, 'Hab 822', '172.30.165.129', 22),
  (@nvr_id, 'Hab 823', '172.30.165.130', 23),
  (@nvr_id, 'Hab 824', '172.30.165.131', 24),
  (@nvr_id, 'Hab 825', '172.30.165.132', 25),
  (@nvr_id, 'Hab 826', '172.30.165.133', 26),
  (@nvr_id, 'Hab 827', '172.30.165.134', 27),
  (@nvr_id, 'Hab 828', '172.30.165.135', 28),
  (@nvr_id, 'Hab 829', '172.30.165.136', 29),
  (@nvr_id, 'Hab 830', '172.30.165.137', 30),
  (@nvr_id, 'Hab 831', '172.30.165.138', 31),
  (@nvr_id, 'Hab 832', '172.30.165.139', 32);

-- NVR Paciente 2 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 2', '172.30.165.239', 2);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 901', '172.30.164.186', 1),
  (@nvr_id, 'Hab 902', '172.30.164.226', 2),
  (@nvr_id, 'Hab 903', '172.30.164.225', 3),
  (@nvr_id, 'Hab 904', '172.30.164.229', 4),
  (@nvr_id, 'Hab 905', '172.30.164.192', 5),
  (@nvr_id, 'Hab 906', '172.30.164.187', 6),
  (@nvr_id, 'Hab 907', '172.30.164.191', 7),
  (@nvr_id, 'Hab 909', '172.30.164.185', 8),
  (@nvr_id, 'Hab 910', '172.30.164.230', 9),
  (@nvr_id, 'Hab 911', '172.30.165.31', 10),
  (@nvr_id, 'Hab 912', '172.30.164.71', 11),
  (@nvr_id, 'Hab 913', '172.30.164.72', 12),
  (@nvr_id, 'Hab 914', '172.30.164.73', 13),
  (@nvr_id, 'Hab 915', '172.30.164.79', 14),
  (@nvr_id, 'Hab 916', '172.30.164.74', 15),
  (@nvr_id, 'Hab 917', '172.30.164.78', 16),
  (@nvr_id, 'Hab 918', '172.30.164.77', 17),
  (@nvr_id, 'Hab 919', '172.30.164.76', 18),
  (@nvr_id, 'Hab 920', '172.30.165.34', 19),
  (@nvr_id, 'Hab 921', '172.30.164.181', 20),
  (@nvr_id, 'Hab 922', '172.30.164.176', 21),
  (@nvr_id, 'Hab 923', '172.30.164.177', 22),
  (@nvr_id, 'Hab 924', '172.30.164.182', 23),
  (@nvr_id, 'Hab 925', '172.30.164.227', 24),
  (@nvr_id, 'Hab 926', '172.30.164.178', 25),
  (@nvr_id, 'Hab 927', '172.30.165.35', 26),
  (@nvr_id, 'Hab 928', '172.30.165.30', 27),
  (@nvr_id, 'Hab 929', '172.30.164.184', 28),
  (@nvr_id, 'Hab 930', '172.30.164.190', 29),
  (@nvr_id, 'Hab 931', '172.30.165.37', 30),
  (@nvr_id, 'Hab 932', '172.30.164.180', 31),
  (@nvr_id, 'Hab 933', '172.30.164.179', 32);

-- NVR Paciente 3 (31 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 3', '172.30.166.250', 3);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Fluoroscopia RX', '172.30.166.34', 1),
  (@nvr_id, 'Densitometria RX', '172.30.166.36', 2),
  (@nvr_id, 'Sala de Procedimientos', '172.30.166.37', 3),
  (@nvr_id, 'Sala de Transcripción', '172.30.166.39', 4),
  (@nvr_id, 'Sala de Pacientes', '172.30.166.41', 5),
  (@nvr_id, 'Lockers Trabajadores', '172.30.166.42', 6),
  (@nvr_id, 'Sala de RX', '172.30.166.43', 7),
  (@nvr_id, 'Sala de Tomografia', '172.30.166.46', 8),
  (@nvr_id, 'Sala de Mamografias', '172.30.166.47', 9),
  (@nvr_id, 'Central de Mezclas', '172.30.166.51', 10),
  (@nvr_id, 'Central Esterilización 1', '172.30.166.52', 11),
  (@nvr_id, 'Central Esterilización 2', '172.30.166.53', 12),
  (@nvr_id, 'Central Esterilización 3', '172.30.166.54', 13),
  (@nvr_id, 'Central Esterilización 4', '172.30.166.55', 14),
  (@nvr_id, 'Medicina Nuclear Cubículo 1', '172.30.164.60', 15),
  (@nvr_id, 'Medicina Nuclear Cubículo 2', '172.30.164.69', 16),
  (@nvr_id, 'Medicina Nuclear Cubículo 3', '172.30.164.68', 17),
  (@nvr_id, 'Medicina Nuclear Cubículo 4', '172.30.164.65', 18),
  (@nvr_id, 'Urologia Piso 2', '172.30.166.63', 19),
  (@nvr_id, 'Urología', '172.30.166.64', 20),
  (@nvr_id, 'Sala de Recuperación Gastro S1', '172.30.166.58', 21),
  (@nvr_id, 'Lavado de equipos Gastro S1', '172.30.166.60', 22),
  (@nvr_id, 'Desinfecció equipo GastroS1', '172.30.166.56', 23),
  (@nvr_id, 'Sala Endoscopia S1', '172.30.166.57', 24),
  (@nvr_id, 'Sala Endoscopia S1', '172.30.166.59', 25),
  (@nvr_id, 'Recupera Proc Radiot S1', '172.30.166.79', 26),
  (@nvr_id, 'Sala Neumologia', '172.30.166.76', 27),
  (@nvr_id, 'Sala procedimientos Neumo', '172.30.166.77', 28),
  (@nvr_id, 'Cabina-Neumologia', '172.30.166.78', 29),
  (@nvr_id, 'Quemados sala 1 P2', '172.30.166.171', 30),
  (@nvr_id, 'Quemados sala 2 P2', '172.30.166.170', 31);

-- NVR Paciente 4 (26 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 4', '172.30.166.249', 4);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Consultorio Kids VIP', '172.30.166.86', 1),
  (@nvr_id, 'Cubiculo 1 VIP', '172.30.166.87', 2),
  (@nvr_id, 'Cubiculo 2 VIP', '172.30.166.88', 3),
  (@nvr_id, 'Cubiculo 3 VIP', '172.30.166.89', 4),
  (@nvr_id, 'Consultorio 8 VIP', '172.30.166.90', 5),
  (@nvr_id, 'Consultorio 9 VIP', '172.30.166.91', 6),
  (@nvr_id, 'Consultorio 10 VIP', '172.30.166.92', 7),
  (@nvr_id, 'Front Enfermeria VIP', '172.30.166.93', 8),
  (@nvr_id, 'Triage 1', '172.30.166.94', 9),
  (@nvr_id, 'Triage 2', '172.30.166.95', 10),
  (@nvr_id, 'Consultorio 1', '172.30.166.96', 11),
  (@nvr_id, 'Consultorio 2', '172.30.166.97', 12),
  (@nvr_id, 'Consultorio 3', '172.30.166.98', 13),
  (@nvr_id, 'Consultorio 4', '172.30.166.99', 14),
  (@nvr_id, 'Consultorio 5', '172.30.166.101', 15),
  (@nvr_id, 'Consultorio 6', '172.30.166.102', 16),
  (@nvr_id, 'Sala Era Pediatrica', '172.30.166.100', 17),
  (@nvr_id, 'Sala Era Adulto', '172.30.166.103', 18),
  (@nvr_id, 'Sala de Rehidratacion Oral Pediatrica', '172.30.166.104', 19),
  (@nvr_id, 'Enfermeria', '172.30.166.105', 20),
  (@nvr_id, 'Sala de Procedimiento', '172.30.166.106', 21),
  (@nvr_id, 'Reanimacion 1', '172.30.166.172', 22),
  (@nvr_id, 'Reanimacion 2', '172.30.165.21', 23),
  (@nvr_id, 'Reanimacion 3', '172.30.166.9', 24),
  (@nvr_id, 'Reanimacion 4', '172.30.166.179', 25),
  (@nvr_id, 'Front Enfermeria VIP', '172.30.166.93', 26);

-- MOE Piso 6 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'MOE Piso 6', '172.30.165.233', 5);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 601', '172.30.165.217', 1),
  (@nvr_id, 'Hab 602', '172.30.165.218', 2),
  (@nvr_id, 'Hab 603', '172.30.165.219', 3),
  (@nvr_id, 'Hab 604', '172.30.165.220', 4),
  (@nvr_id, 'Hab 605', '172.30.165.221', 5),
  (@nvr_id, 'Hab 606', '172.30.165.222', 6),
  (@nvr_id, 'Hab 607', '172.30.165.223', 7),
  (@nvr_id, 'Hab 608', '172.30.165.224', 8),
  (@nvr_id, 'Hab 609', '172.30.165.225', 9),
  (@nvr_id, 'Hab 610', '172.30.165.226', 10),
  (@nvr_id, 'Hab 611', '172.30.165.227', 11),
  (@nvr_id, 'Hab 612', '172.30.165.228', 12),
  (@nvr_id, 'Hab 613', '172.30.165.229', 13),
  (@nvr_id, 'Hab 614', '172.30.165.230', 14),
  (@nvr_id, 'Hab 615', '172.30.166.16', 15),
  (@nvr_id, 'Hab 616', '172.30.166.17', 16),
  (@nvr_id, 'Hab 617', '172.30.166.18', 17),
  (@nvr_id, 'Hab 618', '172.30.166.19', 18),
  (@nvr_id, 'Hab 619', '172.30.166.20', 19),
  (@nvr_id, 'Hab 620', '172.30.166.21', 20),
  (@nvr_id, 'Hab 621', '172.30.166.22', 21),
  (@nvr_id, 'Hab 622', '172.30.165.195', 22),
  (@nvr_id, 'Hab 623', '172.30.165.196', 23),
  (@nvr_id, 'Hab 624', '172.30.165.197', 24),
  (@nvr_id, 'Hab 625', '172.30.165.198', 25),
  (@nvr_id, 'Hab 626', '172.30.165.199', 26),
  (@nvr_id, 'Hab 627', '172.30.165.200', 27),
  (@nvr_id, 'Hab 628', '172.30.165.201', 28),
  (@nvr_id, 'Hab 629', '172.30.165.202', 29),
  (@nvr_id, 'Hab 630', '172.30.165.203', 30),
  (@nvr_id, 'Hab 631', '172.30.165.204', 31),
  (@nvr_id, 'Hab 632', '172.30.165.205', 32);

-- NVR Paciente 5 (29 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 5', '172.30.165.237', 6);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 833', '172.30.165.140', 1),
  (@nvr_id, 'Hab 834', '172.30.165.141', 2),
  (@nvr_id, 'Hab 835', '172.30.165.142', 3),
  (@nvr_id, 'Hab 836', '172.30.165.143', 4),
  (@nvr_id, 'Hab 837', '172.30.165.144', 5),
  (@nvr_id, 'Hab 838', '172.30.165.145', 6),
  (@nvr_id, 'Hab 839', '172.30.165.146', 7),
  (@nvr_id, 'Hab 840', '172.30.165.147', 8),
  (@nvr_id, 'Hab 841', '172.30.165.148', 9),
  (@nvr_id, 'Hab 842', '172.30.165.149', 10),
  (@nvr_id, 'Hab 843', '172.30.165.150', 11),
  (@nvr_id, 'Hab 701', '172.30.165.152', 12),
  (@nvr_id, 'Hab 702', '172.30.165.153', 13),
  (@nvr_id, 'Hab 703', '172.30.165.154', 14),
  (@nvr_id, 'Hab 704', '172.30.165.155', 15),
  (@nvr_id, 'Hab 705', '172.30.165.156', 16),
  (@nvr_id, 'Hab 706', '172.30.165.157', 17),
  (@nvr_id, 'Hab 707', '172.30.165.158', 18),
  (@nvr_id, 'Hab 708', '172.30.165.159', 19),
  (@nvr_id, 'Hab 709', '172.30.165.160', 20),
  (@nvr_id, 'Hab 710', '172.30.165.161', 21),
  (@nvr_id, 'Hab 711', '172.30.165.162', 22),
  (@nvr_id, 'Hab 712', '172.30.165.163', 23),
  (@nvr_id, 'Hab 713', '172.30.165.164', 24),
  (@nvr_id, 'Hab 714', '172.30.165.165', 25),
  (@nvr_id, 'Hab 715', '172.30.165.166', 26),
  (@nvr_id, 'Hab 716', '172.30.165.167', 27),
  (@nvr_id, 'Estacion Enf Piso 7 Occidental', '172.30.166.68', 28),
  (@nvr_id, 'Estacion Enf Piso 7 Oriental', '172.30.166.69', 29);

-- NVR Paciente 6 (26 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 6', '172.30.165.244', 7);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Obs 4 CUB 5', '172.30.164.213', 1),
  (@nvr_id, 'Obs 4 CUB 6', '172.30.165.28', 2),
  (@nvr_id, 'Obs 4 CUB 7', '172.30.164.118', 3),
  (@nvr_id, 'Obs 4 CUB 8', '172.30.164.188', 4),
  (@nvr_id, 'Obs 4 CUB 9', '172.30.165.11', 5),
  (@nvr_id, 'Obs 4 CUB 10', '172.30.164.220', 6),
  (@nvr_id, 'Obs 4 CUB 11', '172.30.164.193', 7),
  (@nvr_id, 'Reanimacion 2', '172.30.165.21', 8),
  (@nvr_id, 'UQ - CUB 1', '172.30.165.59', 9),
  (@nvr_id, 'UQ - CUB 2', '172.30.165.60', 10),
  (@nvr_id, 'UQ - CUB 3', '172.30.165.61', 11),
  (@nvr_id, 'UQ - CUB 4', '172.30.165.62', 12),
  (@nvr_id, 'UQ - CUB 5', '172.30.165.63', 13),
  (@nvr_id, 'UQ - CUB 6', '172.30.165.64', 14),
  (@nvr_id, 'UQ - CUB 7', '172.30.165.65', 15),
  (@nvr_id, 'UQ - CUB 8', '172.30.165.66', 16),
  (@nvr_id, 'UQ - CUB 9', '172.30.165.67', 17),
  (@nvr_id, 'UQ - CUB 10', '172.30.165.68', 18),
  (@nvr_id, 'Pasillo de Hemodinamia', '172.30.165.72', 19),
  (@nvr_id, 'Hemodinamia Vestier Hombres', '172.30.165.73', 20),
  (@nvr_id, 'Vestier M- Hemod', '172.30.165.74', 21),
  (@nvr_id, 'Sala de Procedimientos', '172.30.165.75', 22),
  (@nvr_id, 'Cuarto de Insumos - H', '172.30.165.76', 23),
  (@nvr_id, 'Farmacia S1', '172.30.165.83', 24),
  (@nvr_id, 'Hemodinamia', '172.30.166.180', 25),
  (@nvr_id, 'Sala de Yesos UET', '172.30.166.66', 26);

-- NVR Paciente 7 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 7', '172.30.165.240', 8);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 934', '172.30.164.173', 1),
  (@nvr_id, 'Hab 935', '172.30.164.235', 2),
  (@nvr_id, 'Hab 936', '172.30.164.174', 3),
  (@nvr_id, 'Hab 937', '172.30.164.175', 4),
  (@nvr_id, 'Hab 938', '172.30.164.228', 5),
  (@nvr_id, 'Hab 939', '172.30.165.36', 6),
  (@nvr_id, 'Hab 501 B', '172.30.164.210', 7),
  (@nvr_id, 'Hab 502 B', '172.30.164.199', 8),
  (@nvr_id, 'Hab 503 A', '172.30.164.165', 9),
  (@nvr_id, 'Hab 504 B', '172.30.164.211', 10),
  (@nvr_id, 'Hab 505 A', '172.30.164.170', 11),
  (@nvr_id, 'Hab 506 B', '172.30.164.171', 12),
  (@nvr_id, 'Hab 507', '172.30.164.172', 13),
  (@nvr_id, 'Hab 508 B', '172.30.165.42', 14),
  (@nvr_id, 'Hab 509', '172.30.164.166', 15),
  (@nvr_id, 'Hab 510 B', '172.30.164.162', 16),
  (@nvr_id, 'Hab 511', '172.30.164.145', 17),
  (@nvr_id, 'Hab 512 B', '172.30.164.167', 18),
  (@nvr_id, 'Hab 513', '172.30.164.153', 19),
  (@nvr_id, 'Hab 514', '172.30.166.173', 20),
  (@nvr_id, 'Hab 515', '172.30.164.144', 21),
  (@nvr_id, 'Hab 516', '172.30.164.196', 22),
  (@nvr_id, 'Hab 517', '172.30.164.194', 23),
  (@nvr_id, 'Hab 518', '172.30.164.231', 24),
  (@nvr_id, 'Hab 519 B', '172.30.164.169', 25),
  (@nvr_id, 'Hab 520', '172.30.164.224', 26),
  (@nvr_id, 'Hab 521', '172.30.164.150', 27),
  (@nvr_id, 'Hab 522 B', '172.30.164.148', 28),
  (@nvr_id, 'Hab 523', '172.30.164.149', 29),
  (@nvr_id, 'Hab 524 B', '172.30.164.151', 30),
  (@nvr_id, 'Hab 525', '172.30.165.14', 31),
  (@nvr_id, 'Hab 526B', '172.30.164.152', 32);

-- NVR Paciente 8 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 8', '172.30.165.241', 9);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 528', '172.30.165.26', 1),
  (@nvr_id, 'Hab 529', '172.30.165.15', 2),
  (@nvr_id, 'Hab 530 B', '172.30.164.139', 3),
  (@nvr_id, 'Hab 531', '172.30.164.136', 4),
  (@nvr_id, 'Hab 532 B', '172.30.164.137', 5),
  (@nvr_id, 'Hab 533', '172.30.164.140', 6),
  (@nvr_id, 'Hab 534 B', '172.30.164.138', 7),
  (@nvr_id, 'Hab 535 B', '172.30.164.141', 8),
  (@nvr_id, 'Hab 536', '172.30.164.142', 9),
  (@nvr_id, 'Hab 537 B', '172.30.165.44', 10),
  (@nvr_id, 'Hab 538', '172.30.164.143', 11),
  (@nvr_id, 'Hab 539 B', '172.30.165.19', 12),
  (@nvr_id, 'Hab 540', '172.30.164.146', 13),
  (@nvr_id, 'Hab 541 B', '172.30.164.147', 14),
  (@nvr_id, 'Hab 401', '172.30.164.197', 15),
  (@nvr_id, 'Hab 402', '172.30.165.7', 16),
  (@nvr_id, 'Hab 403', '172.30.165.16', 17),
  (@nvr_id, 'Hab 404', '172.30.165.10', 18),
  (@nvr_id, 'Hab 405', '172.30.164.222', 19),
  (@nvr_id, 'Hab 406', '172.30.164.251', 20),
  (@nvr_id, 'Hab 407', '172.30.164.250', 21),
  (@nvr_id, 'Hab 408', '172.30.165.17', 22),
  (@nvr_id, 'Hab 409', '172.30.164.216', 23),
  (@nvr_id, 'Hab 410', '172.30.164.217', 24),
  (@nvr_id, 'Hab 411', '172.30.165.6', 25),
  (@nvr_id, 'Hab 412', '172.30.164.135', 26),
  (@nvr_id, 'Hab 413', '172.30.164.221', 27),
  (@nvr_id, 'Hab 414', '172.30.165.29', 28),
  (@nvr_id, 'Hab 415', '172.30.165.18', 29),
  (@nvr_id, 'Hab 416', '172.30.164.212', 30),
  (@nvr_id, 'Hab 417', '172.30.165.9', 31),
  (@nvr_id, 'Hab 418', '172.30.165.3', 32);

-- MOE Piso 6 – 1 (25 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'MOE Piso 6 – 1', '172.30.165.234', 10);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 633', '172.30.165.206', 1),
  (@nvr_id, 'Hab 634', '172.30.165.207', 2),
  (@nvr_id, 'Hab 635', '172.30.165.208', 3),
  (@nvr_id, 'Hab 636', '172.30.165.209', 4),
  (@nvr_id, 'Hab 637', '172.30.165.210', 5),
  (@nvr_id, 'Hab 638', '172.30.165.211', 6),
  (@nvr_id, 'Hab 639', '172.30.165.212', 7),
  (@nvr_id, 'Hab 640', '172.30.165.213', 8),
  (@nvr_id, 'Hab 641', '172.30.165.214', 9),
  (@nvr_id, 'Hab 642', '172.30.165.215', 10),
  (@nvr_id, 'Hab 643', '172.30.165.216', 11),
  (@nvr_id, 'Habitacion 527', '172.30.166.169', 12),
  (@nvr_id, 'Area de trabajo para Medicos S3', '172.30.164.207', 13),
  (@nvr_id, 'Tomografo UET', '172.30.165.95', 14),
  (@nvr_id, 'Tomografo', '172.30.165.97', 15),
  (@nvr_id, 'Estacion Enf Piso 9 Oriental', '172.30.166.44', 16),
  (@nvr_id, 'Estacion Enf Piso 9 Occidental', '172.30.166.45', 17),
  (@nvr_id, 'Estacion Enf Piso 8 Oriental', '172.30.166.67', 18),
  (@nvr_id, 'Estacion Enf Piso 8 Occidental', '172.30.166.48', 19),
  (@nvr_id, 'Estacion Enf Piso 6 Oriental', '172.30.166.71', 20),
  (@nvr_id, 'Estacion Enf Piso 6 Occidental', '172.30.166.70', 21),
  (@nvr_id, 'Estacion Enf Piso 5 Oriental', '172.30.166.72', 22),
  (@nvr_id, 'Estacion Enf Piso 5 Occidental', '172.30.166.73', 23),
  (@nvr_id, 'Estacion Enf Piso 4 Oriental', '172.30.166.75', 24),
  (@nvr_id, 'Estacion Enf Piso 4 Occidental', '172.30.166.74', 25);

-- NVR Paciente 9 (31 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 9', '172.30.165.235', 11);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 717', '172.30.165.168', 1),
  (@nvr_id, 'Hab 718', '172.30.165.169', 2),
  (@nvr_id, 'Hab 719', '172.30.165.170', 3),
  (@nvr_id, 'Hab 720', '172.30.165.171', 4),
  (@nvr_id, 'Hab 721', '172.30.165.172', 5),
  (@nvr_id, 'Hab 722', '172.30.165.173', 6),
  (@nvr_id, 'Hab 723', '172.30.165.174', 7),
  (@nvr_id, 'Hab 724', '172.30.165.175', 8),
  (@nvr_id, 'Hab 725', '172.30.165.176', 9),
  (@nvr_id, 'Hab 726', '172.30.165.177', 10),
  (@nvr_id, 'Hab 727', '172.30.165.178', 11),
  (@nvr_id, 'Hab 728', '172.30.165.179', 12),
  (@nvr_id, 'Hab 729', '172.30.165.180', 13),
  (@nvr_id, 'Hab 730', '172.30.165.181', 14),
  (@nvr_id, 'Hab 731', '172.30.165.182', 15),
  (@nvr_id, 'Hab 732', '172.30.165.183', 16),
  (@nvr_id, 'Hab 733', '172.30.165.184', 17),
  (@nvr_id, 'Hab 734', '172.30.165.185', 18),
  (@nvr_id, 'Hab 735', '172.30.165.186', 19),
  (@nvr_id, 'Hab 736', '172.30.165.187', 20),
  (@nvr_id, 'Hab 737', '172.30.165.188', 21),
  (@nvr_id, 'Hab 738', '172.30.165.189', 22),
  (@nvr_id, 'Hab 739', '172.30.165.190', 23),
  (@nvr_id, 'Hab 740', '172.30.165.191', 24),
  (@nvr_id, 'Hab 741', '172.30.165.192', 25),
  (@nvr_id, 'Hab 742', '172.30.165.193', 26),
  (@nvr_id, 'Hab 743', '172.30.165.194', 27),
  (@nvr_id, 'Front-UCI 1', '172.30.166.82', 28),
  (@nvr_id, 'Front-UCI 2', '172.30.166.83', 29),
  (@nvr_id, 'Front-UCI 3', '172.30.166.84', 30),
  (@nvr_id, 'Front-UCI 4', '172.30.166.85', 31);

-- NVR Paciente 10 (30 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 10', '172.30.165.238', 12);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.142', 1),
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.143', 2),
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.144', 3),
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.145', 4),
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.146', 5),
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.147', 6),
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.149', 7),
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.150', 8),
  (@nvr_id, 'Oncología Ambulatoria S1', '172.30.166.148', 9),
  (@nvr_id, 'Cocina S2', '172.30.166.167', 10),
  (@nvr_id, 'Cocina S2', '172.30.166.157', 11),
  (@nvr_id, 'Cocina S2', '172.30.166.158', 12),
  (@nvr_id, 'Restaurante P1 Lobby', '172.30.166.161', 13),
  (@nvr_id, 'Cocina S2', '172.30.166.160', 14),
  (@nvr_id, 'Restaurante P1 Lobby', '172.30.166.165', 15),
  (@nvr_id, 'Cocina S2', '172.30.166.162', 16),
  (@nvr_id, 'Cocina S2', '172.30.166.163', 17),
  (@nvr_id, 'Cocina S2', '172.30.166.164', 18),
  (@nvr_id, 'Neurociencia P2', '172.30.166.166', 19),
  (@nvr_id, 'Sala de estar Piso5', '172.30.164.206', 20),
  (@nvr_id, 'Neurociencia P2', '172.30.166.168', 21),
  (@nvr_id, 'Sala de estar Piso4', '172.30.164.208', 22),
  (@nvr_id, 'Laboratorio Toma Muestras-S1', '172.30.164.80', 23),
  (@nvr_id, 'Laboratorio Clinico', '172.30.164.81', 24),
  (@nvr_id, 'Morgue S3', '172.30.166.155', 25),
  (@nvr_id, 'Histotecnia S3', '172.30.165.20', 26),
  (@nvr_id, 'Laboratorio Patología S3', '172.30.166.156', 27),
  (@nvr_id, 'Macroscopica S3', '172.30.166.159', 28),
  (@nvr_id, 'Comedor P1', '172.30.164.204', 29),
  (@nvr_id, 'Comedor Piso1', '172.30.164.203', 30);

-- NVR Paciente 11 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 11', '172.30.165.243', 13);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Obs 1 CUB 9', '172.30.164.108', 1),
  (@nvr_id, 'Obs 1 CUB 10', '172.30.164.110', 2),
  (@nvr_id, 'Obs 1 CUB 11', '172.30.164.109', 3),
  (@nvr_id, 'Obs 1 CUB 12', '172.30.164.111', 4),
  (@nvr_id, 'Obs 2 CUB 1', '172.30.164.238', 5),
  (@nvr_id, 'Obs 2 CUB 2', '172.30.164.233', 6),
  (@nvr_id, 'Obs 2 CUB 3', '172.30.165.77', 7),
  (@nvr_id, 'Obs 2 CUB 4', '172.30.165.12', 8),
  (@nvr_id, 'Obs 2 CUB 5', '172.30.164.232', 9),
  (@nvr_id, 'Obs 2 CUB 6', '172.30.164.223', 10),
  (@nvr_id, 'Obs 2 CUB 7', '172.30.165.13', 11),
  (@nvr_id, 'Obs 2 CUB 8', '172.30.164.198', 12),
  (@nvr_id, 'Obs 2 CUB 9', '172.30.164.214', 13),
  (@nvr_id, 'Obs 2 CUB 10', '172.30.164.218', 14),
  (@nvr_id, 'Obs 2 CUB 11', '172.30.164.195', 15),
  (@nvr_id, 'Obs 2 CUB 12', '172.30.164.189', 16),
  (@nvr_id, 'Obs 3 CUB 1', '172.30.164.114', 17),
  (@nvr_id, 'Obs 3 CUB 2', '172.30.164.130', 18),
  (@nvr_id, 'Obs 3 CUB 3', '172.30.164.121', 19),
  (@nvr_id, 'Obs 3 CUB 4', '172.30.164.126', 20),
  (@nvr_id, 'Obs 3 CUB 5', '172.30.164.112', 21),
  (@nvr_id, 'Obs 3 CUB 6', '172.30.164.113', 22),
  (@nvr_id, 'Obs 3 CUB 7', '172.30.164.119', 23),
  (@nvr_id, 'Obs 3 CUB 8', '172.30.164.125', 24),
  (@nvr_id, 'Obs 3 CUB 9', '172.30.164.131', 25),
  (@nvr_id, 'Obs 3 CUB 10', '172.30.164.122', 26),
  (@nvr_id, 'Obs 3 CUB 11', '172.30.164.115', 27),
  (@nvr_id, 'Obs 3 CUB 12', '172.30.164.120', 28),
  (@nvr_id, 'Obs 4 CUB 1', '172.30.165.78', 29),
  (@nvr_id, 'Obs 4 CUB 2', '172.30.164.219', 30),
  (@nvr_id, 'Obs 4 CUB 3', '172.30.164.183', 31),
  (@nvr_id, 'Obs 4 CUB 4', '172.30.164.116', 32);

-- NVR Paciente 12 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 12', '172.30.165.242', 14);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Hab 419', '172.30.165.4', 1),
  (@nvr_id, 'Hab 420', '172.30.165.8', 2),
  (@nvr_id, 'Hab 421', '172.30.165.2', 3),
  (@nvr_id, 'Hab 422', '172.30.164.157', 4),
  (@nvr_id, 'Hab 423', '172.30.164.161', 5),
  (@nvr_id, 'Hab 424', '172.30.164.159', 6),
  (@nvr_id, 'Hab 425', '172.30.164.101', 7),
  (@nvr_id, 'Hab 426', '172.30.164.160', 8),
  (@nvr_id, 'Hab 427', '172.30.164.156', 9),
  (@nvr_id, 'Hab 428', '172.30.165.22', 10),
  (@nvr_id, 'Hab 429', '172.30.164.252', 11),
  (@nvr_id, 'Hab 430', '172.30.164.237', 12),
  (@nvr_id, 'Hab 431', '172.30.164.236', 13),
  (@nvr_id, 'Hab 432', '172.30.165.24', 14),
  (@nvr_id, 'Hab 433', '172.30.165.25', 15),
  (@nvr_id, 'Hab 434', '172.30.165.23', 16),
  (@nvr_id, 'Hab 435', '172.30.164.239', 17),
  (@nvr_id, 'Hab 436', '172.30.164.133', 18),
  (@nvr_id, 'Hab 437', '172.30.165.27', 19),
  (@nvr_id, 'Hab 438', '172.30.164.155', 20),
  (@nvr_id, 'Hab 439', '172.30.164.134', 21),
  (@nvr_id, 'Hab 440', '172.30.164.158', 22),
  (@nvr_id, 'Hab 441', '172.30.164.154', 23),
  (@nvr_id, 'Hab 442', '172.30.164.100', 24),
  (@nvr_id, 'Obs 1 CUB 1', '172.30.164.105', 25),
  (@nvr_id, 'Obs 1 CUB 2', '172.30.164.104', 26),
  (@nvr_id, 'Obs 1 CUB 3', '172.30.164.103', 27),
  (@nvr_id, 'Obs 1 CUB 4', '172.30.164.117', 28),
  (@nvr_id, 'Obs1 CUB 5', '172.30.164.102', 29),
  (@nvr_id, 'Obs 1 CUB 6', '172.30.165.70', 30),
  (@nvr_id, 'Obs 1 CUB 7', '172.30.164.124', 31),
  (@nvr_id, 'Obs 1 CUB 8', '172.30.164.107', 32);

-- NVR Paciente 13 (30 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 13', '172.30.165.245', 15);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Sala de Procedimiento P4', '172.30.166.174', 1),
  (@nvr_id, 'Sala Procedimientos P5', '172.30.166.175', 2),
  (@nvr_id, 'Sala de Procedimiento P6', '172.30.166.176', 3),
  (@nvr_id, 'Sala de Procedimiento P7', '172.30.166.177', 4),
  (@nvr_id, 'Sala de Procedimiento P8', '172.30.166.178', 5),
  (@nvr_id, 'Sala Espera Habitación 615', '172.30.163.34', 6),
  (@nvr_id, 'Triage Sala 5 UET', '172.30.162.47', 7),
  (@nvr_id, 'Peluqueria 1 P2', '172.30.163.62', 8),
  (@nvr_id, 'Peluqueria 2 P2', '172.30.163.63', 9),
  (@nvr_id, 'Peluqueria 3 P2', '172.30.163.64', 10),
  (@nvr_id, 'Floristeria P1', '172.30.163.105', 11),
  (@nvr_id, 'C.M Area Citostaticos S2', '172.30.163.73', 12),
  (@nvr_id, 'C.M Nutricion S2', '172.30.163.74', 13),
  (@nvr_id, 'C.M Antibiotico S2', '172.30.163.75', 14),
  (@nvr_id, 'C.M Procedimientos S2', '172.30.163.76', 15),
  (@nvr_id, 'C.M Orales S2', '172.30.163.77', 16),
  (@nvr_id, 'C.M Pasillo S2', '172.30.163.78', 17),
  (@nvr_id, 'C.M Bodega Almacenamiento S2', '172.30.163.79', 18),
  (@nvr_id, 'C.M Salida de Material S2', '172.30.163.80', 19),
  (@nvr_id, 'C.M Control de Calidad S2', '172.30.163.81', 20),
  (@nvr_id, 'C.M Magistrales S2', '172.30.163.82', 21),
  (@nvr_id, 'Farmacia Piso 1', '172.30.163.84', 22),
  (@nvr_id, 'Farmacia Piso 1', '172.30.163.83', 23),
  (@nvr_id, 'Patologia- Piso 2', '172.30.164.44', 24),
  (@nvr_id, 'Sala Rayos X 2 Sotano 1', '172.30.163.132', 25),
  (@nvr_id, 'Comand Center UET', '172.30.162.123', 26),
  (@nvr_id, 'Bienestar P1 Sala Star', '172.30.163.108', 27),
  (@nvr_id, 'Bienestar P1 Entrada', '172.30.163.109', 28),
  (@nvr_id, 'Floristeria P1', '172.30.163.106', 29),
  (@nvr_id, 'Floristeria P1', '172.30.163.107', 30);

-- NVR Paciente 14 (8 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR Paciente 14', '172.30.165.232', 16);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Lavamanos- sala 4', '172.30.166.183', 1),
  (@nvr_id, 'Lavamanos- sala 8', '172.30.166.185', 2),
  (@nvr_id, 'Lavamanos- sala 3', '172.30.166.186', 3),
  (@nvr_id, 'Lavamanos-sala 13 y 14', '172.30.166.187', 4),
  (@nvr_id, 'Lavamanos sala 9 y 10', '172.30.166.188', 5),
  (@nvr_id, 'Lavamanos- sala 5 y 6', '172.30.166.190', 6),
  (@nvr_id, 'Lavamanos-sala 17 y 18', '172.30.166.191', 7),
  (@nvr_id, 'Lavamanos - sala 12', '172.30.166.192', 8);

-- ═══════════════ CX (5 NVRs) ═══════════════
SET @zona_id = (SELECT id FROM zonas WHERE clave = 'cx');

-- NVR CX 1 (11 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR CX 1', '172.30.166.251', 1);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Sala de Cirugía 1', '172.30.164.49', 1),
  (@nvr_id, 'Sala de Cirugia 2', '172.30.164.15', 2),
  (@nvr_id, 'Sala de Cirugia 3', '172.30.164.43', 3),
  (@nvr_id, 'Sala de Cirugia 4', '172.30.166.15', 4),
  (@nvr_id, 'Sala de Cirugia 5', '172.30.166.28', 5),
  (@nvr_id, 'Sala de Cirugía 6', '172.30.166.29', 6),
  (@nvr_id, 'Sala de Cirugia 7', '172.30.166.30', 7),
  (@nvr_id, 'Sala de Cirugia 8', '172.30.166.31', 8),
  (@nvr_id, 'Sala de Cirugia 9', '172.30.164.23', 9),
  (@nvr_id, 'Lavamanos - ser. farmaceutico', '172.30.166.184', 10),
  (@nvr_id, 'Lavamanos-sala 15 y 16', '172.30.166.189', 11);

-- NVR CX 2 (10 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR CX 2', '172.30.166.252', 2);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Sala de Cirugia 10', '172.30.164.63', 1),
  (@nvr_id, 'Sala de Cirugia 11', '172.30.166.61', 2),
  (@nvr_id, 'Sala de Cirugia 12', '172.30.164.70', 3),
  (@nvr_id, 'Sala de Cirugia 13', '172.30.164.47', 4),
  (@nvr_id, 'Sala de Cirugia 14', '172.30.166.14', 5),
  (@nvr_id, 'Sala de Cirugia 15', '172.30.166.27', 6),
  (@nvr_id, 'Sala de Cirugia 16', '172.30.166.26', 7),
  (@nvr_id, 'Sala de Cirugia 17', '172.30.166.25', 8),
  (@nvr_id, 'Sala de Cirugia 18', '172.30.166.24', 9),
  (@nvr_id, 'Preanestesia hospitalizado', '172.30.164.4', 10);

-- NVR CX 3 (31 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR CX 3', '172.30.166.248', 3);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Post Anestesia 1', '172.30.166.130', 1),
  (@nvr_id, 'Post Anestesia 2', '172.30.166.129', 2),
  (@nvr_id, 'Post Anestesia 3', '172.30.166.128', 3),
  (@nvr_id, 'Post Anestesia 4', '172.30.166.127', 4),
  (@nvr_id, 'Post Anestesia 5', '172.30.166.126', 5),
  (@nvr_id, 'Post Anestesia 6', '172.30.166.125', 6),
  (@nvr_id, 'Post Anestesia 11', '172.30.166.120', 7),
  (@nvr_id, 'Post Anestesia 12', '172.30.166.119', 8),
  (@nvr_id, 'Post Anestesia 13', '172.30.166.118', 9),
  (@nvr_id, 'Post Anestesia 14', '172.30.166.117', 10),
  (@nvr_id, 'Post Anestesia 15', '172.30.166.113', 11),
  (@nvr_id, 'Post Anestesia 16', '172.30.166.112', 12),
  (@nvr_id, 'Post Anestesia 17', '172.30.166.114', 13),
  (@nvr_id, 'Post Anestesia 18', '172.30.166.111', 14),
  (@nvr_id, 'Post Anestesia 19', '172.30.166.115', 15),
  (@nvr_id, 'Post Anestesia 20', '172.30.166.116', 16),
  (@nvr_id, 'Post Anestesia 21', '172.30.166.109', 17),
  (@nvr_id, 'Hab 801', '172.30.166.108', 18),
  (@nvr_id, 'Post Anestesia 23', '172.30.166.107', 19),
  (@nvr_id, 'Post Anestesia 24', '172.30.166.110', 20),
  (@nvr_id, 'Post Anestesia 25', '172.30.166.141', 21),
  (@nvr_id, 'Post Anestesia 26', '172.30.166.140', 22),
  (@nvr_id, 'Post Anestesia 27', '172.30.166.139', 23),
  (@nvr_id, 'Post Anestesia 28', '172.30.166.138', 24),
  (@nvr_id, 'Post Anestesia 29', '172.30.166.137', 25),
  (@nvr_id, 'Post Anestesia 30', '172.30.166.136', 26),
  (@nvr_id, 'Post Anestesia 31', '172.30.166.135', 27),
  (@nvr_id, 'Post Anestesia 32', '172.30.166.133', 28),
  (@nvr_id, 'Post Anestesia 33', '172.30.166.134', 29),
  (@nvr_id, 'Post Anestesia 34', '172.30.166.132', 30),
  (@nvr_id, 'Post Anestesia 35', '172.30.166.131', 31);

-- NVR CX 4 (16 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR CX 4', '172.30.166.253', 4);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Sala de Cirugia UET', '172.30.165.71', 1),
  (@nvr_id, 'Sala de CX Piso 2', '172.30.165.84', 2),
  (@nvr_id, 'Ingreso Sala CX - Piso 2', '172.30.165.86', 3),
  (@nvr_id, 'Sala de Recuperacion - CX Piso2', '172.30.165.87', 4),
  (@nvr_id, 'Urología - Citoscopia', '172.30.166.62', 5),
  (@nvr_id, 'Sala CX - Piso 2', '172.30.165.85', 6),
  (@nvr_id, 'Pasillo Central monitoreo P3', '172.30.166.8', 7),
  (@nvr_id, 'Recuperacion CX', '172.30.166.6', 8),
  (@nvr_id, 'Recuperacion VIP P3', '172.30.166.2', 9),
  (@nvr_id, 'Recuperacion VIP P3', '172.30.166.38', 10),
  (@nvr_id, 'Recuperacion VIP P3', '172.30.166.3', 11),
  (@nvr_id, 'Pasillo sucio P3', '172.30.166.5', 12),
  (@nvr_id, 'Staff Medico CX', '172.30.166.7', 13),
  (@nvr_id, 'Pasillo de CX', '172.30.166.40', 14),
  (@nvr_id, 'Pasillo de CX', '172.30.166.4', 15),
  (@nvr_id, 'Vestier Hombres', '172.30.166.23', 16);

-- NVR CX 5 (16 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'NVR CX 5', '172.30.166.254', 5);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'Vestier Mujeres', '172.30.166.35', 1),
  (@nvr_id, 'Sala CX - Piso 2', '172.30.164.62', 2),
  (@nvr_id, 'Recuperacion 1', '172.30.164.58', 3),
  (@nvr_id, 'Recuperacion Método Diagnóstico', '172.30.166.124', 4),
  (@nvr_id, 'Pasillo Sucio CX', '172.30.162.237', 5),
  (@nvr_id, 'Recuperacion Método Diagnóstico', '172.30.166.122', 6),
  (@nvr_id, 'Recuperacion Método Diagnóstico', '172.30.166.121', 7),
  (@nvr_id, 'Vestiers hombres CX', '172.30.164.50', 8),
  (@nvr_id, 'Vestiers mujeres CX', '172.30.164.57', 9),
  (@nvr_id, 'Transfer CX', '172.30.164.55', 10),
  (@nvr_id, 'Preanestesia ambulatorio', '172.30.164.45', 11),
  (@nvr_id, 'Sala CX - Piso 2', '172.30.164.46', 12),
  (@nvr_id, 'Cuarto de equipos', '172.30.164.56', 13),
  (@nvr_id, 'Cuarto consignacion', '172.30.164.59', 14),
  (@nvr_id, 'Farmacia de CX', '172.30.164.66', 15),
  (@nvr_id, 'Pasillo CX', '172.30.164.61', 16);

-- ═══════════════ UCIS (5 NVRs) ═══════════════
SET @zona_id = (SELECT id FROM zonas WHERE clave = 'ucis');

-- UCI 2 (13 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'UCI 2', '172.30.166.231', 1);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'CUB 315', '172.30.164.51', 1),
  (@nvr_id, 'CUB 316', '172.30.164.6', 2),
  (@nvr_id, 'CUB 317', '172.30.164.5', 3),
  (@nvr_id, 'CUB 318', '172.30.164.10', 4),
  (@nvr_id, 'CUB 319', '172.30.164.27', 5),
  (@nvr_id, 'CUB 320', '172.30.164.14', 6),
  (@nvr_id, 'CUB 321', '172.30.164.9', 7),
  (@nvr_id, 'CUB 322', '172.30.164.8', 8),
  (@nvr_id, 'CUB 323', '172.30.164.7', 9),
  (@nvr_id, 'CUB 324', '172.30.165.69', 10),
  (@nvr_id, 'CUB 325', '172.30.164.24', 11),
  (@nvr_id, 'CUB 326', '172.30.164.26', 12),
  (@nvr_id, 'UCI 327', '172.30.164.3', 13);

-- UCI 3 (15 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'UCI 3', '172.30.166.233', 2);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'CUB 328', '172.30.165.58', 1),
  (@nvr_id, 'CUB 329', '172.30.165.57', 2),
  (@nvr_id, 'CUB 330', '172.30.165.56', 3),
  (@nvr_id, 'CUB 331', '172.30.165.45', 4),
  (@nvr_id, 'CUB 332', '172.30.165.55', 5),
  (@nvr_id, 'CUB 333', '172.30.165.49', 6),
  (@nvr_id, 'CUB 334', '172.30.165.50', 7),
  (@nvr_id, 'CUB 335', '172.30.165.48', 8),
  (@nvr_id, 'CUB 336', '172.30.165.51', 9),
  (@nvr_id, 'CUB 337', '172.30.165.47', 10),
  (@nvr_id, 'CUB 338', '172.30.165.52', 11),
  (@nvr_id, 'CUB 339', '172.30.165.53', 12),
  (@nvr_id, 'CUB 340', '172.30.165.46', 13),
  (@nvr_id, 'CUB 341', '172.30.165.54', 14),
  (@nvr_id, '15', '172.30.164.102', 15);

-- UCI 4 (12 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'UCI 4', '172.30.165.231', 3);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'UCI 342', '172.30.164.36', 1),
  (@nvr_id, 'UCI 343', '172.30.164.35', 2),
  (@nvr_id, 'UCI 344', '172.30.164.41', 3),
  (@nvr_id, 'UCI 345', '172.30.164.30', 4),
  (@nvr_id, 'UCI 346', '172.30.164.33', 5),
  (@nvr_id, 'UCI 347', '172.30.164.32', 6),
  (@nvr_id, 'UCI 348', '172.30.164.37', 7),
  (@nvr_id, 'UCI 349', '172.30.164.34', 8),
  (@nvr_id, 'UCI 350', '172.30.164.42', 9),
  (@nvr_id, 'UCI 351', '172.30.164.31', 10),
  (@nvr_id, 'UCI 352', '172.30.164.38', 11),
  (@nvr_id, 'UCI 353', '172.30.164.39', 12);

-- UCI 1/2 (32 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'UCI 1/2', '172.30.164.241', 4);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, 'CUB 301', '172.30.164.29', 1),
  (@nvr_id, 'CUB 302', '172.30.164.13', 2),
  (@nvr_id, 'CUB 303', '172.30.164.22', 3),
  (@nvr_id, 'CUB 304', '172.30.164.21', 4),
  (@nvr_id, 'CUB 305', '172.30.164.19', 5),
  (@nvr_id, 'CUB 306', '172.30.164.20', 6),
  (@nvr_id, 'CUB 307', '172.30.164.40', 7),
  (@nvr_id, 'CUB 308', '172.30.164.17', 8),
  (@nvr_id, 'CUB 309', '172.30.164.12', 9),
  (@nvr_id, 'CUB 310', '172.30.164.11', 10),
  (@nvr_id, 'CUB 311', '172.30.164.18', 11),
  (@nvr_id, 'CUB 312', '172.30.164.52', 12),
  (@nvr_id, 'CUB 313', '172.30.164.28', 13),
  (@nvr_id, 'CUB 314', '172.30.164.16', 14),
  (@nvr_id, 'CUB 315', '172.30.164.51', 15),
  (@nvr_id, 'CUB 316', '172.30.164.6', 16),
  (@nvr_id, 'CUB 317', '172.30.164.5', 17),
  (@nvr_id, 'CUB 318', '172.30.164.10', 18),
  (@nvr_id, 'CUB 319', '172.30.164.27', 19),
  (@nvr_id, 'CUB 320', '172.30.164.14', 20),
  (@nvr_id, 'CUB 321', '172.30.164.9', 21),
  (@nvr_id, 'CUB 322', '172.30.164.8', 22),
  (@nvr_id, 'CUB 323', '172.30.164.7', 23),
  (@nvr_id, 'CUB 324', '172.30.165.69', 24),
  (@nvr_id, 'CUB 325', '172.30.164.24', 25),
  (@nvr_id, 'CUB 326', '172.30.164.26', 26),
  (@nvr_id, 'UCI 327', '172.30.164.3', 27),
  (@nvr_id, 'CUB 328', '172.30.165.58', 28),
  (@nvr_id, 'CUB 329', '172.30.165.57', 29),
  (@nvr_id, 'CUB 330', '172.30.165.56', 30),
  (@nvr_id, '31', '172.30.165.45', 31),
  (@nvr_id, '32', '172.30.165.55', 32);

-- UCI 3/4 (31 cámaras)
INSERT INTO nvrs (zona_id, nombre, ip, orden) VALUES (@zona_id, 'UCI 3/4', '172.30.164.240', 5);
SET @nvr_id = LAST_INSERT_ID();
INSERT INTO camaras (nvr_id, nombre, ip, orden) VALUES
  (@nvr_id, '1', '172.30.165.49', 1),
  (@nvr_id, '2', '172.30.165.50', 2),
  (@nvr_id, '3', '172.30.165.48', 3),
  (@nvr_id, '4', '172.30.165.51', 4),
  (@nvr_id, '5', '172.30.165.47', 5),
  (@nvr_id, '6', '172.30.165.52', 6),
  (@nvr_id, '7', '172.30.165.53', 7),
  (@nvr_id, '8', '172.30.165.46', 8),
  (@nvr_id, '9', '172.30.165.54', 9),
  (@nvr_id, '10', '172.30.164.36', 10),
  (@nvr_id, '11', '172.30.164.35', 11),
  (@nvr_id, '12', '172.30.164.41', 12),
  (@nvr_id, '13', '172.30.164.30', 13),
  (@nvr_id, '14', '172.30.164.33', 14),
  (@nvr_id, '15', '172.30.164.32', 15),
  (@nvr_id, '16', '172.30.164.37', 16),
  (@nvr_id, '17', '172.30.164.34', 17),
  (@nvr_id, '18', '172.30.164.42', 18),
  (@nvr_id, '19', '172.30.164.31', 19),
  (@nvr_id, '20', '172.30.164.38', 20),
  (@nvr_id, '21', '172.30.164.39', 21),
  (@nvr_id, 'UQ - CUB 11', '172.30.166.32', 22),
  (@nvr_id, 'UQ - CUB 12', '172.30.165.96', 23),
  (@nvr_id, 'Uq-cub 13', '172.30.165.90', 24),
  (@nvr_id, 'UQ - CUB 14', '172.30.166.33', 25),
  (@nvr_id, 'UQ - CUB 15', '172.30.166.50', 26),
  (@nvr_id, 'UQ - CUB 16', '172.30.165.92', 27),
  (@nvr_id, 'UQ - CUB 17', '172.30.166.49', 28),
  (@nvr_id, 'UQ - CUB 18', '172.30.165.94', 29),
  (@nvr_id, 'UQ - CUB 19', '172.30.165.89', 30),
  (@nvr_id, 'UQ - CUB 20', '172.30.165.88', 31);