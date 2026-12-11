<?php
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/datos.php';
$u = requiere_login();
$pdo = db();

$tipos = [
    'llave' => 'Llave / grifo', 'tuberia' => 'Tubería', 'sanitario' => 'Sanitario / WC',
    'bebedero' => 'Bebedero', 'cisterna' => 'Cisterna', 'toma' => 'Toma de agua', 'otro' => 'Otro',
];
$prioridades = ['baja' => 'Baja', 'media' => 'Media', 'alta' => 'Alta', 'urgente' => 'Urgente'];
$estados = ['pendiente' => 'Pendiente', 'en_proceso' => 'En proceso', 'atendida' => 'Atendida'];
$errores = [];
$viejo = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $accion = $_POST['accion'] ?? '';
    if (!csrf_valido()) {
        $errores[] = 'La sesión expiró. Vuelve a intentarlo.';
    } elseif ($accion === 'reportar') {
        $viejo = $_POST;
        $ubic = trim(mb_substr($_POST['ubicacion'] ?? '', 0, 120));
        $tipo = $_POST['tipo'] ?? '';
        $desc = trim(mb_substr($_POST['descripcion'] ?? '', 0, 1000));
        $prio = $_POST['prioridad'] ?? '';
        if (mb_strlen($ubic) < 3) $errores[] = 'Indica la ubicación de la fuga.';
        if (!isset($tipos[$tipo])) $errores[] = 'Selecciona el tipo de fuga.';
        if (mb_strlen($desc) < 5) $errores[] = 'Describe brevemente la fuga.';
        if (!isset($prioridades[$prio])) $errores[] = 'Selecciona la prioridad.';

        $foto = null;
        $arch = $_FILES['fotografia'] ?? null;
        if ($arch && $arch['error'] !== UPLOAD_ERR_NO_FILE) {
            $permitidos = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
            if ($arch['error'] !== UPLOAD_ERR_OK) {
                $errores[] = 'No se pudo subir la fotografía (máx. 5 MB).';
            } elseif ($arch['size'] > 5 * 1024 * 1024) {
                $errores[] = 'La fotografía debe pesar menos de 5 MB.';
            } else {
                $mime = (new finfo(FILEINFO_MIME_TYPE))->file($arch['tmp_name']);
                if (!isset($permitidos[$mime]) || !getimagesize($arch['tmp_name'])) {
                    $errores[] = 'La fotografía debe ser JPG, PNG, WEBP o GIF.';
                } else {
                    $foto = 'uploads/fugas/' . date('Ymd') . '_' . bin2hex(random_bytes(8)) . '.' . $permitidos[$mime];
                    if (!move_uploaded_file($arch['tmp_name'], __DIR__ . '/' . $foto)) {
                        $errores[] = 'No se pudo guardar la fotografía. Revisa permisos de la carpeta uploads/fugas.';
                        $foto = null;
                    }
                }
            }
        }

        if (!$errores) {
            $pdo->beginTransaction();
            $pdo->prepare("INSERT INTO fuga (folio, ubicacion, tipo, descripcion, fotografia, fecha_reporte, prioridad, estado, id_usuario)
                           VALUES (?, ?, ?, ?, ?, NOW(), ?, 'pendiente', ?)")
                ->execute(['TMP-' . bin2hex(random_bytes(6)), $ubic, $tipo, $desc, $foto, $prio, $u['id_usuario']]);
            $id = (int)$pdo->lastInsertId();
            $folio = sprintf('GC-%04d', $id);
            $pdo->prepare('UPDATE fuga SET folio = ? WHERE id_fuga = ?')->execute([$folio, $id]);
            $pdo->commit();
            bitacora('reportar_fuga', "$folio · $ubic · $prio");
            $_SESSION['confirmacion'] = ['folio' => $folio, 'fecha' => date('d/m/Y H:i'), 'ubicacion' => $ubic, 'prioridad' => $prioridades[$prio]];
            header('Location: reportar_fuga.php');
            exit;
        }
    } elseif ($accion === 'estado') {
        if (!puede_operar($u)) {
            $errores[] = 'Tu rol no puede cambiar el estado de una fuga.';
        } else {
            $id = (int)($_POST['id_fuga'] ?? 0);
            $nuevo = $_POST['estado'] ?? '';
            $st = $pdo->prepare('SELECT * FROM fuga WHERE id_fuga = ?');
            $st->execute([$id]);
            $fuga = $st->fetch();
            if ($fuga && isset($estados[$nuevo])) {
                $pdo->prepare('UPDATE fuga SET estado = ?, fecha_atencion = ? WHERE id_fuga = ?')
                    ->execute([$nuevo, $nuevo === 'atendida' ? date('Y-m-d H:i:s') : null, $id]);
                $act = trim(mb_substr($_POST['actividad'] ?? '', 0, 200));
                if ($nuevo === 'atendida' || $act !== '') {
                    $pdo->prepare('INSERT INTO mantenimiento (id_fuga, fecha, actividad, responsable) VALUES (?, NOW(), ?, ?)')
                        ->execute([$id, $act !== '' ? $act : 'Cambio de estado a ' . $estados[$nuevo], $u['nombre']]);
                }
                bitacora('estado_fuga', "{$fuga['folio']}: {$fuga['estado']} → $nuevo");
                flash('ok', 'La fuga <b>' . e($fuga['folio']) . '</b> ahora está <b>' . $estados[$nuevo] . '</b>.');
            }
            header('Location: reportar_fuga.php?' . http_build_query(array_filter(['estado' => $_GET['estado'] ?? null, 'q' => $_GET['q'] ?? null])));
            exit;
        }
    }
}

