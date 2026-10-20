# 12. Pausar dispositivos (modo mantenimiento)

En **Gestionar Dispositivos**, cada NVR, cámara y Access Point tiene un botón de pausa (⏸ / ▶). En la columna **Monitoreo** aparece como **Habilitado** (se monitorea) o **En pausa** (no se monitorea).

## Lo más importante

**Pausar NO apaga, reinicia ni modifica el equipo real.** La cámara o el NVR siguen funcionando y grabando exactamente igual. Lo único que se pausa es el **monitoreo que hace este sistema** sobre ese equipo.

Para cambiar algo del equipo real (apagarlo, reiniciarlo, cambiar su configuración) hay que entrar a su propia interfaz web con sus credenciales. Este sistema nunca se conecta a los equipos para modificarlos: solo revisa si responden.

## Qué pasa cuando se pausa un dispositivo

| | Habilitado | En pausa |
|---|---|---|
| Se chequea su IP en cada ciclo | Sí | No |
| Aparece en el dashboard y en los totales | Sí | No |
| Registra caídas y recuperaciones en el historial | Sí | No |
| Envía alertas por Telegram | Sí | No |
| Conserva nombre, IP, zona e historial anterior | Sí | Sí |

- **Pausar un NVR pausa también todas sus cámaras.** Por eso la pantalla pide confirmación antes de hacerlo.
- Nada se borra: al reanudarlo (▶), vuelve a monitorearse con la misma configuración y su historial completo.
- Los eventos que ya estaban en el historial antes de pausarlo se conservan.

## Cuándo pausar

1. **Mantenimiento programado.** Se va a cambiar una cámara, mover un NVR o cortar la energía de un piso. Si no se pausa, durante el trabajo llegan alertas de caída a Telegram y quedan eventos falsos en el historial y en los reportes.
2. **Equipo dañado esperando repuesto o reparación.** Si ya se sabe que está caído y por qué, dejarlo habilitado lo mantiene en rojo todo el tiempo. Eso hace que el operador se acostumbre a ver rojo y le cueste notar las caídas nuevas, que son las importantes.
3. **Equipo retirado temporalmente.** Por ejemplo, una habitación en remodelación. Pausarlo evita perder su configuración, porque va a volver.
4. **Reportes confiables.** Un equipo en mantenimiento no debería contarse como "caído" en los informes de disponibilidad.

## Cuándo NO pausar

- **Para "quitar" una alerta molesta sin saber la causa.** Si un equipo se cae y no se sabe por qué, hay que revisarlo, no pausarlo: pausarlo es dejar de vigilar justo lo que está fallando.
- **Para un parpadeo puntual.** Si un equipo se cae y se recupera seguido, el sistema ya lo detecta como **inestable** y deja de avisar cada cambio (ver doc 6 y doc 11).
- **Cuando el equipo ya no existe.** Si se retiró definitivamente, lo correcto es **eliminarlo** desde la misma pantalla.

## Buenas prácticas

- Reanudar el dispositivo apenas termine el mantenimiento: un equipo olvidado en pausa es un equipo que nadie está vigilando.
- Revisar de vez en cuando el filtro **Monitoreo → En pausa** en Gestionar Dispositivos, para confirmar que no quedó nada pausado por error.
- Avisar al equipo de trabajo cuando se pause algo, para que nadie lo dé por monitoreado.

## Dónde vive esto en el código

- Base de datos: columna `activo` en las tablas `nvrs`, `camaras` y `access_points` (1 = habilitado, 0 = en pausa). Ver doc 4.
- `services/monitorService.js`: en cada ciclo solo se chequean los NVRs habilitados y, de ellos, solo sus cámaras habilitadas.
- Pantalla: `FRONTEND/public/dispositivos.html` y `js/dispositivos.js`.
- Consultas SQL para pausar o reanudar directamente desde MySQL: ver doc 3.