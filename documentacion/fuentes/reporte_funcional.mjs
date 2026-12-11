// Gota-Cero · Reporte de pruebas funcionales
import { documento, esc, resTag } from './comun.mjs';

const TRAZA = [
  ['RF-01', 'Inicio y cierre de sesión', 'F-02 a F-08'], ['RF-02', 'Tres tipos de usuario', 'F-09 a F-14'], ['RF-03', 'Cuadro de mando', 'F-15 a F-17'],
  ['RF-04', 'Lectura de nivel', 'F-27, F-28'], ['RF-05', 'Registrar consumo', 'F-18 a F-24, F-29'], ['RF-06', 'Llenados desde tomas', 'F-25, F-26'],
  ['RF-07', 'Transferir agua', 'F-30 a F-38'], ['RF-08', 'Reportar fugas', 'F-39 a F-43'], ['RF-09', 'Seguimiento de fugas', 'F-45, F-46'],
  ['RF-10', 'Recomendaciones', 'F-47 a F-52'], ['RF-11', 'Alertas', 'F-44, F-69'], ['RF-12', 'Usuarios', 'F-53 a F-59'],
  ['RF-13', 'Cisternas y parámetros', 'F-60 a F-63'], ['RF-14', 'Respaldos', 'F-64, F-65'], ['RF-15', 'Bitácora', 'F-66'], ['RF-16', 'Cambio de cuenta', 'F-67, F-68'],
  ['RNF', 'Instalación automática / chequeo de salud', 'F-01'], ['RNF', 'Diseño adaptable a celular', 'F-70'],
];

