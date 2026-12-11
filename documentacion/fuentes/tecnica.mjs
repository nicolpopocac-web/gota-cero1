// Gota-Cero · Documentación técnica
import { documento } from './comun.mjs';

const arquitectura = `<svg viewBox="0 0 760 330" font-family="Nunito, Arial" font-size="12">
<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker></defs>
<rect x="10" y="120" width="150" height="90" rx="10" fill="#e1f5fe" stroke="#0288d1"/><text x="85" y="150" text-anchor="middle" font-weight="800" fill="#0d2f5e">Navegador</text>
<text x="85" y="170" text-anchor="middle" fill="#37474f">PC o celular</text><text x="85" y="188" text-anchor="middle" fill="#37474f">HTML · CSS · JS · Chart.js</text>
<rect x="215" y="20" width="330" height="290" rx="12" fill="#f5f8fb" stroke="#1565c0" stroke-dasharray="5 4"/><text x="380" y="42" text-anchor="middle" font-weight="800" fill="#1565c0">Render · Web Service (Docker)</text>
<rect x="240" y="60" width="280" height="44" rx="8" fill="#fff" stroke="#90a4ae"/><text x="380" y="80" text-anchor="middle" font-weight="700">Proxy HTTPS de Render</text><text x="380" y="96" text-anchor="middle" fill="#607d8b" font-size="10.5">certificado TLS · X-Forwarded-Proto/For</text>
<rect x="240" y="122" width="280" height="110" rx="8" fill="#fff" stroke="#1565c0"/><text x="380" y="142" text-anchor="middle" font-weight="800" fill="#0d2f5e">Apache 2.4 + PHP 8.3 (mod_php)</text>
<text x="380" y="162" text-anchor="middle" fill="#37474f">Páginas: login, index, registrar_consumo,</text><text x="380" y="178" text-anchor="middle" fill="#37474f">reportar_fuga, recomendaciones, administracion</text>
<text x="380" y="196" text-anchor="middle" fill="#37474f">API JSON: api/transferir · api/cambiar_cuenta</text><text x="380" y="214" text-anchor="middle" fill="#37474f">PDO (sentencias preparadas, TLS)</text>
<rect x="240" y="248" width="135" height="46" rx="8" fill="#fff" stroke="#90a4ae"/><text x="307" y="268" text-anchor="middle" font-weight="700">uploads/fugas</text><text x="307" y="284" text-anchor="middle" fill="#607d8b" font-size="10.5">fotografías</text>
<rect x="385" y="248" width="135" height="46" rx="8" fill="#fff" stroke="#90a4ae"/><text x="452" y="268" text-anchor="middle" font-weight="700">respaldos/</text><text x="452" y="284" text-anchor="middle" fill="#607d8b" font-size="10.5">copias .sql</text>
<rect x="600" y="110" width="150" height="110" rx="10" fill="#e8f5e9" stroke="#2e7d32"/><text x="675" y="140" text-anchor="middle" font-weight="800" fill="#1b5e20">MySQL 8</text>
<text x="675" y="160" text-anchor="middle" fill="#37474f">Aiven (nube) o</text><text x="675" y="176" text-anchor="middle" fill="#37474f">XAMPP (local)</text><text x="675" y="196" text-anchor="middle" fill="#37474f">14 tablas · InnoDB</text>
<line x1="160" y1="165" x2="238" y2="84" stroke="#1565c0" stroke-width="2" marker-end="url(#fl)"/><text x="170" y="112" fill="#1565c0" font-size="10.5">HTTPS</text>
<line x1="380" y1="104" x2="380" y2="120" stroke="#1565c0" stroke-width="2" marker-end="url(#fl)"/>
<line x1="520" y1="177" x2="598" y2="167" stroke="#2e7d32" stroke-width="2" marker-end="url(#fl)"/><text x="528" y="160" fill="#2e7d32" font-size="10.5">TCP + TLS</text>
</svg>`;

