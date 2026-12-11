/**
 * Asignación de misión: validación en tiempo real, CSRF, manejo 409/422 y redirección.
 */
(() => {
    'use strict';

    const API = document.body.dataset.apiBase || '';
    const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';

    const form = document.getElementById('formMision');
    const select = document.getElementById('nave');
    const piloto = document.getElementById('piloto');
    const destino = document.getElementById('destino');
    const fecha = document.getElementById('fecha');
    const btn = document.getElementById('btnAsignar');
    const mensaje = document.getElementById('mensaje');

    const escapar = (valor) => {
        const div = document.createElement('div');
        div.textContent = valor ?? '';
        return div.innerHTML;
    };

    const mostrarMensaje = (texto, tipo = 'error') => {
        if (!texto) {
            mensaje.hidden = true;
            mensaje.textContent = '';
            mensaje.className = 'alerta';
            return;
        }
        mensaje.hidden = false;
        mensaje.textContent = texto;
        mensaje.className = 'alerta alerta--' + tipo;
    };

    const setError = (campo, texto) => {
        const nodo = document.querySelector(`[data-error="${campo}"]`);
        if (nodo) nodo.textContent = texto || '';
        const input = document.getElementById(campo);
        if (input) input.classList.toggle('invalido', Boolean(texto));
    };

    const limpiarErrores = () => {
        ['nave', 'piloto', 'destino'].forEach((campo) => setError(campo, ''));
    };

    const formatearFechaActual = () => new Date().toLocaleString('es-CR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    });

    const tickReloj = () => { fecha.value = formatearFechaActual(); };
    tickReloj();
    setInterval(tickReloj, 1000);

    const apiFetch = async (url, options = {}) => {
        const respuesta = await fetch(url, options);
        if (respuesta.status === 401) {
            window.location.href = `${API}?url=login/index`;
            return null;
        }
        const datos = await respuesta.json().catch(() => ({ ok: false, error: 'Respuesta inválida del servidor.', data: null }));
        return { respuesta, datos };
    };

    const validarNave = () => {
        if (!select.value) {
            setError('nave', 'Debe seleccionar una nave.');
            return false;
        }
        setError('nave', '');
        return true;
    };

    const validarPiloto = () => {
        const valor = piloto.value.trim();
        if (valor === '') {
            setError('piloto', 'El piloto es obligatorio.');
            return false;
        }
        if (valor.length > 50) {
            setError('piloto', 'Máximo 50 caracteres.');
            return false;
        }
        setError('piloto', '');
        return true;
    };

    const validarDestino = () => {
        const valor = destino.value.trim();
        if (valor === '') {
            setError('destino', 'El destino es obligatorio.');
            return false;
        }
        if (valor.length > 50) {
            setError('destino', 'Máximo 50 caracteres.');
            return false;
        }
        setError('destino', '');
        return true;
    };

    select.addEventListener('change', validarNave);
    piloto.addEventListener('input', validarPiloto);
    piloto.addEventListener('blur', validarPiloto);
    destino.addEventListener('input', validarDestino);
    destino.addEventListener('blur', validarDestino);

    const cargarNaves = async () => {
        try {
            const result = await apiFetch(`${API}?url=api/naves/disponibles`, {
                headers: { 'Accept': 'application/json' }
            });
            if (!result) return;
            const { respuesta, datos } = result;
            if (!respuesta.ok || !datos.ok) {
                throw new Error(datos.error || 'No fue posible cargar las naves.');
            }

            const naves = datos.data?.naves || [];
            if (naves.length === 0) {
                select.innerHTML = '<option value="">No hay naves disponibles</option>';
                select.disabled = true;
                btn.disabled = true;
                mostrarMensaje('No hay naves disponibles para asignar misión.', 'info');
                return;
            }

            select.innerHTML = '<option value="">Seleccione una nave…</option>' +
                naves.map((nave) =>
                    `<option value="${escapar(String(nave.IDNAVE))}">` +
                    `${escapar(nave.NOMBRENAVE)} · ${escapar(nave.MODELO)} · cap. ${escapar(String(nave.CAPACIDAD))}` +
                    '</option>'
                ).join('');
            select.disabled = false;
            btn.disabled = false;
        } catch (error) {
            mostrarMensaje(error.message || 'Error al cargar naves.', 'error');
            select.innerHTML = '<option value="">Error al cargar naves</option>';
            select.disabled = true;
            btn.disabled = true;
        }
    };

    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        mostrarMensaje('');
        limpiarErrores();

        const naveOk = validarNave();
        const pilotoOk = validarPiloto();
        const destinoOk = validarDestino();
        if (!naveOk || !pilotoOk || !destinoOk) {
            mostrarMensaje('Revise los campos marcados en rojo.', 'error');
            return;
        }

        const nombreNave = select.options[select.selectedIndex]?.textContent || 'Nave seleccionada';
        const confirmado = window.confirm(
            `¿Confirma asignar la misión?\n\nNave: ${nombreNave}\nPiloto: ${piloto.value.trim()}\nDestino: ${destino.value.trim()}`
        );
        if (!confirmado) return;

        btn.disabled = true;
        btn.textContent = 'Asignando…';

        try {
            const result = await apiFetch(`${API}?url=api/naves/mision`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-Token': csrf()
                },
                body: JSON.stringify({
                    idNave: Number(select.value),
                    piloto: piloto.value.trim(),
                    destino: destino.value.trim()
                })
            });
            if (!result) return;

            const { respuesta, datos } = result;
            if (!respuesta.ok || !datos.ok) {
                const errs = datos.data?.errors || {};
                Object.entries(errs).forEach(([campo, texto]) => {
                    const key = campo === 'idNave' ? 'nave' : campo;
                    setError(key, String(texto));
                });

                // Conflicto de concurrencia: refrescar lista de disponibles
                if (respuesta.status === 409) {
                    mostrarMensaje(datos.error || 'La nave ya no está disponible.', 'error');
                    await cargarNaves();
                    btn.disabled = false;
                    btn.textContent = 'Asignar misión';
                    return;
                }

                throw new Error(datos.error || 'No fue posible asignar la misión.');
            }

            mostrarMensaje(datos.data?.message || 'Misión asignada correctamente.', 'ok');
            window.location.href = datos.data?.redirect || `${API}?url=naves/consulta`;
        } catch (error) {
            mostrarMensaje(error.message || 'Error al asignar la misión.', 'error');
            btn.disabled = false;
            btn.textContent = 'Asignar misión';
        }
    });

    cargarNaves();
})();
