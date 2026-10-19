// ── Servicio de monitoreo de NVRs y cámaras ──────────────────────────────────
import net from 'net';
import { cargarZonasConDispositivos } from './dispositivosService.js';
import { getPool }                    from '../db/conexion.js';
import { enviarAlerta, reintentarPendientes } from './telegramService.js';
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
// Los estados se guardan por ID del dispositivo en la base de datos (no por IP):
// así, si la misma cámara está registrada en dos NVR, cada registro tiene su
// propio estado y se puede renombrar o cambiar de IP un dispositivo sin perder
// su historial de caídas.
const estadosNVR    = new Map(); // id del NVR    → estado
const estadosCamara = new Map(); // id de la cámara → estado

let ultimoEstado        = null;
const eventosPendientes = [];

// Umbral para decidir si un mensaje de Telegram va uno por uno (detalle
// completo) o resumido en un solo mensaje (incidente masivo).
const UMBRAL_TELEGRAM_MASIVO = 10;

// Se compara contra el chequeo anterior para detectar la transición de
// "no laboral" a "laboral" y mandar el resumen de la noche en ese momento.
let eraLaboralAnterior = null;
let resumenNocturno    = crearResumenNocturnoVacio();

function crearResumenNocturnoVacio() {
  return { inestabilidades: 0, caidasSostenidas: [], recuperacionesSostenidas: [] };
}

