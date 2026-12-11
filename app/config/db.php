<?php
/**
 * Gota-Cero · Configuración de la base de datos.
 *
 * En XAMPP funciona sin cambios: usuario "root" sin contraseña, puerto 3306.
 * En Render (o cualquier servidor) los datos se leen de variables de entorno:
 *   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS
 *   DB_SSL=1          → conexión cifrada (necesaria en Aiven, TiDB Cloud, etc.)
 *   DB_SSL_CA=/ruta   → certificado CA del proveedor (opcional)
 *   APP_ENV=production → oculta detalles técnicos de los errores
 */
function env(string $clave, $defecto = null)
{
    $v = getenv($clave);
    if ($v === false && isset($_SERVER[$clave])) $v = $_SERVER[$clave];
    return ($v === false || $v === null || $v === '') ? $defecto : $v;
}

define('DB_HOST', env('DB_HOST', '127.0.0.1'));
define('DB_PORT', (int)env('DB_PORT', 3306));
define('DB_NAME', env('DB_NAME', 'gota_cero'));
define('DB_USER', env('DB_USER', 'root'));
define('DB_PASS', env('DB_PASS', ''));
define('DB_SSL', in_array(strtolower((string)env('DB_SSL', '0')), ['1', 'true', 'yes', 'on'], true));
define('DB_SSL_CA', env('DB_SSL_CA', ''));
// Conexiones persistentes: reutilizan la conexión a MySQL entre peticiones (más rápido, sobre todo con TLS)
define('DB_PERSISTENT', in_array(strtolower((string)env('DB_PERSISTENT', '1')), ['1', 'true', 'yes', 'on'], true));
define('APP_ENV', env('APP_ENV', 'local'));
define('EN_PRODUCCION', APP_ENV === 'production');

date_default_timezone_set(env('TZ_APP', 'America/Mexico_City'));

