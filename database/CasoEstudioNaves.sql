-- ============================================================
-- Caso de Estudio #2 - Administración de Naves Espaciales
-- Base de datos: CasoEstudioNaves
-- Motor: MySQL / MariaDB
-- Script idempotente (puede ejecutarse múltiples veces)
-- ============================================================

DROP DATABASE IF EXISTS CasoEstudioNaves;
CREATE DATABASE CasoEstudioNaves
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE CasoEstudioNaves;

-- ------------------------------------------------------------
-- Tabla principal de naves (esquema exigido - NO MODIFICAR)
-- ------------------------------------------------------------
CREATE TABLE NavesSistema (
    IDNAVE          BIGINT       NOT NULL AUTO_INCREMENT,
    NOMBRENAVE      VARCHAR(50)  NOT NULL,
    MODELO          VARCHAR(50)  NOT NULL,
    CAPACIDAD       INT          NOT NULL,
    ESTADO          VARCHAR(20)  NOT NULL,
    PILOTOASIGNADO  VARCHAR(50)  NULL,
    DESTINO         VARCHAR(50)  NULL,
    FECHASALIDA     DATETIME     NULL,
    PRIMARY KEY (IDNAVE)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Tabla de usuarios para autenticación
-- Usuario demo: admin / admin123
-- ------------------------------------------------------------
CREATE TABLE Usuarios (
    IDUSUARIO  BIGINT       NOT NULL AUTO_INCREMENT,
    USUARIO    VARCHAR(50)  NOT NULL,
    CLAVE      VARCHAR(255) NOT NULL,
    NOMBRE     VARCHAR(100) NOT NULL,
    PRIMARY KEY (IDUSUARIO),
    UNIQUE KEY UX_USUARIO (USUARIO)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

INSERT INTO Usuarios (USUARIO, CLAVE, NOMBRE) VALUES
('admin', '$2y$10$/xn9FYleZlj0fcbc9u4lC.LAVi2b3ifvea4kn9WyP3bIfBXObdd7y', 'Comandante de la Flota');

-- ------------------------------------------------------------
-- Datos iniciales exigidos (3 registros)
-- ------------------------------------------------------------
INSERT INTO NavesSistema
    (NOMBRENAVE, MODELO, CAPACIDAD, ESTADO, PILOTOASIGNADO, DESTINO, FECHASALIDA)
VALUES
    ('Nebula X1', 'Exploradora', 8,  'Disponible',    NULL, NULL, NULL),
    ('Titan Z4',  'Carga',       20, 'Mantenimiento', NULL, NULL, NULL),
    ('Orion V2',  'Combate',     5,  'Disponible',    NULL, NULL, NULL);

-- ------------------------------------------------------------
-- Bitácora de misiones / auditoría de cambios de estado
-- ------------------------------------------------------------
CREATE TABLE BitacoraMisiones (
    IdBitacora     BIGINT       NOT NULL AUTO_INCREMENT,
    IdNave         BIGINT       NOT NULL,
    EstadoAnterior VARCHAR(20)  NOT NULL,
    EstadoNuevo    VARCHAR(20)  NOT NULL,
    Piloto         VARCHAR(50)  NULL,
    Destino        VARCHAR(50)  NULL,
    FechaEvento    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    Detalle        VARCHAR(150) NULL,
    PRIMARY KEY (IdBitacora),
    KEY IX_Bitacora_Nave_Fecha (IdNave, FechaEvento),
    CONSTRAINT FK_Bitacora_Nave FOREIGN KEY (IdNave)
        REFERENCES NavesSistema (IDNAVE)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================
-- Trigger de auditoría
-- ============================================================
DELIMITER $$

DROP TRIGGER IF EXISTS trg_naves_after_update $$
CREATE TRIGGER trg_naves_after_update
AFTER UPDATE ON NavesSistema
FOR EACH ROW
BEGIN
    IF NOT (OLD.ESTADO <=> NEW.ESTADO) THEN
        INSERT INTO BitacoraMisiones (
            IdNave,
            EstadoAnterior,
            EstadoNuevo,
            Piloto,
            Destino,
            FechaEvento,
            Detalle
        ) VALUES (
            NEW.IDNAVE,
            OLD.ESTADO,
            NEW.ESTADO,
            NEW.PILOTOASIGNADO,
            NEW.DESTINO,
            NOW(),
            CONCAT('Cambio de estado: ', OLD.ESTADO, ' -> ', NEW.ESTADO)
        );
    END IF;
END $$

-- ============================================================
-- Procedimientos almacenados
-- ============================================================

-- Lista naves con filtros opcionales. Ordena SIEMPRE primero
-- las naves Disponibles y luego por IdNave ASC.
DROP PROCEDURE IF EXISTS sp_listar_naves $$
CREATE PROCEDURE sp_listar_naves (
    IN p_estado VARCHAR(20),
    IN p_nombre VARCHAR(50)
)
BEGIN
    SELECT
        n.IDNAVE,
        n.NOMBRENAVE,
        n.MODELO,
        n.CAPACIDAD,
        n.ESTADO,
        n.PILOTOASIGNADO,
        n.DESTINO,
        n.FECHASALIDA
    FROM NavesSistema n
    WHERE (p_estado IS NULL OR p_estado = '' OR n.ESTADO = p_estado)
      AND (p_nombre IS NULL OR p_nombre = '' OR n.NOMBRENAVE LIKE CONCAT('%', p_nombre, '%'))
    ORDER BY
        CASE WHEN n.ESTADO = 'Disponible' THEN 0 ELSE 1 END ASC,
        n.IDNAVE ASC;
END $$

-- Asigna una misión de forma transaccional con bloqueo pesimista.
DROP PROCEDURE IF EXISTS sp_asignar_mision $$
CREATE PROCEDURE sp_asignar_mision (
    IN p_id_nave BIGINT,
    IN p_piloto  VARCHAR(50),
    IN p_destino VARCHAR(50)
)
BEGIN
    DECLARE v_estado VARCHAR(20);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT ESTADO
      INTO v_estado
      FROM NavesSistema
     WHERE IDNAVE = p_id_nave
     FOR UPDATE;

    IF v_estado IS NULL OR v_estado <> 'Disponible' THEN
        ROLLBACK;
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La nave ya no está disponible';
    END IF;

    UPDATE NavesSistema
       SET ESTADO         = 'En misión',
           PILOTOASIGNADO = p_piloto,
           DESTINO        = p_destino,
           FECHASALIDA    = NOW()
     WHERE IDNAVE = p_id_nave;

    COMMIT;
END $$

-- Cambia el estado de una nave validando la máquina de estados.
DROP PROCEDURE IF EXISTS sp_cambiar_estado_nave $$
CREATE PROCEDURE sp_cambiar_estado_nave (
    IN p_id_nave      BIGINT,
    IN p_nuevo_estado VARCHAR(20)
)
BEGIN
    DECLARE v_estado VARCHAR(20);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT ESTADO
      INTO v_estado
      FROM NavesSistema
     WHERE IDNAVE = p_id_nave
     FOR UPDATE;

    IF v_estado IS NULL THEN
        ROLLBACK;
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La nave indicada no existe';
    END IF;

    IF v_estado = 'En misión' AND p_nuevo_estado = 'Disponible' THEN
        UPDATE NavesSistema
           SET ESTADO = 'Disponible',
               PILOTOASIGNADO = NULL,
               DESTINO = NULL,
               FECHASALIDA = NULL
         WHERE IDNAVE = p_id_nave;

    ELSEIF v_estado = 'Disponible' AND p_nuevo_estado = 'Mantenimiento' THEN
        UPDATE NavesSistema
           SET ESTADO = 'Mantenimiento',
               PILOTOASIGNADO = NULL,
               DESTINO = NULL,
               FECHASALIDA = NULL
         WHERE IDNAVE = p_id_nave;

    ELSEIF v_estado = 'Mantenimiento' AND p_nuevo_estado = 'Disponible' THEN
        UPDATE NavesSistema
           SET ESTADO = 'Disponible',
               PILOTOASIGNADO = NULL,
               DESTINO = NULL,
               FECHASALIDA = NULL
         WHERE IDNAVE = p_id_nave;

    ELSE
        ROLLBACK;
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Transición de estado no permitida';
    END IF;

    COMMIT;
END $$

-- Registra una nueva nave disponible.
DROP PROCEDURE IF EXISTS sp_registrar_nave $$
CREATE PROCEDURE sp_registrar_nave (
    IN p_nombre    VARCHAR(50),
    IN p_modelo    VARCHAR(50),
    IN p_capacidad INT
)
BEGIN
    IF p_capacidad IS NULL OR p_capacidad <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La capacidad debe ser mayor a cero';
    END IF;

    INSERT INTO NavesSistema (NOMBRENAVE, MODELO, CAPACIDAD, ESTADO, PILOTOASIGNADO, DESTINO, FECHASALIDA)
    VALUES (p_nombre, p_modelo, p_capacidad, 'Disponible', NULL, NULL, NULL);
END $$

-- Devuelve los últimos eventos de bitácora con nombre de nave.
DROP PROCEDURE IF EXISTS sp_listar_bitacora $$
CREATE PROCEDURE sp_listar_bitacora (
    IN p_limite INT
)
BEGIN
    DECLARE v_limite INT;
    SET v_limite = IFNULL(p_limite, 20);
    IF v_limite <= 0 THEN
        SET v_limite = 20;
    END IF;
    IF v_limite > 200 THEN
        SET v_limite = 200;
    END IF;

    SELECT
        b.IdBitacora,
        b.IdNave,
        n.NOMBRENAVE,
        b.EstadoAnterior,
        b.EstadoNuevo,
        b.Piloto,
        b.Destino,
        b.FechaEvento,
        b.Detalle
    FROM BitacoraMisiones b
    INNER JOIN NavesSistema n ON n.IDNAVE = b.IdNave
    ORDER BY b.FechaEvento DESC, b.IdBitacora DESC
    LIMIT v_limite;
END $$

-- Registra el resultado de un combate simulado. Si la integridad final
-- cae por debajo del 30%, la nave pasa a Mantenimiento y se limpian
-- piloto, destino y fecha de salida.
DROP PROCEDURE IF EXISTS sp_registrar_resultado_nave $$
CREATE PROCEDURE sp_registrar_resultado_nave (
    IN p_id_nave            BIGINT,
    IN p_integridad_final   INT,
    IN p_resultado          VARCHAR(30),
    IN p_enemigos_abatidos  INT
)
BEGIN
    DECLARE v_estado   VARCHAR(20);
    DECLARE v_piloto   VARCHAR(50);
    DECLARE v_destino  VARCHAR(50);
    DECLARE v_nuevo    VARCHAR(20);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT ESTADO, PILOTOASIGNADO, DESTINO
      INTO v_estado, v_piloto, v_destino
      FROM NavesSistema
     WHERE IDNAVE = p_id_nave
     FOR UPDATE;

    IF v_estado IS NULL THEN
        ROLLBACK;
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La nave indicada no existe';
    END IF;

    IF p_integridad_final < 30 THEN
        SET v_nuevo = 'Mantenimiento';

        UPDATE NavesSistema
           SET ESTADO        = 'Mantenimiento',
               PILOTOASIGNADO = NULL,
               DESTINO        = NULL,
               FECHASALIDA    = NULL
         WHERE IDNAVE = p_id_nave;
    ELSE
        SET v_nuevo = v_estado;
    END IF;

    INSERT INTO BitacoraMisiones (
        IdNave,
        EstadoAnterior,
        EstadoNuevo,
        Piloto,
        Destino,
        FechaEvento,
        Detalle
    ) VALUES (
        p_id_nave,
        v_estado,
        v_nuevo,
        v_piloto,
        v_destino,
        NOW(),
        CONCAT(
            'Combate ', p_resultado,
            ': integridad final ', p_integridad_final,
            '%, bajas: ', p_enemigos_abatidos
        )
    );

    COMMIT;
END $$

DELIMITER ;
