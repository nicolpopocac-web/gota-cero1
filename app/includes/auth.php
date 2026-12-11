<?php
require_once __DIR__ . '/../config/db.php';

/** ¿La petición llegó por HTTPS? (Render termina el HTTPS en su proxy y avisa con X-Forwarded-Proto) */
function es_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

/** Encabezados de seguridad para todas las páginas PHP. */
function encabezados_seguridad(): void
{
    if (headers_sent()) return;
    header_remove('X-Powered-By');
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: geolocation=(), microphone=(), payment=()');
    header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; "
        . "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; "
        . "img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
    if (es_https()) {
        header('Strict-Transport-Security: max-age=31536000');
    }
}
encabezados_seguridad();

if (session_status() === PHP_SESSION_NONE) {
    session_name('GOTACERO');
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => es_https(), 'path' => '/']);
    ini_set('session.use_strict_mode', '1');
    session_start();
}

// Conecta desde la primera página (y crea la base gota_cero si aún no existe)
db();

/** Escapa texto para HTML. */
function e($v): string
{
    return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8');
}

function usuario_actual(): ?array
{
    return $_SESSION['usuario'] ?? null;
}

function requiere_login(): array
{
    $u = usuario_actual();
    if (!$u) {
        header('Location: login.php');
        exit;
    }
    return $u;
}

/** Los 3 tipos de usuario de Gota-Cero. */
const ROLES = [
    'administrador' => 'Administrador',
    'docente'       => 'Docente',
    'alumno'        => 'Alumno',
];

/** Qué puede hacer cada tipo de usuario (se muestra en Administración). */
const PERMISOS = [
    'Ver el cuadro de mando y las gráficas'        => ['administrador', 'docente', 'alumno'],
    'Reportar fugas con fotografía'                => ['administrador', 'docente', 'alumno'],
    'Consultar recomendaciones de ahorro'          => ['administrador', 'docente', 'alumno'],
    'Registrar consumo y llenados de las tomas'    => ['administrador', 'docente'],
    'Transferir agua entre cisternas'              => ['administrador', 'docente'],
    'Cambiar el estado de las fugas'               => ['administrador', 'docente'],
    'Agregar recomendaciones'                      => ['administrador', 'docente'],
    'Administrar usuarios, capacidades y parámetros' => ['administrador'],
];

function tiene_rol(array $roles, ?array $u = null): bool
{
    $u = $u ?? usuario_actual();
    return $u && in_array($u['rol'], $roles, true);
}

/** Administrador y docente capturan consumos, llenados, transferencias y atienden fugas. */
function puede_operar(?array $u = null): bool
{
    return tiene_rol(['administrador', 'docente'], $u);
}

function es_admin(?array $u = null): bool
{
    return tiene_rol(['administrador'], $u);
}

/** Corta el acceso a una pantalla si el rol no tiene permiso. */
function requiere_rol(array $roles): array
{
    $u = requiere_login();
    if (!in_array($u['rol'], $roles, true)) {
        flash('error', 'Tu tipo de usuario (<b>' . (ROLES[$u['rol']] ?? $u['rol']) . '</b>) no tiene acceso a esa pantalla.');
        header('Location: index.php');
        exit;
    }
    return $u;
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
    }
    return $_SESSION['csrf'];
}

