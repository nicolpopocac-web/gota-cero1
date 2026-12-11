<?php
/**
 * Gota-Cero · Chequeo de salud para Render (healthCheckPath: /health.php).
 * Responde 200 si PHP y la base de datos funcionan. La primera vez también
 * crea las tablas y los datos de ejemplo.
 */
require_once __DIR__ . '/config/db.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
db()->query('SELECT 1')->fetchColumn();
echo json_encode(['ok' => true, 'app' => 'gota-cero', 'hora' => date('c')]);
