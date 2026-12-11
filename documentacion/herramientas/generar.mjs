// Gota-Cero · Genera los seis documentos PDF a partir de documentacion/fuentes y documentacion/pruebas/resultados
// Uso: node documentacion/herramientas/generar.mjs            (requiere Microsoft Edge o Google Chrome)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { abrirNavegador } from './cdp.mjs';
import { EQUIPO, VERSION, FECHA } from '../fuentes/comun.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');   // carpeta documentacion/
const FUENTES = join(RAIZ, 'fuentes');
const json = n => JSON.parse(readFileSync(join(RAIZ, 'pruebas', 'resultados', n), 'utf8'));
const datos = {
  fun: json('funcionales.json'), funOrig: json('funcionales_version_original.json'),
  seg: json('seguridad.json'), segOrig: json('seguridad_version_original.json'), segXampp: json('seguridad_modo_xampp.json'),
  est: json('estres.json'), previo: json('estres_previo_keepalive15.json'),
};

const DOCS = [
  ['tecnica.mjs', '01_Documentacion_tecnica', 'Documentación técnica'],
  ['instalacion.mjs', '02_Manual_de_instalacion', 'Manual de instalación'],
  ['usuario.mjs', '03_Manual_de_usuario', 'Manual de usuario'],
  ['reporte_funcional.mjs', '04_Reporte_pruebas_funcionales', 'Reporte de pruebas funcionales'],
  ['reporte_estres.mjs', '05_Reporte_pruebas_estres', 'Reporte de pruebas de estrés'],
  ['reporte_seguridad.mjs', '06_Reporte_pruebas_seguridad', 'Reporte de pruebas de seguridad'],
];

const css = s => '"' + s.replace(/["\\]/g, '\\$&') + '"';
const margenes = titulo => `<style>
@page {
  @top-left { content: ${css('Gota-Cero · ' + titulo)}; font: 7.5pt Arial, sans-serif; color: #7b8794; }
  @top-right { content: ${css(EQUIPO)}; font: 7.5pt Arial, sans-serif; color: #7b8794; }
  @bottom-left { content: ${css('Versión ' + VERSION + ' · ' + FECHA)}; font: 7.5pt Arial, sans-serif; color: #7b8794; }
  @bottom-right { content: "Página " counter(page) " de " counter(pages); font: 7.5pt Arial, sans-serif; color: #7b8794; }
}
@page :first { @top-left { content: none } @top-right { content: none } @bottom-left { content: none } @bottom-right { content: none } }
</style></head>`;

const nav = await abrirNavegador({ puerto: 9334 });
try {
  for (const [modulo, salida, titulo] of DOCS) {
    const { default: generar } = await import(pathToFileURL(join(FUENTES, modulo)) + '?v=' + Date.now());
    const html = (typeof generar === 'function' ? generar(datos) : generar).replace('</head>', margenes(titulo));
    const archivoHtml = join(FUENTES, salida + '.html');
    writeFileSync(archivoHtml, html);
    await nav.ir(pathToFileURL(archivoHtml).href, 300);
    await nav.js('document.fonts.ready.then(() => Promise.all([...document.images].map(i => i.complete || new Promise(r => { i.onload = i.onerror = r; }))))');
    await nav.pdf(join(RAIZ, salida + '.pdf'));
    console.log('✔', salida + '.pdf');
  }
} finally { await nav.cerrar(); }
