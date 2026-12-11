// Gota-Cero · Reporte de pruebas de seguridad
import { documento, esc, resTag, tag } from './comun.mjs';

const SEV = { Alta: 'alta', Media: 'media', Baja: 'baja', Info: 'info' };
const HALLAZGOS = [
  ['V-01', 'El script de la base de datos se podía descargar', 'Alta', 'A05', 'S-18',
    'Cualquier visitante podía abrir <code>/database/gota_cero.sql</code> y obtener la estructura, los datos de ejemplo y los hashes de las contraseñas de todos los usuarios.',
    '<code>.htaccess</code> raíz que niega <code>database/</code>, <code>config/</code>, <code>includes/</code>, <code>respaldos/</code>, <code>*.sql</code>, <code>*.md</code> y archivos ocultos; en Docker, además, <code>&lt;DirectoryMatch&gt;</code> en Apache.'],
  ['V-02', 'Sin límite de intentos de inicio de sesión', 'Alta', 'A07', 'S-29',
    'Se podían probar contraseñas sin límite (fuerza bruta o diccionario). La prueba hizo 8 intentos fallidos y luego entró con la correcta.',
    'Tabla <code>intento_login</code>: tras 5 fallos para un correo en 15 minutos se bloquea ese correo (HTTP 429), también en <code>api/cambiar_cuenta.php</code>.'],
  ['V-03', 'Contraseñas de prueba visibles en el login', 'Alta', 'A05 / A07', 'S-26',
    'La pantalla de inicio mostraba las contraseñas del administrador, docente y alumno. Publicada en internet, cualquiera podría entrar como administrador.',
    'El recuadro solo aparece fuera de producción (<code>SHOW_DEMO_USERS</code>). El manual de instalación exige cambiar las contraseñas de ejemplo.'],
  ['V-04', 'XSS basado en DOM en la transferencia de agua', 'Media', 'A03', 'S-09',
    '<code>transferir.js</code> insertaba el nombre de la cisterna con <code>innerHTML</code>. Un nombre como <code>&lt;img src=x onerror=…&gt;</code> ejecutaría código en el navegador de los docentes.',
    'Función <code>esc()</code> que escapa el texto antes de usar <code>innerHTML</code>; <code>textContent</code> en la lista; Content-Security-Policy.'],
  ['V-05', 'Faltaban encabezados de seguridad HTTP', 'Media', 'A05', 'S-24',
    'Sin X-Frame-Options ni CSP la aplicación podía cargarse dentro de otra página (clickjacking) y el navegador podía interpretar archivos con otro tipo.',
    'CSP, X-Frame-Options DENY, X-Content-Type-Options, Referrer-Policy, Permissions-Policy y HSTS bajo HTTPS.'],
  ['V-06', 'Cookie de sesión sin la bandera Secure', 'Media', 'A02 / A07', 'S-32',
    'Bajo HTTPS la cookie podía viajar también por HTTP sin cifrar.',
    'Cookie <code>GOTACERO</code> con Secure cuando la petición llega por HTTPS (detecta <code>X-Forwarded-Proto</code> del proxy de Render), además de HttpOnly, SameSite=Lax y <code>use_strict_mode</code>.'],
  ['V-07', 'Instalador con DROP DATABASE', 'Media', 'A04', 'F-01',
    'La creación automática ejecutaba <code>DROP DATABASE IF EXISTS gota_cero</code>. En un servidor compartido o con otro nombre de base podía borrar datos ajenos, y en la nube fallaba por falta de permisos.',
    'Se ignoran las sentencias DROP/CREATE DATABASE y USE; se instala dentro de <code>DB_NAME</code> solo si está vacía.'],
  ['V-08', 'Plantillas internas y README accesibles', 'Baja', 'A05', 'S-21, S-23',
    '<code>/includes/header.php</code> mostraba un error fatal con la ruta del servidor y <code>/README.md</code> exponía las contraseñas de ejemplo.',
    'Bloqueados por <code>.htaccess</code> y Apache.'],
  ['V-09', 'Versión de PHP expuesta', 'Baja', 'A05', 'S-25',
    'El encabezado <code>X-Powered-By: PHP/8.3.36</code> facilita buscar vulnerabilidades conocidas de esa versión.',
    '<code>header_remove(\'X-Powered-By\')</code>, <code>expose_php=Off</code>, <code>ServerTokens Prod</code>.'],
  ['V-10', 'Errores técnicos visibles y código 419 convertido en 500', 'Baja', 'A05 / A09', 'S-16',
    'La API devolvía el mensaje de la excepción de MySQL al usuario. Además, el código 419 (CSRF) no existe para Apache, que lo convertía en «500 Internal Server Error».',
    'Mensajes genéricos al usuario y detalle en <code>error_log</code>; CSRF responde 403; en producción no se muestra el detalle técnico de errores de base de datos.'],
  ['V-11', 'Validación laxa de identificadores en la API', 'Info', 'A03', 'S-04',
    'No era inyección SQL (se usan sentencias preparadas), pero <code>origen="1 OR 1=1"</code> se convertía en 1 y la transferencia se hacía.',
    'Validación estricta con <code>FILTER_VALIDATE_INT</code> (mínimo 1).'],
];

