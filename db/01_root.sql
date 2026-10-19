-- [Paso 1 de 8] Ejecutar como ROOT en MySQL Workbench (conexión root)
-- Crea la base de datos y el usuario de la aplicación.
--
-- Si vas a empezar de cero, ANTES de este archivo borra la base vieja a mano:
--     DROP DATABASE IF EXISTS nvr_monitor;
-- (no está dentro de este archivo a propósito: así, si alguien lo vuelve a
--  correr por error más adelante, no puede borrar los datos.)

-- Paso 1: Crear la base de datos (utf8mb4 para que guarde bien tildes y ñ)
CREATE DATABASE IF NOT EXISTS nvr_monitor CHARACTER SET utf8mb4;

-- Paso 2: Crear el usuario de la aplicación
-- Cambia 'Admin123' por la contraseña que prefieras usar. Debe ser la misma
-- que pongas en DB_PASS dentro del archivo .env del backend.
-- Si app_user ya existe, esta línea no cambia su contraseña (la que vale es
-- la que ya tenga y la que esté en el .env).
CREATE USER IF NOT EXISTS 'app_user'@'localhost'
  IDENTIFIED BY 'Admin123';

-- Paso 3: Dar permisos al usuario sobre la base de datos
GRANT ALL PRIVILEGES ON nvr_monitor.* TO 'app_user'@'localhost';

-- Paso 4: Aplicar los permisos de inmediato
FLUSH PRIVILEGES;