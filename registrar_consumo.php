<?php
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/datos.php';
$u = requiere_rol(['administrador', 'docente']);
$pdo = db();

$errores = [];
$viejo = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrf_valido()) {
        $errores[] = 'La sesión expiró. Vuelve a intentarlo.';
    } elseif (!puede_operar($u)) {
        $errores[] = 'Tu rol no tiene permiso para registrar datos.';
    } else {
        $accion = $_POST['accion'] ?? '';
        $viejo = $_POST;
        $st = $pdo->prepare('SELECT * FROM cisterna WHERE id_cisterna = ?');
        $st->execute([(int)($_POST['id_cisterna'] ?? 0)]);
        $cis = $st->fetch();
        if (!$cis) {
            $errores[] = 'Selecciona una cisterna válida.';
        }

        if ($accion === 'consumo' && !$errores) {
            $fecha = $_POST['fecha'] ?? '';
            $f = DateTime::createFromFormat('Y-m-d', $fecha);
            $ini = filter_var($_POST['lectura_inicial'] ?? '', FILTER_VALIDATE_INT);
            $fin = filter_var($_POST['lectura_final'] ?? '', FILTER_VALIDATE_INT);
            $periodo = in_array($_POST['periodo'] ?? '', ['diario', 'turno_matutino', 'turno_vespertino'], true) ? $_POST['periodo'] : 'diario';
            $obs = trim(mb_substr($_POST['observaciones'] ?? '', 0, 255));

            if (!$f || $f->format('Y-m-d') !== $fecha) $errores[] = 'La fecha no es válida.';
            elseif ($fecha > date('Y-m-d')) $errores[] = 'La fecha no puede ser futura.';
            if ($ini === false || $ini < 0 || $ini > $cis['capacidad']) $errores[] = 'La lectura inicial debe estar entre 0 y ' . litros($cis['capacidad']) . ' L.';
            if ($fin === false || $fin < 0 || $fin > $cis['capacidad']) $errores[] = 'La lectura final debe estar entre 0 y ' . litros($cis['capacidad']) . ' L.';
            if (!$errores && $fin > $ini) $errores[] = 'La lectura final no puede ser mayor que la inicial (si se llenó la cisterna, registra primero el llenado desde la toma).';

            if (!$errores) {
                $litros = $ini - $fin;
                $pdo->beginTransaction();
                $pdo->prepare('INSERT INTO consumo (fecha, id_cisterna, lectura_inicial, lectura_final, litros, periodo, observaciones, id_usuario) VALUES (?,?,?,?,?,?,?,?)')
                    ->execute([$fecha, $cis['id_cisterna'], $ini, $fin, $litros, $periodo, $obs ?: null, $u['id_usuario']]);
                $id = $pdo->lastInsertId();
                if ($fecha === date('Y-m-d')) {
                    $_SESSION['cambio_nivel'] = [(int)$cis['id_cisterna'] => ['antes' => (int)$cis['nivel_actual'], 'motivo' => 'Consumo de ' . litros($litros) . ' L']];
                    $pdo->prepare('UPDATE cisterna SET nivel_actual = ? WHERE id_cisterna = ?')->execute([$fin, $cis['id_cisterna']]);
                    $pdo->prepare("INSERT INTO lectura (id_cisterna, fecha, nivel, origen, id_usuario) VALUES (?, NOW(), ?, 'consumo', ?)")
                        ->execute([$cis['id_cisterna'], $fin, $u['id_usuario']]);
                }
                $pdo->commit();
                bitacora('registrar_consumo', "Consumo #$id: {$cis['nombre']} $litros L ($fecha)");
                flash('ok', 'Consumo registrado: <b>' . litros($litros) . ' L</b> en ' . e($cis['nombre']) . '.'
                    . ($fecha === date('Y-m-d')
                        ? ' El nivel pasó de <b>' . litros($cis['nivel_actual']) . ' L</b> a <b>' . litros($fin) . ' L</b>.'
                        : ' Como la fecha no es hoy, solo se guardó en el historial (el nivel actual no cambia).'));
                header('Location: registrar_consumo.php');
                exit;
            }
        } elseif ($accion === 'nivel' && !$errores) {
            // HU-02 / RF-04: lectura de nivel medida directamente en la cisterna
            $nivel = filter_var($_POST['nivel'] ?? '', FILTER_VALIDATE_INT);
            $obs = trim(mb_substr($_POST['observaciones'] ?? '', 0, 200));
            if ($nivel === false || $nivel < 0 || $nivel > $cis['capacidad']) {
                $errores[] = 'El nivel medido debe estar entre 0 y ' . litros($cis['capacidad']) . ' L (capacidad de ' . $cis['nombre'] . ').';
            }
            if (!$errores) {
                $pdo->beginTransaction();
                $pdo->prepare('UPDATE cisterna SET nivel_actual = ? WHERE id_cisterna = ?')->execute([$nivel, $cis['id_cisterna']]);
                $pdo->prepare("INSERT INTO lectura (id_cisterna, fecha, nivel, origen, id_usuario) VALUES (?, NOW(), ?, 'manual', ?)")
                    ->execute([$cis['id_cisterna'], $nivel, $u['id_usuario']]);
                $pdo->commit();
                $_SESSION['cambio_nivel'] = [(int)$cis['id_cisterna'] => ['antes' => (int)$cis['nivel_actual'], 'motivo' => 'Lectura de nivel: ' . litros($nivel) . ' L']];
                bitacora('registrar_nivel', "{$cis['nombre']}: " . litros($cis['nivel_actual']) . ' L → ' . litros($nivel) . ' L' . ($obs !== '' ? " · $obs" : ''));
                flash('ok', 'Lectura de nivel registrada en ' . e($cis['nombre']) . ': <b>' . litros($nivel) . ' L</b> (antes ' . litros($cis['nivel_actual']) . ' L).');
                header('Location: registrar_consumo.php');
                exit;
            }
        } elseif ($accion === 'abastecimiento' && !$errores) {
            $st = $pdo->prepare('SELECT * FROM toma_agua WHERE id_toma = ?');
            $st->execute([(int)($_POST['id_toma'] ?? 0)]);
            $toma = $st->fetch();
            $lt = filter_var($_POST['litros'] ?? '', FILTER_VALIDATE_INT);
            $libre = $cis['capacidad'] - $cis['nivel_actual'];
            if (!$toma) $errores[] = 'Selecciona una toma de agua válida.';
            if ($lt === false || $lt <= 0) $errores[] = 'Indica los litros que entraron a la cisterna.';
            elseif ($lt > $libre) $errores[] = 'Solo caben ' . litros($libre) . ' L más en ' . e($cis['nombre']) . '.';
            if (!$errores) {
                $costo = round($lt / 1000 * (float)config('tarifa_m3', 0), 2);
                $obs = trim(mb_substr($_POST['observaciones'] ?? '', 0, 255));
                $pdo->beginTransaction();
                $pdo->prepare('INSERT INTO abastecimiento (fecha, id_toma, id_cisterna, litros, costo, id_usuario, observaciones) VALUES (NOW(),?,?,?,?,?,?)')
                    ->execute([$toma['id_toma'], $cis['id_cisterna'], $lt, $costo, $u['id_usuario'], $obs ?: null]);
                $pdo->prepare('UPDATE cisterna SET nivel_actual = nivel_actual + ? WHERE id_cisterna = ?')->execute([$lt, $cis['id_cisterna']]);
                $pdo->prepare("INSERT INTO lectura (id_cisterna, fecha, nivel, origen, id_usuario) VALUES (?, NOW(), ?, 'abastecimiento', ?)")
                    ->execute([$cis['id_cisterna'], $cis['nivel_actual'] + $lt, $u['id_usuario']]);
                $pdo->commit();
                $_SESSION['cambio_nivel'] = [(int)$cis['id_cisterna'] => ['antes' => (int)$cis['nivel_actual'], 'motivo' => 'Llenado de ' . litros($lt) . ' L (' . $toma['nombre'] . ')']];
                bitacora('registrar_llenado', "{$toma['nombre']} → {$cis['nombre']} $lt L");
                flash('ok', 'Llenado registrado: <b>' . litros($lt) . ' L</b> desde ' . e($toma['nombre']) . ' a ' . e($cis['nombre']) . '.');
                header('Location: registrar_consumo.php');
                exit;
            }
        }
    }
}

