// ── Servicio de monitoreo de NVRs y cámaras ──────────────────────────────────
import http from 'http';
import net from 'net';
import { cargarZonasConDispositivos } from './dispositivosService.js';
import { getPool }                    from '../db/conexion.js';
import { reintentarPendientes }      from './telegramService.js';
import { notificador }               from './notificadorService.js';
import { getIO }                      from './socketService.js';
import { esHorarioLaboral }           from './horarioService.js';
import { UMBRAL_CORDURA_PORCENTAJE } from '../config/protecciones.js';
import { obtenerAlertas }            from './configuracionService.js';

// ── Estado en memoria ─────────────────────────────────────────────────────────
// enCaida               → si está caído ahora mismo
// numCaidas             → contador histórico de caídas (se muestra en la tarjeta)
// fallosConsecutivos    → chequeos seguidos con resultado "fallo" (2 o más → caída)
// exitosConsecutivos    → chequeos seguidos con resultado "éxito" (2 o más → recuperación)
// estadoVisual          → 'normal' | 'degradado' | 'caido' — lo que se pinta en la web
// cambiosEstado         → timestamps de los últimos cambios de enCaida (detecta flapping)
// inestable             → true si está parpadeando demasiado (se deja de notificar cada cambio)
// cayoDesde             → cuándo empezó la caída actual (para el aviso "sostenido" nocturno)
// fechaCaidaTexto       → fecha legible de esa misma caída (para el mensaje, aunque se avise después)
// avisoSostenidoEnviado → evita reenviar el mismo aviso de "caída sostenida" en cada chequeo
// exitos                → de 3 intentos, cuántos respondieron en el último chequeo
// verificado            → si ya se le hizo al menos un chequeo real desde que arrancó
//                         el servidor (o desde que se agregó). Mientras sea false, el
//                         dashboard lo muestra como "Sin verificar", nunca como activo.
// Los estados se guardan por ID del dispositivo en la base de datos (no por IP):
// así, si la misma cámara está registrada en dos NVR, cada registro tiene su
// propio estado y se puede renombrar o cambiar de IP un dispositivo sin perder
// su historial de caídas.
const estadosNVR    = new Map(); // id del NVR    → estado
const estadosCamara = new Map(); // id de la cámara → estado

let ultimoEstado        = null;
const eventosPendientes = [];

// ── Estado general del monitoreo ──────────────────────────────────────────────
// Le dice al dashboard en qué situación está el motor de monitoreo, para que
// nunca muestre datos que parezcan actuales cuando no lo son:
//   'iniciando'        → el servidor ya atiende, pero el primer chequeo sigue en curso
//   'activo'           → el último chequeo terminó bien; los estados son reales
//   'sin_conectividad' → el chequeo de cordura descartó el último ciclo (el equipo de
//                        monitoreo no alcanza los dispositivos): lo que se ve es el
//                        último estado conocido, no el actual
//   'desactivado'      → MONITOREO_ACTIVO=false en el .env (modo desarrollo)
// ultimoChequeoCompleto → fecha (ISO) del último ciclo que sí actualizó estados.
let estadoMonitoreo = { fase: 'iniciando', ultimoChequeoCompleto: null };

function cambiarFase(fase) {
  if (estadoMonitoreo.fase === fase) return;
  estadoMonitoreo = { ...estadoMonitoreo, fase };
  getIO()?.emit('monitoreo', estadoMonitoreo);
}

// Se compara contra el chequeo anterior para detectar la transición de
// "no laboral" a "laboral" y mandar el resumen de la noche en ese momento.
let eraLaboralAnterior = null;
let resumenNocturno    = crearResumenNocturnoVacio();

function crearResumenNocturnoVacio() {
  return { inestabilidades: 0, caidasSostenidas: [], recuperacionesSostenidas: [] };
}

// ── Crear el estado inicial de un dispositivo ─────────────────────────────────
export function estadoInicial(extra = {}) {
  return {
    enCaida: false,
    numCaidas: 0,
    fallosConsecutivos: 0,
    exitosConsecutivos: 0,
    estadoVisual: 'normal',
    cambiosEstado: [],
    inestable: false,
    cayoDesde: null,
    fechaCaidaTexto: null,
    avisoSostenidoEnviado: false,
    caidaNotificada: false, // ¿ya se le avisó a Telegram que está caído? (si no, tampoco se avisa su recuperación)
    exitos: 3,         // solo se usa después del primer chequeo real (ver vistaDispositivo)
    verificado: false, // hasta el primer chequeo real, el dashboard lo muestra "Sin verificar"
    ...extra
  };
}

// ── Foto de los dispositivos tomada de la base de datos ───────────────────────
// zonas → NVRs → cámaras, tal como están ahora. Se vuelve a leer en CADA ciclo
// de chequeo: por eso un dispositivo agregado, editado o eliminado desde la
// web empieza a monitorearse (o se deja de monitorear) sin reiniciar el servidor.
let zonasActuales = [];

