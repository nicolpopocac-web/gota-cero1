<?php
require_once __DIR__ . '/includes/auth.php';
$pagina = 'dashboard';
$titulo = 'Cuadro de mando';
$usaGraficas = true;
$scriptPagina = ['dashboard.js', 'transferir.js'];
require __DIR__ . '/includes/header.php';

$pdo = db();
$alumnos = (int)config('alumnos', 1200);
$poblacion = [
    'alumno'        => ['Alumnos', (int)config('alumnos', 1200), 'alumno'],
    'docente'       => ['Docentes', (int)config('docentes', 70), 'docente'],
    'administrativo'=> ['Administrativos', (int)config('administrativos', 50), 'usuarios'],
];
$personas = array_sum(array_column($poblacion, 1));

// Recomendación del día para el tipo de usuario
$stRec = $pdo->prepare("SELECT * FROM recomendacion WHERE activa = 1 AND dirigido_a IN ('todos', ?) ORDER BY id_recomendacion");
$stRec->execute([$u['rol']]);
$recsRol = $stRec->fetchAll();
$recDia = $recsRol ? $recsRol[(int)date('z') % count($recsRol)] : null;
$listaCisternas = cisternas();

// Última lectura por cisterna
$ultimas = $pdo->query('SELECT id_cisterna, MAX(fecha) f FROM lectura GROUP BY id_cisterna')->fetchAll(PDO::FETCH_KEY_PAIR);

// Últimas transferencias entre cisternas
asegurar_transferencias();
$transferencias = $pdo->query('SELECT t.litros, t.fecha, o.nombre origen, d.nombre destino, u.nombre usuario FROM transferencia t
    JOIN cisterna o ON o.id_cisterna = t.id_origen JOIN cisterna d ON d.id_cisterna = t.id_destino
    LEFT JOIN usuario u ON u.id_usuario = t.id_usuario ORDER BY t.id_transferencia DESC LIMIT 3')->fetchAll();

// Consumo
$hoy = (int)$pdo->query('SELECT COALESCE(SUM(litros),0) FROM consumo WHERE fecha = CURDATE()')->fetchColumn();
$mes = (int)$pdo->query("SELECT COALESCE(SUM(litros),0) FROM consumo WHERE DATE_FORMAT(fecha,'%Y-%m') = DATE_FORMAT(CURDATE(),'%Y-%m')")->fetchColumn();
$mesAnt = (int)$pdo->query("SELECT COALESCE(SUM(litros),0) FROM consumo
    WHERE DATE_FORMAT(fecha,'%Y-%m') = DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH),'%Y-%m')
      AND DAY(fecha) <= DAY(CURDATE())")->fetchColumn();
$prom = promedio_diario();

// Meta del mes
$meta = $pdo->query("SELECT * FROM meta WHERE periodo = DATE_FORMAT(CURDATE(),'%Y-%m')")->fetch();

// Tomas de agua: litros y gasto del mes
$tomasMes = $pdo->query("SELECT t.id_toma, t.nombre, t.ubicacion, t.medidor, t.estado,
        COALESCE(SUM(a.litros),0) litros, COALESCE(SUM(a.costo),0) costo, COUNT(a.id_abastecimiento) n
    FROM toma_agua t
    LEFT JOIN abastecimiento a ON a.id_toma = t.id_toma AND DATE_FORMAT(a.fecha,'%Y-%m') = DATE_FORMAT(CURDATE(),'%Y-%m')
    GROUP BY t.id_toma ORDER BY t.id_toma")->fetchAll();
$gastoMes = array_sum(array_column($tomasMes, 'costo'));
$gastoMesAnt = (float)$pdo->query("SELECT COALESCE(SUM(costo),0) FROM abastecimiento
    WHERE DATE_FORMAT(fecha,'%Y-%m') = DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH),'%Y-%m')")->fetchColumn();