$pagina = 'fugas';
$titulo = 'Reportar fugas';
$scriptPagina = 'fugas.js';
require __DIR__ . '/includes/header.php';

$confirm = $_SESSION['confirmacion'] ?? null;
unset($_SESSION['confirmacion']);

$fEstado = isset($estados[$_GET['estado'] ?? '']) ? $_GET['estado'] : '';
$q = trim($_GET['q'] ?? '');
$sql = 'SELECT f.*, us.nombre usuario FROM fuga f LEFT JOIN usuario us ON us.id_usuario = f.id_usuario WHERE 1';
$par = [];
if ($fEstado) { $sql .= ' AND f.estado = ?'; $par[] = $fEstado; }
$mios = isset($_GET['mios']);
if ($mios) { $sql .= ' AND f.id_usuario = ?'; $par[] = $u['id_usuario']; }
if ($q !== '') { $sql .= ' AND (f.folio LIKE ? OR f.ubicacion LIKE ? OR f.descripcion LIKE ?)'; array_push($par, "%$q%", "%$q%", "%$q%"); }
$sql .= " ORDER BY FIELD(f.estado,'pendiente','en_proceso','atendida'), FIELD(f.prioridad,'urgente','alta','media','baja'), f.fecha_reporte DESC";
$st = $pdo->prepare($sql);
$st->execute($par);
$fugas = $st->fetchAll();
$conteo = $pdo->query('SELECT estado, COUNT(*) FROM fuga GROUP BY estado')->fetchAll(PDO::FETCH_KEY_PAIR);
$stM = $pdo->prepare('SELECT COUNT(*) FROM fuga WHERE id_usuario = ?');
$stM->execute([$u['id_usuario']]);
$misReportes = $stM->fetchColumn();

$ubicaciones = ['Sanitarios Edificio A', 'Sanitarios Edificio B', 'Sanitarios Edificio C', 'Bebedero cancha', 'Bebedero explanada',
    'Laboratorio de química', 'Taller de mecánica', 'Cafetería', 'Jardín frente a dirección', 'Cisterna 1', 'Cisterna 2', 'Toma 1', 'Toma 2'];
$puede = puede_operar($u);
?>

<div class="encabezado-pagina">
  <h2>Reportar fugas</h2>
  <p>¿Viste agua desperdiciándose? Repórtalo desde tu celular, con foto si puedes. El personal lo atenderá según la prioridad.</p>
