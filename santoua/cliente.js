(function () {
  'use strict';

  const S = window.Santoua;
  const { $, $$, html, icono } = S;
  const buscar = $('#buscar');
  const alergeno = $('#alergeno');
  const etiqueta = $('#etiqueta');
  const platos = $('#platos');
  const carrito = new Map();
  const pedido = $('#pedido');
  const formPedido = $('#form-pedido');
  const pedidoResultado = $('#pedido-resultado');
  const avisosPublico = $('#avisos-publico');
  const avisar = S.avisos(avisosPublico, $('#anuncio-publico'));
  const nombrePedido = $('#nombre-pedido');
  let categoria = 'Todas';
  let registrandoPedido = false;
  let versionCarrito = 0;
  let pedidoConfirmado = null;

  function opcionesCarta(campo, campoDatos) {
    const valores = [...new Set(S.carta.flatMap(plato => plato[campoDatos]))].sort((a, b) => a.localeCompare(b, 'es'));
    valores.forEach(valor => campo.add(new Option(valor, valor)));
  }

  function renderCarta() {
    const terminos = S.normalizar(buscar.value).trim().split(/\s+/).filter(Boolean);
    const filtrados = S.carta.filter(plato => {
      const contenido = S.normalizar([plato.nombre, plato.texto, plato.categoria, ...plato.alergenos, ...plato.tags].join(' '));
      return (categoria === 'Todas' || plato.categoria === categoria)
        && (!alergeno.value || !plato.alergenos.includes(alergeno.value))
        && (!etiqueta.value || plato.tags.includes(etiqueta.value))
        && terminos.every(termino => contenido.includes(termino));
    });
    $('#total-platos').textContent = `${filtrados.length} ${filtrados.length === 1 ? 'resultado' : 'resultados'}`;
    $('#limpiar-filtros').hidden = !terminos.length && !alergeno.value && !etiqueta.value && categoria === 'Todas';
    platos.innerHTML = filtrados.length ? filtrados.map(plato => `
      <article class="plato">
        <h3>${html(plato.nombre)}${plato.precio ? ` <span class="plato-precio">$${plato.precio}</span>` : ''}</h3>
        <p class="plato-descripcion">${html(plato.texto)}</p>
        <p class="plato-meta"><span><strong>${html(plato.categoria)}</strong>${plato.tags.length ? ` · ${html(plato.tags.join(' · '))}` : ''}</span><span>${plato.categoria === 'Bebidas' ? 'Precio en su carta' : `Alérgenos según la descripción · ${html(plato.alergenos.join(', ') || 'ninguno indicado')} · confirmar con cocina`}</span></p>
        <button type="button" class="boton boton-primario" data-agregar="${plato.id}">${icono('plus')} Añadir <span class="cantidad-plato" hidden></span></button>
      </article>`).join('') : '<p class="estado-vacio"><strong>No encontramos platos con esos filtros</strong>Prueba otra búsqueda o limpia los filtros.</p>';
    actualizarCantidadesCarta();
    platos.setAttribute('aria-busy', 'false');
  }

  function elegirCategoria(nueva) {
    categoria = nueva;
    $$('[data-categoria]').forEach(boton => boton.setAttribute('aria-pressed', String(boton.dataset.categoria === categoria)));
    renderCarta();
  }

  opcionesCarta(alergeno, 'alergenos');
  opcionesCarta(etiqueta, 'tags');
  buscar.addEventListener('input', renderCarta);
  [alergeno, etiqueta].forEach(control => control.addEventListener('change', renderCarta));
  $$('[data-categoria]').forEach(boton => boton.addEventListener('click', () => elegirCategoria(boton.dataset.categoria)));
  $('#limpiar-filtros').addEventListener('click', () => {
    buscar.value = '';
    alergeno.value = '';
    etiqueta.value = '';
    elegirCategoria('Todas');
    buscar.focus();
  });

  function cantidadPedido() {
    const total = [...carrito.values()].reduce((suma, cantidad) => suma + cantidad, 0);
    const contador = $('#cantidad-pedido');
    contador.hidden = total === 0;
    contador.textContent = total;
    actualizarCantidadesCarta();
  }

  function actualizarCantidadesCarta() {
    $$('[data-agregar]', platos).forEach(boton => {
      const plato = S.carta.find(item => item.id === boton.dataset.agregar);
      const cantidad = carrito.get(plato.id) || 0;
      const contador = $('.cantidad-plato', boton);
      contador.textContent = cantidad;
      contador.hidden = !cantidad;
      boton.setAttribute('aria-label', `Añadir ${plato.nombre} al pedido${cantidad ? `, ${cantidad} en el pedido` : ''}`);
    });
  }

  function cambiarCantidad(id, cambio) {
    const plato = S.carta.find(item => item.id === id);
    if (!plato) return;
    const cantidad = (carrito.get(id) || 0) + cambio;
    if (cantidad > 8) {
      $('#anuncio-publico').textContent = `El pedido de ejemplo admite hasta 8 unidades de ${plato.nombre}`;
      return;
    }
    if (cantidad > 0) carrito.set(id, cantidad);
    else carrito.delete(id);
    cantidadPedido();
  }

  function cambiarCantidadConAviso(id, cambio) {
    if (registrandoPedido) return false;
    const antes = carrito.get(id) || 0;
    cambiarCantidad(id, cambio);
    const despues = carrito.get(id) || 0;
    if (antes === despues) return false;
    pedidoResultado.hidden = true;
    const version = versionCarrito;
    const plato = S.carta.find(item => item.id === id);
    avisar(`${plato.nombre} · ${despues} en el pedido`, () => {
      if (registrandoPedido || version !== versionCarrito || (carrito.get(id) || 0) !== despues) throw S.error('El pedido ya cambió. Revisa las cantidades en «Para llevar».');
      cambiarCantidad(id, -cambio);
      if (pedido.open) renderPedido();
    }, () => (pedido.open ? $(`[data-item="${id}"]:not(:disabled)`, pedido) || $('#pedido-a-carta') || $('#cerrar-pedido') : $(`[data-agregar="${id}"]`, platos) || $('#abrir-pedido')).focus());
    return true;
  }

  platos.addEventListener('click', evento => {
    const agregar = evento.target.closest('[data-agregar]');
    if (agregar) cambiarCantidadConAviso(agregar.dataset.agregar, 1);
  });

  function renderPedido() {
    formPedido.hidden = !carrito.size;
    $('#detalle-pedido').innerHTML = carrito.size ? [...carrito].map(([id, cantidad]) => {
      const plato = S.carta.find(item => item.id === id);
      return `<div class="pedido-fila"><span>${html(plato.nombre)}</span><div class="pedido-control">
        <button type="button" class="boton icono-boton" data-item="${id}" data-cambio="-1" aria-label="Quitar una unidad de ${html(plato.nombre)}">${icono('minus')}</button>
        <output aria-label="Cantidad de ${html(plato.nombre)}">${cantidad}</output>
        <button type="button" class="boton icono-boton" data-item="${id}" data-cambio="1" aria-label="Añadir una unidad de ${html(plato.nombre)}" ${cantidad === 8 ? 'disabled' : ''}>${icono('plus')}</button>
      </div></div>`;
    }).join('') : `<p class="estado-vacio"><strong>Tu pedido está vacío</strong>Añade platos desde la carta.</p><a class="boton boton-primario" id="pedido-a-carta" href="#carta">Ver la carta</a>`;
    if (!pedidoResultado.hidden) $('#detalle-pedido').innerHTML = '';
  }

  $('#abrir-pedido').addEventListener('click', () => {
    renderPedido();
    pedido.append(avisosPublico);
    pedido.showModal();
  });
  pedido.addEventListener('close', () => { if (!pedido.open) pedido.after(avisosPublico); });
  $('#detalle-pedido').addEventListener('click', evento => {
    if (evento.target.closest('#pedido-a-carta')) pedido.close();
    const boton = evento.target.closest('[data-item]');
    if (!boton) return;
    const { item, cambio } = boton.dataset;
    if (!cambiarCantidadConAviso(item, Number(cambio))) return;
    renderPedido();
    const destino = $(`[data-item="${item}"][data-cambio="${cambio}"]:not(:disabled)`) || $('[data-item]:not(:disabled)') || $('#pedido-a-carta');
    destino?.focus();
  });

  function mostrarError(elemento, mensaje = '') {
    elemento.textContent = mensaje;
    elemento.hidden = !mensaje;
  }

  function errorCampo(campo, mensaje = '') {
    mostrarError($(`#${campo.getAttribute('aria-describedby')}`), mensaje);
    if (mensaje) campo.setAttribute('aria-invalid', 'true');
    else campo.removeAttribute('aria-invalid');
  }

  nombrePedido.addEventListener('input', () => { if (nombrePedido.value.trim()) errorCampo(nombrePedido); });

  formPedido.addEventListener('submit', async evento => {
    evento.preventDefault();
    const boton = $('button[type="submit"]', formPedido);
    if (registrandoPedido || !carrito.size) return;
    const nombre = nombrePedido.value.trim();
    if (!nombre) {
      errorCampo(nombrePedido, 'Escribe un nombre de ejemplo, como Pablo Luna.');
      nombrePedido.focus();
      return;
    }
    mostrarError($('#pedido-error'));
    registrandoPedido = true;
    boton.disabled = true;
    try {
      const { fecha, minuto } = S.ahora();
      const entrada = { id: S.folio('P'), nombre, fecha, minuto, estado: 'nuevo', items: [...carrito].map(([id, cantidad]) => ({ id, cantidad })) };
      const { deshacer } = await S.cambiarConDeshacer(datos => datos.pedidos.push(entrada));
      carrito.clear();
      versionCarrito++;
      pedidoConfirmado = entrada.id;
      cantidadPedido();
      formPedido.reset();
      pedidoResultado.innerHTML = `${icono('check')} <strong>Pedido de ejemplo ${html(entrada.id)} registrado</strong>${S.enMemoria() ? 'Quedó guardado en esta página.' : 'Conserva el folio para consultar el pedido en el panel de sala.'}`;
      pedidoResultado.hidden = false;
      renderPedido();
      if (pedido.open) pedidoResultado.focus();
      avisar(`Pedido ${entrada.id} registrado`, async () => {
        await deshacer();
        if (pedidoConfirmado === entrada.id) {
          pedidoResultado.hidden = true;
          pedidoConfirmado = null;
          if (!carrito.size && !registrandoPedido) {
            entrada.items.forEach(({ id, cantidad }) => carrito.set(id, cantidad));
            versionCarrito++;
            nombrePedido.value = nombre;
            cantidadPedido();
          }
          if (pedido.open) renderPedido();
        }
      }, () => (pedido.open ? (!formPedido.hidden ? nombrePedido : $('#cerrar-pedido')) : $('#abrir-pedido')).focus());
    } catch {
      mostrarError($('#pedido-error'), 'No se pudo registrar el pedido. Vuelve a intentarlo.');
    } finally {
      boton.disabled = false;
      registrandoPedido = false;
    }
  });

  const fechaReserva = $('#fecha-reserva');
  const grupo = $('#personas');
  const zona = $('#zona');
  const horarios = $('#horarios');
  const estadoHoras = $('#reserva-estado');
  const avanzar = $('#continuar-reserva');
  const esperaOpcion = $('#espera-opcion');
  const horaEspera = $('#hora-espera');
  const formReserva = $('#form-reserva');
  const confirmar = $('#confirmar-reserva');
  const errorReserva = $('#reserva-error');
  const errorHora = $('#hora-error');
  const nombreReserva = $('#nombre-reserva');
  const pasos = [$('#paso-mesa'), $('#paso-datos'), $('#paso-confirmacion')];
  let paso = 0;
  let horaElegida = null;
  let solicitud = null;
  let consultaPendiente;
  let folioConfirmado = null;

  function limitesFecha() {
    fechaReserva.min = S.ahora().fecha;
    fechaReserva.max = S.siguienteFecha(fechaReserva.min, 30);
  }

  function criterios() { return { fecha: fechaReserva.value, personas: Number(grupo.value), zona: zona.value }; }

  function fechaReservable(fecha) { return S.fechaValida(fecha) && fecha >= fechaReserva.min && fecha <= fechaReserva.max; }

  function consultarHoras() {
    const consulta = criterios();
    limitesFecha();
    horarios.setAttribute('aria-busy', 'false');
    avanzar.disabled = true;
    esperaOpcion.hidden = true;
    errorCampo(fechaReserva);
    errorCampo(zona);
    mostrarError(errorHora);
    if (!fechaReservable(consulta.fecha)) {
      horarios.innerHTML = '';
      errorCampo(fechaReserva, 'Elige una fecha entre hoy y los próximos 30 días.');
      estadoHoras.textContent = 'Elige una fecha válida para ver los horarios.';
      actualizarSeleccion();
      return;
    }
    if (!S.mesas.some(mesa => mesa.capacidad >= consulta.personas && (consulta.zona === 'todas' || mesa.zona === consulta.zona))) {
      horarios.innerHTML = '';
      errorCampo(zona, 'Elige Salón o Cualquier zona, o reduce el grupo a 4 personas.');
      estadoHoras.textContent = 'Cambia la zona o el número de personas para ver horarios.';
      actualizarSeleccion();
      return;
    }
    const datos = S.leer();
    const libre = S.horarios.filter(minuto => S.mesaDisponible(datos, { ...consulta, minuto }));
    const completos = S.horarios.filter(minuto => !libre.includes(minuto));
    if (!libre.includes(horaElegida)) horaElegida = null;
    const enfocado = document.activeElement?.name === 'hora' ? document.activeElement.value : null;
    horarios.innerHTML = S.horarios.map(minuto => {
      const disponible = libre.includes(minuto);
      return `<label class="horario"><input type="radio" name="hora" value="${minuto}" ${disponible ? '' : 'disabled'} ${horaElegida === minuto ? 'checked' : ''}>
        <span>${S.hora(minuto)}${disponible ? `<small class="hora-marca">${icono('check')} Elegida</small>` : `<small>${icono('close')} Completo</small>`}</span></label>`;
    }).join('');
    if (enfocado) ($(`[name="hora"][value="${enfocado}"]:not(:disabled)`) || $('[name="hora"]:not(:disabled)') || fechaReserva).focus();
    estadoHoras.textContent = libre.length ? `${libre.length} ${libre.length === 1 ? 'horario disponible' : 'horarios disponibles'} · Elige una hora` : 'No hay mesas libres. Prueba otra fecha o apúntate a la lista de espera.';
    avanzar.disabled = horaElegida === null;
    const anterior = horaEspera.value;
    horaEspera.replaceChildren(...completos.map(minuto => new Option(S.hora(minuto), minuto)));
    if (completos.includes(Number(anterior))) horaEspera.value = anterior;
    esperaOpcion.hidden = !completos.length;
    if (!completos.length) esperaOpcion.open = false;
    actualizarSeleccion();
  }

  function prepararConsulta() {
    horaElegida = null;
    esperaOpcion.hidden = true;
    avanzar.disabled = true;
    horarios.innerHTML = '';
    horarios.setAttribute('aria-busy', 'true');
    estadoHoras.textContent = 'Consultando mesas…';
    actualizarSeleccion();
    clearTimeout(consultaPendiente);
    consultaPendiente = setTimeout(() => consultarHoras(), 160);
  }

  function irAlPaso(nuevo) {
    if (nuevo === paso) return;
    pasos[paso].hidden = true;
    pasos[paso].classList.remove('entra', 'retrocede');
    pasos[nuevo].classList.toggle('retrocede', nuevo < paso);
    paso = nuevo;
    pasos[paso].hidden = false;
    pasos[paso].classList.add('entra');
    $$('.pasos li').forEach((indicador, indice) => {
      if (indice === paso) indicador.setAttribute('aria-current', 'step');
      else indicador.removeAttribute('aria-current');
    });
    $('h3', pasos[paso]).focus();
  }

  function detalleSolicitud(datos) {
    const dia = S.fechaValida(datos.fecha) ? S.fechaTexto(datos.fecha) : 'Fecha por elegir';
    const hora = datos.minuto === null ? 'Hora por elegir' : S.hora(datos.minuto);
    return `${dia} · ${hora} · ${S.personas(datos.personas)} · ${S.zonas[datos.zona]}`;
  }

  function actualizarSeleccion(datos = { ...criterios(), minuto: horaElegida }) {
    $('#reserva-seleccion').textContent = `${detalleSolicitud(datos)}${datos.enEspera ? ' · Lista de espera' : ''}`;
  }

  function pedirDatos(minuto, enEspera) {
    solicitud = { ...criterios(), minuto, enEspera };
    $('#titulo-datos').textContent = enEspera ? '¿A quién anotamos?' : '¿A nombre de quién?';
    actualizarSeleccion(solicitud);
    confirmar.textContent = enEspera ? 'Entrar en espera' : 'Confirmar reserva';
    mostrarError(errorReserva);
    errorCampo(nombreReserva);
    irAlPaso(1);
  }

  function mostrarConfirmacion(entrada) {
    const enEspera = solicitud.enEspera;
    const zonaFinal = enEspera ? entrada.zona : S.mesas.find(mesa => mesa.id === entrada.mesa).zona;
    const seleccion = { ...entrada, zona: zonaFinal, enEspera };
    const detalle = detalleSolicitud(seleccion);
    $('#titulo-confirmado').textContent = enEspera ? 'Ya estás en la lista de espera' : 'Tu mesa está reservada';
    $('#reserva-folio').innerHTML = `${icono('check')} <strong>Folio ${html(entrada.id)} · ${html(entrada.nombre)}</strong>`;
    const indicacion = enEspera ? 'Guarda el folio de ejemplo. En el panel de sala, el equipo puede asignarte una mesa cuando se libere. Tu lugar sigue en espera hasta que se asigne.'
      : 'Guarda el folio de ejemplo. Al llegar a la hora elegida, indica el nombre de la reserva y muestra el folio en recepción.';
    const guardado = S.enMemoria() ? ' El registro se guardó solo en esta página.' : '';
    $('#reserva-explicacion').textContent = `${indicacion}${guardado} Si quieres compartir el folio por WhatsApp, tú eliges a quién enviarlo.`;
    const mensaje = `DEMO · datos de ejemplo\nSantóua · ${enEspera ? 'Solicitud en espera' : 'Reserva registrada'} ${entrada.id}\nA nombre de ${entrada.nombre}\n${detalle}`;
    $('#texto-whatsapp').value = mensaje;
    $('#whatsapp').href = `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
    folioConfirmado = entrada.id;
    actualizarSeleccion(seleccion);
    irAlPaso(2);
  }

  nombreReserva.addEventListener('input', () => { if (nombreReserva.value.trim()) errorCampo(nombreReserva); });
  formReserva.addEventListener('submit', async evento => {
    evento.preventDefault();
    if (confirmar.disabled || !solicitud) return;
    const nombre = nombreReserva.value.trim();
    if (!nombre) {
      errorCampo(nombreReserva, 'Escribe un nombre de ejemplo, como Mariana Solís.');
      nombreReserva.focus();
      return;
    }
    confirmar.disabled = true;
    $('#volver-horas').disabled = true;
    mostrarError(errorReserva);
    try {
      limitesFecha();
      if (!fechaReservable(solicitud.fecha)) {
        consultarHoras();
        irAlPaso(0);
        fechaReserva.focus();
        return;
      }
      const pedidoMesa = { ...solicitud, nombre, nota: $('#nota-reserva').value.trim() };
      const { resultado: entrada, deshacer } = await S.cambiarConDeshacer(datos => {
        if (Boolean(S.mesaDisponible(datos, pedidoMesa)) === pedidoMesa.enEspera) return null;
        if (!pedidoMesa.enEspera) return S.crearReserva(datos, pedidoMesa, 'Sitio público');
        const { fecha, minuto, personas, zona, nota } = pedidoMesa;
        const entradaEspera = { id: S.folio('E'), fecha, minuto, personas, zona, nombre, nota, estado: 'pendiente', origen: 'Sitio público' };
        datos.espera.push(entradaEspera);
        return entradaEspera;
      });
      if (!entrada) {
        consultarHoras();
        irAlPaso(0);
        mostrarError(errorHora, pedidoMesa.enEspera ? 'Se liberó una mesa para esa hora. Elige ese horario para reservarla.'
          : 'Ese horario se acaba de llenar. Elige otra hora o apúntate a la lista de espera.');
        errorHora.focus();
        return;
      }
      mostrarConfirmacion(entrada);
      avisar(`${pedidoMesa.enEspera ? 'Solicitud de espera' : 'Reserva'} ${entrada.id} registrada`, async () => {
        await deshacer();
        if (folioConfirmado !== entrada.id) return;
        folioConfirmado = null;
        consultarHoras();
        irAlPaso(0);
      }, () => { if (!pedido.open) $('h3', pasos[paso]).focus(); else $('#cerrar-pedido').focus(); });
    } catch (fallo) {
      mostrarError(errorReserva, fallo.message || 'No se pudo registrar la solicitud. Vuelve a consultar.');
    } finally {
      confirmar.disabled = false;
      $('#volver-horas').disabled = false;
    }
  });

  [fechaReserva, grupo, zona].forEach(control => control.addEventListener('change', prepararConsulta));
  horarios.addEventListener('change', evento => {
    if (evento.target.name !== 'hora') return;
    horaElegida = Number(evento.target.value);
    avanzar.disabled = false;
    mostrarError(errorHora);
    actualizarSeleccion();
  });
  horaEspera.addEventListener('change', () => {
    horaElegida = null;
    const marcada = $('[name="hora"]:checked', horarios);
    if (marcada) marcada.checked = false;
    avanzar.disabled = true;
    actualizarSeleccion({ ...criterios(), minuto: Number(horaEspera.value), enEspera: true });
  });
  avanzar.addEventListener('click', () => { if (horaElegida !== null) pedirDatos(horaElegida, false); });
  $('#continuar-espera').addEventListener('click', () => { if (horaEspera.value) pedirDatos(Number(horaEspera.value), true); });
  $('#volver-horas').addEventListener('click', () => { consultarHoras(); irAlPaso(0); });
  $('#nueva-reserva').addEventListener('click', () => {
    formReserva.reset();
    solicitud = null;
    folioConfirmado = null;
    horaElegida = null;
    consultarHoras();
    irAlPaso(0);
  });

  if ('IntersectionObserver' in window && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const entradas = new IntersectionObserver((cambios, observador) => {
      cambios.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.add('visible');
        observador.unobserve(target);
      });
    }, { threshold: 0.15 });
    $$('[data-entrada]').forEach(seccion => entradas.observe(seccion));
  }

  S.aplicarIconos();
  limitesFecha();
  fechaReserva.value = fechaReserva.min;
  S.leer();
  S.observar(() => { if (paso === 0 && !horarios.matches('[aria-busy="true"]')) consultarHoras(); });
  requestAnimationFrame(() => { renderCarta(); consultarHoras(); });
}());
