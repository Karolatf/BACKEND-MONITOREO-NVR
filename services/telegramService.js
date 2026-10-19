// ── Servicio de envío a Telegram ──────────────────────────────────────────────
// Este archivo SOLO sabe enviar mensajes. Qué avisar, cuándo y con qué texto lo
// deciden notificadorService.js y mensajesTelegram.js.
//
// Para activar:
//   1. Busca @BotFather en Telegram y escribe /newbot
//   2. Sigue los pasos y copia el TOKEN que te entrega
//   3. Crea un grupo, agrega el bot y obtén el CHAT_ID
//   4. Pega ambos valores en tu archivo .env:
//        TELEGRAM_TOKEN=123456789:ABC-tu-token
//        TELEGRAM_CHAT_ID=-100123456789
//      (opcional) DASHBOARD_URL=http://172.30.29.170:3000
//        → si lo pones, los avisos de incidente incluyen el enlace al dashboard
//
// Sin TOKEN o sin CHAT_ID funciona en "modo desarrollo": en vez de enviar,
// escribe cada mensaje en la consola con el prefijo [Telegram pendiente].
//
// Si no hay internet (o Telegram rechaza el mensaje), el mensaje no se pierde:
// espera en una cola y se reintenta en el siguiente chequeo. La cola tiene un
// tope (MAX_COLA): si la desconexión es larga, los avisos MÁS ANTIGUOS se
// descartan y, al volver la conexión, se manda UN solo mensaje que lo explica,
// en vez de soltar decenas de avisos viejos de golpe.
// ─────────────────────────────────────────────────────────────────────────────
import { conexionRestablecida } from './mensajesTelegram.js';

const MAX_COLA                 = 20;   // avisos que esperan; más allá se descartan los más viejos
const RETRASO_ENTRE_ENVIOS_MS  = 350;  // evita ráfagas que Telegram limitaría (20 mensajes por minuto en un grupo)
const MAX_TEXTO                = 4000; // Telegram acepta hasta 4096 caracteres por mensaje

const cola = [];           // textos que esperan su próximo intento
let omitidos      = 0;     // avisos descartados porque la cola se llenó
let esperarHasta  = 0;     // si Telegram pidió esperar (límite de velocidad), hasta cuándo

// El mismo mensaje sin las etiquetas HTML (para la consola y para el respaldo)
export function aTextoPlano(html) {
  return String(html)
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

// ── Envío real a la API de Telegram (lanza error si falla) ───────────────────
async function enviarATelegram(texto) {
  const token  = process.env.TELEGRAM_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  // Modo desarrollo: no es un error, así que no se encola para reintento
  if (!token || !chatId) {
    console.log(`[Telegram pendiente] ${aTextoPlano(texto).replace(/\n/g, ' | ')}`);
    return;
  }

  // TELEGRAM_API_URL solo se usa para pruebas (apunta a un servidor falso); en producción no se define
  const base = process.env.TELEGRAM_API_URL || 'https://api.telegram.org';
  const llamar = (cuerpo) => fetch(`${base}/bot${token}/sendMessage`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ chat_id: chatId, disable_web_page_preview: true, ...cuerpo })
  });

  let res = await llamar({ text: texto.slice(0, MAX_TEXTO), parse_mode: 'HTML' });

  // Si Telegram no pudo interpretar el formato, se manda igual como texto plano:
  // un aviso con el formato roto es mejor que ningún aviso.
  if (res.status === 400) {
    const data = await res.clone().json().catch(() => ({}));
    if (/parse entities|can't parse/i.test(data.description || '')) {
      res = await llamar({ text: aTextoPlano(texto).slice(0, MAX_TEXTO) });
    }
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.description || `HTTP ${res.status}`);
    err.esperarSegundos = data.parameters?.retry_after;           // 429: Telegram pide esperar
    err.permanente      = res.status >= 400 && res.status < 500 && res.status !== 429; // reintentar no ayuda
    throw err;
  }
}

// ── Enviar un mensaje (lo usa el notificador) ─────────────────────────────────
export async function enviarMensaje(texto) {
  if (cola.length > 0 || Date.now() < esperarHasta) {
    // Ya hay avisos esperando (o Telegram pidió esperar): este va detrás, en orden
    encolar(texto);
    return;
  }
  try {
    await enviarATelegram(texto);
  } catch (err) {
    if (err.permanente) {
      console.error('Telegram rechazó un mensaje y no se reintentará:', err.message);
      return;
    }
    console.error('No se pudo enviar a Telegram, se reintentará en el próximo chequeo:', err.message);
    if (err.esperarSegundos) esperarHasta = Date.now() + err.esperarSegundos * 1000;
    encolar(texto);
  }
}

function encolar(texto) {
  cola.push(texto);
  while (cola.length > MAX_COLA) { cola.shift(); omitidos++; }
}

// ── Reintentar lo que quedó pendiente ─────────────────────────────────────────
// Se llama al inicio de cada chequeo (ver monitorService.chequearTodo). Se prueba
// primero con UN mensaje: si todavía no hay conexión, se deja todo como está y no
// se insiste con el resto (evita decenas de errores iguales en cada chequeo).
export async function reintentarPendientes() {
  if (cola.length === 0 || Date.now() < esperarHasta) return;

  console.log(`Reintentando ${cola.length} mensaje(s) pendiente(s) de Telegram...`);
  try {
    await enviarATelegram(cola[0]);
    cola.shift();
  } catch (err) {
    if (err.permanente) { cola.shift(); return; }
    if (err.esperarSegundos) esperarHasta = Date.now() + err.esperarSegundos * 1000;
    console.error('Sigue fallando el envío a Telegram, se reintentará después:', err.message);
    return;
  }

  // Hay conexión otra vez: si se descartaron avisos, se explica con UN mensaje
  if (omitidos > 0) {
    const n = omitidos; omitidos = 0;
    try { await enviarATelegram(conexionRestablecida({ omitidos: n })); } catch { /* no es crítico */ }
  }

  while (cola.length > 0) {
    await new Promise(r => setTimeout(r, RETRASO_ENTRE_ENVIOS_MS));
    try {
      await enviarATelegram(cola[0]);
      cola.shift();
    } catch (err) {
      if (err.permanente) { cola.shift(); continue; }
      if (err.esperarSegundos) esperarHasta = Date.now() + err.esperarSegundos * 1000;
      return; // se vuelve a intentar en el siguiente chequeo
    }
  }
}

// Envío directo, SIN cola: lanza el error si falla. Lo usa scripts/probarTelegram.js para
// comprobar que el token y el chat_id funcionan (un envío normal no avisaría del fallo).
export async function enviarDirecto(texto) {
  await enviarATelegram(texto);
}

// Para diagnóstico y pruebas
export const estadoCola = () => ({ pendientes: cola.length, omitidos, esperarHasta });