// Crea el estado de los dispositivos nuevos y descarta el de los que ya no
// existen. Los que siguen existiendo conservan su estado, aunque se les haya
// cambiado el nombre o la IP.
function reconciliarEstados(zonas) {
  const idsNvr = new Set();
  const idsCam = new Set();
  for (const zona of zonas) {
    for (const nvr of zona.nvrs) {
      idsNvr.add(nvr.id);
      if (!estadosNVR.has(nvr.id)) estadosNVR.set(nvr.id, estadoInicial());
      for (const cam of nvr.camaras) {
        idsCam.add(cam.id);
        if (!estadosCamara.has(cam.id)) estadosCamara.set(cam.id, estadoInicial());
      }
    }
  }
  for (const id of [...estadosNVR.keys()])    if (!idsNvr.has(id)) estadosNVR.delete(id);
  for (const id of [...estadosCamara.keys()]) if (!idsCam.has(id)) estadosCamara.delete(id);
}

// ── Inicializar estados ───────────────────────────────────────────────────────
export async function inicializarEstados() {
  zonasActuales = await cargarZonasConDispositivos();
  reconciliarEstados(zonasActuales);
}

// ── Sincronizar estados desde BD al arrancar ──────────────────────────────────
// Si el servidor se reinicia, lo que estaba caído (su último evento fue una
// caída) sigue marcado como caído, en vez de aparecer sano hasta el siguiente
// chequeo. También se restaura CUÁNDO empezó la caída, y se marca el aviso de
// "caída sostenida" como ya enviado para no repetirlo tras cada reinicio.
function marcarComoCaido(estado, fecha) {
  if (!estado) return;
  const momento = new Date(fecha);
  estado.enCaida               = true;
  estado.estadoVisual          = 'caido';
  estado.cayoDesde             = momento.getTime();
  estado.fechaCaidaTexto       = momento.toLocaleString('es-CO');
  estado.avisoSostenidoEnviado = true;
  estado.caidaNotificada       = true;
}

