# 5. Usuarios y login

Solo pueden entrar a la web las personas que tengan un usuario creado en la tabla `usuarios` de la base de datos. Las contraseñas nunca se guardan en texto plano — se guardan "hasheadas" (encriptadas de forma irreversible) con bcrypt.

## Roles

| Rol | Para quién | Qué puede hacer |
|---|---|---|
| `superadmin` | El responsable del sistema (Ing. Gerson) | Todo, incluida la Gestión de Usuarios. Solo existe uno y se crea por consola |
| `analista` | Personal que opera el monitoreo | Lo que le asignen los permisos que el súper admin le marque |
| `visualizacion` | La cuenta del TV de la sala de monitoreo | Ver el dashboard. No se cierra por inactividad |

## Crear el súper administrador (solo la primera vez)

La cuenta `superadmin` **no se puede crear desde la web**, a propósito. Se crea por consola, en Git Bash, dentro de `BACKEND`:

```bash
npm run crear-admin
```

Te va a pedir:
1. **Usuario** — lo que va a escribir para entrar
2. **Nombre completo** — se muestra en el header del dashboard
3. **Contraseña** (mínimo 8 caracteres) — se muestra en pantalla mientras la escribes, y también al final para que la verifiques. Asegúrate de que nadie más esté mirando la pantalla en ese momento.
4. **Confirmar contraseña**

## Crear, editar, desactivar o eliminar usuarios

Todo se hace desde la web, en **Menú → Gestión de Usuarios** (solo la ve el súper administrador):

- **Crear usuario:** se elige el rol (`analista` o `visualizacion`) y los permisos. La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.
- **Editar:** nombre, usuario, rol y permisos. Para cambiar el nombre de usuario hay que desbloquear el campo primero.
- **Cambiar contraseña:** el súper admin le puede poner una contraseña nueva a cualquier usuario (con doble confirmación).
- **Desactivar / activar:** para vacaciones o licencias. Es reversible y no borra nada; la persona simplemente no puede entrar mientras esté desactivada.
- **Eliminar:** borra el usuario por completo. Es para alguien que ya no trabaja en el hospital y **no se puede deshacer**.

Por seguridad, la cuenta `superadmin` nunca se puede editar, desactivar ni eliminar desde la web, y no se puede crear un segundo súper admin desde ahí.

## Si alguien olvidó su contraseña

**Opción 1 — La persona la recupera sola (recomendado):**

1. En la pantalla de login, clic en **"¿Olvidaste tu contraseña?"**
2. Escribe su usuario
3. Le llega un **código de 6 dígitos** al correo personal que tenga registrado en **Mi Perfil → Correo de recuperación**. El código vale **15 minutos**
4. Escribe el código y su contraseña nueva (mismas reglas de fortaleza que al crear un usuario)

Para que esto funcione, la persona debe haber registrado su correo antes en **Mi Perfil → Correo de recuperación** (cada usuario registra el suyo). Si no tiene correo registrado, el login se lo avisa en el momento.

El envío usa la cuenta de Gmail configurada en el `.env` (`GMAIL_USER` y `GMAIL_APP_PASSWORD`, ver doc 8).

**Opción 2 — El súper admin le pone una contraseña nueva:**

En **Gestión de Usuarios**, opción **Cambiar contraseña** sobre ese usuario. Después la persona puede cambiarla por una propia con la Opción 1.

**Si el que olvidó la contraseña es el súper admin y no tiene correo registrado:**

En MySQL Workbench, conectado como `app_user`, se borra la cuenta y se vuelve a crear por consola:

```sql
DELETE FROM usuarios WHERE username = 'el_usuario_superadmin';
```

Y luego `npm run crear-admin` de nuevo.

## Cómo funciona la sesión (para entender comportamientos raros)

- Al iniciar sesión, se genera un token que dura lo que diga `JWT_EXPIRES_IN` en el `.env` (ver doc 8; se recomienda `20m`)
- Mientras la pestaña siga abierta, el token se renueva solo cada 5 minutos, así que no saca a nadie a media jornada
- Si pasan **15 minutos sin mover el mouse ni hacer clic**, la sesión se cierra automáticamente y hay que volver a loguearse. Esto **no aplica** al rol `visualizacion`, para que el TV de monitoreo no se cierre solo
- Si se **cierra la pestaña o el navegador**, hay que volver a loguearse al abrir de nuevo (la sesión no se guarda de forma permanente en el navegador). Por lo mismo, si alguien copia la URL del dashboard y la abre en otro navegador, le aparece el login
- Si se **reinicia el servidor** (git pull, PC reiniciado, corte de luz), las sesiones **siguen abiertas**, siempre que `JWT_SECRET` esté configurado en el `.env` (ver doc 8). Si no está configurado, el servidor usa una clave temporal y **cada reinicio cierra todas las sesiones**
- Para **cerrar a la fuerza todas las sesiones activas** (ej: se sospecha que alguien no autorizado tiene una sesión abierta): cambiar el valor de `JWT_SECRET` en el `.env` y reiniciar el servidor

## Bloqueo por intentos fallidos

Después de **5 intentos fallidos** de login (mismo usuario desde la misma IP), el sistema bloquea ese intento por **10 minutos**, así la contraseña sea correcta en el intento 6. Esto es para evitar ataques de fuerza bruta.

La recuperación de contraseña tiene su **propio contador**, separado del login: alguien bloqueado por fallar el login todavía puede pedir el código de recuperación. Ese flujo también se bloquea 10 minutos después de 5 intentos fallidos (por ejemplo, códigos incorrectos).

Si alguien queda bloqueado por error, reiniciar el servidor limpia los dos bloqueos al instante (los contadores viven en memoria, no en la base de datos).

## Historial de inicios de sesión

Cada login exitoso queda registrado (usuario, IP y fecha). El súper admin lo puede ver en **Mi Perfil → Historial de Inicios de Sesión**.