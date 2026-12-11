<?php
declare(strict_types=1);

/**
 * Front Controller / Enrutador de la aplicación.
 *
 * Todas las peticiones pasan por aquí usando el parámetro ?url=
 * Ejemplo: index.php?url=naves/consulta
 */

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || ((string) ($_SERVER['SERVER_PORT'] ?? '') === '443');

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => '',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

require_once __DIR__ . '/../config/config.php';

/**
 * Autoload sencillo para core, controladores y modelos.
 */
spl_autoload_register(static function (string $class): void {
    $directorios = ['core', 'controllers', 'models'];
    foreach ($directorios as $directorio) {
        $archivo = __DIR__ . '/../app/' . $directorio . '/' . $class . '.php';
        if (is_file($archivo)) {
            require_once $archivo;
            return;
        }
    }
});

$ruta = isset($_GET['url']) ? trim((string) $_GET['url'], '/') : 'login/index';
if ($ruta === '') {
    $ruta = 'login/index';
}

try {
    switch ($ruta) {
        // Autenticación
        case 'login':
        case 'login/index':
            (new LoginController())->index();
            break;
        case 'login/authenticate':
            (new LoginController())->authenticate();
            break;
        case 'logout':
            (new LoginController())->logout();
            break;

        // Dashboard
        case 'dashboard':
            (new DashboardController())->index();
            break;

        // Módulos de naves (vistas)
        case 'naves':
        case 'naves/consulta':
            (new NavesController())->consulta();
            break;
        case 'naves/mision':
            (new NavesController())->mision();
            break;
        case 'naves/simulador':
            (new NavesController())->simulador();
            break;

        // API JSON consumida con Fetch
        case 'api/naves/listar':
            (new NavesController())->apiListar();
            break;
        case 'api/naves/disponibles':
            (new NavesController())->apiDisponibles();
            break;
        case 'api/naves/mision':
            (new NavesController())->apiMision();
            break;
        case 'api/naves/estado':
            (new NavesController())->apiEstado();
            break;
        case 'api/naves/crear':
            (new NavesController())->apiCrear();
            break;
        case 'api/naves/telemetria':
            (new NavesController())->apiTelemetria();
            break;
        case 'api/naves/batalla':
            (new NavesController())->apiBatalla();
            break;

        default:
            http_response_code(404);
            if (str_starts_with($ruta, 'api/')) {
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode([
                    'ok'    => false,
                    'data'  => null,
                    'error' => 'Recurso no encontrado.',
                ], JSON_UNESCAPED_UNICODE);
            } else {
                echo '<h1>404</h1><p>La ruta solicitada no existe.</p>';
                echo '<p><a href="' . e(url('dashboard')) . '">Volver al dashboard</a></p>';
            }
    }
} catch (Throwable $e) {
    http_response_code(500);

    if (str_starts_with($ruta, 'api/')) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'ok'    => false,
            'data'  => null,
            'error' => 'Error interno del servidor.',
        ], JSON_UNESCAPED_UNICODE);
    } else {
        echo '<h1>Error interno</h1><p>Ocurrió un error al procesar la solicitud.</p>';
    }
}
