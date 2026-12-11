<?php
/** @var string|null $titulo */
?>
<section class="encabezado encabezado--row">
    <div>
        <h1>Consulta de naves</h1>
        <p class="subtitulo">Listado de la flota. Las naves disponibles se muestran primero.</p>
    </div>
    <div class="encabezado__meta">
        <button type="button" id="btnAbrirRegistro" class="btn btn--primary">+ Registrar nave</button>
    </div>
</section>

<section class="panel">
    <div class="filtros">
        <div class="campo campo--inline">
            <label for="filtroEstado">Estado</label>
            <select id="filtroEstado">
                <option value="">Todos los estados</option>
                <option value="Disponible">Disponible</option>
                <option value="En misión">En misión</option>
                <option value="Mantenimiento">Mantenimiento</option>
            </select>
        </div>

        <div class="campo campo--inline campo--crecer">
            <label for="filtroNombre">Buscar por nombre</label>
            <input type="search" id="filtroNombre" placeholder="Ej. Nebula" maxlength="50" autocomplete="off">
        </div>

        <div class="filtros__accion">
            <button type="button" id="btnLimpiar" class="btn btn--ghost">Limpiar filtros</button>
        </div>
    </div>

    <div id="mensaje" class="alerta" role="status" aria-live="polite" hidden></div>

    <div class="tabla-wrap">
        <table class="tabla">
            <thead>
                <tr>
                    <th>Nave</th>
                    <th>Modelo</th>
                    <th class="num">Capacidad</th>
                    <th>Estado</th>
                    <th>Piloto</th>
                    <th>Destino</th>
                    <th>Fecha de salida</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody id="tablaNaves">
                <tr>
                    <td colspan="8" class="tabla__vacio">Cargando naves…</td>
                </tr>
            </tbody>
        </table>
    </div>

    <p class="contador" id="contador"></p>
</section>

<dialog id="modalRegistro" class="modal" aria-labelledby="modalRegistroTitulo">
    <div class="modal__inner">
        <div class="modal__head">
            <div>
                <p class="modal__eyebrow">Alta de nave</p>
                <h2 id="modalRegistroTitulo" class="modal__title">Registrar nueva nave</h2>
            </div>
            <button type="button" id="btnCerrarRegistro" class="btn btn--ghost btn--sm" aria-label="Cerrar">Cerrar</button>
        </div>

        <div id="mensajeModal" class="alerta" role="status" aria-live="polite" hidden></div>

        <form id="formRegistroNave" class="formulario" novalidate>
            <div class="campo">
                <label for="regNombre">Nombre de la nave</label>
                <input type="text" id="regNombre" name="nombre" maxlength="50" autocomplete="off" required>
                <small class="campo__error" data-error="nombre"></small>
            </div>
            <div class="campo">
                <label for="regModelo">Modelo</label>
                <input type="text" id="regModelo" name="modelo" maxlength="50" autocomplete="off" required>
                <small class="campo__error" data-error="modelo"></small>
            </div>
            <div class="campo">
                <label for="regCapacidad">Capacidad</label>
                <input type="number" id="regCapacidad" name="capacidad" min="1" max="9999" step="1" required>
                <small class="campo__error" data-error="capacidad"></small>
            </div>
            <div class="formulario__acciones">
                <button type="submit" id="btnRegistrarNave" class="btn btn--primary">Registrar nave</button>
                <button type="button" id="btnCancelarRegistro" class="btn btn--ghost">Cancelar</button>
            </div>
        </form>
    </div>
</dialog>
