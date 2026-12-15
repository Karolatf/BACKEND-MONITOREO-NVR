-- [Migración 11] Limpieza de cámaras duplicadas y obsoletas
-- Ejecutar como app_user (conexión nvr_monitor en Workbench), UNA vez por ambiente
-- (Mac y PC), después del git pull. Es idempotente: si se corre de nuevo y ya no
-- existen esos registros, no borra nada y no da error.
--
-- Qué quita (23 registros, todos seguros):
--   · 4 obsoletos: IPs que no están en NINGÚN NVR real.
--   · 19 duplicados: cámaras que además ya están bajo su NVR correcto (no se pierde
--     monitoreo; solo se elimina el registro fantasma).
-- NO toca el cluster UCI ni los casos a confirmar (eso se valida directo en los NVR).
--
-- RECOMENDADO: respaldo antes, desde la Terminal:
--   mysqldump --no-tablespaces -u app_user -p nvr_monitor > respaldo_antes_11.sql

USE nvr_monitor;
SET NAMES utf8mb4;

CREATE TEMPORARY TABLE IF NOT EXISTS tmp_quitar (ip_nvr VARCHAR(45), ip_cam VARCHAR(45));
INSERT INTO tmp_quitar (ip_nvr, ip_cam) VALUES
  ('172.30.162.250','172.30.162.235'),   -- obsoleto | NVR Física 3 | 11
  ('172.30.162.250','172.30.163.90'),   -- obsoleto | NVR Física 3 | 10
  ('172.30.162.252','172.30.162.118'),   -- obsoleto | NVR Física 5 | 30
  ('172.30.163.254','172.30.29.40'),   -- obsoleto | NVR Física 11 | 16
  ('172.30.165.234','172.30.166.120'),   -- fantasma | MOE Piso 6 - 1 | Post Anestesia 11
  ('172.30.165.234','172.30.166.119'),   -- fantasma | MOE Piso 6 - 1 | Post Anestesia 12
  ('172.30.165.234','172.30.166.118'),   -- fantasma | MOE Piso 6 - 1 | Post Anestesia 13
  ('172.30.165.234','172.30.166.117'),   -- fantasma | MOE Piso 6 - 1 | Post Anestesia 14
  ('172.30.165.234','172.30.166.113'),   -- fantasma | MOE Piso 6 - 1 | Post Anestesia 15
  ('172.30.165.234','172.30.166.112'),   -- fantasma | MOE Piso 6 - 1 | Post Anestesia 16
  ('172.30.165.238','172.30.164.50'),   -- fantasma | NVR Paciente 10 | Vestiers hombres CX
  ('172.30.165.238','172.30.164.57'),   -- fantasma | NVR Paciente 10 | Vestiers mujeres CX
  ('172.30.165.232','172.30.166.184'),   -- fantasma | NVR Paciente 14 | Lavamanos - ser. farmaceutico
  ('172.30.165.232','172.30.166.189'),   -- fantasma | NVR Paciente 14 | Lavamanos-sala 15 y 16
  ('172.30.165.232','172.30.163.206'),   -- fantasma | NVR Paciente 14 | Auditorias S2
  ('172.30.165.232','172.30.163.207'),   -- fantasma | NVR Paciente 14 | Central de monitoreo s2
  ('172.30.166.250','172.30.166.62'),   -- fantasma | NVR Paciente 3 | Urología - Citoscopia
  ('172.30.165.244','172.30.165.71'),   -- fantasma | NVR Paciente 6 | Sala de Cirugia UET
  ('172.30.165.244','172.30.165.84'),   -- fantasma | NVR Paciente 6 | Sala de CX Piso 2
  ('172.30.165.244','172.30.165.85'),   -- fantasma | NVR Paciente 6 | Sala CX - Piso 2
  ('172.30.165.244','172.30.165.86'),   -- fantasma | NVR Paciente 6 | Ingreso Sala CX - Piso 2
  ('172.30.165.244','172.30.165.87'),   -- fantasma | NVR Paciente 6 | Sala de Recuperacion - CX Piso2
  ('172.30.166.233','172.30.165.31');   -- fantasma | UCI 3 | 16;

DELETE c FROM camaras c
JOIN nvrs n ON n.id = c.nvr_id
JOIN tmp_quitar t ON t.ip_nvr = n.ip AND t.ip_cam = c.ip;

DROP TEMPORARY TABLE tmp_quitar;

-- Verificación: debe devolver 0 filas.
SELECT n.nombre, c.ip, c.nombre
FROM camaras c JOIN nvrs n ON n.id = c.nvr_id
WHERE (n.ip, c.ip) IN (
  ('172.30.162.250','172.30.162.235'),
  ('172.30.162.250','172.30.163.90'),
  ('172.30.162.252','172.30.162.118'),
  ('172.30.163.254','172.30.29.40'),
  ('172.30.165.234','172.30.166.120'),
  ('172.30.165.234','172.30.166.119'),
  ('172.30.165.234','172.30.166.118'),
  ('172.30.165.234','172.30.166.117'),
  ('172.30.165.234','172.30.166.113'),
  ('172.30.165.234','172.30.166.112'),
  ('172.30.165.238','172.30.164.50'),
  ('172.30.165.238','172.30.164.57'),
  ('172.30.165.232','172.30.166.184'),
  ('172.30.165.232','172.30.166.189'),
  ('172.30.165.232','172.30.163.206'),
  ('172.30.165.232','172.30.163.207'),
  ('172.30.166.250','172.30.166.62'),
  ('172.30.165.244','172.30.165.71'),
  ('172.30.165.244','172.30.165.84'),
  ('172.30.165.244','172.30.165.85'),
  ('172.30.165.244','172.30.165.86'),
  ('172.30.165.244','172.30.165.87'),
  ('172.30.166.233','172.30.165.31')
);