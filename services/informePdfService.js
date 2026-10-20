// ── Informe mensual en PDF (Gráficas e Informes) ─────────────────────────────
// Recibe el resultado de informesService.generarInforme() y arma un PDF
// horizontal con la imagen institucional del HIC. Las gráficas se dibujan en
// vectorial con PDFKit (sin librerías de gráficos ni navegador), así que el
// documento sale igual en cualquier equipo y se imprime nítido.
//
//   Página 1 → indicadores del mes, disponibilidad por zona y comparativo
//   Página 2 → caídas por día e inactividad acumulada
//   Página 3+ → ranking de dispositivos y disponibilidad por NVR
import PDFDocument from 'pdfkit';
import { COLOR, NOMBRE_HOSPITAL, obtenerLogo } from './marcaInstitucional.js';

const MARGEN = 40;

// Un color por zona, pensado para papel (fondo blanco)
const COLOR_ZONA = {
  fisica:   '#98183a',
  paciente: '#1d5fd1',
  cx:       '#b7791f',
  ucis:     '#0f766e'
};
const COLOR_RESERVA = ['#98183a', '#1d5fd1', '#b7791f', '#0f766e', '#6b7280'];
const colorZona = (clave, i) => COLOR_ZONA[clave] || COLOR_RESERVA[i % COLOR_RESERVA.length];

