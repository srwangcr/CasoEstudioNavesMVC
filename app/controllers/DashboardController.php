<?php
declare(strict_types=1);

/**
 * Controlador del dashboard inicial.
 */
class DashboardController extends Controller
{
    public function index(): void
    {
        $this->requireAuth();

        $modelo  = new NavesModel();
        $resumen = $modelo->resumen();

        $this->view('dashboard', [
            'titulo'  => 'Dashboard',
            'resumen' => $resumen,
            'scripts' => ['js/dashboard.js', 'js/palette.js'],
        ]);
    }
}