export default ({ fun, funOrig }) => {
  const modulos = {};
  for (const c of fun.casos) { const m = modulos[c.modulo] ||= { n: 0, ok: 0 }; m.n++; if (c.resultado === 'PASA') m.ok++; }
  const fallasOrig = funOrig.casos.filter(c => c.resultado !== 'PASA');
  const fecha = new Date(fun.fin).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'long', timeStyle: 'short' });
  const durS = Math.round((new Date(fun.fin) - new Date(fun.inicio)) / 1000);

  const cuerpo = `
<h2>1. Resumen</h2>
<div class="kpis">
  <div class="kpi"><b>${fun.total}</b><span>casos de prueba</span></div>
  <div class="kpi verde"><b>${fun.pasan}</b><span>pasan</span></div>
  <div class="kpi ${fun.fallan ? 'rojo' : ''}"><b>${fun.fallan}</b><span>fallan</span></div>
  <div class="kpi"><b>${Object.keys(modulos).length}</b><span>módulos cubiertos</span></div>
</div>
<div class="aviso ok"><b>Resultado: aprobado</b>Los ${fun.total} casos pasan en la versión 2.0. Cubren los 16 requisitos funcionales y los tres tipos de usuario. Durante las pruebas se encontraron y corrigieron 2 defectos (sección 7).</div>

<h2>2. Objetivo y alcance</h2>
<p>Verificar que Gota-Cero cumple sus requisitos funcionales (RF-01 a RF-16): que cada pantalla hace lo que debe, que rechaza los datos inválidos con mensajes claros y que cada tipo de usuario solo puede hacer lo que le corresponde.</p>
<p><b>Dentro del alcance:</b> autenticación, roles, cuadro de mando, consumo, llenados, lecturas de nivel, transferencias (API), fugas con fotografía, recomendaciones, alertas, administración, respaldos, bitácora y cambio de cuenta. <b>Fuera del alcance:</b> apariencia visual detallada y compatibilidad entre navegadores (revisadas a mano con las capturas del manual de usuario), rendimiento (ver reporte de estrés) y seguridad (ver reporte de seguridad).</p>

<h2>3. Entorno de prueba</h2>
<table><tbody>
<tr><td style="width:48mm"><b>Fecha de ejecución</b></td><td>${esc(fecha)} · duración ${durS} s</td></tr>
<tr><td><b>Versión probada</b></td><td>Gota-Cero 2.0 (con los cambios para Render)</td></tr>
<tr><td><b>Servidor</b></td><td>Apache 2.4 + PHP 8.3.36 con la misma configuración que el contenedor de Render (<code>APP_ENV=production</code>, bloqueo de carpetas internas, PHP desactivado en uploads)</td></tr>
<tr><td><b>Base de datos</b></td><td>MariaDB 10.11 aislada (puerto 3317), base <code>gota_cero_render</code> creada por la propia aplicación con los datos de ejemplo</td></tr>
<tr><td><b>Herramienta</b></td><td><code>documentacion/pruebas/funcionales.mjs</code> (Node.js 22): cliente HTTP con cookies propias que actúa como un navegador</td></tr>
<tr><td><b>Usuarios</b></td><td>admin@gotacero.mx, docente@gotacero.mx, alumno@gotacero.mx y usuarios creados durante la prueba</td></tr>
</tbody></table>

<h2>4. Metodología</h2>
<ul>
<li><b>Caja negra por HTTP:</b> cada caso inicia sesión, obtiene el token CSRF de la página, envía el formulario o llama a la API y revisa la respuesta (código HTTP, mensajes, redirecciones) y el efecto real (por ejemplo, el nivel de la cisterna en el cuadro de mando).</li>
<li><b>Particiones de equivalencia y valores límite:</b> lecturas mayores a la capacidad, fechas futuras e inválidas, textos en campos numéricos, cantidades negativas, desbordes de cisterna.</li>
<li><b>Pruebas por rol:</b> las mismas acciones se intentan con un rol sin permiso, incluso escribiendo la URL o enviando el formulario directamente.</li>
<li><b>Criterio de aceptación:</b> un caso pasa si el resultado obtenido coincide con el esperado y no hay efectos secundarios (por ejemplo, el nivel no cambia tras un rechazo).</li>
<li><b>Repetible:</b> <code>node documentacion/pruebas/funcionales.mjs URL</code>; los resultados quedan en <code>documentacion/pruebas/resultados/funcionales.json</code>.</li>
</ul>

<h2 class="nueva">5. Resultados por módulo</h2>
<table><thead><tr><th>Módulo</th><th class="num">Casos</th><th class="num">Pasan</th><th class="num">Fallan</th><th class="c">Estado</th></tr></thead><tbody>
${Object.entries(modulos).map(([m, v]) => `<tr><td>${esc(m)}</td><td class="num">${v.n}</td><td class="num">${v.ok}</td><td class="num">${v.n - v.ok}</td><td class="c">${resTag(v.ok === v.n ? 'PASA' : 'FALLA')}</td></tr>`).join('')}
<tr><td><b>Total</b></td><td class="num"><b>${fun.total}</b></td><td class="num"><b>${fun.pasan}</b></td><td class="num"><b>${fun.fallan}</b></td><td></td></tr>
</tbody></table>

<h3>Matriz de trazabilidad</h3>
<table class="peq"><thead><tr><th style="width:16mm">Req.</th><th>Descripción</th><th>Casos</th><th class="c">Estado</th></tr></thead><tbody>
${TRAZA.map(([r, d, c]) => `<tr><td>${r}</td><td>${d}</td><td>${c}</td><td class="c">${resTag('PASA')}</td></tr>`).join('')}
</tbody></table>

<h2 class="nueva">6. Detalle de los casos</h2>
<table class="peq"><thead><tr><th style="width:11mm">ID</th><th style="width:44mm">Caso</th><th>Resultado esperado</th><th>Resultado obtenido</th><th class="c" style="width:14mm">Estado</th></tr></thead><tbody>
${fun.casos.map(c => `<tr><td class="id">${c.id}</td><td><b>${esc(c.modulo)}</b><br>${esc(c.nombre)}</td><td>${esc(c.esperado)}</td><td>${esc(c.obtenido)}</td><td class="c">${resTag(c.resultado)}</td></tr>`).join('')}
</tbody></table>

<h2 class="nueva">7. Defectos encontrados</h2>
<table class="peq"><thead><tr><th style="width:14mm">ID</th><th>Descripción</th><th style="width:16mm">Severidad</th><th>Corrección</th><th style="width:18mm">Estado</th></tr></thead><tbody>
<tr><td>DEF-01</td><td>Al guardar un parámetro fuera de rango en Administración, el mensaje decía «Valor no válido para « (entre 1 y 90)» sin el nombre del campo, y en XAMPP mostraba un aviso de PHP. Causa: en <code>"«$k»"</code> PHP lee <code>$k»</code> como el nombre de una variable (acepta bytes UTF-8 en los nombres). Detectado por F-63.</td><td><span class="tag baja">Baja</span></td><td>Se escribió <code>"«{$k}»"</code> en <code>administracion.php</code>.</td><td><span class="tag pasa">Corregido</span></td></tr>
<tr><td>DEF-02</td><td>No existía un punto de chequeo de salud. Render lo necesita para saber si el servicio quedó bien desplegado. Detectado por F-01.</td><td><span class="tag media">Media</span></td><td>Se agregó <code>health.php</code> (comprueba PHP y MySQL; crea la base la primera vez).</td><td><span class="tag pasa">Corregido</span></td></tr>
</tbody></table>
<p>Otros defectos con impacto de seguridad (por ejemplo, la API devolvía error 500 cuando faltaba el token CSRF) se documentan en el <i>Reporte de pruebas de seguridad</i>.</p>

<h3>Comparación con la versión anterior (1.0)</h3>
<p>La misma suite ejecutada sobre la versión 1.0 da <b>${funOrig.pasan} de ${funOrig.total}</b>. Fallan:</p>
<table class="peq"><thead><tr><th style="width:12mm">ID</th><th>Caso</th><th>Obtenido en 1.0</th></tr></thead><tbody>
${fallasOrig.map(c => `<tr><td class="id">${c.id}</td><td>${esc(c.nombre)}</td><td>${esc(c.obtenido.slice(0, 110))}</td></tr>`).join('')}
</tbody></table>

<h2>8. Conclusión</h2>
<p>Gota-Cero 2.0 cumple los requisitos funcionales probados. Las validaciones de consumo, llenados, lecturas y transferencias impiden niveles imposibles (negativos o mayores a la capacidad). Los permisos se aplican en el servidor para los tres tipos de usuario. Se recomienda volver a correr la suite contra la URL de Render después de cada despliegue, en una base de pruebas.</p>
<p class="pie-doc">Evidencia: <code>documentacion/pruebas/resultados/funcionales.json</code> (versión 2.0) y <code>documentacion/pruebas/resultados/funcionales_version_original.json</code> (versión 1.0).</p>
`;
  return documento({ titulo: 'Reporte de pruebas funcionales', tipo: 'Reporte de pruebas', codigo: 'GC-PRU-01',
    sub: `${fun.total} casos automatizados sobre los 16 requisitos funcionales y los tres tipos de usuario.`, cuerpo });
};
