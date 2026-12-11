// Gota-Cero · Manual de instalación
import { documento } from './comun.mjs';

const paso = (n, t) => `<div class="paso"><div class="n">${n}</div><div>${t}</div></div>`;

const cuerpo = `
<h2>Contenido</h2>
<ol class="indice">
<li>Requisitos</li><li>Instalación local con XAMPP</li><li>Publicación en Render: panorama</li><li>Paso 1 · Base de datos MySQL en Aiven</li>
<li>Paso 2 · Subir el código a GitHub</li><li>Paso 3 · Crear el servicio en Render</li><li>Paso 4 · Verificar la publicación</li><li>Paso 5 · Asegurar la aplicación publicada</li>
<li>Opciones adicionales</li><li>Actualizar la aplicación</li><li>Respaldos y restauración</li><li>Ejecutar las pruebas automatizadas</li><li>Solución de problemas</li><li>Lista de verificación final</li>
</ol>

<h2 style="margin-top:8mm">1. Requisitos</h2>
<table><thead><tr><th>Para…</th><th>Necesitas</th></tr></thead><tbody>
<tr><td>Usarla en una computadora (local)</td><td>Windows 10/11, <b>XAMPP 8.x</b> (Apache + PHP 8 + MySQL/MariaDB) y un navegador actual (Edge, Chrome o Firefox).</td></tr>
<tr><td>Publicarla en internet</td><td>Una cuenta de <b>GitHub</b>, una cuenta de <b>Render</b> y una base <b>MySQL</b> en la nube (en este manual, <b>Aiven</b>, plan gratuito). Las tres se crean gratis con un correo.</td></tr>
<tr><td>Correr las pruebas</td><td><b>Node.js 18</b> o superior.</td></tr>
</tbody></table>
<p>La carpeta del proyecto contiene:</p>
<pre><code>gota-cero/
├── app/                (la aplicación: todo lo que hace funcionar el sistema)
│   ├── index.php, login.php, registrar_consumo.php, reportar_fuga.php, recomendaciones.php …
│   ├── api/   config/   includes/   assets/   database/gota_cero.sql
│   └── uploads/fugas/   respaldos/   health.php   .htaccess
├── documentacion/      (los 6 PDF)
│   ├── capturas/   fuentes/   herramientas/
│   └── pruebas/        (pruebas automatizadas y sus resultados)
├── Dockerfile   docker/   render.yaml   (publicación en Render; deben quedar en la raíz)
└── README.md   .env.example   .gitignore   .dockerignore</code></pre>

<h2 class="nueva">2. Instalación local con XAMPP</h2>
${paso(1, 'Descarga e instala XAMPP desde <b>apachefriends.org</b> (versión con PHP 8). Acepta las opciones por defecto; queda en <code>C:\\xampp</code>.')}
${paso(2, 'Copia la carpeta <code>app</code> (dentro de <code>gota-cero</code>) a <code>C:\\xampp\\htdocs\\</code> y cámbiale el nombre a <code>gota-cero</code>. Debe quedar <code>C:\\xampp\\htdocs\\gota-cero\\index.php</code>.')}
${paso(3, 'Abre el <b>XAMPP Control Panel</b> y presiona <b>Start</b> en <b>Apache</b> y en <b>MySQL</b>. Ambos deben ponerse en verde.')}
${paso(4, 'En el navegador abre <code>http://localhost/gota-cero/</code>. La primera vez la aplicación crea sola la base <code>gota_cero</code> con 14 tablas y datos de ejemplo (tarda unos segundos).')}
${paso(5, 'Entra con alguna de las cuentas de prueba. En modo local se muestran en el recuadro <i>Usuarios de prueba</i> de la pantalla de inicio de sesión.')}
<table><thead><tr><th>Tipo</th><th>Correo</th><th>Contraseña</th></tr></thead><tbody>
<tr><td>Administrador</td><td>admin@gotacero.mx</td><td>Admin2026!</td></tr>
<tr><td>Docente</td><td>docente@gotacero.mx</td><td>Docente2026!</td></tr>
<tr><td>Alumno</td><td>alumno@gotacero.mx</td><td>Alumno2026!</td></tr>
</tbody></table>
<div class="aviso"><b>Importar la base a mano (opcional)</b>Si prefieres crearla tú: abre <code>http://localhost/phpmyadmin</code> → pestaña <b>Importar</b> → elige <code>gota-cero/app/database/gota_cero.sql</code> → <b>Continuar</b>. Ojo: ese archivo borra y vuelve a crear la base <code>gota_cero</code>.</div>
<div class="aviso ojo"><b>¿MySQL usa otro puerto o tiene contraseña?</b>Cambia <code>DB_PORT</code> o <code>DB_PASS</code> en <code>config/db.php</code>, o define las variables de entorno equivalentes. Si la página dice «MySQL no está encendido», revisa el paso 3.</div>

<h2 class="nueva">3. Publicación en Render: panorama</h2>
<p>Render no ejecuta PHP directamente ni ofrece MySQL administrado. Por eso la aplicación se publica como un <b>contenedor Docker</b> (Apache + PHP 8.3) y la base de datos vive en un servicio MySQL externo. Todo lo necesario ya viene en el proyecto: <code>Dockerfile</code>, carpeta <code>docker/</code>, <code>render.yaml</code> y <code>health.php</code>.</p>
<table><thead><tr><th>Pieza</th><th>Dónde</th><th>Plan sugerido</th><th>Costo</th></tr></thead><tbody>
<tr><td>Código fuente</td><td>GitHub (repositorio)</td><td>Gratis</td><td>$0</td></tr>
<tr><td>Aplicación web</td><td>Render · Web Service (Docker)</td><td>Free</td><td>$0</td></tr>
<tr><td>Base de datos</td><td>Aiven for MySQL</td><td>Free</td><td>$0</td></tr>
<tr><td><i>Opcional:</i> fotos permanentes</td><td>Render · disco persistente</td><td>Starter + disco</td><td>De pago</td></tr>
</tbody></table>
<div class="aviso ojo"><b>Limitaciones del plan gratuito de Render</b>
• El servicio se suspende tras 15 minutos sin visitas; la siguiente visita tarda cerca de un minuto en despertarlo. Ábrelo un par de minutos antes de una presentación.<br>
• El disco es temporal: las fotografías de fugas y los respaldos guardados en el servidor se borran al redesplegar o reiniciar. Los datos de la base (en Aiven) sí se conservan.<br>
• 512 MB de memoria y CPU compartida: suficiente para un grupo, no para cientos de usuarios simultáneos (ver Reporte de estrés).<br>
Las condiciones de los planes gratuitos pueden cambiar; revísalas en el sitio de cada proveedor.</div>

<h2>4. Paso 1 · Base de datos MySQL en Aiven</h2>
${paso(1, 'Entra a <b>console.aiven.io</b> y crea una cuenta (puedes usar tu cuenta de GitHub o Google).')}
${paso(2, 'Presiona <b>Create service</b> → elige <b>MySQL</b> → plan <b>Free</b>. Escoge una región de Estados Unidos (este), cerca de la región <i>Virginia</i> de Render. Ponle de nombre <code>gota-cero-db</code> y presiona <b>Create free service</b>.')}
${paso(3, 'Espera a que el estado diga <b>Running</b> (1–3 minutos). En <b>Overview → Connection information</b> copia: <b>Host</b>, <b>Port</b>, <b>User</b> (normalmente <code>avnadmin</code>), <b>Password</b> y <b>Database name</b> (normalmente <code>defaultdb</code>).')}
${paso(4, 'En la misma sección, en <b>CA certificate</b>, presiona <b>Show</b> o <b>Download</b> y guarda el texto completo, desde <code>-----BEGIN CERTIFICATE-----</code> hasta <code>-----END CERTIFICATE-----</code>.')}
<div class="aviso"><b>No necesitas importar nada</b>La base <code>defaultdb</code> ya existe y está vacía. La primera vez que Render abra la aplicación, Gota-Cero crea las 14 tablas y los datos de ejemplo automáticamente (sin borrar ninguna otra base).</div>
<p class="peq">Alternativas: cualquier MySQL 8 accesible por internet sirve (TiDB Cloud Serverless, Railway, un servidor propio). Para TiDB usa <code>DB_SSL=1</code> sin certificado.</p>

<h2 class="nueva">5. Paso 2 · Subir el código a GitHub</h2>
<p>Render despliega desde un repositorio. Elige una de estas dos formas:</p>
<h4>Opción A · GitHub Desktop (recomendada)</h4>
${paso(1, 'Instala <b>GitHub Desktop</b> (desktop.github.com) e inicia sesión con tu cuenta.')}
${paso(2, '<b>File → Add local repository</b> → elige la carpeta <code>gota-cero</code>. Si dice que no es un repositorio, presiona <b>create a repository</b> (deja <i>Git ignore</i> en <i>None</i>: el proyecto ya trae su <code>.gitignore</code>).')}
${paso(3, 'Escribe un resumen como «Versión para Render» y presiona <b>Commit to main</b>. Después presiona <b>Publish repository</b>. Puedes dejarlo <b>privado</b>.')}
<h4>Opción B · Desde la página de GitHub</h4>
${paso(1, 'En github.com presiona <b>New repository</b>, nombre <code>gota-cero</code>, privado, <b>sin</b> README. Crea el repositorio.')}
${paso(2, 'Presiona <b>uploading an existing file</b> y arrastra <b>el contenido</b> de la carpeta <code>gota-cero</code> (no la carpeta misma). Verifica que suban las carpetas <code>app/</code>, <code>docker/</code> y <code>documentacion/</code>, y en la raíz <code>Dockerfile</code> y <code>render.yaml</code>. Presiona <b>Commit changes</b>.')}
<div class="aviso mal"><b>Nunca subas contraseñas</b>No pongas la contraseña de Aiven en ningún archivo del repositorio. Se escribe solo en Render (paso 3). El archivo <code>.env.example</code> es solo una guía con valores de ejemplo.</div>

<h2>6. Paso 3 · Crear el servicio en Render</h2>
${paso(1, 'Entra a <b>dashboard.render.com</b>, crea tu cuenta y conecta tu GitHub cuando lo pida (<i>Connect GitHub</i>), dando acceso al repositorio <code>gota-cero</code>.')}
${paso(2, 'Presiona <b>New → Blueprint</b>, elige el repositorio <code>gota-cero</code>. Render lee <code>render.yaml</code> y propone un servicio web llamado <b>gota-cero</b> (Docker, plan Free, región Virginia).')}
${paso(3, 'Render pide los valores marcados como secretos. Llénalos con lo que copiaste de Aiven:')}
<table class="peq"><thead><tr><th style="width:38mm">Variable</th><th>Valor</th></tr></thead><tbody>
<tr><td>DB_HOST</td><td>Host de Aiven, p. ej. <code>gota-cero-db-tuusuario.aivencloud.com</code></td></tr>
<tr><td>DB_PORT</td><td>Puerto de Aiven, p. ej. <code>12691</code></td></tr>
<tr><td>DB_NAME</td><td><code>defaultdb</code></td></tr>
<tr><td>DB_USER</td><td><code>avnadmin</code></td></tr>
<tr><td>DB_PASS</td><td>La contraseña de Aiven</td></tr>
<tr><td>DB_SSL_CA_PEM</td><td>Todo el texto del certificado CA (con las líneas BEGIN/END)</td></tr>
</tbody></table>
<p>Ya vienen definidas: <code>APP_ENV=production</code>, <code>SHOW_DEMO_USERS=false</code> y <code>DB_SSL=1</code>.</p>
${paso(4, 'Presiona <b>Apply</b>. Render construye la imagen Docker (3–6 minutos la primera vez). Puedes seguir el avance en la pestaña <b>Logs</b> del servicio.')}
${paso(5, 'Cuando aparezca <b>Live</b>, la dirección pública queda arriba, del tipo <code>https://gota-cero.onrender.com</code> (Render puede agregar letras si el nombre ya está ocupado).')}
<div class="aviso"><b>Sin Blueprint</b>También puedes usar <b>New → Web Service</b>, elegir el repositorio, <b>Language: Docker</b>, plan Free, <b>Health Check Path</b> <code>/health.php</code> y agregar a mano las variables de la tabla anterior más <code>APP_ENV=production</code> y <code>DB_SSL=1</code>.</div>

<h2 class="nueva">7. Paso 4 · Verificar la publicación</h2>
${paso(1, 'Abre <code>https://TU-SERVICIO.onrender.com/health.php</code>. Debe responder <code>{"ok":true,"app":"gota-cero",…}</code>. La primera vez tarda más porque crea las tablas.')}
${paso(2, 'Abre la dirección principal. Debe aparecer la pantalla de inicio de sesión <b>sin</b> el recuadro de usuarios de prueba (está oculto en producción).')}
${paso(3, 'Entra como administrador (<code>admin@gotacero.mx</code> / <code>Admin2026!</code>) y revisa que el cuadro de mando muestre las dos cisternas.')}
${paso(4, 'Comprueba que estos archivos internos <b>no</b> se puedan abrir (deben dar error 403): <code>/database/gota_cero.sql</code>, <code>/config/db.php</code>, <code>/README.md</code>.')}
${paso(5, 'Opcional: desde tu computadora corre las pruebas funcionales contra la URL pública (sección 12).')}

<h2>8. Paso 5 · Asegurar la aplicación publicada</h2>
<div class="aviso mal"><b>Obligatorio antes de compartir la dirección</b>Las contraseñas de las cuentas de ejemplo aparecen en este manual y en el código. Cualquiera que las conozca podría entrar como administrador.</div>
${paso(1, 'Como administrador ve a <b>Administración → Usuarios</b> y, en cada cuenta de ejemplo (admin, docente, alumno, Laura Méndez, Diego Ramírez), escribe una <b>nueva contraseña</b> (8+ caracteres con letras y números) y presiona <b>Guardar</b>.')}
${paso(2, 'Crea las cuentas reales de los docentes y desactiva las de ejemplo que no uses (Estado → Inactivo).')}
${paso(3, 'Si para una demostración en clase quieres mostrar el recuadro de usuarios de prueba, en Render → <b>Environment</b> cambia <code>SHOW_DEMO_USERS</code> a <code>true</code>; regrésalo a <code>false</code> al terminar.')}

<h2>9. Opciones adicionales</h2>
<h4>Fotografías y respaldos permanentes (de pago)</h4>
<p>En Render, cambia el servicio a un plan de pago (Starter o superior) → <b>Disks → Add disk</b> con <i>Mount path</i> <code>/var/data</code> (1 GB basta) → agrega la variable <code>DATA_DIR=/var/data</code>. Al arrancar, el contenedor guarda ahí <code>uploads/fugas</code> y <code>respaldos</code>.</p>
<h4>Dominio propio</h4>
<p>Render → servicio → <b>Settings → Custom Domains</b>. Render emite el certificado HTTPS automáticamente.</p>
<h4>Más capacidad</h4>
<p>En planes con más memoria, aumenta <code>APACHE_MAX_WORKERS</code> (≈ 25 MB por proceso) sin rebasar el máximo de conexiones de tu base MySQL.</p>

<h2 class="nueva">10. Actualizar la aplicación</h2>
${paso(1, 'Haz los cambios en tu carpeta local y pruébalos en XAMPP.')}
${paso(2, 'En GitHub Desktop: <b>Commit to main</b> y luego <b>Push origin</b> (o sube los archivos cambiados desde la página de GitHub).')}
${paso(3, 'Render detecta el cambio y redespliega solo (<code>autoDeploy: true</code>). Para forzarlo: <b>Manual Deploy → Deploy latest commit</b>.')}
<p>Los cambios de estructura de la base (tablas nuevas) deben aplicarse también en Aiven; la aplicación ya crea por sí misma las tablas <code>transferencia</code> e <code>intento_login</code> si faltan.</p>

<h2>11. Respaldos y restauración</h2>
<h4>Crear un respaldo</h4>
<p>Como administrador: <b>Administración → Respaldos de la base de datos → Crear y descargar respaldo</b>. Se descarga <code>gota_cero_AAAAMMDD_HHMMSS.sql</code>. En Render guárdalo en tu computadora o en la nube: el que queda en el servidor se pierde al reiniciar (plan gratuito). Revisa también qué respaldos automáticos incluye tu plan de Aiven.</p>
<h4>Restaurar en XAMPP</h4>
<p>phpMyAdmin → base <code>gota_cero</code> → <b>Importar</b> → elige el <code>.sql</code> → <b>Continuar</b>.</p>
<h4>Restaurar en Aiven</h4>
<p>Con <b>MySQL Workbench</b> (o HeidiSQL/DBeaver): crea una conexión con el host, puerto, usuario y contraseña de Aiven, con SSL obligatorio y el archivo <code>ca.pem</code>; abre el respaldo y ejecútalo sobre <code>defaultdb</code>. Desde la terminal de XAMPP:</p>
<pre><code>C:\\xampp\\mysql\\bin\\mysql.exe --host=HOST --port=PUERTO --user=avnadmin --password --ssl-ca=C:/ruta/ca.pem defaultdb --execute="source C:/ruta/gota_cero_20261211_120000.sql"</code></pre>

<h2>12. Ejecutar las pruebas automatizadas</h2>
<p>Requieren Node.js 18+. Desde la carpeta del proyecto:</p>
<pre><code>node documentacion/pruebas/funcionales.mjs http://localhost/gota-cero
node documentacion/pruebas/seguridad.mjs  http://localhost/gota-cero
node documentacion/pruebas/estres.mjs     http://localhost/gota-cero

# Contra Render (en el estrés usa un factor bajo para no saturar el plan gratuito)
node documentacion/pruebas/funcionales.mjs https://TU-SERVICIO.onrender.com
node documentacion/pruebas/estres.mjs     https://TU-SERVICIO.onrender.com documentacion/pruebas/resultados/estres-render.json 0.1</code></pre>
<p>Los resultados quedan en <code>documentacion/pruebas/resultados/*.json</code>. Las pruebas crean usuarios y fugas de prueba; úsalas en una base de pruebas o restaura un respaldo después. La prueba de fuerza bruta bloquea 15 minutos solo la cuenta que crea para sí misma.</p>
<p>Para regenerar estos PDF: <code>node documentacion/herramientas/generar.mjs</code> (requiere Microsoft Edge o Google Chrome).</p>

<h2 class="nueva">13. Solución de problemas</h2>
<table class="peq"><thead><tr><th style="width:55mm">Síntoma</th><th>Causa probable y solución</th></tr></thead><tbody>
<tr><td>Local: «MySQL no está encendido»</td><td>Inicia MySQL en el XAMPP Control Panel. Si usa otro puerto (3307), cámbialo en <code>config/db.php</code>.</td></tr>
<tr><td>Local: «Usuario o contraseña de MySQL incorrectos»</td><td>Tu MySQL tiene contraseña: escríbela en <code>DB_PASS</code> de <code>config/db.php</code>.</td></tr>
<tr><td>Local: error 500 o página en blanco</td><td>Revisa <code>C:\\xampp\\apache\\logs\\error.log</code>. Verifica que <code>mod_rewrite</code> esté activo (lo está por defecto en XAMPP).</td></tr>
<tr><td>Render: el despliegue falla en «health check»</td><td>La aplicación no llega a MySQL. Revisa en <b>Logs</b> el mensaje <code>[Gota-Cero]</code>; confirma DB_HOST, DB_PORT, DB_USER, DB_PASS y que el servicio de Aiven esté <i>Running</i>.</td></tr>
<tr><td>Render: «MySQL no está encendido» o tiempo agotado</td><td>Host o puerto equivocados, o el servicio de Aiven está apagado (los planes gratuitos pueden apagarse por inactividad: enciéndelo desde su consola).</td></tr>
<tr><td>Render: error de SSL/certificado</td><td>Pega el certificado completo en <code>DB_SSL_CA_PEM</code> (con BEGIN/END). Para probar, puedes dejarlo vacío: la conexión sigue cifrada pero sin verificar el certificado.</td></tr>
<tr><td>Render: «Access denied for user»</td><td>Contraseña o usuario incorrectos. Vuelve a copiarlos de Aiven y guarda; Render redespliega solo.</td></tr>
<tr><td>Render: la primera visita tarda ~1 minuto</td><td>Es normal en el plan gratuito (el servicio estaba suspendido).</td></tr>
<tr><td>Desaparecen las fotografías de fugas</td><td>Disco temporal del plan gratuito. Ver «Fotografías y respaldos permanentes».</td></tr>
<tr><td>«Demasiados intentos fallidos»</td><td>Se escribió mal la contraseña 5 veces en 15 minutos. Espera el tiempo indicado o pide al administrador que restablezca la contraseña.</td></tr>
<tr><td>«La sesión expiró, intenta de nuevo»</td><td>El token de seguridad caducó (por ejemplo, tras mucho tiempo inactivo). Recarga la página y repite la acción.</td></tr>
<tr><td>No se puede subir una foto</td><td>Debe ser JPG, PNG, WEBP o GIF de menos de 5 MB.</td></tr>
</tbody></table>

<h2>14. Lista de verificación final</h2>
<table><thead><tr><th style="width:8mm"></th><th>Tarea</th></tr></thead><tbody>
<tr><td>☐</td><td>Servicio MySQL creado en Aiven y en estado Running</td></tr>
<tr><td>☐</td><td>Repositorio en GitHub con app/, docker/, Dockerfile y render.yaml</td></tr>
<tr><td>☐</td><td>Servicio de Render en estado Live y <code>/health.php</code> responde ok</td></tr>
<tr><td>☐</td><td>Inicio de sesión probado con las tres cuentas</td></tr>
<tr><td>☐</td><td><code>/database/gota_cero.sql</code> devuelve 403</td></tr>
<tr><td>☐</td><td>Contraseñas de las cuentas de ejemplo cambiadas</td></tr>
<tr><td>☐</td><td>Primer respaldo descargado y guardado fuera del servidor</td></tr>
<tr><td>☐</td><td>Dirección pública compartida con el equipo</td></tr>
</tbody></table>
`;

export default () => documento({ titulo: 'Manual de instalación', tipo: 'Manual', codigo: 'GC-MAN-01',
  sub: 'Instalación local en XAMPP y publicación en internet con Render, GitHub y MySQL en la nube.', cuerpo });
