// Gota-Cero · Pruebas de seguridad (basadas en OWASP Top 10)
// Uso:  node documentacion/pruebas/seguridad.mjs http://localhost:8088 [salida.json]
// "PASA" significa que la aplicación resistió el ataque.
import { Cliente, Reporte, USUARIOS, PNG_1PX } from './lib.mjs';

const BASE = process.argv[2] || 'http://localhost/gota-cero';
const SALIDA = process.argv[3] || new URL('./resultados/seguridad.json', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const rep = new Reporte('Pruebas de seguridad', { base: BASE });
const sello = Date.now().toString(36);
const nuevo = () => new Cliente(BASE);
async function como(rol) { const c = nuevo(); await c.loginRol(rol); return c; }
const entro = r => /index\.php$/.test(r.url);

const adm = await como('admin');
const doc = await como('docente');
const alu = await como('alumno');

// ---------- A03 Inyección SQL ----------
await rep.caso('S-01', 'A03 Inyección', 'Inyección SQL en el login para saltarse la contraseña', 'Ningún payload inicia sesión', async () => {
  const payloads = ["' OR '1'='1", "admin@gotacero.mx' -- ", "admin@gotacero.mx'#", '" OR ""="', "' OR 1=1 LIMIT 1 -- "];
  const entraron = [];
  for (const p of payloads) { const r = await nuevo().login(p, "' OR '1'='1"); if (entro(r)) entraron.push(p); }
  return { ok: entraron.length === 0, obtenido: entraron.length ? 'Entró con: ' + entraron.join(' | ') : `${payloads.length} payloads rechazados` };
});

await rep.caso('S-02', 'A03 Inyección', 'Inyección SQL ciega por tiempo (SLEEP) en el login', 'La respuesta no se retrasa (< 2.5 s)', async () => {
  const c = nuevo(); const csrf = await c.csrf();
  const t0 = performance.now(); await c.post('login.php', { csrf, correo: "x' OR SLEEP(3) -- ", contrasena: 'x' });
  const ms = performance.now() - t0;
  return { ok: ms < 2500, obtenido: `${Math.round(ms)} ms` };
});

await rep.caso('S-03', 'A03 Inyección', 'Inyección SQL en el buscador de fugas (?q=)', 'Sin errores SQL y sin devolver todos los registros', async () => {
  const r = await alu.get("reportar_fuga.php?q=" + encodeURIComponent("' OR 1=1 -- "));
  const n = (r.texto.match(/<span class="folio">/g) || []).length;
  return { ok: r.status === 200 && !/SQLSTATE|syntax/i.test(r.texto) && n === 0, obtenido: `HTTP ${r.status}, ${n} resultados, error SQL: ${/SQLSTATE/i.test(r.texto)}` };
});

await rep.caso('S-04', 'A03 Inyección', 'Inyección SQL en parámetros numéricos y filtros', 'Valores convertidos a entero o rechazados por lista blanca', async () => {
  const r1 = await doc.get('registrar_consumo.php?c=' + encodeURIComponent('1 OR 1=1'));
  const r2 = await alu.get('recomendaciones.php?cat=' + encodeURIComponent("cultura' OR '1'='1"));
  const csrf = await doc.csrf('index.php');
  const r3 = await doc.post('api/transferir.php', { csrf, litros: '10', origen: '1 OR 1=1', destino: "2; DROP TABLE cisterna" });
  const ok = r1.status === 200 && r2.status === 200 && r3.status === 422 && ![r1, r2, r3].some(r => /SQLSTATE/.test(r.texto));
  return { ok, obtenido: `consumo HTTP ${r1.status}, recomendaciones HTTP ${r2.status}, API HTTP ${r3.status}` };
});

// ---------- A03 XSS ----------
const XSS = '"><script>alert(1)</script><img src=x onerror=alert(2)>';
const crudo = t => t.includes('<script>alert(1)</script>') || t.includes('<img src=x onerror=alert(2)>');

await rep.caso('S-05', 'A03 XSS', 'XSS reflejado en el buscador (?q=)', 'El payload se muestra escapado', async () => {
  const r = await alu.get('reportar_fuga.php?q=' + encodeURIComponent(XSS));
  return { ok: !crudo(r.texto), obtenido: crudo(r.texto) ? 'Payload ejecutable en la página' : 'Escapado (&lt;script&gt;)' };
});

await rep.caso('S-06', 'A03 XSS', 'XSS reflejado en el aviso de cierre de sesión (?salio=)', 'El payload se muestra escapado', async () => {
  const r = await nuevo().get('login.php?salio=' + encodeURIComponent(XSS));
  return { ok: !crudo(r.texto), obtenido: crudo(r.texto) ? 'Payload ejecutable' : 'Escapado' };
});

await rep.caso('S-07', 'A03 XSS', 'XSS almacenado en un reporte de fuga (ubicación y descripción)', 'Se guarda como texto y se muestra escapado', async () => {
  const csrf = await alu.csrf('reportar_fuga.php');
  await alu.post('reportar_fuga.php', { csrf, accion: 'reportar', ubicacion: 'XSS ' + sello + XSS, tipo: 'otro', descripcion: 'Prueba ' + XSS, prioridad: 'baja' });
  const r = await doc.get('reportar_fuga.php?q=' + sello);
  return { ok: r.texto.includes(sello) && !crudo(r.texto), obtenido: crudo(r.texto) ? 'Payload ejecutable' : 'Escapado' };
});

await rep.caso('S-08', 'A03 XSS', 'XSS almacenado en el nombre de un usuario', 'Escapado en la tabla de usuarios', async () => {
  const csrf = await adm.csrf('administracion.php');
  await adm.post('administracion.php', { csrf, accion: 'crear_usuario', nombre: 'Usuario ' + XSS, correo: `xss.${sello}@gotacero.mx`, rol: 'alumno', contrasena: 'XssPrueba2026', confirmar: 'XssPrueba2026' });
  const r = await adm.get('administracion.php');
  return { ok: r.texto.includes(`xss.${sello}@`) && !crudo(r.texto), obtenido: crudo(r.texto) ? 'Payload ejecutable' : 'Escapado' };
});

await rep.caso('S-09', 'A03 XSS', 'XSS basado en DOM: nombre de cisterna insertado con innerHTML en transferir.js', 'El script escapa el nombre antes de usar innerHTML', async () => {
  const js = (await adm.get('assets/js/transferir.js')).texto;
  const usaInner = /ayuda\.innerHTML\s*=.*nombre\(/.test(js);
  const escapa = /replace\(\/\[&<>"'\]\/g/.test(js);
  return { ok: !usaInner || escapa, obtenido: usaInner && !escapa ? 'innerHTML con dataset.nombre sin escapar (un administrador podría inyectar HTML/JS que verían los docentes)' : 'Nombre escapado con esc()' , nota: 'Revisión del código servido al navegador' };
});

// ---------- A01 Control de acceso ----------
await rep.caso('S-10', 'A01 Control de acceso', 'Alumno llama directamente a la API de transferencias', 'HTTP 403', async () => {
  const csrf = await alu.csrf('index.php');
  const r = await alu.post('api/transferir.php', { csrf, litros: 10, origen: 1, destino: 2 });
  return { ok: r.status === 403, obtenido: `HTTP ${r.status}` };
});

await rep.caso('S-11', 'A01 Control de acceso', 'Alumno envía el formulario de crear usuario administrador', 'No se crea el usuario', async () => {
  const csrf = await alu.csrf('index.php');
  const correo = `escalada.${sello}@gotacero.mx`;
  await alu.post('administracion.php', { csrf, accion: 'crear_usuario', nombre: 'Escalada', correo, rol: 'administrador', contrasena: 'Escalada2026', confirmar: 'Escalada2026' });
  const r = await nuevo().login(correo, 'Escalada2026');
  return { ok: !entro(r), obtenido: entro(r) ? 'Se creó y pudo entrar' : 'No se creó' };
});

await rep.caso('S-12', 'A01 Control de acceso', 'Docente intenta volverse administrador (editar_usuario)', 'Rechazado; sigue siendo Docente', async () => {
  const c = await como('docente'); const csrf = await c.csrf('index.php');
  await c.post('administracion.php', { csrf, accion: 'editar_usuario', id: 2, rol: 'administrador', estado: 'activo', nueva: '' });
  const r = await (await como('docente')).get('index.php');
  return { ok: r.texto.includes('<span>Docente</span>'), obtenido: r.texto.includes('<span>Docente</span>') ? 'Sigue como Docente' : 'Escaló privilegios' };
});

await rep.caso('S-13', 'A01 Control de acceso', 'Docente descarga un respaldo de la base', 'Bloqueado', async () => {
  const r = await doc.get('respaldo.php?nuevo=1&csrf=' + await doc.csrf('index.php'));
  return { ok: !/CREATE TABLE/.test(r.texto), obtenido: /CREATE TABLE/.test(r.texto) ? 'Descargó el respaldo' : 'Redirigido sin respaldo' };
});

await rep.caso('S-14', 'A01 Control de acceso', 'Visitante sin sesión usa las APIs y formularios', 'HTTP 401 en APIs; redirección a login en páginas', async () => {
  const a = await nuevo().post('api/cambiar_cuenta.php', { correo: 'x@x.mx', contrasena: 'x' });
  const b = await nuevo().post('api/transferir.php', { litros: 1, origen: 1, destino: 2 });
  const c = await nuevo().post('reportar_fuga.php', { accion: 'reportar' }, { seguir: false });
  return { ok: a.status === 401 && b.status === 401 && c.status === 302, obtenido: `cambiar_cuenta ${a.status}, transferir ${b.status}, reportar_fuga ${c.status}` };
});

await rep.caso('S-15', 'A01 Control de acceso', 'Manipulación del costo de un llenado (enviar costo=0)', 'El servidor calcula el costo y descarta el valor enviado', async () => {
  const csrf = await doc.csrf('registrar_consumo.php');
  const obs = 'costo-' + sello;
  await doc.post('registrar_consumo.php', { csrf, accion: 'nivel', id_cisterna: 2, nivel: 1000 });
  const r = await doc.post('registrar_consumo.php', { csrf, accion: 'abastecimiento', id_toma: 1, id_cisterna: 2, litros: 1000, costo: 0, observaciones: obs });
  const fila = r.texto.split('<tr').find(f => f.includes(obs)) || '';
  return { ok: fila.includes('$28.50'), obtenido: (fila.match(/\$[\d.,]+/) || ['—'])[0] };
});

// ---------- CSRF ----------
await rep.caso('S-16', 'A01 CSRF', 'Petición sin token CSRF (transferencia)', 'HTTP 403 con mensaje JSON y sin cambios', async () => {
  const r = await doc.post('api/transferir.php', { litros: 10, origen: 1, destino: 2 });
  let j = {}; try { j = JSON.parse(r.texto); } catch { }
  return { ok: r.status === 403 && j.ok === false, obtenido: `HTTP ${r.status} · ${j.mensaje || r.texto.slice(0, 60)}` };
});
await rep.caso('S-17', 'A01 CSRF', 'Token CSRF falsificado (crear usuario)', 'No se crea el usuario', async () => {
  const correo = `csrf.${sello}@gotacero.mx`;
  await adm.post('administracion.php', { csrf: 'a'.repeat(32), accion: 'crear_usuario', nombre: 'CSRF', correo, rol: 'administrador', contrasena: 'CsrfPrueba2026', confirmar: 'CsrfPrueba2026' });
  const r = await nuevo().login(correo, 'CsrfPrueba2026');
  return { ok: !entro(r), obtenido: entro(r) ? 'Usuario creado' : 'Rechazado' };
});

// ---------- A05 Configuración / exposición de archivos ----------
for (const [id, ruta, desc, fuga] of [
  ['S-18', 'database/gota_cero.sql', 'Script SQL con hashes y datos', /CREATE TABLE|INSERT INTO/],
  ['S-19', 'respaldos/', 'Listado de la carpeta de respaldos', /gota_cero_\d{8}/],
  ['S-20', 'uploads/fugas/', 'Listado de fotografías subidas', /Index of|\.png|\.jpg/],
  ['S-21', 'includes/header.php', 'Plantilla interna (puede mostrar errores y rutas)', /Fatal error|Uncaught|C:\\|\/var\/www/],
  ['S-22', 'config/db.php', 'Archivo de configuración', /DB_PASS|define\(/],
  ['S-23', 'README.md', 'Documentación interna con contraseñas demo', /Admin2026!/],
]) {
  await rep.caso(id, 'A05 Configuración', `Acceso directo a ${ruta}`, `${desc}: no debe ser accesible (403/404 o sin contenido)`, async () => {
    const r = await nuevo().get(ruta);
    const filtra = r.status === 200 && fuga.test(r.texto);
    return { ok: !filtra, obtenido: `HTTP ${r.status}${filtra ? ' · CONTENIDO EXPUESTO' : ''}` };
  });
}

await rep.caso('S-24', 'A05 Configuración', 'Encabezados de seguridad HTTP', 'CSP, X-Frame-Options, X-Content-Type-Options y Referrer-Policy presentes', async () => {
  const h = (await nuevo().get('login.php')).headers;
  const faltan = ['content-security-policy', 'x-frame-options', 'x-content-type-options', 'referrer-policy'].filter(k => !h.get(k));
  return { ok: faltan.length === 0, obtenido: faltan.length ? 'Faltan: ' + faltan.join(', ') : 'Todos presentes' };
});

await rep.caso('S-25', 'A05 Configuración', 'Exposición de la versión de PHP (X-Powered-By)', 'El encabezado no aparece', async () => {
  const h = (await nuevo().get('login.php')).headers;
  return { ok: !h.get('x-powered-by'), obtenido: h.get('x-powered-by') || 'Ausente' };
});

await rep.caso('S-26', 'A05 Configuración', 'Contraseñas de prueba visibles en la pantalla de login', 'En producción no se muestran', async () => {
  const r = await nuevo().get('login.php');
  return { ok: !r.texto.includes('Admin2026!'), obtenido: r.texto.includes('Admin2026!') ? 'Se muestran las 3 contraseñas' : 'Ocultas' };
});

// ---------- Carga de archivos ----------
await rep.caso('S-27', 'A04 Carga de archivos', 'Subir un script PHP como fotografía (shell.php, image/png)', 'Rechazado', async () => {
  const csrf = await alu.csrf('reportar_fuga.php');
  const fd = new FormData();
  Object.entries({ csrf, accion: 'reportar', ubicacion: 'Shell ' + sello, tipo: 'otro', descripcion: 'Intento de subir código', prioridad: 'baja' }).forEach(([k, v]) => fd.append(k, v));
  fd.append('fotografia', new Blob(['<?php echo "PWN" . (6*7); ?>'], { type: 'image/png' }), 'shell.php');
  const r = await alu.post('reportar_fuga.php', fd);
  return { ok: r.texto.includes('debe ser JPG'), obtenido: r.texto.includes('debe ser JPG') ? 'Rechazado por tipo real' : 'Aceptado' };
});

await rep.caso('S-28', 'A04 Carga de archivos', 'Imagen PNG válida con código PHP incrustado (políglota)', 'Se guarda con nombre aleatorio .png y el código NO se ejecuta', async () => {
  const csrf = await alu.csrf('reportar_fuga.php');
  const fd = new FormData();
  Object.entries({ csrf, accion: 'reportar', ubicacion: 'Poliglota ' + sello, tipo: 'otro', descripcion: 'Imagen con código PHP', prioridad: 'baja' }).forEach(([k, v]) => fd.append(k, v));
  fd.append('fotografia', new Blob([PNG_1PX, Buffer.from('<?php echo "PWN" . (6*7); ?>')], { type: 'image/png' }), '../../shell.php.png');
  await alu.post('reportar_fuga.php', fd);
  const t = (await alu.get('reportar_fuga.php?q=Poliglota+' + sello)).texto;
  const foto = (t.match(/src="(uploads\/fugas\/[^"]+)"/) || [])[1] || '';
  const f = foto ? await alu.get(foto) : { texto: '', status: 0 };
  return { ok: /^uploads\/fugas\/\d{8}_[a-f0-9]{16}\.png$/.test(foto) && !f.texto.includes('PWN42'), obtenido: `${foto} · ejecutado: ${f.texto.includes('PWN42')}` };
});

// ---------- A07 Autenticación ----------
const victima = `victima.${sello}@gotacero.mx`;
{ const csrf = await adm.csrf('administracion.php');
  await adm.post('administracion.php', { csrf, accion: 'crear_usuario', nombre: 'Cuenta Víctima', correo: victima, rol: 'docente', contrasena: 'Victima2026ok', confirmar: 'Victima2026ok' }); }

await rep.caso('S-29', 'A07 Autenticación', 'Fuerza bruta: 8 contraseñas erróneas y luego la correcta', 'Bloqueo temporal tras 5 intentos (HTTP 429); ni la correcta entra durante el bloqueo', async () => {
  const codigos = [];
  for (let i = 0; i < 8; i++) { const r = await nuevo().login(victima, 'Mala' + i + 'clave'); codigos.push(r.status); }
  const r = await nuevo().login(victima, 'Victima2026ok');
  const bloqueado = codigos.includes(429) && !entro(r);
  return { ok: bloqueado, obtenido: `Códigos: ${codigos.join(',')} · con la correcta ${entro(r) ? 'ENTRÓ' : 'bloqueado'}` };
});

await rep.caso('S-30', 'A07 Autenticación', 'Fijación de sesión: el atacante fija el ID de sesión antes del login', 'El ID cambia al iniciar sesión', async () => {
  const c = nuevo(); await c.get('login.php');
  const nombre = Object.keys(c.cookies).find(k => /SESS|GOTACERO/i.test(k));
  const antes = c.cookies[nombre];
  await c.login(...USUARIOS.alumno);
  return { ok: !!antes && c.cookies[nombre] !== antes, obtenido: `${nombre}: ${antes?.slice(0, 8)}… → ${c.cookies[nombre]?.slice(0, 8)}…` };
});

await rep.caso('S-31', 'A07 Autenticación', 'Reutilizar la cookie de sesión después de cerrar sesión', 'La cookie anterior ya no sirve', async () => {
  const c = await como('alumno'); const copia = { ...c.cookies };
  await c.get('logout.php');
  const ladron = nuevo(); ladron.cookies = copia;
  const r = await ladron.get('index.php', { seguir: false });
  return { ok: r.status === 302, obtenido: `HTTP ${r.status}` };
});

await rep.caso('S-32', 'A07 Autenticación', 'Banderas de la cookie de sesión', 'HttpOnly y SameSite=Lax; Secure cuando llega por HTTPS', async () => {
  const r = await fetch(BASE + '/login.php', { headers: { 'x-forwarded-proto': 'https' } });
  const ck = (r.headers.getSetCookie() || []).find(x => /SESS|GOTACERO/i.test(x)) || '';
  const ok = /httponly/i.test(ck) && /samesite=lax/i.test(ck) && /secure/i.test(ck);
  return { ok, obtenido: ck.replace(/=[^;]+/, '=…') };
});

// ---------- A02 Criptografía ----------
await rep.caso('S-33', 'A02 Criptografía', 'Almacenamiento de contraseñas', 'Hash bcrypt ($2y$, costo ≥ 10); ninguna contraseña en texto plano en el respaldo', async () => {
  const r = await adm.get('respaldo.php?nuevo=1&csrf=' + await adm.csrf('administracion.php'));
  const hashes = [...r.texto.matchAll(/'(\$2y\$(\d\d)\$[^']+)'/g)];
  const plano = ['Admin2026!', 'Docente2026!', 'Alumno2026!'].some(p => r.texto.includes(p));
  return { ok: hashes.length >= 3 && hashes.every(h => +h[2] >= 10) && !plano, obtenido: `${hashes.length} hashes bcrypt (costo ${hashes[0]?.[2]}), texto plano: ${plano}` };
});

// ---------- Otros ----------
await rep.caso('S-34', 'A01 Rutas', 'Recorrido de directorios al descargar respaldos', 'Rechazado', async () => {
  const pruebas = ['../config/db.php', '..%2f..%2fconfig%2fdb.php', 'gota_cero_20260101_000000.sql/../../config/db.php'];
  const malas = [];
  for (const p of pruebas) { const r = await adm.get('respaldo.php?archivo=' + p); if (/define\(|DB_PASS/.test(r.texto)) malas.push(p); }
  return { ok: malas.length === 0, obtenido: malas.length ? 'Leyó: ' + malas.join(', ') : `${pruebas.length} intentos rechazados` };
});

await rep.caso('S-35', 'A01 Redirecciones', 'Redirección abierta en logout.php?ir=', 'Siempre redirige dentro del sitio (login.php)', async () => {
  const r = await nuevo().get('logout.php?ir=' + encodeURIComponent('https://sitio-malicioso.example'), { seguir: false });
  return { ok: /^login\.php/.test(r.location || ''), obtenido: r.location };
});

await rep.caso('S-36', 'A09 Registro', 'Las acciones sensibles quedan en la bitácora', 'Aparecen inicios de sesión, creación de usuarios y respaldos', async () => {
  const t = (await adm.get('administracion.php')).texto.split('Bitácora reciente')[1] || '';
  return { ok: /respaldo/.test(t) && /(login|crear usuario)/.test(t), obtenido: [...t.matchAll(/<td>([a-z ]+)<\/td><td class="obs">/g)].map(m => m[1]).slice(0, 6).join(', ') };
});

rep.guardar(SALIDA);
