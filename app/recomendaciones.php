<?php
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/datos.php';
$u = requiere_login();
$pdo = db();

$categorias = [
    'sanitarios' => ['Sanitarios', 'gota'],
    'llaves'     => ['Llaves y tarjas', 'llave'],
    'bebederos'  => ['Bebederos', 'gota'],
    'jardin'     => ['Jardín y riego', 'foco'],
    'cisternas'  => ['Cisternas y tomas', 'tanque'],
    'cultura'    => ['Cultura del agua', 'usuarios'],
];
$dirigidos = ['todos' => 'Todos'] + ROLES;
$errores = [];
$viejo = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $accion = $_POST['accion'] ?? '';
    if (!csrf_valido()) {
        $errores[] = 'La sesión expiró. Vuelve a intentarlo.';
    } elseif ($accion === 'crear' && puede_operar($u)) {
        $viejo = $_POST;
        $cat = $_POST['categoria'] ?? '';
        $tit = trim(mb_substr($_POST['titulo'] ?? '', 0, 120));
        $des = trim(mb_substr($_POST['descripcion'] ?? '', 0, 1000));
        $dir = $_POST['dirigido_a'] ?? 'todos';
        $aho = ($_POST['ahorro_litros'] ?? '') === '' ? null : filter_var($_POST['ahorro_litros'], FILTER_VALIDATE_INT);
        if (!isset($categorias[$cat])) $errores[] = 'Elige una categoría.';
        if (mb_strlen($tit) < 5) $errores[] = 'Escribe un título (mínimo 5 letras).';
        if (mb_strlen($des) < 10) $errores[] = 'Describe la recomendación (mínimo 10 letras).';
        if (!isset($dirigidos[$dir])) $errores[] = 'Elige a quién va dirigida.';
        if ($aho === false || ($aho !== null && $aho < 0)) $errores[] = 'El ahorro estimado debe ser un número de litros.';
        if (!$errores) {
            $pdo->prepare('INSERT INTO recomendacion (categoria, titulo, descripcion, ahorro_litros, dirigido_a, id_usuario) VALUES (?,?,?,?,?,?)')
                ->execute([$cat, $tit, $des, $aho, $dir, $u['id_usuario']]);
            bitacora('crear_recomendacion', $tit);
            flash('ok', 'Recomendación publicada: <b>' . e($tit) . '</b>.');
            header('Location: recomendaciones.php');
            exit;
        }
    } elseif ($accion === 'ocultar' && es_admin($u)) {
        $id = (int)($_POST['id'] ?? 0);
        $pdo->prepare('UPDATE recomendacion SET activa = 0 WHERE id_recomendacion = ?')->execute([$id]);
        bitacora('ocultar_recomendacion', "#$id");
        flash('ok', 'La recomendación se ocultó.');
        header('Location: recomendaciones.php');
        exit;
    }
}

$pagina = 'recomendaciones';
$titulo = 'Recomendaciones';
require __DIR__ . '/includes/header.php';

/* ---------- Recomendaciones automáticas según los datos ---------- */
$auto = [];
$hoy = (int)$pdo->query('SELECT COALESCE(SUM(litros),0) FROM consumo WHERE fecha = CURDATE()')->fetchColumn();
$prom = promedio_diario();
$umbral = (float)config('umbral_nivel_bajo', 25);
$personas = (int)config('alumnos', 1200) + (int)config('docentes', 70) + (int)config('administrativos', 50);

