// Gota-Cero · Capturas de pantalla para el manual de usuario
// Uso: node documentacion/herramientas/capturas.mjs http://localhost:8088 documentacion/capturas
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const BASE = (process.argv[2] || 'http://localhost/gota-cero').replace(/\/$/, '');
const DIR = resolve(process.argv[3] || 'documentacion/capturas');
mkdirSync(DIR, { recursive: true });
const dormir = ms => new Promise(r => setTimeout(r, ms));
const nav = await abrirNavegador();
const f = n => join(DIR, n);

async function elemento(sel, archivo, margen = 8) {
  const r = await nav.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({block:'start'}); const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; })()`);
  await dormir(500);
  await nav.send('Page.captureScreenshot', {}).catch(() => { });
  const p = await nav.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: Math.max(0, r.x - margen), y: Math.max(0, r.y - margen), width: r.w + margen * 2, height: r.h + margen * 2, scale: 1 } });
  writeFileSync(archivo, Buffer.from(p.data, 'base64'));
}
async function entrar(correo, pass) {
  await nav.ir(BASE + '/login.php');
  await nav.jsNavega(`document.querySelector('input[name=correo]').value=${JSON.stringify(correo)};document.getElementById('loginPass').value=${JSON.stringify(pass)};document.querySelector('form.login-card').submit();`, 1500);
}
const salir = () => nav.ir(BASE + '/logout.php', 800);
const arriba = () => nav.js('scrollTo(0,0)');

// Foto de ejemplo para el reporte de fuga
await nav.tamano(800, 600);
await nav.ir('data:text/html,' + encodeURIComponent(`<body style="margin:0;background:linear-gradient(#cfd8dc,#90a4ae)"><svg width="800" height="600" viewBox="0 0 800 600">
<rect x="0" y="420" width="800" height="180" fill="#eceff1"/><rect x="80" y="150" width="640" height="70" rx="12" fill="#78909c"/><rect x="360" y="140" width="80" height="90" rx="8" fill="#546e7a"/>
<path d="M400 230 q-18 40 0 60 q18-20 0-60z" fill="#29b6f6"/><path d="M405 320 q-14 30 0 45 q14-15 0-45z" fill="#4fc3f7"/><path d="M398 395 q-12 26 0 38 q12-12 0-38z" fill="#81d4fa"/>
<ellipse cx="400" cy="470" rx="160" ry="22" fill="#81d4fa" opacity=".8"/><text x="40" y="580" font-family="Arial" font-size="22" fill="#455a64">Fuga en tubería · Sanitarios Edificio B</text></svg></body>`), 300);
await nav.captura(f('_foto_fuga.png'));

await nav.tamano(1440, 900);

// 1. Inicio de sesión
await nav.ir(BASE + '/login.php', 1500);
await nav.captura(f('01-login.png'));

// 2. Alumno
await entrar('alumno@gotacero.mx', 'Alumno2026!');
await dormir(1500);
await nav.captura(f('02-alumno-inicio.png'));
await nav.ir(BASE + '/administracion.php', 1000);
await nav.captura(f('03-acceso-bloqueado.png'), { clip: { x: 0, y: 0, width: 1440, height: 420 } });
await nav.ir(BASE + '/reportar_fuga.php', 1000);
await nav.js(`(() => { const q = s => document.querySelector(s);
  q('input[name=ubicacion]').value = 'Sanitarios Edificio B, segundo piso';
  q('input[name=tipo][value=tuberia]').checked = true;
  q('textarea[name=descripcion]').value = 'Sale agua de la tubería debajo del lavabo desde la mañana.';
  q('input[name=prioridad][value=alta]').checked = true; })()`);
await nav.archivo('#inputFoto', f('_foto_fuga.png'));
await nav.js(`document.getElementById('inputFoto').dispatchEvent(new Event('change', {bubbles:true}))`);
await dormir(800);
await elemento('#formFuga', f('04-fuga-formulario.png'));
await nav.jsNavega(`document.getElementById('formFuga').submit()`, 1500);
await arriba(); await dormir(400);
await nav.captura(f('05-fuga-confirmacion.png'));
await nav.ir(BASE + '/recomendaciones.php?mi=1', 1000);
await nav.captura(f('06-recomendaciones.png'));
await salir();
await nav.captura(f('07-login-cuentas-recordadas.png'), { clip: { x: 0, y: 0, width: 1440, height: 900 } });

// 3. Docente
await entrar('docente@gotacero.mx', 'Docente2026!');
await dormir(2000);
await nav.captura(f('08-cuadro-de-mando.png'));
await nav.captura(f('08b-cuadro-de-mando-completo.png'), { completa: true });
await arriba();
await nav.js(`(() => { const i = document.getElementById('trLitros'); i.value = 500; i.dispatchEvent(new Event('input', {bubbles:true})); })()`);
await dormir(300);
await elemento('#panelCisternas', f('09-transferir.png'));
await nav.js(`document.getElementById('trEnviar').click()`);
await dormir(2600);
await elemento('#panelCisternas', f('10-transferencia-hecha.png'));
await nav.ir(BASE + '/registrar_consumo.php', 1000);
const nivel = await nav.js(`+document.querySelector('input[name=id_cisterna]:checked').dataset.nivel`);
await nav.js(`(() => { const s = (n, v) => { const e = document.querySelector(n); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); };
  s('#ini', ${nivel}); s('#fin', ${nivel - 400}); document.querySelector('textarea[name=observaciones]').value = 'Lectura del turno matutino'; })()`);
await dormir(500);
await elemento('#formConsumo', f('11-consumo-formulario.png'));
await nav.jsNavega(`document.getElementById('formConsumo').submit()`, 2500);
await arriba(); await dormir(300);
await nav.captura(f('12-consumo-registrado.png'));
await nav.js(`document.querySelector('[data-tab=tabMovimientos]').scrollIntoView()`);
await elemento('#tabMovimientos', f('13-movimientos-nivel.png'));
await nav.ir(BASE + '/reportar_fuga.php', 1000);
await elemento('.fugas-lista', f('14-fugas-seguimiento.png'));
await nav.ir(BASE + '/index.php', 1200);
await nav.js(`document.getElementById('btnAlertas').click()`);
await dormir(500);
await nav.captura(f('15-alertas.png'), { clip: { x: 0, y: 0, width: 1440, height: 640 } });
await salir();

// 4. Administrador
await entrar('admin@gotacero.mx', 'Admin2026!');
await nav.ir(BASE + '/administracion.php', 1200);
await nav.captura(f('16-admin-permisos.png'));
await elemento('#usuarios', f('17-admin-usuarios.png'));
await elemento('#cisternas', f('18-admin-cisternas.png'));
await elemento('#parametros', f('19-admin-parametros.png'));
await elemento('#respaldos', f('20-admin-respaldos.png'));

// 5. Celular
await nav.tamano(390, 844, true);
await nav.ir(BASE + '/index.php', 2000);
await nav.captura(f('21-celular.png'));
await nav.ir(BASE + '/reportar_fuga.php', 1200);
await nav.captura(f('22-celular-fugas.png'));
await salir();

await nav.cerrar();
console.log('Capturas guardadas en ' + DIR);
