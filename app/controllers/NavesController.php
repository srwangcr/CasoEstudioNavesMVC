<?php
declare(strict_types=1);

/**
 * Controlador de naves: vistas del módulo y endpoints JSON para Fetch.
 */
class NavesController extends Controller
{
    private NavesModel $modelo;

    /** @var array<string,string> */
    private const TRANSICIONES = [
        'finalizar_mision'    => 'Disponible',
        'enviar_mantenimiento'=> 'Mantenimiento',
        'habilitar_nave'      => 'Disponible',
    ];

    public function __construct()
    {
        $this->modelo = new NavesModel();
    }

    /* ============================ VISTAS ============================ */

    public function consulta(): void
    {
        $this->requireAuth();

        $this->view('naves/consulta', [
            'titulo'  => 'Consulta de naves',
            'scripts' => ['js/consulta.js', 'js/palette.js'],
        ]);
    }

    public function mision(): void
    {
        $this->requireAuth();

        $this->view('naves/mision', [
            'titulo'  => 'Asignación de misión',
            'scripts' => ['js/mision.js', 'js/palette.js'],
        ]);
    }

    public function simulador(): void
    {
        $this->requireAuth();

        $this->view('naves/simulador', [
            'titulo'  => 'Simulador Táctico',
            'scripts' => ['js/simulador.js', 'js/palette.js'],
        ]);
    }

    /* ============================ API JSON ============================ */

    /**
     * GET api/naves/listar?estado=&nombre=
     */
    public function apiListar(): void
    {
        $this->requireAuth(true);

        $estado = trim((string) ($_GET['estado'] ?? ''));
        $nombre = trim((string) ($_GET['nombre'] ?? ''));

        $estadosValidos = ['', 'Disponible', 'En misión', 'Mantenimiento'];
        if (!in_array($estado, $estadosValidos, true)) {
            $this->jsonError('El estado indicado no es válido.', 422);
        }

        if (mb_strlen($nombre) > 50) {
            $this->jsonError('El nombre a buscar no puede superar los 50 caracteres.', 422);
        }

        $naves = $this->modelo->listar($estado, $nombre);

        $this->jsonOk([
            'naves' => $naves,
            'total' => count($naves),
        ]);
    }

    /**
     * GET api/naves/disponibles
     */
    public function apiDisponibles(): void
    {
        $this->requireAuth(true);

        $naves = $this->modelo->disponibles();

        $this->jsonOk([
            'naves' => $naves,
            'total' => count($naves),
        ]);
    }

    /**
     * POST api/naves/mision
     * Body JSON: { idNave, piloto, destino }
     */
    public function apiMision(): void
    {
        $this->requireAuth(true);

        if (!$this->esMetodo('POST')) {
            $this->jsonError('Método no permitido. Use POST.', 405);
        }

        $this->requireCsrf();

        $entrada = $this->readInput();
        $idNave  = filter_var($entrada['idNave'] ?? null, FILTER_VALIDATE_INT);
        $piloto  = trim((string) ($entrada['piloto'] ?? ''));
        $destino = trim((string) ($entrada['destino'] ?? ''));

        $errores = $this->validarMision($idNave, $piloto, $destino);
        if ($errores !== []) {
            $this->jsonError('Los datos enviados no son válidos.', 422, ['errors' => $errores]);
        }

        try {
            $this->modelo->asignarMision((int) $idNave, $piloto, $destino);
        } catch (PDOException $e) {
            $this->responderErrorPdo($e, 'No fue posible asignar la misión.');
        }

        $this->jsonOk([
            'message'  => 'Misión asignada correctamente.',
            'redirect' => url('naves/consulta'),
        ]);
    }