// Fugas
$fugasEstado = $pdo->query("SELECT estado, COUNT(*) FROM fuga GROUP BY estado")->fetchAll(PDO::FETCH_KEY_PAIR);
$fugasTotal = array_sum($fugasEstado);
$fugasAtendidas = (int)($fugasEstado['atendida'] ?? 0);
$fugasAbiertas = $pdo->query("SELECT * FROM fuga WHERE estado <> 'atendida'
    ORDER BY FIELD(prioridad,'urgente','alta','media','baja'), fecha_reporte DESC LIMIT 4")->fetchAll();
$tiempoAtencion = $pdo->query("SELECT AVG(TIMESTAMPDIFF(HOUR, fecha_reporte, fecha_atencion)) FROM fuga WHERE estado='atendida'")->fetchColumn();

// Gráfica: últimos 14 días por cisterna
$dias = [];
for ($i = 13; $i >= 0; $i--) {
    $dias[] = date('Y-m-d', strtotime("-$i day"));
}
$serie = [];
foreach ($listaCisternas as $c) {
    $serie[$c['id_cisterna']] = array_fill_keys($dias, 0);
}
$st = $pdo->query('SELECT fecha, id_cisterna, SUM(litros) l FROM consumo WHERE fecha >= DATE_SUB(CURDATE(), INTERVAL 13 DAY) GROUP BY fecha, id_cisterna');
foreach ($st as $r) {
    if (isset($serie[$r['id_cisterna']][$r['fecha']])) {
        $serie[$r['id_cisterna']][$r['fecha']] = (int)$r['l'];
    }
}

// Gráfica: últimos 6 meses
$meses = $pdo->query("SELECT DATE_FORMAT(fecha,'%Y-%m') p, SUM(litros) l FROM consumo
    WHERE fecha >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH),'%Y-%m-01')
    GROUP BY p ORDER BY p")->fetchAll(PDO::FETCH_KEY_PAIR);

$nombresMes = ['01'=>'Ene','02'=>'Feb','03'=>'Mar','04'=>'Abr','05'=>'May','06'=>'Jun','07'=>'Jul','08'=>'Ago','09'=>'Sep','10'=>'Oct','11'=>'Nov','12'=>'Dic'];
$diasSem = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

$datosGraficas = [
    'dias' => array_map(fn($d) => $diasSem[(int)date('w', strtotime($d))] . ' ' . date('j', strtotime($d)), $dias),
    'series' => array_map(fn($c) => ['nombre' => $c['nombre'], 'datos' => array_values($serie[$c['id_cisterna']])], $listaCisternas),
    'promedio' => round($prom),
    'meses' => array_map(fn($p) => $nombresMes[substr($p, 5, 2)] . ' ' . substr($p, 2, 2), array_keys($meses)),
    'mesesDatos' => array_map('intval', array_values($meses)),
];

$capTotal = array_sum(array_column($listaCisternas, 'capacidad'));
$nivTotal = array_sum(array_column($listaCisternas, 'nivel_actual'));
$pctTotal = $capTotal ? round($nivTotal / $capTotal * 100) : 0;
$pctMeta = $meta && $meta['consumo_objetivo'] > 0 ? round($mes / $meta['consumo_objetivo'] * 100) : 0;
$pctMesTranscurrido = round(date('j') / date('t') * 100);
$pctFugas = $fugasTotal ? round($fugasAtendidas / $fugasTotal * 100) : 100;
$maxCap = max(array_column($listaCisternas, 'capacidad') ?: [1]);
$umbral = (float)config('umbral_nivel_bajo', 25);

function variacion(float $actual, float $anterior): string
{
    if ($anterior <= 0) return '';
    $v = round(($actual / $anterior - 1) * 100);
    $cls = $v <= 0 ? 'baja' : 'sube';
    return '<span class="variacion ' . $cls . '">' . ($v > 0 ? '▲ ' : '▼ ') . abs($v) . '% vs. mes anterior</span>';
}
?>

