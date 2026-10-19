# 3. Cómo agregar o cambiar un NVR, una cámara o un Access Point

Todo lo que el sistema monitorea vive en la **base de datos** (tablas `zonas`, `nvrs`, `camaras`, `pisos` y `access_points`; ver doc 4). Ya no existe el archivo `config/dispositivos.js`.

## No hace falta reiniciar el servidor

El monitor vuelve a leer los dispositivos de la base de datos **en cada chequeo** (cada ~20 segundos). Un dispositivo nuevo, uno editado o uno eliminado se toma solo, en menos de 20 segundos y sin reiniciar nada. Lo que se cambie desde la pantalla de gestión se ve en el dashboard al instante.

## Desde la web: Gestionar Dispositivos

Abre el menú (☰) → **Gestionar Dispositivos**. El enlace lo ven el súper administrador y quien tenga el permiso `gestionar_dispositivos` (se otorga desde Gestión de Usuarios).

La pantalla tiene tres pestañas, cada una con su buscador (por nombre o IP) y sus filtros:

| Pestaña | Qué puedes hacer |
|---|---|
| **Cámaras** | Agregar una cámara, **cargar varias de una vez** (pegando líneas "nombre, IP", incluso desde Excel), editarla (también cambiarla de NVR), pausarla o eliminarla |
| **NVRs** | Agregar, editar (nombre, IP, zona), pausar o eliminar. Al eliminar un NVR se eliminan sus cámaras: la pantalla avisa cuántas antes de confirmar |
| **Access Points** | Agregar, editar, mover de piso, pausar o eliminar, y **Administrar pisos** (crear, renombrar, eliminar) |

Cosas que conviene saber:

- El botón de pausa (⏸ / ▶) saca el dispositivo del dashboard y deja de revisarlo y de avisar, sin borrar nada. Pausar un NVR pide confirmación porque pausa también todas sus cámaras.
- Cada cambio se ve en el dashboard al instante, sin reiniciar nada.
- La tabla de cámaras muestra las primeras 300 filas; usa el buscador o el filtro de NVR para llegar a las demás.
- Un NVR nuevo se ubica al final de su zona, y una cámara nueva al final de su NVR.
- Los Access Points ya se pueden registrar, pero **todavía no se monitorean** (llega en un paso posterior).
- Si algo no se puede guardar (IP repetida, piso con Access Points...), el motivo aparece escrito dentro de la ventana.

## Alternativa: hacerlo con consultas en Workbench

Sigue siendo posible (útil para cambios masivos). Ojo: por Workbench la base de datos no valida tanto como la pantalla.

## Las 4 zonas

NVRs y cámaras se agrupan en 4 zonas fijas, que usan estas claves:

| Clave | Sección del dashboard |
|---|---|
| `fisica` | Seguridad Física |
| `paciente` | Seguridad Paciente |
| `cx` | CX |
| `ucis` | UCIS |

### Consultas

**Ver los NVRs de una zona, con su ID:**
```sql
SELECT n.id, n.nombre, n.ip, n.orden, n.activo
FROM nvrs n JOIN zonas z ON z.id = n.zona_id
WHERE z.clave = 'fisica' ORDER BY n.orden;
```

**Agregar un NVR nuevo:**
```sql
INSERT INTO nvrs (zona_id, nombre, ip, orden)
SELECT id, 'NVR Física 15', '172.30.162.200', 15 FROM zonas WHERE clave = 'fisica';
```

**Agregar una cámara a un NVR (se identifica por la IP del NVR):**
```sql
INSERT INTO camaras (nvr_id, nombre, ip, orden)
SELECT id, 'Cam Entrada', '172.30.162.201', 33 FROM nvrs WHERE ip = '172.30.162.250';
```

**Cambiar el nombre de una cámara (usa su ID, no su IP: una misma IP puede estar en dos NVRs):**
```sql
SELECT c.id, c.nombre, c.ip FROM camaras c JOIN nvrs n ON n.id = c.nvr_id WHERE n.ip = '172.30.165.233';
UPDATE camaras SET nombre = 'Hab 601' WHERE id = 123;
```