if ($prom > 0 && $hoy > $prom * 1.1) {
    $auto[] = ['critico', 'Hoy se está usando más agua de lo normal',
        sprintf('Van %s L, %d%% arriba del promedio (%s L). Revisen sanitarios y llaves de su edificio.', litros($hoy), round(($hoy / $prom - 1) * 100), litros($prom))];
} elseif ($prom > 0 && $hoy > 0 && $hoy < $prom * 0.9) {
    $auto[] = ['ok', '¡Buen trabajo! Hoy se consume menos que el promedio',
        sprintf('Van %s L contra un promedio de %s L. Sigan cerrando bien las llaves.', litros($hoy), litros($prom))];
}
$cis = cisternas();
foreach ($cis as $c) {
    $pct = $c['capacidad'] ? $c['nivel_actual'] / $c['capacidad'] * 100 : 0;
    if ($pct < $umbral) {
        $otra = null;
        foreach ($cis as $o) {
            if ($o['id_cisterna'] !== $c['id_cisterna'] && $o['capacidad'] && $o['nivel_actual'] / $o['capacidad'] * 100 > 50) $otra = $o;
        }
        $auto[] = ['aviso', $c['nombre'] . ' está en ' . round($pct) . '%',
            $otra ? 'Transfiere agua desde ' . $otra['nombre'] . ' (tiene ' . litros($otra['nivel_actual']) . ' L) o abre su toma de agua. Mientras tanto, eviten usos no esenciales.'
                  : 'Abre la toma de agua para llenarla y eviten usos no esenciales como el riego.'];
    }
}
$pend = (int)$pdo->query("SELECT COUNT(*) FROM fuga WHERE estado <> 'atendida'")->fetchColumn();
if ($pend > 0) {
    $auto[] = ['aviso', "Hay $pend fuga" . ($pend > 1 ? 's' : '') . ' sin atender',
        'Cada fuga puede desperdiciar cientos de litros al día. ' . (puede_operar($u) ? 'Atiende primero las urgentes en Reportar fugas.' : 'Si ves otra, repórtala con foto.')];
}
if ($prom > 0) {
    $auto[] = ['info', 'Cada persona usa en promedio ' . number_format($prom / max(1, $personas), 1) . ' L al día',
        'Si cada una de las ' . litros($personas) . ' personas del plantel ahorra 1 litro diario, se ahorran ' . litros($personas * 20) . ' L al mes (20 días de clase).'];
}

/* ---------- Catálogo ---------- */
$fCat = isset($categorias[$_GET['cat'] ?? '']) ? $_GET['cat'] : '';
$paraMi = isset($_GET['mi']);
$sql = 'SELECT r.*, us.nombre autor FROM recomendacion r LEFT JOIN usuario us ON us.id_usuario = r.id_usuario WHERE r.activa = 1';
$par = [];
if ($fCat) { $sql .= ' AND r.categoria = ?'; $par[] = $fCat; }
if ($paraMi) { $sql .= " AND r.dirigido_a IN ('todos', ?)"; $par[] = $u['rol']; }
$sql .= " ORDER BY FIELD(r.dirigido_a, ?, 'todos') DESC, r.id_recomendacion DESC";
$par[] = $u['rol'];
$st = $pdo->prepare($sql);
$st->execute($par);
$recs = $st->fetchAll();
$ahorroTotal = (int)$pdo->query('SELECT COALESCE(SUM(ahorro_litros),0) FROM recomendacion WHERE activa = 1')->fetchColumn();
$qs = fn(array $extra) => '?' . http_build_query(array_filter(array_merge(['cat' => $fCat, 'mi' => $paraMi ? 1 : null], $extra), fn($v) => $v !== null && $v !== ''));
?>

<div class="encabezado-pagina">
  <h2>Recomendaciones de ahorro</h2>
  <p>Acciones concretas para reducir el consumo de agua en el plantel. Las primeras se generan con los datos de hoy; abajo están las recomendaciones para cada tipo de usuario.</p>
</div>

<?php if ($errores): ?>
  <div class="aviso aviso-error" role="alert"><?= icono('alerta', 18) ?><span><?= implode('<br>', array_map('e', $errores)) ?></span></div>
<?php endif; ?>

<section class="tarjeta">
  <div class="tarjeta-cab"><h2><?= icono('grafica') ?> Según los datos de hoy</h2><span class="chip">Se actualizan solas</span></div>
  <div class="recs-auto">
    <?php foreach ($auto as [$tipo, $tit, $txt]): ?>
      <div class="rec-auto rec-<?= $tipo ?>">
        <?= icono($tipo === 'ok' ? 'check' : ($tipo === 'info' ? 'gota' : 'alerta'), 22) ?>
        <div><strong><?= e($tit) ?></strong><p><?= e($txt) ?></p></div>
      </div>
    <?php endforeach; ?>
    <?php if (!$auto): ?><p class="vacio">Todo en orden por ahora.</p><?php endif; ?>
  </div>
</section>