$pagina = 'consumo';
$titulo = 'Registrar consumo';
$scriptPagina = 'consumo.js';
require __DIR__ . '/includes/header.php';

$listaCisternas = cisternas();
$listaTomas = tomas();
$puede = puede_operar($u);
$dis = $puede ? '' : 'disabled';

$filtroC = (int)($_GET['c'] ?? 0);
$sql = 'SELECT co.*, ci.nombre cisterna, us.nombre usuario FROM consumo co
        JOIN cisterna ci ON ci.id_cisterna = co.id_cisterna
        LEFT JOIN usuario us ON us.id_usuario = co.id_usuario';
$par = [];
if ($filtroC) { $sql .= ' WHERE co.id_cisterna = ?'; $par[] = $filtroC; }
$sql .= ' ORDER BY co.fecha DESC, co.id_consumo DESC LIMIT 15';
$st = $pdo->prepare($sql);
$st->execute($par);
$registros = $st->fetchAll();

// Cambio de nivel recién registrado (para animarlo)
$cambio = $_SESSION['cambio_nivel'] ?? [];
unset($_SESSION['cambio_nivel']);

// Movimientos de nivel: cada lectura con el nivel anterior y el cambio
$movimientos = $pdo->query("SELECT * FROM (
        SELECT l.id_lectura, l.fecha, l.nivel, l.origen, c.nombre cisterna, c.capacidad, u.nombre usuario,
               LAG(l.nivel) OVER (PARTITION BY l.id_cisterna ORDER BY l.fecha, l.id_lectura) antes
        FROM lectura l JOIN cisterna c ON c.id_cisterna = l.id_cisterna
        LEFT JOIN usuario u ON u.id_usuario = l.id_usuario) x
    ORDER BY fecha DESC, id_lectura DESC LIMIT 20")->fetchAll();
