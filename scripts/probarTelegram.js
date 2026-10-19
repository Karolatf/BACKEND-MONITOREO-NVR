// ── Vista previa y prueba de los mensajes de Telegram ────────────────────────
// Dos usos, desde la carpeta BACKEND:
//
//   node scripts/probarTelegram.js
//       Muestra en la consola cómo se ve cada tipo de mensaje, con datos de
//       ejemplo. NO envía nada y no necesita internet, base de datos ni cámaras:
//       sirve en cualquier equipo (por ejemplo, en la Mac de desarrollo).
//
//   node scripts/probarTelegram.js --enviar
//       Manda UN mensaje de prueba al grupo, para comprobar que TELEGRAM_TOKEN y
//       TELEGRAM_CHAT_ID del .env son correctos. Úsalo en el equipo que hace de
//       servidor, después de poner el token. Dice claramente qué falló si falla.
// ─────────────────────────────────────────────────────────────────────────────
import 'dotenv/config';
import os from 'node:os';
import * as fmt from '../services/mensajesTelegram.js';
import { aTextoPlano, enviarDirecto } from '../services/telegramService.js';

const configurado = Boolean(process.env.TELEGRAM_TOKEN && process.env.TELEGRAM_CHAT_ID);

// ═════════════════════════════════════════════════════════════════════════════
//  --enviar: un mensaje de prueba real
// ═════════════════════════════════════════════════════════════════════════════
if (process.argv.includes('--enviar')) {
  if (!configurado) {
    console.error('No se envió nada: falta TELEGRAM_TOKEN o TELEGRAM_CHAT_ID en el archivo .env de ESTE equipo.');
    console.error('(En la Mac de desarrollo es lo esperado: el token solo va en el equipo servidor.)');
    process.exit(1);
  }
  const ahora = new Date().toLocaleString('es-CO');
  const texto = [
    '🟢 <b>PRUEBA DEL BOT · NVR Monitor HIC</b>',
    'Si ves este mensaje, el TOKEN y el CHAT_ID están bien configurados.',
    `Enviado desde: ${fmt.esc(os.hostname())} · ${fmt.esc(ahora)}`
  ].join('\n');
  try {
    await enviarDirecto(texto);
    console.log('Mensaje de prueba enviado. Revisa el grupo de Telegram.');
  } catch (err) {
    console.error(`No se pudo enviar: ${err.message}`);
    if (/unauthorized/i.test(err.message))   console.error('→ El TOKEN es inválido o fue revocado. Revisa TELEGRAM_TOKEN (en @BotFather: /mybots → tu bot → API Token).');
    else if (/chat not found/i.test(err.message)) console.error('→ El TELEGRAM_CHAT_ID no es correcto, o el bot no fue agregado a ese grupo. Los grupos empiezan por -100...');
    else if (/fetch failed|ENOTFOUND|ETIMEDOUT|ECONNREFUSED/i.test(err.message)) console.error('→ Este equipo no tiene salida a internet hacia Telegram.');
    process.exit(1);
  }
  process.exit(0);
}

// ═════════════════════════════════════════════════════════════════════════════
//  Vista previa de todos los mensajes (datos de ejemplo)
// ═════════════════════════════════════════════════════════════════════════════
const ahora  = Date.now();
const hace   = min => ahora - min * 60000;
const MOE    = { nvrNombre: 'MOE Piso 6', zonaNombre: 'Seguridad Paciente' };
const camara = (nombre, ip, min = 1, extra = {}) => ({ nombre, ip, desde: hace(min), ...extra });

const resumenIncidente = {
  nvrsCaidos: 1, camarasCaidas: 17, total: 18,
  porZona: [{ nombre: 'Seguridad Paciente', total: 15 }, { nombre: 'UCIS', total: 3 }],
  porNvr: new Map([
    [1, { nombre: 'MOE Piso 6',      zonaNombre: 'Seguridad Paciente', nvrCaido: false, camarasCaidas: 12, totalCamaras: 32 }],
    [2, { nombre: 'NVR Paciente 5',  zonaNombre: 'Seguridad Paciente', nvrCaido: false, camarasCaidas: 3,  totalCamaras: 16 }],
    [3, { nombre: 'UCI 2',           zonaNombre: 'UCIS',               nvrCaido: true,  camarasCaidas: 2,  totalCamaras: 8 }]
  ])
};
const url = process.env.DASHBOARD_URL || 'http://172.30.29.170:3000';

