// Gota-Cero · Pruebas de carga y estrés (Node 18+, sin dependencias)
// Uso:  node documentacion/pruebas/estres.mjs http://localhost:8088 [salida.json] [factor]
//   factor (opcional, 0.1–1): reduce la concurrencia, útil contra el plan gratuito de Render.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import os from 'node:os';
import { Cliente, USUARIOS } from './lib.mjs';

const BASE = process.argv[2] || 'http://localhost/gota-cero';
const SALIDA = process.argv[3] || new URL('./resultados/estres.json', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const FACTOR = Math.min(1, Math.max(0.05, parseFloat(process.argv[4] || '1')));
const C = n => Math.max(1, Math.round(n * FACTOR));

const pct = (arr, p) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))]; };
const r1 = n => Math.round(n * 10) / 10;

/** Ejecuta "conc" usuarios virtuales durante "seg" segundos repitiendo fn(vu). */
async function escenario(nombre, conc, seg, fn, extra = {}) {
  const lat = [], codigos = {}, porSeg = [];
  let errores = 0, total = 0;
  const t0 = performance.now(), fin = t0 + seg * 1000;
  await Promise.all(Array.from({ length: conc }, async (_, vu) => {
    while (performance.now() < fin) {
      const a = performance.now();
      let st = 0;
      try { st = await fn(vu); } catch { st = 'ERR'; }
      const ms = performance.now() - a;
      total++; lat.push(ms); codigos[st] = (codigos[st] || 0) + 1;
      const s = Math.floor((a - t0) / 1000); porSeg[s] = porSeg[s] || { n: 0, sum: 0, err: 0 }; porSeg[s].n++; porSeg[s].sum += ms;
      if (!(st >= 200 && st < 400)) { errores++; porSeg[s].err++; }
    }
  }));
  const dur = (performance.now() - t0) / 1000;
  const res = { nombre, concurrencia: conc, duracion_s: r1(dur), peticiones: total, rps: r1(total / dur),
    prom_ms: r1(lat.reduce((a, b) => a + b, 0) / (lat.length || 1)), p50_ms: r1(pct(lat, 50)), p90_ms: r1(pct(lat, 90)),
    p95_ms: r1(pct(lat, 95)), p99_ms: r1(pct(lat, 99)), max_ms: r1(Math.max(0, ...lat)), errores, error_pct: r1(errores / (total || 1) * 100),
    codigos, serie: porSeg.map((x, i) => ({ s: i, rps: x?.n || 0, prom_ms: x ? r1(x.sum / x.n) : 0, err: x?.err || 0 })), ...extra };
  console.log(`${nombre.padEnd(48)} c=${String(conc).padStart(3)}  ${String(res.rps).padStart(7)} req/s  p50 ${res.p50_ms} ms  p95 ${res.p95_ms} ms  p99 ${res.p99_ms} ms  errores ${res.error_pct}%`);
  return res;
}

// Grupo de sesiones (una por usuario virtual: PHP bloquea la sesión durante cada petición)
async function sesiones(n, rol = 'docente') {
  const out = [];
  for (let i = 0; i < n; i += 10) {
    const lote = await Promise.all(Array.from({ length: Math.min(10, n - i) }, async () => { const c = new Cliente(BASE); await c.loginRol(rol); return c; }));
    out.push(...lote);
  }
  return out;
}
const get = async (c, ruta) => (await c.get(ruta, { seguir: false })).status;

const resultados = [];
const anon = Array.from({ length: C(300) }, () => new Cliente(BASE));
console.log(`Base: ${BASE} · factor ${FACTOR}\nPreparando ${C(200)} sesiones…`);
const ses = await sesiones(C(200));

// E-01 Carga en la pantalla de inicio de sesión (sin sesión)
for (const c of [10, 50, 100]) resultados.push(await escenario('E-01 Carga · login.php (GET)', C(c), 15, vu => get(anon[vu], 'login.php'), { grupo: 'E-01' }));

// E-02 Carga en el cuadro de mando (la página más pesada: ~25 consultas)
for (const c of [10, 25, 50]) resultados.push(await escenario('E-02 Carga · index.php (cuadro de mando)', C(c), 15, vu => get(ses[vu], 'index.php'), { grupo: 'E-02' }));

// E-03 Otras pantallas
resultados.push(await escenario('E-03 Carga · reportar_fuga.php', C(25), 15, vu => get(ses[vu], 'reportar_fuga.php'), { grupo: 'E-03' }));
resultados.push(await escenario('E-03 Carga · registrar_consumo.php', C(25), 15, vu => get(ses[vu], 'registrar_consumo.php'), { grupo: 'E-03' }));
resultados.push(await escenario('E-03 Carga · recomendaciones.php', C(25), 15, vu => get(ses[vu], 'recomendaciones.php'), { grupo: 'E-03' }));

// E-04 Inicio de sesión (bcrypt consume CPU a propósito)
for (const c of [10, 25]) {
  resultados.push(await escenario('E-04 Estrés · login POST (bcrypt)', C(c), 15, async () => {
    const cl = new Cliente(BASE); const csrf = await cl.csrf();
    const r = await cl.post('login.php', { csrf, correo: USUARIOS.docente[0], contrasena: USUARIOS.docente[1] }, { seguir: false });
    return r.status;
  }, { grupo: 'E-04', nota: 'Cada iteración = GET login + POST login' }));
}