    /**
     * POST api/naves/estado
     * Body JSON: { idNave, accion } donde accion: finalizar_mision|enviar_mantenimiento|habilitar_nave
     */
    public function apiEstado(): void
    {
        $this->requireAuth(true);

        if (!$this->esMetodo('POST')) {
            $this->jsonError('Método no permitido. Use POST.', 405);
        }

        $this->requireCsrf();

        $entrada = $this->readInput();
        $idNave  = filter_var($entrada['idNave'] ?? null, FILTER_VALIDATE_INT);
        $accion  = trim((string) ($entrada['accion'] ?? ''));

        $errores = [];
        if ($idNave === false || $idNave === null || $idNave <= 0) {
            $errores['idNave'] = 'Debe indicar una nave válida.';
        }
        if (!array_key_exists($accion, self::TRANSICIONES)) {
            $errores['accion'] = 'La acción solicitada no es válida.';
        }
        if ($errores !== []) {
            $this->jsonError('Los datos enviados no son válidos.', 422, ['errors' => $errores]);
        }

        $nuevoEstado = self::TRANSICIONES[$accion];

        try {
            $this->modelo->cambiarEstado((int) $idNave, $nuevoEstado);
        } catch (PDOException $e) {
            $this->responderErrorPdo($e, 'No fue posible actualizar el estado de la nave.');
        }

        $mensajes = [
            'finalizar_mision'     => 'Misión finalizada. La nave vuelve a estar disponible.',
            'enviar_mantenimiento' => 'La nave fue enviada a mantenimiento.',
            'habilitar_nave'       => 'La nave fue habilitada y quedó disponible.',
        ];

        $this->jsonOk([
            'message' => $mensajes[$accion],
            'estado'  => $nuevoEstado,
        ]);
    }

    /**
     * POST api/naves/crear
     * Body JSON: { nombre, modelo, capacidad }
     */
    public function apiCrear(): void
    {
        $this->requireAuth(true);

        if (!$this->esMetodo('POST')) {
            $this->jsonError('Método no permitido. Use POST.', 405);
        }

        $this->requireCsrf();

        $entrada   = $this->readInput();
        $nombre    = trim((string) ($entrada['nombre'] ?? ''));
        $modelo    = trim((string) ($entrada['modelo'] ?? ''));
        $capacidad = filter_var($entrada['capacidad'] ?? null, FILTER_VALIDATE_INT);

        $errores = [];
        if ($nombre === '') {
            $errores['nombre'] = 'El nombre es obligatorio.';
        } elseif (mb_strlen($nombre) > 50) {
            $errores['nombre'] = 'El nombre no puede superar los 50 caracteres.';
        }
        if ($modelo === '') {
            $errores['modelo'] = 'El modelo es obligatorio.';
        } elseif (mb_strlen($modelo) > 50) {
            $errores['modelo'] = 'El modelo no puede superar los 50 caracteres.';
        }
        if ($capacidad === false || $capacidad === null || $capacidad <= 0) {
            $errores['capacidad'] = 'La capacidad debe ser un entero mayor a cero.';
        }

        if ($errores !== []) {
            $this->jsonError('Los datos enviados no son válidos.', 422, ['errors' => $errores]);
        }

        try {
            $this->modelo->registrar($nombre, $modelo, (int) $capacidad);
        } catch (PDOException $e) {
            $this->responderErrorPdo($e, 'No fue posible registrar la nave.');
        }

        $this->jsonOk([
            'message' => 'Nave registrada correctamente.',
        ], 201);
    }

    /**
     * GET api/naves/telemetria
     * Devuelve KPIs, listado de naves y bitácora para el radar/panel en vivo.
     */
    public function apiTelemetria(): void
    {
        $this->requireAuth(true);

        $naves    = $this->modelo->listar('', '');
        $resumen  = $this->modelo->resumen();
        $bitacora = $this->modelo->listarBitacora(12);

        $this->jsonOk([
            'resumen'  => $resumen,
            'naves'    => $naves,
            'bitacora' => $bitacora,
            'serverTime' => date('c'),
        ]);
    }

