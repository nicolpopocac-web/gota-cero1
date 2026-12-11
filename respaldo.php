<?php
/**
 * Gota-Cero · Descarga de respaldos (solo administrador).
 *   respaldo.php?nuevo=1        → genera un respaldo ahora, lo guarda y lo descarga
 *   respaldo.php?archivo=NOMBRE → descarga un respaldo guardado
 */
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/respaldo.php';
$u = requiere_rol(['administrador']);

$nombre = null;
if (isset($_GET['nuevo'])) {
    if (!hash_equals(csrf_token(), (string)($_GET['csrf'] ?? ''))) {
        flash('error', 'La página expiró. Vuelve a intentarlo.');
        header('Location: administracion.php#respaldos');
        exit;
    }
    $nombre = respaldo_guardar('Respaldo manual');
    if ($nombre === null) {
        flash('error', 'No se pudo guardar el respaldo. Revisa que exista la carpeta <b>respaldos/</b> y que tenga permisos de escritura.');
        header('Location: administracion.php#respaldos');
        exit;
    }
} elseif (preg_match('/^gota_cero_\d{8}_\d{6}\.sql$/', (string)($_GET['archivo'] ?? ''))) {
    $nombre = $_GET['archivo'];
    bitacora('descargar_respaldo', $nombre);
}

$ruta = $nombre ? RESPALDO_DIR . '/' . $nombre : '';
if (!$nombre || !is_file($ruta)) {
    flash('error', 'Ese respaldo no existe.');
    header('Location: administracion.php#respaldos');
    exit;
}

header('Content-Type: application/sql; charset=utf-8');
header('Content-Disposition: attachment; filename="' . $nombre . '"');
header('Content-Length: ' . filesize($ruta));
header('X-Content-Type-Options: nosniff');
readfile($ruta);