// E-05 Concurrencia: transferencias simultáneas (no debe crearse ni perderse agua)
{
  const adm = ses[0];
  const csrf0 = await adm.csrf('registrar_consumo.php');
  await adm.post('registrar_consumo.php', { csrf: csrf0, accion: 'nivel', id_cisterna: 1, nivel: 3000 });
  await adm.post('registrar_consumo.php', { csrf: csrf0, accion: 'nivel', id_cisterna: 2, nivel: 2000 });
  const niveles = async () => { const t = (await adm.get('index.php')).texto; const o = {}; for (const m of t.matchAll(/data-id="(\d+)" data-cap="(\d+)" data-nivel="(\d+)"/g)) o[m[1]] = { cap: +m[2], nivel: +m[3] }; return o; };
  const antes = await niveles();
  const N = C(150), conc = Math.min(N, ses.length);
  const tokens = await Promise.all(ses.slice(0, conc).map(c => c.csrf('index.php')));
  const lat = []; const cod = {}; let movido = 0;
  const t0 = performance.now();
  await Promise.all(Array.from({ length: N }, async (_, i) => {
    const vu = i % conc; const [o, d] = i % 3 === 0 ? [2, 1] : [1, 2]; const litros = 50;
    const a = performance.now();
    const r = await ses[vu].post('api/transferir.php', { csrf: tokens[vu], litros, origen: o, destino: d });
    lat.push(performance.now() - a); cod[r.status] = (cod[r.status] || 0) + 1;
    if (r.status === 200) movido += o === 1 ? litros : -litros;
  }));
  const dur = (performance.now() - t0) / 1000;
  const despues = await niveles();
  const totalAntes = antes[1].nivel + antes[2].nivel, totalDespues = despues[1].nivel + despues[2].nivel;
  const consistente = totalAntes === totalDespues && despues[1].nivel === antes[1].nivel - movido && Object.values(despues).every(c => c.nivel >= 0 && c.nivel <= c.cap);
  const res = { nombre: 'E-05 Concurrencia · transferencias simultáneas', grupo: 'E-05', concurrencia: conc, peticiones: N, duracion_s: r1(dur), rps: r1(N / dur),
    prom_ms: r1(lat.reduce((a, b) => a + b, 0) / N), p50_ms: r1(pct(lat, 50)), p95_ms: r1(pct(lat, 95)), p99_ms: r1(pct(lat, 99)), max_ms: r1(Math.max(...lat)),
    codigos: cod, errores: N - (cod[200] || 0) - (cod[422] || 0), error_pct: r1((N - (cod[200] || 0) - (cod[422] || 0)) / N * 100),
    integridad: { antes: { c1: antes[1].nivel, c2: antes[2].nivel, total: totalAntes }, despues: { c1: despues[1].nivel, c2: despues[2].nivel, total: totalDespues }, movido_neto_c1_a_c2: movido, consistente } };
  console.log(`${res.nombre.padEnd(48)} n=${N}  códigos ${JSON.stringify(cod)}  total ${totalAntes} → ${totalDespues} L  consistente: ${consistente}`);
  resultados.push(res);
}

// E-06 Pico: muchas peticiones exactamente al mismo tiempo
{
  const N = C(300); const lat = []; const cod = {};
  const t0 = performance.now();
  await Promise.all(anon.slice(0, N).map(async c => { const a = performance.now(); let s; try { s = await get(c, 'login.php'); } catch { s = 'ERR'; } lat.push(performance.now() - a); cod[s] = (cod[s] || 0) + 1; }));
  const dur = (performance.now() - t0) / 1000; const err = N - (cod[200] || 0);
  const res = { nombre: 'E-06 Pico · peticiones simultáneas a login.php', grupo: 'E-06', concurrencia: N, peticiones: N, duracion_s: r1(dur), rps: r1(N / dur),
    prom_ms: r1(lat.reduce((a, b) => a + b, 0) / N), p50_ms: r1(pct(lat, 50)), p95_ms: r1(pct(lat, 95)), p99_ms: r1(pct(lat, 99)), max_ms: r1(Math.max(...lat)), codigos: cod, errores: err, error_pct: r1(err / N * 100) };
  console.log(`${res.nombre.padEnd(48)} n=${N}  total ${res.duracion_s}s  p95 ${res.p95_ms} ms  errores ${res.error_pct}%`);
  resultados.push(res);
}

// E-07 Escalonado hasta encontrar el límite (cuadro de mando)
for (const c of [75, 100, 150, 200]) resultados.push(await escenario('E-07 Rampa · index.php', C(c), 10, vu => get(ses[vu], 'index.php'), { grupo: 'E-07' }));

// E-08 Resistencia: uso mixto sostenido durante 60 s
{
  const rutas = ['index.php', 'reportar_fuga.php', 'recomendaciones.php', 'registrar_consumo.php', 'index.php'];
  let k = 0;
  resultados.push(await escenario('E-08 Resistencia · uso mixto 60 s', C(20), 60, vu => get(ses[vu], rutas[(k++) % rutas.length]), { grupo: 'E-08' }));
}

const equipo = { cpu: os.cpus()[0]?.model, nucleos: os.cpus().length, ram_gb: r1(os.totalmem() / 2 ** 30), so: `${os.type()} ${os.release()}`, node: process.version };
mkdirSync(dirname(SALIDA), { recursive: true });
writeFileSync(SALIDA, JSON.stringify({ nombre: 'Pruebas de estrés', base: BASE, factor: FACTOR, fecha: new Date().toISOString(), equipo, resultados }, null, 2));
console.log('\nGuardado en ' + SALIDA);
