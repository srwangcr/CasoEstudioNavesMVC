<?php
declare(strict_types=1);

/**
 * Controlador base: renderizado de vistas, respuestas JSON, sesión y CSRF.
 */
abstract class Controller
{
    protected const CSRF_HEADER = 'HTTP_X_CSRF_TOKEN';

    /**
     * Renderiza una vista dentro del layout (header + footer).
     *
     * @param array<string,mixed> $data
     */
    protected function view(string $view, array $data = []): void
    {
        extract($data, EXTR_SKIP);

        $viewFile = __DIR__ . '/../views/' . $view . '.php';
        if (!is_file($viewFile)) {
            throw new RuntimeException('La vista "' . $view . '" no existe.');
        }

        require __DIR__ . '/../views/layouts/header.php';
        require $viewFile;
        require __DIR__ . '/../views/layouts/footer.php';
    }

    /**
     * Renderiza una vista "pública" sin layout (usada por el login).
     *
     * @param array<string,mixed> $data
     */
    protected function viewPublica(string $view, array $data = []): void
    {
        extract($data, EXTR_SKIP);

        $viewFile = __DIR__ . '/../views/' . $view . '.php';
        if (!is_file($viewFile)) {
            throw new RuntimeException('La vista "' . $view . '" no existe.');
        }

        require $viewFile;
    }

    /**
     * Envía una respuesta JSON estandarizada y termina la ejecución.
     *
     * @param array<string,mixed> $payload
     */
    protected function json(array $payload, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
        exit;
    }

    /**
     * Respuesta JSON de éxito.
     */
    protected function jsonOk(mixed $data = null, int $status = 200): void
    {
        $this->json([
            'ok'    => true,
            'data'  => $data,
            'error' => null,
        ], $status);
    }

    /**
     * Respuesta JSON de error.
     *
     * @param array<string,mixed>|null $data
     */
    protected function jsonError(string $message, int $status = 400, ?array $data = null): void
    {
        $this->json([
            'ok'    => false,
            'data'  => $data,
            'error' => $message,
        ], $status);
    }

    /**
     * Protege una acción exigiendo sesión iniciada.
     * Para rutas API responde 401 JSON; para vistas redirige al login.
     */
    protected function requireAuth(bool $jsonMode = false): void
    {
        if (isset($_SESSION['usuario'])) {
            return;
        }

        if ($jsonMode) {
            $this->jsonError('No autenticado. Inicie sesión nuevamente.', 401, [
                'redirect' => url('login/index'),
            ]);
        }

        header('Location: ' . url('login/index'));
        exit;
    }

    /**
     * Alias de compatibilidad con el código existente.
     */
    protected function requireLogin(bool $jsonMode = false): void
    {
        $this->requireAuth($jsonMode);
    }

    /**
     * Verifica el método HTTP de la petición.
     */
    protected function esMetodo(string $metodo): bool
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === strtoupper($metodo);
    }

    /**
     * Lee el cuerpo de la petición aceptando JSON o formulario urlencoded.
     *
     * @return array<string,mixed>
     */
    protected function readInput(): array
    {
        $contentType = (string) ($_SERVER['CONTENT_TYPE'] ?? $_SERVER['HTTP_CONTENT_TYPE'] ?? '');
        $raw = file_get_contents('php://input');

        if (is_string($raw) && $raw !== '' && str_contains(strtolower($contentType), 'application/json')) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }

        if ($_POST !== []) {
            return $_POST;
        }

        if (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }

        return [];
    }

    /**
     * Obtiene o genera el token CSRF de la sesión activa.
     */
    protected function csrfToken(): string
    {
        if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        return $_SESSION['csrf_token'];
    }

    /**
     * Valida el token CSRF enviado por cabecera X-CSRF-Token.
     */
    protected function verifyCsrf(): bool
    {
        $sessionToken = $_SESSION['csrf_token'] ?? '';
        $headerToken = $_SERVER[self::CSRF_HEADER] ?? '';

        if (!is_string($sessionToken) || $sessionToken === '' || !is_string($headerToken) || $headerToken === '') {
            return false;
        }

        return hash_equals($sessionToken, $headerToken);
    }

    /**
     * Exige CSRF válido para endpoints mutantes.
     */
    protected function requireCsrf(): void
    {
        if ($this->verifyCsrf()) {
            return;
        }

        $this->jsonError('Token CSRF inválido o ausente.', 403);
    }

    /**
     * Redirecciona a una ruta interna.
     */
    protected function redirect(string $path): void
    {
        header('Location: ' . url($path));
        exit;
    }
}