// ── Formatos ──────────────────────────────────────────────────────────────────
const fmtPct = v => (v === null || v === undefined) ? '—' : `${v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
const fmtNum = v => (v === null || v === undefined) ? '—' : Number(v).toLocaleString('es-CO');

function fmtHoras(horas) {
  if (horas === null || horas === undefined) return '—';
  const totalMin = Math.round(horas * 60);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m ? `${h.toLocaleString('es-CO')} h ${m} min` : `${h.toLocaleString('es-CO')} h`;
}

function nombreMes(mes) {
  const [anio, num] = mes.split('-').map(Number);
  const texto = new Date(anio, num - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function textoPeriodo(informe) {
  const inicio = new Date(informe.periodo.inicio);
  const fin    = new Date(informe.periodo.fin);
  const f = d => d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' });
  if (informe.periodo.enCurso) return `${f(inicio)} al ${f(fin)} (mes en curso, corte ${fin.toLocaleString('es-CO')})`;
  const ultimo = new Date(fin.getTime() - 1);
  return `${f(inicio)} al ${f(ultimo)}`;
}

// Escala "bonita" para un eje: 0..max redondeado hacia arriba
function maximoEje(valor) {
  if (!valor || valor <= 0) return 1;
  const potencia = 10 ** Math.floor(Math.log10(valor));
  const normal   = valor / potencia;
  const paso     = normal <= 1 ? 1 : normal <= 2 ? 2 : normal <= 5 ? 5 : 10;
  return paso * potencia;
}

// Mínimo del eje de disponibilidad: en un sistema sano casi todo vive por
// encima del 99,9 %, así que un eje de 0 a 100 (o incluso de 95 a 100) dejaría
// todas las barras "llenas" y no se notaría ninguna diferencia. El eje se
// ajusta a la distancia entre el peor valor y el 100 %, con un margen.
const RANGOS_EJE = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
function minimoDisponibilidad(valores) {
  const validos = valores.filter(v => v !== null && v !== undefined);
  if (!validos.length) return 99;
  const distancia = (100 - Math.min(...validos)) * 2.5;
  const rango = RANGOS_EJE.find(r => r >= distancia) ?? 100;
  return Math.max(0, 100 - rango);
}

// Cantidad de decimales que necesita una marca del eje según su separación
const decimalesPaso = paso => paso >= 1 ? 0 : paso >= 0.1 ? 1 : 2;
const fmtEje = (valor, paso) => valor.toLocaleString('es-CO', { minimumFractionDigits: decimalesPaso(paso), maximumFractionDigits: decimalesPaso(paso) });

// Máximo y paso enteros para ejes de conteo (caídas por día)
function ejeEntero(maximo, pasos = 4) {
  const paso = Math.max(1, Math.ceil(maximoEje(maximo / pasos)));
  return { max: paso * pasos, paso };
}

// ═════════════════════════════════════════════════════════════════════════════
//  Piezas de dibujo
// ═════════════════════════════════════════════════════════════════════════════
function encabezadoPrincipal(doc, informe, anchoUtil) {
  const altoLogo  = 50;
  const altoBanda = 75;
  const yBanda    = MARGEN;

  doc.moveTo(MARGEN, yBanda + altoBanda).lineTo(MARGEN + anchoUtil, yBanda + altoBanda)
     .lineWidth(2).strokeColor(COLOR.vino).stroke();

  let xTexto = MARGEN + 10;
  const logo = obtenerLogo();
  if (logo) {
    try {
      doc.image(logo.buffer, MARGEN, yBanda + (altoBanda - altoLogo) / 2, { height: altoLogo });
      xTexto = MARGEN + altoLogo * logo.ratio + 25;
    } catch (err) {
      console.error('No se pudo incrustar el logo en el informe mensual:', err.message);
    }
  }
  const anchoTexto = MARGEN + anchoUtil - xTexto;

  doc.fontSize(16).font('Helvetica-Bold').fillColor(COLOR.vino)
     .text(`Informe Mensual de Disponibilidad — ${nombreMes(informe.mes)}`, xTexto, yBanda + 12, { width: anchoTexto, lineBreak: false });
  doc.fontSize(10).font('Helvetica-Bold').fillColor(COLOR.grisOscuro)
     .text(NOMBRE_HOSPITAL, xTexto, yBanda + 34, { width: anchoTexto, lineBreak: false });
  doc.fontSize(8).font('Helvetica').fillColor(COLOR.grisTexto)
     .text(`Periodo: ${textoPeriodo(informe)}   |   Emisión: ${new Date(informe.generado).toLocaleString('es-CO')}`, xTexto, yBanda + 52, { width: anchoTexto, lineBreak: false });

  return yBanda + altoBanda + 18;
}

function encabezadoSecundario(doc, informe, anchoUtil) {
  doc.fontSize(9).font('Helvetica-Bold').fillColor(COLOR.vino)
     .text(`Informe Mensual de Disponibilidad — ${nombreMes(informe.mes)}`, MARGEN, MARGEN, { width: anchoUtil / 2, lineBreak: false });
  doc.fontSize(8).font('Helvetica').fillColor(COLOR.grisTexto)
     .text(NOMBRE_HOSPITAL, MARGEN, MARGEN, { width: anchoUtil, align: 'right', lineBreak: false });
  doc.moveTo(MARGEN, MARGEN + 16).lineTo(MARGEN + anchoUtil, MARGEN + 16)
     .lineWidth(1).strokeColor(COLOR.vino).stroke();
  return MARGEN + 30;
}

function marco(doc, x, y, w, h, titulo, subtitulo) {
  doc.roundedRect(x, y, w, h, 4).lineWidth(0.6).strokeColor(COLOR.grisBorde).stroke();
  doc.fontSize(10).font('Helvetica-Bold').fillColor(COLOR.vino)
     .text(titulo, x + 14, y + 12, { width: w - 28, lineBreak: false });
  if (subtitulo) {
    doc.fontSize(7.5).font('Helvetica').fillColor(COLOR.grisTexto)
       .text(subtitulo, x + 14, y + 26, { width: w - 28, lineBreak: false });
  }
  return { x: x + 14, y: y + (subtitulo ? 44 : 32), w: w - 28, h: h - (subtitulo ? 56 : 44) };
}

function leyenda(doc, x, y, elementos) {
  let cursor = x;
  doc.fontSize(7.5).font('Helvetica');
  for (const { nombre, color } of elementos) {
    doc.rect(cursor, y + 1, 8, 8).fill(color);
    doc.fillColor(COLOR.grisTexto).text(nombre, cursor + 12, y + 1, { lineBreak: false });
    cursor += 12 + doc.widthOfString(nombre) + 16;
  }
}

function tarjetasKpi(doc, informe, y, anchoUtil) {
  const k = informe.kpis;
  const tarjetas = [
    { etiqueta: 'DISPONIBILIDAD GLOBAL',  valor: fmtPct(k.disponibilidad),         color: COLOR.verde },
    { etiqueta: 'CAÍDAS REGISTRADAS',     valor: fmtNum(k.caidas),                 color: COLOR.rojo },
    { etiqueta: 'INACTIVIDAD (SUMA DE EQUIPOS)', valor: fmtHoras(k.horasInactividad), color: COLOR.ambar },
    { etiqueta: 'DISPOSITIVOS AFECTADOS', valor: `${fmtNum(k.dispositivosAfectados)} de ${fmtNum(k.totalDispositivos)}`, color: COLOR.vino }
  ];
  const gap   = 12;
  const ancho = (anchoUtil - gap * (tarjetas.length - 1)) / tarjetas.length;
  const alto  = 50;

  tarjetas.forEach((t, i) => {
    const x = MARGEN + i * (ancho + gap);
    doc.roundedRect(x, y, ancho, alto, 4).fillColor(COLOR.grisFondo).fill();
    doc.roundedRect(x, y, 4, alto, 2).fillColor(t.color).fill();
    doc.roundedRect(x, y, ancho, alto, 4).lineWidth(0.5).strokeColor(COLOR.grisBorde).stroke();
    doc.fontSize(17).font('Helvetica-Bold').fillColor(t.color)
       .text(t.valor, x + 16, y + 9, { width: ancho - 26, lineBreak: false });
    doc.fontSize(7.5).font('Helvetica-Bold').fillColor(COLOR.grisTexto)
       .text(t.etiqueta, x + 16, y + alto - 16, { width: ancho - 26, lineBreak: false });
  });
  return y + alto;
}

// ── Barras horizontales (una o varias series por categoría) ───────────────────
function barrasHorizontales(doc, area, { categorias, series, min = 0, max = 100, formato = fmtPct }) {
  const anchoEtiqueta = 92;
  const anchoValor    = 58;
  const xBarras  = area.x + anchoEtiqueta;
  const anchoBar = area.w - anchoEtiqueta - anchoValor;
  const altoFila = area.h / categorias.length;
  const grosor   = Math.min(16, (altoFila * 0.62) / series.length);
  const escala   = v => xBarras + Math.max(0, Math.min(1, (v - min) / (max - min))) * anchoBar;

  // Guías verticales
  const pasos = 4;
  const paso  = (max - min) / pasos;
  doc.fontSize(6.5).font('Helvetica').fillColor(COLOR.grisClaro);
  for (let i = 0; i <= pasos; i++) {
    const valor = min + paso * i;
    const x = escala(valor);
    doc.moveTo(x, area.y).lineTo(x, area.y + area.h).lineWidth(0.4).strokeColor(COLOR.grisBorde).stroke();
    doc.fillColor(COLOR.grisClaro).text(`${fmtEje(valor, paso)} %`, x - 20, area.y + area.h + 3, { width: 40, align: 'center', lineBreak: false });
  }

  categorias.forEach((cat, i) => {
    const yFila = area.y + i * altoFila;
    const yBloque = yFila + (altoFila - grosor * series.length) / 2;
    doc.fontSize(8).font('Helvetica-Bold').fillColor(COLOR.grisOscuro)
       .text(cat, area.x, yFila + altoFila / 2 - 4, { width: anchoEtiqueta - 8, lineBreak: false, ellipsis: true });

    series.forEach((serie, s) => {
      const valor = serie.valores[i];
      const yBar  = yBloque + s * grosor;
      if (valor === null || valor === undefined) {
        doc.fontSize(7).font('Helvetica').fillColor(COLOR.grisClaro)
           .text('Sin datos', xBarras + 4, yBar + grosor / 2 - 3.5, { lineBreak: false });
        return;
      }
      const ancho = Math.max(1.5, escala(valor) - xBarras);
      doc.rect(xBarras, yBar + 1, ancho, grosor - 2).fill(serie.color);
      doc.fontSize(7.5).font('Helvetica-Bold').fillColor(COLOR.grisOscuro)
         .text(formato(valor), xBarras + anchoBar + 6, yBar + grosor / 2 - 4, { width: anchoValor - 6, lineBreak: false });
    });
  });
}

// ── Barras verticales apiladas (caídas por día) ───────────────────────────────
function barrasApiladas(doc, area, { etiquetas, series }) {
  const altoEje  = 14;
  const anchoEje = 26;
  const xG = area.x + anchoEje;
  const wG = area.w - anchoEje;
  const hG = area.h - altoEje;
  const totales = etiquetas.map((_, i) => series.reduce((s, serie) => s + serie.valores[i], 0));
  const pasos = 4;
  const { max, paso } = ejeEntero(Math.max(...totales, 1), pasos);
  const escalaY = v => area.y + hG - (v / max) * hG;

  doc.fontSize(6.5).font('Helvetica');
  for (let i = 0; i <= pasos; i++) {
    const valor = paso * i;
    const y = escalaY(valor);
    doc.moveTo(xG, y).lineTo(xG + wG, y).lineWidth(0.4).strokeColor(COLOR.grisBorde).stroke();
    doc.fillColor(COLOR.grisClaro).text(String(valor), area.x, y - 3, { width: anchoEje - 4, align: 'right', lineBreak: false });
  }

  const anchoCol = wG / etiquetas.length;
  const anchoBar = Math.max(2, anchoCol * 0.62);
  etiquetas.forEach((et, i) => {
    let acumulado = 0;
    const x = xG + i * anchoCol + (anchoCol - anchoBar) / 2;
    series.forEach(serie => {
      const valor = serie.valores[i];
      if (valor > 0) {
        const yArriba = escalaY(acumulado + valor);
        const yAbajo  = escalaY(acumulado);
        doc.rect(x, yArriba, anchoBar, yAbajo - yArriba).fill(serie.color);
      }
      acumulado += valor;
    });
    doc.fontSize(6).font('Helvetica').fillColor(COLOR.grisClaro)
       .text(et, xG + i * anchoCol, area.y + hG + 4, { width: anchoCol, align: 'center', lineBreak: false });
  });
}

// ── Líneas (inactividad acumulada por zona) ───────────────────────────────────
function lineas(doc, area, { etiquetas, series }) {
  const altoEje  = 14;
  const anchoEje = 32;
  const xG = area.x + anchoEje;
  const wG = area.w - anchoEje;
  const hG = area.h - altoEje;
  const max = maximoEje(Math.max(...series.flatMap(s => s.valores), 0.01));
  const escalaY = v => area.y + hG - (v / max) * hG;
  const escalaX = i => etiquetas.length > 1 ? xG + (i / (etiquetas.length - 1)) * wG : xG + wG / 2;

  const pasos = 4;
  doc.fontSize(6.5).font('Helvetica');
  for (let i = 0; i <= pasos; i++) {
    const valor = (max * i) / pasos;
    const y = escalaY(valor);
    doc.moveTo(xG, y).lineTo(xG + wG, y).lineWidth(0.4).strokeColor(COLOR.grisBorde).stroke();
    const texto = valor >= 10 || Number.isInteger(valor) ? String(Math.round(valor)) : valor.toFixed(1);
    doc.fillColor(COLOR.grisClaro).text(`${texto} h`, area.x, y - 3, { width: anchoEje - 4, align: 'right', lineBreak: false });
  }

  const cadaCuanto = etiquetas.length > 16 ? 2 : 1;
  etiquetas.forEach((et, i) => {
    if (i % cadaCuanto !== 0 && i !== etiquetas.length - 1) return;
    doc.fontSize(6).font('Helvetica').fillColor(COLOR.grisClaro)
       .text(et, escalaX(i) - 10, area.y + hG + 4, { width: 20, align: 'center', lineBreak: false });
  });

  for (const serie of series) {
    doc.save();
    serie.valores.forEach((v, i) => {
      const x = escalaX(i), y = escalaY(v);
      if (i === 0) doc.moveTo(x, y); else doc.lineTo(x, y);
    });
    doc.lineWidth(1.6).strokeColor(serie.color).stroke();
    doc.restore();
    const ultimo = serie.valores.length - 1;
    if (ultimo >= 0) doc.circle(escalaX(ultimo), escalaY(serie.valores[ultimo]), 2).fill(serie.color);
  }
}

// ── Tabla genérica con paginación ─────────────────────────────────────────────
function tabla(doc, { y, columnas, filas, anchoUtil, alNuevaPagina, yLimite }) {
  const altoFila = 18;
  const anchos   = columnas.map(c => c.ancho * anchoUtil);

  const cabecera = yCab => {
    doc.rect(MARGEN, yCab, anchoUtil, altoFila).fill(COLOR.vino);
    let x = MARGEN;
    doc.fontSize(8).font('Helvetica-Bold').fillColor(COLOR.blanco);
    columnas.forEach((col, i) => {
      doc.text(col.titulo, x + 6, yCab + 5.5, { width: anchos[i] - 12, align: col.alinear || 'left', lineBreak: false });
      x += anchos[i];
    });
    return yCab + altoFila;
  };

  let cursor = cabecera(y);
  filas.forEach((fila, i) => {
    if (cursor + altoFila > yLimite) {
      doc.addPage();
      cursor = cabecera(alNuevaPagina());
    }
    doc.rect(MARGEN, cursor, anchoUtil, altoFila).fill(i % 2 === 0 ? COLOR.blanco : COLOR.grisFondo);
    doc.moveTo(MARGEN, cursor + altoFila).lineTo(MARGEN + anchoUtil, cursor + altoFila)
       .lineWidth(0.4).strokeColor(COLOR.grisBorde).stroke();
    let x = MARGEN;
    columnas.forEach((col, c) => {
      const celda = fila[c];
      const texto = typeof celda === 'object' && celda !== null ? celda.texto : celda;
      const color = typeof celda === 'object' && celda !== null && celda.color ? celda.color : COLOR.grisOscuro;
      const negrita = typeof celda === 'object' && celda !== null && celda.negrita;
      doc.fontSize(8).font(negrita ? 'Helvetica-Bold' : 'Helvetica').fillColor(color)
         .text(String(texto ?? '—'), x + 6, cursor + 5.5, { width: anchos[c] - 12, align: col.alinear || 'left', lineBreak: false, ellipsis: true });
      x += anchos[c];
    });
    cursor += altoFila;
  });
  return cursor;
}

const colorDisponibilidad = v => v === null || v === undefined ? COLOR.grisClaro : v >= 99 ? COLOR.verde : v >= 95 ? COLOR.ambar : COLOR.rojo;

// ═════════════════════════════════════════════════════════════════════════════
//  Documento
// ═════════════════════════════════════════════════════════════════════════════
export function generarPDFInforme(informe) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size:    'A4',
      layout:  'landscape',
      margins: { top: MARGEN, bottom: 20, left: MARGEN, right: MARGEN },
      bufferPages: true,
      info: { Title: `Informe mensual de disponibilidad — ${nombreMes(informe.mes)}`, Author: 'Sistema de Monitoreo NVR — HIC' }
    });

    const trozos = [];
    doc.on('data',  trozo => trozos.push(trozo));
    doc.on('end',   ()    => resolve(Buffer.concat(trozos)));
    doc.on('error', reject);

    try {
      const anchoUtil  = doc.page.width - MARGEN * 2;
      const yPiePagina = doc.page.height - 40;
      const yLimite    = yPiePagina - 18;
      const gap        = 14;

      // ── Página 1: indicadores, disponibilidad por zona y comparativo ──
      let y = encabezadoPrincipal(doc, informe, anchoUtil);
      y = tarjetasKpi(doc, informe, y, anchoUtil) + 16;

      const altoGraficas = yLimite - y;
      const anchoMitad   = (anchoUtil - gap) / 2;
      const categorias   = informe.zonas.map(z => z.nombre);

      const minZonas = minimoDisponibilidad(informe.zonas.map(z => z.disponibilidad));
      const area1 = marco(doc, MARGEN, y, anchoMitad, altoGraficas,
        'Disponibilidad por zona', `Porcentaje del tiempo en que NVRs y cámaras estuvieron en línea (eje desde ${fmtPct(minZonas)})`);
      barrasHorizontales(doc, { ...area1, h: area1.h - 12 }, {
        categorias,
        series: [{ nombre: 'Disponibilidad', color: COLOR.vino, valores: informe.zonas.map(z => z.disponibilidad) }],
        min: minZonas, max: 100
      });

      const comp = informe.comparativo;
      const valoresComp = comp.zonas.flatMap(z => [z.disponibilidadActual, z.disponibilidadAnterior]);
      const minComp = minimoDisponibilidad(valoresComp);
      const subComp = comp.hayDatos
        ? `${nombreMes(informe.mes)} frente a ${nombreMes(comp.mesAnterior)} (eje desde ${fmtPct(minComp)})`
        : `Sin eventos registrados en ${nombreMes(comp.mesAnterior)}: no hay con qué comparar`;
      const x2 = MARGEN + anchoMitad + gap;
      const area2 = marco(doc, x2, y, anchoMitad, altoGraficas, 'Comparativo con el mes anterior', subComp);
      leyenda(doc, area2.x, area2.y, [
        { nombre: nombreMes(comp.mesAnterior), color: COLOR.grisClaro },
        { nombre: nombreMes(informe.mes),      color: COLOR.vino }
      ]);
      barrasHorizontales(doc, { ...area2, y: area2.y + 18, h: area2.h - 30 }, {
        categorias,
        series: [
          { nombre: nombreMes(comp.mesAnterior), color: COLOR.grisClaro, valores: comp.zonas.map(z => z.disponibilidadAnterior) },
          { nombre: nombreMes(informe.mes),      color: COLOR.vino,      valores: comp.zonas.map(z => z.disponibilidadActual) }
        ],
        min: minComp, max: 100
      });

      // ── Página 2: caídas por día e inactividad acumulada ──
      doc.addPage();
      y = encabezadoSecundario(doc, informe, anchoUtil);
      const altoMitad = (yLimite - y - gap) / 2;
      const etiquetasDia = informe.caidasPorDia.map(d => String(Number(d.dia.slice(8))));

      const area3 = marco(doc, MARGEN, y, anchoUtil, altoMitad, 'Caídas por día', 'Cantidad de caídas registradas cada día del mes');
      leyenda(doc, area3.x + area3.w - 150, y + 12, [
        { nombre: 'NVRs',    color: COLOR.vino },
        { nombre: 'Cámaras', color: COLOR.vinoSuave }
      ]);
      barrasApiladas(doc, area3, {
        etiquetas: etiquetasDia,
        series: [
          { nombre: 'NVRs',    color: COLOR.vino,      valores: informe.caidasPorDia.map(d => d.nvr) },
          { nombre: 'Cámaras', color: COLOR.vinoSuave, valores: informe.caidasPorDia.map(d => d.camara) }
        ]
      });

      const y4 = y + altoMitad + gap;
      const area4 = marco(doc, MARGEN, y4, anchoUtil, altoMitad, 'Tiempo de inactividad acumulado', 'Horas acumuladas de equipos caídos a lo largo del mes, por zona');
      const seriesLinea = informe.inactividadAcumulada.series.map((s, i) => ({ nombre: s.nombre, color: colorZona(s.clave, i), valores: s.valores }));
      leyenda(doc, area4.x + area4.w - 380, y4 + 12, seriesLinea.map(s => ({ nombre: s.nombre, color: s.color })));
      lineas(doc, area4, { etiquetas: informe.inactividadAcumulada.dias.map(d => String(Number(d.slice(8)))), series: seriesLinea });

      // ── Página 3+: ranking y disponibilidad por NVR ──
      doc.addPage();
      y = encabezadoSecundario(doc, informe, anchoUtil);
      const nuevaPagina = () => encabezadoSecundario(doc, informe, anchoUtil);

      doc.fontSize(10).font('Helvetica-Bold').fillColor(COLOR.vino)
         .text(`Dispositivos con más caídas (top ${informe.ranking.length || 10})`, MARGEN, y, { lineBreak: false });
      y += 18;

      if (informe.ranking.length === 0) {
        doc.fontSize(8.5).font('Helvetica').fillColor(COLOR.grisTexto)
           .text('No se registraron caídas en este periodo.', MARGEN, y, { lineBreak: false });
        y += 22;
      } else {
        y = tabla(doc, {
          y, anchoUtil, yLimite, alNuevaPagina: nuevaPagina,
          columnas: [
            { titulo: '#',              ancho: 0.04, alinear: 'center' },
            { titulo: 'Dispositivo',    ancho: 0.22 },
            { titulo: 'Tipo',           ancho: 0.08 },
            { titulo: 'Dirección IP',   ancho: 0.13 },
            { titulo: 'NVR',            ancho: 0.17 },
            { titulo: 'Zona',           ancho: 0.15 },
            { titulo: 'Caídas',         ancho: 0.08, alinear: 'right' },
            { titulo: 'Tiempo caído',   ancho: 0.13, alinear: 'right' }
          ],
          filas: informe.ranking.map((r, i) => [
            i + 1, { texto: r.nombre, negrita: true }, r.tipo === 'nvr' ? 'NVR' : 'Cámara', r.ip,
            r.nvrNombre || '—', r.zonaNombre, { texto: fmtNum(r.caidas), color: COLOR.rojo, negrita: true }, fmtHoras(r.horasInactividad)
          ])
        }) + 20;
      }

      if (y + 60 > yLimite) { doc.addPage(); y = nuevaPagina(); }
      doc.fontSize(10).font('Helvetica-Bold').fillColor(COLOR.vino)
         .text('Disponibilidad por NVR', MARGEN, y, { lineBreak: false });
      y += 18;

      const nvrsOrdenados = [...informe.nvrs].sort((a, b) =>
        (a.disponibilidadNvr ?? 101) - (b.disponibilidadNvr ?? 101) || a.nombre.localeCompare(b.nombre));
      y = tabla(doc, {
        y, anchoUtil, yLimite, alNuevaPagina: nuevaPagina,
        columnas: [
          { titulo: 'NVR',                    ancho: 0.20 },
          { titulo: 'Dirección IP',           ancho: 0.13 },
          { titulo: 'Zona',                   ancho: 0.15 },
          { titulo: 'Disponibilidad NVR',     ancho: 0.13, alinear: 'right' },
          { titulo: 'Disp. cámaras (prom.)',  ancho: 0.14, alinear: 'right' },
          { titulo: 'Caídas NVR / cám.',      ancho: 0.12, alinear: 'right' },
          { titulo: 'Tiempo caído',           ancho: 0.13, alinear: 'right' }
        ],
        filas: nvrsOrdenados.map(n => [
          { texto: n.nombre, negrita: true }, n.ip, n.zonaNombre,
          { texto: fmtPct(n.disponibilidadNvr), color: colorDisponibilidad(n.disponibilidadNvr), negrita: true },
          { texto: n.camaras ? fmtPct(n.disponibilidadCamaras) : 'Sin cámaras', color: colorDisponibilidad(n.disponibilidadCamaras) },
          `${fmtNum(n.caidasNvr)} / ${fmtNum(n.caidasCamaras)}`,
          fmtHoras(n.horasInactividad)
        ])
      }) + 16;

      // ── Notas de cálculo ──
      const notas = [
        'Disponibilidad = tiempo en línea / tiempo total del periodo, según las caídas y recuperaciones registradas por el sistema.',
        'Se incluyen los NVRs y cámaras habilitados al momento de generar el informe. Los dispositivos en pausa o eliminados no se cuentan.',
        'Si el servidor de monitoreo estuvo apagado o sin conectividad con los dispositivos, ese tiempo no aparece como caída.'
      ];
      if (y + 50 > yLimite) { doc.addPage(); y = nuevaPagina(); }
      doc.fontSize(8).font('Helvetica-Bold').fillColor(COLOR.grisOscuro).text('Notas de cálculo', MARGEN, y, { lineBreak: false });
      y += 13;
      doc.fontSize(7.5).font('Helvetica').fillColor(COLOR.grisTexto);
      for (const nota of notas) {
        doc.text(`• ${nota}`, MARGEN, y, { width: anchoUtil, lineBreak: false });
        y += 11;
      }

      // ── Pie de página en todas las hojas ──
      const rango = doc.bufferedPageRange();
      for (let i = rango.start; i < rango.start + rango.count; i++) {
        doc.switchToPage(i);
        doc.moveTo(MARGEN, yPiePagina - 10).lineTo(MARGEN + anchoUtil, yPiePagina - 10)
           .lineWidth(1).strokeColor(COLOR.vino).stroke();
        doc.fontSize(8).font('Helvetica').fillColor(COLOR.grisTexto)
           .text('Documento formal generado por Sistema de Monitoreo NVR', MARGEN, yPiePagina, { width: anchoUtil / 2, lineBreak: false });
        doc.fontSize(8).font('Helvetica').fillColor(COLOR.grisTexto)
           .text(`Página ${i - rango.start + 1} de ${rango.count}`, MARGEN, yPiePagina, { width: anchoUtil, align: 'right', lineBreak: false });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}