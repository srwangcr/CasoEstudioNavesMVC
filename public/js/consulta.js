/**
 * Consulta de naves: filtros, búsqueda con debounce, acciones por estado y alta de naves.
 */
(() => {
    'use strict';

    const API = document.body.dataset.apiBase || '';
    const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';

    const filtroEstado = document.getElementById('filtroEstado');
    const filtroNombre = document.getElementById('filtroNombre');
    const btnLimpiar = document.getElementById('btnLimpiar');
    const tabla = document.getElementById('tablaNaves');
    const contador = document.getElementById('contador');
    const mensaje = document.getElementById('mensaje');

    const modal = document.getElementById('modalRegistro');
    const btnAbrirRegistro = document.getElementById('btnAbrirRegistro');
    const btnCerrarRegistro = document.getElementById('btnCerrarRegistro');
    const btnCancelarRegistro = document.getElementById('btnCancelarRegistro');
    const formRegistro = document.getElementById('formRegistroNave');
    const mensajeModal = document.getElementById('mensajeModal');
    const btnRegistrar = document.getElementById('btnRegistrarNave');

    let temporizador = null;
    let cargando = false;

    const escapar = (valor) => {
        const div = document.createElement('div');
        div.textContent = valor ?? '';
        return div.innerHTML;
    };

    const claseEstado = (estado) => {
        switch (estado) {
            case 'Disponible': return 'badge badge--ok';
            case 'En misión': return 'badge badge--mision';
            case 'Mantenimiento': return 'badge badge--alerta';
            default: return 'badge';
        }
    };

    const formatearFecha = (valor) => {
        if (!valor) return '—';
        const fecha = new Date(String(valor).replace(' ', 'T'));
        if (Number.isNaN(fecha.getTime())) return String(valor);
        return fecha.toLocaleString('es-CR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    const mostrarMensaje = (nodo, texto, tipo = 'error') => {
        if (!nodo) return;
        if (!texto) {
            nodo.hidden = true;
            nodo.textContent = '';
            nodo.className = 'alerta';
            return;
        }
        nodo.hidden = false;
        nodo.textContent = texto;
        nodo.className = 'alerta alerta--' + tipo;
    };

    const setError = (form, campo, texto) => {
        const nodo = form.querySelector(`[data-error="${campo}"]`);
        if (nodo) nodo.textContent = texto || '';
        const input = form.querySelector(`[name="${campo}"], #reg${campo.charAt(0).toUpperCase() + campo.slice(1)}`);
        if (input) input.classList.toggle('invalido', Boolean(texto));
    };

    const limpiarErrores = (form) => {
        form.querySelectorAll('[data-error]').forEach((n) => { n.textContent = ''; });
        form.querySelectorAll('.invalido').forEach((n) => n.classList.remove('invalido'));
    };

    const apiFetch = async (url, options = {}) => {
        const respuesta = await fetch(url, options);
        if (respuesta.status === 401) {
            window.location.href = `${API}?url=login/index`;
            return null;
        }
        const datos = await respuesta.json().catch(() => ({ ok: false, error: 'Respuesta inválida del servidor.', data: null }));
        return { respuesta, datos };
    };

    const construirUrl = () => {
        const params = new URLSearchParams({
            url: 'api/naves/listar',
            estado: filtroEstado.value,
            nombre: filtroNombre.value.trim()
        });
        return `${API}?${params.toString()}`;
    };

    const accionesHtml = (nave) => {
        const id = Number(nave.IDNAVE);
        const nombre = escapar(nave.NOMBRENAVE);
        if (nave.ESTADO === 'En misión') {
            return `<button type="button" class="btn btn--xs btn--ok" data-action="finalizar_mision" data-id="${id}" data-nombre="${nombre}">Finalizar misión</button>`;
        }
        if (nave.ESTADO === 'Disponible') {
            return `<button type="button" class="btn btn--xs btn--warn" data-action="enviar_mantenimiento" data-id="${id}" data-nombre="${nombre}">Mantenimiento</button>`;
        }
        if (nave.ESTADO === 'Mantenimiento') {
            return `<button type="button" class="btn btn--xs btn--primary" data-action="habilitar_nave" data-id="${id}" data-nombre="${nombre}">Dar de alta</button>`;
        }
        return '<span class="texto-suave">—</span>';
    };

    const renderNaves = (naves) => {
        if (!Array.isArray(naves) || naves.length === 0) {
            tabla.innerHTML = '<tr><td colspan="8" class="tabla__vacio">No se encontraron naves con los filtros aplicados.</td></tr>';
            contador.textContent = '0 naves';
            return;
        }

        tabla.innerHTML = naves.map((nave) => {
            const estado = escapar(nave.ESTADO);
            return `
                <tr data-id="${escapar(String(nave.IDNAVE))}">
                    <td class="celda-nave">${escapar(nave.NOMBRENAVE)}</td>
                    <td>${escapar(nave.MODELO)}</td>
                    <td class="num">${escapar(String(nave.CAPACIDAD))}</td>
                    <td><span class="${claseEstado(nave.ESTADO)}">${estado}</span></td>
                    <td>${nave.PILOTOASIGNADO ? escapar(nave.PILOTOASIGNADO) : '—'}</td>
                    <td>${nave.DESTINO ? escapar(nave.DESTINO) : '—'}</td>
                    <td>${formatearFecha(nave.FECHASALIDA)}</td>
                    <td class="acciones-tabla">${accionesHtml(nave)}</td>
                </tr>`;
        }).join('');

        contador.textContent = `${naves.length} nave${naves.length === 1 ? '' : 's'}`;
    };

    const cargarNaves = async () => {
        mostrarMensaje(mensaje, '');
        cargando = true;
        try {
            const result = await apiFetch(construirUrl(), { headers: { 'Accept': 'application/json' } });
            if (!result) return;
            const { respuesta, datos } = result;
            if (!respuesta.ok || !datos.ok) {
                throw new Error(datos.error || 'No fue posible cargar las naves.');
            }
            renderNaves(datos.data?.naves || []);
        } catch (error) {
            mostrarMensaje(mensaje, error.message || 'Error al cargar las naves.', 'error');
            tabla.innerHTML = '<tr><td colspan="8" class="tabla__vacio">Error al cargar las naves.</td></tr>';
            contador.textContent = '';
        } finally {
            cargando = false;
        }
    };

    const confirmarAccion = (accion, nombre) => {
        const textos = {
            finalizar_mision: `¿Finalizar misión de "${nombre}"? La nave volverá a Disponible y se limpiarán piloto/destino.`,
            enviar_mantenimiento: `¿Enviar "${nombre}" a mantenimiento?`,
            habilitar_nave: `¿Dar de alta "${nombre}"? La nave quedará Disponible.`
        };
        return window.confirm(textos[accion] || '¿Confirmar acción?');
    };

    const ejecutarAccion = async (boton) => {
        const accion = boton.dataset.action;
        const idNave = Number(boton.dataset.id);
        const nombre = boton.dataset.nombre || 'la nave';
        if (!accion || !idNave) return;
        if (!confirmarAccion(accion, nombre)) return;

        boton.disabled = true;
        mostrarMensaje(mensaje, '');
        try {
            const result = await apiFetch(`${API}?url=api/naves/estado`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-Token': csrf()
                },
                body: JSON.stringify({ idNave, accion })
            });
            if (!result) return;
            const { respuesta, datos } = result;
            if (!respuesta.ok || !datos.ok) {
                throw new Error(datos.error || 'No fue posible actualizar el estado.');
            }
            mostrarMensaje(mensaje, datos.data?.message || 'Estado actualizado.', 'ok');
            await cargarNaves();
        } catch (error) {
            mostrarMensaje(mensaje, error.message || 'Error al actualizar.', 'error');
            boton.disabled = false;
        }
    };

    tabla.addEventListener('click', (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;
        const boton = target.closest('button[data-action]');
        if (boton instanceof HTMLButtonElement) {
            ejecutarAccion(boton);
        }
    });

    // Filtros
    filtroEstado.addEventListener('change', cargarNaves);

    filtroNombre.addEventListener('input', () => {
        const valor = filtroNombre.value.trim();
        if (valor.length > 50) {
            mostrarMensaje(mensaje, 'La búsqueda no puede superar los 50 caracteres.', 'error');
            return;
        }
        mostrarMensaje(mensaje, '');
        clearTimeout(temporizador);
        temporizador = setTimeout(cargarNaves, 300);
    });

    btnLimpiar.addEventListener('click', () => {
        filtroEstado.value = '';
        filtroNombre.value = '';
        cargarNaves();
    });

    // Soporte para prefiltrar desde la paleta (?estado=...&nombre=...)
    const params = new URLSearchParams(window.location.search);
    const estadoInicial = params.get('estado') || '';
    const nombreInicial = params.get('nombre') || '';
    if (estadoInicial) filtroEstado.value = estadoInicial;
    if (nombreInicial) filtroNombre.value = nombreInicial;

    // Modal registro
    const abrirModal = () => {
        mostrarMensaje(mensajeModal, '');
        limpiarErrores(formRegistro);
        formRegistro.reset();
        if (typeof modal.showModal === 'function') modal.showModal();
        else modal.setAttribute('open', '');
        document.getElementById('regNombre')?.focus();
    };

    const cerrarModal = () => {
        if (typeof modal.close === 'function') modal.close();
        else modal.removeAttribute('open');
    };

    btnAbrirRegistro?.addEventListener('click', abrirModal);
    btnCerrarRegistro?.addEventListener('click', cerrarModal);
    btnCancelarRegistro?.addEventListener('click', cerrarModal);
    modal?.addEventListener('click', (e) => {
        if (e.target === modal) cerrarModal();
    });

    // Validación registro
    const campo = (id) => document.getElementById(id);

    const validarNombre = () => {
        const v = campo('regNombre').value.trim();
        if (!v) return setError(formRegistro, 'nombre', 'El nombre es obligatorio.'), false;
        if (v.length > 50) return setError(formRegistro, 'nombre', 'Máximo 50 caracteres.'), false;
        setError(formRegistro, 'nombre', ''); return true;
    };
    const validarModelo = () => {
        const v = campo('regModelo').value.trim();
        if (!v) return setError(formRegistro, 'modelo', 'El modelo es obligatorio.'), false;
        if (v.length > 50) return setError(formRegistro, 'modelo', 'Máximo 50 caracteres.'), false;
        setError(formRegistro, 'modelo', ''); return true;
    };
    const validarCapacidad = () => {
        const raw = campo('regCapacidad').value.trim();
        const n = Number(raw);
        if (!raw || !Number.isInteger(n) || n <= 0) return setError(formRegistro, 'capacidad', 'Ingrese un entero mayor a cero.'), false;
        if (n > 9999) return setError(formRegistro, 'capacidad', 'Capacidad máxima: 9999.'), false;
        setError(formRegistro, 'capacidad', ''); return true;
    };

    campo('regNombre')?.addEventListener('input', validarNombre);
    campo('regNombre')?.addEventListener('blur', validarNombre);
    campo('regModelo')?.addEventListener('input', validarModelo);
    campo('regModelo')?.addEventListener('blur', validarModelo);
    campo('regCapacidad')?.addEventListener('input', validarCapacidad);
    campo('regCapacidad')?.addEventListener('blur', validarCapacidad);

    formRegistro?.addEventListener('submit', async (e) => {
        e.preventDefault();
        mostrarMensaje(mensajeModal, '');
        const ok = [validarNombre(), validarModelo(), validarCapacidad()].every(Boolean);
        if (!ok) {
            mostrarMensaje(mensajeModal, 'Revise los campos marcados.', 'error');
            return;
        }

        btnRegistrar.disabled = true;
        btnRegistrar.textContent = 'Registrando...';
        try {
            const payload = {
                nombre: campo('regNombre').value.trim(),
                modelo: campo('regModelo').value.trim(),
                capacidad: Number(campo('regCapacidad').value)
            };
            const result = await apiFetch(`${API}?url=api/naves/crear`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-Token': csrf()
                },
                body: JSON.stringify(payload)
            });
            if (!result) return;
            const { respuesta, datos } = result;
            if (!respuesta.ok || !datos.ok) {
                const errs = datos.data?.errors || {};
                Object.entries(errs).forEach(([k, v]) => setError(formRegistro, k, String(v)));
                throw new Error(datos.error || 'No fue posible registrar la nave.');
            }
            cerrarModal();
            mostrarMensaje(mensaje, datos.data?.message || 'Nave registrada correctamente.', 'ok');
            await cargarNaves();
        } catch (error) {
            mostrarMensaje(mensajeModal, error.message || 'Error al registrar.', 'error');
        } finally {
            btnRegistrar.disabled = false;
            btnRegistrar.textContent = 'Registrar nave';
        }
    });

    // Recarga al volver de la paleta con filtros en query
    window.addEventListener('pageshow', () => { if (!cargando) cargarNaves(); });

    cargarNaves();
})();