// ── Crear el estado inicial de un dispositivo ─────────────────────────────────
function estadoInicial(extra = {}) {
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
    exitos: 3, // hasta el primer chequeo se asume que responde (igual que antes)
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
    await Promise.any(urls.map(url => {
      const ctrl = new AbortController();
      const t    = setTimeout(() => ctrl.abort(), 4000);
      return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(t));
    }));
    return true;
  } catch {
    return false; // Promise.any solo lanza si TODAS las URLs fallaron
  }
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
function procesarChequeo(estado, exitos) {
  const esFallo     = exitos <= 1; // 0 o 1 de 3 intentos exitosos → cuenta como fallo real
  const esDegradado = exitos === 2; // 2 de 3 → responde, pero con problemas

  if (esFallo) { estado.fallosConsecutivos++; estado.exitosConsecutivos = 0; }
  else         { estado.exitosConsecutivos++; estado.fallosConsecutivos = 0; }

  let huboCaida = false, huboRecuperacion = false, fueEscaladaLaCaida = false;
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
    estado.enCaida               = false;
    estado.cayoDesde              = null;
    estado.avisoSostenidoEnviado = false;
    huboRecuperacion = true;
    cambioFlapping   = registrarCambioEstado(estado);
  }

  estado.estadoVisual = estado.enCaida ? 'caido' : (esDegradado ? 'degradado' : 'normal');

  return { huboCaida, huboRecuperacion, fueEscaladaLaCaida, ...cambioFlapping };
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
        activo: est.exitos >= 2, enCaida: est.enCaida, numCaidas: est.numCaidas,
        estadoVisual: est.estadoVisual, inestable: est.inestable,
        camaras: nvr.camaras.filter(cam => cam.activo).map(cam => {
          const camEst = estadosCamara.get(cam.id) || estadoInicial();
          return {
            id: cam.id, nombre: cam.nombre, ip: cam.ip,
            activo: camEst.exitos >= 2, enCaida: camEst.enCaida,
            estadoVisual: camEst.estadoVisual, inestable: camEst.inestable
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
// como normal y se revisa de verdad en el siguiente ciclo (igual que antes).
export async function refrescarEstructura() {
  try {
    const zonas = await cargarZonasConDispositivos();
    reconciliarEstados(zonas);
    zonasActuales = zonas;
    if (ultimoEstado === null) return; // todavía no hay primer chequeo que mostrar
    ultimoEstado = construirResultado(zonas);
    getIO()?.emit('estado', ultimoEstado);
  } catch (err) {
    console.error('No se pudo refrescar la estructura de dispositivos:', err.message);
  }
}

// ── Aplicar el resultado de un chequeo a un dispositivo ───────────────────────
// Se usa igual para NVRs y para cámaras. `ctx` describe el dispositivo
// ({ tipoDispositivo, nombre, ip, id, zona, nvrNombre }); `acum` junta los
// avisos de Telegram de este ciclo para mandarlos al final, agrupados.
async function aplicarChequeo(est, exitos, ctx, laboralAhora, acum) {
  est.exitos = exitos;
  const r = procesarChequeo(est, exitos);

  if (r.huboCaida) {
    est.numCaidas++;
    await guardarEvento(ctx, 'caida');
    publicarEvento('caida', ctx);
    enrutarTelegramCaida(est, { ...ctx, fecha: est.fechaCaidaTexto }, laboralAhora, acum.caidas);
  }

  if (r.huboRecuperacion) {
    await guardarEvento(ctx, 'recuperacion');
    publicarEvento('recuperacion', ctx);
    enrutarTelegramRecuperacion(est, { ...ctx, fecha: new Date().toLocaleString('es-CO') }, laboralAhora, r.fueEscaladaLaCaida, acum.recuperados, resumenNocturno);
  }

  procesarFlappingYSostenido(est, r, ctx, laboralAhora, acum.inestables, acum.estabilizados, acum.caidas, resumenNocturno);
}

// Lo que ve el dashboard en tiempo real (mismo formato de siempre)
function publicarEvento(tipo, ctx) {
  const evento = { tipo, tipoDispositivo: ctx.tipoDispositivo, nombre: ctx.nombre, ip: ctx.ip };
  if (ctx.nvrNombre) evento.nvrNombre = ctx.nvrNombre;
  eventosPendientes.push(evento);
  getIO()?.emit('evento', evento);
}

// ── Chequeo completo ──────────────────────────────────────────────────────────
export async function chequearTodo() {
  if (chequeoEnCurso) {
    console.log('Chequeo anterior todavía en curso — se salta este ciclo para no solaparlos.');
    return;
  }
  chequeoEnCurso = true;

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
      console.log(
        `Chequeo omitido: ${porcentajeFallo.toFixed(0)}% de los dispositivos fallaron a la vez. ` +
        `Es más probable que sea el equipo de monitoreo el que perdió conectividad, no la red del ` +
        `hospital — no se actualiza ningún estado ni se envía ninguna alerta este ciclo.`
      );
      return;
    }

    // ── FASE 2: aplicar cada resultado al estado guardado del dispositivo ────
    const acum = { caidas: [], recuperados: [], inestables: [], estabilizados: [] };

    for (const { zona, nvr, camaras } of activos) {
      const est = estadosNVR.get(nvr.id);
      if (!est) continue; // se eliminó mientras se chequeaba

      await aplicarChequeo(
        est, exitosPorIp.get(nvr.ip),
        { tipoDispositivo: 'nvr', nombre: nvr.nombre, ip: nvr.ip, id: nvr.id, zona: zona.clave },
        laboralAhora, acum
      );

      for (const cam of camaras) {
        const camEst = estadosCamara.get(cam.id);
        if (!camEst) continue;
        await aplicarChequeo(
          camEst, exitosPorIp.get(cam.ip),
          { tipoDispositivo: 'camara', nombre: cam.nombre, ip: cam.ip, id: cam.id, zona: zona.clave, nvrNombre: nvr.nombre },
          laboralAhora, acum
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

    // Al pasar de horario no laboral a laboral, mandar el resumen de la noche
    if (eraLaboralAnterior === false && laboralAhora === true) {
      await enviarResumenNocturno();
    }
    eraLaboralAnterior = laboralAhora;

    // Avisar por Telegram: individual si son pocos, resumido si es un incidente masivo
    await enviarGrupoTelegram(acum.caidas,      'caida');
    await enviarGrupoTelegram(acum.recuperados, 'recuperacion');
    await enviarAvisosInestabilidad(acum.inestables, acum.estabilizados);

  } catch (err) {
    console.error('Error inesperado durante el chequeo:', err.message);
  } finally {
    chequeoEnCurso = false; // SIEMPRE se libera el candado, incluso si algo falló
  }
}

// ── Decidir si una caída se notifica ahora, se guarda para "sostenido", o se suprime ──
function enrutarTelegramCaida(estado, datos, laboralAhora, telegramCaidas) {
  if (estado.inestable) return; // Parpadeando: ya se avisó "está inestable", no se repite cada vez
  if (laboralAhora) telegramCaidas.push(datos);
  // Si NO es laboral: no se notifica de inmediato. Se espera a confirmarla
  // como "sostenida" en procesarFlappingYSostenido, en un chequeo posterior.
}

// ── Decidir si una recuperación se notifica ──────────────────────────────────
function enrutarTelegramRecuperacion(estado, datos, laboralAhora, fueEscaladaLaCaida, telegramRecuperados, resumenNocturno) {
  if (estado.inestable) return; // Parpadeando: se espera al aviso de "se estabilizó"

  if (laboralAhora) {
    telegramRecuperados.push(datos);
  } else if (fueEscaladaLaCaida) {
    // Solo se notifica la recuperación nocturna si la caída sí se había
    // escalado antes (fue sostenida) — si nunca se avisó la caída, avisar
    // la recuperación sería un mensaje huérfano y confuso.
    telegramRecuperados.push(datos);
    resumenNocturno.recuperacionesSostenidas.push(`${datos.nombre} (${datos.ip})`);
  }
}

// ── Avisos de flapping (inestable / se estabilizó) y de caída sostenida nocturna ──
function procesarFlappingYSostenido(estado, resultadoProceso, datos, laboralAhora, telegramInestables, telegramEstabilizados, telegramCaidas, resumenNocturno) {
  if (resultadoProceso.volviendoseInestable) {
    telegramInestables.push(datos);
    if (!laboralAhora) resumenNocturno.inestabilidades++;
  }
  if (resultadoProceso.estabilizandose) {
    telegramEstabilizados.push(datos);
  }

  // Caída sostenida en horario no laboral: revisar en CADA chequeo (no solo
  // el que la detectó) si ya lleva el tiempo mínimo para escalarla.
  if (!laboralAhora && estado.enCaida && !estado.avisoSostenidoEnviado && !estado.inestable) {
    const minutosCaido = (Date.now() - estado.cayoDesde) / 60000;
    if (minutosCaido >= obtenerAlertas().minutosSostenidoNoLaboral) {
      estado.avisoSostenidoEnviado = true;
      telegramCaidas.push({ ...datos, fecha: estado.fechaCaidaTexto });
      resumenNocturno.caidasSostenidas.push(`${datos.nombre} (${datos.ip})`);
    }
  }
}

// ── Mensaje del resumen matutino ──────────────────────────────────────────────
async function enviarResumenNocturno() {
  const { inestabilidades, caidasSostenidas, recuperacionesSostenidas } = resumenNocturno;

  if (inestabilidades === 0 && caidasSostenidas.length === 0) {
    resumenNocturno = crearResumenNocturnoVacio();
    return; // Noche tranquila: ni vale la pena mandar un resumen vacío
  }

  const lineas = ['RESUMEN DE LA NOCHE'];
  if (caidasSostenidas.length > 0) {
    lineas.push(`Caídas reales sostenidas (${caidasSostenidas.length}):`);
    lineas.push(...caidasSostenidas);
    lineas.push(`De esas, ya recuperadas: ${recuperacionesSostenidas.length}`);
  }
  if (inestabilidades > 0) {
    lineas.push(`Dispositivos con inestabilidad breve (parpadeo): ${inestabilidades}`);
  }
  lineas.push('Revisa el historial para el detalle completo.');

  await enviarAlerta(lineas.join('\n'));
  resumenNocturno = crearResumenNocturnoVacio();
}

// ── Avisos individuales de "está inestable" / "se estabilizó" ────────────────
async function enviarAvisosInestabilidad(inestables, estabilizados) {
  inestables    = sinRepetidosPorIp(inestables);
  estabilizados = sinRepetidosPorIp(estabilizados);
  for (const d of inestables) {
    const tipo = d.tipoDispositivo === 'nvr' ? 'NVR' : 'CAMARA';
    await enviarAlerta(`${tipo} INESTABLE\nNombre: ${d.nombre}\nIP: ${d.ip}${d.nvrNombre ? `\nNVR: ${d.nvrNombre}` : ''}\nSe detectaron varios cambios de estado seguidos — se dejan de notificar sus cambios individuales hasta que se estabilice.`);
  }
  for (const d of estabilizados) {
    const tipo = d.tipoDispositivo === 'nvr' ? 'NVR' : 'CAMARA';
    await enviarAlerta(`${tipo} ESTABILIZADO\nNombre: ${d.nombre}\nIP: ${d.ip}${d.nvrNombre ? `\nNVR: ${d.nvrNombre}` : ''}\nVuelve a notificar sus cambios de estado normalmente.`);
  }
}

// ── Un solo aviso por equipo físico ───────────────────────────────────────────
// Una cámara registrada en dos NVR tiene dos estados (uno por registro) y
// genera dos eventos en el historial, pero es UN solo equipo: por Telegram
// debe avisarse una sola vez.
function sinRepetidosPorIp(eventos) {
  const vistos = new Set();
  return eventos.filter(e => {
    const clave = `${e.tipoDispositivo}|${e.ip}`;
    if (vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });
}

// ── Decidir y enviar los avisos de Telegram de un grupo de eventos ───────────
async function enviarGrupoTelegram(eventos, tipo) {
  eventos = sinRepetidosPorIp(eventos);
  if (eventos.length === 0) return;

  const nvrs    = eventos.filter(e => e.tipoDispositivo === 'nvr');
  const camaras = eventos.filter(e => e.tipoDispositivo === 'camara');
  const esMasivo = nvrs.length > UMBRAL_TELEGRAM_MASIVO || camaras.length > UMBRAL_TELEGRAM_MASIVO;

  if (esMasivo) {
    await enviarAlerta(formatearResumenMasivo(tipo, nvrs.length, camaras.length));
    return;
  }

  for (const ev of eventos) {
    await enviarAlerta(formatearEventoIndividual(ev, tipo));
  }
}

// ── Mensaje resumido para incidentes masivos ─────────────────────────────────
function formatearResumenMasivo(tipo, cantidadNVR, cantidadCamaras) {
  const fecha      = new Date().toLocaleString('es-CO');
  const esCaida    = tipo === 'caida';
  const encabezado = esCaida ? 'INCIDENTE MASIVO DETECTADO' : 'RECUPERACION MASIVA';

  const lineas = [];
  if (cantidadNVR > 0) {
    lineas.push(`${cantidadNVR} NVR(s) ${esCaida ? 'caído(s)' : 'recuperado(s)'}`);
  }
  if (cantidadCamaras > 0) {
    lineas.push(`${cantidadCamaras} cámara(s) ${esCaida ? 'caída(s)' : 'recuperada(s)'}`);
  }

  let mensaje = `${encabezado}\n${lineas.join('\n')}\nFecha: ${fecha}`;
  if (esCaida) mensaje += '\nRevisa el dashboard para el detalle completo.';
  return mensaje;
}

// ── Mensaje individual, con el mismo formato de siempre ───────────────────────
function formatearEventoIndividual(ev, tipo) {
  const esNVR   = ev.tipoDispositivo === 'nvr';
  const esCaida = tipo === 'caida';
  const titulo  = esNVR
    ? (esCaida ? 'NVR CAIDO'     : 'NVR RECUPERADO')
    : (esCaida ? 'CAMARA CAIDA'  : 'CAMARA RECUPERADA');

  let mensaje = `${titulo}\nNombre: ${ev.nombre}\nIP: ${ev.ip}`;
  if (!esNVR) mensaje += `\nNVR: ${ev.nvrNombre}`;
  mensaje += `\nFecha: ${ev.fecha}`;
  return mensaje;
}

// ── Historial con filtros ─────────────────────────────────────────────────────
export async function obtenerHistorialFiltrado({ desde, hasta, ip, tipo, tipoDispositivo, hora, limite = 200 } = {}) {
  try {
    let query    = 'SELECT * FROM eventos WHERE 1=1';
    const params = [];

    if (desde) { query += ' AND fecha >= ?'; params.push(desde); }
    if (hasta) { query += ' AND fecha <= ?'; params.push(hasta); }

    if (ip) {
      query += ' AND (ip LIKE ? OR nombre LIKE ?)';
      params.push(`%${ip}%`, `%${ip}%`);
    }

    if (tipo) { query += ' AND tipo = ?'; params.push(tipo); }
    if (tipoDispositivo) { query += ' AND tipo_dispositivo = ?'; params.push(tipoDispositivo); }

    if (hora !== undefined && hora !== null && hora !== '') {
      query += ' AND HOUR(fecha) = ?';
      params.push(parseInt(hora));
    }

    query += ' ORDER BY fecha DESC LIMIT ?';
    params.push(limite);

    const [rows] = await getPool().query(query, params);
    return rows;
  } catch (err) {
    console.error('Error al obtener historial:', err.message);
    return [];
  }
}

// ── Getters para la API ───────────────────────────────────────────────────────
export function getUltimoEstado() { return ultimoEstado; }

export function consumirEventosPendientes() {
  const copia = [...eventosPendientes];
  eventosPendientes.length = 0;
  return copia;
}