export default ({ seg, segOrig, segXampp }) => {
  const orig = Object.fromEntries(segOrig.casos.map(c => [c.id, c]));
  const xa = Object.fromEntries(segXampp.casos.map(c => [c.id, c]));
  const porSev = s => HALLAZGOS.filter(h => h[2] === s).length;
  const categorias = {};
  for (const c of seg.casos) { const k = c.modulo; (categorias[k] ||= { n: 0, ok: 0, okO: 0 }); categorias[k].n++; if (c.resultado === 'PASA') categorias[k].ok++; if (orig[c.id]?.resultado === 'PASA') categorias[k].okO++; }
  const fecha = new Date(seg.fin).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'long', timeStyle: 'short' });

  const cuerpo = `
<h2>1. Resumen ejecutivo</h2>
<div class="kpis">
  <div class="kpi"><b>${seg.total}</b><span>pruebas de seguridad</span></div>
  <div class="kpi rojo"><b>${segOrig.pasan}/${segOrig.total}</b><span>versión 1.0 (antes)</span></div>
  <div class="kpi verde"><b>${seg.pasan}/${seg.total}</b><span>versión 2.0 (después)</span></div>
  <div class="kpi"><b>${HALLAZGOS.length}</b><span>hallazgos corregidos</span></div>
</div>
<p>Se evaluó Gota-Cero con 36 pruebas basadas en el OWASP Top 10 (2021), automatizadas en <code>documentacion/pruebas/seguridad.mjs</code>, más una revisión del código fuente. La versión 1.0, preparada para XAMPP, resistió <b>${segOrig.pasan}</b> ataques. Sus bases eran sólidas: sentencias preparadas, escape de la salida, tokens CSRF, bcrypt y permisos en el servidor. Pero tenía fallas que serían graves al publicarla en internet.</p>
<p>Se corrigieron <b>${porSev('Alta')} hallazgos de severidad alta</b>, ${porSev('Media')} media, ${porSev('Baja')} baja y ${porSev('Info')} informativo. La versión 2.0 resiste las <b>${seg.pasan}</b> pruebas con la configuración de Render.</p>
<div class="aviso ok"><b>Resultado: apta para publicarse</b>Sin vulnerabilidades abiertas de severidad alta o media, con una condición: cambiar las contraseñas de las cuentas de ejemplo al publicar (Manual de instalación, paso 5).</div>

<h2>2. Alcance y metodología</h2>
<ul>
<li><b>Objetivo:</b> la aplicación completa (6 pantallas, 2 APIs, carga de archivos, respaldos) y la configuración del servidor.</li>
<li><b>Referencia:</b> OWASP Top 10 2021 y la guía de pruebas OWASP (WSTG).</li>
<li><b>Tipo:</b> pruebas dinámicas de caja negra con usuarios de cada rol, más revisión estática del código (PHP, JavaScript, configuración de Apache).</li>
<li><b>Fecha:</b> ${esc(fecha)}</li>
<li><b>Criterio:</b> una prueba <b>PASA</b> cuando la aplicación resiste el ataque (lo rechaza, escapa el contenido o no expone información).</li>
</ul>
<table class="peq"><thead><tr><th>Entorno</th><th>Descripción</th><th class="num">Resultado</th></tr></thead><tbody>
<tr><td>Versión 1.0 (antes)</td><td>Código original con configuración tipo XAMPP</td><td class="num">${segOrig.pasan}/${segOrig.total}</td></tr>
<tr><td>Versión 2.0 · producción</td><td>Configuración idéntica al contenedor de Render (<code>APP_ENV=production</code>)</td><td class="num">${seg.pasan}/${seg.total}</td></tr>
<tr><td>Versión 2.0 · modo XAMPP</td><td>Solo con <code>.htaccess</code>, sin variables de entorno (uso local)</td><td class="num">${segXampp.pasan}/${segXampp.total}</td></tr>
</tbody></table>
<p class="peq">En modo XAMPP la única prueba que no pasa es S-26: en modo local las contraseñas de prueba se muestran a propósito para la demostración en clase.</p>

<h2 class="nueva">3. Hallazgos y correcciones</h2>
<table class="peq"><thead><tr><th style="width:11mm">ID</th><th style="width:34mm">Hallazgo</th><th style="width:15mm">Sev.</th><th>Descripción e impacto</th><th>Corrección aplicada</th></tr></thead><tbody>
${HALLAZGOS.map(([id, t, s, ow, pr, d, c]) => `<tr><td class="id">${id}</td><td><b>${t}</b><br><span class="peq">${ow} · ${pr}</span></td><td>${tag(s, SEV[s])}</td><td>${d}</td><td>${c}</td></tr>`).join('')}
</tbody></table>
<p class="peq">Severidad estimada según el impacto si la aplicación está publicada en internet: <b>Alta</b> = acceso a cuentas o datos sin autorización; <b>Media</b> = requiere condiciones adicionales; <b>Baja</b> = facilita otros ataques; <b>Info</b> = mejora preventiva.</p>

<h2 class="nueva">4. Resultados por categoría</h2>
<table><thead><tr><th>Categoría OWASP</th><th class="num">Pruebas</th><th class="num">Pasan 1.0</th><th class="num">Pasan 2.0</th></tr></thead><tbody>
${Object.entries(categorias).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${v.n}</td><td class="num">${v.okO}</td><td class="num">${v.ok}</td></tr>`).join('')}
</tbody></table>

