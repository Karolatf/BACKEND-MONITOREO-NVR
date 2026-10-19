// ── Notificador de Telegram: decide CUÁNDO y CÓMO avisar ─────────────────────
// El monitor le va contando lo que pasa (cayó, se recuperó, está inestable...) y
// al final de cada chequeo llama a cerrarCiclo(). Aquí se decide qué mensajes
// salen, agrupándolos para que lleguen pocos y útiles:
//
//   · La PRIMERA alerta de cada NVR sale al instante (sin esperar).
//   · Lo que llegue después de ese mismo NVR, durante la "ventana de agrupación"
//     (60 s por defecto), espera y sale JUNTO en un solo mensaje.
//   · Una cámara que cae y se recupera antes de avisarse no genera ningún
//     mensaje (ni de caída ni de recuperación): era una falsa alarma.
//   · Si en un mismo chequeo hay muchos NVR afectados, salen los más afectados
//     por separado y el resto se junta en un solo mensaje.
//   · Tope de mensajes por minuto: lo que no cabe se mezcla y sale después.
//   · MODO INCIDENTE: con 15 o más equipos caídos a la vez se manda UN resumen
//     (y otro cada 10 minutos si cambió algo) en vez de un mensaje por equipo,
//     y uno de cierre cuando termina. De noche, el incidente se declara solo si
//     se mantiene el tiempo configurado (igual que las caídas sostenidas).
//
// La redacción está en mensajesTelegram.js y el envío en telegramService.js.
// crearNotificador() recibe sus dependencias (enviar, reloj, configuración) para
// poder probar toda esta lógica con un reloj falso.
// ─────────────────────────────────────────────────────────────────────────────
import * as fmt from './mensajesTelegram.js';
import { enviarMensaje } from './telegramService.js';
import { obtenerAlertas } from './configuracionService.js';

// Protecciones fijas (no se editan desde la web)
export const UMBRAL_INCIDENTE         = 15;              // equipos caídos a la vez (el mismo valor que la barra roja del dashboard)
const ACTUALIZACION_INCIDENTE_MS      = 10 * 60 * 1000;  // resumen mientras dura el incidente
const CICLOS_BAJO_UMBRAL_PARA_CERRAR  = 3;               // chequeos seguidos por debajo del umbral para dar el incidente por terminado
const MAX_MENSAJES_POR_CICLO          = 4;               // NVR con mensaje propio por chequeo; el resto va junto en uno solo
const RECIENTE_PARA_DECIR_MAS_MS      = 10 * 60 * 1000;  // "MÁS cámaras caídas" si hubo un aviso de ese NVR hace poco

const clave = ev => `${ev.tipoDispositivo}|${ev.ip}`; // una cámara en dos NVR es UN equipo: un solo aviso

