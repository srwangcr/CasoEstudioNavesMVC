</main>
<footer class="footer">
    <p><?= e(APP_NAME) ?> · Ambiente Web Cliente Servidor · Caso de Estudio #2</p>
</footer>

<dialog id="commandPalette" class="palette" aria-label="Paleta de comandos">
    <div class="palette__inner">
        <div class="palette__head">
            <label for="paletteInput" class="palette__title">Comando rápido</label>
            <span class="palette__hint">Esc para cerrar</span>
        </div>
        <input id="paletteInput" class="palette__input" type="search" placeholder="Ir a... o filtrar flota por estado/nombre" autocomplete="off">
        <ul id="paletteList" class="palette__list" role="listbox" aria-label="Acciones disponibles"></ul>
    </div>
</dialog>

<?php if (!empty($scripts)): ?>
    <?php foreach ($scripts as $script): ?>
        <script src="<?= e(asset($script)) ?>"></script>
    <?php endforeach; ?>
<?php endif; ?>
</body>
</html>