<h2>5. Detalle de las pruebas</h2>
<table class="peq"><thead><tr><th style="width:10mm">ID</th><th style="width:48mm">Ataque</th><th>Esperado</th><th>Obtenido (2.0)</th><th class="c" style="width:13mm">1.0</th><th class="c" style="width:13mm">2.0</th></tr></thead><tbody>
${seg.casos.map(c => `<tr><td class="id">${c.id}</td><td><b>${esc(c.modulo)}</b><br>${esc(c.nombre)}</td><td>${esc(c.esperado)}</td><td>${esc(c.obtenido)}${orig[c.id]?.resultado !== 'PASA' ? `<br><span class="peq" style="color:#c62828">1.0: ${esc(orig[c.id]?.obtenido || '')}</span>` : ''}</td><td class="c">${resTag(orig[c.id]?.resultado)}</td><td class="c">${resTag(c.resultado)}</td></tr>`).join('')}
</tbody></table>

<h2 class="nueva">6. Controles que ya funcionaban bien</h2>
<ul>
<li><b>Inyección SQL:</b> todas las consultas usan PDO con sentencias preparadas reales (<code>ATTR_EMULATE_PREPARES=false</code>). Ningún payload clásico ni ciego por tiempo tuvo efecto (S-01 a S-04).</li>
<li><b>XSS reflejado y almacenado:</b> toda la salida pasa por <code>htmlspecialchars</code> con <code>ENT_QUOTES</code> (S-05 a S-08).</li>
<li><b>CSRF:</b> token aleatorio de 128 bits comparado con <code>hash_equals</code> en todos los formularios y APIs (S-16, S-17).</li>
<li><b>Control de acceso:</b> cada pantalla y acción comprueba el rol en el servidor; el alumno no puede transferir, crear usuarios ni cambiar estados, y el docente no puede escalar a administrador (S-10 a S-15).</li>
<li><b>Carga de archivos:</b> tipo real con <code>finfo</code>, <code>getimagesize</code>, nombre aleatorio y PHP desactivado en <code>uploads/</code>. Ni un PHP disfrazado ni una imagen políglota se ejecutaron (S-27, S-28).</li>
<li><b>Sesiones:</b> el ID cambia al iniciar sesión y la sesión se destruye al salir (S-30, S-31).</li>
<li><b>Contraseñas:</b> bcrypt con costo 10 y sal aleatoria; ninguna en texto plano, ni siquiera en los respaldos (S-33).</li>
<li><b>Rutas y redirecciones:</b> los respaldos se validan con una expresión regular estricta y el logout solo redirige dentro del sitio (S-34, S-35).</li>
</ul>

