# 14. Búsqueda global

Barra de búsqueda en el header de **todas las páginas**: busca a la vez en NVRs, cámaras y Access Points por nombre o por IP.

## Cómo se usa

- Escribir al menos **2 caracteres**: nombre (`NVR Física`, `UCI 3`) o IP completa o parcial (`172.30.162.246`, `172.30.162.`).
- Atajos para enfocar la barra desde cualquier parte: **/** o **Ctrl + K** (**⌘ + K** en Mac).
- **↑ / ↓** para moverse, **Enter** para ir al dispositivo, **Esc** para cerrar.
- En pantallas angostas (celular, tablet vertical) la barra se reduce a una lupa que la despliega.

Cada resultado muestra el tipo (NVR, cámara o Access Point), el nombre y la IP con lo escrito resaltado, el contexto (zona, NVR o piso) y el estado actual.

## Qué pasa al elegir un resultado

| Resultado | Qué hace |
|---|---|
| NVR | Va al dashboard, baja hasta su tarjeta y la resalta unos segundos |
| Cámara | Va al dashboard y abre el detalle de su NVR con la cámara resaltada |
| Dispositivo en pausa | No navega: avisa que no se monitorea ni aparece en el dashboard (ver doc 12) |
| Access Point | No navega: todavía no se muestran en el dashboard (pasos 6 y 7) |

Desde otra página, la búsqueda abre el dashboard con la orden en el enlace (`index.html#ir-nvr-12` o `index.html#ir-camara-345-nvr-12`). El dashboard la ejecuta apenas recibe los datos y la quita del enlace, para que no se repita al recargar.

## Orden de los resultados

1. IP exacta
2. IP que empieza con lo escrito
3. Nombre exacto
4. Nombre que empieza con lo escrito
5. Nombre o IP que lo contiene en cualquier parte

A igual relevancia aparecen primero los NVRs, luego las cámaras y luego los Access Points. Se muestran máximo 12; si hay más, la lista lo indica para que se afine la búsqueda.

## Estados que muestra

| Estado | Significado |
|---|---|
| En línea / Degradado / Caído | Resultado del último chequeo, igual que en el dashboard |
| Sin verificar | Todavía no se ha podido chequear (ver doc 7) |
| En pausa | Habilitado = no; no se monitorea (ver doc 12) |
| No monitoreado | Access Points: aún no se monitorean |

## Permisos

Cualquier usuario con sesión puede buscar, porque los resultados solo muestran lo mismo que ya se ve en el dashboard (nombre, IP, zona y estado). No expone datos de configuración ni permite modificar nada.

## Dónde vive esto en el código

**Backend**
- `routes/busqueda.routes.js`: `GET /api/busqueda?q=texto` (solo exige sesión).
- `controllers/busquedaController.js`: respuesta de la API (400 si el texto es muy corto o muy largo).
- `services/busquedaService.js`: consulta, orden y estado de cada resultado.

**Frontend**
- `js/busqueda.js`: crea la barra dentro del `<header>` de cada página y maneja teclado, resultados y navegación.
- `css/busqueda.css`: estilos de la barra, la lista y el resaltado de la tarjeta.
- `js/app.js`: función `irADispositivo`, que baja hasta la tarjeta o abre el detalle del NVR.
- Cada página carga `css/busqueda.css` y `js/busqueda.js` (después de `js/menu.js`).

Para agregar la barra a una página nueva, basta con incluir esos dos archivos: la barra se inserta sola entre el título y el usuario del header.