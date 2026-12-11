<?php
declare(strict_types=1);

/**
 * Modelo de acceso a datos de las naves.
 * Todas las operaciones de dominio usan procedimientos almacenados.
 */
class NavesModel
{
    /**
     * Lista naves aplicando filtros opcionales.
     *
     * @return array<int,array<string,mixed>>
     */
    public function listar(string $estado = '', string $nombre = ''): array
    {
        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('CALL sp_listar_naves(:estado, :nombre)');
        $stmt->bindValue(':estado', $estado, PDO::PARAM_STR);
        $stmt->bindValue(':nombre', $nombre, PDO::PARAM_STR);
        $stmt->execute();

        $naves = $stmt->fetchAll();
        $stmt->closeCursor();

        return $naves;
    }

    /**
     * Naves actualmente disponibles para asignar misión.
     *
     * @return array<int,array<string,mixed>>
     */
    public function disponibles(): array
    {
        return array_values(array_filter(
            $this->listar('Disponible', ''),
            static fn (array $n): bool => ($n['ESTADO'] ?? '') === 'Disponible'
        ));
    }

    /**
     * Asigna una misión usando el procedimiento almacenado transaccional.
     *
     * @throws PDOException
     */
    public function asignarMision(int $idNave, string $piloto, string $destino): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('CALL sp_asignar_mision(:idNave, :piloto, :destino)');
        $stmt->bindValue(':idNave', $idNave, PDO::PARAM_INT);
        $stmt->bindValue(':piloto', $piloto, PDO::PARAM_STR);
        $stmt->bindValue(':destino', $destino, PDO::PARAM_STR);
        $stmt->execute();
        $stmt->closeCursor();
    }

    /**
     * Cambia el estado de una nave validando la transición en BD.
     */
    public function cambiarEstado(int $idNave, string $nuevoEstado): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('CALL sp_cambiar_estado_nave(:idNave, :nuevoEstado)');
        $stmt->bindValue(':idNave', $idNave, PDO::PARAM_INT);
        $stmt->bindValue(':nuevoEstado', $nuevoEstado, PDO::PARAM_STR);
        $stmt->execute();
        $stmt->closeCursor();
    }

    /**
     * Registra una nueva nave.
     */
    public function registrar(string $nombre, string $modelo, int $capacidad): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('CALL sp_registrar_nave(:nombre, :modelo, :capacidad)');
        $stmt->bindValue(':nombre', $nombre, PDO::PARAM_STR);
        $stmt->bindValue(':modelo', $modelo, PDO::PARAM_STR);
        $stmt->bindValue(':capacidad', $capacidad, PDO::PARAM_INT);
        $stmt->execute();
        $stmt->closeCursor();
    }

    /**
     * Lista eventos recientes de la bitácora.
     *
     * @return array<int,array<string,mixed>>
     */
    public function listarBitacora(int $limite = 20): array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('CALL sp_listar_bitacora(:limite)');
        $stmt->bindValue(':limite', $limite, PDO::PARAM_INT);
        $stmt->execute();
        $rows = $stmt->fetchAll();
        $stmt->closeCursor();

        return $rows;
    }

    /**
     * Persiste el resultado de una batalla simulada nave por nave.
     *
     * @param array<int,array<string,mixed>> $reporteNaves
     * @return array{actualizadas:int,enMantenimiento:array<int,array{idNave:int,nombre:string}>}
     */
    public function registrarResultadoBatalla(array $reporteNaves, string $resultadoGlobal): array
    {
        $pdo = Database::getConnection();

        $actualizadas = 0;
        $enMantenimiento = [];

        foreach ($reporteNaves as $reporte) {
            $idNave = (int) ($reporte['idNave'] ?? 0);
            $integridadFinal = (int) ($reporte['integridadFinal'] ?? 0);
            $bajas = (int) ($reporte['bajas'] ?? 0);
            $nombre = trim((string) ($reporte['nombre'] ?? ''));

            try {
                $pdo->beginTransaction();

                $stmt = $pdo->prepare('CALL sp_registrar_resultado_nave(:idNave, :integridad, :resultado, :bajas)');
                $stmt->bindValue(':idNave', $idNave, PDO::PARAM_INT);
                $stmt->bindValue(':integridad', $integridadFinal, PDO::PARAM_INT);
                $stmt->bindValue(':resultado', $resultadoGlobal, PDO::PARAM_STR);
                $stmt->bindValue(':bajas', $bajas, PDO::PARAM_INT);
                $stmt->execute();
                $stmt->closeCursor();

                if ($pdo->inTransaction()) {
                    $pdo->commit();
                }
            } catch (Throwable $e) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                throw $e;
            }

            $actualizadas++;

            if ($integridadFinal < 30) {
                $enMantenimiento[] = [
                    'idNave' => $idNave,
                    'nombre' => $nombre !== '' ? $nombre : ('Nave #' . $idNave),
                ];
            }
        }

        return [
            'actualizadas'     => $actualizadas,
            'enMantenimiento'  => $enMantenimiento,
        ];
    }

    /**
     * Resumen de naves por estado para el dashboard.
     *
     * @return array{total:int,disponibles:int,enMision:int,mantenimiento:int}
     */
    public function resumen(): array
    {
        $sql = "SELECT
                    COUNT(*)                              AS total,
                    COALESCE(SUM(ESTADO = 'Disponible'), 0)    AS disponibles,
                    COALESCE(SUM(ESTADO = 'En misión'), 0)     AS enMision,
                    COALESCE(SUM(ESTADO = 'Mantenimiento'), 0) AS mantenimiento
                FROM NavesSistema";

        $fila = Database::getConnection()->query($sql)->fetch();

        return [
            'total'         => (int) ($fila['total'] ?? 0),
            'disponibles'   => (int) ($fila['disponibles'] ?? 0),
            'enMision'      => (int) ($fila['enMision'] ?? 0),
            'mantenimiento' => (int) ($fila['mantenimiento'] ?? 0),
        ];
    }
}