<div class="tablero">
  <div class="tablero-centro">

    <!-- ===== Cisternas ===== -->
    <section class="tarjeta tarjeta-cisternas" id="panelCisternas" data-umbral="<?= $umbral ?>">
      <div class="tarjeta-cab">
        <h2>Nivel de cisternas</h2>
        <span class="chip" id="chipTotal"><?= litros($nivTotal) ?> / <?= litros($capTotal) ?> L disponibles</span>
      </div>
      <div class="cisternas <?= count($listaCisternas) === 2 ? 'con-tubo' : '' ?>">
        <?php foreach ($listaCisternas as $i => $c):
          $pct = $c['capacidad'] ? $c['nivel_actual'] / $c['capacidad'] * 100 : 0;
          $bajo = $pct < $umbral;
          $alto = round(240 * $c['capacidad'] / $maxCap);
        ?>
        <?php if ($i === 1 && count($listaCisternas) === 2): ?>
        <div class="tubo" id="tubo" aria-hidden="true">
          <svg viewBox="0 0 64 40" preserveAspectRatio="none">
            <path class="tubo-cuerpo" d="M2 20 H62"/>
            <path class="tubo-agua" d="M2 20 H62"/>
            <path class="tubo-flecha" d="M44 11 L56 20 L44 29"/>
          </svg>
          <span class="tubo-litros" id="tuboLitros"></span>
        </div>
        <?php endif; ?>
        <article class="cisterna <?= $bajo ? 'bajo' : '' ?>" id="cisterna-<?= (int)$c['id_cisterna'] ?>"
                 data-id="<?= (int)$c['id_cisterna'] ?>" data-cap="<?= (int)$c['capacidad'] ?>" data-nivel="<?= (int)$c['nivel_actual'] ?>" data-nombre="<?= e($c['nombre']) ?>"
                 style="--pct:<?= round($pct, 1) ?>; --alto:<?= $alto ?>px">
          <div class="tanque-wrap">
            <div class="escala" aria-hidden="true">
              <?php foreach ([100, 75, 50, 25, 0] as $m): ?>
                <span style="bottom:<?= $m ?>%"><?= litros($c['capacidad'] * $m / 100) ?></span>
              <?php endforeach; ?>
            </div>
            <div class="tanque" role="img" aria-label="<?= e($c['nombre']) ?>: <?= litros($c['nivel_actual']) ?> de <?= litros($c['capacidad']) ?> litros">
              <div class="tapa"></div>
              <div class="agua">
                <svg class="onda o1" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q 25 0 50 10 T 100 10 T 150 10 T 200 10 V20 H0z"/></svg>
                <svg class="onda o2" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q 25 20 50 10 T 100 10 T 150 10 T 200 10 V20 H0z"/></svg>
              </div>
              <div class="marca-umbral" style="bottom:<?= $umbral ?>%"><span>mín.</span></div>
              <div class="tanque-lectura">
                <strong class="js-litros" data-contar="<?= (int)$c['nivel_actual'] ?>"><?= litros($c['nivel_actual']) ?></strong>
                <span>litros · <b class="js-pct"><?= round($pct) ?></b>%</span>
              </div>
            </div>
          </div>
          <div class="cisterna-info">
            <h3><?= e($c['nombre']) ?></h3>
            <p class="ubic"><?= icono('pin', 14) ?> <?= e($c['ubicacion']) ?></p>
            <dl>
              <div><dt>Capacidad</dt><dd><?= litros($c['capacidad']) ?> L</dd></div>
              <div><dt>Contiene</dt><dd class="js-contiene"><?= litros($c['nivel_actual']) ?> L</dd></div>
              <div><dt>Espacio libre</dt><dd class="js-libre"><?= litros($c['capacidad'] - $c['nivel_actual']) ?> L</dd></div>
            </dl>
            <p class="estado-pill js-estado <?= $bajo ? 'critico' : 'ok' ?>"><?= $bajo ? icono('alerta', 14) . ' Nivel bajo' : icono('check', 14) . ' Nivel adecuado' ?></p>
            <p class="ultima"><?= icono('reloj', 14) ?> Última lectura: <span class="js-ultima"><?= isset($ultimas[$c['id_cisterna']]) ? date('d/m H:i', strtotime($ultimas[$c['id_cisterna']])) : '—' ?></span></p>
          </div>
        </article>
        <?php endforeach; ?>
      </div>

      <?php if (count($listaCisternas) >= 2): $puedeTr = puede_operar($u); ?>
      <form class="transferir" id="formTransferir" autocomplete="off" novalidate>
        <?= csrf_campo() ?>
        <div class="transferir-cab">
          <h3><?= icono('toma', 20) ?> Transferir agua entre cisternas</h3>
          <span class="atajo">Atajo: <kbd>T</kbd> escribir · <kbd>Enter</kbd> transferir · <kbd>I</kbd> invertir</span>
        </div>
        <div class="transferir-fila">
          <label class="campo tr-litros"><span>Litros a transferir</span>
            <input type="number" id="trLitros" name="litros" min="10" step="10" inputmode="numeric" placeholder="Ej. 500" <?= $puedeTr ? '' : 'disabled' ?>>
          </label>
          <label class="campo"><span>De</span>
            <select id="trOrigen" name="origen" <?= $puedeTr ? '' : 'disabled' ?>>
              <?php foreach ($listaCisternas as $k => $c): ?><option value="<?= (int)$c['id_cisterna'] ?>" <?= $k === 0 ? 'selected' : '' ?>><?= e($c['nombre']) ?></option><?php endforeach; ?>
            </select>
          </label>
          <button type="button" class="btn-invertir" id="trInvertir" title="Invertir dirección (tecla I)" aria-label="Invertir dirección" <?= $puedeTr ? '' : 'disabled' ?>>⇄</button>
          <label class="campo"><span>A</span>
            <select id="trDestino" name="destino" <?= $puedeTr ? '' : 'disabled' ?>>
              <?php foreach ($listaCisternas as $k => $c): ?><option value="<?= (int)$c['id_cisterna'] ?>" <?= $k === 1 ? 'selected' : '' ?>><?= e($c['nombre']) ?></option><?php endforeach; ?>
            </select>
          </label>
          <button class="btn btn-primario" type="submit" id="trEnviar" <?= $puedeTr ? '' : 'disabled' ?>><?= icono('gota', 18) ?> Transferir</button>
        </div>
        <?php if ($puedeTr): ?>
          <div class="transferir-rapido" role="group" aria-label="Cantidades rápidas">
            <?php foreach ([100, 250, 500, 1000] as $q): ?><button type="button" data-litros="<?= $q ?>"><?= litros($q) ?> L</button><?php endforeach; ?>
            <button type="button" data-litros="max">Máximo</button>
          </div>
          <p class="transferir-ayuda" id="trAyuda" aria-live="polite"></p>
        <?php else: ?>
          <p class="transferir-ayuda">Solo <b>administradores</b> y <b>docentes</b> pueden transferir agua.</p>
        <?php endif; ?>
        <ul class="transferencias" id="trLista">
          <?php foreach ($transferencias as $t): ?>
            <li><b><?= litros($t['litros']) ?> L</b> <?= e($t['origen']) ?> → <?= e($t['destino']) ?> <small><?= date('d/m H:i', strtotime($t['fecha'])) ?> · <?= e($t['usuario'] ?? '—') ?></small></li>
          <?php endforeach; ?>
        </ul>
      </form>
      <?php endif; ?>
    </section>

    <!-- ===== Consumo + Tomas ===== -->
    <div class="fila-2">
      <section class="tarjeta">
        <div class="tarjeta-cab"><h2>Consumo</h2><a class="ver-mas" href="registrar_consumo.php">Registrar ›</a></div>
        <div class="kpis">
          <div class="kpi">
            <span class="kpi-et"><?= icono('gota', 16) ?> Hoy</span>
            <strong><?= litros($hoy) ?> <small>L</small></strong>
            <span class="kpi-sub">Promedio diario: <?= litros($prom) ?> L</span>
          </div>
          <div class="kpi">
            <span class="kpi-et"><?= icono('grafica', 16) ?> Este mes</span>
            <strong><?= litros($mes) ?> <small>L</small></strong>
            <?= variacion($mes, $mesAnt) ?: '<span class="kpi-sub">Comparado al mismo día del mes pasado</span>' ?>
          </div>
          <div class="kpi">
            <span class="kpi-et"><?= icono('alumno', 16) ?> Por alumno hoy</span>
            <strong><?= number_format($hoy / max(1, $alumnos), 1) ?> <small>L/día</small></strong>
            <span class="kpi-sub"><?= litros($alumnos) ?> alumnos · prom. <?= number_format($prom / max(1, $alumnos), 1) ?> L</span>
          </div>
        </div>
      </section>

      <section class="tarjeta">
        <div class="tarjeta-cab"><h2>Tomas de agua</h2><span class="chip">$<?= number_format($gastoMes, 2) ?> este mes</span></div>
        <div class="tomas">
          <?php foreach ($tomasMes as $t): ?>
            <div class="toma">
              <div class="toma-ico"><?= icono('toma', 22) ?></div>
              <div class="toma-txt">
                <strong><?= e($t['nombre']) ?> <em class="estado-toma <?= e($t['estado']) ?>"><?= $t['estado'] === 'activa' ? 'Activa' : e($t['estado']) ?></em></strong>
                <small><?= e($t['ubicacion']) ?></small>
              </div>
              <div class="toma-num">
                <strong><?= litros($t['litros']) ?> L</strong>
                <small>$<?= number_format($t['costo'], 2) ?> · <?= (int)$t['n'] ?> llenados</small>
              </div>
            </div>
          <?php endforeach; ?>
        </div>
        <p class="nota">Mes anterior: $<?= number_format($gastoMesAnt, 2) ?> · tarifa $<?= e(config('tarifa_m3')) ?>/m³</p>
      </section>
    </div>

    <!-- ===== Consumo por tipo de persona ===== -->
    <div class="fila-2 fila-personas">
      <section class="tarjeta">
        <div class="tarjeta-cab">
          <h2>Consumo por persona</h2>
          <span class="chip"><?= litros($personas) ?> personas en el plantel</span>
        </div>
        <div class="personas">
          <?php foreach ($poblacion as $clave => [$nom, $n, $ico]):
            $parte = $personas ? $n / $personas : 0; ?>
            <div class="persona-tile">
              <span class="persona-ico"><?= icono($ico, 22) ?></span>
              <strong><?= litros($n) ?></strong>
              <span class="persona-nom"><?= $nom ?></span>
              <span class="persona-dato">≈ <?= litros($prom * $parte) ?> L/día</span>
              <span class="barrita"><i style="width:<?= round($parte * 100) ?>%"></i></span>
            </div>
          <?php endforeach; ?>
          <div class="persona-tile destacado">
            <span class="persona-ico"><?= icono('gota', 22) ?></span>
            <strong><?= number_format($prom / max(1, $personas), 1) ?> L</strong>
            <span class="persona-nom">por persona al día</span>
            <span class="persona-dato">Hoy: <?= number_format($hoy / max(1, $personas), 1) ?> L</span>
          </div>
        </div>
        <p class="nota">Estimación con el promedio diario (<?= litros($prom) ?> L) repartido según la población registrada en Administración.</p>
      </section>

      <section class="tarjeta tarjeta-recomendacion">
        <div class="tarjeta-cab"><h2><?= icono('foco') ?> Recomendación para ti</h2><a class="ver-mas" href="recomendaciones.php">Ver todas ›</a></div>
        <?php if ($recDia): ?>
          <p class="rec-cat"><?= e(ucfirst($recDia['categoria'])) ?> · para <?= $recDia['dirigido_a'] === 'todos' ? 'todos' : e(ROLES[$recDia['dirigido_a']] ?? $recDia['dirigido_a']) ?></p>
          <h3><?= e($recDia['titulo']) ?></h3>
          <p><?= e($recDia['descripcion']) ?></p>
          <?php if ($recDia['ahorro_litros']): ?><p class="rec-ahorro"><?= icono('gota', 16) ?> Ahorro estimado: <b><?= litros($recDia['ahorro_litros']) ?> L al día</b> en el plantel</p><?php endif; ?>
        <?php else: ?>
          <p class="vacio">Aún no hay recomendaciones.</p>
        <?php endif; ?>
      </section>
    </div>

    <!-- ===== Gráficas + Fugas ===== -->
    <div class="fila-2 fila-graf">
      <section class="tarjeta">
        <div class="tarjeta-cab"><h2>Consumo de los últimos 14 días</h2></div>
        <div class="leyenda">
          <?php foreach ($listaCisternas as $i => $c): ?><span><i class="sw sw-<?= $i + 1 ?>"></i><?= e($c['nombre']) ?></span><?php endforeach; ?>
          <span><i class="sw sw-linea"></i>Promedio diario</span>
        </div>
        <div class="grafica"><canvas id="graficaDias" aria-label="Consumo diario por cisterna, últimos 14 días"></canvas></div>
        <details class="tabla-datos">
          <summary>Ver tabla</summary>
          <table>
            <thead><tr><th>Día</th><?php foreach ($listaCisternas as $c): ?><th><?= e($c['nombre']) ?></th><?php endforeach; ?><th>Total</th></tr></thead>
            <tbody>
            <?php foreach ($dias as $k => $d): $tot = 0; ?>
              <tr><td><?= e($datosGraficas['dias'][$k]) ?></td>
                <?php foreach ($listaCisternas as $c): $v = $serie[$c['id_cisterna']][$d]; $tot += $v; ?><td><?= litros($v) ?></td><?php endforeach; ?>
                <td><b><?= litros($tot) ?></b></td></tr>
            <?php endforeach; ?>
            </tbody>
          </table>
        </details>
      </section>

      <section class="tarjeta">
        <div class="tarjeta-cab"><h2>Fugas</h2><a class="ver-mas" href="reportar_fuga.php">Ver todas ›</a></div>
        <div class="fugas-resumen">
          <div><strong><?= (int)($fugasEstado['pendiente'] ?? 0) ?></strong><span>Pendientes</span></div>
          <div><strong><?= (int)($fugasEstado['en_proceso'] ?? 0) ?></strong><span>En proceso</span></div>
          <div><strong><?= $fugasAtendidas ?></strong><span>Atendidas</span></div>
        </div>
        <ul class="lista-fugas">
          <?php foreach ($fugasAbiertas as $f): ?>
            <li>
              <span class="prio prio-<?= e($f['prioridad']) ?>"><?= e(ucfirst($f['prioridad'])) ?></span>
              <div><strong><?= e($f['ubicacion']) ?></strong><small><?= e($f['folio']) ?> · <?= date('d/m H:i', strtotime($f['fecha_reporte'])) ?></small></div>
            </li>
          <?php endforeach; ?>
          <?php if (!$fugasAbiertas): ?><li class="vacio">No hay fugas abiertas 🎉</li><?php endif; ?>
        </ul>
        <p class="nota"><?= icono('reloj', 14) ?> Tiempo promedio de atención: <?= $tiempoAtencion !== null ? round($tiempoAtencion) . ' h' : '—' ?></p>
      </section>
    </div>

    <!-- ===== Mensual + Alertas ===== -->
    <div class="fila-2 fila-graf">
      <section class="tarjeta">
        <div class="tarjeta-cab"><h2>Consumo mensual</h2><?php if ($meta): ?><span class="chip">Meta: <?= litros($meta['consumo_objetivo']) ?> L (−<?= (float)$meta['porcentaje_reduccion'] ?>%)</span><?php endif; ?></div>
        <div class="grafica"><canvas id="graficaMeses" aria-label="Consumo total por mes"></canvas></div>
        <details class="tabla-datos">
          <summary>Ver tabla</summary>
          <table><thead><tr><th>Mes</th><th>Litros</th></tr></thead><tbody>
            <?php foreach ($datosGraficas['meses'] as $k => $m): ?><tr><td><?= e($m) ?></td><td><?= litros($datosGraficas['mesesDatos'][$k]) ?></td></tr><?php endforeach; ?>
          </tbody></table>
        </details>
      </section>

      <section class="tarjeta">
        <div class="tarjeta-cab"><h2>Alertas</h2><span class="chip"><?= count($alertasActivas) ?> activas</span></div>
        <div class="lista-alertas">
          <?php foreach (array_slice($alertasActivas, 0, 4) as $a): ?>
            <div class="alerta-item nivel-<?= e($a['nivel']) ?>">
              <?= icono($a['icono'], 18) ?>
              <div><strong><?= e($a['titulo']) ?></strong><small><?= e($a['texto']) ?></small></div>
            </div>
          <?php endforeach; ?>
          <?php if (!$alertasActivas): ?><p class="vacio">Sin alertas. ¡Buen trabajo!</p><?php endif; ?>
        </div>
      </section>
    </div>
  </div>

  <!-- ===== Columna de indicadores (anillos) ===== -->
  <aside class="tablero-lado">
    <?php
    $anillos = [
        ['Nivel total', $pctTotal, litros($nivTotal) . ' L almacenados', $pctTotal < $umbral ? 'mal' : ''],
        ['Meta del mes', $pctMeta, 'de la meta usada · día ' . date('j') . ' de ' . date('t'), $pctMeta > $pctMesTranscurrido ? 'mal' : ''],
        ['Fugas atendidas', $pctFugas, $fugasAtendidas . ' de ' . $fugasTotal . ' reportes', ''],
    ];
    foreach ($anillos as [$tit, $val, $sub, $cls]): ?>
      <div class="anillo-tarjeta">
        <h3><?= $tit ?></h3>
        <div class="anillo <?= $cls ?>" <?= $tit === 'Nivel total' ? 'id="anilloTotal"' : '' ?> style="--v:<?= min(100, max(0, $val)) ?>">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle class="pista" cx="60" cy="60" r="48"/>
            <circle class="valor" cx="60" cy="60" r="48" pathLength="100"/>
          </svg>
          <span><?= $val ?>%</span>
        </div>
        <p><?= e($sub) ?></p>
      </div>
    <?php endforeach; ?>
    <a class="ver-mas claro" href="registrar_consumo.php">Ver registros ➜</a>
  </aside>
</div>

<script>window.JCERO = <?= json_encode($datosGraficas, JSON_UNESCAPED_UNICODE) ?>;</script>
<?php require __DIR__ . '/includes/footer.php'; ?>
