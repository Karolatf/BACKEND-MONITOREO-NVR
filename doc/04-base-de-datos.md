# 4. Base de datos

Usa **MySQL 8**, administrada con **MySQL Workbench**. La base de datos se llama `nvr_monitor`.

## Las 9 tablas

| Tabla | Para qué sirve |
|---|---|
| `usuarios` | Quién puede entrar a la web, con su rol y permisos (ver doc 5) |
| `historial_login` | Cada inicio de sesión exitoso: usuario, IP y fecha (lo ve el súper admin en Mi Perfil) |
| `zonas` | Las 4 secciones de seguridad: Física, Paciente, CX y UCIS |
| `nvrs` | Cada NVR, y a qué zona pertenece |
| `camaras` | Cada cámara, y a qué NVR pertenece |
| `pisos` | Los pisos que agrupan los Access Points (Piso 1, Piso 2...) |
| `access_points` | Cada Access Point, y a qué piso pertenece |
| `eventos` | Cada caída y recuperación de NVRs, cámaras y Access Points (el historial que se ve en la web) |
| `configuracion` | Parámetros ajustables desde el Panel de Configuración (horario laboral, sensibilidad de "inestable", tiempos de espera) |

Cómo se relacionan:

```
zonas  1 ──── N  nvrs  1 ──── N  camaras
pisos  1 ──── N  access_points
usuarios ◄── (último usuario que modificó) ── nvrs / camaras / access_points / configuracion
```

Reglas que la base hace cumplir sola:

- La IP de un **NVR** y la de un **Access Point** no se pueden repetir. La de una **cámara** sí (hay cámaras registradas en dos NVR a la vez).
- Borrar un **NVR** borra también sus cámaras.
- No se puede borrar una **zona** ni un **piso** mientras tengan dispositivos adentro.
- Borrar un dispositivo **no** borra su historial: `eventos` guarda su propia copia del nombre y la IP.
- Cada dispositivo tiene `activo`: 1 = se monitorea, 0 = en pausa (mantenimiento) sin perder su configuración.

> El servidor **lee los dispositivos de estas tablas** (ya no existe `config/dispositivos.js`), y lo hace en cada chequeo: no hace falta reiniciarlo al agregar, editar o eliminar un NVR o una cámara (ver doc 3). Los Access Points ya se pueden guardar, pero todavía no se monitorean.

## Preferencias de cada usuario

El tema (oscuro/claro), el idioma y las notificaciones en pantalla se guardan en la tabla `preferencias_usuario`, una fila por usuario. Así siguen a la persona en cualquier equipo (PC, celular) y, en un PC compartido, cada quien ve su propia configuración.

- Si un usuario no tiene fila, todavía no ha cambiado nada y usa los valores de fábrica: tema oscuro, español y notificaciones activas.
- La pantalla de **login** se ve con la configuración del último usuario que entró en ese equipo (todavía no se sabe quién va a entrar). Al iniciar sesión, cambia a la de esa persona.
- Si en un equipo no se ha ejecutado `09_schema_preferencias.sql`, el sistema funciona como antes (preferencias solo en el navegador) y la consola lo avisa al primer uso.

Para crear la tabla en una base que ya está funcionando, basta con ejecutar `09_schema_preferencias.sql` como `app_user`; no hay que reinstalar nada.

## Cómo se consulta el historial de eventos en la web

La tabla `eventos` guarda **todo** desde que se instaló el sistema; no se borra nada con el tiempo. En el dashboard se consulta así:

- Se muestran **100 eventos por página**, del más reciente al más antiguo, con controles para cambiar de página **arriba y abajo** de la tabla.
- **Sin rango de fechas:** solo aparecen los eventos de los **últimos 7 días**, para que la vista cargue rápido. La tabla lo avisa encima de los resultados.
- **Con rango de fechas:** aparece **todo** lo guardado en ese rango, aunque sea de hace meses.
- Los demás filtros (IP o nombre, hora, estado, tipo) se combinan con lo anterior.
- **Exportar** (Excel o PDF) usa los mismos filtros, pero junta todas las páginas en un solo archivo (hasta 5000 filas).

Los 100 por página y los 7 días están definidos al inicio de `controllers/apiController.js` (`EVENTOS_POR_PAGINA` y `DIAS_SIN_FILTRO_FECHA`).

## Instalar o recrear la base de datos desde cero

**Antes de empezar** (solo si ya existe una base anterior): detén el servidor de Node y, en Workbench conectado como **root**, corre:

