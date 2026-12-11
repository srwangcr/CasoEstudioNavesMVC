<?php
/** @var string|null $error */
/** @var string $usuario */
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Iniciar sesión · <?= e(APP_NAME) ?></title>
    <link rel="stylesheet" href="<?= e(asset('css/style.css')) ?>">
</head>
<body class="login-body">
    <div class="login-card">
        <div class="login-card__logo">&#9733;</div>
        <h1>Federación Galáctica</h1>
        <p class="login-card__sub">Administración de Naves Espaciales</p>

        <?php if (!empty($error)): ?>
            <div class="alerta alerta--error" role="alert"><?= e($error) ?></div>
        <?php endif; ?>

        <form method="POST" action="<?= e(url('login/authenticate')) ?>" class="formulario" novalidate>
            <div class="campo">
                <label for="usuario">Usuario</label>
                <input type="text" id="usuario" name="usuario" autocomplete="username"
                       value="<?= e($usuario) ?>" required>
            </div>
            <div class="campo">
                <label for="clave">Contraseña</label>
                <input type="password" id="clave" name="clave" autocomplete="current-password" required>
            </div>
            <button type="submit" class="btn btn--primary btn--block">Ingresar</button>
        </form>

        <p class="login-card__hint">Usuario demo: <strong>admin</strong> · Contraseña: <strong>admin123</strong></p>
    </div>
</body>
</html>
