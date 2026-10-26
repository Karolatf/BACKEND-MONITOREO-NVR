-- [Paso 9] Ejecutar como app_user (conexion nvr_monitor en Workbench)
-- Preferencias de interfaz de CADA usuario: tema, idioma y notificaciones en
-- pantalla. Se guardan en la cuenta (no en el navegador) para que sigan a la
-- persona en cualquier equipo, y para que en un PC compartido cada quien vea
-- SU configuración y no la del último que usó el equipo.
--
-- Una fila por usuario. Si un usuario no tiene fila, todavía no ha cambiado
-- nada y se usan los valores de fábrica (oscuro, español, notificaciones
-- activas). Al eliminar un usuario, su fila se borra sola (ON DELETE CASCADE).
--
-- Es una tabla nueva (no un ALTER sobre `usuarios`), así que se puede crear en
-- una base que ya está funcionando sin reinstalar nada.

USE nvr_monitor;

CREATE TABLE IF NOT EXISTS preferencias_usuario (
  usuario_id      INT                     NOT NULL PRIMARY KEY,
  tema            ENUM('oscuro', 'claro') NOT NULL DEFAULT 'oscuro',
  idioma          ENUM('es', 'en')        NOT NULL DEFAULT 'es',
  notificaciones  TINYINT(1)              NOT NULL DEFAULT 1,
  actualizado_en  DATETIME                NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_preferencias_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);