```sql
DROP DATABASE IF EXISTS nvr_monitor;
```

Esto borra TODO lo que había: eventos, usuarios e historial de inicios de sesión.

Después, corre los archivos de la carpeta `db/` **en este orden** (copiar el contenido, pegarlo en Workbench y ejecutarlo):

| Orden | Archivo | Conexión | Qué hace |
|---|---|---|---|
| 1 | `01_root.sql` | **root** | Crea la base de datos y el usuario `app_user` |
| 2 | `02_schema_auth.sql` | **app_user** | Crea `usuarios` |
| 3 | `03_schema_historial_login.sql` | **app_user** | Crea `historial_login` |
| 4 | `04_schema_dispositivos.sql` | **app_user** | Crea `zonas`, `pisos`, `nvrs`, `camaras` y `access_points` |
| 5 | `05_schema_eventos.sql` | **app_user** | Crea `eventos` |
| 6 | `06_schema_configuracion.sql` | **app_user** | Crea `configuracion` |
| 7 | `07_datos_iniciales.sql` | **app_user** | Carga las 4 zonas y los valores de configuración |
| 8 | `08_datos_dispositivos.sql` | **app_user** | Carga los 40 NVRs y 1011 cámaras actuales |
| 9 | `09_schema_preferencias.sql` | **app_user** | Crea `preferencias_usuario` (tema, idioma y notificaciones de cada usuario) |
| 10 | `10_schema_equipos_red.sql` | **app_user** | Agrega a `access_points` el tipo de equipo (Access Point o Equipo de red) y el proveedor, y el tipo `equipo_red` al historial (ver doc 16) |
| 11 | `11_datos_access_points.sql` | **app_user** | Carga los pisos, los 55 Access Points (Avaya, en pausa) y el equipo de red TDT (ver doc 16 y doc 19) |

Por último, crear el primer administrador (ver doc 5):

```cmd
npm run crear-admin
```

El orden importa: `04`, `05` y `06` usan la tabla `usuarios` del paso 2, `08` necesita las zonas del paso 7, y `11` necesita la columna `categoria` que agrega el paso 10.

Si un archivo de datos (`07` u `08`) responde **"Duplicate entry"**, es la protección contra cargarlo dos veces: esos datos ya están. Si cualquier otro paso falla a la mitad, lo más limpio es repetir el `DROP DATABASE` y empezar de nuevo.

## Cómo comprobar que quedó bien

```sql
SELECT
  (SELECT COUNT(*) FROM zonas)         AS zonas,          -- 4
  (SELECT COUNT(*) FROM nvrs)          AS nvrs,           -- 40
  (SELECT COUNT(*) FROM camaras)       AS camaras,        -- 1011
  (SELECT COUNT(*) FROM configuracion) AS configuracion;  -- 8 (6 si tu base es anterior a los ajustes de Telegram: es normal)
```

## Consultas útiles

**Ver los últimos eventos:**
```sql
SELECT * FROM eventos ORDER BY fecha DESC LIMIT 50;
```

**Cuántos NVRs y cámaras hay por zona:**
```sql
SELECT z.nombre, COUNT(DISTINCT n.id) AS nvrs, COUNT(c.id) AS camaras
FROM zonas z
LEFT JOIN nvrs n    ON n.zona_id = z.id
LEFT JOIN camaras c ON c.nvr_id  = n.id
GROUP BY z.id ORDER BY z.orden;
```

**Buscar un dispositivo por IP:**
```sql
SELECT 'NVR' AS tipo, nombre, ip FROM nvrs WHERE ip LIKE '%172.30.162.2%'
UNION ALL SELECT 'Cámara', nombre, ip FROM camaras WHERE ip LIKE '%172.30.162.2%'
UNION ALL SELECT 'Access Point', nombre, ip FROM access_points WHERE ip LIKE '%172.30.162.2%';
```

**Ver la configuración actual:**
```sql
SELECT clave, valor FROM configuracion ORDER BY clave;
```

**Ver los administradores registrados:**
```sql
SELECT id, username, nombre, rol, ultimo_login FROM usuarios;
```

## Nota sobre el crecimiento de la tabla `eventos`

Esta tabla nunca se borra sola: va a seguir creciendo mientras el sistema esté corriendo. No afecta el funcionamiento a corto/mediano plazo, pero si en el futuro se vuelve muy grande (millones de filas), valdría la pena archivar o borrar los eventos más antiguos de, por ejemplo, más de 1 año.