</div>

<?php if ($errores): ?>
  <div class="aviso aviso-error" role="alert"><?= icono('alerta', 18) ?><span><?= implode('<br>', array_map('e', $errores)) ?></span></div>
<?php endif; ?>

<div class="fugas-grid">
  <form class="tarjeta formulario" method="post" enctype="multipart/form-data" id="formFuga" novalidate>
    <?= csrf_campo() ?>
    <input type="hidden" name="accion" value="reportar">
    <div class="tarjeta-cab"><h2><?= icono('fuga') ?> Nuevo reporte</h2></div>

    <label class="campo"><span>Ubicación</span>
      <input type="text" name="ubicacion" list="listaUbic" required maxlength="120" placeholder="Ej. Sanitarios Edificio B, segundo piso" value="<?= e($viejo['ubicacion'] ?? '') ?>">
      <datalist id="listaUbic"><?php foreach ($ubicaciones as $l): ?><option value="<?= e($l) ?>"><?php endforeach; ?></datalist>
    </label>

    <fieldset class="campo">
      <legend>Tipo de fuga</legend>
      <div class="selector-tipo">
        <?php foreach ($tipos as $k => $v): ?>
          <label><input type="radio" name="tipo" value="<?= $k ?>" <?= ($viejo['tipo'] ?? '') === $k ? 'checked' : '' ?> required><span><?= $v ?></span></label>
        <?php endforeach; ?>
      </div>
    </fieldset>

    <label class="campo"><span>Descripción</span>
      <textarea name="descripcion" rows="3" required maxlength="1000" placeholder="¿Qué observas? ¿Desde cuándo?"><?= e($viejo['descripcion'] ?? '') ?></textarea>
    </label>

    <div class="campo">
      <span class="etiqueta">Fotografía <small>(opcional · máx. 5 MB)</small></span>
      <label class="subir-foto" id="zonaFoto">
        <input type="file" name="fotografia" id="inputFoto" accept="image/*" capture="environment">
        <img id="vistaFoto" alt="" hidden>
        <span class="subir-txt"><?= icono('camara', 28) ?><b>Tomar o elegir foto</b><small>Toca aquí o arrastra una imagen</small></span>
      </label>
    </div>

    <fieldset class="campo">
      <legend>Prioridad</legend>
      <div class="selector-prioridad">
        <?php foreach ($prioridades as $k => $v): ?>
          <label class="p-<?= $k ?>"><input type="radio" name="prioridad" value="<?= $k ?>" <?= ($viejo['prioridad'] ?? 'media') === $k ? 'checked' : '' ?>><span><?= $v ?></span></label>
        <?php endforeach; ?>
      </div>
    </fieldset>

    <button class="btn btn-primario ancho" type="submit"><?= icono('check', 18) ?> Enviar reporte</button>
  </form>

  <section class="tarjeta">
    <div class="tarjeta-cab">
      <h2>Seguimiento de fugas</h2>
      <?php if ($q !== ''): ?><span class="chip">Búsqueda: “<?= e($q) ?>” <a href="reportar_fuga.php" aria-label="Quitar búsqueda">×</a></span><?php endif; ?>
    </div>
    <nav class="filtro-estado">
      <a href="?<?= http_build_query(array_filter(['q' => $q])) ?>" class="<?= $fEstado === '' && !$mios ? 'activo' : '' ?>">Todas <b><?= array_sum($conteo) ?></b></a>
      <?php foreach ($estados as $k => $v): ?>
        <a href="?<?= http_build_query(array_filter(['estado' => $k, 'q' => $q])) ?>" class="<?= $fEstado === $k && !$mios ? 'activo' : '' ?>"><?= $v ?> <b><?= (int)($conteo[$k] ?? 0) ?></b></a>
      <?php endforeach; ?>
      <a href="?mios=1" class="para-mi <?= $mios ? 'activo' : '' ?>"><?= icono('alumno', 14) ?> Mis reportes <b><?= (int)$misReportes ?></b></a>
    </nav>

    <ul class="fugas-lista">
      <?php foreach ($fugas as $f): ?>
        <li class="fuga-item estado-<?= e($f['estado']) ?>">
          <div class="fuga-foto">
            <?php if ($f['fotografia'] && is_file(__DIR__ . '/' . $f['fotografia'])): ?>
              <a href="<?= e($f['fotografia']) ?>" target="_blank" rel="noopener"><img src="<?= e($f['fotografia']) ?>" alt="Foto de la fuga <?= e($f['folio']) ?>" loading="lazy"></a>
            <?php else: ?>
              <?= icono('gota', 26) ?>
            <?php endif; ?>
          </div>
          <div class="fuga-cuerpo">
            <div class="fuga-top">
              <span class="folio"><?= e($f['folio']) ?></span>
              <span class="prio prio-<?= e($f['prioridad']) ?>"><?= $prioridades[$f['prioridad']] ?></span>
              <span class="estado-tag <?= e($f['estado']) ?>"><?= $estados[$f['estado']] ?></span>
            </div>
            <h3><?= e($f['ubicacion']) ?> <small>· <?= $tipos[$f['tipo']] ?></small></h3>
            <p><?= e($f['descripcion']) ?></p>
            <small class="meta"><?= icono('reloj', 13) ?> <?= date('d/m/Y H:i', strtotime($f['fecha_reporte'])) ?> · <?= e($f['usuario'] ?? 'Anónimo') ?>
              <?php if ($f['fecha_atencion']): ?> · Atendida <?= date('d/m H:i', strtotime($f['fecha_atencion'])) ?><?php endif; ?></small>
          </div>
          <?php if ($puede): ?>
            <form class="fuga-accion" method="post" action="reportar_fuga.php?<?= http_build_query(array_filter(['estado' => $fEstado, 'q' => $q])) ?>">
              <?= csrf_campo() ?>
              <input type="hidden" name="accion" value="estado">
              <input type="hidden" name="id_fuga" value="<?= (int)$f['id_fuga'] ?>">
              <select name="estado" aria-label="Estado de <?= e($f['folio']) ?>">
                <?php foreach ($estados as $k => $v): ?><option value="<?= $k ?>" <?= $f['estado'] === $k ? 'selected' : '' ?>><?= $v ?></option><?php endforeach; ?>
              </select>
              <input type="text" name="actividad" placeholder="Acción realizada" maxlength="200" aria-label="Acción realizada">
              <button class="btn btn-chico" type="submit">Actualizar</button>
            </form>
          <?php endif; ?>
        </li>
      <?php endforeach; ?>
      <?php if (!$fugas): ?><li class="vacio">No hay fugas con ese filtro.</li><?php endif; ?>
    </ul>
  </section>
</div>

<?php if ($confirm): ?>
<div class="modal" id="modalConfirm" role="dialog" aria-modal="true" aria-labelledby="tituloConfirm">
  <div class="modal-caja">
    <div class="modal-gota"><?= icono('check', 34) ?></div>
    <h2 id="tituloConfirm">¡Reporte enviado!</h2>
    <p>Gracias por cuidar el agua. Tu número de reporte es</p>
    <p class="folio-grande"><?= e($confirm['folio']) ?></p>
    <dl class="modal-datos">
      <div><dt>Fecha y hora</dt><dd><?= e($confirm['fecha']) ?></dd></div>
      <div><dt>Ubicación</dt><dd><?= e($confirm['ubicacion']) ?></dd></div>
      <div><dt>Prioridad</dt><dd><?= e($confirm['prioridad']) ?></dd></div>
      <div><dt>Estado</dt><dd><span class="estado-tag pendiente">Pendiente</span></dd></div>
    </dl>
    <button class="btn btn-primario" type="button" data-cerrar-modal>Entendido</button>
  </div>
</div>
<?php endif; ?>

<?php require __DIR__ . '/includes/footer.php'; ?>
