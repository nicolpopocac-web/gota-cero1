<?php
/**
 * Cierra la sesión. Con ?ir=correo lleva al inicio de sesión con ese correo listo
 * para entrar en otra cuenta.
 */
require_once __DIR__ . '/includes/auth.php';
$u = usuario_actual();
if ($u) {
    bitacora('logout', 'Cierre de sesión');
}
$_SESSION = [];
session_destroy();
$q = ['salio' => $u ? explode(' ', $u['nombre'])[0] : '1'];
$ir = filter_var($_GET['ir'] ?? '', FILTER_VALIDATE_EMAIL);
if ($ir) $q['correo'] = $ir;
header('Location: login.php?' . http_build_query($q));
