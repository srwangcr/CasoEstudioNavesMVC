<?php
/** @var string|null $titulo */
$usuario = $_SESSION['usuario'] ?? null;
$rutaActual = trim((string) ($_GET['url'] ?? ''), '/');
$csrfToken = (string) ($_SESSION['csrf_token'] ?? '');
if ($csrfToken === '' && $usuario !== null) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    $csrfToken = $_SESSION['csrf_token'];
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="<?= e($csrfToken) ?>">
    <title><?= e($titulo ?? 'Panel') ?> · <?= e(APP_NAME) ?></title>
    <link rel="stylesheet" href="<?= e(asset('css/style.css')) ?>">
</head>
<body
    data-api-base="<?= e(APP_BASE . '/index.php') ?>"
    data-url-dashboard="<?= e(url('dashboard')) ?>"
    data-url-consulta="<?= e(url('naves/consulta')) ?>"
    data-url-mision="<?= e(url('naves/mision')) ?>"
    data-url-simulador="<?= e(url('naves/simulador')) ?>"
    data-url-login="<?= e(url('login/index')) ?>"
>
<?php if ($usuario !== null): ?>
<header class="topbar">
    <div class="topbar__brand">
        <span class="topbar__logo">&#9733;</span>
        <span>Federación Galáctica</span>
    </div>
    <nav class="topbar__nav">
        <a href="<?= e(url('dashboard')) ?>"
           class="<?= $rutaActual === 'dashboard' ? 'activo' : '' ?>">Dashboard</a>
        <a href="<?= e(url('naves/consulta')) ?>"
           class="<?= $rutaActual === 'naves/consulta' ? 'activo' : '' ?>">Consulta de naves</a>
        <a href="<?= e(url('naves/mision')) ?>"
           class="<?= $rutaActual === 'naves/mision' ? 'activo' : '' ?>">Asignación de misión</a>
        <a href="<?= e(url('naves/simulador')) ?>"
           class="<?= $rutaActual === 'naves/simulador' ? 'activo' : '' ?>">Simulador Táctico</a>
    </nav>
    <div class="topbar__user">
        <button type="button" class="btn btn--ghost btn--sm" id="btnPalette" aria-haspopup="dialog" aria-controls="commandPalette" title="Abrir paleta (Ctrl+K)">Ctrl+K</button>
        <span><?= e($usuario['NOMBRE'] ?? $usuario['USUARIO'] ?? 'Usuario') ?></span>
        <a class="btn btn--ghost" href="<?= e(url('logout')) ?>">Salir</a>
    </div>
</header>
<?php endif; ?>
<main class="contenedor">