function db_conectar(bool $conBase): PDO
{
    $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ($conBase ? ';dbname=' . DB_NAME : '') . ';charset=utf8mb4';
    $opciones = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::ATTR_TIMEOUT            => 10,
        // Si una petición termina con una transacción abierta, PDO la revierte antes de reutilizar la conexión
        PDO::ATTR_PERSISTENT         => $conBase && DB_PERSISTENT,
    ];
    if (DB_SSL) {
        if (DB_SSL_CA !== '' && is_file(DB_SSL_CA)) {
            $opciones[PDO::MYSQL_ATTR_SSL_CA] = DB_SSL_CA;
            $opciones[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
        } else {
            // Cifrado sin verificar el certificado (cuando el proveedor no da archivo CA)
            $sistema = '/etc/ssl/certs/ca-certificates.crt';
            $opciones[PDO::MYSQL_ATTR_SSL_CA] = is_file($sistema) ? $sistema : '';
            $opciones[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = false;
        }
    }
    return new PDO($dsn, DB_USER, DB_PASS, $opciones);
}

/**
 * Ejecuta database/gota_cero.sql dentro de la base DB_NAME.
 * - En XAMPP (la base no existe): la crea primero.
 * - En la nube (la base ya existe pero está vacía): crea las tablas ahí.
 * Las líneas DROP DATABASE / CREATE DATABASE / USE del script se ignoran, así nunca
 * se borra una base distinta de la configurada.
 */
function db_instalar(bool $crearBase): void
{
    $archivo = __DIR__ . '/../database/gota_cero.sql';
    $sql = @file_get_contents($archivo);
    if ($sql === false) {
        throw new RuntimeException('No se encontró el archivo database/gota_cero.sql');
    }
    if ($crearBase) {
        $pdo = db_conectar(false);
        $pdo->exec('CREATE DATABASE IF NOT EXISTS `' . str_replace('`', '', DB_NAME) . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    }
    $pdo = db_conectar(true);
    $pdo->exec('USE `' . str_replace('`', '', DB_NAME) . '`'); // por si la conexión persistente quedó sin base
    $pdo->exec("SET time_zone = '" . date('P') . "'");
    // Quitar comentarios de línea y dividir en sentencias (el script no usa ';' dentro de textos)
    $sql = preg_replace('/^\s*--.*$/m', '', str_replace("\r\n", "\n", $sql));
    foreach (preg_split('/;\s*\n/', $sql) as $sentencia) {
        $sentencia = trim($sentencia, " \t\n;");
        if ($sentencia === '' || preg_match('/^(DROP\s+DATABASE|CREATE\s+DATABASE|USE)\b/i', $sentencia)) {
            continue;
        }
        $pdo->exec($sentencia);
    }
}

function db_error(string $titulo, string $html, string $detalle): void
{
    error_log('[Gota-Cero] ' . $titulo . ': ' . $detalle);
    http_response_code(500);
    echo '<!DOCTYPE html><meta charset="utf-8"><title>Gota-Cero · Base de datos</title>'
       . '<div style="font-family:system-ui,sans-serif;padding:2rem;max-width:680px;margin:3rem auto;background:#E0FAFF;border-radius:16px;color:#24224d;line-height:1.5">'
       . '<h2 style="margin-top:0">' . $titulo . '</h2>' . $html
       . (EN_PRODUCCION ? '' : '<p style="color:#555"><small>Detalle técnico: ' . htmlspecialchars($detalle) . '</small></p>') . '</div>';
    exit;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    try {
        try {
            $pdo = db_conectar(true);
            $instalada = (bool)$pdo->query("SHOW TABLES LIKE 'usuario'")->fetchColumn();
        } catch (PDOException $e) {
            // 1049 = la base no existe todavía (XAMPP): se crea sola. Con conexiones persistentes
            // el error puede aparecer en la consulta y no al conectar, por eso se revisan ambos.
            if ((int)($e->errorInfo[1] ?? 0) !== 1049 && strpos($e->getMessage(), '1049') === false) {
                throw $e;
            }
            db_instalar(true);
            $pdo = db_conectar(true);
            $instalada = true;
        }
        // Base existente pero vacía (servidor en la nube): se crean las tablas.
        if (!$instalada) {
            db_instalar(false);
        }
        $pdo->exec("SET time_zone = '" . date('P') . "'");
    } catch (PDOException $e) {
        $codigo = (int)($e->errorInfo[1] ?? 0);
        if ($codigo === 2002 || stripos($e->getMessage(), 'refused') !== false) {
            db_error('MySQL no está encendido',
                '<ol><li>Abre el <b>XAMPP Control Panel</b>.</li><li>Presiona <b>Start</b> en la fila de <b>MySQL</b> (debe ponerse en verde).</li>'
                . '<li>Revisa el puerto que muestra XAMPP junto a MySQL. Si no es <b>3306</b>, cámbialo en <code>config/db.php</code> (DB_PORT).</li>'
                . '<li>Recarga esta página.</li></ol>', $e->getMessage());
        } elseif ($codigo === 1045) {
            db_error('Usuario o contraseña de MySQL incorrectos',
                '<p>Revisa la contraseña de MySQL: en XAMPP está en <code>config/db.php</code> (DB_PASS); en Render, en la variable de entorno <code>DB_PASS</code>.</p>', $e->getMessage());
        }
        db_error('No se pudo preparar la base de datos',
            '<p>Intenta importarla a mano: abre <b>http://localhost/phpmyadmin</b> → pestaña <b>Importar</b> → elige '
            . '<code>gota-cero/database/gota_cero.sql</code> → <b>Continuar</b>. Luego recarga esta página.</p>', $e->getMessage());
    } catch (RuntimeException $e) {
        db_error('Falta el archivo de la base de datos', '<p>Verifica que exista <code>gota-cero/database/gota_cero.sql</code>.</p>', $e->getMessage());
    }
    return $pdo;
}
