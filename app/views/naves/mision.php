<?php
/** @var string|null $titulo */
?>
<section class="encabezado">
    <div>
        <h1>Asignación de misión</h1>
        <p class="subtitulo">Asigne una misión a una nave disponible. El estado cambiará a «En misión».</p>
    </div>
</section>

<section class="panel panel--angosto">
    <div id="mensaje" class="alerta" role="status" aria-live="polite" hidden></div>

    <form id="formMision" class="formulario" novalidate>
        <div class="campo">
            <label for="nave">Nave (solo disponibles)</label>
            <select id="nave" name="nave" required>
                <option value="">Cargando naves…</option>
            </select>
            <small class="campo__error" data-error="nave"></small>
        </div>

        <div class="campo">
            <label for="piloto">Piloto</label>
            <input type="text" id="piloto" name="piloto" maxlength="50"
                   placeholder="Nombre del piloto" autocomplete="off" required>
            <small class="campo__error" data-error="piloto"></small>
        </div>

        <div class="campo">
            <label for="destino">Destino</label>
            <input type="text" id="destino" name="destino" maxlength="50"
                   placeholder="Ej. Sector Andrómeda" autocomplete="off" required>
            <small class="campo__error" data-error="destino"></small>
        </div>

        <div class="campo">
            <label for="fecha">Fecha/hora actual del sistema</label>
            <input type="text" id="fecha" name="fecha" readonly>
            <small class="campo__ayuda">La fecha de salida se registra en el servidor al confirmar.</small>
        </div>

        <div class="formulario__acciones">
            <button type="submit" id="btnAsignar" class="btn btn--primary">Asignar misión</button>
            <a class="btn btn--ghost" href="<?= e(url('naves/consulta')) ?>">Volver a consulta</a>
        </div>
    </form>
</section>