const ejemplos = [
  ['Cámaras caídas (varias, de un mismo NVR)', fmt.caidaCamaras({ ...MOE, items: [camara('Hab 601', '172.30.165.217'), camara('Hab 602', '172.30.165.218'), camara('Hab 605', '172.30.165.221')], resumenNvr: { camarasCaidas: 3, totalCamaras: 32 }, ahora })],
  ['Una cámara más del mismo NVR (llegó dentro de la ventana de agrupación)', fmt.caidaCamaras({ ...MOE, items: [camara('Hab 610', '172.30.165.226')], otra: true, resumenNvr: { camarasCaidas: 4, totalCamaras: 32 }, ahora })],
  ['Cámara caída fuera de horario laboral (caída sostenida)', fmt.caidaCamaras({ ...MOE, items: [camara('Hab 601', '172.30.165.217', 4, { sostenida: true })], resumenNvr: { camarasCaidas: 1, totalCamaras: 32 }, ahora })],
  ['NVR caído', fmt.caidaNvrs({ items: [{ nombre: 'MOE Piso 6', ip: '172.30.165.233', zonaNombre: 'Seguridad Paciente', nvrId: 1, desde: hace(1) }], porNvr: new Map([[1, { camarasCaidas: 2, totalCamaras: 32 }]]), ahora })],
  ['Cámaras recuperadas', fmt.recuperacionCamaras({ nvrNombre: 'MOE Piso 6', items: [{ nombre: 'Hab 601', ip: '172.30.165.217', duracionMs: 14 * 60000 }, { nombre: 'Hab 602', ip: '172.30.165.218', duracionMs: 14 * 60000 }], resumenNvr: { camarasCaidas: 0, totalCamaras: 32 } })],
  ['NVR recuperado', fmt.recuperacionNvrs({ items: [{ nombre: 'MOE Piso 6', ip: '172.30.165.233', duracionMs: 8 * 60000 }] })],
  ['Varios NVR afectados a la vez (los que no tienen mensaje propio)', fmt.otrosNvr({ tipo: 'caida', grupos: [{ nvrNombre: 'NVR Paciente 3', zonaNombre: 'Seguridad Paciente', cantidad: 2 }, { nvrNombre: 'UCI 1', zonaNombre: 'UCIS', cantidad: 1 }, { nvrNombre: 'CX 4', zonaNombre: 'CX', cantidad: 1 }] })],
  ['Equipos inestables', fmt.inestables({ items: [{ nombre: 'Hab 601', ip: '172.30.165.217', tipoDispositivo: 'camara', nvrNombre: 'MOE Piso 6' }, { nombre: 'NVR Paciente 5', ip: '172.30.165.237', tipoDispositivo: 'nvr' }] })],
  ['Equipos estabilizados', fmt.estabilizados({ items: [{ nombre: 'Hab 601', ip: '172.30.165.217', tipoDispositivo: 'camara', nvrNombre: 'MOE Piso 6' }] })],
  ['Incidente masivo: inicio', fmt.incidenteInicio({ resumen: resumenIncidente, desde: hace(1), ahora, url })],
  ['Incidente masivo: actualización cada 10 min', fmt.incidenteActualizacion({ resumen: { ...resumenIncidente, camarasCaidas: 13, total: 14 }, totalAnterior: 18, desde: hace(20), ahora, url })],
  ['Incidente masivo: cierre', fmt.incidenteCierre({ resumen: { ...resumenIncidente, total: 2, porNvr: new Map([[1, { nombre: 'MOE Piso 6', nvrCaido: false, camarasCaidas: 2, totalCamaras: 32 }]]) }, pico: 18, desde: hace(35), ahora, url })],
  ['Resumen de la noche (al empezar el horario laboral)', fmt.resumenNocturno({ inestabilidades: 4, caidasSostenidas: ['Hab 601 (172.30.165.217)', 'Hab 602 (172.30.165.218)', 'NVR Paciente 5 (172.30.165.237)'], recuperacionesSostenidas: ['Hab 601 (172.30.165.217)'] })],
  ['Se reanudó la conexión con Telegram', fmt.conexionRestablecida({ omitidos: 5 })]
];

console.log(`\nVista previa de los mensajes del bot (datos de ejemplo, no se envía nada)`);
console.log(`Este equipo: ${configurado ? 'tiene TELEGRAM_TOKEN y TELEGRAM_CHAT_ID (usa --enviar para probar el envío)' : 'SIN token de Telegram (modo desarrollo: no enviaría nada)'}\n`);
ejemplos.forEach(([titulo, texto], i) => {
  console.log(`── ${i + 1}. ${titulo} ${'─'.repeat(Math.max(2, 72 - titulo.length))}`);
  console.log(aTextoPlano(texto).split('\n').map(l => '   ' + l).join('\n'));
  console.log('');
});
