/**
 * Paleta de comandos (Ctrl+K / Cmd+K) para navegación rápida y filtros de flota.
 */
(() => {
    'use strict';

    const API = document.body.dataset.apiBase || '';
    const URLS = {
        dashboard: document.body.dataset.urlDashboard || '',
        consulta: document.body.dataset.urlConsulta || '',
        mision: document.body.dataset.urlMision || '',
        simulador: document.body.dataset.urlSimulador || '',
        login: document.body.dataset.urlLogin || ''
    };
    const dialog = document.getElementById('commandPalette');
    const input = document.getElementById('paletteInput');
    const list = document.getElementById('paletteList');
    const trigger = document.getElementById('btnPalette');
    if (!dialog || !input || !list) return;

    const baseItems = [
        { label: 'Ir al Dashboard', hint: 'Panel táctico', action: () => go(URLS.dashboard || `${API}?url=dashboard`) },
        { label: 'Ir a Consulta de naves', hint: 'Listado y acciones', action: () => go(URLS.consulta || `${API}?url=naves/consulta`) },
        { label: 'Ir a Asignación de misión', hint: 'Nueva misión', action: () => go(URLS.mision || `${API}?url=naves/mision`) },
        { label: 'Ir al Simulador Táctico', hint: 'Combate en tiempo real', action: () => go(URLS.simulador || `${API}?url=naves/simulador`) },
        { label: 'Filtrar: Naves disponibles', hint: 'Consulta', action: () => goConsulta({ estado: 'Disponible' }) },
        { label: 'Filtrar: Naves en misión', hint: 'Consulta', action: () => goConsulta({ estado: 'En misión' }) },
        { label: 'Filtrar: Naves en mantenimiento', hint: 'Consulta', action: () => goConsulta({ estado: 'Mantenimiento' }) },
    ];

    let activeIndex = 0;
    let currentItems = [];

    function go(url) {
        window.location.href = url;
    }

    function goConsulta(params) {
        const u = new URL(URLS.consulta || (`${window.location.origin}${API}?url=naves/consulta`), window.location.origin);
        // mantener estilo router index.php?url=naves/consulta
        const base = (URLS.consulta || `${API}?url=naves/consulta`);
        const sep = base.includes('?') ? '&' : '?';
        const qs = new URLSearchParams(params).toString();
        go(base + (qs ? (sep + qs) : ''));
    }

    function buildItems(query) {
        const q = query.trim().toLowerCase();
        const items = [...baseItems];
        if (q) {
            // acción dinámica: buscar nave por nombre en consulta
            items.unshift({
                label: `Buscar nave: "${query.trim()}"`,
                hint: 'Abrir consulta con filtro',
                action: () => goConsulta({ nombre: query.trim() })
            });
        }
        if (!q) return items;
        return items.filter((it) => (it.label + ' ' + (it.hint || '')).toLowerCase().includes(q));
    }

    function render() {
        list.innerHTML = '';
        if (currentItems.length === 0) {
            const li = document.createElement('li');
            li.className = 'palette__empty';
            li.textContent = 'Sin resultados';
            list.appendChild(li);
            return;
        }
        currentItems.forEach((item, idx) => {
            const li = document.createElement('li');
            li.className = 'palette__item' + (idx === activeIndex ? ' is-active' : '');
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', idx === activeIndex ? 'true' : 'false');
            li.dataset.index = String(idx);

            const label = document.createElement('span');
            label.className = 'palette__item-label';
            label.textContent = item.label;

            const hint = document.createElement('span');
            hint.className = 'palette__item-hint';
            hint.textContent = item.hint || '';

            li.append(label, hint);
            li.addEventListener('mouseenter', () => { activeIndex = idx; syncActive(); });
            li.addEventListener('mousedown', (e) => { e.preventDefault(); run(idx); });
            list.appendChild(li);
        });
    }

    function syncActive() {
        const items = list.querySelectorAll('.palette__item');
        items.forEach((el, idx) => {
            const on = idx === activeIndex;
            el.classList.toggle('is-active', on);
            el.setAttribute('aria-selected', on ? 'true' : 'false');
            if (on) el.scrollIntoView({ block: 'nearest' });
        });
    }

    function openPalette() {
        currentItems = buildItems('');
        activeIndex = 0;
        render();
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
        input.value = '';
        input.focus();
    }

    function closePalette() {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
    }

    function run(index) {
        const item = currentItems[index];
        if (!item) return;
        closePalette();
        item.action();
    }

    input.addEventListener('input', () => {
        currentItems = buildItems(input.value);
        activeIndex = 0;
        render();
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (currentItems.length) { activeIndex = (activeIndex + 1) % currentItems.length; syncActive(); }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (currentItems.length) { activeIndex = (activeIndex - 1 + currentItems.length) % currentItems.length; syncActive(); }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            run(activeIndex);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closePalette();
        }
    });

    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) closePalette();
    });

    document.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && key === 'k') {
            e.preventDefault();
            if (dialog.open) closePalette();
            else openPalette();
            return;
        }
        if (key === 'escape' && dialog.open) {
            closePalette();
        }
    });

    trigger?.addEventListener('click', () => {
        if (dialog.open) closePalette(); else openPalette();
    });
})();
