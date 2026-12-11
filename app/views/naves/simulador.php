<?php
/** @var string|null $titulo */
?>
<section class="encabezado encabezado--row">
    <div>
        <h1>Simulador Táctico</h1>
        <p class="subtitulo">Despliegue su flota, ajuste el escenario y libra la batalla. Los daños críticos se registran en la base de datos.</p>
    </div>
    <div class="encabezado__meta">
        <span class="meta-pill" id="sim-sync">Motor en espera</span>
    </div>
</section>

<section class="sim-layout">
    <aside class="panel sim-sidebar">
        <div class="panel__head panel__head--stack">
            <h2 class="panel__title">Panel de comando</h2>
            <p class="panel__sub">Hangar, escenario y control de simulación.</p>
        </div>

        <div class="sim-block">
            <div class="sim-block__head">
                <h3 class="sim-block__title">Hangar aliado</h3>
                <button type="button" class="btn btn--ghost btn--xs" id="btnRefreshHangar">Refrescar</button>
            </div>
            <div id="hangar-list" class="hangar-list" aria-live="polite">
                <p class="texto-suave">Cargando flota…</p>
            </div>
            <div id="hangar-summary" class="hangar-summary"></div>
        </div>

        <div class="sim-block">
            <div class="campo campo--inline">
                <label for="scenarioSelect">Escenario enemigo</label>
                <select id="scenarioSelect">
                    <option value="patrulla">Patrulla Pirata</option>
                    <option value="corsario">Escuadrón Corsario</option>
                    <option value="dreadnought">Flota Dreadnought</option>
                </select>
            </div>
            <p id="scenario-info" class="sim-hint"></p>
        </div>

        <div class="sim-block">
            <h3 class="sim-block__title">Control de batalla</h3>
            <div class="sim-controls">
                <button type="button" class="btn btn--primary btn--block" id="btnStart">Iniciar Batalla</button>
                <button type="button" class="btn btn--secondary btn--block" id="btnPause" disabled>Pausar</button>
                <button type="button" class="btn btn--ghost btn--block" id="btnSpeed" disabled>Velocidad 1x</button>
                <button type="button" class="btn btn--ghost btn--block" id="btnAutopilot" disabled>Piloto Automático</button>
                <button type="button" class="btn btn--warn btn--block" id="btnFinish" disabled>Finalizar y Guardar Reporte</button>
            </div>
        </div>

        <div class="sim-block sim-block--grow">
            <h3 class="sim-block__title">Telemetría en vivo</h3>
            <div id="combat-log" class="combat-log" role="log" aria-live="polite"></div>
        </div>
    </aside>

    <section class="panel sim-stage">
        <div class="sim-hud">
            <div class="hud-fleet hud-fleet--fed">
                <div class="hud-fleet__top">
                    <span>Flota Federación</span>
                    <strong id="fed-integrity-value">100%</strong>
                </div>
                <div class="hud-bar"><i id="fed-integrity" class="hud-bar__fill hud-bar__fill--fed"></i></div>
            </div>

            <div class="hud-center">
                <span class="hud-time" id="battle-time">00:00</span>
                <span class="hud-selected" id="selected-ship">Sin nave seleccionada</span>
                <span class="hud-mode" id="control-mode">Piloto automático</span>
            </div>

            <div class="hud-fleet hud-fleet--hostile">
                <div class="hud-fleet__top">
                    <span>Flota Hostil</span>
                    <strong id="hostile-integrity-value">100%</strong>
                </div>
                <div class="hud-bar"><i id="hostile-integrity" class="hud-bar__fill hud-bar__fill--hostile"></i></div>
            </div>
        </div>

        <div class="canvas-wrap" id="canvas-wrap">
            <canvas id="battle-canvas" aria-label="Campo de batalla espacial" role="img"></canvas>
            <div id="sim-overlay" class="sim-overlay">
                <p>Seleccione una o más naves en el hangar y pulse <strong>Iniciar Batalla</strong>.</p>
            </div>
        </div>

        <div class="sim-footer">
            <span id="sim-status">Motor listo. Configure la flota para comenzar.</span>
            <span class="sim-footer__hint">Clic: seleccionar nave · WASD + Espacio en modo manual</span>
        </div>
    </section>
</section>

<dialog id="battle-report-dialog" class="modal battle-report" aria-labelledby="report-title">
    <div class="modal__inner">
        <div class="modal__head">
            <div>
                <p class="modal__eyebrow">Informe persistido</p>
                <h2 id="report-title" class="modal__title">Reporte de batalla</h2>
            </div>
            <button type="button" id="btnCloseReport" class="btn btn--ghost btn--sm" aria-label="Cerrar">Cerrar</button>
        </div>

        <div id="report-body" class="report-body">
            <div class="report-grid">
                <div class="report-stat">
                    <span>Resultado</span>
                    <strong id="report-result">—</strong>
                </div>
                <div class="report-stat">
                    <span>Tiempo de combate</span>
                    <strong id="report-time">00:00</strong>
                </div>
                <div class="report-stat">
                    <span>Naves desplegadas</span>
                    <strong id="report-deployed">0</strong>
                </div>
                <div class="report-stat">
                    <span>Actualizadas en BD</span>
                    <strong id="report-updated">0</strong>
                </div>
            </div>

            <div class="report-block">
                <h3>Daños críticos (&lt; 30%) → Mantenimiento</h3>
                <ul id="report-maintenance" class="report-list"></ul>
            </div>

            <p id="report-note" class="sim-hint"></p>
        </div>

        <div class="formulario__acciones">
            <a id="btnBackConsulta" class="btn btn--primary" href="<?= e(url('naves/consulta')) ?>">Volver a consulta</a>
            <button type="button" id="btnRestart" class="btn btn--secondary">Reiniciar simulación</button>
        </div>
    </div>
</dialog>
