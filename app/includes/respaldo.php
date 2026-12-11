<?php
/**
 * Gota-Cero · Respaldos de la base de datos.
 * - Respaldo manual: el administrador lo descarga desde Administración.
 * - Respaldo periódico: se guarda solo una vez por semana en la carpeta respaldos/
 *   (se conservan los últimos 8). Para restaurar: phpMyAdmin → Importar → archivo .sql
 */
const RESPALDO_DIR  = __DIR__ . '/../respaldos';
const RESPALDO_DIAS = 7;
const RESPALDO_MAX  = 8;

/** Genera el script SQL completo (estructura + datos) de la base gota_cero. */
function respaldo_sql(): string
{
    $pdo = db();
    $sql = "-- Gota-Cero · Respaldo de la base de datos " . DB_NAME . "\n"
         . "-- Fecha: " . date('Y-m-d H:i:s') . "\n"
         . "-- Restaurar: phpMyAdmin → base " . DB_NAME . " → Importar → este archivo\n\n"
         . "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n\n";

    $tablas = $pdo->query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'")->fetchAll(PDO::FETCH_NUM);
    foreach ($tablas as [$tabla]) {
        $crear = $pdo->query("SHOW CREATE TABLE `$tabla`")->fetch(PDO::FETCH_NUM)[1];
        $sql .= "-- ---------- $tabla ----------\nDROP TABLE IF EXISTS `$tabla`;\n$crear;\n\n";

        $filas = $pdo->query("SELECT * FROM `$tabla`")->fetchAll(PDO::FETCH_ASSOC);
        foreach (array_chunk($filas, 100) as $lote) {
            $cols = '`' . implode('`, `', array_keys($lote[0])) . '`';
            $valores = array_map(function ($f) use ($pdo) {
                return '(' . implode(', ', array_map(fn($v) => $v === null ? 'NULL' : $pdo->quote((string)$v), $f)) . ')';
            }, $lote);
            $sql .= "INSERT INTO `$tabla` ($cols) VALUES\n" . implode(",\n", $valores) . ";\n";
        }
        $sql .= "\n";
    }
    return $sql . "SET FOREIGN_KEY_CHECKS = 1;\n";
}

/** Archivos de respaldo guardados en el servidor, del más reciente al más antiguo. */
function respaldos_lista(): array
{
    $archivos = glob(RESPALDO_DIR . '/gota_cero_*.sql') ?: [];
    rsort($archivos);
    return array_map(fn($f) => ['nombre' => basename($f), 'fecha' => filemtime($f), 'tamano' => filesize($f)], $archivos);
}

/** Guarda un respaldo en respaldos/ y borra los más antiguos. Devuelve el nombre del archivo. */
function respaldo_guardar(string $motivo): ?string
{
    if (!is_dir(RESPALDO_DIR) && !@mkdir(RESPALDO_DIR, 0775, true)) {
        return null;
    }
    $nombre = 'gota_cero_' . date('Ymd_His') . '.sql';
    if (is_file(RESPALDO_DIR . '/' . $nombre)) {   // ya se creó uno en este mismo segundo
        bitacora('respaldo', "$motivo: $nombre");
        return $nombre;
    }
    if (@file_put_contents(RESPALDO_DIR . '/' . $nombre, respaldo_sql()) === false) {
        return null;
    }
    foreach (array_slice(respaldos_lista(), RESPALDO_MAX) as $viejo) {
        @unlink(RESPALDO_DIR . '/' . $viejo['nombre']);
    }
    bitacora('respaldo', "$motivo: $nombre");
    return $nombre;
}

/** Respaldo periódico: si el último tiene más de 7 días (o no hay ninguno), crea uno nuevo. */
function respaldo_automatico(): ?string
{
    $ultimo = respaldos_lista()[0]['fecha'] ?? 0;
    if (time() - $ultimo < RESPALDO_DIAS * 86400) {
        return null;
    }
    return respaldo_guardar('Respaldo automático semanal');
}