<h2>7. Riesgos residuales y recomendaciones</h2>
<table class="peq"><thead><tr><th style="width:56mm">Riesgo</th><th style="width:15mm">Nivel</th><th>Recomendación</th></tr></thead><tbody>
<tr><td>Contraseñas de ejemplo conocidas públicamente</td><td>${tag('Alta', 'alta')}</td><td>Cambiarlas al publicar (obligatorio). Desactivar las cuentas de ejemplo que no se usen.</td></tr>
<tr><td>La CSP permite <code>'unsafe-inline'</code></td><td>${tag('Baja', 'baja')}</td><td>Mover los scripts y estilos en línea a archivos y usar <i>nonces</i> para quitar <code>'unsafe-inline'</code>.</td></tr>
<tr><td>Sin autenticación en dos pasos</td><td>${tag('Baja', 'baja')}</td><td>Agregar 2FA (TOTP) para administradores.</td></tr>
<tr><td>El bloqueo por intentos puede usarse para bloquear a otra persona 15 minutos</td><td>${tag('Baja', 'baja')}</td><td>Aceptable para el contexto escolar; si se abusa, limitar también por IP.</td></tr>
<tr><td>Cerrar sesión funciona con GET (otro sitio podría cerrar tu sesión)</td><td>${tag('Baja', 'baja')}</td><td>Cambiar a un formulario POST con token.</td></tr>
<tr><td>Las fotos conservan sus metadatos (pueden incluir ubicación GPS)</td><td>${tag('Baja', 'baja')}</td><td>Volver a codificar la imagen con GD para eliminar los metadatos EXIF.</td></tr>
<tr><td>El administrador ve el hash completo de las contraseñas (atributo <code>title</code>)</td><td>${tag('Info', 'info')}</td><td>Es una función didáctica pedida por el proyecto; bcrypt lo hace impráctico de revertir. Mostrar solo el prefijo si no se necesita.</td></tr>
<tr><td>Dependencias y sistema base</td><td>${tag('Info', 'info')}</td><td>Chart.js 4.4.1 local (sin vulnerabilidades conocidas a la fecha de la prueba). Redesplegar periódicamente para tomar parches de <code>php:8.3-apache</code>.</td></tr>
<tr><td>Credenciales de la base</td><td>${tag('Info', 'info')}</td><td>Solo en variables de entorno de Render (nunca en el repositorio); conexión cifrada con TLS y certificado CA.</td></tr>
</tbody></table>

<h2>8. Conclusión</h2>
<p>Después de las correcciones, Gota-Cero 2.0 resiste las 36 pruebas en la configuración de producción y no tiene vulnerabilidades abiertas de severidad alta o media. Las mejoras más importantes para la publicación en internet fueron bloquear los archivos internos, limitar los intentos de inicio de sesión, ocultar las contraseñas de prueba y agregar los encabezados de seguridad. Se recomienda repetir esta suite contra la URL de Render después de cada cambio importante: <code>node documentacion/pruebas/seguridad.mjs https://TU-SERVICIO.onrender.com</code>.</p>
<p class="pie-doc">Evidencia: <code>documentacion/pruebas/resultados/seguridad.json</code> (2.0 producción), <code>seguridad_version_original.json</code> (1.0) y <code>seguridad_modo_xampp.json</code> (2.0 local).</p>
`;
  return documento({ titulo: 'Reporte de pruebas de seguridad', tipo: 'Reporte de pruebas', codigo: 'GC-PRU-03',
    sub: '36 pruebas basadas en OWASP Top 10: hallazgos, correcciones y comparación antes/después.', cuerpo });
};
