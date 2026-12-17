# 19. Equipos en pausa (y por qué)

Este documento es la **lista viva** de los equipos que están en **pausa (modo mantenimiento)** y el motivo. Sirve para que cualquiera que mire el sistema sepa que, si un equipo no aparece en el dashboard, **no es un error ni una falla del monitoreo**: está pausado a propósito.

> Cómo funciona la pausa está en el **doc 12**. En resumen: un equipo en pausa no se chequea, no sale en el dashboard, no manda alertas de Telegram y no ensucia el historial, pero **conserva toda su configuración**. Al reanudarlo (▶) vuelve igual.

> **Importante:** esta tabla hay que **mantenerla al día**. Cada vez que se pause o se reanude un equipo, actualizar aquí la fila. Y de vez en cuando revisar en **Gestionar Dispositivos → filtro Monitoreo → En pausa** que la tabla coincida con la realidad.

---

## Equipos actualmente en pausa

| IP | Nombre | Tipo | NVR | Motivo | Desde |
|---|---|---|---|---|---|
| 172.30.162.121 | Salida Planta PTAR | Cámara | Física 1 | Enlace de la planta PTAR inestable: se caía y recuperaba cada pocos minutos, día y noche | 17/12/2026 |
| 172.30.162.143 | Parte alta PTAR | Cámara | Física 1 | Mismo sitio (PTAR), enlace inestable | 17/12/2026 |
| 172.30.162.129 | Túnel PTAR | Cámara | Física 1 | Mismo sitio (PTAR), enlace inestable | 17/12/2026 |
| 172.30.163.195 | Pasillo Interno TMO Nuevo P9 | Cámara | Física 12 | Caídas sostenidas repetidas | 17/12/2026 |
| 172.30.163.196 | Pasillo Interno TMO Nuevo P9 | Cámara | Física 12 | Caídas sostenidas repetidas | 17/12/2026 |
| 172.30.163.254 | NVR Física 11 (todo el NVR) | NVR | — | NVR caído de forma crónica. Al pausar el NVR se pausan también sus 15 cámaras | 17/12/2026 |

## Access Points en pausa (ping restringido)

Los **55 Access Points** (Pisos 4, 5, 7, 8 y 9, proveedor Avaya) están **en pausa en el PC de producción** desde el **17/12/2026**. Acá no están dañados: el **ping a la red `172.30.160.x` está restringido**, así que el servidor todavía no los puede chequear. El Ing. Gerson va a solicitar que habiliten el ping cuando el proyecto pase a producción.

- Se dejaron en pausa para que **no generen ~55 alertas falsas** de caída en Telegram mientras no responden.
- En la **Mac** (desarrollo) están activos, solo para visualizarlos (Telegram está apagado ahí).
- El equipo de red **TDT** (`172.30.9.21`) **sí** responde al ping, por eso queda **activo**.

**Cuándo reanudarlos:** apenas sistemas habilite el ping. Se reactivan todos de una con:

```sql
UPDATE access_points SET activo = 1 WHERE categoria = 'access_point' AND ip LIKE '172.30.160.%';
```

o uno por uno con el botón **▶** en Gestionar Dispositivos.

---

## Por qué se pausaron

Estos equipos estaban **dañados o con el enlace de red inestable de forma crónica** (sobre todo los de la planta **PTAR**, que es un sitio remoto). No era un parpadeo puntual: llevaban días cayéndose y recuperándose cada pocos minutos.

Eso traía dos problemas:

1. **Inundaban el grupo de Telegram** con miles de alertas de caída/recuperación, al punto de tapar las alertas nuevas que sí importan.
2. **Ensuciaban el historial y los reportes** con cientos de eventos falsos que no reflejan una caída "real" que haya que atender, sino un equipo que ya se sabe que está mal.

Como ya se conoce la causa (equipo/enlace dañado esperando revisión), lo correcto según el doc 12 es **pausarlos** hasta que redes o mantenimiento los arreglen, en vez de dejarlos en rojo todo el tiempo.

## Qué falta / cuándo reanudarlos

- Cuando **redes o hardware** revisen y arreglen el enlace de la **PTAR** y el **NVR Física 11**, hay que **reanudar** (▶) esos equipos en Gestionar Dispositivos y **borrar su fila de esta tabla**.
- Un equipo olvidado en pausa es un equipo que **nadie está vigilando**, así que conviene revisar esta lista cada cierto tiempo.
- Si alguno de estos equipos se retira definitivamente (ya no va a volver), en vez de dejarlo en pausa hay que **eliminarlo** desde la misma pantalla.