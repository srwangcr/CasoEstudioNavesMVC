/**
 * Dashboard táctico: radar orbital en canvas + KPIs + bitácora en vivo.
 */
(() => {
    'use strict';

    const API = document.body.dataset.apiBase || '';
    const canvas = document.getElementById('radarCanvas');
    const syncEl = document.getElementById('radarSync');
    const detalleEl = document.getElementById('naveDetalle');
    const detalleHint = document.getElementById('detalleHint');
    const bitacoraLista = document.getElementById('bitacoraLista');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const CX = W / 2;
    const CY = H / 2;
    const MAX_R = Math.min(W, H) * 0.42;

    let naves = [];
    let bitacora = [];
    let selectedId = null;
    let nodes = [];
    let sweep = 0;
    let lastTime = 0;
    let aborter = null;
    let pollTimer = null;

    const esc = (v) => {
        const d = document.createElement('div');
        d.textContent = v ?? '';
        return d.innerHTML;
    };

    const fmtFecha = (valor) => {
        if (!valor) return '—';
        const f = new Date(String(valor).replace(' ', 'T'));
        if (Number.isNaN(f.getTime())) return String(valor);
        return f.toLocaleString('es-CR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const setSync = (text, ok = true) => {
        if (syncEl) {
            syncEl.textContent = text;
            syncEl.className = 'meta-pill ' + (ok ? 'meta-pill--ok' : 'meta-pill--warn');
        }
    };

    const apiFetch = async (url, options = {}) => {
        const respuesta = await fetch(url, options);
        if (respuesta.status === 401) {
            window.location.href = `${API}?url=login/index`;
            return null;
        }
        const datos = await respuesta.json().catch(() => ({ ok: false, error: 'Respuesta inválida.', data: null }));
        return { respuesta, datos };
    };

    const colorFor = (estado) => {
        if (estado === 'Disponible') return '#26c281';
        if (estado === 'En misión') return '#4f8cff';
        if (estado === 'Mantenimiento') return '#f0a132';
        return '#9aa8cc';
    };

    const buildNodes = () => {
        const prev = new Map(nodes.map((n) => [n.id, n]));
        const groups = {
            'Disponible': [],
            'En misión': [],
            'Mantenimiento': [],
        };
        naves.forEach((n) => { (groups[n.ESTADO] || (groups[n.ESTADO] = [])).push(n); });

        const placed = [];
        const placeGroup = (list, rMin, rMax, speedBase) => {
            const total = Math.max(list.length, 1);
            list.forEach((nave, i) => {
                const id = Number(nave.IDNAVE);
                const existing = prev.get(id);
                const angle = existing ? existing.angle : (i / total) * Math.PI * 2 - Math.PI / 2;
                const radius = existing ? existing.radius : (rMin + rMax) / 2 + ((i % 2) * 12);
                const speed = existing ? existing.speed : speedBase * (i % 2 === 0 ? 1 : -1) * (0.75 + (i % 3) * 0.15);
                placed.push({
                    id,
                    nave,
                    angle,
                    radius,
                    speed,
                    rMin,
                    rMax,
                    phase: existing ? existing.phase : (id * 0.7)
                });
            });
        };

        // Disponibles: órbita interior verde
        placeGroup(groups['Disponible'] || [], MAX_R * 0.28, MAX_R * 0.42, 0.00035);
        // En misión: vector hacia perímetro exterior
        placeGroup(groups['En misión'] || [], MAX_R * 0.62, MAX_R * 0.92, 0.00055);
        // Mantenimiento: sector ámbar estacionario
        placeGroup(groups['Mantenimiento'] || [], MAX_R * 0.50, MAX_R * 0.58, 0);

        nodes = placed;
        if (selectedId && !nodes.some((n) => n.id === selectedId)) {
            selectedId = nodes.length ? nodes[0].id : null;
        }
        if (!selectedId && nodes.length) selectedId = nodes[0].id;
        renderDetalle();
    };

    const renderKpis = (resumen) => {
        const map = {
            kpiTotal: resumen.total,
            kpiDisponibles: resumen.disponibles,
            kpiMision: resumen.enMision,
            kpiMantenimiento: resumen.mantenimiento
        };
        Object.entries(map).forEach(([id, val]) => {
            const el = document.getElementById(id);
            if (el) el.textContent = String(Number(val || 0));
        });
    };

    const renderBitacora = () => {
        if (!bitacoraLista) return;
        if (!Array.isArray(bitacora) || bitacora.length === 0) {
            bitacoraLista.innerHTML = '<li class="bitacora-empty">Sin eventos recientes.</li>';
            return;
        }
        bitacoraLista.innerHTML = bitacora.slice(0, 8).map((ev) => `
            <li class="bitacora-item">
                <div class="bitacora-item__top">
                    <span class="bitacora-nave">${esc(ev.NOMBRENAVE || 'Nave')}</span>
                    <span class="bitacora-fecha">${esc(fmtFecha(ev.FechaEvento))}</span>
                </div>
                <div class="bitacora-detalle">
                    <span class="badge ${esc(ev.EstadoNuevo === 'Disponible' ? 'badge--ok' : ev.EstadoNuevo === 'En misión' ? 'badge--mision' : 'badge--alerta')}">${esc(ev.EstadoNuevo || '')}</span>
                    <span class="bitacora-texto">${esc(ev.Detalle || '')}</span>
                </div>
            </li>
        `).join('');
    };

    const renderDetalle = () => {
        if (!detalleEl) return;
        const node = nodes.find((n) => n.id === selectedId);
        if (!node) {
            detalleEl.className = 'detalle-vacio';
            detalleEl.innerHTML = '<p>Sin selección. Los nodos del radar representan la flota activa.</p>';
            if (detalleHint) detalleHint.textContent = 'Selecciona una nave en el radar.';
            return;
        }
        const n = node.nave;
        detalleEl.className = 'detalle-card';
        if (detalleHint) detalleHint.textContent = `Nave #${n.IDNAVE} · ${n.NOMBRENAVE}`;
        const eventos = bitacora.filter((b) => Number(b.IdNave) === Number(n.IDNAVE)).slice(0, 5);
        const eventosHtml = eventos.length
            ? `<ul class="mini-log">${eventos.map((ev) => `
                <li><span class="mini-log__fecha">${esc(fmtFecha(ev.FechaEvento))}</span><span>${esc(ev.EstadoAnterior || '')} → ${esc(ev.EstadoNuevo || '')}</span></li>`).join('')}</ul>`
            : '<p class="texto-suave">Sin eventos recientes para esta nave.</p>';

        detalleEl.innerHTML = `
            <div class="detalle-card__head">
                <span class="badge ${n.ESTADO === 'Disponible' ? 'badge--ok' : n.ESTADO === 'En misión' ? 'badge--mision' : 'badge--alerta'}">${esc(n.ESTADO)}</span>
                <strong class="detalle-nombre">${esc(n.NOMBRENAVE)}</strong>
            </div>
            <dl class="detalle-grid">
                <div><dt>Modelo</dt><dd>${esc(n.MODELO)}</dd></div>
                <div><dt>Capacidad</dt><dd>${esc(String(n.CAPACIDAD))}</dd></div>
                <div><dt>Piloto</dt><dd>${n.PILOTOASIGNADO ? esc(n.PILOTOASIGNADO) : '—'}</dd></div>
                <div><dt>Destino</dt><dd>${n.DESTINO ? esc(n.DESTINO) : '—'}</dd></div>
                <div class="detalle-grid__full"><dt>Salida</dt><dd>${esc(fmtFecha(n.FECHASALIDA))}</dd></div>
            </dl>
            <div class="detalle-bloque detalle-bloque--inner">
                <h3 class="detalle-subtitulo">Últimos 5 eventos</h3>
                ${eventosHtml}
            </div>
        `;
    };

    const drawRadar = (ts) => {
        const dt = Math.min(ts - lastTime, 60);
        lastTime = ts;
        sweep = (sweep + dt * 0.0006) % (Math.PI * 2);

        // background
        ctx.clearRect(0, 0, W, H);
        const g = ctx.createRadialGradient(CX, CY, 10, CX, CY, MAX_R + 40);
        g.addColorStop(0, 'rgba(79,140,255,0.10)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        // rings
        [0.28, 0.42, 0.58, 0.76, 0.92].forEach((f, idx) => {
            ctx.beginPath();
            ctx.arc(CX, CY, MAX_R * f, 0, Math.PI * 2);
            ctx.strokeStyle = idx === 4 ? 'rgba(79,140,255,0.35)' : 'rgba(120,150,210,0.18)';
            ctx.lineWidth = idx === 4 ? 1.5 : 1;
            ctx.stroke();
        });

        // cross lines
        ctx.strokeStyle = 'rgba(120,150,210,0.12)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
            const a = (Math.PI / 2) * i;
            ctx.beginPath();
            ctx.moveTo(CX + Math.cos(a) * MAX_R * 0.2, CY + Math.sin(a) * MAX_R * 0.2);
            ctx.lineTo(CX + Math.cos(a) * MAX_R * 0.95, CY + Math.sin(a) * MAX_R * 0.95);
            ctx.stroke();
        }

        // sweep
        ctx.save();
        ctx.translate(CX, CY);
        ctx.rotate(sweep);
        const sweepGrad = ctx.createLinearGradient(0, 0, MAX_R, 0);
        sweepGrad.addColorStop(0, 'rgba(79,140,255,0.0)');
        sweepGrad.addColorStop(1, 'rgba(79,140,255,0.25)');
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, MAX_R * 0.95, -0.25, 0);
        ctx.closePath();
        ctx.fillStyle = sweepGrad;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(MAX_R * 0.95, 0);
        ctx.strokeStyle = 'rgba(120,200,255,0.75)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // labels
        ctx.fillStyle = 'rgba(154,168,204,0.75)';
        ctx.font = '11px Segoe UI, sans-serif';
        ctx.fillText('Órbita interior', CX + 8, CY - MAX_R * 0.30);
        ctx.fillText('Perímetro de misión', CX + 8, CY - MAX_R * 0.78);

        // nodes
        nodes.forEach((node) => {
            if (node.speed !== 0) {
                node.angle += node.speed * dt;
            }
            // subtle breathing for mission nodes
            let r = node.radius;
            if (node.nave.ESTADO === 'En misión') {
                r = node.rMin + (node.rMax - node.rMin) * (0.5 + 0.5 * Math.sin(ts * 0.0006 + node.phase));
            }
            const x = CX + Math.cos(node.angle) * r;
            const y = CY + Math.sin(node.angle) * r;
            node._x = x;
            node._y = y;
            node._r = r;

            // vector for en misión
            if (node.nave.ESTADO === 'En misión') {
                const tx = CX + Math.cos(node.angle) * (MAX_R * 0.98);
                const ty = CY + Math.sin(node.angle) * (MAX_R * 0.98);
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(tx, ty);
                ctx.strokeStyle = 'rgba(79,140,255,0.22)';
                ctx.setLineDash([4, 5]);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            const color = colorFor(node.nave.ESTADO);
            const selected = node.id === selectedId;

            // glow
            ctx.beginPath();
            ctx.arc(x, y, selected ? 14 : 10, 0, Math.PI * 2);
            ctx.fillStyle = color + '33';
            ctx.fill();

            // core
            ctx.beginPath();
            ctx.arc(x, y, selected ? 6 : 4.5, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = selected ? '#ffffff' : 'rgba(255,255,255,0.35)';
            ctx.lineWidth = selected ? 2 : 1;
            ctx.stroke();

            // label
            ctx.fillStyle = '#e8ecf8';
            ctx.font = `${selected ? 'bold ' : ''}12px Segoe UI, sans-serif`;
            const label = node.nave.NOMBRENAVE;
            ctx.fillText(label, x + 10, y - 10);

            if (node.nave.ESTADO === 'En misión') {
                const info = [node.nave.PILOTOASIGNADO, node.nave.DESTINO].filter(Boolean).join(' → ');
                if (info) {
                    ctx.fillStyle = 'rgba(154,168,204,0.9)';
                    ctx.font = '10px Segoe UI, sans-serif';
                    ctx.fillText(info.slice(0, 28), x + 10, y + 4);
                }
            }
        });

        // center
        ctx.beginPath();
        ctx.arc(CX, CY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#8ad7ff';
        ctx.fill();

        requestAnimationFrame(drawRadar);
    };

    const pickNode = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;
        let best = null;
        let bestDist = 9999;
        nodes.forEach((n) => {
            if (typeof n._x !== 'number') return;
            const d = Math.hypot(n._x - x, n._y - y);
            if (d < 18 && d < bestDist) { best = n; bestDist = d; }
        });
        return best;
    };

    canvas.addEventListener('click', (e) => {
        const node = pickNode(e.clientX, e.clientY);
        if (node) {
            selectedId = node.id;
            renderDetalle();
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        const node = pickNode(e.clientX, e.clientY);
        canvas.style.cursor = node ? 'pointer' : 'default';
    });

    const cargarTelemetria = async () => {
        if (aborter) aborter.abort();
        aborter = new AbortController();
        try {
            const result = await apiFetch(`${API}?url=api/naves/telemetria`, {
                headers: { 'Accept': 'application/json' },
                signal: aborter.signal
            });
            if (!result) return;
            const { respuesta, datos } = result;
            if (!respuesta.ok || !datos.ok) {
                throw new Error(datos.error || 'No se pudo cargar la telemetría.');
            }
            const data = datos.data || {};
            naves = Array.isArray(data.naves) ? data.naves : [];
            bitacora = Array.isArray(data.bitacora) ? data.bitacora : [];
            renderKpis(data.resumen || {});
            buildNodes();
            renderBitacora();
            const hora = new Date();
            setSync(`Sincronizado ${hora.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`, true);
        } catch (error) {
            if (error.name === 'AbortError') return;
            setSync('Error de sincronización', false);
        }
    };

    const iniciarPolling = () => {
        clearInterval(pollTimer);
        pollTimer = setInterval(cargarTelemetria, 10000);
    };

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            clearInterval(pollTimer);
            if (aborter) aborter.abort();
        } else {
            cargarTelemetria();
            iniciarPolling();
        }
    });

    cargarTelemetria();
    iniciarPolling();
    requestAnimationFrame((t) => { lastTime = t; requestAnimationFrame(drawRadar); });
})();
