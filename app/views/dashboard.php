<?php
/** @var array{total:int,disponibles:int,enMision:int,mantenimiento:int} $resumen */
$usuario = $_SESSION['usuario'] ?? null;
?>
<section class="encabezado encabezado--row">
    <div>
        <h1>Centro de mando</h1>
        <p class="subtitulo">Bienvenido, <?= e($usuario['NOMBRE'] ?? 'Comandante') ?>. Telemetría táctica de la flota en tiempo real.</p>
    </div>
    <div class="encabezado__meta">
        <span class="meta-pill" id="radarSync">Sincronizando...</span>
    </div>
</section>

<section class="tarjetas">
    <article class="tarjeta">
        <span class="tarjeta__label">Total de naves</span>
        <span class="tarjeta__valor" id="kpiTotal"><?= (int) $resumen['total'] ?></span>
    </article>
    <article class="tarjeta tarjeta--ok">
        <span class="tarjeta__label">Disponibles</span>
        <span class="tarjeta__valor" id="kpiDisponibles"><?= (int) $resumen['disponibles'] ?></span>
    </article>
    <article class="tarjeta tarjeta--mision">
        <span class="tarjeta__label">En misión</span>
        <span class="tarjeta__valor" id="kpiMision"><?= (int) $resumen['enMision'] ?></span>
    </article>
    <article class="tarjeta tarjeta--alerta">
        <span class="tarjeta__label">Mantenimiento</span>
        <span class="tarjeta__valor" id="kpiMantenimiento"><?= (int) $resumen['mantenimiento'] ?></span>
    </article>
</section>

<section class="radar-layout">
    <article class="panel panel--radar">
        <div class="panel__head">
            <div>
                <h2 class="panel__title">Radar orbital táctico</h2>
                <p class="panel__sub">Clic en una nave para ver su telemetría y bitácora.</p>
            </div>
            <div class="radar-leyenda">
                <span class="leyenda"><i class="dot dot--ok"></i>Disponible</span>
                <span class="leyenda"><i class="dot dot--mision"></i>En misión</span>
                <span class="leyenda"><i class="dot dot--alerta"></i>Mantenimiento</span>
            </div>
        </div>
        <div class="radar-wrap">
            <canvas id="radarCanvas" class="radar-canvas" width="760" height="520" aria-label="Radar orbital de la flota" role="img"></canvas>
        </div>
    </article>

    <aside class="panel panel--detalle">
        <div class="panel__head panel__head--stack">
            <h2 class="panel__title">Telemetría de nave</h2>
            <p class="panel__sub" id="detalleHint">Selecciona una nave en el radar.</p>
        </div>
        <div id="naveDetalle" class="detalle-vacio">
            <p>Sin selección. Los nodos del radar representan la flota activa.</p>
        </div>
        <div class="detalle-bloque">
            <h3 class="detalle-subtitulo">Bitácora reciente</h3>
            <ul id="bitacoraLista" class="bitacora-lista">
                <li class="bitacora-empty">Cargando eventos...</li>
            </ul>
        </div>
    </aside>
</section>

<section class="acciones">
    <a class="btn btn--primary" href="<?= e(url('naves/consulta')) ?>">Consultar naves</a>
    <a class="btn btn--secondary" href="<?= e(url('naves/mision')) ?>">Asignar misión</a>
</section>