export function crearNotificador({
  enviar,
  reloj  = () => Date.now(),
  config = obtenerAlertas,
  url    = () => process.env.DASHBOARD_URL || ''
}) {
  const buf = { caidas: new Map(), recuperaciones: new Map(), inestables: new Map(), estabilizados: new Map() };
  const ultimoAviso = new Map();   // "c:<nvr>" | "r:<nvr>" | ... → cuándo salió el último mensaje de ese grupo
  const recientes   = [];          // cuándo salieron los mensajes del último minuto (para el tope)
  const incidenteVacio = () => ({ activo: false, inicio: null, pico: 0, ultimoAviso: 0, ultimoTotal: 0, ciclosBajos: 0, candidatoDesde: null });
  let incidente = incidenteVacio();

  const parametros = () => { const c = config(); return { ventanaMs: c.telegramVentanaSegundos * 1000, tope: c.telegramTopeMensajesMinuto }; };

  // ── Lo que el monitor va contando ───────────────────────────────────────────
  function registrarCaida(ev) {
    const k = clave(ev);
    // Volvió a caer antes de avisar que se había recuperado: quien ya recibió el
    // aviso de la caída sigue viéndolo caído, no hace falta nada más.
    if (buf.recuperaciones.has(k)) { buf.recuperaciones.delete(k); return; }
    if (!buf.caidas.has(k)) buf.caidas.set(k, ev);
  }
  function registrarRecuperacion(ev) {
    const k = clave(ev);
    // Cayó y volvió antes de que se avisara la caída: falsa alarma, no se avisa nada.
    if (buf.caidas.has(k)) { buf.caidas.delete(k); return; }
    if (!buf.recuperaciones.has(k)) buf.recuperaciones.set(k, ev);
  }
  const registrarInestable    = ev => { buf.inestables.set(clave(ev), ev); buf.estabilizados.delete(clave(ev)); };
  const registrarEstabilizado = ev => {
    if (buf.inestables.has(clave(ev))) { buf.inestables.delete(clave(ev)); return; } // nunca llegó a avisarse
    buf.estabilizados.set(clave(ev), ev);
  };

  // ── Tope de mensajes por minuto ─────────────────────────────────────────────
  function hayCupo() {
    const limite = reloj() - 60000;
    while (recientes.length && recientes[0] <= limite) recientes.shift();
    return recientes.length < parametros().tope;
  }
  async function enviarConTope(texto, { prioridad = false } = {}) {
    if (!prioridad && !hayCupo()) return false;   // sin cupo: se queda esperando y se mezcla con lo siguiente
    recientes.push(reloj());
    await enviar(texto);
    return true;
  }

  const enEspera = k => { const t = ultimoAviso.get(k); return t !== undefined && reloj() - t < parametros().ventanaMs; };

  function agruparCamarasPorNvr(eventos) {
    const grupos = new Map();
    for (const ev of eventos) {
      if (!grupos.has(ev.nvrId)) grupos.set(ev.nvrId, { nvrId: ev.nvrId, nvrNombre: ev.nvrNombre, zonaNombre: ev.zonaNombre, items: [] });
      grupos.get(ev.nvrId).items.push(ev);
    }
    return [...grupos.values()];
  }

  // ── Caídas ──────────────────────────────────────────────────────────────────
  async function vaciarCaidas(resumen) {
    const ahora = reloj();

    const nvrs = [...buf.caidas.values()].filter(e => e.tipoDispositivo === 'nvr');
    if (nvrs.length && !enEspera('c:nvrs')) {
      if (await enviarConTope(fmt.caidaNvrs({ items: nvrs, porNvr: resumen.porNvr, ahora }))) {
        nvrs.forEach(e => buf.caidas.delete(clave(e)));
        ultimoAviso.set('c:nvrs', ahora);
      }
    }

    const listos = agruparCamarasPorNvr([...buf.caidas.values()].filter(e => e.tipoDispositivo === 'camara'))
      .filter(g => !enEspera(`c:${g.nvrId}`))
      .sort((a, b) => b.items.length - a.items.length);

    for (const g of listos.slice(0, MAX_MENSAJES_POR_CICLO)) {
      const otra = ahora - (ultimoAviso.get(`c:${g.nvrId}`) ?? -Infinity) < RECIENTE_PARA_DECIR_MAS_MS;
      const texto = fmt.caidaCamaras({ nvrNombre: g.nvrNombre, zonaNombre: g.zonaNombre, items: g.items, otra, resumenNvr: resumen.porNvr.get(g.nvrId), ahora });
      if (!(await enviarConTope(texto))) return;
      g.items.forEach(e => buf.caidas.delete(clave(e)));
      ultimoAviso.set(`c:${g.nvrId}`, ahora);
    }

    const resto = listos.slice(MAX_MENSAJES_POR_CICLO);
    if (resto.length) {
      const texto = fmt.otrosNvr({ tipo: 'caida', grupos: resto.map(g => ({ nvrNombre: g.nvrNombre, zonaNombre: g.zonaNombre, cantidad: g.items.length })) });
      if (await enviarConTope(texto)) {
        resto.forEach(g => { g.items.forEach(e => buf.caidas.delete(clave(e))); ultimoAviso.set(`c:${g.nvrId}`, ahora); });
      }
    }
  }

  // ── Recuperaciones ──────────────────────────────────────────────────────────
  async function vaciarRecuperaciones(resumen) {
    const ahora = reloj();

    const nvrs = [...buf.recuperaciones.values()].filter(e => e.tipoDispositivo === 'nvr');
    if (nvrs.length && !enEspera('r:nvrs')) {
      if (await enviarConTope(fmt.recuperacionNvrs({ items: nvrs }))) {
        nvrs.forEach(e => buf.recuperaciones.delete(clave(e)));
        ultimoAviso.set('r:nvrs', ahora);
      }
    }

    const listos = agruparCamarasPorNvr([...buf.recuperaciones.values()].filter(e => e.tipoDispositivo === 'camara'))
      .filter(g => !enEspera(`r:${g.nvrId}`))
      .sort((a, b) => b.items.length - a.items.length);

    for (const g of listos.slice(0, MAX_MENSAJES_POR_CICLO)) {
      const texto = fmt.recuperacionCamaras({ nvrNombre: g.nvrNombre, items: g.items, resumenNvr: resumen.porNvr.get(g.nvrId) });
      if (!(await enviarConTope(texto))) return;
      g.items.forEach(e => buf.recuperaciones.delete(clave(e)));
      ultimoAviso.set(`r:${g.nvrId}`, ahora);
    }

    const resto = listos.slice(MAX_MENSAJES_POR_CICLO);
    if (resto.length) {
      const texto = fmt.otrosNvr({ tipo: 'recuperacion', grupos: resto.map(g => ({ nvrNombre: g.nvrNombre, zonaNombre: g.zonaNombre, cantidad: g.items.length })) });
      if (await enviarConTope(texto)) {
        resto.forEach(g => { g.items.forEach(e => buf.recuperaciones.delete(clave(e))); ultimoAviso.set(`r:${g.nvrId}`, ahora); });
      }
    }
  }

  // ── Equipos inestables / estabilizados ──────────────────────────────────────
  async function vaciarInestables() {
    const ahora = reloj();
    const ins = [...buf.inestables.values()];
    if (ins.length && !enEspera('i:ins') && await enviarConTope(fmt.inestables({ items: ins }))) {
      buf.inestables.clear(); ultimoAviso.set('i:ins', ahora);
    }
    const est = [...buf.estabilizados.values()];
    if (est.length && !enEspera('i:est') && await enviarConTope(fmt.estabilizados({ items: est }))) {
      buf.estabilizados.clear(); ultimoAviso.set('i:est', ahora);
    }
  }

  // ── Incidente masivo ────────────────────────────────────────────────────────
  // Devuelve true si este chequeo está dentro de un incidente (o lo acaba de
  // cerrar): entonces NO se mandan avisos individuales; los cubre el resumen.
  async function actualizarIncidente(resumen, laboral) {
    const ahora = reloj();

    if (!incidente.activo) {
      if (resumen.total < UMBRAL_INCIDENTE) { incidente.candidatoDesde = null; return false; }
      if (incidente.candidatoDesde === null) incidente.candidatoDesde = ahora;
      // De noche, un corte breve de muchos equipos no es un incidente: debe sostenerse
      if (!laboral && ahora - incidente.candidatoDesde < config().minutosSostenidoNoLaboral * 60000) return false;

      incidente = { ...incidenteVacio(), activo: true, inicio: incidente.candidatoDesde, pico: resumen.total, ultimoAviso: ahora, ultimoTotal: resumen.total };
      await enviarConTope(fmt.incidenteInicio({ resumen, desde: incidente.inicio, ahora, url: url() }), { prioridad: true });
      return true;
    }

    incidente.pico = Math.max(incidente.pico, resumen.total);
    incidente.ciclosBajos = resumen.total >= UMBRAL_INCIDENTE ? 0 : incidente.ciclosBajos + 1;

    if (incidente.ciclosBajos >= CICLOS_BAJO_UMBRAL_PARA_CERRAR) {
      await enviarConTope(fmt.incidenteCierre({ resumen, pico: incidente.pico, desde: incidente.inicio, ahora, url: url() }), { prioridad: true });
      incidente = incidenteVacio();
      return true;
    }

    if (ahora - incidente.ultimoAviso >= ACTUALIZACION_INCIDENTE_MS && resumen.total !== incidente.ultimoTotal) {
      await enviarConTope(fmt.incidenteActualizacion({ resumen, totalAnterior: incidente.ultimoTotal, desde: incidente.inicio, ahora, url: url() }), { prioridad: true });
      incidente.ultimoAviso = ahora;
      incidente.ultimoTotal = resumen.total;
    }
    return true;
  }

  // ── Al final de cada chequeo ────────────────────────────────────────────────
  // resumen: { nvrsCaidos, camarasCaidas, total, porNvr: Map(nvrId → { nombre, zonaNombre,
  //            nvrCaido, camarasCaidas, totalCamaras }), porZona: [{ nombre, total }] }
  async function cerrarCiclo({ laboral, resumen }) {
    const dentroDeIncidente = await actualizarIncidente(resumen, laboral);

    if (dentroDeIncidente) {
      for (const m of Object.values(buf)) m.clear();   // el resumen del incidente ya los cubre
    } else {
      await vaciarCaidas(resumen);
      await vaciarRecuperaciones(resumen);
      await vaciarInestables();
    }

    const limite = reloj() - 3600000;                  // limpieza de registros viejos
    for (const [k, t] of ultimoAviso) if (t < limite) ultimoAviso.delete(k);
  }

  const enviarResumenNocturno = datos => enviarConTope(fmt.resumenNocturno(datos), { prioridad: true });

  // Solo para pruebas y diagnóstico
  const _estado = () => ({
    enEspera: Object.fromEntries(Object.entries(buf).map(([k, m]) => [k, m.size])),
    incidente: { ...incidente },
    mensajesUltimoMinuto: recientes.length
  });

  return { registrarCaida, registrarRecuperacion, registrarInestable, registrarEstabilizado, cerrarCiclo, enviarResumenNocturno, _estado };
}

// La instancia real que usa el monitor
export const notificador = crearNotificador({ enviar: enviarMensaje });
