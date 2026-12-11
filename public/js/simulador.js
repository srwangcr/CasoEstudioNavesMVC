/**
 * Simulador Táctico de Batalla Espacial.
 * Motor 2D en Vanilla JavaScript: física, IA, balística, canvas y persistencia.
 */
(() => {
    'use strict';

    const API = document.body.dataset.apiBase || '';
    const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';
    const TAU = Math.PI * 2;

    const canvas = document.getElementById('battle-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const canvasWrap = document.getElementById('canvas-wrap');
    const overlay = document.getElementById('sim-overlay');

    const hangarList = document.getElementById('hangar-list');
    const hangarSummary = document.getElementById('hangar-summary');
    const btnRefreshHangar = document.getElementById('btnRefreshHangar');
    const scenarioSelect = document.getElementById('scenarioSelect');
    const scenarioInfo = document.getElementById('scenario-info');

    const btnStart = document.getElementById('btnStart');
    const btnPause = document.getElementById('btnPause');
    const btnSpeed = document.getElementById('btnSpeed');
    const btnAutopilot = document.getElementById('btnAutopilot');
    const btnFinish = document.getElementById('btnFinish');

    const combatLog = document.getElementById('combat-log');
    const simStatus = document.getElementById('sim-status');
    const simSync = document.getElementById('sim-sync');
    const battleTimeEl = document.getElementById('battle-time');
    const selectedShipEl = document.getElementById('selected-ship');
    const controlModeEl = document.getElementById('control-mode');
    const fedIntegrity = document.getElementById('fed-integrity');
    const fedIntegrityValue = document.getElementById('fed-integrity-value');
    const hostileIntegrity = document.getElementById('hostile-integrity');
    const hostileIntegrityValue = document.getElementById('hostile-integrity-value');

    const reportDialog = document.getElementById('battle-report-dialog');
    const btnCloseReport = document.getElementById('btnCloseReport');
    const btnRestart = document.getElementById('btnRestart');
    const reportResult = document.getElementById('report-result');
    const reportTime = document.getElementById('report-time');
    const reportDeployed = document.getElementById('report-deployed');
    const reportUpdated = document.getElementById('report-updated');
    const reportMaintenance = document.getElementById('report-maintenance');
    const reportNote = document.getElementById('report-note');

    const ARCHETYPES = {
        combate: {
            key: 'combate',
            label: 'Combate',
            hp: 140,
            shield: 90,
            speed: 210,
            turnRate: 3.4,
            radius: 16,
            damage: 18,
            projectileSpeed: 520,
            cooldown: 0.85,
            range: 430,
            accuracy: 0.92,
            evasion: 0.09,
            regen: 2.2,
            role: 'brawler',
            shots: 2,
            spread: 0.05,
            optimal: 155,
            color: '#ff9a64',
            accent: '#ffd1a8'
        },
        exploradora: {
            key: 'exploradora',
            label: 'Exploradora',
            hp: 95,
            shield: 75,
            speed: 290,
            turnRate: 4.6,
            radius: 13,
            damage: 9,
            projectileSpeed: 690,
            cooldown: 0.32,
            range: 570,
            accuracy: 0.97,
            evasion: 0.28,
            regen: 1.6,
            role: 'striker',
            shots: 1,
            spread: 0.02,
            optimal: 265,
            color: '#66d9ff',
            accent: '#c5f4ff'
        },
        carga: {
            key: 'carga',
            label: 'Carga',
            hp: 260,
            shield: 160,
            speed: 130,
            turnRate: 1.7,
            radius: 22,
            damage: 13,
            projectileSpeed: 390,
            cooldown: 1.15,
            range: 325,
            accuracy: 0.86,
            evasion: 0.03,
            regen: 4.2,
            role: 'support',
            shots: 3,
            spread: 0.13,
            optimal: 190,
            color: '#9be08a',
            accent: '#ddffd1'
        },
        multiproposito: {
            key: 'multiproposito',
            label: 'Multipropósito',
            hp: 150,
            shield: 100,
            speed: 205,
            turnRate: 3,
            radius: 16,
            damage: 14,
            projectileSpeed: 530,
            cooldown: 0.7,
            range: 450,
            accuracy: 0.9,
            evasion: 0.12,
            regen: 2.6,
            role: 'balanced',
            shots: 2,
            spread: 0.06,
            optimal: 190,
            color: '#b8a6ff',
            accent: '#e2dbff'
        }
    };

    const SPECIALTIES = [
        { key: 'crit', label: '+12% Crítico' },
        { key: 'evasion', label: '+12% Evasión' },
        { key: 'rate', label: '+15% Cadencia' }
    ];

    const SCENARIOS = {
        patrulla: {
            label: 'Patrulla Pirata',
            description: 'Dos exploradores ligeros. Ideal para calibrar la flota.',
            hpScale: 0.85,
            shieldScale: 0.8,
            damageScale: 0.8,
            enemies: [
                { name: 'Sable Pirata', model: 'Exploradora', capacity: 6, pilot: 'Corsario Kael' },
                { name: 'Lanza Rota', model: 'Exploradora', capacity: 4, pilot: 'Corsario Vex' }
            ]
        },
        corsario: {
            label: 'Escuadrón Corsario',
            description: 'Formación mixta con cazas de combate y una nave de apoyo.',
            hpScale: 1,
            shieldScale: 1,
            damageScale: 1,
            enemies: [
                { name: 'Cuervo Corsario', model: 'Combate', capacity: 10, pilot: 'Barón Rook' },
                { name: 'Filo Carmesí', model: 'Combate', capacity: 8, pilot: 'Corsario Nyx' },
                { name: 'Avispa Veloz', model: 'Exploradora', capacity: 6, pilot: 'Corsario Tal' },
                { name: 'Baluarte Rojo', model: 'Carga', capacity: 18, pilot: 'Corsario Bram' }
            ]
        },
        dreadnought: {
            label: 'Flota Dreadnought',
            description: 'Flota de élite con blindaje pesado. Se recomienda máximo armamento.',
            hpScale: 1.35,
            shieldScale: 1.35,
            damageScale: 1.15,
            enemies: [
                { name: 'Dreadnought Averno', model: 'Combate', capacity: 50, pilot: 'Almirante Vorak' },
                { name: 'Hidra de Asalto', model: 'Combate', capacity: 35, pilot: 'Capitán Sarn' },
                { name: 'Segador Nocturno', model: 'Combate', capacity: 28, pilot: 'Capitán Mor' },
                { name: 'Escudo Titán', model: 'Carga', capacity: 45, pilot: 'Ingeniero Jax' },
                { name: 'Ojo Lejano', model: 'Exploradora', capacity: 20, pilot: 'Vigía Sel' },
                { name: 'Colmillo Errante', model: 'Exploradora', capacity: 18, pilot: 'Vigía Ryn' }
            ]
        }
    };

    let hangar = [];
    const selectedIds = new Set();
    let hangarInicializado = false;

    let ships = [];
    let projectiles = [];
    let particles = [];
    let damageTexts = [];
    let shockwaves = [];
    let stars = [];

    let unitSeq = 0;
    let running = false;
    let paused = false;
    let battleEnded = false;
    let speed = 1;
    let manual = false;
    let selectedId = null;
    let battleTime = 0;
    let lastFrame = 0;
    let canvasW = 1;
    let canvasH = 1;
    let dpr = 1;
    let resultGlobal = null;
    let reportSaved = false;
    let reportSaving = false;
    let autoSaveTimer = null;
    let lastReport = null;

    const keys = new Set();
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* -------------------------- Utilidades -------------------------- */

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const formatTime = (seconds) => {
        const total = Math.max(0, Math.floor(seconds));
        const mm = String(Math.floor(total / 60)).padStart(2, '0');
        const ss = String(total % 60).padStart(2, '0');
        return `${mm}:${ss}`;
    };

    const hashString = (text) => {
        let hash = 2166136261;
        for (let i = 0; i < text.length; i += 1) {
            hash ^= text.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return hash >>> 0;
    };

    const pilotSpecialty = (pilot) => {
        const name = String(pilot || '').trim();
        if (name === '') return null;
        return SPECIALTIES[hashString(name) % SPECIALTIES.length];
    };

    const archetypeFor = (modelo) => {
        const model = String(modelo || '').toLowerCase();
        if (model.includes('combate')) return ARCHETYPES.combate;
        if (model.includes('explor')) return ARCHETYPES.exploradora;
        if (model.includes('carga')) return ARCHETYPES.carga;
        return ARCHETYPES.multiproposito;
    };

    const escapeHtml = (value) => {
        const div = document.createElement('div');
        div.textContent = value ?? '';
        return div.innerHTML;
    };

    const angleDiff = (from, to) => {
        let diff = (to - from + Math.PI) % TAU;
        if (diff < 0) diff += TAU;
        return diff - Math.PI;
    };

    const rotateTowards = (from, to, maxStep) => from + clamp(angleDiff(from, to), -maxStep, maxStep);

    const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

    const getShip = (id) => ships.find((ship) => ship.id === id) || null;

    const aliveShips = (side) => ships.filter((ship) => ship.alive && (!side || ship.side === side));

    /* -------------------------- Estado visual -------------------------- */

    const setStatus = (text) => {
        if (simStatus) simStatus.textContent = text;
    };

    const setSync = (text, ok = true) => {
        if (!simSync) return;
        simSync.textContent = text;
        simSync.className = 'meta-pill ' + (ok ? 'meta-pill--ok' : 'meta-pill--warn');
    };

    const addLog = (message, type = 'info') => {
        if (!combatLog) return;
        const line = document.createElement('div');
        line.className = 'log-line' + (type !== 'info' ? ' log-line--' + type : '');

        const time = document.createElement('span');
        time.className = 'log-line__time';
        time.textContent = `[${formatTime(battleTime)}]`;

        const text = document.createElement('span');
        text.textContent = message;

        line.append(time, text);
        combatLog.appendChild(line);

        while (combatLog.children.length > 140) {
            combatLog.removeChild(combatLog.firstChild);
        }
        combatLog.scrollTop = combatLog.scrollHeight;
    };

    const setOverlay = (visible, message) => {
        if (!overlay) return;
        overlay.classList.toggle('is-hidden', !visible);
        if (message) {
            const p = overlay.querySelector('p');
            if (p) p.innerHTML = message;
        }
    };

    const updateControlLabels = () => {
        if (btnPause) btnPause.textContent = paused ? 'Reanudar' : 'Pausar';
        if (btnSpeed) btnSpeed.textContent = `Velocidad ${speed}x`;
        if (btnAutopilot) btnAutopilot.textContent = manual ? 'Piloto Manual (WASD)' : 'Piloto Automático';
        if (controlModeEl) controlModeEl.textContent = manual ? 'Control manual WASD' : 'Piloto automático';
        if (btnStart) {
            btnStart.disabled = running && !battleEnded;
            btnStart.textContent = running && !battleEnded ? 'Batalla en curso' : 'Iniciar Batalla';
        }
        if (btnPause) btnPause.disabled = !running || battleEnded;
        if (btnSpeed) btnSpeed.disabled = !running || battleEnded;
        if (btnAutopilot) btnAutopilot.disabled = !running || battleEnded;
        if (btnFinish) btnFinish.disabled = !ships.length || reportSaving;
    };

    const updateSelectedHud = () => {
        if (!selectedShipEl) return;
        const ship = getShip(selectedId);
        if (!ship || !ship.alive) {
            const next = aliveShips('ally')[0];
            selectedId = next ? next.id : null;
        }
        const current = getShip(selectedId);
        if (!current || !current.alive) {
            selectedShipEl.textContent = 'Sin nave seleccionada';
            return;
        }
        const hp = Math.round((current.hp / current.maxHp) * 100);
        const shield = Math.round((current.shield / current.maxShield) * 100);
        selectedShipEl.textContent = `${current.name} · HP ${hp}% · Escudo ${shield}%`;
    };

    const updateHud = () => {
        const allies = ships.filter((ship) => ship.side === 'ally');
        const enemies = ships.filter((ship) => ship.side === 'enemy');
        const allyHp = allies.reduce((sum, ship) => sum + Math.max(0, ship.hp), 0);
        const allyMax = allies.reduce((sum, ship) => sum + ship.maxHp, 0);
        const enemyHp = enemies.reduce((sum, ship) => sum + Math.max(0, ship.hp), 0);
        const enemyMax = enemies.reduce((sum, ship) => sum + ship.maxHp, 0);
        const allyPct = allyMax > 0 ? clamp((allyHp / allyMax) * 100, 0, 100) : 0;
        const enemyPct = enemyMax > 0 ? clamp((enemyHp / enemyMax) * 100, 0, 100) : 0;

        if (fedIntegrity) fedIntegrity.style.width = `${allyPct}%`;
        if (hostileIntegrity) hostileIntegrity.style.width = `${enemyPct}%`;
        if (fedIntegrityValue) fedIntegrityValue.textContent = `${Math.round(allyPct)}%`;
        if (hostileIntegrityValue) hostileIntegrityValue.textContent = `${Math.round(enemyPct)}%`;
        if (battleTimeEl) battleTimeEl.textContent = formatTime(battleTime);
        updateSelectedHud();
        updateControlLabels();
    };

    /* -------------------------- Hangar -------------------------- */

    const shipPreview = (nave) => {
        const arch = archetypeFor(nave.MODELO);
        const capacity = clamp(Number(nave.CAPACIDAD) || 0, 0, 50);
        const efficiency = 1 + capacity * 0.015;
        const specialty = pilotSpecialty(nave.PILOTOASIGNADO);
        return {
            arch,
            capacity,
            efficiency,
            specialty,
            hp: arch.hp,
            shield: arch.shield,
            speed: Math.round(arch.speed * (0.94 + (efficiency - 1) * 0.25)),
            regen: (arch.regen * efficiency).toFixed(1)
        };
    };

    const renderHangarSummary = () => {
        if (!hangarSummary) return;
        const selectable = hangar.filter((n) => n.ESTADO === 'Disponible' || n.ESTADO === 'En misión');
        const totalCap = selectable.reduce((sum, nave) => sum + (selectedIds.has(Number(nave.IDNAVE)) ? Number(nave.CAPACIDAD) || 0 : 0), 0);
        hangarSummary.textContent = `${selectedIds.size} de ${selectable.length} naves seleccionadas · Capacidad desplegada: ${totalCap}`;
    };

    const renderHangar = () => {
        if (!hangarList) return;

        if (!hangar.length) {
            hangarList.innerHTML = '<p class="texto-suave">No hay naves registradas en la flota.</p>';
            renderHangarSummary();
            return;
        }

        hangarList.innerHTML = hangar.map((nave) => {
            const id = Number(nave.IDNAVE);
            const selectable = nave.ESTADO === 'Disponible' || nave.ESTADO === 'En misión';
            const checked = selectedIds.has(id);
            const preview = shipPreview(nave);
            const stateClass = nave.ESTADO === 'Disponible' ? 'badge--ok' : nave.ESTADO === 'En misión' ? 'badge--mision' : 'badge--alerta';
            const specialty = preview.specialty
                ? `<span class="hangar-tag hangar-tag--specialty">${escapeHtml(preview.specialty.label)}</span>`
                : '';
            const pilotTag = nave.PILOTOASIGNADO
                ? `<span class="hangar-tag hangar-tag--pilot">Piloto: ${escapeHtml(nave.PILOTOASIGNADO)}</span>`
                : '<span class="hangar-tag">Sin piloto</span>';
            const disabledTag = selectable ? '' : '<span class="hangar-tag">No apta (Mantenimiento)</span>';

            return `
                <label class="hangar-item${checked ? ' is-selected' : ''}${selectable ? '' : ' is-disabled'}" data-id="${id}">
                    <span class="hangar-item__check">
                        <input type="checkbox" data-id="${id}" ${checked ? 'checked' : ''} ${selectable ? '' : 'disabled'}>
                        <span>
                            <span class="hangar-item__name">${escapeHtml(nave.NOMBRENAVE)}</span>
                            <span class="hangar-item__model">${escapeHtml(nave.MODELO)} · ${escapeHtml(preview.arch.label)}</span>
                        </span>
                    </span>
                    <span class="hangar-item__meta">
                        <span class="badge ${stateClass}">${escapeHtml(nave.ESTADO)}</span>
                        <span class="hangar-tag">HP ${preview.hp}</span>
                        <span class="hangar-tag">Escudo ${preview.shield}</span>
                        <span class="hangar-tag">Vel ${preview.speed}</span>
                        <span class="hangar-tag">Regen ${preview.regen}/s</span>
                        ${pilotTag}
                        ${specialty}
                        ${disabledTag}
                    </span>
                </label>`;
        }).join('');

        renderHangarSummary();
    };

    const cargarHangar = async () => {
        if (!hangarList) return;
        hangarList.innerHTML = '<p class="texto-suave">Cargando flota…</p>';
        try {
            const respuesta = await fetch(`${API}?url=api/naves/listar`, {
                headers: { Accept: 'application/json' }
            });
            if (respuesta.status === 401) {
                window.location.href = `${API}?url=login/index`;
                return;
            }
            const datos = await respuesta.json().catch(() => ({ ok: false, error: 'Respuesta inválida.' }));
            if (!respuesta.ok || !datos.ok) {
                throw new Error(datos.error || 'No fue posible cargar el hangar.');
            }

            hangar = Array.isArray(datos.data?.naves) ? datos.data.naves : [];
            const validIds = new Set(
                hangar
                    .filter((n) => n.ESTADO === 'Disponible' || n.ESTADO === 'En misión')
                    .map((n) => Number(n.IDNAVE))
            );
            [...selectedIds].forEach((id) => {
                if (!validIds.has(id)) selectedIds.delete(id);
            });

            if (!hangarInicializado) {
                validIds.forEach((id) => selectedIds.add(id));
                hangarInicializado = true;
            }

            renderHangar();
            setSync('Hangar sincronizado', true);
        } catch (error) {
            hangarList.innerHTML = '<p class="texto-suave">Error al cargar la flota.</p>';
            addLog(error.message || 'Error al cargar el hangar.', 'danger');
            setSync('Error de sincronización', false);
        }
    };

    if (hangarList) {
        hangarList.addEventListener('change', (event) => {
            const target = event.target;
            if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox') return;
            const id = Number(target.dataset.id);
            if (!id) return;
            if (target.checked) selectedIds.add(id);
            else selectedIds.delete(id);
            const item = target.closest('.hangar-item');
            if (item) item.classList.toggle('is-selected', target.checked);
            renderHangarSummary();
        });
    }

    if (btnRefreshHangar) {
        btnRefreshHangar.addEventListener('click', async () => {
            if (running && !battleEnded) {
                addLog('No puede refrescar el hangar durante una batalla activa.', 'warn');
                return;
            }
            btnRefreshHangar.disabled = true;
            await cargarHangar();
            btnRefreshHangar.disabled = false;
        });
    }

    /* -------------------------- Creación de unidades -------------------------- */

    const createUnit = (data, side, scales = {}) => {
        const arch = archetypeFor(data.model);
        const capacity = clamp(Number(data.capacity) || 0, 0, 50);
        const efficiency = 1 + capacity * 0.015;
        const specialty = side === 'ally' ? pilotSpecialty(data.pilot) : null;
        const rateBonus = specialty && specialty.key === 'rate' ? 1.15 : 1;
        const hpScale = scales.hpScale ?? 1;
        const shieldScale = scales.shieldScale ?? 1;
        const damageScale = scales.damageScale ?? 1;
        const cooldown = Math.max(0.16, arch.cooldown / efficiency / rateBonus);

        return {
            id: ++unitSeq,
            dbId: side === 'ally' ? Number(data.dbId) : null,
            name: data.name,
            model: data.model,
            capacity,
            pilot: data.pilot || null,
            estado: data.estado || '',
            side,
            arch,
            specialty,
            maxHp: Math.max(1, Math.round(arch.hp * hpScale)),
            hp: Math.max(1, Math.round(arch.hp * hpScale)),
            maxShield: Math.max(1, Math.round(arch.shield * shieldScale)),
            shield: Math.max(1, Math.round(arch.shield * shieldScale)),
            speed: arch.speed * (0.94 + (efficiency - 1) * 0.25),
            turnRate: arch.turnRate,
            radius: arch.radius,
            damage: arch.damage * damageScale,
            projectileSpeed: arch.projectileSpeed,
            cooldown,
            cooldownTimer: Math.random() * cooldown,
            range: arch.range,
            targetRange: arch.range * 1.25,
            accuracy: arch.accuracy,
            evasion: arch.evasion + (specialty && specialty.key === 'evasion' ? 0.12 : 0),
            critBonus: specialty && specialty.key === 'crit' ? 0.12 : 0,
            regen: arch.regen * efficiency,
            role: arch.role,
            optimalRange: arch.optimal,
            shots: arch.shots,
            spread: arch.spread,
            color: side === 'ally' ? arch.color : '#ff6b7a',
            accent: side === 'ally' ? arch.accent : '#ffb3bd',
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            angle: side === 'ally' ? 0 : Math.PI,
            kills: 0,
            alive: true,
            target: null,
            flags: { shieldDown: false, critical: false }
        };
    };

    const buildBattle = () => {
        const scenario = SCENARIOS[scenarioSelect?.value] || SCENARIOS.patrulla;
        const allies = hangar.filter((nave) => selectedIds.has(Number(nave.IDNAVE)));

        if (!allies.length) {
            setStatus('Seleccione al menos una nave en el hangar para iniciar la batalla.');
            addLog('Despegue cancelado: no hay naves seleccionadas.', 'warn');
            setOverlay(true);
            return false;
        }

        resetBattleState();

        const scales = {
            hpScale: scenario.hpScale,
            shieldScale: scenario.shieldScale,
            damageScale: scenario.damageScale
        };

        allies.forEach((nave, index) => {
            const unit = createUnit({
                dbId: nave.IDNAVE,
                name: nave.NOMBRENAVE,
                model: nave.MODELO,
                capacity: nave.CAPACIDAD,
                pilot: nave.PILOTOASIGNADO,
                estado: nave.ESTADO
            }, 'ally');

            const spread = allies.length > 1 ? (index - (allies.length - 1) / 2) : 0;
            unit.x = canvasW * 0.16 + (index % 2) * 26;
            unit.y = canvasH * 0.5 + spread * (canvasH * 0.16);
            unit.vx = 25;
            unit.vy = 0;
            ships.push(unit);
        });

        scenario.enemies.forEach((enemy, index) => {
            const unit = createUnit({
                name: enemy.name,
                model: enemy.model,
                capacity: enemy.capacity,
                pilot: enemy.pilot
            }, 'enemy', scales);

            const spread = scenario.enemies.length > 1 ? (index - (scenario.enemies.length - 1) / 2) : 0;
            unit.x = canvasW * 0.84 - (index % 2) * 30;
            unit.y = canvasH * 0.5 + spread * (canvasH * 0.115);
            unit.vx = -25;
            unit.vy = 0;
            ships.push(unit);
        });

        selectedId = ships.find((ship) => ship.side === 'ally')?.id ?? null;
        running = true;
        paused = false;
        battleEnded = false;
        reportSaved = false;
        reportSaving = false;
        resultGlobal = null;
        lastReport = null;
        battleTime = 0;
        lastFrame = 0;
        speed = 1;
        manual = false;
        projectiles = [];
        particles = [];
        damageTexts = [];
        shockwaves = [];

        if (scenarioSelect) scenarioSelect.disabled = true;
        setOverlay(false);
        setStatus(`Batalla iniciada contra ${scenario.label}.`);
        setSync('Batalla en curso', true);
        addLog(`Flota Federación despliega ${allies.length} nave(s).`, 'ok');
        addLog(`Contacto hostil: ${scenario.label} (${scenario.enemies.length} naves).`, 'danger');
        updateHud();
        return true;
    };

    const resetBattleState = () => {
        if (autoSaveTimer) {
            clearTimeout(autoSaveTimer);
            autoSaveTimer = null;
        }
        ships = [];
        projectiles = [];
        particles = [];
        damageTexts = [];
        shockwaves = [];
        battleTime = 0;
        running = false;
        paused = false;
        battleEnded = false;
        speed = 1;
        manual = false;
        selectedId = null;
        resultGlobal = null;
        reportSaved = false;
        reportSaving = false;
        keys.clear();
    };

    const resetSimulation = () => {
        resetBattleState();
        if (scenarioSelect) scenarioSelect.disabled = false;
        setOverlay(true, 'Seleccione una o más naves en el hangar y pulse <strong>Iniciar Batalla</strong>.');
        setStatus('Motor listo. Configure la flota para comenzar.');
        setSync('Motor en espera', true);
        updateHud();
    };

    /* -------------------------- Balística -------------------------- */

    const predictIntercept = (shooter, target, projectileSpeed) => {
        let time = distance(shooter.x, shooter.y, target.x, target.y) / projectileSpeed;
        let px = target.x + target.vx * time;
        let py = target.y + target.vy * time;
        for (let i = 0; i < 2; i += 1) {
            time = distance(shooter.x, shooter.y, px, py) / projectileSpeed;
            px = target.x + target.vx * time;
            py = target.y + target.vy * time;
        }
        return { x: px, y: py };
    };

    const fireWeapon = (ship, targetX, targetY, manualShot = false) => {
        if (!ship.alive || ship.cooldownTimer > 0) return;
        const target = ship.target;
        const baseAngle = Math.atan2(targetY - ship.y, targetX - ship.x);
        const hitChance = clamp(ship.accuracy - (target ? target.evasion : 0), 0.35, 0.99);
        const missPenalty = Math.random() > hitChance ? 0.2 : 0;

        for (let i = 0; i < ship.shots; i += 1) {
            const offset = (i - (ship.shots - 1) / 2) * ship.spread;
            const error = (Math.random() - 0.5) * (0.045 + missPenalty);
            const angle = baseAngle + offset + error;
            const crit = Math.random() < 0.08 + ship.critBonus;
            const damage = ship.damage * (0.9 + Math.random() * 0.2) * (crit ? 2 : 1);

            projectiles.push({
                x: ship.x + Math.cos(angle) * ship.radius,
                y: ship.y + Math.sin(angle) * ship.radius,
                vx: Math.cos(angle) * ship.projectileSpeed,
                vy: Math.sin(angle) * ship.projectileSpeed,
                damage,
                crit,
                side: ship.side,
                owner: ship,
                radius: crit ? 3.4 : 2.4,
                life: ship.range / ship.projectileSpeed,
                color: ship.side === 'ally' ? '#9be7ff' : '#ff8b8b'
            });
        }

        ship.cooldownTimer = ship.cooldown * (0.9 + Math.random() * 0.2);
    };

    const updateWeapons = (ship, dt) => {
        ship.cooldownTimer = Math.max(0, ship.cooldownTimer - dt);
        if (!ship.target || !ship.target.alive) return;

        const dist = distance(ship.x, ship.y, ship.target.x, ship.target.y);
        if (dist > ship.range || ship.cooldownTimer > 0) return;

        const predicted = predictIntercept(ship, ship.target, ship.projectileSpeed);
        fireWeapon(ship, predicted.x, predicted.y);
    };

    /* -------------------------- IA y movimiento -------------------------- */

    const costsByRole = (ship, candidate) => {
        const dist = distance(ship.x, ship.y, candidate.x, candidate.y);
        let score = dist;

        if (ship.role === 'striker') score += (candidate.hp / candidate.maxHp) * 90;
        if (ship.role === 'support') score += candidate.role === 'striker' ? -70 : 0;
        if (ship.role === 'brawler') score += candidate.role === 'carga' ? -40 : 0;
        if (ship.target === candidate) score -= 70;

        return score;
    };

    const acquireTarget = (ship) => {
        const enemies = aliveShips(ship.side === 'ally' ? 'enemy' : 'ally');
        if (!enemies.length) {
            ship.target = null;
            return;
        }

        if (ship.target && ship.target.alive) {
            const dist = distance(ship.x, ship.y, ship.target.x, ship.target.y);
            if (dist < ship.targetRange * 1.6) return;
        }

        let best = null;
        let bestScore = Infinity;
        enemies.forEach((candidate) => {
            const score = costsByRole(ship, candidate);
            if (score < bestScore) {
                best = candidate;
                bestScore = score;
            }
        });
        ship.target = best;
    };

    const updateManualShip = (ship, dt) => {
        const turn = ship.turnRate * 1.25;
        if (keys.has('KeyA')) ship.angle -= turn * dt;
        if (keys.has('KeyD')) ship.angle += turn * dt;

        const thrust = ship.speed * 3.1;
        if (keys.has('KeyW')) {
            ship.vx += Math.cos(ship.angle) * thrust * dt;
            ship.vy += Math.sin(ship.angle) * thrust * dt;
        }
        if (keys.has('KeyS')) {
            ship.vx *= 0.975;
            ship.vy *= 0.975;
        }

        ship.vx *= 1 - Math.min(0.9, 0.55 * dt);
        ship.vy *= 1 - Math.min(0.9, 0.55 * dt);

        const maxSpeed = ship.speed * 1.3;
        const currentSpeed = Math.hypot(ship.vx, ship.vy);
        if (currentSpeed > maxSpeed) {
            ship.vx = (ship.vx / currentSpeed) * maxSpeed;
            ship.vy = (ship.vy / currentSpeed) * maxSpeed;
        }

        if (keys.has('Space') && ship.target && ship.target.alive) {
            const predicted = predictIntercept(ship, ship.target, ship.projectileSpeed);
            fireWeapon(ship, predicted.x, predicted.y, true);
        } else if (keys.has('Space')) {
            fireWeapon(ship, ship.x + Math.cos(ship.angle) * 260, ship.y + Math.sin(ship.angle) * 260, true);
        }
    };

    const updateAiShip = (ship, dt) => {
        let desiredVx = 0;
        let desiredVy = 0;

        if (ship.target && ship.target.alive) {
            const predicted = predictIntercept(ship, ship.target, ship.projectileSpeed);
            let dx = predicted.x - ship.x;
            let dy = predicted.y - ship.y;
            const predictedDist = Math.hypot(dx, dy) || 1;
            const nx = dx / predictedDist;
            const ny = dy / predictedDist;
            const realDist = distance(ship.x, ship.y, ship.target.x, ship.target.y);
            const optimum = ship.optimalRange;

            let radial = 0;
            if (realDist > optimum * 1.15) radial = 1;
            else if (realDist < optimum * 0.78) radial = -1;

            const orbitSign = ship.id % 2 === 0 ? 1 : -1;
            const orbitX = -ny * orbitSign;
            const orbitY = nx * orbitSign;
            const orbitWeight = radial === 0 ? 0.9 : 0.45;

            desiredVx = (nx * radial + orbitX * orbitWeight) * ship.speed;
            desiredVy = (ny * radial + orbitY * orbitWeight) * ship.speed;
        } else {
            desiredVx = (canvasW * 0.5 - ship.x) * 0.35;
            desiredVy = (canvasH * 0.5 - ship.y) * 0.35;
        }

        const separationRange = ship.radius * 4;
        ships.forEach((other) => {
            if (other === ship || !other.alive) return;
            const dx = ship.x - other.x;
            const dy = ship.y - other.y;
            const dist = Math.hypot(dx, dy) || 1;
            if (dist < separationRange) {
                const strength = (separationRange - dist) / separationRange;
                const weight = other.side === ship.side ? 1 : 0.65;
                desiredVx += (dx / dist) * ship.speed * strength * weight;
                desiredVy += (dy / dist) * ship.speed * strength * weight;
            }
        });

        const agility = clamp(2.1 + ship.turnRate * 0.9, 2.4, 7);
        const smoothing = Math.min(1, dt * agility);
        ship.vx += (desiredVx - ship.vx) * smoothing;
        ship.vy += (desiredVy - ship.vy) * smoothing;

        const currentSpeed = Math.hypot(ship.vx, ship.vy);
        if (currentSpeed > ship.speed) {
            ship.vx = (ship.vx / currentSpeed) * ship.speed;
            ship.vy = (ship.vy / currentSpeed) * ship.speed;
        }

        if (currentSpeed > 6) {
            const desiredAngle = Math.atan2(ship.vy, ship.vx);
            ship.angle = rotateTowards(ship.angle, desiredAngle, ship.turnRate * dt);
        }
    };

    const applyBounds = (ship) => {
        const margin = ship.radius + 8;
        if (ship.x < margin) {
            ship.x = margin;
            ship.vx = Math.abs(ship.vx) * 0.4;
        } else if (ship.x > canvasW - margin) {
            ship.x = canvasW - margin;
            ship.vx = -Math.abs(ship.vx) * 0.4;
        }
        if (ship.y < margin) {
            ship.y = margin;
            ship.vy = Math.abs(ship.vy) * 0.4;
        } else if (ship.y > canvasH - margin) {
            ship.y = canvasH - margin;
            ship.vy = -Math.abs(ship.vy) * 0.4;
        }
    };

    /* -------------------------- Efectos -------------------------- */

    const spawnHitParticles = (x, y, color, count = 6) => {
        for (let i = 0; i < count; i += 1) {
            const angle = Math.random() * TAU;
            const speed = 30 + Math.random() * 110;
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.3 + Math.random() * 0.35,
                maxLife: 0.65,
                size: 1 + Math.random() * 2.2,
                color
            });
        }
    };

    const spawnExplosion = (x, y, radius) => {
        const count = reducedMotion ? 10 : Math.round(18 + radius * 1.6);
        for (let i = 0; i < count; i += 1) {
            const angle = Math.random() * TAU;
            const speed = 40 + Math.random() * 190;
            const palette = ['#ffd089', '#ff8b5e', '#ff5b6b', '#fff2cc'];
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.5 + Math.random() * 0.7,
                maxLife: 1.2,
                size: 1.5 + Math.random() * 3.5,
                color: palette[Math.floor(Math.random() * palette.length)]
            });
        }
        shockwaves.push({ x, y, radius: radius * 0.5, maxRadius: radius * 4.2, life: 0.55, maxLife: 0.55 });
    };

    const addDamageText = (x, y, text, color) => {
        damageTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
    };

    const destroyShip = (ship) => {
        if (!ship.alive) return;
        ship.alive = false;
        ship.hp = 0;
        spawnExplosion(ship.x, ship.y, ship.radius);
        if (ship.side === 'ally') {
            addLog(`${ship.name} ha sido destruida.`, 'danger');
            if (selectedId === ship.id) {
                const next = aliveShips('ally')[0];
                selectedId = next ? next.id : null;
            }
        } else {
            addLog(`${ship.name} eliminada del campo de batalla.`, 'ok');
        }
    };

    const applyDamage = (target, projectile) => {
        let damage = projectile.damage;
        const hitX = projectile.x;
        const hitY = projectile.y;

        if (target.shield > 0) {
            const absorbed = Math.min(target.shield, damage);
            target.shield -= absorbed;
            damage -= absorbed;
            spawnHitParticles(hitX, hitY, '#8ad7ff', 5);
            addDamageText(hitX, hitY - 6, `-${Math.round(absorbed)}`, '#8ad7ff');

            if (target.shield <= 0 && !target.flags.shieldDown) {
                target.flags.shieldDown = true;
                addLog(`${target.name}: escudos colapsados.`, 'warn');
            }
        }

        if (damage > 0) {
            target.hp -= damage;
            spawnHitParticles(hitX, hitY, '#ffb36b', 4);
            addDamageText(hitX, hitY - 10, `${projectile.crit ? 'CRÍTICO ' : ''}-${Math.round(damage)}`, projectile.crit ? '#ff5b6b' : '#ffd089');

            const ratio = target.hp / target.maxHp;
            if (ratio > 0 && ratio < 0.3 && !target.flags.critical) {
                target.flags.critical = true;
                addLog(`${target.name}: casco en estado crítico.`, 'danger');
            }
        }

        if (target.hp <= 0) {
            if (projectile.owner && projectile.owner.side === 'ally' && projectile.owner.alive && target.side === 'enemy') {
                projectile.owner.kills += 1;
            }
            destroyShip(target);
        }
    };

    const updateProjectiles = (dt) => {
        for (let i = projectiles.length - 1; i >= 0; i -= 1) {
            const projectile = projectiles[i];
            projectile.x += projectile.vx * dt;
            projectile.y += projectile.vy * dt;
            projectile.life -= dt;

            if (projectile.life <= 0 || projectile.x < -40 || projectile.x > canvasW + 40 || projectile.y < -40 || projectile.y > canvasH + 40) {
                projectiles.splice(i, 1);
                continue;
            }

            let collided = false;
            for (const target of ships) {
                if (!target.alive || target.side === projectile.side) continue;
                if (distance(projectile.x, projectile.y, target.x, target.y) <= target.radius + projectile.radius) {
                    applyDamage(target, projectile);
                    collided = true;
                    break;
                }
            }
            if (collided) projectiles.splice(i, 1);
        }
    };

    const updateEffects = (dt) => {
        for (let i = particles.length - 1; i >= 0; i -= 1) {
            const particle = particles[i];
            particle.x += particle.vx * dt;
            particle.y += particle.vy * dt;
            particle.vx *= 0.97;
            particle.vy *= 0.97;
            particle.life -= dt;
            if (particle.life <= 0) particles.splice(i, 1);
        }

        for (let i = damageTexts.length - 1; i >= 0; i -= 1) {
            const text = damageTexts[i];
            text.y -= 34 * dt;
            text.life -= dt;
            if (text.life <= 0) damageTexts.splice(i, 1);
        }

        for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
            const wave = shockwaves[i];
            wave.life -= dt;
            wave.radius += (wave.maxRadius - wave.radius) * Math.min(1, dt * 6);
            if (wave.life <= 0) shockwaves.splice(i, 1);
        }
    };

    /* -------------------------- Fin de batalla -------------------------- */

    const determineLiveResult = () => {
        if (!aliveShips('enemy').length) return 'Victoria';
        if (!aliveShips('ally').length) return 'Derrota';
        return 'Retirada';
    };

    const finalizeBattle = (result, autoSave) => {
        if (battleEnded) return;
        battleEnded = true;
        running = false;
        paused = false;
        resultGlobal = result;
        keys.clear();

        const type = result === 'Victoria' ? 'ok' : result === 'Derrota' ? 'danger' : 'warn';
        addLog(`Batalla finalizada: ${result}.`, type);
        setStatus(`Batalla finalizada: ${result}. Generando reporte…`);
        setSync(result, result === 'Victoria');
        updateHud();

        if (autoSave) {
            autoSaveTimer = setTimeout(() => {
                autoSaveTimer = null;
                saveReport(true);
            }, 650);
        }
    };

    const buildPayload = () => ({
        resultado: resultGlobal || determineLiveResult(),
        naves: ships
            .filter((ship) => ship.side === 'ally' && ship.dbId)
            .map((ship) => ({
                idNave: ship.dbId,
                integridadFinal: clamp(Math.round((Math.max(0, ship.hp) / ship.maxHp) * 100), 0, 100),
                bajas: Math.max(0, Math.round(ship.kills)),
                nombre: ship.name
            }))
    });

    const openReport = (report) => {
        if (!reportDialog) return;
        lastReport = report;

        if (reportResult) reportResult.textContent = report.result;
        if (reportTime) reportTime.textContent = formatTime(report.time);
        if (reportDeployed) reportDeployed.textContent = String(report.deployed);
        if (reportUpdated) reportUpdated.textContent = String(report.updated);

        if (reportMaintenance) {
            reportMaintenance.innerHTML = '';
            if (!report.maintenance.length) {
                const li = document.createElement('li');
                li.className = 'is-empty';
                li.textContent = 'Ninguna nave requirió mantenimiento automático.';
                reportMaintenance.appendChild(li);
            } else {
                report.maintenance.forEach((item) => {
                    const li = document.createElement('li');
                    const name = document.createElement('span');
                    name.textContent = item.nombre || `Nave #${item.idNave}`;
                    const state = document.createElement('strong');
                    state.textContent = 'Mantenimiento';
                    li.append(name, state);
                    reportMaintenance.appendChild(li);
                });
            }
        }

        if (reportNote) {
            reportNote.textContent = report.maintenance.length
                ? 'Las naves con integridad inferior al 30% fueron enviadas automáticamente a Mantenimiento en MySQL.'
                : 'Todas las naves conservaron la integridad suficiente para seguir operativas.';
        }

        if (typeof reportDialog.showModal === 'function') {
            if (!reportDialog.open) reportDialog.showModal();
        } else {
            reportDialog.setAttribute('open', '');
        }
    };

    const saveReport = async (auto = false) => {
        if (reportSaved || reportSaving || !ships.length) return;

        reportSaving = true;
        if (btnFinish) btnFinish.disabled = true;
        setStatus('Guardando reporte de batalla en la base de datos…');

        try {
            const payload = buildPayload();
            const respuesta = await fetch(`${API}?url=api/naves/batalla`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-Token': csrf()
                },
                body: JSON.stringify(payload)
            });

            if (respuesta.status === 401) {
                window.location.href = `${API}?url=login/index`;
                return;
            }

            const datos = await respuesta.json().catch(() => ({ ok: false, error: 'Respuesta inválida del servidor.' }));
            if (!respuesta.ok || !datos.ok) {
                const detalle = datos.data?.errors ? Object.values(datos.data.errors).join(' ') : '';
                throw new Error(detalle || datos.error || 'No fue posible guardar el reporte.');
            }

            const data = datos.data || {};
            reportSaved = true;
            setStatus('Reporte guardado. Revise las naves enviadas a mantenimiento.');
            setSync('Reporte persistido', true);
            addLog(`Reporte guardado: ${data.actualizadas ?? payload.naves.length} nave(s) actualizadas.`, 'ok');

            openReport({
                result: payload.resultado,
                time: battleTime,
                deployed: payload.naves.length,
                updated: Number(data.actualizadas ?? payload.naves.length),
                maintenance: Array.isArray(data.enMantenimiento) ? data.enMantenimiento : []
            });
        } catch (error) {
            reportSaved = false;
            setSync('Error de sincronización', false);
            setStatus(error.message || 'Error al guardar el reporte de batalla.');
            addLog(error.message || 'Error al guardar el reporte de batalla.', 'danger');
            if (auto) addLog('Puede reintentar con "Finalizar y Guardar Reporte".', 'warn');
        } finally {
            reportSaving = false;
            updateControlLabels();
        }
    };

    /* -------------------------- Bucle principal -------------------------- */

    const update = (dt) => {
        ships.forEach((ship) => {
            if (!ship.alive) return;
            acquireTarget(ship);

            if (ship.side === 'ally' && manual && ship.id === selectedId) {
                updateManualShip(ship, dt);
            } else {
                updateAiShip(ship, dt);
            }

            ship.x += ship.vx * dt;
            ship.y += ship.vy * dt;
            applyBounds(ship);

            if (ship.shield < ship.maxShield) {
                ship.shield = Math.min(ship.maxShield, ship.shield + ship.regen * dt);
                if (ship.shield > 0) ship.flags.shieldDown = false;
            }

            updateWeapons(ship, dt);
        });

        updateProjectiles(dt);
        updateEffects(dt);

        if (!battleEnded) {
            if (!aliveShips('enemy').length) {
                finalizeBattle('Victoria', true);
            } else if (!aliveShips('ally').length) {
                finalizeBattle('Derrota', true);
            }
        }
    };

    /* -------------------------- Renderizado -------------------------- */

    const resizeCanvas = () => {
        if (!canvasWrap) return;
        const rect = canvasWrap.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) return;

        const prevW = canvasW;
        const prevH = canvasH;
        canvasW = rect.width;
        canvasH = rect.height;
        dpr = clamp(window.devicePixelRatio || 1, 1, 2);
        canvas.width = Math.round(canvasW * dpr);
        canvas.height = Math.round(canvasH * dpr);

        if (prevW > 2 && prevH > 2 && ships.length) {
            const sx = canvasW / prevW;
            const sy = canvasH / prevH;
            ships.forEach((ship) => {
                ship.x *= sx;
                ship.y *= sy;
            });
            projectiles.forEach((projectile) => {
                projectile.x *= sx;
                projectile.y *= sy;
            });
        }

        generateStars();
    };

    const generateStars = () => {
        const count = reducedMotion ? 70 : Math.round((canvasW * canvasH) / 7000);
        stars = Array.from({ length: count }, () => ({
            x: Math.random() * canvasW,
            y: Math.random() * canvasH,
            r: 0.4 + Math.random() * 1.4,
            alpha: 0.25 + Math.random() * 0.65,
            phase: Math.random() * TAU
        }));
    };

    const drawBackground = (time) => {
        const gradient = ctx.createRadialGradient(canvasW * 0.5, canvasH * 0.45, 20, canvasW * 0.5, canvasH * 0.45, Math.max(canvasW, canvasH) * 0.72);
        gradient.addColorStop(0, '#101e3e');
        gradient.addColorStop(0.55, '#091228');
        gradient.addColorStop(1, '#050815');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvasW, canvasH);

        ctx.save();
        stars.forEach((star) => {
            const twinkle = reducedMotion ? 1 : 0.7 + 0.3 * Math.sin(time * 1.7 + star.phase);
            ctx.globalAlpha = star.alpha * twinkle;
            ctx.fillStyle = '#cfe1ff';
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.r, 0, TAU);
            ctx.fill();
        });
        ctx.restore();

        const spacing = 56;
        ctx.save();
        ctx.strokeStyle = 'rgba(86, 124, 200, 0.10)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= canvasW; x += spacing) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvasH);
            ctx.stroke();
        }
        for (let y = 0; y <= canvasH; y += spacing) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvasW, y);
            ctx.stroke();
        }
        ctx.restore();

        const cx = canvasW / 2;
        const cy = canvasH / 2;
        const base = Math.min(canvasW, canvasH);
        ctx.save();
        ctx.strokeStyle = 'rgba(102, 217, 255, 0.14)';
        ctx.lineWidth = 1;
        [0.22, 0.34, 0.46].forEach((ratio) => {
            ctx.beginPath();
            ctx.arc(cx, cy, base * ratio, 0, TAU);
            ctx.stroke();
        });
        ctx.setLineDash([6, 10]);
        ctx.strokeStyle = 'rgba(79, 140, 255, 0.16)';
        ctx.beginPath();
        ctx.arc(cx, cy, base * 0.38, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(102, 217, 255, 0.10)';
        ctx.beginPath();
        ctx.moveTo(cx - base * 0.48, cy);
        ctx.lineTo(cx + base * 0.48, cy);
        ctx.moveTo(cx, cy - base * 0.48);
        ctx.lineTo(cx, cy + base * 0.48);
        ctx.stroke();
        ctx.restore();
    };

    const drawProjectiles = () => {
        ctx.save();
        projectiles.forEach((projectile) => {
            const tailX = projectile.x - projectile.vx * 0.022;
            const tailY = projectile.y - projectile.vy * 0.022;
            ctx.globalAlpha = 0.85;
            ctx.strokeStyle = projectile.color;
            ctx.lineWidth = projectile.crit ? 3 : 2;
            ctx.beginPath();
            ctx.moveTo(projectile.x, projectile.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();

            ctx.globalAlpha = 1;
            ctx.fillStyle = projectile.color;
            ctx.beginPath();
            ctx.arc(projectile.x, projectile.y, projectile.radius, 0, TAU);
            ctx.fill();
        });
        ctx.restore();
    };

    const drawEngineTrail = (ship, time) => {
        const velocity = Math.hypot(ship.vx, ship.vy);
        const thrust = clamp(velocity / Math.max(1, ship.speed), 0, 1.3);
        const flicker = reducedMotion ? 1 : 0.82 + Math.sin(time * 24 + ship.id) * 0.18;
        const length = ship.radius * (0.7 + thrust * 1.1) * flicker;
        const width = ship.radius * 0.42;

        const gradient = ctx.createLinearGradient(-ship.radius * 0.8, 0, -ship.radius - length, 0);
        gradient.addColorStop(0, 'rgba(150, 220, 255, 0.85)');
        gradient.addColorStop(0.45, ship.side === 'ally' ? 'rgba(102, 217, 255, 0.55)' : 'rgba(255, 120, 130, 0.55)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.beginPath();
        ctx.moveTo(-ship.radius * 0.8, -width);
        ctx.lineTo(-ship.radius - length, 0);
        ctx.lineTo(-ship.radius * 0.8, width);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
    };

    const drawShipShape = (ship) => {
        const r = ship.radius;
        ctx.lineJoin = 'round';

        if (ship.arch.key === 'combate') {
            ctx.beginPath();
            ctx.moveTo(r * 1.25, 0);
            ctx.lineTo(-r * 0.55, r * 0.78);
            ctx.lineTo(-r * 0.25, 0);
            ctx.lineTo(-r * 0.55, -r * 0.78);
            ctx.closePath();
            ctx.fillStyle = 'rgba(12, 21, 40, 0.95)';
            ctx.fill();
            ctx.strokeStyle = ship.color;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(r * 0.6, 0);
            ctx.lineTo(-r * 0.1, r * 0.32);
            ctx.lineTo(-r * 0.1, -r * 0.32);
            ctx.closePath();
            ctx.fillStyle = ship.accent;
            ctx.globalAlpha = 0.85;
            ctx.fill();
            ctx.globalAlpha = 1;
        } else if (ship.arch.key === 'exploradora') {
            ctx.beginPath();
            ctx.moveTo(r * 1.4, 0);
            ctx.lineTo(0, r * 0.55);
            ctx.lineTo(-r * 0.85, r * 0.2);
            ctx.lineTo(-r * 0.55, 0);
            ctx.lineTo(-r * 0.85, -r * 0.2);
            ctx.lineTo(0, -r * 0.55);
            ctx.closePath();
            ctx.fillStyle = 'rgba(10, 20, 38, 0.95)';
            ctx.fill();
            ctx.strokeStyle = ship.color;
            ctx.lineWidth = 1.8;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(r * 0.7, 0);
            ctx.lineTo(-r * 0.1, r * 0.2);
            ctx.lineTo(-r * 0.1, -r * 0.2);
            ctx.closePath();
            ctx.fillStyle = ship.accent;
            ctx.globalAlpha = 0.9;
            ctx.fill();
            ctx.globalAlpha = 1;
        } else {
            ctx.beginPath();
            ctx.moveTo(r * 0.95, 0);
            ctx.lineTo(r * 0.45, r * 0.82);
            ctx.lineTo(-r * 0.8, r * 0.7);
            ctx.lineTo(-r * 1.05, 0);
            ctx.lineTo(-r * 0.8, -r * 0.7);
            ctx.lineTo(r * 0.45, -r * 0.82);
            ctx.closePath();
            ctx.fillStyle = 'rgba(12, 24, 34, 0.95)';
            ctx.fill();
            ctx.strokeStyle = ship.color;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.strokeStyle = 'rgba(221, 255, 209, 0.65)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-r * 0.6, -r * 0.42);
            ctx.lineTo(r * 0.35, -r * 0.42);
            ctx.moveTo(-r * 0.6, r * 0.42);
            ctx.lineTo(r * 0.35, r * 0.42);
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(r * 0.18, 0, r * 0.16, 0, TAU);
        ctx.fillStyle = ship.accent;
        ctx.fill();
    };

    const drawShipBars = (ship) => {
        const width = ship.radius * 2.5;
        const x = -width / 2;
        const y = -ship.radius - 15;
        const hpRatio = clamp(ship.hp / ship.maxHp, 0, 1);
        const shieldRatio = clamp(ship.shield / ship.maxShield, 0, 1);
        const hpColor = hpRatio > 0.6 ? '#26c281' : hpRatio > 0.3 ? '#f0a132' : '#ef5b6b';

        ctx.fillStyle = 'rgba(5, 9, 18, 0.72)';
        ctx.fillRect(x - 1, y - 1, width + 2, 7);
        ctx.fillStyle = 'rgba(102, 217, 255, 0.85)';
        ctx.fillRect(x, y, width * shieldRatio, 2.5);
        ctx.fillStyle = hpColor;
        ctx.fillRect(x, y + 4, width * hpRatio, 2.5);
    };

    const drawShip = (ship, time) => {
        if (!ship.alive) return;
        ctx.save();
        ctx.translate(ship.x, ship.y);

        const selected = ship.side === 'ally' && ship.id === selectedId;
        if (selected) {
            ctx.save();
            ctx.rotate(time * 0.9);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([5, 6]);
            ctx.beginPath();
            ctx.arc(0, 0, ship.radius + 11, 0, TAU);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        ctx.rotate(ship.angle);
        drawEngineTrail(ship, time);
        drawShipShape(ship);

        if (ship.shield > 0) {
            const shieldRatio = ship.shield / ship.maxShield;
            ctx.beginPath();
            ctx.arc(0, 0, ship.radius + 6, 0, TAU);
            ctx.strokeStyle = `rgba(102, 217, 255, ${0.12 + shieldRatio * 0.35})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }

        ctx.restore();

        ctx.save();
        ctx.translate(ship.x, ship.y);
        drawShipBars(ship);
        ctx.restore();

        if (selected) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(ship.name, ship.x, ship.y + ship.radius + 24);
            ctx.restore();
        }
    };

    const drawEffects = () => {
        ctx.save();
        shockwaves.forEach((wave) => {
            const alpha = clamp(wave.life / wave.maxLife, 0, 1);
            ctx.globalAlpha = alpha * 0.6;
            ctx.strokeStyle = '#ffd089';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(wave.x, wave.y, wave.radius, 0, TAU);
            ctx.stroke();
        });

        particles.forEach((particle) => {
            const alpha = clamp(particle.life / particle.maxLife, 0, 1);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = particle.color;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size * (0.4 + alpha * 0.6), 0, TAU);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        damageTexts.forEach((text) => {
            const alpha = clamp(text.life / text.maxLife, 0, 1);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = text.color;
            ctx.font = 'bold 12px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(text.text, text.x, text.y);
        });
        ctx.restore();
    };

    const render = (time) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, canvasW, canvasH);
        drawBackground(time);
        drawProjectiles();
        ships.forEach((ship) => drawShip(ship, time));
        drawEffects();
    };

    const frame = (timestamp) => {
        if (!lastFrame) lastFrame = timestamp;
        const dtReal = Math.min((timestamp - lastFrame) / 1000, 0.05);
        lastFrame = timestamp;

        if (running && !paused) {
            const dt = dtReal * speed;
            battleTime += dt;
            update(dt);
        }

        render(timestamp / 1000);
        updateHud();
        requestAnimationFrame(frame);
    };

    /* -------------------------- Interacción -------------------------- */

    const toWorld = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        return {
            x: (clientX - rect.left) * (canvasW / rect.width),
            y: (clientY - rect.top) * (canvasH / rect.height)
        };
    };

    canvas.addEventListener('pointerdown', (event) => {
        if (!running || paused || battleEnded) return;
        const point = toWorld(event.clientX, event.clientY);
        const clickedAlly = aliveShips('ally')
            .filter((ship) => distance(point.x, point.y, ship.x, ship.y) <= ship.radius + 12)
            .sort((a, b) => distance(point.x, point.y, a.x, a.y) - distance(point.x, point.y, b.x, b.y))[0];

        if (clickedAlly) {
            selectedId = clickedAlly.id;
            updateSelectedHud();
            addLog(`Nave seleccionada: ${clickedAlly.name}.`, 'info');
            return;
        }

        if (manual) {
            const ship = getShip(selectedId);
            if (ship && ship.alive) {
                fireWeapon(ship, point.x, point.y, true);
            }
        }
    });

    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    window.addEventListener('keydown', (event) => {
        const code = event.code;
        if (code === 'Space' && running && manual && selectedId) {
            event.preventDefault();
        }
        if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' || code === 'Space') {
            if (running && manual && selectedId) keys.add(code);
        }
    });

    window.addEventListener('keyup', (event) => {
        keys.delete(event.code);
    });

    window.addEventListener('blur', () => keys.clear());

    if (btnStart) {
        btnStart.addEventListener('click', async () => {
            if (running && !battleEnded) return;
            if (battleEnded && !reportSaved) {
                const descartar = window.confirm('Hay un reporte de batalla sin guardar. ¿Desea descartarlo e iniciar una nueva simulación?');
                if (!descartar) return;
            }
            if (reportSaved) {
                await cargarHangar();
            }
            const started = buildBattle();
            if (started) {
                setSync('Batalla en curso', true);
                updateControlLabels();
            }
        });
    }

    if (btnPause) {
        btnPause.addEventListener('click', () => {
            if (!running || battleEnded) return;
            paused = !paused;
            addLog(paused ? 'Simulación pausada.' : 'Simulación reanudada.', 'info');
            setStatus(paused ? 'Simulación en pausa.' : 'Simulación en curso.');
            updateControlLabels();
        });
    }

    if (btnSpeed) {
        btnSpeed.addEventListener('click', () => {
            if (!running || battleEnded) return;
            speed = speed === 1 ? 2 : 1;
            addLog(`Velocidad de simulación: ${speed}x.`, 'info');
            updateControlLabels();
        });
    }

    if (btnAutopilot) {
        btnAutopilot.addEventListener('click', () => {
            if (!running || battleEnded) return;
            manual = !manual;
            if (manual) {
                const ship = getShip(selectedId);
                if (!ship || !ship.alive) {
                    const next = aliveShips('ally')[0];
                    selectedId = next ? next.id : null;
                }
                addLog('Control manual activado. Use W/A/S/D y Espacio.', 'info');
                setStatus('Piloto manual: W/A/S/D para moverse, Espacio para disparar.');
            } else {
                addLog('Piloto automático activado.', 'info');
                setStatus('Piloto automático al mando de la flota.');
            }
            updateControlLabels();
            updateSelectedHud();
        });
    }

    if (btnFinish) {
        btnFinish.addEventListener('click', () => {
            if (!ships.length) return;
            if (reportSaved) {
                if (lastReport) openReport(lastReport);
                return;
            }

            const confirmado = window.confirm('¿Finalizar la simulación y guardar el reporte en la base de datos?');
            if (!confirmado) return;

            if (!battleEnded) {
                finalizeBattle(determineLiveResult(), false);
            }
            saveReport(false);
        });
    }

    if (btnCloseReport) {
        btnCloseReport.addEventListener('click', () => {
            if (typeof reportDialog?.close === 'function') reportDialog.close();
            else reportDialog?.removeAttribute('open');
        });
    }

    if (btnRestart) {
        btnRestart.addEventListener('click', async () => {
            if (typeof reportDialog?.close === 'function') reportDialog.close();
            else reportDialog?.removeAttribute('open');
            resetSimulation();
            btnStart?.focus();
            await cargarHangar();
        });
    }

    if (reportDialog) {
        reportDialog.addEventListener('click', (event) => {
            if (event.target === reportDialog) {
                if (typeof reportDialog.close === 'function') reportDialog.close();
                else reportDialog.removeAttribute('open');
            }
        });
    }

    const actualizarScenarioInfo = () => {
        if (!scenarioInfo || !scenarioSelect) return;
        const scenario = SCENARIOS[scenarioSelect.value] || SCENARIOS.patrulla;
        scenarioInfo.textContent = `${scenario.description} Enemigos: ${scenario.enemies.length}.`;
    };

    if (scenarioSelect) {
        scenarioSelect.addEventListener('change', actualizarScenarioInfo);
    }

    if ('ResizeObserver' in window && canvasWrap) {
        const observer = new ResizeObserver(() => resizeCanvas());
        observer.observe(canvasWrap);
    } else {
        window.addEventListener('resize', resizeCanvas);
    }

    /* -------------------------- Arranque -------------------------- */

    actualizarScenarioInfo();
    resizeCanvas();
    updateControlLabels();
    updateHud();
    cargarHangar();
    requestAnimationFrame(frame);
})();
