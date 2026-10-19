-- [Paso 7 de 8] Ejecutar como app_user (conexion nvr_monitor en Workbench)
-- Datos que el sistema necesita para arrancar: las 4 zonas y los valores
-- actuales de configuración (los mismos que hoy están fijos en
-- config/horarioLaboral.js, así el comportamiento no cambia).
--
-- Si este archivo se corre dos veces, MySQL responde "Duplicate entry": es
-- normal y es la protección para que no se dupliquen los datos.

USE nvr_monitor;
SET NAMES utf8mb4;

INSERT INTO zonas (clave, nombre, icono, orden) VALUES
  ('fisica',   'Seguridad Física',   'shield',      1),
  ('paciente', 'Seguridad Paciente', 'heart',       2),
  ('cx',       'CX',                 'activity',    3),
  ('ucis',     'UCIS',               'building-2',  4);

INSERT INTO configuracion (clave, valor, descripcion) VALUES
  ('horario.dias_laborales',                '[1,2,3,4,5]', 'Días que cuentan como horario laboral (0=domingo, 1=lunes ... 6=sábado)'),
  ('horario.hora_inicio',                   '"06:00"',     'Hora a la que empieza el horario laboral (HH:MM, 24 horas)'),
  ('horario.hora_fin',                      '"17:30"',     'Hora a la que termina el horario laboral (HH:MM, 24 horas)'),
  ('alertas.minutos_sostenido_no_laboral',  '3',           'Minutos que algo debe seguir caído, fuera de horario laboral, antes de avisar por Telegram'),
  ('alertas.flapping_ventana_minutos',      '15',          'Ventana de tiempo (minutos) en la que se cuentan los cambios de estado para detectar un dispositivo inestable'),
  ('alertas.flapping_cambios_umbral',       '4',           'Cantidad de cambios de estado dentro de la ventana para marcar un dispositivo como inestable'),
  ('alertas.telegram_ventana_segundos',     '60',          'Segundos durante los que se juntan, en un solo mensaje de Telegram, los avisos de un mismo NVR (el primero sale al instante)'),
  ('alertas.telegram_tope_mensajes_minuto', '10',          'Máximo de mensajes de Telegram por minuto; lo que no cabe se junta y sale después');