<div class="recs-layout">
  <section class="tarjeta">
    <div class="tarjeta-cab">
      <h2><?= icono('foco') ?> Recomendaciones</h2>
      <span class="chip">Ahorro posible: <?= litros($ahorroTotal) ?> L/día</span>
    </div>
    <nav class="filtro-estado">
      <a href="<?= $qs(['cat' => null]) ?>" class="<?= $fCat === '' ? 'activo' : '' ?>">Todas</a>
      <?php foreach ($categorias as $k => [$nom]): ?>
        <a href="<?= $qs(['cat' => $k]) ?>" class="<?= $fCat === $k ? 'activo' : '' ?>"><?= $nom ?></a>
      <?php endforeach; ?>
      <a href="<?= $qs(['mi' => $paraMi ? null : 1]) ?>" class="para-mi <?= $paraMi ? 'activo' : '' ?>"><?= icono('alumno', 14) ?> Solo para <?= e(mb_strtolower(ROLES[$u['rol']])) ?></a>
    </nav>

    <div class="recs-grid">
      <?php foreach ($recs as $r): [$catNom, $catIco] = $categorias[$r['categoria']]; $mia = in_array($r['dirigido_a'], ['todos', $u['rol']], true); ?>
        <article class="rec-card <?= $mia ? 'mia' : '' ?>">
          <div class="rec-top">
            <span class="rec-ico cat-<?= e($r['categoria']) ?>"><?= icono($catIco, 20) ?></span>
            <span class="rec-cat"><?= $catNom ?></span>
            <span class="rec-para para-<?= e($r['dirigido_a']) ?>"><?= $r['dirigido_a'] === 'todos' ? 'Para todos' : 'Para ' . e(mb_strtolower(ROLES[$r['dirigido_a']])) ?></span>
          </div>
          <h3><?= e($r['titulo']) ?></h3>
          <p><?= e($r['descripcion']) ?></p>
          <div class="rec-pie">
            <?php if ($r['ahorro_litros']): ?><span class="rec-ahorro"><?= icono('gota', 14) ?> ≈ <?= litros($r['ahorro_litros']) ?> L/día</span><?php else: ?><span></span><?php endif; ?>
            <?php if (es_admin($u)): ?>
              <form method="post"><?= csrf_campo() ?><input type="hidden" name="accion" value="ocultar"><input type="hidden" name="id" value="<?= (int)$r['id_recomendacion'] ?>"><button class="btn-texto" type="submit">Ocultar</button></form>
            <?php endif; ?>
          </div>
        </article>
      <?php endforeach; ?>
      <?php if (!$recs): ?><p class="vacio">No hay recomendaciones con ese filtro.</p><?php endif; ?>
    </div>
  </section>

  <?php if (puede_operar($u)): ?>
  <form class="tarjeta formulario" method="post" novalidate>
    <?= csrf_campo() ?>
    <input type="hidden" name="accion" value="crear">
    <div class="tarjeta-cab"><h2><?= icono('foco') ?> Nueva recomendación</h2></div>
    <label class="campo"><span>Título</span><input type="text" name="titulo" maxlength="120" required value="<?= e($viejo['titulo'] ?? '') ?>" placeholder="Ej. Cierra la llave al lavar el material"></label>
    <label class="campo"><span>Descripción</span><textarea name="descripcion" rows="3" maxlength="1000" required><?= e($viejo['descripcion'] ?? '') ?></textarea></label>
    <div class="dos">
      <label class="campo"><span>Categoría</span>
        <select name="categoria"><?php foreach ($categorias as $k => [$nom]): ?><option value="<?= $k ?>" <?= ($viejo['categoria'] ?? '') === $k ? 'selected' : '' ?>><?= $nom ?></option><?php endforeach; ?></select>
      </label>
      <label class="campo"><span>Dirigida a</span>
        <select name="dirigido_a"><?php foreach ($dirigidos as $k => $nom): ?><option value="<?= $k ?>" <?= ($viejo['dirigido_a'] ?? '') === $k ? 'selected' : '' ?>><?= $nom ?></option><?php endforeach; ?></select>
      </label>
    </div>
    <label class="campo"><span>Ahorro estimado (litros por día, opcional)</span><input type="number" name="ahorro_litros" min="0" step="10" value="<?= e($viejo['ahorro_litros'] ?? '') ?>"></label>
    <button class="btn btn-primario" type="submit"><?= icono('check', 18) ?> Publicar</button>
  </form>
  <?php endif; ?>
</div>

<?php require __DIR__ . '/includes/footer.php'; ?>
