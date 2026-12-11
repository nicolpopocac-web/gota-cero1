// Gota-Cero · Pruebas funcionales (caja negra, por HTTP)
// Uso:  node documentacion/pruebas/funcionales.mjs http://localhost:8088
//       node documentacion/pruebas/funcionales.mjs https://gota-cero.onrender.com
import { Cliente, Reporte, USUARIOS, PNG_1PX } from './lib.mjs';

const BASE = process.argv[2] || 'http://localhost/gota-cero';
const SALIDA = process.argv[3] || new URL('./resultados/funcionales.json', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const rep = new Reporte('Pruebas funcionales', { base: BASE });
const sello = Date.now().toString(36);

const nuevo = () => new Cliente(BASE);
async function como(rol) { const c = nuevo(); await c.loginRol(rol); return c; }

/** Niveles de las cisternas según el cuadro de mando. */
async function niveles(c) {
  const r = await c.get('index.php');
  const out = {};
  for (const m of r.texto.matchAll(/data-id="(\d+)" data-cap="(\d+)" data-nivel="(\d+)"/g)) out[m[1]] = { cap: +m[2], nivel: +m[3] };
  return out;
}
const avisoOk = t => (t.match(/aviso aviso-ok"[^>]*>.*?<span>(.*?)<\/span>/s) || [])[1]?.replace(/<[^>]+>/g, '') || '';
const avisoError = t => (t.match(/aviso aviso-error"[^>]*>.*?<span>(.*?)<\/span>/s) || [])[1]?.replace(/<br>/g, ' | ').replace(/<[^>]+>/g, '') || '';
const hoy = () => new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10);   // fecha en hora de México
const diasAtras = n => new Date(Date.now() - 6 * 3600e3 - n * 86400e3).toISOString().slice(0, 10);

async function fijarNivel(c, id, nivel) {
  const csrf = await c.csrf('registrar_consumo.php');
  return c.post('registrar_consumo.php', { csrf, accion: 'nivel', id_cisterna: id, nivel, observaciones: 'Ajuste de prueba' });
}

// =============== 1. Instalación y acceso ===============
await rep.caso('F-01', 'Instalación', 'Chequeo de salud (/health.php) responde y crea la base si falta', 'HTTP 200 con {"ok":true}', async () => {
  const r = await nuevo().get('health.php');
  return { ok: r.status === 200 && r.texto.includes('"ok":true'), obtenido: `HTTP ${r.status} ${r.texto.slice(0, 60)}` };
});

await rep.caso('F-02', 'Autenticación', 'Sin sesión, el cuadro de mando redirige al inicio de sesión', 'Redirección 302 a login.php', async () => {
  const r = await nuevo().get('index.php', { seguir: false });
  return { ok: r.status === 302 && /login\.php/.test(r.location), obtenido: `HTTP ${r.status} → ${r.location}` };
});

for (const [id, rol, nombre] of [['F-03', 'admin', 'Administrador'], ['F-04', 'docente', 'Docente'], ['F-05', 'alumno', 'Alumno']]) {
  await rep.caso(id, 'Autenticación', `Inicio de sesión correcto como ${nombre}`, `Entra al cuadro de mando y muestra el rol "${nombre}"`, async () => {
    const c = nuevo(); const r = await c.loginRol(rol);
    const ok = /index\.php$/.test(r.url) && r.texto.includes(`<span>${nombre}</span>`);
    return { ok, obtenido: ok ? `Cuadro de mando con rol ${nombre}` : `URL ${r.url}, HTTP ${r.status}` };
  });
}

await rep.caso('F-06', 'Autenticación', 'Contraseña incorrecta', 'Permanece en login con "Correo o contraseña incorrectos"', async () => {
  const r = await nuevo().login('docente@gotacero.mx', 'Equivocada123');
  return { ok: r.texto.includes('Correo o contraseña incorrectos'), obtenido: r.texto.includes('Correo o contraseña incorrectos') ? 'Mensaje de error mostrado' : `HTTP ${r.status}` };
});

await rep.caso('F-07', 'Autenticación', 'Formulario de login sin token CSRF', 'Rechazado con "La sesión expiró"', async () => {
  const c = nuevo(); await c.get('login.php');
  const r = await c.post('login.php', { correo: USUARIOS.admin[0], contrasena: USUARIOS.admin[1] });
  return { ok: r.texto.includes('La sesión expiró') && !r.url.endsWith('index.php'), obtenido: r.texto.includes('La sesión expiró') ? 'Rechazado' : 'Aceptado' };
});

await rep.caso('F-08', 'Autenticación', 'Cerrar sesión invalida la sesión', 'Redirige a login con aviso y luego index.php vuelve a pedir login', async () => {
  const c = await como('docente');
  const r = await c.get('logout.php');
  const r2 = await c.get('index.php', { seguir: false });
  const ok = r.texto.includes('Sesión cerrada') && r2.status === 302;
  return { ok, obtenido: `Aviso: ${r.texto.includes('Sesión cerrada')}, index después: HTTP ${r2.status}` };
});

// =============== 2. Roles y permisos ===============
await rep.caso('F-09', 'Roles', 'Menú del alumno', 'Solo Cuadro de mando, Reportar fugas y Recomendaciones', async () => {
  const c = await como('alumno'); const t = (await c.get('index.php')).texto;
  const menu = (t.match(/<nav class="menu">(.*?)<\/nav>/s) || [])[1] || '';
  const ok = menu.includes('Cuadro de mando') && menu.includes('Reportar fugas') && menu.includes('Recomendaciones') && !menu.includes('Registrar consumo') && !menu.includes('Administración');
  return { ok, obtenido: [...menu.matchAll(/<span>(.*?)<\/span>/g)].map(m => m[1]).join(', ') };
});

await rep.caso('F-10', 'Roles', 'Menú del docente', 'Incluye Registrar consumo, no incluye Administración', async () => {
  const c = await como('docente'); const t = (await c.get('index.php')).texto;
  const menu = (t.match(/<nav class="menu">(.*?)<\/nav>/s) || [])[1] || '';
  return { ok: menu.includes('Registrar consumo') && !menu.includes('Administración'), obtenido: [...menu.matchAll(/<span>(.*?)<\/span>/g)].map(m => m[1]).join(', ') };
});

for (const [id, rol, pag] of [['F-11', 'alumno', 'registrar_consumo.php'], ['F-12', 'alumno', 'administracion.php'], ['F-13', 'docente', 'administracion.php'], ['F-14', 'docente', 'respaldo.php?nuevo=1']]) {
  await rep.caso(id, 'Roles', `${rol} abre ${pag.split('?')[0]} escribiendo la URL`, 'Bloqueado en el servidor: vuelve al cuadro de mando con aviso "no tiene acceso"', async () => {
    const c = await como(rol); const r = await c.get(pag);
    const ok = r.url.endsWith('index.php') && r.texto.includes('no tiene acceso');
    return { ok, obtenido: ok ? 'Redirigido con aviso' : `Terminó en ${r.url}` };
  });
}

// =============== 3. Cuadro de mando ===============
await rep.caso('F-15', 'Cuadro de mando', 'Muestra las 2 cisternas con su capacidad', 'Cisterna 1 = 6,500 L y Cisterna 2 = 4,500 L', async () => {
  const n = await niveles(await como('alumno'));
  return { ok: n[1]?.cap === 6500 && n[2]?.cap === 4500, obtenido: `C1 ${n[1]?.cap} L, C2 ${n[2]?.cap} L` };
});

await rep.caso('F-16', 'Cuadro de mando', 'Consumo por persona usa la población registrada', '1,320 personas (1,200 + 70 + 50)', async () => {
  const t = (await (await como('alumno')).get('index.php')).texto;
  return { ok: t.includes('1,320 personas en el plantel'), obtenido: (t.match(/([\d,]+) personas en el plantel/) || [])[0] || 'no encontrado' };
});

await rep.caso('F-17', 'Cuadro de mando', 'Gráficas y tablas de datos presentes', 'Canvas de 14 días y mensual, datos JSON para Chart.js', async () => {
  const t = (await (await como('docente')).get('index.php')).texto;
  return { ok: t.includes('id="graficaDias"') && t.includes('id="graficaMeses"') && t.includes('window.JCERO'), obtenido: 'Elementos de gráficas encontrados' };
});

// =============== 4. Registrar consumo ===============
const doc = await como('docente');
await fijarNivel(doc, 1, 3230); await fijarNivel(doc, 2, 2300);

await rep.caso('F-18', 'Consumo', 'Registrar consumo de hoy (inicial 3,230 → final 2,830)', 'Consumo calculado 400 L y el nivel de Cisterna 1 pasa a 2,830 L', async () => {
  const csrf = await doc.csrf('registrar_consumo.php');
  const r = await doc.post('registrar_consumo.php', { csrf, accion: 'consumo', fecha: hoy(), periodo: 'diario', id_cisterna: 1, lectura_inicial: 3230, lectura_final: 2830, observaciones: 'Prueba F-18 ' + sello });
  const n = await niveles(doc);
  return { ok: avisoOk(r.texto).includes('400 L') && n[1].nivel === 2830, obtenido: `${avisoOk(r.texto)} · nivel ${n[1].nivel}` };
});

for (const [id, nombre, datos, esperado, buscar] of [
  ['F-19', 'Lectura final mayor que la inicial', { lectura_inicial: 1000, lectura_final: 1500, fecha: hoy() }, 'Rechazado: "La lectura final no puede ser mayor que la inicial"', 'no puede ser mayor'],
  ['F-20', 'Lectura mayor que la capacidad (7,000 L en cisterna de 6,500)', { lectura_inicial: 7000, lectura_final: 6000, fecha: hoy() }, 'Rechazado: "debe estar entre 0 y 6,500 L"', 'entre 0 y 6,500'],
  ['F-21', 'Fecha futura', { lectura_inicial: 2000, lectura_final: 1900, fecha: '2099-01-01' }, 'Rechazado: "La fecha no puede ser futura"', 'no puede ser futura'],
  ['F-22', 'Fecha con formato inválido', { lectura_inicial: 2000, lectura_final: 1900, fecha: '31/02/2026' }, 'Rechazado: "La fecha no es válida"', 'no es válida'],
  ['F-23', 'Lecturas con texto en lugar de número', { lectura_inicial: 'abc', lectura_final: '1x', fecha: hoy() }, 'Rechazado: lecturas fuera de rango', 'debe estar entre'],
]) {
  await rep.caso(id, 'Consumo', nombre, esperado, async () => {
    const antes = (await niveles(doc))[1].nivel;
    const csrf = await doc.csrf('registrar_consumo.php');
    const r = await doc.post('registrar_consumo.php', { csrf, accion: 'consumo', periodo: 'diario', id_cisterna: 1, ...datos });
    const despues = (await niveles(doc))[1].nivel;
    return { ok: avisoError(r.texto).includes(buscar) && antes === despues, obtenido: avisoError(r.texto) + ` · nivel sin cambio: ${antes === despues}` };
  });
}

await rep.caso('F-24', 'Consumo', 'Consumo con fecha pasada', 'Se guarda en el historial pero el nivel actual no cambia', async () => {
  const antes = (await niveles(doc))[1].nivel;
  const csrf = await doc.csrf('registrar_consumo.php');
  const r = await doc.post('registrar_consumo.php', { csrf, accion: 'consumo', fecha: diasAtras(3), periodo: 'turno_matutino', id_cisterna: 1, lectura_inicial: 3000, lectura_final: 2900 });
  const despues = (await niveles(doc))[1].nivel;
  return { ok: avisoOk(r.texto).includes('solo se guardó en el historial') && antes === despues, obtenido: avisoOk(r.texto) };
});

await rep.caso('F-25', 'Llenados', 'Llenado de 500 L desde Toma 1 a Cisterna 1', 'Nivel +500 L y costo $14.25 (500 L × $28.50/m³)', async () => {
  const antes = (await niveles(doc))[1].nivel;
  const csrf = await doc.csrf('registrar_consumo.php');
  const r = await doc.post('registrar_consumo.php', { csrf, accion: 'abastecimiento', id_toma: 1, id_cisterna: 1, litros: 500, observaciones: 'Prueba F-25 ' + sello });
  const despues = (await niveles(doc))[1].nivel;
  const ok = despues === antes + 500 && r.texto.includes('$14.25');
  return { ok, obtenido: `${antes} → ${despues} L · costo $14.25 en historial: ${r.texto.includes('$14.25')}` };
});

await rep.caso('F-26', 'Llenados', 'Llenado que desborda la cisterna', 'Rechazado: "Solo caben N L más"', async () => {
  const n = (await niveles(doc))[2];
  const csrf = await doc.csrf('registrar_consumo.php');
  const r = await doc.post('registrar_consumo.php', { csrf, accion: 'abastecimiento', id_toma: 2, id_cisterna: 2, litros: n.cap - n.nivel + 10 });
  return { ok: avisoError(r.texto).includes('Solo caben'), obtenido: avisoError(r.texto) };
});

await rep.caso('F-27', 'Lectura de nivel', 'Lectura de nivel medida (Cisterna 2 = 2,000 L)', 'El nivel actual se reemplaza por 2,000 L', async () => {
  const r = await fijarNivel(doc, 2, 2000);
  const n = await niveles(doc);
  return { ok: n[2].nivel === 2000 && avisoOk(r.texto).includes('2,000 L'), obtenido: avisoOk(r.texto) };
});

await rep.caso('F-28', 'Lectura de nivel', 'Lectura de nivel mayor a la capacidad', 'Rechazado: "debe estar entre 0 y 4,500 L"', async () => {
  const r = await fijarNivel(doc, 2, 9999);
  return { ok: avisoError(r.texto).includes('entre 0 y 4,500'), obtenido: avisoError(r.texto) };
});

await rep.caso('F-29', 'Consumo', 'Historial de movimientos de nivel', 'La pestaña Movimientos muestra antes, cambio y después', async () => {
  const t = (await doc.get('registrar_consumo.php')).texto;
  return { ok: t.includes('Movimientos de nivel') && /mov mov-manual/.test(t) && /mov mov-abastecimiento/.test(t), obtenido: 'Tabla con movimientos de consumo, llenado y lectura' };
});

// =============== 5. Transferencias (API) ===============
async function transferir(c, litros, origen, destino, conCsrf = true) {
  const csrf = conCsrf ? await c.csrf('index.php') : '';
  const r = await c.post('api/transferir.php', { csrf, litros, origen, destino });
  let j = {}; try { j = JSON.parse(r.texto); } catch { }
  return { status: r.status, j };
}

await fijarNivel(doc, 1, 4000); await fijarNivel(doc, 2, 2000);
await rep.caso('F-30', 'Transferencias', 'Transferir 500 L de Cisterna 1 a Cisterna 2', 'C1 4,000→3,500 L, C2 2,000→2,500 L; el total no cambia', async () => {
  const { status, j } = await transferir(doc, 500, 1, 2);
  const n = await niveles(doc);
  const ok = status === 200 && j.ok && n[1].nivel === 3500 && n[2].nivel === 2500;
  return { ok, obtenido: `HTTP ${status} · ${j.mensaje} · C1 ${n[1].nivel} L, C2 ${n[2].nivel} L` };
});

for (const [id, nombre, args, esperado, codigo] of [
  ['F-31', 'Transferir más litros de los que tiene el origen', [9000, 1, 2], 'HTTP 422 "solo tiene … L"', 422],
  ['F-32', 'Transferir más de lo que cabe en el destino', [2100, 1, 2], 'HTTP 422 "solo caben … L más"', 422],
  ['F-33', 'Origen y destino iguales', [100, 1, 1], 'HTTP 422 "deben ser distintas"', 422],
  ['F-34', 'Cantidad negativa', [-50, 1, 2], 'HTTP 422 "mayor a 0"', 422],
  ['F-35', 'Cisterna inexistente', [100, 1, 99], 'HTTP 422 "Cisterna no válida"', 422],
]) {
  await rep.caso(id, 'Transferencias', nombre, esperado, async () => {
    const antes = await niveles(doc);
    const { status, j } = await transferir(doc, ...args);
    const despues = await niveles(doc);
    return { ok: status === codigo && !j.ok && antes[1].nivel === despues[1].nivel && antes[2].nivel === despues[2].nivel, obtenido: `HTTP ${status} · ${j.mensaje}` };
  });
}

await rep.caso('F-36', 'Transferencias', 'Alumno intenta transferir', 'HTTP 403, sin cambios', async () => {
  const { status, j } = await transferir(await como('alumno'), 100, 1, 2);
  return { ok: status === 403, obtenido: `HTTP ${status} · ${j.mensaje}` };
});
await rep.caso('F-37', 'Transferencias', 'Transferencia sin sesión', 'HTTP 401', async () => {
  const r = await nuevo().post('api/transferir.php', { litros: 100, origen: 1, destino: 2 });
  return { ok: r.status === 401, obtenido: `HTTP ${r.status}` };
});
await rep.caso('F-38', 'Transferencias', 'Transferencia con método GET', 'HTTP 405', async () => {
  const r = await doc.get('api/transferir.php');
  return { ok: r.status === 405, obtenido: `HTTP ${r.status}` };
});

// =============== 6. Fugas ===============
const alu = await como('alumno');
let folio = '';
await rep.caso('F-39', 'Fugas', 'Alumno reporta fuga con fotografía PNG y prioridad Urgente', 'Confirmación "¡Reporte enviado!" con folio GC-XXXX y la foto guardada', async () => {
  const csrf = await alu.csrf('reportar_fuga.php');
  const fd = new FormData();
  Object.entries({ csrf, accion: 'reportar', ubicacion: 'Sanitarios Edificio B ' + sello, tipo: 'sanitario', descripcion: 'El tanque del WC no deja de llenarse (prueba).', prioridad: 'urgente' }).forEach(([k, v]) => fd.append(k, v));
  fd.append('fotografia', new Blob([PNG_1PX], { type: 'image/png' }), 'fuga.png');
  const r = await alu.post('reportar_fuga.php', fd);
  folio = (r.texto.match(/class="folio-grande">(GC-\d+)</) || [])[1] || '';
  const foto = (r.texto.match(/src="(uploads\/fugas\/[^"]+\.png)"/) || [])[1];
  const rf = foto ? await alu.get(foto) : { status: 0, headers: new Headers() };
  return { ok: !!folio && r.texto.includes('¡Reporte enviado!') && rf.status === 200 && /image\/png/.test(rf.headers.get('content-type')), obtenido: `Folio ${folio || '—'} · foto HTTP ${rf.status} ${rf.headers.get('content-type')}` };
});

await rep.caso('F-40', 'Fugas', 'Reporte con campos vacíos', 'Rechazado con los 3 mensajes de validación', async () => {
  const csrf = await alu.csrf('reportar_fuga.php');
  const r = await alu.post('reportar_fuga.php', { csrf, accion: 'reportar', ubicacion: '', tipo: 'x', descripcion: '', prioridad: 'media' });
  const e = avisoError(r.texto);
  return { ok: e.includes('ubicación') && e.includes('tipo') && e.includes('Describe'), obtenido: e };
});

await rep.caso('F-41', 'Fugas', 'Fotografía que no es imagen (texto renombrado a .jpg)', 'Rechazado: "debe ser JPG, PNG, WEBP o GIF"', async () => {
  const csrf = await alu.csrf('reportar_fuga.php');
  const fd = new FormData();
  Object.entries({ csrf, accion: 'reportar', ubicacion: 'Cafetería', tipo: 'llave', descripcion: 'Llave goteando sin parar', prioridad: 'media' }).forEach(([k, v]) => fd.append(k, v));
  fd.append('fotografia', new Blob(['esto no es una imagen'], { type: 'image/jpeg' }), 'foto.jpg');
  const r = await alu.post('reportar_fuga.php', fd);
  return { ok: avisoError(r.texto).includes('JPG, PNG'), obtenido: avisoError(r.texto) };
});

await rep.caso('F-42', 'Fugas', 'Filtro "Mis reportes"', 'Solo aparecen reportes del alumno, incluido el nuevo folio', async () => {
  const t = (await alu.get('reportar_fuga.php?mios=1')).texto;
  const autores = [...t.matchAll(/<small class="meta">.*?·\s*([^<·\n]+?)\s*(?:·|<|\n)/gs)].map(m => m[1].trim());
  return { ok: t.includes(folio) && autores.length > 0 && autores.every(a => a.startsWith('Alumno Demo')), obtenido: `${autores.length} reportes, autores: ${[...new Set(autores)].join(', ')}` };
});

await rep.caso('F-43', 'Fugas', 'Buscar por folio desde la barra superior', 'La lista muestra el folio buscado', async () => {
  const t = (await alu.get('reportar_fuga.php?q=' + encodeURIComponent(folio))).texto;
  const folios = [...t.matchAll(/<span class="folio">(GC-\d+)<\/span>/g)].map(m => m[1]);
  return { ok: folios.length === 1 && folios[0] === folio, obtenido: folios.join(', ') };
});

await rep.caso('F-44', 'Fugas', 'La fuga urgente genera alerta en la campana', `Alerta "Fuga urgente · ${'GC-XXXX'}"`, async () => {
  const t = (await doc.get('index.php')).texto;
  return { ok: t.includes(`Fuga urgente · ${folio}`), obtenido: t.includes(`Fuga urgente · ${folio}`) ? 'Alerta presente' : 'Sin alerta' };
});

await rep.caso('F-45', 'Fugas', 'Alumno intenta cambiar el estado de una fuga', 'Rechazado: "Tu rol no puede cambiar el estado"', async () => {
  const csrf = await alu.csrf('reportar_fuga.php');
  const r = await alu.post('reportar_fuga.php', { csrf, accion: 'estado', id_fuga: parseInt(folio.slice(3)), estado: 'atendida' });
  return { ok: avisoError(r.texto).includes('no puede cambiar'), obtenido: avisoError(r.texto) };
});

await rep.caso('F-46', 'Fugas', 'Docente marca la fuga como Atendida', 'Estado "Atendida", con fecha de atención; sale de las alertas', async () => {
  const csrf = await doc.csrf('reportar_fuga.php');
  const r = await doc.post('reportar_fuga.php', { csrf, accion: 'estado', id_fuga: parseInt(folio.slice(3)), estado: 'atendida', actividad: 'Se cambió el flotador' });
  const t = (await doc.get('index.php')).texto;
  return { ok: avisoOk(r.texto).includes('Atendida') && !t.includes(`Fuga urgente · ${folio}`), obtenido: avisoOk(r.texto) };
});

// =============== 7. Recomendaciones ===============
await rep.caso('F-47', 'Recomendaciones', 'Filtro "Solo para alumno"', 'Solo recomendaciones dirigidas a todos o a alumnos', async () => {
  const t = (await alu.get('recomendaciones.php?mi=1')).texto;
  const para = [...t.matchAll(/class="rec-para para-(\w+)"/g)].map(m => m[1]);
  return { ok: para.length > 0 && para.every(p => p === 'todos' || p === 'alumno'), obtenido: `${para.length} tarjetas: ${[...new Set(para)].join(', ')}` };
});

await rep.caso('F-48', 'Recomendaciones', 'Recomendaciones automáticas según los datos de hoy', 'Sección "Según los datos de hoy" con al menos un aviso', async () => {
  const t = (await alu.get('recomendaciones.php')).texto;
  return { ok: (t.match(/class="rec-auto rec-/g) || []).length > 0, obtenido: `${(t.match(/class="rec-auto rec-/g) || []).length} avisos automáticos` };
});

const tituloRec = 'Usa cubeta para trapear ' + sello;
await rep.caso('F-49', 'Recomendaciones', 'Docente publica una recomendación', 'Aparece en el catálogo', async () => {
  const csrf = await doc.csrf('recomendaciones.php');
  const r = await doc.post('recomendaciones.php', { csrf, accion: 'crear', titulo: tituloRec, descripcion: 'Trapear con cubeta y no con manguera ahorra agua.', categoria: 'cultura', dirigido_a: 'todos', ahorro_litros: 30 });
  return { ok: avisoOk(r.texto).includes('publicada') && r.texto.includes(tituloRec), obtenido: avisoOk(r.texto) };
});

await rep.caso('F-50', 'Recomendaciones', 'Recomendación con título muy corto', 'Rechazado: "mínimo 5 letras"', async () => {
  const csrf = await doc.csrf('recomendaciones.php');
  const r = await doc.post('recomendaciones.php', { csrf, accion: 'crear', titulo: 'Ag', descripcion: 'corto', categoria: 'cultura', dirigido_a: 'todos' });
  return { ok: avisoError(r.texto).includes('mínimo 5'), obtenido: avisoError(r.texto) };
});

await rep.caso('F-51', 'Recomendaciones', 'Alumno intenta publicar una recomendación', 'Ignorado: no se crea', async () => {
  const csrf = await alu.csrf('recomendaciones.php');
  const t = 'Alumno no autorizado ' + sello;
  await alu.post('recomendaciones.php', { csrf, accion: 'crear', titulo: t, descripcion: 'Esto no debería publicarse nunca.', categoria: 'cultura', dirigido_a: 'todos' });
  const v = (await alu.get('recomendaciones.php')).texto;
  return { ok: !v.includes(t), obtenido: v.includes(t) ? 'Se publicó' : 'No se publicó' };
});

const adm = await como('admin');
await rep.caso('F-52', 'Recomendaciones', 'Administrador oculta una recomendación', 'Desaparece del catálogo', async () => {
  const t = (await adm.get('recomendaciones.php')).texto;
  const art = t.split('<article').find(a => a.includes(tituloRec)) || '';
  const id = (art.match(/name="id" value="(\d+)"/) || [])[1];
  const csrf = await adm.csrf('recomendaciones.php');
  const r = await adm.post('recomendaciones.php', { csrf, accion: 'ocultar', id });
  return { ok: !!id && !r.texto.includes(tituloRec), obtenido: `id ${id} · ${avisoOk(r.texto)}` };
});

// =============== 8. Administración ===============
const correoNuevo = `qa.${sello}@gotacero.mx`;
await rep.caso('F-53', 'Administración', 'Crear usuario docente', 'Usuario creado; su contraseña aparece cifrada ($2y$…)', async () => {
  const csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, accion: 'crear_usuario', nombre: 'Docente de Pruebas QA', correo: correoNuevo, rol: 'docente', contrasena: 'QaPrueba2026', confirmar: 'QaPrueba2026' });
  const fila = r.texto.split('<tr').find(f => f.includes(correoNuevo)) || '';
  return { ok: avisoOk(r.texto).includes('creado') && /\$2y\$1\d\$/.test(fila), obtenido: avisoOk(r.texto) + ' · hash ' + ((fila.match(/<code class="hash"[^>]*>(.*?)<\/code>/) || [])[1] || '—') };
});

await rep.caso('F-54', 'Administración', 'Correo duplicado', 'Rechazado: "Ya existe un usuario con ese correo"', async () => {
  const csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, accion: 'crear_usuario', nombre: 'Duplicado', correo: correoNuevo, rol: 'alumno', contrasena: 'QaPrueba2026', confirmar: 'QaPrueba2026' });
  return { ok: avisoError(r.texto).includes('Ya existe'), obtenido: avisoError(r.texto) };
});

await rep.caso('F-55', 'Administración', 'Contraseña débil y confirmación distinta', 'Rechazado con ambos mensajes', async () => {
  const csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, accion: 'crear_usuario', nombre: 'Débil', correo: 'debil.' + correoNuevo, rol: 'alumno', contrasena: 'abc', confirmar: 'abcd' });
  const e = avisoError(r.texto);
  return { ok: e.includes('al menos 8') && e.includes('no coinciden'), obtenido: e };
});

await rep.caso('F-56', 'Administración', 'El usuario nuevo puede iniciar sesión', 'Entra como Docente', async () => {
  const r = await nuevo().login(correoNuevo, 'QaPrueba2026');
  return { ok: r.url.endsWith('index.php') && r.texto.includes('<span>Docente</span>'), obtenido: r.url };
});

const idNuevo = async () => {
  const t = (await adm.get('administracion.php')).texto;
  return (t.split('<tr').find(f => f.includes(correoNuevo))?.match(/name="id" value="(\d+)"/) || [])[1];
};
await rep.caso('F-57', 'Administración', 'Cambiar rol a alumno y desactivar', 'Usuario inactivo ya no puede entrar', async () => {
  const id = await idNuevo();
  const csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, accion: 'editar_usuario', id, rol: 'alumno', estado: 'inactivo', nueva: '' });
  const l = await nuevo().login(correoNuevo, 'QaPrueba2026');
  return { ok: avisoOk(r.texto).includes('actualizado') && l.texto.includes('Correo o contraseña incorrectos'), obtenido: `${avisoOk(r.texto)} · login: ${l.texto.includes('incorrectos') ? 'rechazado' : 'aceptado'}` };
});

await rep.caso('F-58', 'Administración', 'Restablecer contraseña y reactivar', 'Entra con la nueva contraseña', async () => {
  const id = await idNuevo();
  const csrf = await adm.csrf('administracion.php');
  await adm.post('administracion.php', { csrf, accion: 'editar_usuario', id, rol: 'docente', estado: 'activo', nueva: 'NuevaClave2026' });
  const l = await nuevo().login(correoNuevo, 'NuevaClave2026');
  return { ok: l.url.endsWith('index.php'), obtenido: l.url };
});

await rep.caso('F-59', 'Administración', 'El administrador intenta desactivarse a sí mismo', 'Rechazado: "No puedes quitarte el rol de administrador"', async () => {
  const csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, accion: 'editar_usuario', id: 1, rol: 'administrador', estado: 'inactivo', nueva: '' });
  return { ok: avisoError(r.texto).includes('No puedes quitarte'), obtenido: avisoError(r.texto) };
});

await rep.caso('F-60', 'Administración', 'Cambiar capacidad de Cisterna 1 a 7,000 L y regresarla a 6,500 L', 'Capacidad actualizada en el cuadro de mando', async () => {
  let csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, accion: 'cisterna', id: 1, nombre: 'Cisterna 1', ubicacion: 'Edificio A · Patio principal', capacidad: 7000, estado: 'activa' });
  const n = await niveles(adm);
  csrf = await adm.csrf('administracion.php');
  await adm.post('administracion.php', { csrf, accion: 'cisterna', id: 1, nombre: 'Cisterna 1', ubicacion: 'Edificio A · Patio principal', capacidad: 6500, estado: 'activa' });
  return { ok: avisoOk(r.texto).includes('7,000 L') && n[1].cap === 7000, obtenido: avisoOk(r.texto) };
});

await rep.caso('F-61', 'Administración', 'Capacidad menor que el agua que contiene', 'Rechazado: "la capacidad no puede ser menor"', async () => {
  const csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, accion: 'cisterna', id: 1, nombre: 'Cisterna 1', ubicacion: 'Edificio A · Patio principal', capacidad: 500, estado: 'activa' });
  return { ok: avisoError(r.texto).includes('no puede ser menor'), obtenido: avisoError(r.texto) };
});

const params = (docentes, umbral = 25) => ({ accion: 'parametros', alumnos: 1200, docentes, administrativos: 50, umbral_nivel_bajo: umbral, factor_consumo_anormal: 1.4, tarifa_m3: 28.5, meta: 115000, reduccion: 10 });
await rep.caso('F-62', 'Administración', 'Cambiar docentes de 70 a 75', 'El cuadro de mando muestra 1,325 personas', async () => {
  let csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, ...params(75) });
  const t = (await adm.get('index.php')).texto;
  csrf = await adm.csrf('administracion.php');
  await adm.post('administracion.php', { csrf, ...params(70) });
  return { ok: avisoOk(r.texto).includes('Parámetros guardados') && t.includes('1,325 personas'), obtenido: (t.match(/([\d,]+) personas en el plantel/) || [])[0] };
});

await rep.caso('F-63', 'Administración', 'Umbral de alerta fuera de rango (95 %)', 'Rechazado: "entre 1 y 90"', async () => {
  const csrf = await adm.csrf('administracion.php');
  const r = await adm.post('administracion.php', { csrf, ...params(70, 95) });
  return { ok: avisoError(r.texto).includes('«umbral_nivel_bajo» (entre 1 y 90)'), obtenido: avisoError(r.texto) };
});

await rep.caso('F-64', 'Administración', 'Crear y descargar respaldo de la base', 'Descarga un .sql con CREATE TABLE e INSERT', async () => {
  const csrf = await adm.csrf('administracion.php');
  const r = await adm.get(`respaldo.php?nuevo=1&csrf=${csrf}`);
  const cd = r.headers.get('content-disposition') || '';
  return { ok: r.status === 200 && /gota_cero_\d{8}_\d{6}\.sql/.test(cd) && r.texto.includes('CREATE TABLE') && r.texto.includes('INSERT INTO `usuario`'), obtenido: `${cd} · ${(r.texto.length / 1024).toFixed(0)} KB` };
});

await rep.caso('F-65', 'Administración', 'Descargar respaldo con nombre manipulado (../config/db.php)', 'Rechazado: "Ese respaldo no existe"', async () => {
  const r = await adm.get('respaldo.php?archivo=' + encodeURIComponent('../config/db.php'));
  return { ok: r.texto.includes('Ese respaldo no existe') && !r.texto.includes('DB_PASS'), obtenido: r.texto.includes('Ese respaldo no existe') ? 'Rechazado' : 'Descargó algo' };
});

await rep.caso('F-66', 'Administración', 'Bitácora registra las acciones', 'Aparecen "crear usuario", "respaldo", "parametros"', async () => {
  const t = (await adm.get('administracion.php')).texto;
  const bit = t.split('Bitácora reciente')[1] || '';
  return { ok: bit.includes('respaldo') && bit.includes('parametros'), obtenido: [...bit.matchAll(/<td>([a-z ]+)<\/td><td class="obs">/g)].map(m => m[1]).slice(0, 6).join(', ') };
});

// =============== 9. Cambio de cuenta y alertas ===============
await rep.caso('F-67', 'Cambio de cuenta', 'Cambiar de administrador a docente con su contraseña', 'JSON ok:true y el cuadro de mando muestra Docente', async () => {
  const c = await como('admin');
  const csrf = await c.csrf('index.php');
  const r = await c.post('api/cambiar_cuenta.php', { csrf, correo: USUARIOS.docente[0], contrasena: USUARIOS.docente[1] });
  const t = (await c.get('index.php')).texto;
  return { ok: r.status === 200 && JSON.parse(r.texto).ok && t.includes('<span>Docente</span>'), obtenido: r.texto };
});

await rep.caso('F-68', 'Cambio de cuenta', 'Cambio de cuenta con contraseña incorrecta', 'HTTP 401, se queda en la cuenta actual', async () => {
  const c = await como('admin');
  const csrf = await c.csrf('index.php');
  const r = await c.post('api/cambiar_cuenta.php', { csrf, correo: USUARIOS.alumno[0], contrasena: 'NoEsLaClave1' });
  const t = (await c.get('index.php')).texto;
  return { ok: r.status === 401 && t.includes('<span>Administrador</span>'), obtenido: `HTTP ${r.status} ${r.texto}` };
});

await rep.caso('F-69', 'Alertas', 'Cisterna 2 baja a 300 L (7 %)', 'Alerta "Cisterna 2 con nivel bajo"', async () => {
  await fijarNivel(doc, 2, 300);
  const t = (await doc.get('index.php')).texto;
  await fijarNivel(doc, 2, 2500);
  return { ok: t.includes('Cisterna 2 con nivel bajo'), obtenido: t.includes('Cisterna 2 con nivel bajo') ? 'Alerta presente' : 'Sin alerta' };
});

await rep.caso('F-70', 'Diseño adaptable', 'Las páginas incluyen viewport y menú inferior para celular', 'meta viewport y nav-movil presentes', async () => {
  const t = (await doc.get('index.php')).texto;
  return { ok: t.includes('name="viewport"') && t.includes('class="nav-movil"'), obtenido: 'viewport + nav-movil' };
});

rep.guardar(SALIDA);
