(function () {
  'use strict';

  const S = window.Santoua;
  const { $, $$, html, icono, estado } = S;
  const fechaControl = $('#fecha-sala');
  const turnoControl = $('#turno-sala');
  const horaControl = $('#hora-plano');
  const filtroReservas = $('#filtro-reservas');
  const filtroPedidos = $('#filtro-pedidos');
  const dialogo = $('#detalle-sala');
  const detalle = $('#detalle-contenido');
  const errorGlobal = $('#error-sala');
  const avisar = S.avisos($('#avisos-sala'), $('#anuncio-sala'));
  const vistas = { sala: 'Servicio de sala', reservas: 'Reservas', espera: 'Lista de espera', pedidos: 'Para llevar', resumen: 'Resumen del día' };
  const estadosMesa = { libre: 'Libre', reservada: 'Reservada', llegada: 'En puerta', ocupada: 'Ocupada' };
  const procesos = {
    reserva: { coleccion: 'reservas', estados: S.estadosReserva, cambios: S.cambiosReserva,
      verbos: { llegada: 'Marcar llegada', sentada: 'Sentar grupo', finalizada: 'Liberar mesa', cancelada: 'Cancelar reserva', ausente: 'Marcar que no llegó' } },
    pedido: { coleccion: 'pedidos', estados: S.estadosPedido, cambios: S.cambiosPedido,
      verbos: { preparando: 'Empezar a preparar', listo: 'Marcar listo', entregado: 'Entregar pedido', cancelado: 'Cancelar pedido' } },
    espera: { coleccion: 'espera', estados: S.estadosEspera }
  };
  const confirmaciones = {
    finalizada: '¿Liberar la mesa? Podrá asignarse a otro grupo.',
    cancelada: '¿Cancelar la reserva? Su horario quedará disponible para otro grupo.',
    ausente: '¿Marcar que el grupo no llegó? Su horario quedará disponible para otro grupo.',
    cancelado: '¿Cancelar el pedido? Saldrá de los pedidos por atender.'
  };
  let vista = 'sala';
  let ocupado = false;
  let fecha = S.ahora().fecha;
  let origenDetalle = null;

  function informarError(elemento, mensaje = '') {
    elemento.textContent = mensaje;
    elemento.hidden = !mensaje;
  }

  function vacio(titulo, texto, accion = '') { return `<div class="estado-vacio"><strong>${titulo}</strong><p>${texto}</p>${accion}</div>`; }
  function leyenda(id, estados) {
    $(id).innerHTML = Object.keys(estados).map(clave => `<li>${estado(clave, estados)}</li>`).join('');
  }
  function cantidad(numero, singular, plural = `${singular}s`) { return `${numero} ${numero === 1 ? singular : plural}`; }
  function totalPersonas(reservas) { return reservas.reduce((suma, reserva) => suma + reserva.personas, 0); }
  function programadas(reservas) { return reservas.filter(reserva => !['cancelada', 'ausente'].includes(reserva.estado)); }
  function ordenHora(a, b) { return a.minuto - b.minuto; }
  function deTurno(entradas) { return entradas.filter(e => S.turno(e.minuto) === turnoControl.value); }
  function opciones(estados, lista = Object.keys(estados)) { return lista.map(clave => `<option value="${clave}">${html(estados[clave])}</option>`).join(''); }
  function textoMesa(id) { return `${id} · ${S.zonas[S.mesas.find(mesa => mesa.id === id).zona]}`; }

  function leerDia() {
    const datos = S.leer();
    return {
      reservas: datos.reservas.filter(e => e.fecha === fecha).sort(ordenHora),
      espera: datos.espera.filter(e => e.fecha === fecha),
      pedidos: datos.pedidos.filter(e => e.fecha === fecha).sort((a, b) => ordenHora(b, a))
    };
  }

  function definirHorasPlano() {
    const turno = turnoControl.value;
    horaControl.replaceChildren(...S.turnos[turno].map(minuto => new Option(minuto >= 1440 ? `${S.hora(minuto)} (+1 día)` : S.hora(minuto), minuto)));
    horaControl.value = turno === 'primero' ? 1140 : 1260;
  }

  function indicadores({ reservas, espera, pedidos }) {
    const activas = programadas(reservas);
    const grupos = espera.filter(grupo => grupo.estado === 'pendiente');
    const abiertos = pedidos.filter(pedido => S.cambiosPedido[pedido.estado].length);
    const filas = [
      [activas.length, 'reserva programada', 'reservas programadas'],
      [reservas.filter(reserva => reserva.estado === 'sentada').length, 'grupo sentado', 'grupos sentados'],
      [grupos.length, 'grupo en espera', 'grupos en espera'],
      [abiertos.length, 'pedido por atender', 'pedidos por atender']
    ];
    return filas.map(([numero, singular, plural]) => `<p class="indicador"><strong>${numero}</strong> ${numero === 1 ? singular : plural}</p>`).join('');
  }

  function renderPlano(reservas) {
    const minuto = Number(horaControl.value);
    const equivalencias = { confirmada: 'reservada', llegada: 'llegada', sentada: 'ocupada' };
    const delHorario = reservas.filter(reserva => S.ocupan.includes(reserva.estado) && reserva.minuto <= minuto && minuto < reserva.minuto + S.DURACION);
    $('#capacidad-sala').textContent = `${S.mesas.length} mesas · ${S.mesas.reduce((suma, mesa) => suma + mesa.capacidad, 0)} plazas de ejemplo`;
    $('#plano').innerHTML = ['salon', 'terraza'].map(zona => {
      const mesas = S.mesas.filter(mesa => mesa.zona === zona);
      const disponibles = mesas.filter(mesa => !delHorario.some(reserva => reserva.mesa === mesa.id)).length;
      return `<section class="plano-zona ${zona}"><h3>${S.zonas[zona]} <small>${cantidad(disponibles, 'libre')}</small></h3><div class="mesas">${mesas.map(mesa => {
        const reserva = delHorario.find(r => r.mesa === mesa.id);
        const actual = reserva ? equivalencias[reserva.estado] : 'libre';
        return `<button class="mesa ${actual} ${mesa.capacidad === 2 ? 'redonda' : ''}" type="button" data-mesa="${mesa.id}" data-foco="mesa-${mesa.id}">
          <strong>${mesa.id}</strong><small>${cantidad(mesa.capacidad, 'plaza')}</small>${estado(actual, estadosMesa)}<span class="mesa-accion">Consultar mesa</span></button>`;
      }).join('')}</div></section>`;
    }).join('');
  }

  function accion(entrada, clase, contexto) {
    const foco = html(`${contexto}-${clase}-${entrada.id}`);
    const id = html(entrada.id);
    const proceso = procesos[clase];
    const destino = proceso.cambios?.[entrada.estado][0];
    if (clase === 'espera' && entrada.estado === 'pendiente') {
      return `<button class="boton boton-primario" type="button" data-asignar="${id}" data-foco="${foco}-accion" aria-label="Asignar mesa a ${html(entrada.nombre)}">Asignar mesa</button>`;
    }
    if (!destino) return '';
    const verbo = proceso.verbos[destino];
    return `<button class="boton boton-primario" type="button" data-registro="${id}" data-tipo="${clase}" data-destino="${destino}" data-foco="${foco}-accion" aria-label="${verbo}: ${html(entrada.nombre)}">${verbo}</button>`;
  }

  function acciones(entrada, clase, contexto) {
    const foco = html(`${contexto}-${clase}-${entrada.id}`);
    const principal = accion(entrada, clase, contexto);
    return `<div class="registro-acciones">${principal}<button class="boton ${principal ? 'boton-texto' : 'boton-primario'}" type="button" data-${clase}="${html(entrada.id)}" data-foco="${foco}-detalle" aria-label="Ver detalle de ${html(entrada.nombre)}">Ver detalle</button></div>`;
  }

  function renderAhora({ reservas, espera, pedidos }) {
    const reloj = S.ahora();
    const despuesDeMedianoche = fecha === S.siguienteFecha(reloj.fecha, -1) && reloj.minuto < 30;
    const minuto = despuesDeMedianoche ? reloj.minuto + 1440 : reloj.minuto;
    const esServicioEnCurso = fecha === reloj.fecha || despuesDeMedianoche;
    const proximas = esServicioEnCurso ? reservas.filter(r => r.estado === 'confirmada' && r.minuto <= minuto + 60) : [];
    const tareas = [
      ...reservas.filter(r => r.estado === 'llegada').map(r => [r, 'reserva', `${S.hora(r.minuto)} · ${textoMesa(r.mesa)}`]),
      ...pedidos.filter(p => p.estado === 'listo').map(p => [p, 'pedido', 'Para recoger']),
      ...proximas.map(r => [r, 'reserva', `${S.hora(r.minuto)} · ${textoMesa(r.mesa)}`]),
      ...pedidos.filter(p => ['nuevo', 'preparando'].includes(p.estado)).reverse().map(p => [p, 'pedido', 'Para recoger']),
      ...espera.filter(e => e.estado === 'pendiente').sort(ordenHora).map(e => [e, 'espera', `${S.hora(e.minuto)} · ${S.zonas[e.zona]}`])
    ];
    const visibles = tareas.slice(0, 5);
    const estadosVisibles = Object.fromEntries(visibles.map(([entrada, clase]) => [entrada.estado, procesos[clase].estados[entrada.estado]]));
    leyenda('#leyenda-ahora', estadosVisibles);
    $('#leyenda-ahora').hidden = !visibles.length;
    const lista = visibles.map(([entrada, clase, contexto]) => `<article class="registro">
      <div><strong>${html(entrada.nombre)}</strong><p class="muted">${html(contexto)}${entrada.personas ? ` · ${S.personas(entrada.personas)}` : ''}</p>${estado(entrada.estado, procesos[clase].estados)}</div>${acciones(entrada, clase, 'ahora')}
    </article>`).join('');
    const restantes = tareas.length - 5;
    $('#lista-ahora').innerHTML = `${lista || vacio('Nada pendiente para este servicio', 'Consulta la agenda para ver las próximas reservas.')}
      <div class="ahora-enlaces">${restantes > 0 ? `<p class="muted">${cantidad(restantes, 'tarea más', 'tareas más')} en las listas</p>` : ''}
        <a href="#reservas" class="boton boton-secundario">Consultar reservas</a><a href="#espera" class="boton-texto">Consultar espera</a><a href="#pedidos" class="boton-texto">Consultar pedidos</a></div>`;
  }

  function renderAgenda(reservas) {
    const lista = deTurno(reservas);
    $('#total-agenda').textContent = `${cantidad(lista.length, 'reserva')} · ${totalPersonas(programadas(lista))} comensales programados`;
    $('#agenda').innerHTML = lista.length ? lista.map(r => `<article class="agenda-fila">
      <time>${S.hora(r.minuto)}</time><div><strong>${html(r.nombre)}</strong><p class="muted">${S.personas(r.personas)} · ${html(textoMesa(r.mesa))}</p>${estado(r.estado, S.estadosReserva)}</div>${acciones(r, 'reserva', 'agenda')}
    </article>`).join('') : vacio('Sin reservas en este turno', 'Elige otro turno o fecha para consultar la agenda.');
  }

  function otrasAcciones(entrada, clase) {
    const { cambios, verbos } = procesos[clase];
    const destinos = cambios[entrada.estado].slice(1);
    if (!destinos.length) return '';
    const opciones = destinos.map(destino => `<button class="boton boton-secundario" type="button" data-registro="${html(entrada.id)}" data-tipo="${clase}" data-destino="${destino}">${verbos[destino]}</button>`).join('');
    return `<details class="otras-acciones"><summary>Otras acciones</summary><div>${opciones}</div></details>`;
  }

  function renderReservas(reservas) {
    const turno = deTurno(reservas);
    const lista = turno.filter(r => filtroReservas.value === 'todos' || r.estado === filtroReservas.value);
    $('#total-reservas').textContent = `${lista.length} de ${cantidad(turno.length, 'reserva')}`;
    $('#lista-reservas').innerHTML = lista.length ? lista.map(r => `<article class="registro">
      <div><p class="registro-hora">${S.hora(r.minuto)} · ${html(r.id)}</p><strong>${html(r.nombre)}</strong><p class="muted">${S.personas(r.personas)} · ${html(textoMesa(r.mesa))} · ${html(r.origen)}</p>${estado(r.estado, S.estadosReserva)}</div>
      ${acciones(r, 'reserva', 'lista')}
    </article>`).join('') : vacio('Sin reservas para esta selección', 'Cambia el filtro, el turno o la fecha. También puedes registrar una reserva desde el sitio público.', '<a class="boton boton-primario" href="index.html#reservar">Reservar mesa</a>');
  }

  function renderEspera(espera) {
    const lista = deTurno(espera).sort((a, b) => Number(b.estado === 'pendiente') - Number(a.estado === 'pendiente') || ordenHora(a, b));
    const pendientes = lista.filter(e => e.estado === 'pendiente').length;
    $('#total-espera').textContent = `${cantidad(pendientes, 'grupo pendiente', 'grupos pendientes')} en el turno`;
    $('#lista-espera').innerHTML = lista.length ? lista.map(e => `<article class="registro">
      <div><p class="registro-hora">${S.hora(e.minuto)} · ${html(e.id)}</p><strong>${html(e.nombre)}</strong><p class="muted">${S.personas(e.personas)} · ${S.zonas[e.zona]} · ${html(e.origen)}</p>${estado(e.estado, S.estadosEspera)}</div>
      ${acciones(e, 'espera', 'lista')}
    </article>`).join('') : vacio('La lista de espera está vacía', 'Pulsa «Añadir grupo» para anotar al primer grupo de este turno.');
  }

  function textoPedido(pedido) {
    return pedido.items.map(item => `${item.cantidad} × ${S.carta.find(plato => plato.id === item.id).nombre}`).join(' · ');
  }

  function renderPedidos(pedidos) {
    const lista = pedidos.filter(pedido => filtroPedidos.value === 'todos' || pedido.estado === filtroPedidos.value);
    $('#total-pedidos').textContent = `${lista.length} de ${cantidad(pedidos.length, 'pedido')}`;
    $('#lista-pedidos').innerHTML = lista.length ? lista.map(p => `<article class="registro">
      <div><p class="registro-hora">${S.hora(p.minuto)} · ${html(p.id)}</p><strong>${html(p.nombre)}</strong><p class="muted">${html(textoPedido(p))}</p>${estado(p.estado, S.estadosPedido)}</div>
      ${acciones(p, 'pedido', 'lista')}
    </article>`).join('') : vacio('Sin pedidos para esta selección', 'Cambia el filtro o añade platos desde la carta.', '<a class="boton boton-primario" href="index.html#carta">Armar pedido</a>');
  }

  function renderResumen(dia) {
    $('#indicadores-resumen').innerHTML = indicadores(dia);
    $('#resumen-turnos').innerHTML = Object.keys(S.turnos).map((turno, indice) => {
      const reservas = programadas(dia.reservas.filter(r => S.turno(r.minuto) === turno));
      return `<div class="registro"><div><strong>${indice ? 'Segundo turno' : 'Primer turno'}</strong><p class="muted">${indice ? '21:00–00:29' : '18:00–20:59'}</p></div>
        <p>${cantidad(reservas.length, 'reserva programada', 'reservas programadas')} · ${cantidad(totalPersonas(reservas), 'comensal', 'comensales')}</p></div>`;
    }).join('');
    const filas = [
      [totalPersonas(dia.reservas.filter(r => ['sentada', 'finalizada'].includes(r.estado))), 'comensal atendido', 'comensales atendidos'],
      [dia.reservas.filter(r => ['cancelada', 'ausente'].includes(r.estado)).length, 'reserva cancelada o ausente', 'reservas canceladas o ausentes'],
      [dia.espera.filter(e => e.estado === 'asignada').length, 'grupo con mesa desde la espera', 'grupos con mesa desde la espera'],
      [dia.pedidos.filter(p => p.estado === 'entregado').length, 'pedido entregado', 'pedidos entregados']
    ];
    $('#resumen-balance').innerHTML = filas.map(([valor, singular, plural]) => `<p class="dato-balance"><strong>${valor}</strong> ${valor === 1 ? singular : plural}</p>`).join('');
  }

  function enfocarRegistro(clave) {
    const destino = clave && $$('[data-foco]').find(nodo => !nodo.closest('[hidden], dialog') && nodo.dataset.foco === clave);
    if (!destino && clave?.endsWith('-accion')) return enfocarRegistro(clave.replace(/-accion$/, '-detalle'));
    const respaldo = clave?.startsWith('ahora-') && vista === 'sala' ? $('#titulo-ahora') : $('#titulo-sala');
    (destino || respaldo).focus({ preventScroll: true });
  }

  function render(clave = document.activeElement?.dataset.foco) {
    const dia = leerDia();
    $('#dia-operativo').textContent = S.fechaTexto(fecha);
    if (vista === 'sala') {
      renderAhora(dia);
      $('#indicadores').innerHTML = indicadores(dia);
      renderPlano(dia.reservas);
      renderAgenda(dia.reservas);
    } else if (vista === 'reservas') renderReservas(dia.reservas);
    else if (vista === 'espera') renderEspera(dia.espera);
    else if (vista === 'pedidos') renderPedidos(dia.pedidos);
    else renderResumen(dia);
    if (clave && !dialogo.open) enfocarRegistro(clave);
  }

  function navegar(enfocar = false) {
    const destino = location.hash.slice(1);
    vista = Object.hasOwn(vistas, destino) ? destino : 'sala';
    $('#ahora-sala').hidden = vista !== 'sala';
    Object.keys(vistas).forEach(nombre => { $(`#vista-${nombre}`).hidden = nombre !== vista; });
    $$('[data-vista]').forEach(enlace => {
      if (enlace.dataset.vista === vista) enlace.setAttribute('aria-current', 'page');
      else enlace.removeAttribute('aria-current');
    });
    $('#control-turno').hidden = ['pedidos', 'resumen'].includes(vista);
    $('#titulo-sala').textContent = vistas[vista];
    informarError(errorGlobal);
    render();
    if (enfocar) $('#titulo-sala').focus();
  }

  function abrirDetalle(titulo, rotulo, contenido) {
    $('#detalle-titulo').textContent = titulo;
    $('#detalle-rotulo').textContent = rotulo;
    detalle.innerHTML = contenido + '<p id="error-detalle" class="mensaje-error" role="alert" hidden></p>';
    if (!dialogo.open) { origenDetalle = document.activeElement; dialogo.showModal(); }
    ($('form input, form select', detalle) || $('.boton-primario', detalle) || $('#detalle-titulo')).focus();
  }

  function ficha(filas) {
    return `<dl class="detalle-datos">${filas.map(([titulo, contenido]) => `<div><dt>${titulo}</dt><dd>${html(contenido)}</dd></div>`).join('')}</dl>`;
  }

  function abrirReserva(reserva, mesa = null) {
    if (!reserva) return;
    abrirDetalle(reserva.nombre, mesa ? `Mesa ${mesa.id} · ${reserva.id}` : `Reserva ${reserva.id}`,
      ficha([['Fecha', S.fechaTexto(reserva.fecha)], ['Hora', S.hora(reserva.minuto)], ['Grupo', S.personas(reserva.personas)], ['Mesa', textoMesa(reserva.mesa)], ['Canal', reserva.origen], ['Nota', reserva.nota || 'Sin nota']])
      + estado(reserva.estado, S.estadosReserva) + `<div class="acciones-detalle">${accion(reserva, 'reserva', 'dialogo')}${otrasAcciones(reserva, 'reserva')}</div>`);
  }

  function abrirMesa(id) {
    const mesa = S.mesas.find(e => e.id === id);
    const minuto = Number(horaControl.value);
    const reservas = leerDia().reservas.filter(r => r.mesa === id && S.ocupan.includes(r.estado));
    const reserva = reservas.find(r => r.minuto <= minuto && minuto < r.minuto + S.DURACION);
    if (reserva) { abrirReserva(reserva, mesa); return; }
    const siguiente = reservas.find(r => r.minuto > minuto);
    abrirDetalle(`Mesa ${mesa.id}`, `Plano · ${S.zonas[mesa.zona]}`, ficha([['Capacidad', S.personas(mesa.capacidad)], ['A las', `${S.hora(minuto)}${minuto >= 1440 ? ' (+1 día)' : ''}`], ['Siguiente', siguiente ? `${S.hora(siguiente.minuto)} · ${siguiente.nombre}` : 'Sin reservas posteriores']])
      + estado('libre', estadosMesa) + '<div class="acciones-detalle"><button type="button" data-cerrar-detalle class="boton boton-primario">Volver al plano</button></div>');
  }

  function abrirPedido(pedido) {
    if (!pedido) return;
    abrirDetalle(pedido.nombre, `Pedido ${pedido.id}`, ficha([['Fecha', S.fechaTexto(pedido.fecha)], ['Registro', S.hora(pedido.minuto)], ['Contenido', textoPedido(pedido)]])
      + estado(pedido.estado, S.estadosPedido) + `<div class="acciones-detalle">${accion(pedido, 'pedido', 'dialogo')}${otrasAcciones(pedido, 'pedido')}</div>`);
  }

  function abrirEspera(entrada, asignar = false) {
    if (!entrada) return;
    let acciones = '';
    if (entrada.estado === 'pendiente' && asignar) {
      const datos = S.leer();
      const horarios = S.horarios.filter(minuto => S.turno(minuto) === S.turno(entrada.minuto) && S.mesaDisponible(datos, { ...entrada, minuto }));
      const opcionesHora = horarios.map(minuto => `<option value="${minuto}" ${minuto === entrada.minuto ? 'selected' : ''}>${S.hora(minuto)}</option>`).join('');
      acciones = horarios.length ? `<form id="form-asignar" class="form-sala" data-id="${html(entrada.id)}">
        <label class="campo">Hora para sentar al grupo<select name="minuto" required>${opcionesHora}</select></label>
        <button type="submit" class="boton boton-primario">Sentar grupo</button></form>` : vacio('Sin mesas para este grupo en el turno', 'Deja al grupo en espera y vuelve a consultar cuando se libere una mesa.', '<button type="button" data-cerrar-detalle class="boton boton-primario">Dejar en espera</button>');
    } else if (entrada.estado === 'pendiente') {
      acciones = `<div class="acciones-detalle">${accion(entrada, 'espera', 'dialogo')}
        <button type="button" class="boton boton-texto" data-retirar="${html(entrada.id)}">Retirar de la lista</button></div>`;
    }
    abrirDetalle(entrada.nombre, `Espera ${entrada.id}`, ficha([['Grupo', S.personas(entrada.personas)], ['Preferencia', `${S.hora(entrada.minuto)} · ${S.zonas[entrada.zona]}`], ['Canal', entrada.origen], ['Nota', entrada.nota || 'Sin nota'], ['Reserva', entrada.reserva || 'Por asignar']]) + estado(entrada.estado, S.estadosEspera) + acciones);
  }

  function agregarEspera() {
    const opcionesHora = S.horarios.filter(minuto => S.turno(minuto) === turnoControl.value).map(minuto => `<option value="${minuto}">${S.hora(minuto)}</option>`).join('');
    abrirDetalle('Añadir grupo', 'Lista de espera de ejemplo', `<form id="form-espera" class="form-sala">
      <label class="campo">Nombre de ejemplo<input name="nombre" maxlength="60" required></label>
      <div class="espera-opcion"><label class="campo">Personas<input name="personas" type="number" min="1" max="6" value="2" required></label>
      <label class="campo">Hora deseada<select name="minuto" required>${opcionesHora}</select></label></div>
      <label class="campo">Zona<select name="zona">${opciones(S.zonas)}</select></label>
      <label class="campo">Nota de ejemplo <span class="muted">(opcional)</span><textarea name="nota" maxlength="160" rows="2"></textarea></label>
      <button type="submit" class="boton boton-primario">Añadir a lista de espera</button>
    </form>`);
  }

  async function guardar(mutacion, control) {
    if (ocupado) return;
    ocupado = true;
    control.disabled = true;
    const enDialogo = dialogo.contains(control);
    const errorActual = enDialogo ? $('#error-detalle') : errorGlobal;
    const origen = enDialogo ? origenDetalle : control;
    const recuperarFoco = () => {
      if (dialogo.open) return;
      if (origen?.isConnected && !origen.closest('[hidden]')) origen.focus({ preventScroll: true });
      else enfocarRegistro(origen?.dataset.foco);
    };
    informarError(errorActual);
    try {
      const { resultado, deshacer } = await S.cambiarConDeshacer(mutacion);
      if (enDialogo && dialogo.open) dialogo.close();
      render(null);
      recuperarFoco();
      avisar(resultado, async () => { await deshacer(); render(); }, recuperarFoco);
    } catch (fallo) {
      if (errorActual.isConnected) informarError(errorActual, fallo.message || 'No se pudo aplicar el cambio. Inténtalo de nuevo.');
    } finally {
      control.disabled = false;
      if (control.isConnected && (!enDialogo || dialogo.open)) control.focus({ preventScroll: true });
      ocupado = false;
    }
  }

  function aplicarEstado(control, nuevo) {
    if (!nuevo || ocupado) return;
    const { tipo, registro } = control.dataset;
    const { coleccion, estados, cambios } = procesos[tipo];
    if (Object.hasOwn(confirmaciones, nuevo) && !window.confirm(confirmaciones[nuevo])) return;
    guardar(datos => {
      const entrada = datos[coleccion].find(e => e.id === registro);
      if (!entrada || !cambios[entrada.estado].includes(nuevo)) throw S.error('El registro ya cambió. Cierra el detalle o vuelve a consultar la lista.');
      entrada.estado = nuevo;
      return `${entrada.nombre} · ${estados[nuevo]}`;
    }, control);
  }

  document.addEventListener('click', evento => {
    const boton = evento.target.closest('button');
    if (!boton) return;
    const { mesa, reserva, espera, pedido, retirar, asignar, destino } = boton.dataset;
    if (destino) aplicarEstado(boton, destino);
    if (boton.hasAttribute('data-cerrar-detalle')) dialogo.close();
    if ((mesa || reserva || espera || pedido || asignar) && !dialogo.open) boton.focus();
    if (mesa) abrirMesa(mesa);
    if (reserva) abrirReserva(leerDia().reservas.find(r => r.id === reserva));
    if (pedido) abrirPedido(leerDia().pedidos.find(p => p.id === pedido));
    if (espera || asignar) abrirEspera(leerDia().espera.find(e => e.id === (espera || asignar)), Boolean(asignar));
    if (retirar && !ocupado && window.confirm('¿Retirar a este grupo de la lista de espera?')) guardar(datos => {
      const entrada = datos.espera.find(e => e.id === retirar && e.estado === 'pendiente');
      if (!entrada) throw S.error('El grupo ya cambió de estado.');
      entrada.estado = 'retirada';
      return `${entrada.nombre} · Retirada de espera`;
    }, boton);
  });

  detalle.addEventListener('submit', evento => {
    evento.preventDefault();
    const formulario = evento.target;
    const boton = $('button[type="submit"]', formulario);
    const campos = new FormData(formulario);
    const minuto = Number(campos.get('minuto'));
    if (formulario.id === 'form-espera') {
      const entrada = { id: S.folio('E'), nombre: String(campos.get('nombre')).trim(), personas: Number(campos.get('personas')), fecha,
        minuto, zona: campos.get('zona'), estado: 'pendiente', nota: String(campos.get('nota')).trim(), origen: 'Sala' };
      if (!entrada.nombre) { informarError($('#error-detalle'), 'Escribe un nombre de ejemplo.'); return; }
      if (!S.mesas.some(m => m.capacidad >= entrada.personas && (entrada.zona === 'todas' || m.zona === entrada.zona))) {
        informarError($('#error-detalle'), 'Ninguna mesa de esa zona admite un grupo de ese tamaño.');
        return;
      }
      guardar(datos => { datos.espera.push(entrada); return `${entrada.nombre} · Grupo añadido a la espera`; }, boton);
    }
    if (formulario.id === 'form-asignar') guardar(datos => {
      const entrada = datos.espera.find(e => e.id === formulario.dataset.id && e.estado === 'pendiente');
      if (!entrada) throw S.error('El grupo ya cambió de estado.');
      const reserva = S.crearReserva(datos, { ...entrada, minuto }, 'Lista de espera', 'sentada');
      entrada.estado = 'asignada';
      entrada.reserva = reserva.id;
      return `${entrada.nombre} · Sentada en la mesa ${reserva.mesa}`;
    }, boton);
  });

  fechaControl.addEventListener('change', () => {
    if (!S.fechaValida(fechaControl.value)) { informarError(errorGlobal, 'Selecciona una fecha operativa válida. Se mantiene la vista de la última fecha válida.'); return; }
    fecha = fechaControl.value;
    informarError(errorGlobal);
    render();
  });
  turnoControl.addEventListener('change', () => { definirHorasPlano(); render(); });
  [horaControl, filtroReservas, filtroPedidos].forEach(control => control.addEventListener('change', () => render()));
  const agregar = $('#agregar-espera');
  agregar.addEventListener('click', () => { agregar.focus(); agregarEspera(); });
  dialogo.addEventListener('close', () => {
    if (dialogo.open) return;
    if (origenDetalle?.isConnected && !origenDetalle.closest('[hidden]')) origenDetalle.focus({ preventScroll: true });
    else if (document.activeElement === document.body) enfocarRegistro(origenDetalle?.dataset.foco);
  });
  const claveGuia = 'santoua.demo.guia-sala.v1';
  const guia = $('#guia-sala');
  let guiaVista = false;
  try { guiaVista = localStorage.getItem(claveGuia) === '1'; } catch { /* La guía se puede ocultar durante esta visita. */ }
  $('#ocultar-guia').addEventListener('click', () => {
    guia.hidden = true;
    try { localStorage.setItem(claveGuia, '1'); } catch { /* La guía queda oculta en la página abierta. */ }
    $('#titulo-sala').focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', () => { if (location.hash !== '#area-sala') navegar(true); });
  S.aplicarIconos();
  fechaControl.value = fecha;
  filtroReservas.insertAdjacentHTML('beforeend', opciones(S.estadosReserva));
  filtroPedidos.insertAdjacentHTML('beforeend', opciones(S.estadosPedido));
  leyenda('#leyenda-plano', estadosMesa);
  leyenda('#leyenda-agenda', S.estadosReserva);
  leyenda('#leyenda-reservas', S.estadosReserva);
  leyenda('#leyenda-espera', S.estadosEspera);
  leyenda('#leyenda-pedidos', S.estadosPedido);
  definirHorasPlano();
  S.leer();
  S.observar(() => render());
  setInterval(() => {
    if (vista === 'sala' && !document.hidden && !dialogo.open && !$('#lista-ahora').contains(document.activeElement)) renderAhora(leerDia());
  }, 60000);
  requestAnimationFrame(() => { $('#cargando-sala').hidden = true; guia.hidden = guiaVista; navegar(); });
}());
