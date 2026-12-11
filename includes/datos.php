<?php
/** Consultas compartidas por varias pantallas. */

function cisternas(): array
{
    return db()->query('SELECT * FROM cisterna ORDER BY id_cisterna')->fetchAll();
}

function tomas(): array
{
    return db()->query('SELECT * FROM toma_agua ORDER BY id_toma')->fetchAll();
}

/** Promedio de consumo diario de los últimos 30 días hábiles registrados (sin contar hoy). */
function promedio_diario(): float
{
    $sql = "SELECT AVG(t) FROM (
              SELECT SUM(litros) t FROM consumo
              WHERE fecha < CURDATE() AND fecha >= DATE_SUB(CURDATE(), INTERVAL 45 DAY)
                AND WEEKDAY(fecha) < 5
              GROUP BY fecha ORDER BY fecha DESC LIMIT 30) x";
    return (float)db()->query($sql)->fetchColumn();
}

/** Genera las alertas activas (HU-09, HU-10, fugas prioritarias). */
function alertas(): array
{
    $alertas = [];
    $umbral = (float)config('umbral_nivel_bajo', 25);
    foreach (cisternas() as $c) {
        $pct = $c['capacidad'] > 0 ? $c['nivel_actual'] / $c['capacidad'] * 100 : 0;
        if ($pct < $umbral) {
            $alertas[] = [
                'nivel' => $pct < 10 ? 'critica' : 'alta',
                'titulo' => $c['nombre'] . ' con nivel bajo',
                'texto' => sprintf('%s L de %s L (%d%%). Abrir toma o reducir consumo.', litros($c['nivel_actual']), litros($c['capacidad']), round($pct)),
                'icono' => 'gota',
            ];
        }
        if ($c['estado'] !== 'activa') {
            $alertas[] = ['nivel' => 'media', 'titulo' => $c['nombre'] . ' en ' . $c['estado'], 'texto' => 'La cisterna no está operando normalmente.', 'icono' => 'llave'];
        }
    }

    $hoy = (float)db()->query('SELECT COALESCE(SUM(litros),0) FROM consumo WHERE fecha = CURDATE()')->fetchColumn();
    $prom = promedio_diario();
    $factor = (float)config('factor_consumo_anormal', 1.4);
    if ($prom > 0 && $hoy > $prom * $factor) {
        $alertas[] = [
            'nivel' => 'alta',
            'titulo' => 'Consumo anormalmente alto',
            'texto' => sprintf('Hoy: %s L, %d%% sobre el promedio (%s L). Revisa posibles fugas.', litros($hoy), round(($hoy / $prom - 1) * 100), litros($prom)),
            'icono' => 'grafica',
        ];
    }

    $st = db()->query("SELECT folio, ubicacion, prioridad FROM fuga
                       WHERE estado <> 'atendida' AND prioridad IN ('alta','urgente')
                       ORDER BY FIELD(prioridad,'urgente','alta'), fecha_reporte");
    foreach ($st as $f) {
        $alertas[] = [
            'nivel' => $f['prioridad'] === 'urgente' ? 'critica' : 'alta',
            'titulo' => 'Fuga ' . $f['prioridad'] . ' · ' . $f['folio'],
            'texto' => $f['ubicacion'] . ' sigue sin atenderse.',
            'icono' => 'fuga',
        ];
    }
    return $alertas;
}

/**
 * Crea la tabla de transferencias si la base se instaló con una versión anterior de Gota-Cero.
 */
function asegurar_transferencias(): void
{
    static $listo = false;
    if ($listo) return;
    $pdo = db();
    if (!$pdo->query("SHOW TABLES LIKE 'transferencia'")->fetchColumn()) {
        $pdo->exec("CREATE TABLE IF NOT EXISTS transferencia (
            id_transferencia INT AUTO_INCREMENT PRIMARY KEY,
            fecha       DATETIME NOT NULL,
            id_origen   INT NOT NULL,
            id_destino  INT NOT NULL,
            litros      INT NOT NULL,
            id_usuario  INT NULL,
            FOREIGN KEY (id_origen)  REFERENCES cisterna(id_cisterna),
            FOREIGN KEY (id_destino) REFERENCES cisterna(id_cisterna),
            FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE SET NULL,
            CONSTRAINT chk_transferencia CHECK (litros > 0 AND id_origen <> id_destino)
        ) ENGINE=InnoDB");
        $pdo->exec("ALTER TABLE lectura MODIFY origen ENUM('consumo','abastecimiento','manual','transferencia') NOT NULL DEFAULT 'manual'");
    }
    $listo = true;
}