export async function sincronizarEstadosDesdeDB() {
  try {
    // Eventos guardados por esta versión: llevan el ID del dispositivo.
    // Se toma el ÚLTIMO evento de cada dispositivo (MAX(id), no MAX(fecha):
    // dos eventos en el mismo segundo no dejan duda de cuál fue el último).
    const [porId] = await getPool().query(`
      SELECT e.tipo_dispositivo, e.dispositivo_id, e.fecha
        FROM eventos e
        JOIN (SELECT MAX(id) AS max_id FROM eventos
               WHERE dispositivo_id IS NOT NULL
               GROUP BY tipo_dispositivo, dispositivo_id) u ON u.max_id = e.id
       WHERE e.tipo = 'caida'
    `);
    for (const fila of porId) {
      if (fila.tipo_dispositivo === 'nvr')    marcarComoCaido(estadosNVR.get(fila.dispositivo_id), fila.fecha);
      if (fila.tipo_dispositivo === 'camara') marcarComoCaido(estadosCamara.get(fila.dispositivo_id), fila.fecha);
    }

    // Eventos antiguos, de antes de que los dispositivos vivieran en la base de
    // datos (sin ID): se emparejan por IP.
    const [porIp] = await getPool().query(`
      SELECT e.tipo_dispositivo, e.ip, e.fecha
        FROM eventos e
        JOIN (SELECT MAX(id) AS max_id FROM eventos
               WHERE dispositivo_id IS NULL
               GROUP BY tipo_dispositivo, ip) u ON u.max_id = e.id
       WHERE e.tipo = 'caida'
    `);
    if (porIp.length > 0) {
      for (const zona of zonasActuales) {
        for (const nvr of zona.nvrs) {
          for (const fila of porIp) {
            if (fila.tipo_dispositivo === 'nvr' && fila.ip === nvr.ip) marcarComoCaido(estadosNVR.get(nvr.id), fila.fecha);
          }
          for (const cam of nvr.camaras) {
            for (const fila of porIp) {
              if (fila.tipo_dispositivo === 'camara' && fila.ip === cam.ip) marcarComoCaido(estadosCamara.get(cam.id), fila.fecha);
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Error al sincronizar estados:', err.message);
  }
}

// ── Verificar si un dispositivo responde por HTTP (un solo intento) ──────────
// Las 3 URLs se prueban EN PARALELO (Promise.any: basta que una responda),
// no una tras otra. Antes se probaban secuencialmente, lo que significaba que
// un dispositivo realmente caído podía tardar hasta 12 segundos en confirmarse
// (3 URLs x 4s de timeout cada una) — con esto, el peor caso baja a 4 segundos,
// y se mantienen abiertas muchas menos conexiones por más tiempo.
async function verificarDispositivo(ip) {
  const urls = [
    `http://${ip}/`,
    `http://${ip}/favicon.ico`,
    `http://${ip}/doc/page/login.asp`
  ];
  try {
    await Promise.any(urls.map(url => peticionHttpResponde(url, 4000)));
    return true;
  } catch {
    return false; // Promise.any solo lanza si TODAS las URLs fallaron
  }
}

// ¿El equipo contesta por HTTP? Cualquier respuesta cuenta (200, 401, 404...):
// lo que importa es que haya alguien del otro lado. Apenas llega la cabecera
// de la respuesta, se cierra la conexión sin descargar el contenido.
//
// Se usa el módulo `http` de Node y NO fetch(): fetch deja el contenido de la
// respuesta "pendiente" mientras nadie lo lee, y con más de mil equipos
// cerrando conexiones a la vez eso disparaba un error interno de Node
// (AssertionError en undici, `assert(!this.paused)`) que tumbaba el servidor
// completo. Con `http` se controla y se cierra cada conexión explícitamente.
function peticionHttpResponde(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    let terminado = false;
    const terminar = (fn, valor) => {
      if (terminado) return;
      terminado = true;
      fn(valor);
    };

    const req = http.get(url, { timeout: timeoutMs, agent: false }, res => {
      res.destroy();            // no hace falta el contenido
      terminar(resolve, true);
    });
    req.on('timeout', () => { req.destroy(); terminar(reject, new Error('timeout')); });
    req.on('error',   err => terminar(reject, err));
  });
}

// ── Verificar con 3 intentos, para medir % de éxito real ──────────────────────
// En vez de confiar en un solo intento (que puede fallar por un parpadeo de
// red de un instante), se hacen 3 intentos en paralelo y se cuentan cuántos
// respondieron. Esto permite distinguir un dispositivo sano (3/3), uno
// degradado (2/3 — responde, pero con problemas) de uno realmente caído
// (0 o 1 de 3).
async function verificarConPorcentaje(ip) {
  const intentos = await Promise.all([
    verificarDispositivo(ip),
    verificarDispositivo(ip),
    verificarDispositivo(ip)
  ]);
  const exitos = intentos.filter(Boolean).length;
  return exitos;
}

// ── Capa 2: confirmar que el SERVICIO DE VIDEO responde, no solo la red ──────
// El chequeo de arriba (HTTP a la interfaz web) puede decir "vivo" aunque el
// video esté colgado — la interfaz web y el servicio de video son procesos
// distintos dentro del mismo equipo, y uno puede caerse sin el otro.
//
// Este chequeo abre una conexión TCP directa a los puertos reales de video:
// 554 (RTSP, estándar en cualquier cámara/NVR IP sin importar la marca),
// 8000 (gestión Hikvision) y 37777 (gestión Dahua). No hace falta saber la
// marca de cada equipo — se prueban los tres en paralelo y basta con que
// uno responda.
//
// Se ejecuta UNA sola vez por dispositivo por ciclo (no 3 veces, como el
// chequeo HTTP): es una capa de confirmación, no de medición de porcentaje,
// y así se evita triplicar la cantidad de conexiones de red abiertas por
// ciclo — justo el tipo de saturación que ya causó problemas antes.
const PUERTOS_VIDEO = [554, 8000, 37777];

function verificarPuertoTCP(ip, puerto, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let resuelto = false;

    const finalizar = (fn, valor) => {
      if (resuelto) return;
      resuelto = true;
      socket.destroy();
      fn(valor);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finalizar(resolve, true));
    socket.once('timeout', () => finalizar(reject, new Error('timeout')));
    socket.once('error',   () => finalizar(reject, new Error('error')));

    socket.connect(puerto, ip);
  });
}

async function verificarServicioVideo(ip) {
  try {
    await Promise.any(PUERTOS_VIDEO.map(puerto => verificarPuertoTCP(ip, puerto)));
    return true;
  } catch {
    return false; // Promise.any solo lanza si LOS TRES puertos fallaron
  }
}

// ── Ejecutar tareas con un límite de concurrencia ─────────────────────────────
// CRÍTICO para evitar saturar la red del propio equipo de monitoreo: sin este
// límite, con 1000+ dispositivos x 3 intentos, se podían llegar a abrir miles
// de conexiones de red AL MISMO TIEMPO — suficiente para saturar cualquier
// red normal y generar lecturas falsas por congestión propia, no por fallas
// reales de los NVRs/cámaras. Con este límite, nunca hay más de
// LIMITE_CONCURRENCIA dispositivos siendo chequeados a la vez, sin importar
// cuántos dispositivos existan en total.
const LIMITE_CONCURRENCIA = 40;

async function conLimiteConcurrencia(items, limite, fn) {
  const resultados = new Array(items.length);
  let indice = 0;

  async function trabajador() {
    while (indice < items.length) {
      const i = indice++;
      resultados[i] = await fn(items[i], i);
    }
  }

  const trabajadores = Array.from({ length: Math.min(limite, items.length) }, trabajador);
  await Promise.all(trabajadores);
  return resultados;
}

// ── Guardar evento en MySQL ───────────────────────────────────────────────────
// Además del nombre y la IP (una "foto" del momento), guarda el ID del
// dispositivo y su zona: sirven para las gráficas y para que el historial
// sobreviva aunque el dispositivo se renombre, cambie de IP o se borre.
async function guardarEvento(ctx, tipo) {
  try {
    await getPool().execute(
      `INSERT INTO eventos (nombre, ip, tipo, tipo_dispositivo, nvr_nombre, dispositivo_id, zona)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [ctx.nombre, ctx.ip, tipo, ctx.tipoDispositivo, ctx.nvrNombre ?? null, ctx.id ?? null, ctx.zona ?? null]
    );
  } catch (err) {
    console.error('Error al guardar evento:', err.message);
  }
}

// ── Registrar un cambio de estado (caída o recuperación) para detectar flapping ─
// Guarda el momento del cambio y descarta los más viejos que la ventana. Si la
// cantidad de cambios recientes supera el umbral, el dispositivo se marca
// "inestable" (deja de notificarse cada parpadeo por Telegram, ver más abajo).
function registrarCambioEstado(estado) {
  const ahora  = Date.now();
  const limite = ahora - obtenerAlertas().ventanaInestableMinutos * 60 * 1000;

  estado.cambiosEstado.push(ahora);
  estado.cambiosEstado = estado.cambiosEstado.filter(t => t > limite);

  const eraInestable = estado.inestable;
  estado.inestable    = estado.cambiosEstado.length >= obtenerAlertas().cambiosInestableUmbral;

  return {
    volviendoseInestable: !eraInestable && estado.inestable,
    estabilizandose:       eraInestable && !estado.inestable
  };
}

// ── Procesar el resultado de un chequeo contra el estado guardado ────────────
// Aplica las reglas de: 2 fallos seguidos → caída, 2 éxitos seguidos →
// recuperación (simétrico), calcula el estado visual de 3 niveles, y detecta
// cambios de flapping. Devuelve qué pasó, para que el llamador decida cómo
// notificarlo (o si hay que notificarlo).
export function procesarChequeo(estado, exitos) {
  const esFallo     = exitos <= 1; // 0 o 1 de 3 intentos exitosos → cuenta como fallo real
  const esDegradado = exitos === 2; // 2 de 3 → responde, pero con problemas

  if (esFallo) { estado.fallosConsecutivos++; estado.exitosConsecutivos = 0; }
  else         { estado.exitosConsecutivos++; estado.fallosConsecutivos = 0; }

  let huboCaida = false, huboRecuperacion = false, fueEscaladaLaCaida = false;
  let duracionCaidaMs = null;
  let cambioFlapping = { volviendoseInestable: false, estabilizandose: false };

  if (estado.fallosConsecutivos === 2 && !estado.enCaida) {
    estado.enCaida               = true;
    estado.cayoDesde              = Date.now();
    estado.fechaCaidaTexto        = new Date().toLocaleString('es-CO');
    estado.avisoSostenidoEnviado = false;
    huboCaida       = true;
    cambioFlapping  = registrarCambioEstado(estado);

  } else if (estado.exitosConsecutivos === 2 && estado.enCaida) {
    fueEscaladaLaCaida = estado.avisoSostenidoEnviado;
    duracionCaidaMs    = estado.cayoDesde ? Date.now() - estado.cayoDesde : null; // se mide ANTES de borrar cayoDesde
    estado.enCaida               = false;
    estado.cayoDesde              = null;
    estado.avisoSostenidoEnviado = false;
    huboRecuperacion = true;
    cambioFlapping   = registrarCambioEstado(estado);
  }

  estado.estadoVisual = estado.enCaida ? 'caido' : (esDegradado ? 'degradado' : 'normal');

  return { huboCaida, huboRecuperacion, fueEscaladaLaCaida, desdeMs: estado.cayoDesde, duracionCaidaMs, ...cambioFlapping };
}

// Evita que dos chequeos corran al mismo tiempo. Si uno se demora más de lo
// normal (ej: por congestión de red), el siguiente NO se apila encima —
// simplemente se salta ese ciclo y espera al próximo. Esto es justo lo que
// evita que el sistema se vuelva más y más inconsistente con el tiempo.
let chequeoEnCurso = false;

// ── Medir UNA IP: HTTP (3 intentos) + servicio de video (capa 2) ──────────────
async function medirIp(ip) {
  const exitosHTTP = await verificarConPorcentaje(ip);

  // Capa 2: si la red ya respondió, confirmar que el servicio de video
  // también. Si la red ya estaba completamente caída (exitosHTTP === 0),
  // no tiene caso gastar otra conexión — ya se sabe que está caído.
  if (exitosHTTP === 0) return 0;
  const videoActivo = await verificarServicioVideo(ip);

  // Red viva pero video colgado: se trata como caída real, no como "normal"
  // ni "degradado" — el propósito del sistema es la cobertura de video, no
  // que responda una página web.
  return videoActivo ? exitosHTTP : 0;
}

// ── Qué se muestra de un dispositivo según lo que realmente se sabe de él ─────
// - Nunca chequeado y sin caída registrada → "sin_verificar" (activo: null). No
//   se pinta en verde por suposición: en un sistema de monitoreo, mostrar
//   "activo" algo que nadie ha comprobado es peor que no mostrar nada.
// - Nunca chequeado, pero su último evento en la base de datos fue una caída
//   (ver sincronizarEstadosDesdeDB) → se muestra caído: es el último estado
//   conocido, y lo que se sabe de él es que se cayó y no se ha recuperado.
// - Ya chequeado → su resultado real, igual que siempre.
function vistaDispositivo(est) {
  if (!est.verificado && !est.enCaida) return { activo: null,  estadoVisual: 'sin_verificar' };
  if (!est.verificado)                 return { activo: false, estadoVisual: 'caido' };
  return { activo: est.exitos >= 2, estadoVisual: est.estadoVisual };
}

// ── Armar lo que se le manda al dashboard ─────────────────────────────────────
// Misma estructura de siempre (zona → lista de NVRs, cada uno con sus
// cámaras), construida a partir de los estados en memoria. Los dispositivos en
// pausa (activo = 0) no aparecen; las cámaras de un NVR en pausa tampoco.
function construirResultado(zonas) {
  const resultado = {};
  for (const zona of zonas) {
    resultado[zona.clave] = zona.nvrs.filter(nvr => nvr.activo).map(nvr => {
      const est = estadosNVR.get(nvr.id) || estadoInicial();
      return {
        id: nvr.id, nombre: nvr.nombre, ip: nvr.ip,
        ...vistaDispositivo(est), enCaida: est.enCaida, numCaidas: est.numCaidas,
        inestable: est.inestable,
        camaras: nvr.camaras.filter(cam => cam.activo).map(cam => {
          const camEst = estadosCamara.get(cam.id) || estadoInicial();
          return {
            id: cam.id, nombre: cam.nombre, ip: cam.ip,
            ...vistaDispositivo(camEst), enCaida: camEst.enCaida,
            inestable: camEst.inestable
          };
        })
      };
    });
  }
  return resultado;
}

// ── Refrescar la estructura sin chequear la red ───────────────────────────────
// Lo llama el controlador cada vez que se agrega, edita o elimina un
// dispositivo desde la web: el dashboard muestra el cambio de inmediato. A
// propósito NO dispara un chequeo de red: así la regla de "2 fallos seguidos"
// conserva su separación normal entre chequeos. Un dispositivo nuevo aparece
// como "Sin verificar" y se revisa de verdad en el siguiente ciclo.
export async function refrescarEstructura() {
  try {
    const zonas = await cargarZonasConDispositivos();
    reconciliarEstados(zonas);
    zonasActuales = zonas;
    if (ultimoEstado === null) return; // el servidor todavía no terminó de arrancar
    ultimoEstado = construirResultado(zonas);
    getIO()?.emit('estado', ultimoEstado);
  } catch (err) {
    console.error('No se pudo refrescar la estructura de dispositivos:', err.message);
  }
}

// ── Aplicar el resultado de un chequeo a un dispositivo ───────────────────────
// Se usa igual para NVRs y para cámaras. `ctx` describe el dispositivo
// ({ tipoDispositivo, nombre, ip, id, zona, nvrNombre, nvrId, nvrIp, zonaNombre }).
// Lo que importa avisar por Telegram se le cuenta al notificador, que decide
// cuándo y cómo mandarlo (agrupado por NVR, con topes: ver notificadorService.js).
async function aplicarChequeo(est, exitos, ctx, laboralAhora) {
  est.exitos     = exitos;
  est.verificado = true;
  const r = procesarChequeo(est, exitos);

  if (r.huboCaida) {
    est.numCaidas++;
    await guardarEvento(ctx, 'caida');
    publicarEvento('caida', ctx);
    // En horario laboral se avisa de inmediato (salvo que esté parpadeando). Fuera
    // de horario se espera a confirmar que es una caída sostenida (más abajo).
    est.caidaNotificada = laboralAhora && !est.inestable;
    if (est.caidaNotificada) notificador.registrarCaida({ ...ctx, desde: r.desdeMs });
  }

  if (r.huboRecuperacion) {
    await guardarEvento(ctx, 'recuperacion');
    publicarEvento('recuperacion', ctx);
    // Solo se avisa la recuperación de lo que SÍ se avisó como caído: una
    // recuperación sin su caída sería un mensaje huérfano y confuso.
    if (est.caidaNotificada && !est.inestable) {
      notificador.registrarRecuperacion({ ...ctx, duracionMs: r.duracionCaidaMs });
      if (!laboralAhora) resumenNocturno.recuperacionesSostenidas.push(`${ctx.nombre} (${ctx.ip})`);
    }
    est.caidaNotificada = false;
  }

  procesarFlappingYSostenido(est, r, ctx, laboralAhora);
}

// Lo que ve el dashboard en tiempo real (mismo formato de siempre)
function publicarEvento(tipo, ctx) {
  const evento = { tipo, tipoDispositivo: ctx.tipoDispositivo, nombre: ctx.nombre, ip: ctx.ip };
  if (ctx.nvrNombre) evento.nvrNombre = ctx.nvrNombre;
  eventosPendientes.push(evento);
  getIO()?.emit('evento', evento);
}

// Ciclos saltados mientras un chequeo largo seguía corriendo. Se avisa una sola
// vez al empezar a saltar y se resume al terminar, en vez de llenar la consola
// con la misma línea cada 20 segundos (pasa, por ejemplo, cuando el equipo no
// alcanza los dispositivos y cada IP espera su timeout completo).
let ciclosSaltados     = 0;
let avisoSaltoMostrado = false;

// ── Verificación inmediata (botón "Actualizar" del dashboard) ─────────────────
// Cualquier usuario puede pedir un chequeo sin esperar al siguiente ciclo.
// Protecciones, para no saturar la red de cámaras si varias personas oprimen
// el botón a la vez:
// - Si ya hay un chequeo corriendo (automático o pedido por otro usuario), no
//   se lanza otro: se espera ese y se avisa cuando termine.
// - Si una verificación pedida terminó hace menos de ESPERA_ENTRE_VERIFICACIONES_MS,
//   no se repite: los datos que hay ya son de hace unos segundos.
// A todos los navegadores se les avisa por WebSocket ('verificacion') cuándo
// empieza y cuándo termina, para que el botón se vea igual en todas partes.
const ESPERA_ENTRE_VERIFICACIONES_MS = 15000;
let verificacion = { enCurso: false, terminoEn: null };

export function getVerificacion() { return verificacion; }

export function solicitarVerificacionInmediata() {
  if (estadoMonitoreo.fase === 'desactivado') return { estado: 'desactivado' };
  if (verificacion.enCurso)                   return { estado: 'en_curso' };

  if (verificacion.terminoEn) {
    const hace = Date.now() - new Date(verificacion.terminoEn).getTime();
    if (hace < ESPERA_ENTRE_VERIFICACIONES_MS) {
      return { estado: 'reciente', segundos: Math.max(1, Math.round(hace / 1000)) };
    }
  }

  verificacion = { ...verificacion, enCurso: true };
  getIO()?.emit('verificacion', verificacion);

  // Si justo hay un chequeo automático en marcha, ese mismo sirve: al
  // terminar (en el finally de chequearTodo) se cierra la verificación.
  if (chequeoEnCurso) return { estado: 'en_curso' };

  chequearTodo().catch(err => console.error('Error en la verificación inmediata:', err.message));
  return { estado: 'iniciado' };
}

function cerrarVerificacionSiCorresponde() {
  if (!verificacion.enCurso) return;
  verificacion = { enCurso: false, terminoEn: new Date().toISOString() };
  getIO()?.emit('verificacion', verificacion);
}

// ── Chequeo completo ──────────────────────────────────────────────────────────
export async function chequearTodo() {
  if (chequeoEnCurso) {
    ciclosSaltados++;
    // Solo se avisa con el monitoreo en marcha normal: ahí un chequeo lento sí
    // es señal de algo (congestión, equipos lentos). Mientras arranca o sin
    // conectividad, es lo esperado y ya hay otros mensajes que lo explican.
    if (ciclosSaltados === 1 && estadoMonitoreo.fase === 'activo') {
      avisoSaltoMostrado = true;
      console.log('Chequeo anterior todavía en curso — se saltarán los ciclos que se crucen con él hasta que termine.');
    }
    return;
  }
  chequeoEnCurso = true;
  const inicioChequeo = Date.now();

  try {
    await reintentarPendientes(); // Primero, reintentar lo que quedó pendiente de Telegram

    // Foto fresca de los dispositivos: lo agregado, editado o eliminado desde
    // la web desde el ciclo anterior ya está aquí.
    const zonas = await cargarZonasConDispositivos();
    reconciliarEstados(zonas);
    zonasActuales = zonas;
    const laboralAhora = esHorarioLaboral();

    // Se monitorean solo los NVRs activos y, de ellos, solo las cámaras activas
    // (pausar un NVR pausa también sus cámaras).
    const activos = [];
    for (const zona of zonas) {
      for (const nvr of zona.nvrs) {
        if (!nvr.activo) continue;
        activos.push({ zona, nvr, camaras: nvr.camaras.filter(cam => cam.activo) });
      }
    }

    // ── FASE 1: medir cada IP DISTINTA una sola vez ─────────────────────────
    // Si una cámara está registrada en dos NVR, su IP se revisa una vez y el
    // resultado se aplica a los dos registros (cada uno con su propio estado).
    // Con un límite de concurrencia: sin importar si hay 40 o 4000
    // dispositivos, nunca se abren más de LIMITE_CONCURRENCIA conexiones a la vez.
    const ips = new Set();
    for (const { nvr, camaras } of activos) {
      ips.add(nvr.ip);
      camaras.forEach(cam => ips.add(cam.ip));
    }
    const listaIps = [...ips];
    const medidas  = await conLimiteConcurrencia(listaIps, LIMITE_CONCURRENCIA, ip => medirIp(ip));
    const exitosPorIp = new Map(listaIps.map((ip, i) => [ip, medidas[i]]));

    // ── Chequeo de cordura ──────────────────────────────────────────────────
    let totalDispositivos = 0, totalFallidos = 0;
    for (const { nvr, camaras } of activos) {
      totalDispositivos++;
      if (exitosPorIp.get(nvr.ip) <= 1) totalFallidos++;
      for (const cam of camaras) {
        totalDispositivos++;
        if (exitosPorIp.get(cam.ip) <= 1) totalFallidos++;
      }
    }
    const porcentajeFallo = totalDispositivos > 0 ? (totalFallidos / totalDispositivos) * 100 : 0;

    if (porcentajeFallo > UMBRAL_CORDURA_PORCENTAJE) {
      // Se avisa en consola solo al ENTRAR en esta situación; mientras siga
      // igual, los ciclos se descartan en silencio y se avisa de nuevo cuando
      // vuelva la conectividad (más abajo).
      if (estadoMonitoreo.fase !== 'sin_conectividad') {
        console.log(
          `Chequeo omitido: ${porcentajeFallo.toFixed(0)}% de los dispositivos fallaron a la vez. ` +
          `Es más probable que sea el equipo de monitoreo el que perdió conectividad, no la red del ` +
          `hospital — no se actualiza ningún estado ni se envía ninguna alerta mientras siga así. ` +
          `Se seguirá intentando en cada ciclo y se avisará aquí cuando se recupere.`
        );
      }
      cambiarFase('sin_conectividad');
      return;
    }

    // ── FASE 2: aplicar cada resultado al estado guardado del dispositivo ────
    for (const { zona, nvr, camaras } of activos) {
      const est = estadosNVR.get(nvr.id);
      if (!est) continue; // se eliminó mientras se chequeaba

      await aplicarChequeo(
        est, exitosPorIp.get(nvr.ip),
        { tipoDispositivo: 'nvr', nombre: nvr.nombre, ip: nvr.ip, id: nvr.id, zona: zona.clave, nvrId: nvr.id, nvrIp: nvr.ip, zonaNombre: zona.nombre },
        laboralAhora
      );

      for (const cam of camaras) {
        const camEst = estadosCamara.get(cam.id);
        if (!camEst) continue;
        await aplicarChequeo(
          camEst, exitosPorIp.get(cam.ip),
          { tipoDispositivo: 'camara', nombre: cam.nombre, ip: cam.ip, id: cam.id, zona: zona.clave, nvrNombre: nvr.nombre, nvrId: nvr.id, nvrIp: nvr.ip, zonaNombre: zona.nombre },
          laboralAhora
        );
      }
    }

    // Se vuelve a leer la estructura para armar el resultado: si alguien agregó
    // o quitó algo mientras corría este ciclo, ya se refleja.
    const zonasFinal = await cargarZonasConDispositivos();
    reconciliarEstados(zonasFinal);
    zonasActuales = zonasFinal;
    ultimoEstado = construirResultado(zonasFinal);
    getIO()?.emit('estado', ultimoEstado); // Empuja el estado a todos los navegadores conectados, al instante

    // Este ciclo sí actualizó estados reales
    const faseAnterior = estadoMonitoreo.fase;
    estadoMonitoreo = { ...estadoMonitoreo, ultimoChequeoCompleto: new Date().toISOString() };
    if (faseAnterior === 'iniciando') {
      console.log(`Monitoreo activo: primer chequeo completado en ${segundosDesde(inicioChequeo)} s.`);
    } else if (faseAnterior === 'sin_conectividad') {
      console.log('Conectividad con los dispositivos restablecida — el monitoreo continúa normalmente.');
    }
    cambiarFase('activo');

    // Al pasar de horario no laboral a laboral, mandar el resumen de la noche
    if (eraLaboralAnterior === false && laboralAhora === true) {
      await enviarResumenNocturno();
    }
    eraLaboralAnterior = laboralAhora;

    // Telegram: el notificador reparte lo que se fue contando en este chequeo
    // (agrupado por NVR, con topes y modo incidente) y lo manda.
    await notificador.cerrarCiclo({ laboral: laboralAhora, resumen: construirResumenParaNotificador(zonasFinal) });

  } catch (err) {
    console.error('Error inesperado durante el chequeo:', err.message);
  } finally {
    chequeoEnCurso = false; // SIEMPRE se libera el candado, incluso si algo falló
    cerrarVerificacionSiCorresponde(); // si alguien pidió "Actualizar", avisarle que ya terminó
    if (avisoSaltoMostrado) {
      console.log(`Chequeo terminado en ${segundosDesde(inicioChequeo)} s — se saltaron ${ciclosSaltados} ciclo(s) mientras corría.`);
    }
    ciclosSaltados     = 0;
    avisoSaltoMostrado = false;
  }
}

function segundosDesde(inicio) {
  return Math.round((Date.now() - inicio) / 1000);
}

// ── Arrancar el monitoreo en segundo plano ────────────────────────────────────
// server.js lo llama DESPUÉS de abrir el puerto: el servidor web nunca depende
// de que la red de dispositivos responda. El primer chequeo empieza de
// inmediato, pero no se espera (sin await): mientras corre, el dashboard ya
// carga y muestra los dispositivos como "Sin verificar". chequearTodo maneja
// sus propios errores; el .catch es solo una red de seguridad adicional.
export function iniciarMonitoreo(intervaloMs) {
  const ejecutar = () => chequearTodo().catch(err => console.error('Error inesperado en el ciclo de monitoreo:', err.message));
  ejecutar();
  setInterval(ejecutar, intervaloMs);
}

// ── Modo desarrollo: monitoreo apagado (MONITOREO_ACTIVO=false) ───────────────
export function marcarMonitoreoDesactivado() {
  cambiarFase('desactivado');
}

// ── Estado inicial para el dashboard, antes del primer chequeo ────────────────
// Se arma con lo que ya se sabe al arrancar (estructura de la base de datos y
// caídas que seguían abiertas), para que el dashboard pueda mostrarse apenas
// el servidor abre el puerto.
export function prepararEstadoInicial() {
  ultimoEstado = construirResultado(zonasActuales);
}

// ── Avisos de parpadeo (inestable / se estabilizó) y de caída sostenida nocturna ──
function procesarFlappingYSostenido(est, r, ctx, laboralAhora) {
  if (r.volviendoseInestable) {
    notificador.registrarInestable(ctx);
    if (!laboralAhora) resumenNocturno.inestabilidades++;
  }
  if (r.estabilizandose) notificador.registrarEstabilizado(ctx);

  // Caída sostenida en horario no laboral: revisar en CADA chequeo (no solo el
  // que la detectó) si ya lleva el tiempo mínimo para avisarla.
  if (!laboralAhora && est.enCaida && !est.avisoSostenidoEnviado && !est.inestable) {
    const minutosCaido = (Date.now() - est.cayoDesde) / 60000;
    if (minutosCaido >= obtenerAlertas().minutosSostenidoNoLaboral) {
      est.avisoSostenidoEnviado = true;
      est.caidaNotificada       = true;
      notificador.registrarCaida({ ...ctx, desde: est.cayoDesde, sostenida: true });
      resumenNocturno.caidasSostenidas.push(`${ctx.nombre} (${ctx.ip})`);
    }
  }
}

// ── Resumen de la noche (al empezar el horario laboral) ───────────────────────
async function enviarResumenNocturno() {
  const datos = resumenNocturno;
  resumenNocturno = crearResumenNocturnoVacio();
  if (datos.inestabilidades === 0 && datos.caidasSostenidas.length === 0) return; // noche tranquila: no vale la pena un resumen vacío
  await notificador.enviarResumenNocturno(datos);
}

// ── Foto de lo caído AHORA, por NVR y por zona (la usa el notificador) ────────
// Para decir "ese NVR tiene 3 de 32 cámaras caídas" y para detectar un incidente
// masivo. Cuenta solo lo que se está monitoreando (lo pausado no cuenta).
function construirResumenParaNotificador(zonas) {
  const porNvr = new Map();
  const porZona = new Map();
  let nvrsCaidos = 0, camarasCaidas = 0;

  for (const zona of zonas) {
    for (const nvr of zona.nvrs) {
      if (!nvr.activo) continue;
      const nvrCaido = !!estadosNVR.get(nvr.id)?.enCaida;
      const camaras  = nvr.camaras.filter(cam => cam.activo);
      const caidas   = camaras.filter(cam => estadosCamara.get(cam.id)?.enCaida).length;

      porNvr.set(nvr.id, { id: nvr.id, nombre: nvr.nombre, ip: nvr.ip, zonaNombre: zona.nombre, nvrCaido, camarasCaidas: caidas, totalCamaras: camaras.length });
      if (nvrCaido) nvrsCaidos++;
      camarasCaidas += caidas;

      const n = (nvrCaido ? 1 : 0) + caidas;
      if (n > 0) porZona.set(zona.nombre, (porZona.get(zona.nombre) || 0) + n);
    }
  }
  return {
    nvrsCaidos, camarasCaidas, total: nvrsCaidos + camarasCaidas, porNvr,
    porZona: [...porZona].map(([nombre, total]) => ({ nombre, total }))
  };
}

// ── Historial con filtros ─────────────────────────────────────────────────────
// Arma el WHERE compartido por la vista paginada y la exportación, para que
// ambas apliquen exactamente los mismos filtros.
function construirFiltroHistorial({ desde, hasta, ip, tipo, tipoDispositivo, hora } = {}) {
  let where    = ' WHERE 1=1';
  const params = [];

  if (desde) { where += ' AND fecha >= ?'; params.push(desde); }
  if (hasta) { where += ' AND fecha <= ?'; params.push(hasta); }

  if (ip) {
    where += ' AND (ip LIKE ? OR nombre LIKE ?)';
    params.push(`%${ip}%`, `%${ip}%`);
  }

  if (tipo) { where += ' AND tipo = ?'; params.push(tipo); }
  // tipoDispositivo puede ser uno ("nvr") o varios separados por coma
  // ("nvr,camara"): así el dashboard de NVRs muestra solo NVRs y cámaras, y las
  // páginas de Access Points y Equipos de red solo lo suyo.
  if (tipoDispositivo) {
    const tipos = String(tipoDispositivo).split(',').map(x => x.trim()).filter(Boolean);
    if (tipos.length === 1) { where += ' AND tipo_dispositivo = ?'; params.push(tipos[0]); }
    else if (tipos.length > 1) { where += ` AND tipo_dispositivo IN (${tipos.map(() => '?').join(', ')})`; params.push(...tipos); }
  }

  if (hora !== undefined && hora !== null && hora !== '') {
    where += ' AND HOUR(fecha) = ?';
    params.push(parseInt(hora));
  }

  return { where, params };
}

// Usado por la exportación (Excel/PDF): todas las filas que cumplen los
// filtros, hasta `limite`.
export async function obtenerHistorialFiltrado({ desde, hasta, ip, tipo, tipoDispositivo, hora, limite = 200 } = {}) {
  try {
    const { where, params } = construirFiltroHistorial({ desde, hasta, ip, tipo, tipoDispositivo, hora });
    const [rows] = await getPool().query(
      `SELECT * FROM eventos${where} ORDER BY fecha DESC LIMIT ?`,
      [...params, limite]
    );
    return rows;
  } catch (err) {
    console.error('Error al obtener historial:', err.message);
    return [];
  }
}

// Usado por la vista del historial: una página de resultados más el total de
// filas que cumplen los filtros (para calcular cuántas páginas hay).
export async function obtenerHistorialPaginado({ desde, hasta, ip, tipo, tipoDispositivo, hora, pagina = 1, porPagina = 100 } = {}) {
  try {
    const { where, params } = construirFiltroHistorial({ desde, hasta, ip, tipo, tipoDispositivo, hora });

    const [[{ total }]] = await getPool().query(
      `SELECT COUNT(*) AS total FROM eventos${where}`,
      params
    );

    const offset = (pagina - 1) * porPagina;
    const [rows] = await getPool().query(
      `SELECT * FROM eventos${where} ORDER BY fecha DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, porPagina, offset]
    );

    return { eventos: rows, total: Number(total) };
  } catch (err) {
    console.error('Error al obtener historial paginado:', err.message);
    return { eventos: [], total: 0 };
  }
}

// ── Getters para la API ───────────────────────────────────────────────────────
export function getUltimoEstado()    { return ultimoEstado; }
export function getEstadoMonitoreo() { return estadoMonitoreo; }

export function consumirEventosPendientes() {
  const copia = [...eventosPendientes];
  eventosPendientes.length = 0;
  return copia;
}