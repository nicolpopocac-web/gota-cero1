<?php
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/datos.php';
require_once __DIR__ . '/includes/respaldo.php';
$u = requiere_rol(['administrador']);
$pdo = db();
$errores = [];
$viejo = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $accion = $_POST['accion'] ?? '';
    if (!csrf_valido()) {
        $errores[] = 'La sesión expiró. Vuelve a intentarlo.';
    } elseif ($accion === 'crear_usuario') {
        $viejo = $_POST;
        $nombre = trim(mb_substr($_POST['nombre'] ?? '', 0, 100));
        $correo = mb_strtolower(trim($_POST['correo'] ?? ''));
        $rol = $_POST['rol'] ?? '';
        $c1 = (string)($_POST['contrasena'] ?? '');
        $c2 = (string)($_POST['confirmar'] ?? '');
        if (mb_strlen($nombre) < 3) $errores[] = 'Escribe el nombre completo.';
        if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) $errores[] = 'El correo no es válido.';
        if (!isset(ROLES[$rol])) $errores[] = 'Elige el tipo de usuario.';
        if (strlen($c1) < 8 || !preg_match('/[A-Za-z]/', $c1) || !preg_match('/\d/', $c1)) $errores[] = 'La contraseña debe tener al menos 8 caracteres, con letras y números.';
        if ($c1 !== $c2) $errores[] = 'Las contraseñas no coinciden.';
        if (!$errores) {
            $st = $pdo->prepare('SELECT 1 FROM usuario WHERE correo = ?');
            $st->execute([$correo]);
            if ($st->fetchColumn()) $errores[] = 'Ya existe un usuario con ese correo.';
        }
        if (!$errores) {
            // La contraseña se cifra con bcrypt: nunca se guarda en texto plano
            $hash = password_hash($c1, PASSWORD_DEFAULT);
            $pdo->prepare('INSERT INTO usuario (nombre, correo, contrasena, rol) VALUES (?,?,?,?)')->execute([$nombre, $correo, $hash, $rol]);
            bitacora('crear_usuario', "$correo ($rol)");
            flash('ok', 'Usuario <b>' . e($nombre) . '</b> creado como <b>' . ROLES[$rol] . '</b>. Su contraseña se guardó cifrada.');
            header('Location: administracion.php#usuarios');
            exit;
        }
    } elseif ($accion === 'editar_usuario') {
        $id = (int)($_POST['id'] ?? 0);
        $rol = $_POST['rol'] ?? '';
        $estado = ($_POST['estado'] ?? '') === 'inactivo' ? 'inactivo' : 'activo';
        $nueva = (string)($_POST['nueva'] ?? '');
        if ($id === (int)$u['id_usuario'] && ($rol !== 'administrador' || $estado !== 'activo')) {
            $errores[] = 'No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.';
        } elseif (!isset(ROLES[$rol])) {
            $errores[] = 'Tipo de usuario no válido.';
        } elseif ($nueva !== '' && (strlen($nueva) < 8 || !preg_match('/[A-Za-z]/', $nueva) || !preg_match('/\d/', $nueva))) {
            $errores[] = 'La nueva contraseña debe tener al menos 8 caracteres, con letras y números.';
        } else {
            $pdo->prepare('UPDATE usuario SET rol = ?, estado = ? WHERE id_usuario = ?')->execute([$rol, $estado, $id]);
            $msg = 'Usuario actualizado.';
            if ($nueva !== '') {
                $pdo->prepare('UPDATE usuario SET contrasena = ? WHERE id_usuario = ?')->execute([password_hash($nueva, PASSWORD_DEFAULT), $id]);
                $msg .= ' Nueva contraseña guardada cifrada.';
            }
            bitacora('editar_usuario', "#$id rol=$rol estado=$estado" . ($nueva !== '' ? ' (cambio de contraseña)' : ''));
            flash('ok', $msg);
            header('Location: administracion.php#usuarios');
            exit;
        }
    } elseif ($accion === 'cisterna') {
        $id = (int)($_POST['id'] ?? 0);
        $st = $pdo->prepare('SELECT * FROM cisterna WHERE id_cisterna = ?');
        $st->execute([$id]);
        $c = $st->fetch();
        $nombre = trim(mb_substr($_POST['nombre'] ?? '', 0, 60));
        $ubic = trim(mb_substr($_POST['ubicacion'] ?? '', 0, 120));
        $cap = filter_var($_POST['capacidad'] ?? '', FILTER_VALIDATE_INT);
        $estado = in_array($_POST['estado'] ?? '', ['activa', 'mantenimiento', 'inactiva'], true) ? $_POST['estado'] : 'activa';
        if (!$c) $errores[] = 'Cisterna no encontrada.';
        elseif (mb_strlen($nombre) < 2 || mb_strlen($ubic) < 2) $errores[] = 'Escribe nombre y ubicación.';
        elseif ($cap === false || $cap < 100) $errores[] = 'La capacidad debe ser de al menos 100 litros.';
        elseif ($cap < $c['nivel_actual']) $errores[] = "{$c['nombre']} tiene " . litros($c['nivel_actual']) . ' L; la capacidad no puede ser menor.';
        if (!$errores) {
            $pdo->prepare('UPDATE cisterna SET nombre = ?, ubicacion = ?, capacidad = ?, estado = ? WHERE id_cisterna = ?')->execute([$nombre, $ubic, $cap, $estado, $id]);
            bitacora('editar_cisterna', "$nombre capacidad {$c['capacidad']} → $cap L");
            flash('ok', '<b>' . e($nombre) . '</b> actualizada: capacidad de <b>' . litros($cap) . ' L</b>.');
            header('Location: administracion.php#cisternas');
            exit;
        }
    } elseif ($accion === 'parametros') {
        $campos = [
            'alumnos' => [1, 100000], 'docentes' => [0, 10000], 'administrativos' => [0, 10000],
            'umbral_nivel_bajo' => [1, 90], 'factor_consumo_anormal' => [1, 5], 'tarifa_m3' => [0, 10000],
        ];
        $vals = [];
        foreach ($campos as $k => [$min, $max]) {
            $v = filter_var($_POST[$k] ?? '', FILTER_VALIDATE_FLOAT);
            if ($v === false || $v < $min || $v > $max) $errores[] = "Valor no válido para «{$k}» (entre $min y $max).";
            $vals[$k] = $v;
        }
        $meta = filter_var($_POST['meta'] ?? '', FILTER_VALIDATE_INT);
        $red = filter_var($_POST['reduccion'] ?? '', FILTER_VALIDATE_FLOAT);
        if ($meta === false || $meta <= 0) $errores[] = 'La meta del mes debe ser mayor a 0 litros.';
        if ($red === false || $red < 0 || $red > 100) $errores[] = 'El porcentaje de reducción debe estar entre 0 y 100.';
        if (!$errores) {
            $st = $pdo->prepare('INSERT INTO configuracion (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)');
            foreach ($vals as $k => $v) $st->execute([$k, (string)(in_array($k, ['alumnos', 'docentes', 'administrativos'], true) ? (int)$v : $v)]);
            $pdo->prepare("INSERT INTO meta (periodo, porcentaje_reduccion, consumo_objetivo) VALUES (DATE_FORMAT(CURDATE(),'%Y-%m'), ?, ?)
                           ON DUPLICATE KEY UPDATE porcentaje_reduccion = VALUES(porcentaje_reduccion), consumo_objetivo = VALUES(consumo_objetivo)")
                ->execute([$red, $meta]);
            bitacora('parametros', 'Población, umbrales, tarifa y meta actualizados');
            flash('ok', 'Parámetros guardados. El cuadro de mando ya usa los nuevos valores.');
            header('Location: administracion.php#parametros');
            exit;
        }
    }
}

