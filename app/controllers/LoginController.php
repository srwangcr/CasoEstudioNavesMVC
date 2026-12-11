<?php
declare(strict_types=1);

/**
 * Controlador de autenticación y manejo de sesión.
 */
class LoginController extends Controller
{
    public function index(): void
    {
        if (isset($_SESSION['usuario'])) {
            $this->redirect('dashboard');
        }

        $this->viewPublica('login', [
            'titulo'  => 'Iniciar sesión',
            'error'   => null,
            'usuario' => '',
        ]);
    }

    public function authenticate(): void
    {
        if (!$this->esMetodo('POST')) {
            $this->redirect('login/index');
        }

        $usuario = trim((string) ($_POST['usuario'] ?? ''));
        $clave   = (string) ($_POST['clave'] ?? '');

        if ($usuario === '' || $clave === '') {
            $this->viewPublica('login', [
                'titulo'  => 'Iniciar sesión',
                'error'   => 'Debe completar usuario y contraseña.',
                'usuario' => $usuario,
            ]);
            return;
        }

        $modelo = new LoginModel();
        $user   = $modelo->validarCredenciales($usuario, $clave);

        if ($user === null) {
            $this->viewPublica('login', [
                'titulo'  => 'Iniciar sesión',
                'error'   => 'Usuario o contraseña incorrectos.',
                'usuario' => $usuario,
            ]);
            return;
        }

        session_regenerate_id(true);
        $_SESSION['usuario'] = $user;
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

        $this->redirect('dashboard');
    }

    public function logout(): void
    {
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                time() - 42000,
                (string) ($params['path'] ?? '/'),
                (string) ($params['domain'] ?? ''),
                (bool) ($params['secure'] ?? false),
                (bool) ($params['httponly'] ?? true)
            );
        }

        session_destroy();
        $this->redirect('login/index');
    }
}
