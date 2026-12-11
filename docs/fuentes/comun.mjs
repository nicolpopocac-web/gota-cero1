// Gota-Cero · Piezas comunes de los documentos
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const VERSION = '2.0';
export const FECHA = '11 de diciembre de 2026';
export const EQUIPO = 'Equipo Gota-Cero · CBTis 166';

const GOTA = '<svg viewBox="0 0 24 30"><path d="M12 1.5S2.5 12.5 2.5 19.5a9.5 9.5 0 0 0 19 0C21.5 12.5 12 1.5 12 1.5z"/></svg>';

export function documento({ titulo, tipo, sub, cuerpo, codigo }) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)} · Gota-Cero</title>
<link rel="stylesheet" href="estilo.css"></head><body>
<section class="portada">
  <div class="marca">${GOTA} Gota-Cero</div>
  <div class="tipo">${esc(tipo)}</div>
  <h1>${esc(titulo)}</h1>
  <p class="sub">${sub}</p>
  <div class="datos">
    <div><b>Proyecto</b>Sistema de monitoreo y reducción del consumo de agua</div>
    <div><b>Elaborado por</b>${EQUIPO}</div>
    <div><b>Versión · Fecha</b>${VERSION} · ${FECHA}<br>${esc(codigo)}</div>
  </div>
  <svg class="olas" viewBox="0 0 1440 120" preserveAspectRatio="none"><path fill="rgba(255,255,255,.10)" d="M0 60 C 240 10 480 110 720 60 S 1200 10 1440 60 V120 H0z"/><path fill="rgba(255,255,255,.16)" d="M0 80 C 300 120 540 40 840 80 S 1260 120 1440 70 V120 H0z"/></svg>
</section>
${cuerpo}
</body></html>`;
}

/** Encabezado y pie de página que agrega el navegador al imprimir. */
export const encabezado = titulo => `<div style="font-family:Arial;font-size:7.5pt;color:#7b8794;width:100%;padding:0 18mm;display:flex;justify-content:space-between"><span>Gota-Cero · ${esc(titulo)}</span><span>${EQUIPO}</span></div>`;
export const pie = `<div style="font-family:Arial;font-size:7.5pt;color:#7b8794;width:100%;padding:0 18mm;display:flex;justify-content:space-between"><span>Versión ${VERSION} · ${FECHA}</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;

export const tag = (t, c) => `<span class="tag ${c}">${esc(t)}</span>`;
export const resTag = r => r === 'PASA' ? tag('PASA', 'pasa') : tag('FALLA', 'falla');