**Pausar un dispositivo (mantenimiento) y reanudarlo:**
```sql
UPDATE nvrs    SET activo = 0 WHERE ip = '172.30.162.246';   -- en pausa
UPDATE nvrs    SET activo = 1 WHERE ip = '172.30.162.246';   -- vuelve a monitorearse
UPDATE camaras SET activo = 0 WHERE id = 123;                -- lo mismo para una cámara
```

**Eliminar:**
```sql
DELETE FROM camaras WHERE id = 123;
DELETE FROM nvrs WHERE ip = '172.30.162.200';   -- ¡también borra TODAS sus cámaras!
```

Por Workbench, si escribes una IP con un error de digitación, la base de datos la guarda tal cual. La pantalla y la API sí revisan que la IP sea válida y que no se repita.

## Reglas importantes

- La **IP de un NVR** y la de un **Access Point** no se pueden repetir.
- Una **cámara** no puede tener la IP de un NVR ni de un Access Point. Sí puede estar en dos NVRs distintos (hay cámaras grabadas por dos equipos); en ese caso se revisa **una sola vez** y se avisa **una sola vez** por Telegram, aunque en el historial queden los dos registros.
- **Pausar** (`activo = 0`) saca el dispositivo del dashboard y deja de revisarse y de avisar, sin borrar su configuración. **Pausar un NVR pausa también todas sus cámaras.** Al reanudarlo conserva su estado.
- **Cambiar el nombre o la IP** de un dispositivo no pierde su estado ni parte su historial.
- **Borrar un dispositivo no borra su historial** de eventos.
- `orden` es la posición en pantalla dentro de su zona (NVRs) o de su NVR (cámaras).
- Los Access Points ya se pueden guardar, pero **todavía no se monitorean** (llega en un paso posterior).

## Para quien programe: la API

Todas las rutas exigen sesión iniciada y el permiso `gestionar_dispositivos` (el súper admin siempre puede).

| Método y ruta | Qué hace |
|---|---|
| `GET /api/dispositivos` | Árbol completo: zonas → NVRs → cámaras, y pisos → Access Points |
| `POST /api/dispositivos/nvrs` | Crea un NVR: `{ zona_id, nombre, ip }` |
| `PUT /api/dispositivos/nvrs/:id` | Edita: `nombre`, `ip`, `zona_id`, `orden`, `activo` (solo lo que se envíe) |
| `DELETE /api/dispositivos/nvrs/:id` | Elimina el NVR y sus cámaras; responde cuántas cámaras eliminó |
| `POST /api/dispositivos/camaras` | Crea una cámara: `{ nvr_id, nombre, ip }` |
| `POST /api/dispositivos/camaras/lote` | Crea varias a la vez: `{ nvr_id, camaras: [{ nombre, ip }, ...] }` (máx. 200; todo o nada) |
| `PUT /api/dispositivos/camaras/:id` | Edita: `nombre`, `ip`, `nvr_id`, `orden`, `activo` |
| `DELETE /api/dispositivos/camaras/:id` | Elimina la cámara |
| `POST /api/dispositivos/pisos` | Crea un piso: `{ nombre }` |
| `PUT /api/dispositivos/pisos/:id` | Edita `nombre`, `orden` |
| `DELETE /api/dispositivos/pisos/:id` | Elimina el piso (solo si no tiene Access Points) |
| `POST /api/dispositivos/access-points` | Crea un Access Point: `{ piso_id, nombre, ip }` |
| `PUT /api/dispositivos/access-points/:id` | Edita `nombre`, `ip`, `piso_id`, `orden`, `activo` |
| `DELETE /api/dispositivos/access-points/:id` | Elimina el Access Point |

Los errores responden con `{ "error": "mensaje en español" }` y el código HTTP que corresponde: `400` dato inválido, `404` no existe, `409` conflicto (IP repetida, piso con Access Points).

## Cómo verificar que un cambio quedó bien

1. Haz el cambio (por ejemplo, pausar un NVR con la consulta de arriba).
2. Abre el dashboard: en menos de 20 segundos debe reflejarlo, sin reiniciar el servidor.
3. Si no aparece, mira el doc 10 ("Agregué un NVR/cámara nueva y no aparece").