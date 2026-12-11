<?php
/**
 * Gota-Cero · API: transferir litros de una cisterna a otra.
 * POST: csrf, litros, origen, destino  →  JSON con los nuevos niveles.
 */
require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/datos.php';

header('Content-Type: application/json; charset=utf-8');

function responder(int $codigo, array $datos): void
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

$u = usuario_actual();
if (!$u) responder(401, ['ok' => false, 'mensaje' => 'Tu sesión terminó. Vuelve a iniciar sesión.']);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['ok' => false, 'mensaje' => 'Método no permitido.']);
// 403 (y no 419): Apache convierte los códigos que no conoce en un error 500
if (!csrf_valido()) responder(403, ['ok' => false, 'mensaje' => 'La página expiró. Recárgala e intenta de nuevo.']);
if (!puede_operar($u)) responder(403, ['ok' => false, 'mensaje' => 'Solo administradores y docentes pueden transferir agua.']);

$litros  = filter_var($_POST['litros'] ?? '', FILTER_VALIDATE_INT);
$origen  = filter_var($_POST['origen'] ?? '', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$destino = filter_var($_POST['destino'] ?? '', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

if ($origen === false || $destino === false) responder(422, ['ok' => false, 'mensaje' => 'Cisterna no válida.']);
if ($litros === false || $litros <= 0) responder(422, ['ok' => false, 'mensaje' => 'Escribe una cantidad de litros mayor a 0.']);
if ($origen === $destino) responder(422, ['ok' => false, 'mensaje' => 'La cisterna de origen y la de destino deben ser distintas.']);

asegurar_transferencias();
$pdo = db();
try {
    $pdo->beginTransaction();
    // Bloquea ambas filas para que dos transferencias simultáneas no se pisen
    $st = $pdo->prepare('SELECT * FROM cisterna WHERE id_cisterna IN (?, ?) FOR UPDATE');
    $st->execute([$origen, $destino]);
    $filas = [];
    foreach ($st as $r) $filas[(int)$r['id_cisterna']] = $r;
    if (!isset($filas[$origen], $filas[$destino])) {
        $pdo->rollBack();
        responder(422, ['ok' => false, 'mensaje' => 'Cisterna no válida.']);
    }
    $o = $filas[$origen];
    $d = $filas[$destino];
    $libre = $d['capacidad'] - $d['nivel_actual'];
    if ($litros > $o['nivel_actual']) {
        $pdo->rollBack();
        responder(422, ['ok' => false, 'mensaje' => "{$o['nombre']} solo tiene " . litros($o['nivel_actual']) . ' L.']);
    }
    if ($litros > $libre) {
        $pdo->rollBack();
        responder(422, ['ok' => false, 'mensaje' => "En {$d['nombre']} solo caben " . litros($libre) . ' L más.']);
    }

    $pdo->prepare('UPDATE cisterna SET nivel_actual = nivel_actual - ? WHERE id_cisterna = ?')->execute([$litros, $origen]);
    $pdo->prepare('UPDATE cisterna SET nivel_actual = nivel_actual + ? WHERE id_cisterna = ?')->execute([$litros, $destino]);
    $lect = $pdo->prepare("INSERT INTO lectura (id_cisterna, fecha, nivel, origen, id_usuario) VALUES (?, NOW(), ?, 'transferencia', ?)");
    $lect->execute([$origen, $o['nivel_actual'] - $litros, $u['id_usuario']]);
    $lect->execute([$destino, $d['nivel_actual'] + $litros, $u['id_usuario']]);
    $pdo->prepare('INSERT INTO transferencia (fecha, id_origen, id_destino, litros, id_usuario) VALUES (NOW(), ?, ?, ?, ?)')
        ->execute([$origen, $destino, $litros, $u['id_usuario']]);
    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('[Gota-Cero] transferencia: ' . $e->getMessage());
    responder(500, ['ok' => false, 'mensaje' => 'No se pudo guardar la transferencia. Inténtalo de nuevo.']);
}

bitacora('transferencia', "{$o['nombre']} → {$d['nombre']}: $litros L");

$cis = array_map(fn($c) => [
    'id'        => (int)$c['id_cisterna'],
    'nombre'    => $c['nombre'],
    'nivel'     => (int)$c['nivel_actual'],
    'capacidad' => (int)$c['capacidad'],
], cisternas());

responder(200, [
    'ok'        => true,
    'mensaje'   => 'Se transfirieron ' . litros($litros) . " L de {$o['nombre']} a {$d['nombre']}.",
    'litros'    => $litros,
    'origen'    => $origen,
    'destino'   => $destino,
    'hora'      => date('d/m H:i'),
    'usuario'   => $u['nombre'],
    'cisternas' => $cis,
    'alertas'   => count(alertas()),
]);