function csrf_campo(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

function csrf_valido(): bool
{
    return isset($_POST['csrf']) && hash_equals($_SESSION['csrf'] ?? '', (string)$_POST['csrf']);
}

function bitacora(string $accion, string $detalle = ''): void
{
    $u = usuario_actual();
    $st = db()->prepare('INSERT INTO bitacora (id_usuario, accion, detalle) VALUES (?, ?, ?)');
    $st->execute([$u['id_usuario'] ?? null, $accion, mb_substr($detalle, 0, 255)]);
}

function flash(string $tipo, string $msg): void
{
    $_SESSION['flash'][] = ['tipo' => $tipo, 'msg' => $msg];
}

function config(string $clave, $defecto = null)
{
    static $cfg = null;
    if ($cfg === null) {
        $cfg = db()->query('SELECT clave, valor FROM configuracion')->fetchAll(PDO::FETCH_KEY_PAIR);
    }
    return $cfg[$clave] ?? $defecto;
}

function litros($n): string
{
    return number_format((float)$n, 0, '.', ',');
}

function iniciales(string $nombre): string
{
    $p = preg_split('/\s+/', trim($nombre));
    return mb_strtoupper(mb_substr($p[0] ?? '', 0, 1) . mb_substr($p[1] ?? '', 0, 1));
}

/* ---------- Sesión y cambio de cuenta ---------- */

/** Busca un usuario activo y comprueba su contraseña cifrada. Devuelve el usuario o null. */
function verificar_credenciales(string $correo, string $pass): ?array
{
    $st = db()->prepare("SELECT * FROM usuario WHERE correo = ? AND estado = 'activo'");
    $st->execute([mb_strtolower(trim($correo))]);
    $usr = $st->fetch();
    if ($usr && password_verify($pass, $usr['contrasena'])) {
        unset($usr['contrasena']);
        return $usr;
    }
    return null;
}

/* ---------- Límite de intentos de inicio de sesión (contra ataques de fuerza bruta) ---------- */
const LOGIN_MAX_INTENTOS = 5;     // intentos fallidos permitidos por correo…
const LOGIN_VENTANA_MIN  = 15;    // …dentro de esta ventana de minutos

function asegurar_intentos(): void
{
    static $listo = false;
    if ($listo) return;
    db()->exec("CREATE TABLE IF NOT EXISTS intento_login (
        id_intento INT AUTO_INCREMENT PRIMARY KEY,
        correo     VARCHAR(120) NOT NULL,
        ip         VARCHAR(45)  NOT NULL,
        fecha      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_correo_fecha (correo, fecha)
    ) ENGINE=InnoDB");
    $listo = true;
}

/** Minutos que faltan para poder intentar de nuevo, o 0 si no está bloqueado. */
function login_bloqueado(string $correo): int
{
    asegurar_intentos();
    $st = db()->prepare('SELECT COUNT(*), MIN(fecha) FROM intento_login WHERE correo = ? AND fecha > (NOW() - INTERVAL ' . LOGIN_VENTANA_MIN . ' MINUTE)');
    $st->execute([mb_strtolower(trim($correo))]);
    [$n, $primero] = $st->fetch(PDO::FETCH_NUM);
    if ((int)$n < LOGIN_MAX_INTENTOS) return 0;
    return max(1, (int)ceil((strtotime($primero) + LOGIN_VENTANA_MIN * 60 - time()) / 60));
}

function registrar_intento_fallido(string $correo): void
{
    asegurar_intentos();
    db()->prepare('INSERT INTO intento_login (correo, ip) VALUES (?, ?)')
        ->execute([mb_substr(mb_strtolower(trim($correo)), 0, 120), mb_substr($_SERVER['REMOTE_ADDR'] ?? '-', 0, 45)]);
    db()->exec('DELETE FROM intento_login WHERE fecha < (NOW() - INTERVAL 1 DAY)');
}

function limpiar_intentos(string $correo): void
{
    asegurar_intentos();
    db()->prepare('DELETE FROM intento_login WHERE correo = ?')->execute([mb_strtolower(trim($correo))]);
}

/** Inicia sesión con un usuario ya verificado (sirve para entrar y para cambiar de cuenta). */
function iniciar_sesion_usuario(array $usr): void
{
    session_regenerate_id(true);
    $_SESSION = ['usuario' => $usr];
    recordar_cuenta($usr);
    bitacora('login', 'Inicio de sesión');
}

/**
 * Cuentas usadas en este equipo (solo nombre, correo y tipo; nunca la contraseña).
 * Se guardan en una cookie para mostrarlas en "Cambiar de cuenta" y en el inicio de sesión.
 */
function cuentas_recordadas(): array
{
    $datos = json_decode($_COOKIE['gc_cuentas'] ?? '[]', true);
    if (!is_array($datos)) return [];
    $ok = [];
    foreach ($datos as $c) {
        if (is_array($c) && isset($c['correo'], $c['nombre'], $c['rol'])
            && filter_var($c['correo'], FILTER_VALIDATE_EMAIL) && isset(ROLES[$c['rol']])) {
            $ok[] = ['correo' => (string)$c['correo'], 'nombre' => mb_substr((string)$c['nombre'], 0, 100), 'rol' => $c['rol']];
        }
    }
    return array_slice($ok, 0, 6);
}

function recordar_cuenta(array $usr): void
{
    $lista = array_values(array_filter(cuentas_recordadas(), fn($c) => $c['correo'] !== $usr['correo']));
    array_unshift($lista, ['correo' => $usr['correo'], 'nombre' => $usr['nombre'], 'rol' => $usr['rol']]);
    $valor = json_encode(array_slice($lista, 0, 6), JSON_UNESCAPED_UNICODE);
    setcookie('gc_cuentas', $valor, ['expires' => time() + 60 * 60 * 24 * 90, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => es_https()]);
    $_COOKIE['gc_cuentas'] = $valor;
}

function olvidar_cuenta(string $correo): void
{
    $lista = array_values(array_filter(cuentas_recordadas(), fn($c) => $c['correo'] !== $correo));
    setcookie('gc_cuentas', json_encode($lista, JSON_UNESCAPED_UNICODE), ['expires' => time() + 60 * 60 * 24 * 90, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => es_https()]);
}