$pagina = 'admin';
$titulo = 'Administración';
require __DIR__ . '/includes/header.php';

$usuarios = $pdo->query("SELECT * FROM usuario ORDER BY FIELD(rol,'administrador','docente','alumno'), nombre")->fetchAll();
$porRol = array_count_values(array_column(array_filter($usuarios, fn($x) => $x['estado'] === 'activo'), 'rol'));
$listaCis = cisternas();
$meta = $pdo->query("SELECT * FROM meta WHERE periodo = DATE_FORMAT(CURDATE(),'%Y-%m')")->fetch() ?: ['consumo_objetivo' => 115000, 'porcentaje_reduccion' => 10];
respaldo_automatico();   // respaldo periódico: uno por semana
$respaldos = respaldos_lista();
$bit = $pdo->query('SELECT b.*, us.nombre FROM bitacora b LEFT JOIN usuario us ON us.id_usuario = b.id_usuario ORDER BY b.id_bitacora DESC LIMIT 8')->fetchAll();
$icoRol = ['administrador' => 'usuarios', 'docente' => 'docente', 'alumno' => 'alumno'];
?>

<div class="encabezado-pagina">
  <h2>Administración</h2>
  <p>Usuarios y sus permisos, capacidad de las cisternas y datos de la población del plantel.</p>
