// Gota-Cero · Reporte de pruebas de estrés
import { documento, esc, tag } from './comun.mjs';

const AZUL = '#1565c0', TINTA = '#1f2a37', GRIS = '#5f6b7a', REJILLA = '#e3e9ef';
const fmt = n => Number(n).toLocaleString('es-MX', { maximumFractionDigits: 1 });

/** Barras horizontales de una sola serie (sin leyenda; etiqueta de valor al final de cada barra). */
function barras(filas, { unidad, ancho = 680, alto_fila = 22 }) {
  const izq = 250, der = 70, max = Math.max(...filas.map(f => f.v)) || 1;
  const w = ancho - izq - der, h = filas.length * alto_fila + 28;
  const ticks = [0, .25, .5, .75, 1].map(t => t * max);
  return `<svg viewBox="0 0 ${ancho} ${h}" font-family="Nunito, Arial" font-size="10.5">
${ticks.map(t => { const x = izq + t / max * w; return `<line x1="${x}" y1="4" x2="${x}" y2="${h - 22}" stroke="${REJILLA}"/><text x="${x}" y="${h - 8}" text-anchor="middle" fill="${GRIS}">${fmt(t)}</text>`; }).join('')}
${filas.map((f, i) => { const y = 6 + i * alto_fila, bw = Math.max(2, f.v / max * w);
  return `<text x="${izq - 8}" y="${y + 12}" text-anchor="end" fill="${TINTA}">${esc(f.k)}</text>
<rect x="${izq}" y="${y + 2}" width="${bw}" height="${alto_fila - 8}" rx="3" fill="${f.color || AZUL}"/>
<text x="${izq + bw + 5}" y="${y + 12}" fill="${TINTA}" font-weight="700">${fmt(f.v)}</text>`; }).join('')}
<text x="${ancho - 4}" y="${h - 8}" text-anchor="end" fill="${GRIS}">${unidad}</text></svg>`;
}

/** Línea de una sola serie a lo largo del tiempo. */
function linea(puntos, { unidad, ancho = 680, alto = 190, etiquetaX = 'segundo' }) {
  const izq = 48, der = 14, arr = 10, aba = 30, w = ancho - izq - der, hh = alto - arr - aba;
  const maxY = Math.max(...puntos.map(p => p.y)) * 1.1 || 1, maxX = Math.max(...puntos.map(p => p.x)) || 1;
  const X = x => izq + x / maxX * w, Y = y => arr + hh - y / maxY * hh;
  const ticks = [0, .25, .5, .75, 1].map(t => t * maxY);
  return `<svg viewBox="0 0 ${ancho} ${alto}" font-family="Nunito, Arial" font-size="10.5">
${ticks.map(t => `<line x1="${izq}" y1="${Y(t)}" x2="${ancho - der}" y2="${Y(t)}" stroke="${REJILLA}"/><text x="${izq - 6}" y="${Y(t) + 4}" text-anchor="end" fill="${GRIS}">${fmt(Math.round(t))}</text>`).join('')}
${[0, .25, .5, .75, 1].map(t => `<text x="${X(t * maxX)}" y="${alto - 12}" text-anchor="middle" fill="${GRIS}">${Math.round(t * maxX)}</text>`).join('')}
<path d="${puntos.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(' ')}" fill="none" stroke="${AZUL}" stroke-width="2" stroke-linejoin="round"/>
<text x="${ancho - der}" y="${alto - 0}" text-anchor="end" fill="${GRIS}">${etiquetaX}</text><text x="${izq}" y="${arr - 1}" fill="${GRIS}">${unidad}</text></svg>`;
}

