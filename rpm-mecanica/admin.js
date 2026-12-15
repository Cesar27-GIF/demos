(function () {
  'use strict';

  const { $, read, change, key, escape, service, statuses, bays, checklist, inspections, dayKey, today, workshopMinutes, dateLabel, price, total, status, chip, inspection, icon, folioLink, bookingToOrder, setState, revertOrder, feedback, focusHeading, closeOnEscape } = RPM;
  const board = $('#board');
  const search = $('#orden-buscar');
  const filters = $('#board-filters');
  const dateFilter = $('#recepcion-fecha');
  const dialog = $('#detalle-dialog');
  const detail = $('#detalle');
  const bayDialog = $('#asignar-dialog');
  const nowList = $('#ahora-lista');
  const main = $('#contenido');
  const help = $('#panel-ayuda');
  const helpKey = 'rpm-panel-ayuda-v1';
  const titles = { tablero: 'Tablero de órdenes', bahias: 'Rampas del taller', 'agenda-interna': 'Agenda del taller' };
  const nextActions = [
    ['Pasar a diagnóstico', 'advance'],
    ['Preparar presupuesto', 'budget'],
    ['Avisar por WhatsApp', 'message'],
    ['Marcar listo para entrega', 'advance'],
    ['Avisar por WhatsApp', 'message']
  ];
  let mobileState = 0;
  let activeOrder = '';
  let orderSnapshot = '';
  let returnTarget = null;
  let targetBay = null;
  const toast = feedback(() => {
    if (dialog.open) $('#detalle-cerrar').focus();
    else if (bayDialog.open) $('#asignar-cerrar').focus();
    else restoreTarget();
  });
  main.append(toast.node);

  function announce(text, isError = false) {
    $('#admin-status').textContent = text;
    $('#admin-error').hidden = !isError;
    $('#admin-error').textContent = isError ? text : '';
  }

  function orderButtons(order, assign = false) {
    const [label, action] = assign ? ['Asignar rampa', 'bay'] : nextActions[order.state];
    return `<div class="card-actions"><button class="btn primary small" type="button" data-order="${order.id}" data-order-action="${action}" data-state="${order.state}" aria-label="${label} · ${order.id}">${label}</button>
      <button class="text-btn" type="button" data-order="${order.id}" data-order-action="detail" aria-label="Abrir detalle · ${order.id}">Abrir detalle</button></div>`;
  }

  function orderCard(order, assign = false) {
    const bay = order.bay === null ? '' : `<span>Rampa ${order.bay + 1}</span>`;
    return `<article class="order-card">
      <div class="card-meta"><span class="mono">${order.id}</span>${bay}</div>
      <h3>${escape(order.car)}</h3><p>${service(order.serviceId).name}</p>
      ${status(order.state)}
      ${total(order) ? `<p class="card-cost mono">${price(total(order))}</p>` : ''}
      ${orderButtons(order, assign)}
    </article>`;
  }

  function renderBoard(orders) {
    const query = search.value.trim().toLocaleLowerCase('es-MX');
    const match = orders.filter((order) => `${order.id} ${order.car} ${service(order.serviceId).name}`.toLocaleLowerCase('es-MX').includes(query));
    filters.innerHTML = statuses.map((stage, index) => `<button type="button" class="btn small ${mobileState === index ? 'selected' : 'outline'}" data-filter="${index}" aria-pressed="${mobileState === index}">${icon(stage.icon)}${stage.name} <span class="mono">${match.filter((order) => order.state === index).length}</span></button>`).join('');
    board.innerHTML = statuses.map((stage, index) => {
      const column = match.filter((order) => order.state === index);
      return `<section class="board-column ${mobileState === index ? 'is-selected' : ''}" aria-label="${stage.name}"><div class="column-head">${status(index)}<span class="count mono">${column.length}</span></div>
        <div class="column-cards">${column.length ? column.map((order) => orderCard(order)).join('') : `<div class="empty"><p>${query ? 'Sin coincidencias en esta etapa. Borra la búsqueda para volver a ver las órdenes.' : 'Sin órdenes en esta etapa. Consulta las llegadas en Agenda.'}</p>${query ? '<button class="text-btn" type="button" data-action="clear-search">Borrar búsqueda</button>' : '<a class="text-btn" href="#agenda-interna">Consultar agenda</a>'}</div>`}</div></section>`;
    }).join('');
    board.setAttribute('aria-busy', 'false');
    return match.length;
  }

  function renderBays(orders) {
    const working = orders.filter((order) => order.state < 4);
    const unassigned = working.filter((order) => order.bay === null);
    const busy = working.filter((order) => order.bay !== null).length;
    $('#bay-count').textContent = `${busy} de ${bays.length} rampas con auto · ${unassigned.length} ${unassigned.length === 1 ? 'auto espera' : 'autos esperan'} rampa`;
    $('#bay-grid').innerHTML = bays.map((name, index) => {
      const order = working.find((item) => item.bay === index);
      return `<section class="bay surface ${order ? 'is-busy' : 'is-free'}" aria-label="Rampa ${index + 1}, ${name}, ${order ? 'con auto' : 'libre'}"><header><span class="bay-num" aria-hidden="true">${index + 1}</span><div><h3>Rampa ${index + 1}</h3><p>${name}</p></div>${order ? chip('Con auto', 'garage', 'i2') : chip('Libre', 'check', 'i1')}</header>
        ${order ? orderCard(order) : `<div class="bay-free"><p><strong>Rampa libre.</strong> ${unassigned.length ? 'Puedes meter aquí un auto que está esperando.' : 'Ningún auto espera rampa. Cuando llegue uno, regístralo en Agenda.'}</p>${unassigned.length ? `<button class="btn primary small" type="button" data-bay="${index}" aria-label="Poner un auto en la rampa ${index + 1}">Poner un auto aquí</button>` : '<a class="btn outline small" href="#agenda-interna">Consultar llegadas</a>'}</div>`}</section>`;
    }).join('');
    $('#bay-unassigned').innerHTML = `<h3>Autos esperando rampa</h3><div class="unassigned-grid">${unassigned.length ? unassigned.map((order) => orderCard(order, true)).join('') : '<div class="notice"><p>Todas las órdenes activas tienen rampa. Registra la próxima llegada en Agenda.</p><a class="text-btn" href="#agenda-interna">Consultar agenda</a></div>'}</div>`;
  }

  function arrivalButton(item) {
    return `<button class="btn primary small" type="button" data-receive="${item.id}" aria-label="Registrar llegada · ${item.id}">Registrar llegada</button>`;
  }

  function renderAppointments(data) {
    const date = dateFilter.value;
    const entries = data.bookings.filter((item) => !date || item.date === date).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    $('#recepcion-lista').innerHTML = entries.length ? `<ul class="appointments">${entries.map((item) => {
      const order = data.orders.find((record) => record.id === item.id);
      return `<li><div><span class="mono">${item.time}</span><small>${dateLabel(item.date)}</small></div><div><strong>${escape(item.car)}</strong><small>${service(item.serviceId).name} · ${escape(item.name)}</small></div><div class="appointment-state"><span class="mono">${item.id}</span>${order ? status(order.state) : chip('Esperando llegada', 'calendar', 'i2')}</div>
        ${order ? orderButtons(order) : arrivalButton(item)}</li>`;
    }).join('')}</ul>` : `<div class="empty"><p>${date ? 'Sin citas para esta fecha. Elige otro día o borra el filtro.' : 'Sin citas registradas. Elige un servicio y horario para agendar.'}</p><div class="actions">${date ? '<button class="btn primary small" type="button" data-action="clear-date">Ver todas las citas</button>' : ''}<a class="btn ${date ? 'outline' : 'primary'} small" href="index.html#agenda">Agendar cita</a></div></div>`;
  }

  function renderNow(data) {
    const time = workshopMinutes();
    const day = today();
    const received = new Set(data.orders.map((order) => order.id));
    const arrivals = data.bookings.filter((item) => item.date === day && !received.has(item.id)).map((item) => {
      const [hour, minute] = item.time.split(':').map(Number);
      return { item, offset: hour * 60 + minute - time };
    }).filter(({ offset }) => offset <= 60).sort((a, b) => (a.offset < 0) - (b.offset < 0) || a.offset - b.offset);
    const orders = data.orders.filter((order) => order.state < 4).sort((a, b) => a.state - b.state);
    const work = [...arrivals.map(({ item, offset }) => ({ item, offset })), ...orders.map((item) => ({ item }))];
    nowList.innerHTML = work.length ? `<ul class="now-items">${work.slice(0, 4).map(({ item, offset }) => {
      const hasArrival = offset !== undefined;
      return `<li><div><strong>${escape(item.car)}</strong><p><span class="mono">${item.id}</span> · ${service(item.serviceId).name}</p>${hasArrival ? chip(`${offset < 0 ? 'Llegada pendiente' : 'Cita'} · ${item.time}`, 'calendar', 'i2') : status(item.state)}</div>${hasArrival ? arrivalButton(item) : orderButtons(item)}</li>`;
    }).join('')}</ul><div class="actions now-links">${arrivals.length ? '<a class="text-btn" href="#agenda-interna">Consultar agenda</a>' : ''}${orders.length ? '<button class="text-btn" type="button" data-action="go-board">Consultar todas las órdenes</button>' : ''}</div>` : '<div class="empty"><p>Sin llegadas en la próxima hora ni órdenes pendientes. Consulta la agenda para preparar las siguientes visitas.</p><a class="btn primary small" href="#agenda-interna">Consultar agenda</a></div>';
    nowList.setAttribute('aria-busy', 'false');
  }

  function render() {
    const data = read();
    const day = today();
    const daily = data.orders.filter((order) => order.day === day);
    const waiting = data.orders.filter((order) => order.state === 2).length;
    const occupied = data.orders.filter((order) => order.state < 4 && order.bay !== null).length;
    const ready = data.orders.filter((order) => order.state === 4 && order.history[4] && dayKey(order.history[4]) === day).length;
    const metrics = [
      [daily.length, daily.length === 1 ? 'vehículo recibido hoy' : 'vehículos recibidos hoy', 'clipboard'],
      [waiting, waiting === 1 ? 'presupuesto por autorizar' : 'presupuestos por autorizar', 'clock'],
      [occupied, occupied === 1 ? 'rampa ocupada' : 'rampas ocupadas', 'garage'],
      [ready, ready === 1 ? 'vehículo listo hoy' : 'vehículos listos hoy', 'check']
    ];
    renderNow(data);
    $('#resumen-dia').innerHTML = metrics.map(([value, label, symbol]) => `<p class="metric surface"><span><strong class="mono">${value}</strong> ${label}</span><span class="icon-block">${icon(symbol)}</span></p>`).join('');
    $('#resumen-dia').setAttribute('aria-busy', 'false');
    renderBoard(data.orders);
    renderBays(data.orders);
    renderAppointments(data);
  }

  function setView(focus = false) {
    const hash = location.hash.slice(1);
    const view = Object.hasOwn(titles, hash) ? hash : 'tablero';
    $('#admin-title').textContent = titles[view];
    document.querySelectorAll('[data-view]').forEach((link) => {
      if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.querySelectorAll('.admin-pane').forEach((pane) => { pane.hidden = pane.id !== view; });
    $('#contenido').dataset.view = view;
    if (focus) { $('#admin-title').tabIndex = -1; $('#admin-title').focus({ preventScroll: true }); window.scrollTo(0, 0); }
  }

  function partRow([name, cost, quantity] = ['', '', 1]) {
    return `<div class="part-row"><label>Refacción<input class="part-name" maxlength="72" value="${escape(name)}" required></label>
      <label>Cantidad<input class="part-qty" type="number" min="1" max="99" value="${quantity}" required></label>
      <label>Precio por pieza · DEMO<input class="part-cost" type="number" min="0" max="100000" step="0.01" value="${cost}" required></label>
      <button type="button" class="btn outline small" data-remove>Quitar<span class="sr-only"> refacción</span></button></div>`;
  }

  function formTotal(form) {
    const parts = Array.from(form.querySelectorAll('.part-row'), (row) => [$('.part-name', row).value.trim(), Number($('.part-cost', row).value), Number($('.part-qty', row).value)]);
    return { parts, labor: Number($('#labor').value) };
  }

  function isBayTaken(data, index, id) {
    return data.orders.some((order) => order.id !== id && order.state < 4 && order.bay === index);
  }

  function reportDetail(message) {
    const note = $('#detalle-error');
    note.className = 'notice error';
    note.textContent = message;
    note.hidden = !message;
  }

  function openDetail(id, section = 'close') {
    const data = read();
    const order = data.orders.find((item) => item.id === id);
    if (!order) { announce('No se encontró la orden.', true); return; }
    activeOrder = id;
    orderSnapshot = JSON.stringify(order);
    const locked = order.state >= 3;
    const action = ['Pasar a diagnóstico', 'Solicitar autorización', '', 'Marcar listo para entrega', ''][order.state];
    const next = action ? `<button class="btn primary" name="action" value="advance" type="submit">${action}</button>` : '<button class="btn primary" id="wa-preparar" type="button">Avisar por WhatsApp</button>';
    detail.innerHTML = `<div class="detail-top"><div><p class="eyebrow mono">${order.id} · DEMO</p><h2 id="detalle-title">${escape(order.car)}</h2><p>${service(order.serviceId).name} · ${escape(order.name)}</p></div><button class="btn outline" id="detalle-cerrar" type="button">Cerrar</button></div>
      <div class="detail-bar">${status(order.state)}<a class="text-btn" href="${folioLink(id)}">Ver seguimiento</a></div>
      <form id="detalle-form"><div class="detail-section"><h3>Revisión del vehículo</h3><label>Diagnóstico<textarea id="diagnostico" maxlength="700" rows="3" placeholder="Describe los hallazgos para el cliente.">${escape(order.diagnosis)}</textarea></label>
      <div class="inspection-editor">${checklist.map((item, index) => `<div class="field"><label for="revision-${index}">${item}</label><select id="revision-${index}" data-check>${inspections.map((text, value) => `<option value="${value}" ${value === order.checks[index] ? 'selected' : ''}>${text}</option>`).join('')}</select><div aria-hidden="true">${inspection(order.checks[index])}</div></div>`).join('')}</div>
      ${order.state === 4 ? '' : `<label>Rampa<select id="bahia-select"><option value="">Sin asignar</option>${bays.map((name, index) => `<option value="${index}" ${order.bay === index ? 'selected' : ''} ${isBayTaken(data, index, id) ? 'disabled' : ''}>${index + 1} · ${name}${isBayTaken(data, index, id) ? ' (ocupada)' : ''}</option>`).join('')}</select></label>`}</div>
      <div class="detail-section"><h3>Refacciones y mano de obra</h3>${locked ? `<dl class="budget-lines">${order.parts.map(([name, cost, quantity]) => `<div><dt>${escape(name)} × ${quantity}</dt><dd>${price(cost * quantity)}</dd></div>`).join('')}<div><dt>Mano de obra</dt><dd>${price(order.labor)}</dd></div></dl>` : `<div id="partes">${order.parts.map(partRow).join('')}</div><p class="notice" id="partes-vacio" ${order.parts.length ? 'hidden' : ''}>Sin refacciones. Agrega las piezas necesarias o captura solo la mano de obra.</p><button class="btn outline small" id="agregar-pieza" type="button">Agregar refacción</button><label class="labor">Mano de obra · DEMO<input id="labor" type="number" min="0" max="100000" step="0.01" value="${order.labor}" required></label>`}
      <p class="detail-total"><span>Total del presupuesto</span><strong id="detalle-total" class="mono">${price(total(order))}</strong></p></div>
      ${order.state === 2 ? '<p class="notice">La orden avanzará cuando el cliente autorice desde Seguimiento.</p>' : ''}
      <p class="notice error" id="detalle-error" role="alert" hidden></p>
      <div class="actions detail-actions"><button class="btn outline" name="action" value="save" type="submit">Guardar cambios</button>${next}</div></form>
      <details class="whatsapp" id="whatsapp"><summary>${icon('message')} Aviso para WhatsApp</summary><label>Mensaje para el cliente<textarea id="wa-texto" rows="4" readonly>${escape(makeMessage(order))}</textarea></label><p>Revisa el aviso. Elige al destinatario desde WhatsApp.</p><div class="actions"><a class="btn primary small" id="wa-abrir" href="https://wa.me/?text=${encodeURIComponent(makeMessage(order))}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a><button class="btn outline small" id="wa-copiar" type="button">Copiar aviso</button></div><p id="wa-status" role="status"></p></details>`;
    if (!dialog.open) dialog.showModal();
    dialog.append(toast.node);
    if (section === 'message') openMessage();
    else if (section) $({ close: '#detalle-cerrar', budget: '#diagnostico', bay: '#bahia-select' }[section], detail)?.focus();
  }

  function openMessage() {
    $('#whatsapp').open = true;
    $('#wa-texto').focus();
  }

  function makeMessage(order) {
    const notes = { 2: `Ya puedes revisar y autorizar el presupuesto de ${price(total(order))} desde Seguimiento.`, 4: 'El vehículo está listo para recoger.' };
    const url = location.protocol === 'file:' ? 'Seguimiento de RPM' : new URL(folioLink(order.id), location.href).href;
    return `DEMO · datos de ejemplo\nHola, ${order.name}. Orden ${order.id} (${order.car}). Estado: ${statuses[order.state].name}. ${notes[order.state] || 'Consulta el avance de tu orden.'}\n${url}`;
  }

  function receive(id) {
    const outcome = change((data) => {
      const prior = data.orders.find((item) => item.id === id);
      if (prior) return { order: prior, created: false };
      const booking = data.bookings.find((item) => item.id === id);
      if (!booking) return null;
      const entry = bookingToOrder(booking);
      data.orders.push(entry);
      return { order: entry, created: true };
    });
    if (!outcome) { announce('No se encontró la cita. Consulta la agenda actualizada.', true); return; }
    render();
    openDetail(id);
    if (outcome.created) savedOrder(null, outcome.order, `Llegada registrada para ${id}.`);
  }

  function updateOrder(id, update) {
    return change((data) => {
      const order = data.orders.find((item) => item.id === id);
      if (!order) return { error: 'La orden ya no está disponible. Consulta las órdenes actuales.' };
      const previous = JSON.parse(JSON.stringify(order));
      const error = update(order, data);
      return error ? { error } : { previous, saved: order };
    });
  }

  function savedOrder(previous, saved, message) {
    const snapshot = JSON.parse(JSON.stringify(saved));
    announce('');
    toast.show(message, () => {
      const inDetail = dialog.open && activeOrder === saved.id;
      if (inDetail && hasDraftEdits() && !window.confirm('¿Deshacer la acción y descartar los cambios sin guardar en este detalle?')) return false;
      const error = revertOrder(previous, snapshot);
      if (!error && previous && returnTarget?.scope.id === 'board' && mobileState === snapshot.state) mobileState = previous.state;
      render();
      if (inDetail && !error) {
        if (previous) openDetail(saved.id, false);
        else dialog.close();
      }
      return error;
    }, true);
  }

  function orderEdits(form) {
    const bay = $('#bahia-select')?.value ?? '';
    return { diagnosis: $('#diagnostico').value.trim(), checks: Array.from(form.querySelectorAll('[data-check]'), (node) => Number(node.value)), bay: bay === '' ? null : Number(bay), ...($('#labor') ? formTotal(form) : {}) };
  }

  function hasDraftEdits() {
    const original = JSON.parse(orderSnapshot);
    return Object.entries(orderEdits($('#detalle-form'))).some(([field, value]) => JSON.stringify(original[field]) !== JSON.stringify(value));
  }

  function saveOrder(form, advance) {
    const edits = orderEdits(form);
    const result = updateOrder(activeOrder, (order, data) => {
      if (JSON.stringify(order) !== orderSnapshot) return 'La orden cambió en otra vista. Cierra y vuelve a abrir el detalle para revisar los cambios.';
      if (edits.bay !== null && isBayTaken(data, edits.bay, order.id)) return 'Esa rampa ya está ocupada. Elige otra rampa.';
      if (edits.parts?.some(([name]) => !name)) return 'Escribe el nombre de cada refacción.';
      const next = order.state + 1;
      if (advance && next === 2 && (!edits.diagnosis || total(edits) <= 0)) return 'Registra un diagnóstico y un presupuesto mayor a cero antes de solicitar autorización.';
      if (order.state === 2 && total(edits) <= 0) return 'El presupuesto en autorización debe tener un total mayor a cero.';
      Object.assign(order, edits);
      if (advance) setState(order, next);
      return '';
    });
    if (result.error) { reportDetail(result.error); return; }
    if (advance && returnTarget?.scope.id === 'board') mobileState = result.saved.state;
    render();
    openDetail(activeOrder, false);
    savedOrder(result.previous, result.saved, advance ? `Orden ${activeOrder} · ${statuses[result.saved.state].name}.` : `Cambios guardados en ${activeOrder}.`);
  }

  function advanceCard(id, expected) {
    const result = updateOrder(id, (order) => {
      if (order.state !== expected || ![0, 3].includes(expected)) return 'El estado cambió. Elige la siguiente acción en la tarjeta actualizada.';
      setState(order, expected + 1);
      return '';
    });
    if (!result.error && returnTarget.scope.id === 'board') mobileState = result.saved.state;
    render();
    if (result.error) { announce(result.error, true); restoreTarget(); return; }
    savedOrder(result.previous, result.saved, `Orden ${id} · ${statuses[result.saved.state].name}.`);
  }

  function openBay(index) {
    const orders = read().orders.filter((order) => order.state < 4 && order.bay === null);
    if (!orders.length) { announce('Registra una llegada para tener un vehículo que asignar.', true); return; }
    targetBay = index;
    $('#asignar-title').textContent = `Asignar vehículo a rampa ${index + 1}`;
    $('#asignar-orden').innerHTML = `<option value="">Selecciona un vehículo</option>${orders.map((order) => `<option value="${order.id}">${escape(order.car)} · ${order.id}</option>`).join('')}`;
    $('#asignar-error').hidden = true;
    bayDialog.showModal();
    $('#asignar-orden').focus();
  }

  detail.addEventListener('submit', (event) => {
    event.preventDefault();
    saveOrder(event.target, event.submitter?.value === 'advance');
  });

  function refreshParts() {
    if (!$('#labor')) return;
    $('#detalle-total').textContent = price(total(formTotal($('#detalle-form'))));
    $('#partes-vacio').hidden = !!$('.part-row', detail);
  }

  detail.addEventListener('input', refreshParts);
  detail.addEventListener('change', (event) => {
    if (event.target.matches('[data-check]')) event.target.nextElementSibling.innerHTML = inspection(Number(event.target.value));
  });
  detail.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'detalle-cerrar') dialog.close();
    if (button.id === 'wa-preparar') openMessage();
    if (button.id === 'agregar-pieza') {
      const parts = $('#partes');
      parts.insertAdjacentHTML('beforeend', partRow());
      const row = parts.lastElementChild;
      refreshParts();
      $('input', row).focus();
      toast.show('Refacción agregada al presupuesto.', () => {
        if (!dialog.open || !row.isConnected) return 'El presupuesto cambió. Abre el detalle para revisarlo.';
        if ($('.part-name', row).value || $('.part-cost', row).value || $('.part-qty', row).value !== '1') {
          if (!window.confirm('¿Quitar la refacción y descartar lo que escribiste en esta fila?')) return false;
        }
        row.remove();
        refreshParts();
        button.focus();
        return '';
      });
    }
    if (button.hasAttribute('data-remove')) {
      const row = button.closest('.part-row');
      const parts = row.parentElement;
      const following = row.nextElementSibling;
      const name = $('.part-name', row).value.trim();
      if (!window.confirm(name ? `¿Quitar «${name}» del presupuesto?` : '¿Quitar esta fila del presupuesto?')) return;
      row.remove();
      refreshParts();
      $('#agregar-pieza').focus();
      toast.show('Refacción quitada del presupuesto.', () => {
        if (!dialog.open || !parts.isConnected) return 'El presupuesto cambió. Abre el detalle para revisarlo.';
        parts.insertBefore(row, following?.parentElement === parts ? following : null);
        refreshParts();
        button.focus();
        return '';
      });
    }
    if (button.id === 'wa-copiar') {
      const field = $('#wa-texto');
      const note = $('#wa-status');
      try { await navigator.clipboard.writeText(field.value); note.textContent = 'Aviso copiado.'; }
      catch { field.focus(); field.select(); note.textContent = 'Texto seleccionado. Usa la función de copiar del dispositivo.'; }
    }
  });

  function rememberTarget(button) {
    returnTarget = {
      element: button,
      scope: button.closest('#ahora-lista, #board, #bay-grid, #bay-unassigned, #recepcion-lista'),
      id: button.dataset.order || button.dataset.receive,
      action: button.dataset.orderAction,
      bay: button.dataset.bay
    };
  }

  function restoreTarget() {
    const pane = $('.admin-pane:not([hidden])');
    if (returnTarget) {
      const { element, scope, id, action, bay } = returnTarget;
      const actions = id ? Array.from(scope.querySelectorAll(`[data-order="${id}"], [data-receive="${id}"]`)) : [$(`[data-bay="${bay}"]`, scope)];
      const target = [element, actions.find((node) => node?.dataset.orderAction === action), ...actions].find((node) => node?.isConnected && node.getClientRects().length);
      if (target) { target.focus(); return; }
      if (scope === nowList) { focusHeading($('#ahora-title')); return; }
    }
    focusHeading($('h2', pane));
  }

  main.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { order, orderAction, receive: arrival, bay, action } = button.dataset;
    if (order || arrival || bay !== undefined) rememberTarget(button);
    if (orderAction === 'advance') advanceCard(order, Number(button.dataset.state));
    else if (order) openDetail(order, orderAction === 'detail' ? 'close' : orderAction);
    if (arrival) receive(arrival);
    if (bay !== undefined) openBay(Number(bay));
    if (action === 'clear-search') { search.value = ''; renderBoard(read().orders); search.focus(); }
    if (action === 'clear-date') { dateFilter.value = ''; renderAppointments(read()); dateFilter.focus(); }
    if (action === 'go-board') {
      if (location.hash !== '#tablero') location.hash = 'tablero';
      else focusHeading($('#tablero-title'));
    }
    if (button.dataset.filter !== undefined) {
      mobileState = Number(button.dataset.filter);
      renderBoard(read().orders);
      $(`[data-filter="${mobileState}"]`).focus();
    }
  });

  closeOnEscape(dialog);
  closeOnEscape(bayDialog);
  dialog.addEventListener('close', () => {
    main.append(toast.node);
    restoreTarget();
    activeOrder = '';
  });
  $('#asignar-cerrar').addEventListener('click', () => bayDialog.close());
  bayDialog.addEventListener('close', () => { if (!toast.node.contains(document.activeElement)) restoreTarget(); });
  $('#asignar-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const id = $('#asignar-orden').value;
    const result = updateOrder(id, (order, data) => {
      if (order.bay !== null || order.state === 4) return 'El vehículo ya no está disponible para asignar. Cierra y vuelve a abrir para consultar los cambios.';
      if (isBayTaken(data, targetBay, id)) return 'La rampa ya está ocupada. Cierra y elige otra.';
      order.bay = targetBay;
      return '';
    });
    if (result.error) {
      $('#asignar-error').textContent = result.error;
      $('#asignar-error').hidden = false;
      return;
    }
    bayDialog.close();
    render();
    savedOrder(result.previous, result.saved, `Vehículo ${id} asignado a rampa ${targetBay + 1}.`);
  });

  let helpDismissed = false;
  try { helpDismissed = localStorage.getItem(helpKey) === '1'; } catch { /* Disponible durante esta visita. */ }
  help.hidden = helpDismissed;
  $('#ayuda-descartar').addEventListener('click', () => {
    try { localStorage.setItem(helpKey, '1'); } catch { /* Se descarta durante esta visita. */ }
    help.hidden = true;
    toast.show('Ayuda descartada.', () => {
      try { localStorage.removeItem(helpKey); } catch { /* Se vuelve a mostrar durante esta visita. */ }
      help.hidden = false;
      focusHeading($('#ayuda-title'));
      return '';
    }, true);
  });

  $('#orden-leyenda').innerHTML = `<strong>Estados de una orden</strong><div>${statuses.map((_, index) => status(index)).join('')}</div>`;
  search.addEventListener('input', () => {
    const count = renderBoard(read().orders);
    if (search.value && !$('.board-column.is-selected .order-card')) {
      const next = Array.from(board.children).findIndex((node) => $('.order-card', node));
      if (next >= 0) { mobileState = next; renderBoard(read().orders); }
    }
    announce(count === 1 ? 'Una orden coincide.' : `${count} órdenes coinciden.`);
  });
  dateFilter.addEventListener('change', () => renderAppointments(read()));
  window.addEventListener('hashchange', () => setView(true));
  window.addEventListener('storage', (event) => { if (event.key === key) render(); });
  window.addEventListener('pageshow', (event) => { if (event.persisted) render(); });
  $('#fecha-panel').textContent = dateLabel(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  dateFilter.value = '';
  setView();
  setTimeout(() => { render(); announce('Panel de taller disponible.'); }, 80);
  setInterval(() => { if (!nowList.contains(document.activeElement)) renderNow(read()); }, 60000);
}());