</div>

<?php if ($errores): ?>
  <div class="aviso aviso-error" role="alert"><?= icono('alerta', 18) ?><span><?= implode('<br>', array_map('e', $errores)) ?></span></div>
<?php endif; ?>

<!-- ===== 3 tipos de usuario ===== -->
<section class="tarjeta">
  <div class="tarjeta-cab"><h2><?= icono('usuarios') ?> Tipos de usuario y permisos</h2></div>
  <div class="roles-resumen">
    <?php foreach (ROLES as $k => $nom): ?>
      <div class="rol-tile rol-<?= $k ?>">
        <span class="rol-ico"><?= icono($icoRol[$k], 24) ?></span>
        <strong><?= $nom ?></strong>
        <span><?= (int)($porRol[$k] ?? 0) ?> usuario<?= ($porRol[$k] ?? 0) == 1 ? '' : 's' ?> activo<?= ($porRol[$k] ?? 0) == 1 ? '' : 's' ?></span>
      </div>
    <?php endforeach; ?>
  </div>
  <div class="tabla-scroll">
    <table class="tabla tabla-permisos">
      <thead><tr><th>Función</th><?php foreach (ROLES as $nom): ?><th class="centro"><?= $nom ?></th><?php endforeach; ?></tr></thead>
      <tbody>
        <?php foreach (PERMISOS as $func => $quien): ?>
          <tr><td><?= e($func) ?></td>
            <?php foreach (array_keys(ROLES) as $k): ?>
              <td class="centro"><?= in_array($k, $quien, true) ? '<span class="si">' . icono('check', 16) . '</span>' : '<span class="no">—</span>' ?></td>
            <?php endforeach; ?>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</section>

<!-- ===== Usuarios ===== -->
<div class="admin-grid" id="usuarios">
  <section class="tarjeta">
    <div class="tarjeta-cab"><h2><?= icono('candado') ?> Usuarios</h2><span class="chip"><?= count($usuarios) ?> registrados</span></div>
    <p class="nota" style="margin-top:0"><?= icono('candado', 14) ?> Las contraseñas se guardan <b>cifradas con bcrypt</b> (<code>password_hash</code>). Ni el administrador puede verlas: solo restablecerlas.</p>
    <div class="tabla-scroll">
      <table class="tabla tabla-usuarios">
        <thead><tr><th>Usuario</th><th>Tipo</th><th>Contraseña guardada (cifrada)</th><th>Cambiar</th></tr></thead>
        <tbody>
        <?php foreach ($usuarios as $us): ?>
          <tr class="<?= $us['estado'] === 'inactivo' ? 'inactivo' : '' ?>">
            <td><div class="us-celda"><span class="avatar mini"><?= e(iniciales($us['nombre'])) ?></span><div><b><?= e($us['nombre']) ?></b><small><?= e($us['correo']) ?></small></div></div></td>
            <td><span class="rol-tag rol-<?= e($us['rol']) ?>"><?= e(ROLES[$us['rol']] ?? $us['rol']) ?></span><?php if ($us['estado'] === 'inactivo'): ?> <span class="estado-tag pendiente">Inactivo</span><?php endif; ?></td>
            <td><code class="hash" title="<?= e($us['contrasena']) ?>"><?= e(mb_substr($us['contrasena'], 0, 22)) ?>…</code></td>
            <td>
              <form method="post" class="us-form">
                <?= csrf_campo() ?>
                <input type="hidden" name="accion" value="editar_usuario">
                <input type="hidden" name="id" value="<?= (int)$us['id_usuario'] ?>">
                <select name="rol" aria-label="Tipo de usuario"><?php foreach (ROLES as $k => $nom): ?><option value="<?= $k ?>" <?= $us['rol'] === $k ? 'selected' : '' ?>><?= $nom ?></option><?php endforeach; ?></select>
                <select name="estado" aria-label="Estado"><option value="activo">Activo</option><option value="inactivo" <?= $us['estado'] === 'inactivo' ? 'selected' : '' ?>>Inactivo</option></select>
                <input type="password" name="nueva" placeholder="Nueva contraseña" autocomplete="new-password" aria-label="Nueva contraseña">
                <button class="btn btn-chico" type="submit">Guardar</button>
              </form>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </section>

  <form class="tarjeta formulario" method="post" novalidate autocomplete="off">
    <?= csrf_campo() ?>
    <input type="hidden" name="accion" value="crear_usuario">
    <div class="tarjeta-cab"><h2><?= icono('usuarios') ?> Nuevo usuario</h2></div>
    <label class="campo"><span>Nombre completo</span><input type="text" name="nombre" required maxlength="100" value="<?= e($viejo['nombre'] ?? '') ?>"></label>
    <label class="campo"><span>Correo</span><input type="email" name="correo" required value="<?= e($viejo['correo'] ?? '') ?>" placeholder="nombre@gotacero.mx"></label>
    <fieldset class="campo">
      <legend>Tipo de usuario</legend>
      <div class="selector-toma selector-rol">
        <?php foreach (ROLES as $k => $nom): ?>
          <label><input type="radio" name="rol" value="<?= $k ?>" <?= ($viejo['rol'] ?? 'alumno') === $k ? 'checked' : '' ?>><span><?= icono($icoRol[$k], 18) ?> <?= $nom ?></span></label>
        <?php endforeach; ?>
      </div>
    </fieldset>
    <div class="dos">
      <label class="campo"><span>Contraseña</span><input type="password" name="contrasena" id="pass1" required minlength="8" autocomplete="new-password"></label>
      <label class="campo"><span>Confirmar</span><input type="password" name="confirmar" required minlength="8" autocomplete="new-password"></label>
    </div>
    <div class="cifrado-demo" aria-live="polite">
      <span><?= icono('candado', 14) ?> Mínimo 8 caracteres, con letras y números. Se guarda cifrada con bcrypt; se ve parecido a esto (ejemplo):</span>
      <code id="hashDemo">$2y$10$••••••••••••••••••••••••••••••••••••••••••••••••••••</code>
    </div>
    <button class="btn btn-primario" type="submit"><?= icono('check', 18) ?> Crear usuario</button>
  </form>
