<?php
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/iconos.php';

if (usuario_actual()) {
    header('Location: index.php');
    exit;
}

if (isset($_GET['olvidar'])) {
    olvidar_cuenta((string)$_GET['olvidar']);
    header('Location: login.php');
    exit;
}
$recordadas = cuentas_recordadas();
$salio = $_GET['salio'] ?? '';

$error = '';
$correo = filter_var($_GET['correo'] ?? '', FILTER_VALIDATE_EMAIL) ?: '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $correo = trim($_POST['correo'] ?? '');
    $pass = (string)($_POST['contrasena'] ?? '');
    if (!csrf_valido()) {
        $error = 'La sesión expiró, intenta de nuevo.';
    } elseif ($min = login_bloqueado($correo)) {
        http_response_code(429);
        $error = "Demasiados intentos fallidos para esta cuenta. Espera $min minuto" . ($min === 1 ? '' : 's') . ' e inténtalo de nuevo.';
    } else {
        $usr = verificar_credenciales($correo, $pass);
        if ($usr) {
            limpiar_intentos($correo);
            iniciar_sesion_usuario($usr);
            header('Location: index.php');
            exit;
        }
        registrar_intento_fallido($correo);
        $error = 'Correo o contraseña incorrectos.';
    }
}
// Los usuarios de prueba solo se muestran fuera de producción (o si SHOW_DEMO_USERS=1)
$mostrarDemo = in_array(strtolower((string)env('SHOW_DEMO_USERS', EN_PRODUCCION ? '0' : '1')), ['1', 'true', 'yes', 'on'], true);
?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Iniciar sesión · Gota-Cero</title>
  <link rel="icon" href="assets/img/gota.svg" type="image/svg+xml">
  <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="pagina-login">
<div class="oceano" aria-hidden="true">
  <div class="superficie">
    <svg class="ola ola-1" viewBox="0 0 1440 120" preserveAspectRatio="none"><path d="M0 60 C 240 10 480 110 720 60 S 1200 10 1440 60 V0 H0z"/></svg>
    <svg class="ola ola-2" viewBox="0 0 1440 120" preserveAspectRatio="none"><path d="M0 50 C 300 100 540 0 840 50 S 1260 100 1440 40 V0 H0z"/></svg>
  </div>
  <div class="rayos"></div>
  <div class="burbujas" id="burbujas"></div>
</div>

<main class="login">
  <section class="login-burbuja" aria-hidden="true">
    <div class="esfera"><div class="esfera-agua"></div></div>
    <p class="lema">Cada gota cuenta.<br><span>Meta: cero desperdicio.</span></p>
  </section>

  <form class="login-card" method="post" autocomplete="on">
    <div class="logo grande">Gota-Cer<svg class="logo-gota" viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1.5S2.5 12.5 2.5 19.5a9.5 9.5 0 0 0 19 0C21.5 12.5 12 1.5 12 1.5z"/><path class="brillo" d="M7.5 19.5a4.5 4.5 0 0 0 3 4.2"/></svg></div>
    <p class="sub">Monitoreo y reducción del consumo de agua · CBTis 166</p>
    <p class="sub-seg"><?= icono('candado', 14) ?> Contraseñas cifradas · 3 tipos de usuario</p>
    <?php if ($salio !== ''): ?><div class="aviso aviso-ok" role="status"><?= icono('check', 18) ?><span>Sesión cerrada<?= $salio !== '1' ? ' de <b>' . e($salio) . '</b>' : '' ?>. Elige otra cuenta para entrar.</span></div><?php endif; ?>
    <?php if ($recordadas): ?>
      <div class="cuentas-login">
        <span class="etiqueta">Cuentas en este equipo</span>
        <?php foreach ($recordadas as $c): ?>
          <div class="cuenta-chip-wrap">
            <button type="button" class="cuenta-chip" data-correo="<?= e($c['correo']) ?>">
              <span class="avatar mini"><?= e(iniciales($c['nombre'])) ?></span>
              <span><b><?= e($c['nombre']) ?></b><small><?= e(ROLES[$c['rol']]) ?> · <?= e($c['correo']) ?></small></span>
            </button>
            <a class="quitar" href="?olvidar=<?= urlencode($c['correo']) ?>" title="Quitar de este equipo" aria-label="Quitar <?= e($c['nombre']) ?> de este equipo">×</a>
          </div>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
    <?php if ($error): ?><div class="aviso aviso-error" role="alert"><span><?= e($error) ?></span></div><?php endif; ?>
    <?= csrf_campo() ?>
    <label class="campo">
      <span>Correo</span>
      <input type="email" name="correo" required value="<?= e($correo) ?>" placeholder="usuario@gotacero.mx" autofocus>
    </label>
    <label class="campo">
      <span>Contraseña</span>
      <input type="password" name="contrasena" id="loginPass" required placeholder="••••••••">
    </label>
    <button class="btn btn-primario ancho" type="submit">Entrar</button>
    <?php if ($mostrarDemo): ?>
    <details class="demo">
      <summary>Usuarios de prueba</summary>
      <ul>
        <li><b>Administrador:</b> admin@gotacero.mx · Admin2026!</li>
        <li><b>Docente:</b> docente@gotacero.mx · Docente2026!</li>
        <li><b>Alumno:</b> alumno@gotacero.mx · Alumno2026!</li>
      </ul>
    </details>
    <?php endif; ?>
  </form>
</main>
<script src="assets/js/app.js"></script>
<script>
/* Elegir una cuenta recordada: llena el correo y pasa a la contraseña */
document.querySelectorAll('.cuenta-chip').forEach(function (b) {
  b.addEventListener('click', function () {
    document.querySelector('input[name=correo]').value = b.dataset.correo;
    document.querySelectorAll('.cuenta-chip').forEach(function (x) { x.classList.toggle('elegida', x === b); });
    var p = document.getElementById('loginPass'); p.value = ''; p.focus();
  });
});
<?php if ($correo): ?>document.getElementById('loginPass').focus();<?php endif; ?>
</script>
</body>
</html>
