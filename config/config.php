<?php
declare(strict_types=1);

/**
 * Configuración general del sistema.
 * Ajuste los datos de conexión según su entorno local.
 */

define('APP_NAME', 'CasoEstudioNaves');

define('DB_HOST', getenv('DB_HOST') ?: '127.0.0.1');
define('DB_PORT', getenv('DB_PORT') ?: '3306');
define('DB_NAME', getenv('DB_NAME') ?: 'CasoEstudioNaves');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') !== false ? getenv('DB_PASS') : '');
define('DB_CHARSET', 'utf8mb4');

/**
 * Ruta base del proyecto (sirve tanto en la raíz como en un subdirectorio).
 */
$scriptDir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/index.php'));
define('APP_BASE', rtrim($scriptDir, '/'));
define('BASE_PATH', APP_BASE . '/index.php');

/**
 * Construye una URL interna con el enrutador ?url=
 */
function url(string $path = ''): string
{
    return BASE_PATH . '?url=' . ltrim($path, '/');
}

/**
 * Construye la ruta de un recurso estático (css, js, img).
 */
function asset(string $path): string
{
    return APP_BASE . '/' . ltrim($path, '/');
}

/**
 * Escapa texto para mostrarlo de forma segura en HTML.
 */
function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}