</div>

<!-- ===== Cisternas (capacidades) ===== -->
<section class="tarjeta" id="cisternas">
  <div class="tarjeta-cab"><h2><?= icono('tanque') ?> Cisternas y capacidades registradas</h2></div>
  <div class="cis-admin">
    <?php foreach ($listaCis as $c): $p = $c['capacidad'] ? round($c['nivel_actual'] / $c['capacidad'] * 100) : 0; ?>
      <form method="post" class="cis-form" novalidate>
        <?= csrf_campo() ?>
        <input type="hidden" name="accion" value="cisterna">
        <input type="hidden" name="id" value="<?= (int)$c['id_cisterna'] ?>">
        <div class="cis-vista" style="--pct:<?= $p ?>"><div class="agua"></div><span><?= $p ?>%</span></div>
        <div class="cis-campos">
          <div class="dos">
            <label class="campo"><span>Nombre</span><input type="text" name="nombre" value="<?= e($c['nombre']) ?>" required></label>
            <label class="campo"><span>Capacidad (litros)</span><input type="number" name="capacidad" min="<?= max(100, (int)$c['nivel_actual']) ?>" step="1" value="<?= (int)$c['capacidad'] ?>" required></label>
          </div>
          <label class="campo"><span>Ubicación</span><input type="text" name="ubicacion" value="<?= e($c['ubicacion']) ?>" required></label>
          <div class="dos">
            <label class="campo"><span>Estado</span>
              <select name="estado"><?php foreach (['activa' => 'Activa', 'mantenimiento' => 'En mantenimiento', 'inactiva' => 'Inactiva'] as $k => $v): ?><option value="<?= $k ?>" <?= $c['estado'] === $k ? 'selected' : '' ?>><?= $v ?></option><?php endforeach; ?></select>
            </label>
            <p class="cis-nivel">Contiene ahora<br><b><?= litros($c['nivel_actual']) ?> L</b></p>
          </div>
          <button class="btn btn-secundario" type="submit"><?= icono('check', 16) ?> Guardar <?= e($c['nombre']) ?></button>
        </div>
      </form>
    <?php endforeach; ?>
  </div>
</section>

