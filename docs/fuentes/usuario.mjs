// Gota-Cero · Manual de usuario
import { documento } from './comun.mjs';

const fig = (img, txt, clase = '') => `<figure class="${clase}"><img src="../capturas/${img}"><figcaption>${txt}</figcaption></figure>`;
const paso = (n, t) => `<div class="paso"><div class="n">${n}</div><div>${t}</div></div>`;

const cuerpo = `
<h2>Contenido</h2>
<ol class="indice">
<li>¿Qué es Gota-Cero?</li><li>Tipos de usuario</li><li>Entrar y salir</li><li>Cuadro de mando</li><li>Alertas</li><li>Transferir agua entre cisternas</li>
<li>Registrar consumo, llenados y lecturas</li><li>Reportar fugas</li><li>Seguimiento de fugas</li><li>Recomendaciones</li><li>Administración</li><li>Uso en el celular</li>
<li>Preguntas frecuentes</li><li>Glosario</li>
</ol>

<h2 style="margin-top:8mm">1. ¿Qué es Gota-Cero?</h2>
<p>Gota-Cero es la aplicación web del CBTis 166 para cuidar el agua. Muestra cuánta agua hay en las dos cisternas, cuánta se usa cada día, avisa cuando el nivel está bajo o hay fugas y da recomendaciones para ahorrar.</p>
<div class="kpis">
<div class="kpi"><b>2</b><span>cisternas: 6,500 L y 4,500 L</span></div>
<div class="kpi"><b>2</b><span>tomas de agua que las llenan</span></div>
<div class="kpi"><b>3</b><span>tipos de usuario</span></div>
<div class="kpi"><b>6</b><span>pantallas</span></div>
</div>
<p>Funciona en cualquier navegador actual, en computadora o celular. Para entrar necesitas la dirección que te dé el administrador (por ejemplo <code>https://gota-cero.onrender.com</code>, o <code>http://localhost/gota-cero/</code> en la computadora del laboratorio) y tu correo y contraseña.</p>

<h2>2. Tipos de usuario</h2>
<p>Cada tipo de usuario ve un menú distinto. Si alguien intenta abrir una pantalla sin permiso escribiendo la dirección, la aplicación lo regresa al inicio con un aviso.</p>
<table><thead><tr><th>Función</th><th class="c">Administrador</th><th class="c">Docente</th><th class="c">Alumno</th></tr></thead><tbody>
<tr><td>Ver el cuadro de mando y las gráficas</td><td class="c">✔</td><td class="c">✔</td><td class="c">✔</td></tr>
<tr><td>Reportar fugas con fotografía</td><td class="c">✔</td><td class="c">✔</td><td class="c">✔</td></tr>
<tr><td>Consultar recomendaciones de ahorro</td><td class="c">✔</td><td class="c">✔</td><td class="c">✔</td></tr>
<tr><td>Registrar consumo, llenados y lecturas de nivel</td><td class="c">✔</td><td class="c">✔</td><td class="c">—</td></tr>
<tr><td>Transferir agua entre cisternas</td><td class="c">✔</td><td class="c">✔</td><td class="c">—</td></tr>
<tr><td>Cambiar el estado de las fugas</td><td class="c">✔</td><td class="c">✔</td><td class="c">—</td></tr>
<tr><td>Publicar recomendaciones</td><td class="c">✔</td><td class="c">✔</td><td class="c">—</td></tr>
<tr><td>Usuarios, capacidades, parámetros, respaldos y bitácora</td><td class="c">✔</td><td class="c">—</td><td class="c">—</td></tr>
</tbody></table>

<h2 class="nueva">3. Entrar y salir</h2>
${paso(1, 'Abre la dirección de Gota-Cero. Escribe tu <b>correo</b> y tu <b>contraseña</b> y presiona <b>Entrar</b>.')}
${paso(2, 'Si te equivocas aparece «Correo o contraseña incorrectos». Tras <b>5 intentos fallidos</b> la cuenta se bloquea 15 minutos por seguridad.')}
${paso(3, 'Para salir presiona <b>Cerrar sesión</b> al final del menú de la izquierda (en el celular, <b>Salir</b> en el menú de abajo).')}
${fig('01-login.png', 'Figura 1. Pantalla de inicio de sesión.')}
<h4>Cambiar de cuenta en la misma computadora</h4>
<p>El equipo recuerda el nombre y el correo de las cuentas usadas (nunca la contraseña). Al cerrar sesión aparecen en <b>Cuentas en este equipo</b>: haz clic en una, escribe su contraseña y entra. La × quita la cuenta de la lista.</p>
${fig('07-login-cuentas-recordadas.png', 'Figura 2. Aviso de sesión cerrada y cuentas recordadas en el equipo.')}

<h2 class="nueva">4. Cuadro de mando</h2>
<p>Es la pantalla principal. Arriba saluda con tu nombre y muestra la fecha; a la derecha están el buscador de fugas y la campana de alertas.</p>
${fig('08-cuadro-de-mando.png', 'Figura 3. Cuadro de mando (vista de docente).')}
<table class="peq"><thead><tr><th style="width:42mm">Sección</th><th>Qué muestra</th></tr></thead><tbody>
<tr><td>Nivel de cisternas</td><td>Cada cisterna como un tanque con agua animada: litros, porcentaje, capacidad, espacio libre, estado (adecuado o bajo) y hora de la última lectura. La línea «mín.» marca el umbral de alerta.</td></tr>
<tr><td>Transferir agua</td><td>Formulario para pasar agua de una cisterna a otra (sección 6). El alumno lo ve desactivado.</td></tr>
<tr><td>Consumo</td><td>Litros usados hoy, en el mes (con la variación contra el mes anterior) y por alumno.</td></tr>
<tr><td>Tomas de agua</td><td>Litros que entraron por cada toma este mes, número de llenados y costo.</td></tr>
<tr><td>Consumo por persona</td><td>Cuántos litros al día corresponden a alumnos, docentes y administrativos, y el promedio por persona. Es una estimación: reparte el promedio diario según la población registrada.</td></tr>
<tr><td>Recomendación para ti</td><td>Un consejo del día según tu tipo de usuario.</td></tr>
<tr><td>Gráficas</td><td>Consumo de los últimos 14 días por cisterna (con la línea del promedio) y consumo mensual. «Ver tabla» muestra los números.</td></tr>
<tr><td>Fugas y alertas</td><td>Fugas pendientes, en proceso y atendidas; las abiertas más urgentes y el tiempo promedio de atención.</td></tr>
<tr><td>Anillos (derecha)</td><td>Nivel total almacenado, porcentaje usado de la meta del mes y porcentaje de fugas atendidas.</td></tr>
</tbody></table>

<h2>5. Alertas</h2>
<p>La campana muestra cuántas alertas hay. Haz clic para verlas. Se generan solas cuando:</p>
<ul><li>una cisterna baja del umbral (25 % por defecto; crítica bajo 10 %);</li>
<li>el consumo del día supera 1.4 veces el promedio;</li>
<li>una cisterna está en mantenimiento o inactiva;</li>
<li>hay una fuga <b>urgente</b> o <b>alta</b> sin atender.</li></ul>
${fig('15-alertas.png', 'Figura 4. Panel de alertas abierto desde la campana.')}

<h2 class="nueva">6. Transferir agua entre cisternas</h2>
<p><i>Administrador y docente.</i> En el cuadro de mando, sección <b>Transferir agua entre cisternas</b>:</p>
${paso(1, 'Escribe los <b>litros</b> o usa los botones rápidos (100, 250, 500, 1,000 L o <b>Máximo</b>).')}
${paso(2, 'Elige la cisterna <b>De</b> (origen) y <b>A</b> (destino). El botón ⇄ invierte la dirección.')}
${paso(3, 'Abajo aparece cómo quedarán ambas cisternas. Presiona <b>Transferir</b> (o Enter).')}
${paso(4, 'Verás el agua pasar por el tubo, los tanques subir y bajar, y un aviso de confirmación. La transferencia queda en la lista de abajo y en el historial.')}
<p><b>Atajos de teclado:</b> <kbd>T</kbd> lleva al campo de litros, <kbd>Enter</kbd> transfiere, <kbd>I</kbd> invierte, <kbd>Esc</kbd> borra la cantidad.</p>
${fig('09-transferir.png', 'Figura 5. Transferencia de 500 L con la vista previa del resultado.')}
<div class="aviso"><b>Validaciones</b>No se puede transferir más agua de la que tiene el origen, ni más de la que cabe en el destino, ni de una cisterna a ella misma. El total de agua de ambas cisternas no cambia.</div>

<h2 class="nueva">7. Registrar consumo, llenados y lecturas</h2>
<p><i>Administrador y docente.</i> Menú <b>Registrar consumo</b>. Arriba se ve la fórmula del nivel y cómo cambió cada cisterna con el último registro (antes → después).</p>
<h4>7.1 Nueva lectura de consumo</h4>
${paso(1, 'Elige la <b>fecha</b> (no puede ser futura), el <b>periodo</b> (diario, turno matutino o vespertino) y la <b>cisterna</b>.')}
${paso(2, 'Escribe la <b>lectura inicial</b> y la <b>lectura final</b> en litros. El consumo se calcula solo: <b>inicial − final</b>. Ejemplo: 3,230 − 2,830 = 400 L.')}
${paso(3, 'Agrega observaciones si hace falta (evento deportivo, riego, fuga…) y presiona <b>Guardar consumo</b>.')}
${fig('11-consumo-formulario.png', 'Figura 6. Formulario de consumo con el cálculo automático.')}
<p>Si la fecha es hoy, la lectura final se convierte en el nivel actual de la cisterna. Si es una fecha pasada, solo se guarda en el historial.</p>
${fig('12-consumo-registrado.png', 'Figura 7. Consumo registrado: mensaje de confirmación y nivel antes → después.')}
<h4>7.2 Llenado desde toma</h4>
<p>Registra el agua que entra desde la Toma 1 o la Toma 2: elige la toma, la cisterna destino (indica cuántos litros caben) y los litros recibidos. El costo se calcula con la tarifa ($28.50 por m³). Presiona <b>Registrar llenado</b>.</p>
<h4>7.3 Lectura de nivel</h4>
<p>Cuando revises físicamente una cisterna, registra los litros que tiene en <b>Lectura de nivel</b>. El valor reemplaza al nivel actual y queda en el historial.</p>
<h4>7.4 Historial</h4>
<p>Tres pestañas: <b>Movimientos de nivel</b> (cada subida o bajada con el antes, el cambio y el después), <b>Consumos</b> (se puede filtrar por cisterna) y <b>Llenados</b>.</p>
${fig('13-movimientos-nivel.png', 'Figura 8. Historial de movimientos de nivel.')}
<div class="aviso ojo"><b>Mensajes que puedes ver</b>«La lectura final no puede ser mayor que la inicial» (si la cisterna se llenó, registra primero el llenado) · «La lectura debe estar entre 0 y 6,500 L» · «La fecha no puede ser futura» · «Solo caben N L más en la cisterna».</div>

<h2 class="nueva">8. Reportar fugas</h2>
<p><i>Todos los usuarios.</i> Menú <b>Reportar fugas</b>. Se puede hacer desde el celular y tomar la foto ahí mismo.</p>
${paso(1, 'Escribe la <b>ubicación</b> (aparecen sugerencias como «Sanitarios Edificio B»).')}
${paso(2, 'Elige el <b>tipo</b>: llave, tubería, sanitario, bebedero, cisterna, toma u otro.')}
${paso(3, 'Describe la fuga: qué ves y desde cuándo.')}
${paso(4, 'Opcional: toca el recuadro de <b>Fotografía</b> para tomar o elegir una imagen (JPG, PNG, WEBP o GIF, máximo 5 MB).')}
${paso(5, 'Elige la <b>prioridad</b> (baja, media, alta o urgente) y presiona <b>Enviar reporte</b>.')}
<div class="dos-col">
${fig('04-fuga-formulario.png', 'Figura 9. Formulario de reporte de fuga.')}
${fig('05-fuga-confirmacion.png', 'Figura 10. Confirmación con el folio del reporte.')}
</div>
<p>Al enviar aparece <b>¡Reporte enviado!</b> con el <b>folio</b> (por ejemplo GC-0008), la fecha, la ubicación, la prioridad y el estado <b>Pendiente</b>. Las fugas altas y urgentes generan una alerta en la campana.</p>
<p>En la lista <b>Seguimiento de fugas</b> puedes filtrar por estado o ver solo <b>Mis reportes</b>. El buscador de arriba encuentra fugas por folio, ubicación o descripción.</p>

<h2 class="nueva">9. Seguimiento de fugas</h2>
<p><i>Administrador y docente.</i> En cada fuga aparece un selector de estado, un campo <b>Acción realizada</b> y el botón <b>Actualizar</b>.</p>
${fig('14-fugas-seguimiento.png', 'Figura 11. Lista de fugas con el control para cambiar el estado.')}
<ul><li><b>Pendiente:</b> recién reportada.</li><li><b>En proceso:</b> alguien ya la está atendiendo.</li>
<li><b>Atendida:</b> resuelta. Se guarda la fecha de atención, se registra el mantenimiento y sale de las alertas. Con estas fechas se calcula el tiempo promedio de atención.</li></ul>

<h2>10. Recomendaciones</h2>
<p><i>Todos los usuarios.</i> Menú <b>Recomendaciones</b>.</p>
<ul><li><b>Según los datos de hoy:</b> avisos que se generan solos, por ejemplo «Hoy se está usando más agua de lo normal», «Cisterna 2 está en 17 %» o «Hay 3 fugas sin atender».</li>
<li><b>Catálogo:</b> consejos por categoría (sanitarios, llaves, bebederos, jardín, cisternas, cultura del agua), con el ahorro estimado en litros por día. Filtra por categoría o con <b>Solo para (tu tipo de usuario)</b>.</li>
<li><b>Nueva recomendación</b> (administrador y docente): título, descripción, categoría, a quién va dirigida y ahorro estimado. El administrador puede <b>Ocultar</b> recomendaciones.</li></ul>
${fig('06-recomendaciones.png', 'Figura 12. Recomendaciones filtradas para alumnos.')}

<h2 class="nueva">11. Administración</h2>
<p><i>Solo administrador.</i> Menú <b>Administración</b>.</p>
${fig('16-admin-permisos.png', 'Figura 13. Resumen de tipos de usuario y matriz de permisos.')}
<h4>11.1 Usuarios</h4>
<ul><li><b>Crear:</b> en <b>Nuevo usuario</b> escribe nombre, correo, tipo y contraseña (mínimo 8 caracteres, con letras y números) dos veces.</li>
<li><b>Cambiar:</b> en la fila del usuario cambia el tipo, actívalo o desactívalo, o escribe una <b>nueva contraseña</b> para restablecerla, y presiona <b>Guardar</b>.</li>
<li>La columna <b>Contraseña guardada (cifrada)</b> muestra el texto cifrado con bcrypt: nadie puede ver la contraseña original, solo cambiarla.</li>
<li>Por seguridad, no puedes quitarte el rol de administrador ni desactivar tu propia cuenta.</li></ul>
${fig('17-admin-usuarios.png', 'Figura 14. Usuarios y formulario de nuevo usuario.')}
<h4>11.2 Cisternas y capacidades</h4>
<p>Cambia el nombre, la ubicación, la capacidad en litros y el estado (activa, en mantenimiento, inactiva) de cada cisterna. La capacidad no puede ser menor que el agua que contiene ahora.</p>
${fig('18-admin-cisternas.png', 'Figura 15. Capacidades registradas de las cisternas.')}
<h4>11.3 Población, alertas y meta</h4>
<p>Número de alumnos, docentes y administrativos (para el consumo por persona), porcentaje de alerta de nivel bajo, factor de consumo anormal, tarifa del agua y meta de consumo del mes. Al guardar, el cuadro de mando usa los nuevos valores.</p>
${fig('19-admin-parametros.png', 'Figura 16. Parámetros de población, alertas y meta.')}
<h4>11.4 Respaldos y bitácora</h4>
<p><b>Crear y descargar respaldo</b> genera un archivo <code>.sql</code> con toda la base. Además se guarda un respaldo automático cada semana (se conservan los últimos 8). La <b>bitácora</b> muestra las últimas acciones: quién, qué y cuándo.</p>
${fig('20-admin-respaldos.png', 'Figura 17. Respaldos de la base de datos.')}

<h2 class="nueva">12. Uso en el celular</h2>
<p>En pantallas pequeñas el menú lateral se reemplaza por un menú inferior con iconos (Inicio, Consumo, Fugas, Ahorro, Admin y Salir, según tu tipo de usuario). Al reportar una fuga, el botón de fotografía abre la cámara.</p>
<div class="dos-col">
${fig('21-celular.png', 'Figura 18. Cuadro de mando en el celular.', 'angosta')}
${fig('22-celular-fugas.png', 'Figura 19. Reportar fugas en el celular.', 'angosta')}
</div>

<h2>13. Preguntas frecuentes</h2>
<table class="peq"><thead><tr><th style="width:62mm">Pregunta</th><th>Respuesta</th></tr></thead><tbody>
<tr><td>Olvidé mi contraseña.</td><td>Pide al administrador que te asigne una nueva desde Administración → Usuarios.</td></tr>
<tr><td>Dice «Demasiados intentos fallidos».</td><td>Escribiste mal la contraseña 5 veces. Espera 15 minutos o pide que la restablezcan.</td></tr>
<tr><td>Dice «La sesión expiró».</td><td>Pasó mucho tiempo sin actividad. Recarga la página y repite la acción.</td></tr>
<tr><td>No veo «Registrar consumo».</td><td>Tu tipo de usuario es Alumno. Solo docentes y administradores registran datos.</td></tr>
<tr><td>¿Por qué no me deja registrar una lectura final mayor que la inicial?</td><td>Eso no sería consumo sino llenado. Registra primero el llenado desde la toma.</td></tr>
<tr><td>¿El consumo por persona es exacto?</td><td>Es una estimación: reparte el promedio diario según la población. Medirlo por edificio requeriría más medidores.</td></tr>
<tr><td>La página tardó un minuto en abrir.</td><td>En el plan gratuito de Render el servidor se duerme tras 15 minutos sin uso; la primera visita lo despierta.</td></tr>
<tr><td>Ya no aparece la foto de una fuga.</td><td>En el plan gratuito de Render las fotos se borran al reiniciar el servidor. El reporte y sus datos se conservan.</td></tr>
</tbody></table>

<h2>14. Glosario</h2>
<table class="peq"><tbody>
<tr><td style="width:40mm"><b>Cisterna</b></td><td>Depósito de agua del plantel (Cisterna 1: 6,500 L; Cisterna 2: 4,500 L).</td></tr>
<tr><td><b>Toma de agua</b></td><td>Entrada de agua de la red municipal que llena una cisterna.</td></tr>
<tr><td><b>Lectura inicial / final</b></td><td>Litros que tenía la cisterna al empezar y al terminar el periodo.</td></tr>
<tr><td><b>Consumo</b></td><td>Litros usados: lectura inicial − lectura final.</td></tr>
<tr><td><b>Umbral</b></td><td>Porcentaje de capacidad debajo del cual se avisa nivel bajo.</td></tr>
<tr><td><b>Folio</b></td><td>Número de un reporte de fuga, con formato GC-0000.</td></tr>
<tr><td><b>Bitácora</b></td><td>Registro de quién hizo cada acción y cuándo.</td></tr>
<tr><td><b>Respaldo</b></td><td>Copia de toda la base de datos en un archivo .sql para restaurarla si algo falla.</td></tr>
</tbody></table>
`;

export default () => documento({ titulo: 'Manual de usuario', tipo: 'Manual', codigo: 'GC-MAN-02',
  sub: 'Guía paso a paso para administradores, docentes y alumnos: cisternas, consumo, fugas, recomendaciones y administración.', cuerpo });
