# 18. Qué falta por implementar (y por qué no se pudo)

Este documento es honesto: lista lo que **todavía no está terminado** del proyecto y explica **por qué**. En casi todos los casos no es por falta de código, sino porque dependen de otras personas o de permisos que yo no tengo (sistemas, el ingeniero, o la validación física en los equipos). Así, quien lea el repo entiende en qué punto quedó y qué falta para cerrarlo.

> Lo que **sí** quedó listo y funcionando se puede ver en los docs 1 al 17. Esto es solo lo pendiente.

---

## Resumen rápido (checklist)

| # | Pendiente | ¿Está el código? | ¿De quién/qué depende? |
|---|---|---|---|
| 1 | Arranque automático a prueba de reinicios | Parcial | De permisos de administrador / sistemas |
| 2 | Acceso desde otras máquinas de la red | Sí | De sistemas (separación de VLAN) |
| 3 | Dominio `monitoreocctv.hic.local` + Nginx | Nginx instalado | De sistemas (DNS, VLAN) y de la presentación |
| 4 | Monitoreo de Access Points y Equipos de red | Sí (las pantallas ya están) | De que el ingeniero pase las IPs |
| 5 | Validación física de los NVRs | No aplica (es revisión) | De otra persona, equipo por equipo |
| 6 | Resolver los duplicados reales del cluster UCI | No aplica | Depende del punto 5 |
| 7 | Presentación final del proyecto | — | Del equipo de ingenieros/jefes |

---

## 1. Arranque automático a prueba de reinicios

**Qué falta:** que el servidor del PC arranque **siempre**, incluso si el equipo se reinicia solo por una actualización y nadie inicia sesión.

**Por qué no se pudo cerrar del todo:** hoy el arranque usa un acceso directo en la carpeta de Inicio de Windows (opción B del doc 9), porque la cuenta del PC **no tiene permisos de administrador** para crear una tarea programada (sale "Acceso denegado"). El problema es que la carpeta de Inicio solo se dispara cuando **alguien inicia sesión**; si el PC se reinicia y queda en la pantalla de login, el servidor no arranca hasta que alguien entre.

**Qué haría falta:** que sistemas le dé permisos para crear la tarea programada, o que configure el PC para iniciar sesión automáticamente, o montar el servidor como un **servicio de Windows** (con una herramienta tipo NSSM) para que no dependa de que alguien inicie sesión. Lo mismo aplica si el PC entra en **suspensión**: mientras está suspendido no corre nada, y eso no se arregla con código (ver la sección final del doc 9).

## 2. Acceso desde otras máquinas de la red

**Qué falta:** que cualquier PC o TV de la sala de monitoreo pueda abrir el dashboard entrando a la IP del servidor.

**Por qué no se pudo:** la red de las cámaras (`172.30.29.x`) está **separada por VLAN** de la red del WiFi del hospital. El servidor sí escucha en todas las interfaces (el código está bien), pero el tráfico entre esas dos redes está bloqueado a nivel de infraestructura. Es un tema de **sistemas**, no de programación. El ingeniero sí pudo conectarse cuando estuvo en la misma red.

**Qué haría falta:** que sistemas abra el paso entre las VLAN (o ubique el servidor en una red que todos alcancen) y que se permita el puerto 3000 en el firewall de Windows.

## 3. Dominio + Nginx

**Qué falta:** que todos entren por una dirección bonita (`http://monitoreocctv.hic.local`) en vez de `http://IP-del-PC:3000`.

**Por qué no se pudo:** Nginx ya está instalado en `C:\nginx`, pero falta configurar el DNS del hospital (o el archivo `hosts` con permisos de administrador) y resolver primero lo de la VLAN. Además, el **Ing. Gerson decidió que esto va al final**, después de presentar el proyecto a los otros ingenieros/jefes y que aprueben el ingreso a los servidores oficiales del hospital. Para esa presentación el sistema debe estar funcionando al 100%.

## 4. Monitoreo de Access Points y Equipos de red

**Qué falta:** monitorear por ping los Access Points y los equipos de red/proveedores del hospital (como los routers del "cuarto de proveedores").

**Por qué no se pudo terminar:** las dos pantallas **ya están construidas** (monitoreo por ping, historial, filtros, avisos), pero **me faltan las IPs**. El ingeniero todavía no me pasó el archivo con las direcciones de los Access Points. Por ahora solo está registrado el equipo **TDT** (`172.30.9.21`, Piso 9), que es un equipo de red, no un Access Point.

**Qué haría falta:** que el ingeniero me entregue la lista de IPs de los APs para cargarlas.

## 5. Validación física de los NVRs

**Qué falta:** entrar uno por uno a cada NVR (con sus credenciales) y confirmar que las cámaras y las IPs registradas en el sistema coinciden exactamente con lo que tiene cada NVR por dentro.

**Por qué no se pudo:** es una revisión manual, equipo por equipo, que por tiempo la hace **otra persona**. Los NVR son de marcas distintas (Hikvision, Dahua y otra), cada uno con su usuario y contraseña.

## 6. Duplicados reales del cluster UCI

**Qué falta:** decidir qué pasa con las cámaras que aparecen en dos NVR a la vez.

**El contexto:** en la limpieza de diciembre dejé el software **espejo de los NVRs reales**. Quité todos los duplicados que eran errores (cámaras con nombre genérico metidas en un NVR equivocado) y el duplicado exacto que estaba dos veces en el mismo NVR. Pero quedan **22 casos** que **existen igual en los NVRs de verdad**: son las cámaras del cluster UCI que están registradas tanto en el NVR individual (UCI 2, UCI 3) como en el combinado (UCI 1/2, UCI 3/4), más 6 cruces en los que la misma cámara está en dos NVR distintos (Física/Paciente).

**Por qué no se pueden tocar todavía:** decidir si se quedan los NVR combinados o los individuales es una decisión de **topología** que hay que validar físicamente en los NVRs (depende del punto 5). Una vez se defina en los equipos, lo reflejo en el software.

## 7. Presentación final

**Qué falta:** presentar el proyecto a los ingenieros/jefes del hospital para que aprueben pasarlo a los servidores oficiales.

**Por qué no se pudo:** depende de agenda y aprobación de ellos. El sistema ya está funcional para esa presentación.

---