<!-- ===== Parámetros ===== -->
<form class="tarjeta formulario" method="post" id="parametros" novalidate>
  <?= csrf_campo() ?>
  <input type="hidden" name="accion" value="parametros">
  <div class="tarjeta-cab"><h2><?= icono('grafica') ?> Población, alertas y meta</h2></div>
  <div class="param-grid">
    <fieldset class="param-grupo">
      <legend>Población (para el consumo por persona)</legend>
      <label class="campo"><span>Alumnos</span><input type="number" name="alumnos" min="1" value="<?= e(config('alumnos', 1200)) ?>"></label>
      <label class="campo"><span>Docentes</span><input type="number" name="docentes" min="0" value="<?= e(config('docentes', 70)) ?>"></label>
      <label class="campo"><span>Administrativos</span><input type="number" name="administrativos" min="0" value="<?= e(config('administrativos', 50)) ?>"></label>
    </fieldset>
    <fieldset class="param-grupo">
      <legend>Alertas y costos</legend>
      <label class="campo"><span>Alerta de nivel bajo (% de capacidad)</span><input type="number" name="umbral_nivel_bajo" min="1" max="90" value="<?= e(config('umbral_nivel_bajo', 25)) ?>"></label>
      <label class="campo"><span>Consumo anormal (veces el promedio)</span><input type="number" name="factor_consumo_anormal" min="1" max="5" step="0.1" value="<?= e(config('factor_consumo_anormal', 1.4)) ?>"></label>
      <label class="campo"><span>Tarifa del agua ($ por m³)</span><input type="number" name="tarifa_m3" min="0" step="0.01" value="<?= e(config('tarifa_m3', 28.5)) ?>"></label>
    </fieldset>
    <fieldset class="param-grupo">
      <legend>Meta de este mes</legend>
      <label class="campo"><span>Consumo objetivo (litros)</span><input type="number" name="meta" min="1" step="100" value="<?= (int)$meta['consumo_objetivo'] ?>"></label>
      <label class="campo"><span>Reducción buscada (%)</span><input type="number" name="reduccion" min="0" max="100" step="0.5" value="<?= e((float)$meta['porcentaje_reduccion']) ?>"></label>
    </fieldset>
  </div>
  <button class="btn btn-primario" type="submit"><?= icono('check', 18) ?> Guardar parámetros</button>
</form>

<section class="tarjeta" id="respaldos">
  <div class="tarjeta-cab">
    <h2><?= icono('candado') ?> Respaldos de la base de datos</h2>
    <a class="btn btn-primario" href="respaldo.php?nuevo=1&amp;csrf=<?= e(csrf_token()) ?>"><?= icono('check', 18) ?> Crear y descargar respaldo</a>
  </div>
  <p class="nota" style="margin-top:0">Cada semana se guarda un respaldo automático en la carpeta <code>respaldos/</code> (se conservan los últimos <?= RESPALDO_MAX ?>). Para restaurar uno: phpMyAdmin → base <b><?= e(DB_NAME) ?></b> → <b>Importar</b> → elige el archivo .sql.</p>
  <div class="tabla-scroll">
    <table class="tabla">
      <thead><tr><th>Archivo</th><th>Fecha</th><th class="num">Tamaño</th><th></th></tr></thead>
      <tbody>
      <?php foreach ($respaldos as $r): ?>
        <tr><td><code><?= e($r['nombre']) ?></code></td><td><?= date('d/m/Y H:i', $r['fecha']) ?></td><td class="num"><?= number_format($r['tamano'] / 1024, 1) ?> KB</td>
          <td><a href="respaldo.php?archivo=<?= urlencode($r['nombre']) ?>">Descargar</a></td></tr>
      <?php endforeach; ?>
      <?php if (!$respaldos): ?>
        <tr><td colspan="4">Todavía no hay respaldos guardados. Revisa que la carpeta <code>respaldos/</code> tenga permisos de escritura.</td></tr>
      <?php endif; ?>
      </tbody>
    </table>
  </div>
</section>

<section class="tarjeta">
  <div class="tarjeta-cab"><h2><?= icono('reloj') ?> Bitácora reciente</h2></div>
  <div class="tabla-scroll">
    <table class="tabla">
      <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead>
      <tbody>
      <?php foreach ($bit as $b): ?>
        <tr><td><?= date('d/m/Y H:i', strtotime($b['fecha'])) ?></td><td><?= e($b['nombre'] ?? '—') ?></td><td><?= e(str_replace('_', ' ', $b['accion'])) ?></td><td class="obs"><?= e($b['detalle'] ?? '') ?></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</section>

<script>
/* Vista ilustrativa: muestra que lo escrito no se guarda tal cual, sino como un hash */
(function () {
  var p = document.getElementById('pass1'), out = document.getElementById('hashDemo');
  if (!p || !window.crypto || !crypto.subtle) return;
  p.addEventListener('input', function () {
    if (!p.value) { out.textContent = '$2y$10$' + '•'.repeat(53); return; }
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(p.value)).then(function (b) {
      var s = btoa(String.fromCharCode.apply(null, new Uint8Array(b))).replace(/[+=]/g, '.');
      out.textContent = '$2y$10$' + (s + s).slice(0, 53);
    });
  });
})();
</script>
<?php require __DIR__ . '/includes/footer.php'; ?>
