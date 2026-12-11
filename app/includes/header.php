<?php
/**
 * Encabezado común. Antes de incluirlo define:
 *   $pagina  = 'dashboard' | 'consumo' | 'fugas'
 *   $titulo  = título de la pestaña
 */
require_once __DIR__ . '/iconos.php';
require_once __DIR__ . '/datos.php';
$u = requiere_login();
$alertasActivas = alertas();
$nombreCorto = explode(' ', $u['nombre'])[0];
$roles = ROLES;
// Menú según el tipo de usuario: [archivo, texto, icono, roles, texto corto (móvil)]
$menuTodo = [
    'dashboard'       => ['index.php', 'Cuadro de mando', 'dashboard', ['administrador', 'docente', 'alumno'], 'Inicio'],
    'consumo'         => ['registrar_consumo.php', 'Registrar consumo', 'registro', ['administrador', 'docente'], 'Consumo'],
    'fugas'           => ['reportar_fuga.php', 'Reportar fugas', 'fuga', ['administrador', 'docente', 'alumno'], 'Fugas'],
    'recomendaciones' => ['recomendaciones.php', 'Recomendaciones', 'foco', ['administrador', 'docente', 'alumno'], 'Ahorro'],
    'admin'           => ['administracion.php', 'Administración', 'usuarios', ['administrador'], 'Admin'],
];
$menu = array_filter($menuTodo, fn($m) => in_array($u['rol'], $m[3], true));
?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= e($titulo ?? 'Gota-Cero') ?> · Gota-Cero</title>
  <link rel="icon" href="assets/img/gota.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
<div class="oceano" aria-hidden="true">
  <div class="superficie">
    <svg class="ola ola-1" viewBox="0 0 1440 120" preserveAspectRatio="none"><path d="M0 60 C 240 10 480 110 720 60 S 1200 10 1440 60 V0 H0z"/></svg>
    <svg class="ola ola-2" viewBox="0 0 1440 120" preserveAspectRatio="none"><path d="M0 50 C 300 100 540 0 840 50 S 1260 100 1440 40 V0 H0z"/></svg>
  </div>
  <div class="rayos"></div>
  <div class="burbujas" id="burbujas"></div>
</div>

<div class="app">
  <aside class="lateral" id="lateral">
    <a class="logo" href="index.php" aria-label="Gota-Cero inicio">
      Gota-Cer<svg class="logo-gota" viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1.5S2.5 12.5 2.5 19.5a9.5 9.5 0 0 0 19 0C21.5 12.5 12 1.5 12 1.5z"/><path class="brillo" d="M7.5 19.5a4.5 4.5 0 0 0 3 4.2"/></svg>
    </a>

    <div class="perfil">
      <div class="avatar"><?= e(iniciales($u['nombre'])) ?></div>
      <div>
        <strong><?= e($u['nombre']) ?></strong>
        <span><?= e($roles[$u['rol']] ?? $u['rol']) ?></span>
      </div>
    </div>

    <nav class="menu">
      <?php foreach ($menu as $clave => [$url, $txt, $ico]): ?>
        <a href="<?= $url ?>" class="<?= ($pagina ?? '') === $clave ? 'activo' : '' ?>">
          <?= icono($ico) ?><span><?= $txt ?></span>
        </a>
      <?php endforeach; ?>
    </nav>

    <div class="lateral-tip">
      <?= icono('gota', 18) ?>
      <p>Cerrar bien la llave ahorra hasta <b>20 L</b> al día por persona.</p>
    </div>

    <a class="salir" href="logout.php"><?= icono('salir') ?><span>Cerrar sesión</span></a>
  </aside>

  <main class="principal">
    <header class="barra">
      <div>
        <h1 class="saludo">¡HOLA, <?= e(mb_strtoupper($nombreCorto)) ?>!</h1>
        <p class="fecha-hoy" id="fechaHoy"></p>
      </div>
      <form class="buscador" action="reportar_fuga.php" method="get" role="search">
        <?= icono('buscar', 18) ?>
        <input type="search" name="q" placeholder="Buscar fuga, folio o ubicación" value="<?= e($_GET['q'] ?? '') ?>" aria-label="Buscar">
      </form>
      <div class="campana-wrap">
        <button class="campana" type="button" id="btnAlertas" aria-label="Alertas" aria-expanded="false">
          <?= icono('campana', 22) ?>
          <?php if ($alertasActivas): ?><span class="punto"><?= count($alertasActivas) ?></span><?php endif; ?>
        </button>
        <div class="panel-alertas" id="panelAlertas" hidden>
          <h3>Alertas</h3>
          <?php if (!$alertasActivas): ?>
            <p class="vacio">Todo en orden. Sin alertas activas.</p>
          <?php endif; ?>
          <?php foreach ($alertasActivas as $a): ?>
            <div class="alerta-item nivel-<?= e($a['nivel']) ?>">
              <?= icono($a['icono'], 18) ?>
              <div><strong><?= e($a['titulo']) ?></strong><small><?= e($a['texto']) ?></small></div>
            </div>
          <?php endforeach; ?>
        </div>
      </div>
      <button class="btn-menu" type="button" id="btnMenu" aria-label="Menú"><?= icono('menu', 22) ?></button>
    </header>

    <?php foreach ($_SESSION['flash'] ?? [] as $f): ?>
      <div class="aviso aviso-<?= e($f['tipo']) ?>" role="status"><?= icono($f['tipo'] === 'ok' ? 'check' : 'alerta', 18) ?><span><?= $f['msg'] ?></span></div>
    <?php endforeach; unset($_SESSION['flash']); ?>
