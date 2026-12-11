<?php
/**
 * Gota-Cero · Cambiar de cuenta sin pasar por la pantalla de inicio.
 * POST: csrf, correo, contrasena → JSON. Siempre pide la contraseña de la otra cuenta.
 */
require_once __DIR__ . '/../includes/auth.php';
header('Content-Type: application/json; charset=utf-8');

function salir_json(int $codigo, array $d): void { http_response_code($codigo); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }

$actual = usuario_actual();
if (!$actual) salir_json(401, ['ok' => false, 'mensaje' => 'Tu sesión terminó. Vuelve a iniciar sesión.']);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') salir_json(405, ['ok' => false, 'mensaje' => 'Método no permitido.']);
if (!csrf_valido()) salir_json(403, ['ok' => false, 'mensaje' => 'La página expiró. Recárgala e intenta de nuevo.']);

$correo = mb_strtolower(trim((string)($_POST['correo'] ?? '')));
$pass = (string)($_POST['contrasena'] ?? '');
if ($correo === '' || $pass === '') salir_json(422, ['ok' => false, 'mensaje' => 'Escribe el correo y la contraseña de la otra cuenta.']);
if ($correo === mb_strtolower($actual['correo'])) salir_json(422, ['ok' => false, 'mensaje' => 'Ya estás en esa cuenta.']);

if ($min = login_bloqueado($correo)) salir_json(429, ['ok' => false, 'mensaje' => "Demasiados intentos fallidos. Espera $min min e inténtalo de nuevo."]);
$nuevo = verificar_credenciales($correo, $pass);
if (!$nuevo) {
    registrar_intento_fallido($correo);
    salir_json(401, ['ok' => false, 'mensaje' => 'Correo o contraseña incorrectos.']);
}
limpiar_intentos($correo);

bitacora('cambio_cuenta', 'Sale de la cuenta para entrar como ' . $nuevo['correo']);
iniciar_sesion_usuario($nuevo);
bitacora('cambio_cuenta', 'Entra desde la cuenta ' . $actual['correo']);
$_SESSION['flash'][] = ['tipo' => 'ok', 'msg' => 'Cambiaste a la cuenta de <b>' . e($nuevo['nombre']) . '</b> (' . ROLES[$nuevo['rol']] . ').'];
salir_json(200, ['ok' => true, 'nombre' => $nuevo['nombre'], 'rol' => ROLES[$nuevo['rol']]]);