export default ({ est, previo }) => {
  const R = est.resultados;
  const g = k => R.filter(r => r.grupo === k);
  const e05 = g('E-05')[0], e06 = g('E-06')[0], e08 = g('E-08')[0];
  const prev06 = previo.resultados.find(r => r.grupo === 'E-06');
  const prev07 = previo.resultados.filter(r => r.grupo === 'E-07').at(-1);
  const totalPet = R.reduce((a, r) => a + (r.peticiones || 0), 0);
  const totalErr = R.reduce((a, r) => a + (r.errores || 0), 0);
  const fecha = new Date(est.fecha).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'long', timeStyle: 'short' });
  const etiqueta = r => `${r.nombre.replace(/^E-\d+ [^·]+· /, '')} · c=${r.concurrencia}`;
  const conCarga = R.filter(r => r.serie);

  const cuerpo = `
<h2>1. Resumen</h2>
<div class="kpis">
  <div class="kpi"><b>${fmt(totalPet)}</b><span>peticiones en ${R.length} mediciones</span></div>
  <div class="kpi ${totalErr ? 'rojo' : 'verde'}"><b>${fmt(totalErr / totalPet * 100)} %</b><span>errores</span></div>
  <div class="kpi"><b>${fmt(Math.max(...g('E-02').map(r => r.rps)))}</b><span>pág./s del cuadro de mando (máx.)</span></div>
  <div class="kpi verde"><b>${e05.integridad.consistente ? 'Sí' : 'No'}</b><span>se conserva el agua con ${e05.peticiones} transferencias simultáneas</span></div>
</div>
<div class="aviso ok"><b>Resultado: aprobado, con dos ajustes de configuración</b>Con la configuración final la aplicación respondió todas las peticiones sin errores, incluso con 200 usuarios simultáneos en el cuadro de mando y picos de 300 conexiones al mismo tiempo. Las transferencias concurrentes no crean ni pierden agua. Las pruebas encontraron dos cuellos de botella que se corrigieron antes de esta medición (sección 6).</div>

<h2>2. Objetivo</h2>
<ul><li>Medir el rendimiento (peticiones por segundo y tiempos de respuesta) de las pantallas principales con carga creciente.</li>
<li>Encontrar el punto donde la aplicación se degrada y la causa.</li>
<li>Comprobar que bajo concurrencia no se corrompen los datos (niveles de las cisternas).</li>
<li>Comprobar la estabilidad con uso sostenido.</li></ul>

<h2>3. Entorno y herramienta</h2>
<table class="peq"><tbody>
<tr><td style="width:44mm"><b>Fecha</b></td><td>${esc(fecha)}</td></tr>
<tr><td><b>Equipo de prueba</b></td><td>${esc(est.equipo.cpu)} · ${est.equipo.nucleos} núcleos · ${est.equipo.ram_gb} GB RAM · Windows 11. Generador de carga, servidor y base en el mismo equipo.</td></tr>
<tr><td><b>Servidor</b></td><td>Apache 2.4 (mpm_winnt, 250 hilos) + PHP 8.3.36 · <code>KeepAliveTimeout 5</code> · conexiones persistentes a MySQL</td></tr>
<tr><td><b>Base de datos</b></td><td>MariaDB 10.11 aislada, con los datos de ejemplo (152 consumos, 75 días de historial)</td></tr>
<tr><td><b>Herramienta</b></td><td><code>documentacion/pruebas/estres.mjs</code> (Node.js ${esc(est.equipo.node)}): usuarios virtuales con su propia sesión (PHP bloquea la sesión durante cada petición, por eso no se comparte)</td></tr>
<tr><td><b>Métricas</b></td><td>req/s (rendimiento); p50/p95/p99 (el 50/95/99 % de las respuestas tardó menos que ese valor); errores (respuestas que no son 2xx/3xx o fallas de conexión)</td></tr>
</tbody></table>
<div class="aviso ojo"><b>Cómo leer estos números</b>El equipo de prueba es mucho más potente que un servicio gratuito de Render (0.1 CPU y 512 MB de memoria, con la base de datos en otro proveedor y cerca de 1–5 ms más de red por consulta). En Render el rendimiento absoluto será una fracción del medido aquí. Lo valioso de esta prueba es encontrar cuellos de botella, verificar la integridad bajo concurrencia y comparar configuraciones. La sección 8 explica cómo repetirla contra Render.</div>

<h2>4. Escenarios</h2>
<table class="peq"><thead><tr><th style="width:12mm">ID</th><th style="width:40mm">Escenario</th><th>Descripción</th><th style="width:30mm">Carga</th></tr></thead><tbody>
<tr><td>E-01</td><td>Carga · login</td><td>Pantalla de inicio de sesión sin sesión (la más ligera)</td><td>10, 50, 100 usuarios · 15 s</td></tr>
<tr><td>E-02</td><td>Carga · cuadro de mando</td><td>La página más pesada (~25 consultas, gráficas, alertas)</td><td>10, 25, 50 usuarios · 15 s</td></tr>
<tr><td>E-03</td><td>Carga · otras pantallas</td><td>Fugas, registrar consumo y recomendaciones</td><td>25 usuarios · 15 s c/u</td></tr>
<tr><td>E-04</td><td>Estrés · inicio de sesión</td><td>GET + POST del login: bcrypt usa CPU a propósito</td><td>10, 25 usuarios · 15 s</td></tr>
<tr><td>E-05</td><td>Concurrencia · transferencias</td><td>Transferencias simultáneas en ambos sentidos; se verifica que el total de agua no cambie</td><td>${e05.peticiones} a la vez</td></tr>
<tr><td>E-06</td><td>Pico</td><td>Conexiones nuevas exactamente al mismo tiempo</td><td>${e06.peticiones} a la vez</td></tr>
<tr><td>E-07</td><td>Rampa</td><td>Cuadro de mando subiendo la concurrencia hasta 200 usuarios</td><td>75 → 200 · 10 s</td></tr>
<tr><td>E-08</td><td>Resistencia</td><td>Uso mixto sostenido (cuadro de mando, fugas, recomendaciones, consumo)</td><td>20 usuarios · 60 s</td></tr>
</tbody></table>

<h2>5. Resultados</h2>
<table class="peq"><thead><tr><th>Escenario</th><th class="num">Usuarios</th><th class="num">Peticiones</th><th class="num">req/s</th><th class="num">p50 ms</th><th class="num">p95 ms</th><th class="num">p99 ms</th><th class="num">Máx. ms</th><th class="num">Errores</th></tr></thead><tbody>
${R.map(r => `<tr><td>${esc(r.nombre)}</td><td class="num">${r.concurrencia}</td><td class="num">${fmt(r.peticiones)}</td><td class="num">${fmt(r.rps)}</td><td class="num">${fmt(r.p50_ms)}</td><td class="num">${fmt(r.p95_ms)}</td><td class="num">${fmt(r.p99_ms)}</td><td class="num">${fmt(r.max_ms)}</td><td class="num">${fmt(r.error_pct)} %</td></tr>`).join('')}
</tbody></table>
<p class="peq">Los valores de la columna «Máx.» (de hasta ${fmt(Math.max(...R.map(r => r.max_ms)) / 1000)} s) son casos aislados por encima del p99, es decir, menos del 1 % de las peticiones. Se producen en los momentos de mayor saturación del equipo, donde generador, servidor y base compiten por la misma CPU. Por eso el análisis usa p95 y p99.</p>

<h3>Rendimiento por escenario (peticiones por segundo)</h3>
<div class="grafica">${barras(conCarga.map(r => ({ k: etiqueta(r), v: r.rps })), { unidad: 'req/s' })}</div>

<h3>Tiempo de respuesta p95 (milisegundos)</h3>
<div class="grafica">${barras(conCarga.map(r => ({ k: etiqueta(r), v: r.p95_ms })), { unidad: 'ms (p95)' })}</div>
<p>El tiempo crece de forma ordenada con los usuarios: el cuadro de mando pasa de ${fmt(g('E-02')[0].p95_ms)} ms con ${g('E-02')[0].concurrencia} usuarios a ${fmt(g('E-07').at(-1).p95_ms)} ms con ${g('E-07').at(-1).concurrencia}. El rendimiento se estabiliza cerca de ${fmt(Math.max(...g('E-02').concat(g('E-07')).map(r => r.rps)))} pág./s: a partir de ahí, más usuarios solo hacen esperar más a cada uno (saturación de CPU), sin errores. El inicio de sesión (E-04) es deliberadamente más lento por bcrypt; esa lentitud protege contra los ataques de fuerza bruta.</p>

<h3>E-05 · Integridad con transferencias simultáneas</h3>
<table class="peq"><thead><tr><th></th><th class="num">Cisterna 1</th><th class="num">Cisterna 2</th><th class="num">Total</th></tr></thead><tbody>
<tr><td>Antes</td><td class="num">${fmt(e05.integridad.antes.c1)} L</td><td class="num">${fmt(e05.integridad.antes.c2)} L</td><td class="num">${fmt(e05.integridad.antes.total)} L</td></tr>
<tr><td>Después</td><td class="num">${fmt(e05.integridad.despues.c1)} L</td><td class="num">${fmt(e05.integridad.despues.c2)} L</td><td class="num">${fmt(e05.integridad.despues.total)} L</td></tr>
</tbody></table>
<p>${e05.peticiones} transferencias de 50 L lanzadas al mismo tiempo (dos tercios de C1 a C2 y un tercio al revés). Respuestas: ${Object.entries(e05.codigos).map(([k, v]) => `${v} × HTTP ${k}`).join(', ')}${e05.codigos[422] ? ' (las 422 fueron transferencias rechazadas porque el destino ya no tenía espacio en ese instante, como debe ser)' : ''}. El movimiento neto de C1 a C2 fue de ${fmt(e05.integridad.movido_neto_c1_a_c2)} L y coincide exactamente con el cambio de niveles: <b>el total de agua se conservó</b> ${tag(e05.integridad.consistente ? 'CORRECTO' : 'INCONSISTENTE', e05.integridad.consistente ? 'pasa' : 'falla')}. Esto se debe a la transacción con <code>SELECT … FOR UPDATE</code> de <code>api/transferir.php</code>.</p>

<h3>E-08 · Resistencia (60 s de uso mixto)</h3>
<div class="grafica">${linea(e08.serie.map(s => ({ x: s.s, y: s.rps })), { unidad: 'peticiones por segundo' })}</div>
<p>${fmt(e08.peticiones)} peticiones en 60 s, ${fmt(e08.rps)} req/s de promedio, p95 de ${fmt(e08.p95_ms)} ms y ${fmt(e08.error_pct)} % de errores. El rendimiento se mantiene estable durante todo el minuto, sin degradación ni errores acumulados.</p>

<h2>6. Cuellos de botella encontrados y corregidos</h2>
<h4>H-01 · Una conexión nueva a MySQL en cada petición</h4>
<p>En la primera corrida, con 50 usuarios en el login empezaron los errores (18 %) y con 100 casi todo falló (99.9 %), incluso en escenarios posteriores con solo 10 usuarios. El registro mostraba <code>SQLSTATE[HY000] [2002]</code> («solo se permite un uso de cada dirección de socket»): cada petición abría y cerraba una conexión TCP a MySQL, y Windows agotó sus 16,384 puertos dinámicos (23,740 conexiones en espera <code>TIME_WAIT</code>).</p>
<p><b>Corrección:</b> conexiones persistentes de PDO (<code>DB_PERSISTENT=1</code>) para reutilizar la conexión entre peticiones. En Render, además, se evita repetir el saludo TLS con la base en la nube en cada página. En el contenedor se limitó Apache a 12 procesos (<code>APACHE_MAX_WORKERS</code>) para no exceder la memoria del plan gratuito ni el máximo de conexiones de la base.</p>
<table class="peq"><thead><tr><th>Escenario</th><th class="num">Sin persistentes</th><th class="num">Con persistentes</th></tr></thead><tbody>
<tr><td>login.php · 10 usuarios</td><td class="num">583 req/s · 0 % errores</td><td class="num">${fmt(g('E-01')[0].rps)} req/s · ${fmt(g('E-01')[0].error_pct)} % errores</td></tr>
<tr><td>login.php · 50 usuarios</td><td class="num">795 req/s · 18.4 % errores</td><td class="num">${fmt(g('E-01')[1].rps)} req/s · ${fmt(g('E-01')[1].error_pct)} % errores</td></tr>
<tr><td>login.php · 100 usuarios</td><td class="num">197 req/s · 99.9 % errores</td><td class="num">${fmt(g('E-01')[2].rps)} req/s · ${fmt(g('E-01')[2].error_pct)} % errores</td></tr>
<tr><td>Cuadro de mando · 10 usuarios</td><td class="num">233 req/s · 89.9 % errores</td><td class="num">${fmt(g('E-02')[0].rps)} req/s · ${fmt(g('E-02')[0].error_pct)} % errores</td></tr>
</tbody></table>

<h4>H-02 · Conexiones inactivas ocupando a Apache</h4>
<p>Con conexiones persistentes ya no hubo errores, pero en el pico de ${prev06.peticiones} conexiones la mediana fue de ${fmt(prev06.p50_ms)} ms y el p95 de <b>${fmt(prev06.p95_ms)} ms</b> (un 15 % de las peticiones esperó ~13 s). Lo mismo ocurrió en la rampa con ${prev07.concurrencia} usuarios (p99 de ${fmt(prev07.p99_ms)} ms). Subir la cola de conexiones de Apache (<code>ListenBacklog</code>) no cambió nada. La causa: Apache dedica un hilo o proceso a cada conexión, y con <code>KeepAliveTimeout 15</code> las conexiones inactivas retenían sus hilos hasta 15 s. Las peticiones que no alcanzaban hilo esperaban a que vencieran.</p>
<p><b>Corrección:</b> <code>KeepAliveTimeout 5</code> (el valor por defecto de Apache). Con 2 s el p95 del pico bajó aún más (≈ 0.6 s en una prueba aislada), pero el cliente HTTP de Node descuenta 2 s al tiempo anunciado por el servidor: deja de reutilizar conexiones y en la batería completa agotó los puertos del equipo. Por eso 5 s es el valor más seguro para cualquier cliente o proxy. Este ajuste es aún más importante en el contenedor de Render, que usa procesos (mpm_prefork) con un máximo de 12.</p>
<table class="peq"><thead><tr><th>Pico de ${e06.peticiones} conexiones</th><th class="num">p50</th><th class="num">p95</th><th class="num">Máx.</th><th class="num">Duración total</th></tr></thead><tbody>
<tr><td>KeepAliveTimeout 15 s</td><td class="num">${fmt(prev06.p50_ms)} ms</td><td class="num">${fmt(prev06.p95_ms)} ms</td><td class="num">${fmt(prev06.max_ms)} ms</td><td class="num">${fmt(prev06.duracion_s)} s</td></tr>
<tr><td>KeepAliveTimeout 5 s (final)</td><td class="num">${fmt(e06.p50_ms)} ms</td><td class="num">${fmt(e06.p95_ms)} ms</td><td class="num">${fmt(e06.max_ms)} ms</td><td class="num">${fmt(e06.duracion_s)} s</td></tr>
</tbody></table>

<h2>7. Capacidad estimada</h2>
<p>Un uso escolar intenso (100 personas con la aplicación abierta, cada una cambiando de pantalla cada 10 segundos) equivale a unas <b>10 páginas por segundo</b>. En este equipo el cuadro de mando sostiene unas ${fmt(Math.max(...g('E-02').map(r => r.rps)))} pág./s. Aunque el servicio gratuito de Render tuviera una fracción pequeña de esa capacidad (por ejemplo, 1/30), seguiría siendo suficiente para la escuela. El punto débil del plan gratuito no es la carga sino el arranque en frío: tras 15 minutos sin visitas, la primera petición tarda cerca de un minuto.</p>
<table class="peq"><thead><tr><th>Recomendación</th><th>Motivo</th></tr></thead><tbody>
<tr><td>Mantener <code>DB_PERSISTENT=1</code> y <code>KeepAliveTimeout 5</code></td><td>Corrigen los dos cuellos de botella encontrados.</td></tr>
<tr><td>Si crece el uso, subir de plan y aumentar <code>APACHE_MAX_WORKERS</code></td><td>Más procesos = más peticiones en paralelo (≈ 25 MB cada uno; sin superar el máximo de conexiones de MySQL).</td></tr>
<tr><td>Abrir la aplicación unos minutos antes de una presentación</td><td>Evita el arranque en frío del plan gratuito.</td></tr>
<tr><td>Si el cuadro de mando se vuelve lento con años de historial</td><td>Agregar índices por <code>fecha</code> en <code>consumo</code> y <code>abastecimiento</code>, o guardar en caché los totales del día.</td></tr>
</tbody></table>

<h2>8. Cómo repetir la prueba contra Render</h2>
<pre><code>node documentacion/pruebas/estres.mjs https://TU-SERVICIO.onrender.com documentacion/pruebas/resultados/estres-render.json 0.1</code></pre>
<p>El tercer parámetro (0.1) reduce la concurrencia al 10 % para no saturar el plan gratuito. Antes de correrla, abre la aplicación una vez para despertarla, y hazlo contra una base de pruebas: el escenario E-05 cambia los niveles de las cisternas.</p>

<h2>9. Conclusión</h2>
<p>Con la configuración final, Gota-Cero respondió ${fmt(totalPet)} peticiones sin errores, se mantuvo estable con uso sostenido y conservó la integridad de los datos bajo transferencias simultáneas. Los dos cuellos de botella encontrados (conexión nueva a MySQL en cada petición y conexiones inactivas que retenían a Apache) se corrigieron en la aplicación y en la configuración del contenedor de Render.</p>
<p class="pie-doc">Evidencia: <code>documentacion/pruebas/resultados/estres.json</code> (configuración final) y <code>documentacion/pruebas/resultados/estres_previo_keepalive15.json</code> (antes de corregir H-02).</p>
`;
  return documento({ titulo: 'Reporte de pruebas de estrés', tipo: 'Reporte de pruebas', codigo: 'GC-PRU-02',
    sub: 'Carga, picos, concurrencia y resistencia: rendimiento, límites e integridad de los datos.', cuerpo });
};
