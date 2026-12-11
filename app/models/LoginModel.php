<?php
declare(strict_types=1);

/**
 * Modelo de autenticación contra la tabla Usuarios.
 */
class LoginModel
{
    /**
     * Valida las credenciales y devuelve los datos del usuario (sin la clave).
     *
     * @return array{IDUSUARIO:int,USUARIO:string,NOMBRE:string}|null
     */
    public function validarCredenciales(string $usuario, string $clave): ?array
    {
        $sql = 'SELECT IDUSUARIO, USUARIO, CLAVE, NOMBRE
                  FROM Usuarios
                 WHERE USUARIO = :usuario
                 LIMIT 1';

        $stmt = Database::getConnection()->prepare($sql);
        $stmt->execute([':usuario' => $usuario]);
        $registro = $stmt->fetch();

        if ($registro === false) {
            return null;
        }

        if (!password_verify($clave, $registro['CLAVE'])) {
            return null;
        }

        return [
            'IDUSUARIO' => (int) $registro['IDUSUARIO'],
            'USUARIO'   => $registro['USUARIO'],
            'NOMBRE'    => $registro['NOMBRE'],
        ];
    }
}
