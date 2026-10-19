# 11. Panel de Configuración (horario laboral y alertas)

Desde la web se ajusta **cuándo se considera horario laboral** y **qué tan sensibles son las alertas**, sin tocar código y sin reiniciar el servidor.

Se abre desde el menú (☰) → **Configuración**.

## Quién puede entrar

Hay dos permisos, que se otorgan desde Gestión de Usuarios (el súper administrador siempre puede todo):

| Permiso | Qué muestra y permite cambiar |
|---|---|
| `gestionar_horario_laboral` | La tarjeta **Horario laboral** |
| `gestionar_umbrales_alerta` | La tarjeta **Alertas y estabilidad** |

Quien tiene solo uno ve únicamente su tarjeta; quien no tiene ninguno no ve el enlace en el menú.

## Qué se puede ajustar

**Horario laboral**

| Campo | Valor de fábrica | Notas |
|---|---|---|
| Días laborales | Lunes a viernes | Se marcan con los botones de los días |
| Desde | 06:00 | Hora de inicio |
| Hasta | 17:30 | Hora de fin. Debe ser posterior a la de inicio (el horario no cruza la medianoche) |

**Alertas y estabilidad**

| Campo | Valor de fábrica | Rango | Para qué sirve |
|---|---|---|---|
| Aviso por caída fuera de horario laboral | 3 minutos | 1 a 120 | Cuánto debe seguir caído un equipo, fuera del horario laboral, antes de avisar por Telegram |
| Ventana para detectar un equipo inestable | 15 minutos | 1 a 180 | Tiempo durante el cual se cuentan los cambios de estado de cada equipo |
| Cambios para marcarlo como inestable | 4 cambios | 2 a 50 | Cuántas veces debe caer y recuperarse dentro de la ventana para marcarlo como inestable |
| Agrupar los avisos de un mismo NVR durante | 60 segundos | 10 a 600 | El primer aviso de cada NVR sale al instante; lo que llegue después del mismo NVR dentro de este tiempo se junta en un solo mensaje de Telegram |
| Máximo de mensajes de Telegram por minuto | 10 mensajes | 3 a 30 | Tope contra avalanchas: lo que no cabe se junta y sale después. El resumen de un incidente masivo siempre sale |

## Cómo afecta al monitoreo

- **Dentro del horario laboral**, cada caída se avisa por Telegram de inmediato.
- **Fuera del horario laboral** (noches y días no marcados), solo se avisa si el equipo sigue caído el tiempo configurado. Al volver el horario laboral se manda el resumen de lo ocurrido durante la noche.
- Un equipo **inestable** (cae y se recupera muchas veces) deja de avisarse en cada parpadeo.
- Los avisos salen **agrupados por NVR**, con un tope por minuto y un resumen único cuando hay un incidente masivo (ver doc 6).

Los cambios se aplican **en el siguiente chequeo** (menos de 20 segundos), sin reiniciar nada. Cada tarjeta muestra al pie quién hizo la última modificación y cuándo.

## Botones de la pantalla

- **Guardar cambios** está desactivado mientras no haya nada distinto de lo guardado.
- **Restaurar predeterminados** solo rellena los campos con los valores de fábrica: hay que pulsar **Guardar cambios** para aplicarlos.
- El aviso "Ahora mismo (hora del servidor...)" indica si, con la configuración vigente, este momento cuenta como horario laboral. Sirve para comprobar de un vistazo que el horario quedó como se esperaba.

## Lo que NO se puede cambiar desde aquí (a propósito)

Hay protecciones técnicas que se quedan fijas en el código, porque un valor mal puesto haría que el sistema dejara de avisar caídas reales:

- El chequeo de cordura: si más del 80 % de los dispositivos falla al mismo tiempo, se asume que el problema es del propio equipo de monitoreo y ese chequeo se omite (`config/protecciones.js`).
- El límite de conexiones simultáneas y los puertos de video que se revisan en cada NVR.

## Dónde se guardan los valores

En la tabla `configuracion` de la base de datos (8 filas, una por parámetro). Si tu base se creó antes de que existieran los ajustes de Telegram, tendrá 6 filas: no hay que hacer nada, los dos ajustes que faltan usan su valor de fábrica y la fila se crea sola la primera vez que se guardan. Para verlos:

```sql
SELECT clave, valor, actualizado_en FROM configuracion ORDER BY clave;
```

Conviene cambiarlos desde la pantalla y no a mano: la pantalla valida los rangos y registra quién hizo el cambio. Si un valor queda mal escrito en la base de datos, el sistema sigue funcionando con el valor de fábrica de ese parámetro y lo avisa en la consola del servidor.

## Si algo no se nota

- Revisa el aviso "Ahora mismo (hora del servidor: HH:MM)" de la tarjeta de horario. La hora que usa el sistema es la del **reloj del computador donde corre el servidor**: si esa hora o su zona horaria están mal en Windows, el horario laboral también se verá desfasado.
- Los cambios aplican en el siguiente chequeo, no al instante exacto.

## Para quien programe

| Método y ruta | Permiso | Qué hace |
|---|---|---|
| `GET /api/configuracion` | cualquiera de los dos | Devuelve solo los grupos que la persona puede ver, más los valores de fábrica, los rangos y la hora del servidor |
| `PUT /api/configuracion/horario` | `gestionar_horario_laboral` | Guarda `{ diasLaborales, horaInicio, horaFin }` |
| `PUT /api/configuracion/alertas` | `gestionar_umbrales_alerta` | Guarda `{ minutosSostenidoNoLaboral, ventanaInestableMinutos, cambiosInestableUmbral }` |

Los errores responden `{ "error": "mensaje en español" }` con el código `400` (dato inválido) o `403` (sin permiso).

Archivos: `services/configuracionService.js` (valida, guarda y mantiene la caché en memoria), `controllers/configuracionController.js`, `routes/configuracion.routes.js` y `services/horarioService.js` (decide si un momento es horario laboral). El monitor consulta la caché en cada chequeo, sin ir a la base de datos.