const caja = (x, y, nombre, campos, w = 150) => {
  const h = 22 + campos.length * 14;
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#fff" stroke="#1565c0"/><rect x="${x}" y="${y}" width="${w}" height="20" rx="6" fill="#0d2f5e"/>
  <text x="${x + w / 2}" y="${y + 14}" text-anchor="middle" fill="#fff" font-weight="800">${nombre}</text>
  ${campos.map((c, i) => `<text x="${x + 7}" y="${y + 34 + i * 14}" fill="${c.startsWith('PK') ? '#c62828' : c.startsWith('FK') ? '#1565c0' : '#37474f'}">${c}</text>`).join('')}</g>`;
};
const er = `<svg viewBox="0 0 760 520" font-family="Nunito, Arial" font-size="10">
<g stroke="#90a4ae" stroke-width="1.4" fill="none">
<path d="M380 92 V120 H465 V150"/><path d="M380 120 H650 V150"/>
<path d="M105 256 V300"/><path d="M275 214 V300"/>
<path d="M180 236 H190 V340 H200"/>
<path d="M540 200 H560 V350 H575"/>
</g>
${caja(305, 10, 'usuario', ['PK id_usuario', 'nombre · correo (único)', 'contrasena (bcrypt)', 'rol · estado'])}
${caja(30, 150, 'cisterna', ['PK id_cisterna', 'nombre · ubicacion', 'capacidad (L)', 'nivel_actual (L)', 'estado', 'CHECK 0 ≤ nivel ≤ cap'])}
${caja(200, 150, 'toma_agua', ['PK id_toma', 'nombre · ubicacion', 'medidor · estado'])}
${caja(390, 150, 'fuga', ['PK id_fuga', 'folio (GC-0000, único)', 'tipo · prioridad · estado', 'fotografia · fechas', 'FK id_usuario'])}
${caja(575, 150, 'recomendacion', ['PK id_recomendacion', 'categoria · dirigido_a', 'titulo · descripcion', 'ahorro_litros · activa', 'FK id_usuario'])}
${caja(30, 300, 'consumo', ['PK id_consumo', 'fecha · periodo', 'lectura_inicial/final', 'litros = ini − fin', 'FK id_cisterna, id_usuario'])}
${caja(200, 300, 'abastecimiento', ['PK id_abastecimiento', 'fecha · litros · costo', 'FK id_toma, id_cisterna', 'FK id_usuario'])}
${caja(390, 300, 'lectura / transferencia', ['lectura: nivel, origen', '(consumo, abastecimiento,', ' manual, transferencia)', 'transferencia: origen →', 'destino, litros', 'FK id_cisterna, id_usuario'], 160)}
${caja(575, 300, 'mantenimiento', ['PK id_mantenimiento', 'FK id_fuga', 'fecha · actividad', 'responsable · costo'])}
${caja(30, 440, 'meta', ['periodo (AAAA-MM)', 'consumo_objetivo · %'], 150)}
${caja(200, 440, 'configuracion', ['clave → valor', '(población, umbral, tarifa)'], 150)}
${caja(390, 440, 'bitacora', ['fecha · accion · detalle', 'FK id_usuario'], 160)}
${caja(575, 440, 'intento_login', ['correo · ip · fecha', '(límite de intentos)'], 150)}
</svg>`;

const cuerpo = `
<h2>Contenido</h2>
<ol class="indice">
<li>Introducción y alcance</li><li>Requisitos funcionales</li><li>Arquitectura</li><li>Tecnologías</li><li>Estructura del código</li>
<li>Modelo de datos</li><li>Reglas de negocio y fórmulas</li><li>Módulos</li><li>API JSON</li><li>Seguridad</li><li>Configuración (variables de entorno)</li>
<li>Despliegue en Render</li><li>Rendimiento</li><li>Pruebas</li><li>Mantenimiento, limitaciones y mejoras</li><li>Control de cambios</li>
</ol>

<h2 style="margin-top:8mm">1. Introducción y alcance</h2>
<p><b>Gota-Cero</b> es una aplicación web para el CBTis 166 que registra el agua de las dos cisternas del plantel, calcula el consumo diario, avisa cuando el nivel está bajo o hay fugas y ofrece recomendaciones de ahorro. Atiende a unos 1,200 alumnos y 120 trabajadores (70 docentes y 50 administrativos).</p>
<p>Este documento describe cómo está construida la aplicación: arquitectura, base de datos, reglas de negocio, API, seguridad y despliegue. Va dirigido a quien deba mantenerla o ampliarla. El uso diario se explica en el <i>Manual de usuario</i> y la puesta en marcha en el <i>Manual de instalación</i>.</p>
<table><thead><tr><th>Dato</th><th>Valor</th></tr></thead><tbody>
<tr><td>Cisternas</td><td>Cisterna 1 · 6,500 L (Edificio A) y Cisterna 2 · 4,500 L (Edificio C · Talleres)</td></tr>
<tr><td>Tomas de agua</td><td>Toma 1 (acceso principal) y Toma 2 (acceso posterior), con tarifa de $28.50/m³</td></tr>
<tr><td>Tipos de usuario</td><td>Administrador, Docente y Alumno</td></tr>
<tr><td>Pantallas</td><td>Inicio de sesión, Cuadro de mando, Registrar consumo, Reportar fugas, Recomendaciones y Administración</td></tr>
<tr><td>Entornos</td><td>Local en XAMPP (Windows) y producción en Render (contenedor Docker) con MySQL en la nube</td></tr>
</tbody></table>

<h2 class="nueva">2. Requisitos funcionales</h2>
<table><thead><tr><th style="width:15mm">Clave</th><th>Requisito</th><th style="width:38mm">Pantalla</th><th style="width:30mm">Roles</th></tr></thead><tbody>
<tr><td>RF-01</td><td>Iniciar y cerrar sesión con correo y contraseña; contraseñas cifradas con bcrypt.</td><td>login.php · logout.php</td><td>Todos</td></tr>
<tr><td>RF-02</td><td>Tres tipos de usuario con permisos distintos, aplicados en el servidor.</td><td>Todas</td><td>Todos</td></tr>
<tr><td>RF-03</td><td>Cuadro de mando: niveles de cisternas, consumo del día y del mes, consumo por persona, tomas, fugas, alertas y gráficas.</td><td>index.php</td><td>Todos</td></tr>
<tr><td>RF-04</td><td>Registrar una lectura de nivel medida en la cisterna.</td><td>registrar_consumo.php</td><td>Adm., Docente</td></tr>
<tr><td>RF-05</td><td>Registrar consumo con lectura inicial y final; el consumo se calcula solo.</td><td>registrar_consumo.php</td><td>Adm., Docente</td></tr>
<tr><td>RF-06</td><td>Registrar llenados desde Toma 1 o Toma 2 con su costo.</td><td>registrar_consumo.php</td><td>Adm., Docente</td></tr>
<tr><td>RF-07</td><td>Transferir agua entre cisternas con teclado y animación.</td><td>index.php · api/transferir.php</td><td>Adm., Docente</td></tr>
<tr><td>RF-08</td><td>Reportar fugas con ubicación, tipo, descripción, fotografía y prioridad; asignar folio GC-0000.</td><td>reportar_fuga.php</td><td>Todos</td></tr>
<tr><td>RF-09</td><td>Dar seguimiento a las fugas (Pendiente, En proceso, Atendida) y registrar el mantenimiento.</td><td>reportar_fuga.php</td><td>Adm., Docente</td></tr>
<tr><td>RF-10</td><td>Recomendaciones automáticas según los datos del día y catálogo por categoría y tipo de usuario.</td><td>recomendaciones.php</td><td>Todos (publicar: Adm., Docente)</td></tr>
<tr><td>RF-11</td><td>Alertas por nivel bajo, consumo anormal, cisternas fuera de servicio y fugas urgentes/altas.</td><td>Campana (todas)</td><td>Todos</td></tr>
<tr><td>RF-12</td><td>Administrar usuarios: crear, cambiar tipo, activar/desactivar y restablecer contraseña.</td><td>administracion.php</td><td>Administrador</td></tr>
<tr><td>RF-13</td><td>Configurar capacidades de cisternas, población, umbrales, tarifa y meta del mes.</td><td>administracion.php</td><td>Administrador</td></tr>
<tr><td>RF-14</td><td>Respaldos de la base: descarga manual y respaldo automático semanal.</td><td>administracion.php · respaldo.php</td><td>Administrador</td></tr>
<tr><td>RF-15</td><td>Bitácora de acciones (quién hizo qué y cuándo).</td><td>administracion.php</td><td>Administrador</td></tr>
<tr><td>RF-16</td><td>Cambiar de cuenta sin salir; el equipo recuerda nombre y correo, nunca la contraseña.</td><td>login.php · api/cambiar_cuenta.php</td><td>Todos</td></tr>
</tbody></table>
<h3>Requisitos no funcionales</h3>
<ul>
<li><b>Seguridad:</b> contraseñas con bcrypt, sentencias preparadas, tokens CSRF, control de acceso por rol en el servidor, límite de intentos de inicio de sesión y encabezados HTTP de seguridad (sección 10).</li>
<li><b>Integridad:</b> las operaciones que mueven agua usan transacciones y bloqueo de filas; la base impide niveles negativos o mayores a la capacidad (restricciones <code>CHECK</code>).</li>
<li><b>Usabilidad:</b> diseño adaptable a celular (menú inferior), atajos de teclado, mensajes de validación claros en español.</li>
<li><b>Disponibilidad:</b> chequeo de salud <code>/health.php</code> para Render y respaldos semanales.</li>
</ul>

<h2 class="nueva">3. Arquitectura</h2>
<p>Gota-Cero es una aplicación PHP clásica renderizada en el servidor: cada pantalla es un archivo <code>.php</code> que consulta MySQL y devuelve HTML. JavaScript agrega animaciones, gráficas (Chart.js) y dos llamadas asíncronas a la API JSON (transferencias y cambio de cuenta).</p>
<div class="grafica">${arquitectura}</div>
<h3>Flujo de una petición</h3>
<div class="paso"><div class="n">1</div><div>El navegador pide una página por HTTPS. En Render, el proxy termina el TLS y reenvía la petición al contenedor con <code>X-Forwarded-Proto: https</code>.</div></div>
<div class="paso"><div class="n">2</div><div><code>includes/auth.php</code> envía los encabezados de seguridad, abre la sesión (cookie <code>GOTACERO</code>) y conecta a MySQL con <code>db()</code>. Si la base no existe o está vacía, la crea con <code>database/gota_cero.sql</code>.</div></div>
<div class="paso"><div class="n">3</div><div>La página valida el rol (<code>requiere_login()</code> / <code>requiere_rol()</code>) y, en un POST, el token CSRF. Después procesa el formulario y redirige (patrón Post/Redirect/Get) con un mensaje <i>flash</i>.</div></div>
<div class="paso"><div class="n">4</div><div><code>includes/header.php</code> arma el menú según el rol y calcula las alertas; la página imprime su contenido y <code>includes/footer.php</code> carga los scripts.</div></div>

<h2>4. Tecnologías</h2>
<table><thead><tr><th>Capa</th><th>Tecnología</th><th>Versión</th><th>Uso</th></tr></thead><tbody>
<tr><td>Servidor web</td><td>Apache HTTP Server</td><td>2.4</td><td>mod_rewrite, mod_headers, mod_remoteip; .htaccess</td></tr>
<tr><td>Lenguaje</td><td>PHP</td><td>8.3 (8.0 o superior)</td><td>PDO MySQL, fileinfo, mbstring, OPcache</td></tr>
<tr><td>Base de datos</td><td>MySQL / MariaDB</td><td>MySQL 8 · MariaDB 10.4+</td><td>InnoDB, utf8mb4, funciones de ventana (LAG)</td></tr>
<tr><td>Interfaz</td><td>HTML5, CSS3, JavaScript</td><td>—</td><td>Sin frameworks; fuentes DM Serif Display y Nunito</td></tr>
<tr><td>Gráficas</td><td>Chart.js</td><td>4.x (local en assets/vendor)</td><td>Consumo de 14 días y mensual</td></tr>
<tr><td>Contenedor</td><td>Docker (imagen <code>php:8.3-apache</code>)</td><td>—</td><td>Despliegue en Render</td></tr>
<tr><td>Hospedaje</td><td>Render (Web Service) + MySQL en la nube (Aiven)</td><td>—</td><td>Producción</td></tr>
<tr><td>Local</td><td>XAMPP</td><td>8.x</td><td>Desarrollo y demostración</td></tr>
<tr><td>Pruebas</td><td>Node.js (scripts propios en <code>documentacion/pruebas/</code>)</td><td>18 o superior</td><td>Funcionales, estrés y seguridad</td></tr>
</tbody></table>

<h2 class="nueva">5. Estructura del código</h2>
<p>El proyecto tiene dos carpetas principales: <code>app/</code>, con todo lo que hace funcionar el sistema (es lo único que se copia a XAMPP o al contenedor de Render), y <code>documentacion/</code>, con los PDF, sus fuentes y las pruebas. Las rutas de la tabla son relativas a <code>app/</code> salvo las marcadas.</p>
<table class="peq"><thead><tr><th style="width:52mm">Archivo / carpeta</th><th>Responsabilidad</th></tr></thead><tbody>
<tr><td><code>index.php</code></td><td>Cuadro de mando: cisternas animadas, transferencias, KPIs, consumo por persona, tomas, gráficas, fugas, alertas y anillos de indicadores.</td></tr>
<tr><td><code>login.php</code> · <code>logout.php</code></td><td>Inicio y cierre de sesión, cuentas recordadas en el equipo, límite de intentos.</td></tr>
<tr><td><code>registrar_consumo.php</code></td><td>Consumo (inicial/final), llenados desde tomas, lectura de nivel e historial de movimientos.</td></tr>
<tr><td><code>reportar_fuga.php</code></td><td>Formulario de fuga con foto, folio, lista con filtros y cambio de estado.</td></tr>
<tr><td><code>recomendaciones.php</code></td><td>Recomendaciones automáticas y catálogo; publicar y ocultar.</td></tr>
<tr><td><code>administracion.php</code></td><td>Usuarios, matriz de permisos, cisternas, parámetros, respaldos y bitácora.</td></tr>
<tr><td><code>respaldo.php</code></td><td>Genera y descarga respaldos <code>.sql</code> (solo administrador).</td></tr>
<tr><td><code>health.php</code></td><td>Chequeo de salud para Render: comprueba PHP y la base de datos.</td></tr>
<tr><td><code>api/transferir.php</code></td><td>API JSON: transfiere litros entre cisternas en una transacción.</td></tr>
<tr><td><code>api/cambiar_cuenta.php</code></td><td>API JSON: cambia de cuenta verificando la contraseña.</td></tr>
<tr><td><code>config/db.php</code></td><td>Conexión PDO, variables de entorno, instalación automática de la base, TLS y conexiones persistentes.</td></tr>
<tr><td><code>includes/auth.php</code></td><td>Sesión, encabezados de seguridad, roles y permisos, CSRF, bitácora, límite de intentos y utilidades.</td></tr>
<tr><td><code>includes/datos.php</code></td><td>Consultas compartidas: cisternas, tomas, promedio diario y reglas de alertas.</td></tr>
<tr><td><code>includes/respaldo.php</code></td><td>Generación del script SQL y respaldo automático semanal (se conservan 8).</td></tr>
<tr><td><code>includes/header.php</code> · <code>footer.php</code> · <code>iconos.php</code></td><td>Plantilla común: menú por rol, campana de alertas, mensajes y scripts; iconos SVG.</td></tr>
<tr><td><code>assets/</code></td><td>CSS, JavaScript (app, dashboard, consumo, fugas, transferir), Chart.js e imágenes.</td></tr>
<tr><td><code>database/gota_cero.sql</code></td><td>Estructura de las 14 tablas y datos de ejemplo (75 días de historial).</td></tr>
<tr><td><code>uploads/fugas/</code> · <code>respaldos/</code></td><td>Fotografías subidas y respaldos; protegidas con <code>.htaccess</code>.</td></tr>
<tr><td><code>Dockerfile</code> · <code>docker/</code> · <code>render.yaml</code></td><td>(En la raíz, fuera de <code>app/</code>.) Imagen del contenedor, configuración de Apache/PHP, arranque y blueprint de Render.</td></tr>
<tr><td><code>.htaccess</code></td><td>Bloquea por web <code>database/</code>, <code>config/</code>, <code>includes/</code>, <code>.sql</code>, <code>.md</code> y archivos ocultos.</td></tr>
<tr><td><code>documentacion/pruebas/</code></td><td>(Fuera de <code>app/</code>.) Pruebas automatizadas (funcionales, estrés, seguridad) y resultados JSON.</td></tr>
<tr><td><code>documentacion/</code></td><td>(Fuera de <code>app/</code>.) Estos documentos en PDF, sus fuentes, capturas y las herramientas para regenerarlos.</td></tr>
</tbody></table>

<h2 class="nueva">6. Modelo de datos</h2>
<p>Base <code>gota_cero</code> (MySQL, InnoDB, <code>utf8mb4_unicode_ci</code>) con 14 tablas. Las llaves foráneas hacia <code>usuario</code> usan <code>ON DELETE SET NULL</code> para conservar el historial si se elimina una cuenta.</p>
<div class="grafica">${er}</div>
<table class="peq"><thead><tr><th style="width:30mm">Tabla</th><th>Qué guarda</th><th style="width:58mm">Reglas</th></tr></thead><tbody>
<tr><td>usuario</td><td>Nombre, correo, contraseña cifrada, rol y estado</td><td>correo único; rol ENUM de 3 valores</td></tr>
<tr><td>cisterna</td><td>Capacidad y nivel actual en litros, ubicación, estado</td><td>CHECK 0 ≤ nivel_actual ≤ capacidad</td></tr>
<tr><td>toma_agua</td><td>Toma 1 y Toma 2, medidor y estado</td><td>—</td></tr>
<tr><td>abastecimiento</td><td>Cada llenado desde una toma: litros y costo</td><td>CHECK litros &gt; 0</td></tr>
<tr><td>lectura</td><td>Cada nivel registrado y su origen</td><td>origen: consumo, abastecimiento, manual, transferencia</td></tr>
<tr><td>consumo</td><td>Lecturas inicial/final y litros consumidos por periodo</td><td>CHECK final ≤ inicial y litros = inicial − final</td></tr>
<tr><td>transferencia</td><td>Litros pasados de una cisterna a otra</td><td>CHECK litros &gt; 0 y origen ≠ destino</td></tr>
<tr><td>fuga</td><td>Folio, ubicación, tipo, foto, prioridad, estado y fechas</td><td>folio único GC-0000</td></tr>
<tr><td>mantenimiento</td><td>Acciones realizadas sobre una fuga</td><td>—</td></tr>
<tr><td>recomendacion</td><td>Catálogo por categoría y destinatario, ahorro estimado</td><td>activa = 0 la oculta</td></tr>
<tr><td>meta</td><td>Consumo objetivo y % de reducción por mes</td><td>periodo AAAA-MM único</td></tr>
<tr><td>configuracion</td><td>Población, umbral de alerta, factor de consumo anormal, tarifa</td><td>clave primaria = nombre del parámetro</td></tr>
<tr><td>bitacora</td><td>Auditoría: usuario, acción, detalle y fecha</td><td>—</td></tr>
<tr><td>intento_login</td><td>Intentos fallidos de inicio de sesión</td><td>se depuran a las 24 h</td></tr>
</tbody></table>

<h2 class="nueva">7. Reglas de negocio y fórmulas</h2>
<table><thead><tr><th style="width:45mm">Concepto</th><th>Regla</th></tr></thead><tbody>
<tr><td>Consumo</td><td>litros = lectura inicial − lectura final. La final no puede ser mayor que la inicial y ambas deben estar entre 0 y la capacidad. Si la fecha es hoy, la lectura final pasa a ser el nivel actual; si es pasada, solo se guarda en el historial.</td></tr>
<tr><td>Nivel de la cisterna</td><td>Nivel nuevo = nivel anterior − consumo + llenado ± transferencia. Una lectura de nivel manual reemplaza el valor.</td></tr>
<tr><td>Porcentaje</td><td>nivel actual ÷ capacidad × 100.</td></tr>
<tr><td>Costo de un llenado</td><td>litros ÷ 1,000 × tarifa ($/m³). Lo calcula el servidor; el navegador solo muestra una estimación.</td></tr>
<tr><td>Transferencia</td><td>El origen baja y el destino sube la misma cantidad; no puede dejar el origen en negativo ni desbordar el destino. El total de agua no cambia.</td></tr>
<tr><td>Promedio diario</td><td>Promedio de los totales diarios de días hábiles (lunes a viernes) de los últimos 45 días, máximo 30 días, sin contar hoy.</td></tr>
<tr><td>Consumo por persona</td><td>promedio diario ÷ (alumnos + docentes + administrativos). Por grupo: promedio × (personas del grupo ÷ total).</td></tr>
<tr><td>Meta del mes</td><td>% usado = consumo del mes ÷ consumo objetivo; se marca en rojo si va por encima del % del mes transcurrido.</td></tr>
<tr><td>Alerta de nivel bajo</td><td>Nivel &lt; umbral (25 % por defecto). Crítica si es menor a 10 %.</td></tr>
<tr><td>Alerta de consumo anormal</td><td>Consumo de hoy &gt; promedio × factor (1.4 por defecto).</td></tr>
<tr><td>Alerta de fuga</td><td>Fugas no atendidas con prioridad alta o urgente (urgente = crítica).</td></tr>
<tr><td>Folio de fuga</td><td>GC- + id con 4 dígitos (GC-0007). Se asigna dentro de una transacción.</td></tr>
<tr><td>Respaldo automático</td><td>Al abrir Administración, si el último respaldo tiene más de 7 días se crea otro; se conservan los 8 más recientes.</td></tr>
<tr><td>Límite de intentos</td><td>5 contraseñas erróneas para un mismo correo en 15 minutos bloquean ese correo hasta que pase la ventana (HTTP 429).</td></tr>
</tbody></table>

<h2>8. Módulos</h2>
<h4>Autenticación y roles</h4>
<p><code>verificar_credenciales()</code> busca un usuario activo por correo y compara con <code>password_verify()</code>. <code>iniciar_sesion_usuario()</code> regenera el ID de sesión (contra fijación de sesión), guarda el usuario en <code>$_SESSION</code> y registra el acceso en la bitácora. Cada pantalla llama a <code>requiere_login()</code> o <code>requiere_rol([...])</code>; las acciones finas usan <code>puede_operar()</code> (administrador y docente) y <code>es_admin()</code>. La cookie <code>gc_cuentas</code> (HttpOnly) recuerda hasta 6 cuentas del equipo para el cambio rápido, sin contraseñas.</p>
<h4>Transferencias</h4>
<p><code>api/transferir.php</code> abre una transacción y bloquea las dos cisternas con <code>SELECT … FOR UPDATE</code>, valida existencias y espacio libre, actualiza ambos niveles, registra dos lecturas y la transferencia, y confirma. Si algo falla se revierte todo. La prueba de estrés E-05 lanzó 150 transferencias simultáneas y el total de agua se conservó exactamente.</p>
<h4>Fugas y fotografías</h4>
<p>La foto se valida por tamaño (≤ 5 MB), tipo real (<code>finfo</code>) y contenido (<code>getimagesize</code>); se guarda con un nombre aleatorio <code>AAAAMMDD_hex16.ext</code> en <code>uploads/fugas/</code>, donde PHP no se ejecuta.</p>
<h4>Recomendaciones automáticas</h4>
<p>Se generan al abrir la pantalla: consumo de hoy 10 % arriba o abajo del promedio, cisternas bajo el umbral (sugiere transferir desde la que tenga más de 50 %), fugas sin atender y consumo por persona.</p>
<h4>Respaldos</h4>
<p><code>respaldo_sql()</code> recorre las tablas con <code>SHOW CREATE TABLE</code> e inserta los datos por lotes de 100 filas. La descarga valida el nombre con la expresión <code>^gota_cero_\\d{8}_\\d{6}\\.sql$</code>, lo que impide leer otros archivos.</p>

<h2 class="nueva">9. API JSON</h2>
<p>Ambas rutas requieren sesión, método POST y el campo <code>csrf</code>. Responden <code>{"ok": bool, "mensaje": "…"}</code>.</p>
<h3>POST api/transferir.php</h3>
<table class="peq"><thead><tr><th>Parámetro</th><th>Tipo</th><th>Descripción</th></tr></thead><tbody>
<tr><td>csrf</td><td>texto</td><td>Token de la sesión (campo oculto del formulario)</td></tr>
<tr><td>litros</td><td>entero &gt; 0</td><td>Litros a mover</td></tr>
<tr><td>origen · destino</td><td>entero ≥ 1</td><td>id_cisterna de origen y destino (distintos)</td></tr>
</tbody></table>
<table class="peq"><thead><tr><th style="width:18mm">Código</th><th>Cuándo</th></tr></thead><tbody>
<tr><td>200</td><td>Transferencia guardada. Incluye <code>cisternas</code> (nuevos niveles), <code>alertas</code>, <code>hora</code> y <code>usuario</code>.</td></tr>
<tr><td>401</td><td>No hay sesión.</td></tr>
<tr><td>403</td><td>Token CSRF inválido o el rol es Alumno.</td></tr>
<tr><td>405</td><td>Método distinto de POST.</td></tr>
<tr><td>422</td><td>Datos inválidos: litros ≤ 0, cisterna inexistente, origen = destino, falta agua en el origen o espacio en el destino.</td></tr>
<tr><td>500</td><td>Error de base de datos (mensaje genérico; el detalle va al registro del servidor).</td></tr>
</tbody></table>
<pre><code>{"ok":true,"mensaje":"Se transfirieron 500 L de Cisterna 1 a Cisterna 2.","litros":500,"origen":1,"destino":2,
 "hora":"11/12 12:05","usuario":"Docente Demo","cisternas":[{"id":1,"nombre":"Cisterna 1","nivel":3500,"capacidad":6500},
 {"id":2,"nombre":"Cisterna 2","nivel":2500,"capacidad":4500}],"alertas":1}</code></pre>
<h3>POST api/cambiar_cuenta.php</h3>
<p>Parámetros: <code>csrf</code>, <code>correo</code>, <code>contrasena</code>. Respuestas: 200 (<code>nombre</code>, <code>rol</code>), 401 credenciales incorrectas o sin sesión, 403 CSRF, 405 método, 422 datos vacíos o misma cuenta, 429 demasiados intentos.</p>

<h2>10. Seguridad</h2>
<table class="peq"><thead><tr><th style="width:42mm">Amenaza (OWASP 2021)</th><th>Control implementado</th></tr></thead><tbody>
<tr><td>A01 Control de acceso</td><td>Rol verificado en el servidor en cada pantalla y acción; el menú solo es una ayuda visual. Tokens CSRF (32 hex, <code>hash_equals</code>) en todos los formularios y APIs. Nombre de respaldo validado con expresión regular. Redirección de logout restringida al propio sitio.</td></tr>
<tr><td>A02 Criptografía</td><td>Contraseñas con <code>password_hash()</code> (bcrypt, costo 10). HTTPS de Render con HSTS. Conexión a MySQL con TLS (<code>DB_SSL</code>, CA opcional).</td></tr>
<tr><td>A03 Inyección / XSS</td><td>Todas las consultas con PDO y sentencias preparadas (sin emulación). Listas blancas para filtros y enteros validados con <code>filter_var</code>. Toda salida pasa por <code>e()</code> (<code>htmlspecialchars</code>); en JavaScript se usa <code>textContent</code> o la función <code>esc()</code>. Content-Security-Policy.</td></tr>
<tr><td>A04 Diseño inseguro (archivos)</td><td>Validación de tipo real y contenido de imagen, nombre aleatorio, máx. 5 MB, ejecución de PHP desactivada en <code>uploads/</code>.</td></tr>
<tr><td>A05 Configuración</td><td>.htaccess y Apache bloquean <code>database/</code>, <code>config/</code>, <code>includes/</code>, <code>respaldos/</code>, <code>.sql</code>, <code>.md</code>; sin listado de directorios; <code>display_errors=Off</code>, <code>expose_php=Off</code>, <code>ServerTokens Prod</code>; encabezados X-Frame-Options, X-Content-Type-Options, Referrer-Policy y Permissions-Policy; usuarios de prueba ocultos en producción.</td></tr>
<tr><td>A07 Autenticación</td><td>Regeneración del ID de sesión al entrar, <code>session.use_strict_mode</code>, cookie HttpOnly + SameSite=Lax + Secure (en HTTPS), destrucción de la sesión al salir y límite de 5 intentos en 15 minutos.</td></tr>
<tr><td>A09 Registro</td><td>Bitácora de inicios de sesión, cambios de cuenta, usuarios, consumos, llenados, transferencias, fugas, parámetros y respaldos. Errores técnicos a <code>error_log</code> (registros de Render).</td></tr>
</tbody></table>
<p>Los resultados de las 36 pruebas de seguridad están en el <i>Reporte de pruebas de seguridad</i>.</p>

<h2 class="nueva">11. Configuración (variables de entorno)</h2>
<p>En XAMPP no hace falta configurar nada: los valores por defecto son <code>127.0.0.1:3306</code>, usuario <code>root</code> sin contraseña y base <code>gota_cero</code>. En Render se definen en <b>Environment</b>:</p>
<table class="peq"><thead><tr><th style="width:36mm">Variable</th><th style="width:34mm">Por defecto</th><th>Descripción</th></tr></thead><tbody>
<tr><td>APP_ENV</td><td>local (Docker: production)</td><td><code>production</code> oculta detalles técnicos de errores y los usuarios de prueba.</td></tr>
<tr><td>SHOW_DEMO_USERS</td><td>1 en local, 0 en producción</td><td>Muestra u oculta el recuadro de usuarios de prueba del login.</td></tr>
<tr><td>DB_HOST · DB_PORT</td><td>127.0.0.1 · 3306</td><td>Servidor MySQL.</td></tr>
<tr><td>DB_NAME</td><td>gota_cero</td><td>Base de datos. Si no existe se crea; si existe vacía se crean las tablas.</td></tr>
<tr><td>DB_USER · DB_PASS</td><td>root · (vacía)</td><td>Credenciales de MySQL.</td></tr>
<tr><td>DB_SSL</td><td>0</td><td><code>1</code> activa TLS hacia MySQL (necesario en Aiven).</td></tr>
<tr><td>DB_SSL_CA_PEM</td><td>—</td><td>Contenido del certificado <code>ca.pem</code>; el contenedor lo guarda y verifica el servidor.</td></tr>
<tr><td>DB_SSL_CA</td><td>—</td><td>Ruta a un archivo CA (alternativa a la anterior).</td></tr>
<tr><td>DB_PERSISTENT</td><td>1</td><td>Reutiliza conexiones MySQL entre peticiones.</td></tr>
<tr><td>APACHE_MAX_WORKERS</td><td>12</td><td>Máximo de procesos Apache (≈ conexiones a MySQL). Subir en planes con más memoria.</td></tr>
<tr><td>DATA_DIR</td><td>—</td><td>Ruta de un disco persistente de Render (p. ej. <code>/var/data</code>) para fotos y respaldos.</td></tr>
<tr><td>PORT</td><td>10000</td><td>Lo define Render; Apache escucha en ese puerto.</td></tr>
</tbody></table>

<h2>12. Despliegue en Render</h2>
<p>El repositorio incluye todo lo necesario. El detalle paso a paso está en el <i>Manual de instalación</i>.</p>
<ul>
<li><b>Dockerfile:</b> parte de <code>php:8.3-apache</code>, instala <code>pdo_mysql</code> y <code>opcache</code>, activa <code>rewrite</code>, <code>headers</code> y <code>remoteip</code>, copia la configuración de <code>docker/</code> y el código.</li>
<li><b>docker/entrypoint.sh:</b> escribe el certificado CA si se dio <code>DB_SSL_CA_PEM</code> y, si existe <code>DATA_DIR</code>, enlaza <code>uploads/fugas</code> y <code>respaldos</code> al disco persistente.</li>
<li><b>render.yaml:</b> blueprint con el servicio web <code>gota-cero</code> (Docker, plan free, región Virginia, <code>healthCheckPath: /health.php</code>) y las variables de entorno.</li>
<li><b>Base de datos:</b> Render no ofrece MySQL administrado; se usa un servicio MySQL externo (Aiven, plan gratuito). En la primera petición la aplicación crea las tablas y los datos de ejemplo.</li>
</ul>
<div class="aviso ojo"><b>Almacenamiento en el plan gratuito</b>El disco del contenedor es temporal: las fotografías de fugas y los respaldos guardados en el servidor se pierden al redesplegar o reiniciar. Los datos de la base (MySQL externo) no se pierden. Para conservar archivos, agrega un disco persistente (plan de pago) y la variable <code>DATA_DIR</code>. Además, el servicio gratuito se suspende tras 15 minutos sin visitas y la primera petición tarda cerca de un minuto en despertar.</div>

<h2 class="nueva">13. Rendimiento</h2>
<ul>
<li>Conexiones persistentes a MySQL (<code>DB_PERSISTENT</code>): evitan abrir una conexión (y un saludo TLS) en cada petición. Durante las pruebas de estrés, sin esta opción el equipo de pruebas agotó sus puertos TCP con unas 800 peticiones por segundo.</li>
<li>Apache con <code>KeepAliveTimeout 5</code> (en lugar de 15): las conexiones inactivas liberan pronto su proceso. Con 15 s, en un pico de 300 conexiones el 15 % de las peticiones esperó unos 13 s.</li>
<li>OPcache activado con <code>validate_timestamps=0</code> en el contenedor.</li>
<li>Chart.js se sirve localmente; las gráficas reciben los datos ya agregados por SQL.</li>
<li>El cuadro de mando es la página más pesada (~25 consultas). Ver resultados en el <i>Reporte de pruebas de estrés</i>.</li>
</ul>

<h2>14. Pruebas</h2>
<table><thead><tr><th>Suite</th><th>Archivo</th><th>Casos</th><th>Resultado</th></tr></thead><tbody>
<tr><td>Funcionales</td><td><code>documentacion/pruebas/funcionales.mjs</code></td><td>70</td><td>70 pasan</td></tr>
<tr><td>Seguridad</td><td><code>documentacion/pruebas/seguridad.mjs</code></td><td>36</td><td>36 pasan (la versión anterior pasaba 25)</td></tr>
<tr><td>Estrés</td><td><code>documentacion/pruebas/estres.mjs</code></td><td>8 escenarios</td><td>Ver reporte</td></tr>
</tbody></table>
<p>Se ejecutan con Node.js 18 o superior contra cualquier URL, por ejemplo <code>node documentacion/pruebas/funcionales.mjs https://gota-cero.onrender.com</code>. Las pruebas crean datos (usuarios <code>qa.*</code>, fugas de prueba), por lo que conviene correrlas en una base de pruebas.</p>

<h2>15. Mantenimiento, limitaciones y mejoras</h2>
<h4>Tareas de mantenimiento</h4>
<ul><li>Descargar un respaldo desde Administración al menos una vez por semana (en Render, guardarlo fuera del servidor).</li>
<li>Cambiar las contraseñas de las cuentas de ejemplo antes de usar la aplicación en serio.</li>
<li>Revisar la bitácora y los registros (<i>Logs</i>) de Render ante cualquier error.</li>
<li>Actualizar la imagen base (<code>php:8.3-apache</code>) redesplegando periódicamente para recibir parches.</li></ul>
<h4>Limitaciones conocidas</h4>
<ul><li>El consumo por persona es una estimación (no hay medidores por edificio).</li>
<li>En el plan gratuito de Render las fotos subidas no son permanentes.</li>
<li>La política CSP permite <code>'unsafe-inline'</code> porque las páginas usan estilos y scripts en línea.</li>
<li>No hay recuperación de contraseña por correo: la restablece el administrador.</li></ul>
<h4>Mejoras futuras</h4>
<ul><li>Sensores de nivel (IoT) que envíen lecturas automáticas a la API.</li>
<li>Guardar las fotografías en un almacenamiento de objetos (por ejemplo, S3 o Cloudinary).</li>
<li>Recuperación de contraseña por correo y autenticación en dos pasos para administradores.</li>
<li>Exportar reportes de consumo a Excel o PDF.</li></ul>

<h2>16. Control de cambios</h2>
<table class="peq"><thead><tr><th style="width:16mm">Versión</th><th style="width:30mm">Fecha</th><th>Cambios</th></tr></thead><tbody>
<tr><td>1.0</td><td>Diciembre 2026</td><td>Versión para XAMPP: 6 pantallas, 3 roles, transferencias, fugas con foto, recomendaciones y respaldos.</td></tr>
<tr><td>2.0</td><td>11/12/2026</td><td>Despliegue en Render (Docker, render.yaml, health.php, variables de entorno, TLS a MySQL, instalación en base existente, conexiones persistentes). Seguridad: límite de intentos, encabezados HTTP, cookie Secure, bloqueo de archivos internos, usuarios demo ocultos en producción, corrección de XSS en transferir.js, validación estricta en la API, código 403 en CSRF. Corrección del mensaje de parámetros inválidos. Pruebas automatizadas y documentación.</td></tr>
</tbody></table>
`;

export default () => documento({ titulo: 'Documentación técnica', tipo: 'Documento técnico', codigo: 'GC-DOC-01',
  sub: 'Arquitectura, base de datos, reglas de negocio, API, seguridad y despliegue de la aplicación web Gota-Cero.', cuerpo });
