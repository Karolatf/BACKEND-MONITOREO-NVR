# 13. Gráficas e Informes

Sección del menú lateral con los indicadores mensuales de disponibilidad y caídas de NVRs y cámaras, y el informe mensual en PDF con la imagen institucional del HIC.

## Quién la puede ver

| Permisos del usuario | Ve la sección y las gráficas | Descarga el informe PDF |
|---|---|---|
| Ninguno | No | No |
| Solo `exportar_reportes` | No | No |
| Solo `ver_graficas` | Sí | No (el botón no aparece) |
| `ver_graficas` + `exportar_reportes` | Sí | Sí |
| Súper administrador | Sí | Sí |

- `ver_graficas` ("Ver gráficas y reportes") se asigna desde **Gestión de Usuarios**, en el mismo checklist de permisos.
- `exportar_reportes` es el **mismo** permiso que controla el botón Exportar del dashboard. No hay un permiso de exportación aparte para el informe.
- El backend valida los dos permisos (responde 403); el frontend solo oculta lo que el usuario no puede usar.
- Los permisos viajan dentro de la sesión: si se le da `ver_graficas` a alguien que ya tiene la sesión abierta, debe **cerrar sesión y volver a entrar** para ver la sección.

## Qué muestra

Arriba se elige el mes. Están disponibles desde el primer mes con eventos registrados hasta el mes actual.

**Indicadores del mes**
- **Disponibilidad global:** porcentaje del tiempo en que NVRs y cámaras estuvieron en línea.
- **Caídas registradas:** cantidad de eventos de caída del mes.
- **Inactividad (suma de equipos):** suma del tiempo caído de todos los equipos. Si 3 cámaras estuvieron caídas 1 hora al mismo tiempo, cuenta 3 horas.
- **Dispositivos afectados:** cuántos tuvieron al menos una caída o tiempo caído, sobre el total habilitado.

**Gráficas y tablas**
1. **Disponibilidad por zona:** barras horizontales por zona.
2. **Comparativo con el mes anterior:** disponibilidad por zona de los dos meses. Si el mes anterior no tiene eventos registrados, lo indica en vez de comparar.
3. **Caídas por día:** barras apiladas de NVRs y cámaras.
4. **Tiempo de inactividad acumulado:** una línea por zona que va sumando las horas a lo largo del mes.
5. **Dispositivos con más caídas:** los 10 con más caídas; a igual número, primero el que estuvo más tiempo caído.
6. **Disponibilidad por NVR:** disponibilidad del NVR y promedio de sus cámaras, de menor a mayor.

**Sobre el eje de disponibilidad:** en un sistema sano casi todo está por encima del 99,9 %. Con un eje de 0 a 100 % todas las barras se verían llenas e iguales, así que el eje empieza más cerca del 100 % (el valor exacto se indica debajo del título de cada gráfica).

## Cómo se calcula

- Un dispositivo está **caído** desde su evento de caída hasta su evento de recuperación.
- Si al empezar el mes ya venía caído (su último evento anterior fue una caída), se cuenta desde el primer instante del mes.
- Si sigue caído, se cuenta hasta el final del periodo: fin de mes, o el momento actual si es el mes en curso.
- **Disponibilidad = 1 − (tiempo caído / tiempo total del periodo).** La de una zona es el promedio de todos sus NVRs y cámaras.

## Alcance y limitaciones

- Se incluyen los NVRs y cámaras **habilitados hoy**. Los que están en pausa o fueron eliminados no se cuentan (su historial se conserva en `eventos`).
- Solo se usan eventos con `dispositivo_id`, es decir, los registrados desde que los dispositivos viven en la base de datos.
- El sistema solo sabe lo que registró: si el servidor de monitoreo estuvo apagado o sin conectividad con los dispositivos, ese tiempo **no** aparece como caída.
- Los Access Points no se incluyen todavía (pasos 6 y 7).

Estas mismas notas aparecen al final de la página y del PDF.

## Informe PDF

Botón **Descargar informe PDF** (requiere `exportar_reportes`). Hoja horizontal A4:

- **Página 1:** indicadores, disponibilidad por zona y comparativo.
- **Página 2:** caídas por día e inactividad acumulada.
- **Página 3 en adelante:** ranking, disponibilidad por NVR y notas de cálculo.

Las gráficas se dibujan en vectorial con PDFKit (sin navegador), así que el documento sale igual en cualquier equipo y se imprime nítido. Si el logo `assets/logo-hic.png` falta o está dañado, el PDF se genera sin logo.

## Dónde vive esto en el código

**Backend**
- `config/permisos.js`: permiso `ver_graficas`.
- `routes/informes.routes.js`: rutas y permisos.
- `controllers/informesController.js`: respuestas de la API.
- `services/informesService.js`: todos los cálculos.
- `services/informePdfService.js`: el PDF.
- `services/marcaInstitucional.js`: colores, nombre del hospital y logo del PDF.

**API**

| Ruta | Permisos | Qué devuelve |
|---|---|---|
| `GET /api/informes/meses` | `ver_graficas` | Meses que se pueden consultar |
| `GET /api/informes?mes=AAAA-MM` | `ver_graficas` | Datos de las gráficas de ese mes |
| `GET /api/informes/pdf?mes=AAAA-MM` | `ver_graficas` + `exportar_reportes` | El informe en PDF |

Un mes con formato inválido o que todavía no empieza responde 400.

**Frontend**
- `graficas.html`, `js/graficas.js` y `css/graficas.css`.
- Las gráficas usan **Chart.js 4.4.1**, cargado por CDN en `graficas.html`.
- El enlace del menú está en todas las páginas y `js/menu.js` lo muestra solo con el permiso.