$origenes = ['consumo' => 'Consumo', 'abastecimiento' => 'Llenado (toma)', 'transferencia' => 'Transferencia', 'manual' => 'Lectura de nivel'];

$llenados = $pdo->query('SELECT a.*, t.nombre toma, c.nombre cisterna FROM abastecimiento a
    JOIN toma_agua t ON t.id_toma = a.id_toma JOIN cisterna c ON c.id_cisterna = a.id_cisterna
    ORDER BY a.fecha DESC LIMIT 10')->fetchAll();
$periodos = ['diario' => 'Diario', 'turno_matutino' => 'Turno matutino', 'turno_vespertino' => 'Turno vespertino'];
$sel = (int)($viejo['id_cisterna'] ?? $listaCisternas[0]['id_cisterna']);
?>

<div class="encabezado-pagina">
  <h2>Registrar consumo</h2>
  <p>Captura la lectura de la cisterna al inicio y al final del periodo. Gota-Cero calcula el consumo automáticamente.</p>
</div>

<?php if ($errores): ?>
  <div class="aviso aviso-error" role="alert"><?= icono('alerta', 18) ?><span><?= implode('<br>', array_map('e', $errores)) ?></span></div>
<?php endif; ?>

<!-- ===== Nivel de las cisternas y cómo cambia ===== -->
<section class="tarjeta niveles-vivos">
  <div class="tarjeta-cab">
    <h2><?= icono('tanque') ?> Así cambia el nivel de las cisternas</h2>
  </div>
  <div class="niveles-grid">
    <div class="formula" aria-label="Fórmula del nivel">
      <div class="formula-linea"><span class="f-caja">Nivel nuevo</span><b>=</b><span class="f-caja">Nivel anterior</span></div>
      <div class="formula-linea"><b class="menos">−</b><span class="f-caja menos">Consumo <small>(inicial − final)</small></span></div>
      <div class="formula-linea"><b class="mas">+</b><span class="f-caja mas">Llenado desde Toma 1 / Toma 2</span></div>
      <div class="formula-linea"><b>±</b><span class="f-caja">Transferencia entre cisternas</span></div>
      <p class="nota">Al guardar un consumo con fecha de hoy, la <b>lectura final</b> se convierte en el nivel actual de la cisterna. Una <b>lectura de nivel</b> medida en la cisterna reemplaza el nivel actual.</p>
    </div>
    <?php foreach ($listaCisternas as $c):
      $pctAhora = $c['capacidad'] ? $c['nivel_actual'] / $c['capacidad'] * 100 : 0;
      $cm = $cambio[(int)$c['id_cisterna']] ?? null;
      $pctAntes = $cm && $c['capacidad'] ? $cm['antes'] / $c['capacidad'] * 100 : $pctAhora;
    ?>
      <div class="nivel-vivo <?= $cm ? 'con-cambio' : '' ?>" data-pct-final="<?= round($pctAhora, 1) ?>" style="--pct:<?= round($pctAntes, 1) ?>">
        <div class="mini-cis">
          <div class="agua"><svg class="onda o1" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q 25 0 50 10 T 100 10 T 150 10 T 200 10 V20 H0z"/></svg></div>
          <?php if ($cm): $d = $c['nivel_actual'] - $cm['antes']; ?>
            <span class="delta <?= $d >= 0 ? 'sube' : 'baja' ?>"><?= ($d >= 0 ? '+' : '−') . litros(abs($d)) ?> L</span>
          <?php endif; ?>
        </div>
        <div>
          <h3><?= e($c['nombre']) ?></h3>
          <p class="nivel-num"><b><?= litros($c['nivel_actual']) ?></b> / <?= litros($c['capacidad']) ?> L · <?= round($pctAhora) ?>%</p>
          <?php if ($cm): ?>
            <p class="antes-ahora"><span><?= litros($cm['antes']) ?> L</span> → <b><?= litros($c['nivel_actual']) ?> L</b><br><small><?= e($cm['motivo']) ?></small></p>
          <?php else: ?>
            <p class="nota">Capacidad registrada: <?= litros($c['capacidad']) ?> L</p>
          <?php endif; ?>
        </div>
      </div>
    <?php endforeach; ?>
  </div>
</section>

<div class="registro-grid">
  <form class="tarjeta formulario" method="post" id="formConsumo" novalidate>
    <?= csrf_campo() ?>
    <input type="hidden" name="accion" value="consumo">
    <div class="tarjeta-cab"><h2><?= icono('registro') ?> Nueva lectura de consumo</h2></div>

    <div class="form-cuerpo">
      <div class="campos">
        <div class="dos">
          <label class="campo"><span>Fecha</span>
            <input type="date" name="fecha" required max="<?= date('Y-m-d') ?>" value="<?= e($viejo['fecha'] ?? date('Y-m-d')) ?>" <?= $dis ?>>
          </label>
          <label class="campo"><span>Periodo</span>
            <select name="periodo" <?= $dis ?>>
              <?php foreach ($periodos as $k => $v): ?><option value="<?= $k ?>" <?= ($viejo['periodo'] ?? '') === $k ? 'selected' : '' ?>><?= $v ?></option><?php endforeach; ?>
            </select>
          </label>
        </div>

        <fieldset class="campo">
          <legend>Cisterna</legend>
          <div class="selector-cisterna">
            <?php foreach ($listaCisternas as $c): ?>
              <label class="opcion-cisterna">
                <input type="radio" name="id_cisterna" value="<?= $c['id_cisterna'] ?>" data-cap="<?= $c['capacidad'] ?>" data-nivel="<?= $c['nivel_actual'] ?>" <?= $sel === (int)$c['id_cisterna'] ? 'checked' : '' ?> <?= $dis ?>>
                <span><b><?= e($c['nombre']) ?></b><small><?= litros($c['nivel_actual']) ?> / <?= litros($c['capacidad']) ?> L</small></span>
              </label>
            <?php endforeach; ?>
          </div>
        </fieldset>

        <div class="dos">
          <label class="campo"><span>Lectura inicial (L)</span>
            <input type="number" name="lectura_inicial" id="ini" min="0" step="10" required value="<?= e($viejo['lectura_inicial'] ?? '') ?>" <?= $dis ?>>
          </label>
          <label class="campo"><span>Lectura final (L)</span>
            <input type="number" name="lectura_final" id="fin" min="0" step="10" required value="<?= e($viejo['lectura_final'] ?? '') ?>" <?= $dis ?>>
          </label>
        </div>

        <div class="consumo-calculado" id="calc" aria-live="polite">
          <span>Consumo calculado</span>
          <strong><output id="calcLitros">0</output> L</strong>
          <small id="calcNota">Ingresa ambas lecturas</small>
        </div>

        <label class="campo"><span>Observaciones</span>
          <textarea name="observaciones" rows="3" maxlength="255" placeholder="Ej. Evento deportivo, riego de jardines, fuga detectada…" <?= $dis ?>><?= e($viejo['observaciones'] ?? '') ?></textarea>
        </label>
      </div>

      <div class="vista-tanque" aria-hidden="true">
        <div class="mini-tanque" id="miniTanque" style="--ini:0; --fin:0">
          <div class="mini-ini"></div>
          <div class="mini-fin"><svg class="onda o1" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q 25 0 50 10 T 100 10 T 150 10 T 200 10 V20 H0z"/></svg></div>
          <span class="mini-et et-ini">Inicial</span>
          <span class="mini-et et-fin">Final</span>
        </div>
        <p id="miniCap">Capacidad —</p>
      </div>
    </div>

    <button class="btn btn-primario" type="submit" <?= $dis ?>><?= icono('check', 18) ?> Guardar consumo</button>
  </form>

  <div class="columna-forms">
  <form class="tarjeta formulario formulario-toma" method="post" novalidate>
    <?= csrf_campo() ?>
    <input type="hidden" name="accion" value="abastecimiento">
    <div class="tarjeta-cab"><h2><?= icono('toma') ?> Llenado desde toma</h2></div>
    <p class="nota">Registra el agua que entra a una cisterna desde la Toma 1 o la Toma 2. El costo se calcula con la tarifa de $<?= e(config('tarifa_m3')) ?>/m³.</p>
    <fieldset class="campo">
      <legend>Toma de agua</legend>
      <div class="selector-toma">
        <?php foreach ($listaTomas as $i => $t): ?>
          <label><input type="radio" name="id_toma" value="<?= $t['id_toma'] ?>" <?= $i === 0 ? 'checked' : '' ?> <?= $dis ?>><span><?= icono('toma', 18) ?> <?= e($t['nombre']) ?></span></label>
        <?php endforeach; ?>
      </div>
    </fieldset>
    <label class="campo"><span>Cisterna destino</span>
      <select name="id_cisterna" id="destino" <?= $dis ?>>
        <?php foreach ($listaCisternas as $c): ?>
          <option value="<?= $c['id_cisterna'] ?>" data-libre="<?= $c['capacidad'] - $c['nivel_actual'] ?>"><?= e($c['nombre']) ?> · caben <?= litros($c['capacidad'] - $c['nivel_actual']) ?> L</option>
        <?php endforeach; ?>
      </select>
    </label>
    <label class="campo"><span>Litros recibidos</span>
      <input type="number" name="litros" id="litrosToma" min="10" step="10" required <?= $dis ?>>
    </label>
    <p class="costo-est">Costo estimado: <b id="costoToma" data-tarifa="<?= e(config('tarifa_m3')) ?>">$0.00</b></p>
    <label class="campo"><span>Observaciones</span>
      <input type="text" name="observaciones" maxlength="255" placeholder="Opcional" <?= $dis ?>>
    </label>
    <button class="btn btn-secundario" type="submit" <?= $dis ?>><?= icono('gota', 18) ?> Registrar llenado</button>
  </form>

  <form class="tarjeta formulario" method="post" id="formNivel" novalidate>
    <?= csrf_campo() ?>
    <input type="hidden" name="accion" value="nivel">
    <div class="tarjeta-cab"><h2><?= icono('tanque') ?> Lectura de nivel</h2></div>
    <p class="nota">Registra cuántos litros tiene la cisterna al revisarla. El nivel medido reemplaza al nivel actual y queda en el historial.</p>
    <label class="campo"><span>Cisterna</span>
      <select name="id_cisterna" <?= $dis ?>>
        <?php foreach ($listaCisternas as $c): ?>
          <option value="<?= $c['id_cisterna'] ?>"><?= e($c['nombre']) ?> · ahora <?= litros($c['nivel_actual']) ?> / <?= litros($c['capacidad']) ?> L</option>
        <?php endforeach; ?>
      </select>
    </label>
    <label class="campo"><span>Nivel medido (L)</span>
      <input type="number" name="nivel" min="0" step="1" required placeholder="Ej. 3200" <?= $dis ?>>
    </label>
    <label class="campo"><span>Observaciones</span>
      <input type="text" name="observaciones" maxlength="200" placeholder="Opcional" <?= $dis ?>>
    </label>
    <button class="btn btn-secundario" type="submit" <?= $dis ?>><?= icono('check', 18) ?> Guardar lectura</button>
  </form>
  </div>
</div>

<section class="tarjeta">
  <div class="tarjeta-cab">
    <h2>Historial</h2>
    <div class="pestanas" role="tablist">
      <button type="button" role="tab" aria-selected="true" data-tab="tabMovimientos">Movimientos de nivel</button>
      <button type="button" role="tab" aria-selected="false" data-tab="tabConsumos">Consumos</button>
      <button type="button" role="tab" aria-selected="false" data-tab="tabLlenados">Llenados</button>
    </div>
  </div>

  <div id="tabMovimientos" class="tab-panel">
    <p class="nota" style="margin-top:0">Cada fila muestra cómo quedó la cisterna después de un consumo, un llenado, una transferencia o una lectura de nivel.</p>
    <div class="tabla-scroll">
      <table class="tabla">
        <thead><tr><th>Fecha</th><th>Cisterna</th><th>Movimiento</th><th class="num">Antes</th><th class="num">Cambio</th><th class="num">Después</th><th>Nivel</th><th>Usuario</th></tr></thead>
        <tbody>
        <?php foreach ($movimientos as $m): $d = $m['antes'] === null ? null : $m['nivel'] - $m['antes']; $pm = $m['capacidad'] ? round($m['nivel'] / $m['capacidad'] * 100) : 0; ?>
          <tr>
            <td><?= date('d/m/Y H:i', strtotime($m['fecha'])) ?></td>
            <td><?= e($m['cisterna']) ?></td>
            <td><span class="mov mov-<?= e($m['origen']) ?>"><?= $origenes[$m['origen']] ?? e($m['origen']) ?></span></td>
            <td class="num"><?= $m['antes'] === null ? '—' : litros($m['antes']) . ' L' ?></td>
            <td class="num"><?php if ($d !== null): ?><b class="<?= $d >= 0 ? 'cambio-mas' : 'cambio-menos' ?>"><?= ($d >= 0 ? '+' : '−') . litros(abs($d)) ?> L</b><?php else: ?>—<?php endif; ?></td>
            <td class="num"><b><?= litros($m['nivel']) ?> L</b></td>
            <td><span class="barrita"><i style="width:<?= $pm ?>%"></i></span> <?= $pm ?>%</td>
            <td><?= e($m['usuario'] ?? '—') ?></td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>

  <div id="tabConsumos" class="tab-panel" hidden>
    <form class="filtros" method="get">
      <label>Cisterna:
        <select name="c" onchange="this.form.submit()">
          <option value="0">Todas</option>
          <?php foreach ($listaCisternas as $c): ?><option value="<?= $c['id_cisterna'] ?>" <?= $filtroC === (int)$c['id_cisterna'] ? 'selected' : '' ?>><?= e($c['nombre']) ?></option><?php endforeach; ?>
        </select>
      </label>
    </form>
    <div class="tabla-scroll">
      <table class="tabla">
        <thead><tr><th>Fecha</th><th>Cisterna</th><th>Periodo</th><th class="num">Inicial</th><th class="num">Final</th><th class="num">Consumo</th><th>Observaciones</th><th>Registró</th></tr></thead>
        <tbody>
        <?php foreach ($registros as $r): ?>
          <tr>
            <td><?= date('d/m/Y', strtotime($r['fecha'])) ?></td>
            <td><?= e($r['cisterna']) ?></td>
            <td><?= $periodos[$r['periodo']] ?? e($r['periodo']) ?></td>
            <td class="num"><?= litros($r['lectura_inicial']) ?></td>
            <td class="num"><?= litros($r['lectura_final']) ?></td>
            <td class="num"><b><?= litros($r['litros']) ?> L</b></td>
            <td class="obs"><?= e($r['observaciones'] ?? '—') ?></td>
            <td><?= e($r['usuario'] ?? '—') ?></td>
          </tr>
        <?php endforeach; ?>
        <?php if (!$registros): ?><tr><td colspan="8" class="vacio">Sin registros.</td></tr><?php endif; ?>
        </tbody>
      </table>
    </div>
  </div>

  <div id="tabLlenados" class="tab-panel" hidden>
    <div class="tabla-scroll">
      <table class="tabla">
        <thead><tr><th>Fecha</th><th>Toma</th><th>Cisterna</th><th class="num">Litros</th><th class="num">Costo</th><th>Observaciones</th></tr></thead>
        <tbody>
        <?php foreach ($llenados as $r): ?>
          <tr>
            <td><?= date('d/m/Y H:i', strtotime($r['fecha'])) ?></td>
            <td><?= e($r['toma']) ?></td>
            <td><?= e($r['cisterna']) ?></td>
            <td class="num"><b><?= litros($r['litros']) ?> L</b></td>
            <td class="num">$<?= number_format($r['costo'], 2) ?></td>
            <td class="obs"><?= e($r['observaciones'] ?? '—') ?></td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>
</section>

<?php require __DIR__ . '/includes/footer.php'; ?>