    /**
     * POST api/naves/batalla
     * Body JSON: { resultado: Victoria|Derrota|Retirada, naves: [{ idNave, integridadFinal, bajas }] }
     */
    public function apiBatalla(): void
    {
        $this->requireAuth(true);

        if (!$this->esMetodo('POST')) {
            $this->jsonError('Método no permitido. Use POST.', 405);
        }

        $this->requireCsrf();

        $entrada = $this->readInput();
        $resultado = trim((string) ($entrada['resultado'] ?? ''));
        $naves = $entrada['naves'] ?? null;

        $errores = [];
        $resultadosValidos = ['Victoria', 'Derrota', 'Retirada'];
        if (!in_array($resultado, $resultadosValidos, true)) {
            $errores['resultado'] = 'El resultado debe ser Victoria, Derrota o Retirada.';
        }

        $reporteNaves = [];
        if (!is_array($naves) || $naves === []) {
            $errores['naves'] = 'Debe enviar al menos una nave desplegada.';
        } else {
            foreach (array_values($naves) as $indice => $nave) {
                $prefijo = 'naves.' . $indice . '.';

                if (!is_array($nave)) {
                    $errores[$prefijo . 'general'] = 'El reporte de la nave no es válido.';
                    continue;
                }

                $idNave = filter_var($nave['idNave'] ?? null, FILTER_VALIDATE_INT);
                $integridadFinal = filter_var($nave['integridadFinal'] ?? null, FILTER_VALIDATE_INT);
                $bajas = filter_var($nave['bajas'] ?? null, FILTER_VALIDATE_INT);

                if ($idNave === false || $idNave === null || $idNave <= 0) {
                    $errores[$prefijo . 'idNave'] = 'Debe indicar un identificador de nave válido.';
                }
                if ($integridadFinal === false || $integridadFinal === null || $integridadFinal < 0 || $integridadFinal > 100) {
                    $errores[$prefijo . 'integridadFinal'] = 'La integridad final debe estar entre 0 y 100.';
                }
                if ($bajas === false || $bajas === null || $bajas < 0) {
                    $errores[$prefijo . 'bajas'] = 'Las bajas deben ser un entero mayor o igual a cero.';
                }

                if ($idNave !== false && $idNave !== null && $idNave > 0
                    && $integridadFinal !== false && $integridadFinal !== null
                    && $bajas !== false && $bajas !== null) {
                    $reporteNaves[] = [
                        'idNave'          => (int) $idNave,
                        'integridadFinal' => (int) $integridadFinal,
                        'bajas'           => (int) $bajas,
                        'nombre'          => trim((string) ($nave['nombre'] ?? '')),
                    ];
                }
            }
        }

        if ($errores !== []) {
            $this->jsonError('Los datos enviados no son válidos.', 422, ['errors' => $errores]);
        }

        try {
            $data = $this->modelo->registrarResultadoBatalla($reporteNaves, $resultado);
        } catch (PDOException $e) {
            $this->responderErrorPdo($e, 'No fue posible guardar el reporte de batalla.');
        } catch (Throwable $e) {
            $this->jsonError('No fue posible guardar el reporte de batalla.', 500);
        }

        $this->jsonOk([
            'message'          => 'Reporte de batalla guardado correctamente.',
            'actualizadas'     => $data['actualizadas'],
            'enMantenimiento'  => $data['enMantenimiento'],
        ]);
    }

    /**
     * @return array<string,string>
     */
    private function validarMision(mixed $idNave, string $piloto, string $destino): array
    {
        $errores = [];

        if ($idNave === false || $idNave === null || (int) $idNave <= 0) {
            $errores['idNave'] = 'Debe seleccionar una nave válida.';
        }
        if ($piloto === '') {
            $errores['piloto'] = 'El nombre del piloto es obligatorio.';
        } elseif (mb_strlen($piloto) > 50) {
            $errores['piloto'] = 'El piloto no puede superar los 50 caracteres.';
        }
        if ($destino === '') {
            $errores['destino'] = 'El destino es obligatorio.';
        } elseif (mb_strlen($destino) > 50) {
            $errores['destino'] = 'El destino no puede superar los 50 caracteres.';
        }

        return $errores;
    }

    private function responderErrorPdo(PDOException $e, string $fallback): never
    {
        $sqlState = (string) ($e->getCode() ?: '');
        $driverCode = (int) ($e->errorInfo[1] ?? 0);
        $message = $e->getMessage();

        if ($sqlState === '45000' || $driverCode === 1644) {
            $clean = $this->limpiarMensajeSignal($message);
            $this->jsonError($clean !== '' ? $clean : $fallback, 409);
        }

        $this->jsonError($fallback, 500);
    }

    private function limpiarMensajeSignal(string $message): string
    {
        $pos = strrpos($message, '1644 ');
        if ($pos !== false) {
            return trim(substr($message, $pos + 5));
        }
        $parts = explode(': ', $message);
        return trim((string) end($parts));
    }
}
