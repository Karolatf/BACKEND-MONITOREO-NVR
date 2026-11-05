# 16. Access Points y Equipos de red / Proveedores

Además de los NVRs y las cámaras, el sistema monitorea **por ping** otros equipos de la red del hospital, en dos páginas propias:

| Página | Qué muestra | Ejemplos |
|---|---|---|
| **Access Points** | Los Access Points de cada piso | AP Pasillo Norte, AP Piso 9 |
| **Equipos de red / Proveedores** | Equipos que no son Access Points pero hay que vigilar | TDT (canales), routers de Tigo o TP-Link del cuarto de proveedores |

Las dos páginas las ve **cualquier usuario con sesión**, sin permisos especiales, igual que el dashboard de NVRs. Están en el menú justo debajo de Dashboard.

## Cómo se ven

- Arriba, el resumen: cuántos responden, cuántos están caídos, cuántos hay registrados y en cuántos pisos o ubicaciones.
- Debajo, una sección por **piso o ubicación**, con una tarjeta por equipo: punto de color, nombre, IP, proveedor (si tiene) y cuántas veces se ha caído.
- Colores: verde (responde), amarillo (responde con pérdidas: 2 de 3 pings), rojo (caído), gris (todavía no se ha revisado).
- El botón **Actualizar** hace ping a todos los equipos en ese momento (tarda unos segundos).
- **Al hacer clic en la IP** de una tarjeta se abre la página web del equipo (`http://IP`) en una pestaña nueva, igual que con los NVRs y cámaras. Si el equipo no tiene página web (por ejemplo, algunos equipos de proveedores), el navegador mostrará que no carga: es normal.
- **Avisos en pantalla:** cuando un equipo se cae o se recupera, sale un aviso en la esquina (rojo o verde), y mientras haya alguno caído se muestra una barra roja arriba con sus nombres. Respetan el interruptor *Notificaciones en pantalla* de Mi Perfil.
- **Historial de eventos** al final de cada página: la misma tabla del dashboard de NVRs (búsqueda, fechas, hora, estado, paginación de 100 en 100 y exportación a Excel/PDF), pero solo con los eventos de esa sección.

## Cómo se registran

En **Gestionar Dispositivos → Access Points y equipos de red** (requiere el permiso *Gestionar dispositivos*):

1. **Tipo de equipo:** *Access Point* o *Equipo de red / Proveedor*. Define en cuál de las dos páginas aparece.
2. **Piso o ubicación:** se eligen de la lista de pisos. Para lugares que no son un piso (por ejemplo, el **cuarto de proveedores**), se agregan con **Administrar pisos** como una ubicación más.
3. **Nombre, IP** y, opcionalmente, **proveedor** (Tigo, TP-Link, Claro…).

Desde ahí mismo se pausan (dejan de monitorearse y no aparecen en la página) o se eliminan. Los cambios se ven al instante, sin reiniciar el servidor.

## Cómo se monitorean

- Cada ciclo (el mismo intervalo de `INTERVALO_SEGUNDOS`), el servidor hace **3 pings** a cada equipo con el comando `ping` del sistema, en un ciclo **separado** del de NVRs y cámaras: así un problema en una red no frena el monitoreo de la otra.
- Mismas reglas que las cámaras: **2 chequeos fallidos seguidos = caída**, **2 exitosos = recuperación**.
- Si el equipo de monitoreo perdió la conectividad (lo detecta el ciclo de NVRs), no se marca nada como caído, para no generar alertas falsas.

## Historial y alertas

- Las caídas y recuperaciones se guardan en la misma tabla `eventos` que NVRs y cámaras (con el tipo `access_point` o `equipo_red` y el piso o ubicación). En la web, **cada página muestra solo lo suyo**: el historial de Access Points solo Access Points, el de Equipos de red solo equipos de red, y el del dashboard de NVRs solo NVRs y cámaras. Lo mismo aplica a lo que se exporta a Excel y PDF desde cada página.
- **Telegram:** en horario laboral se avisa de inmediato; fuera de horario, solo si la caída dura más de los minutos configurados para "caída sostenida" (Configuración → Alertas), igual que con las cámaras. El mensaje dice el tipo, el nombre, la ubicación, la IP y el proveedor.

## Requisito para que funcione

El equipo donde corre el servidor debe **alcanzar por ping** a cada equipo. Para comprobarlo, en `cmd`:

```
ping IP-DEL-EQUIPO
```

Si responde ("Respuesta desde…"), el sistema lo podrá monitorear. Si no, puede ser que el equipo bloquee el ping o que no haya ruta a esa red: hay que revisarlo con sistemas.

## Base de datos

Ambos tipos viven en la tabla `access_points`, diferenciados por la columna `categoria` (`access_point` o `equipo_red`), con `proveedor` opcional. Se agregaron con `db/10_schema_equipos_red.sql` (ver doc 4).