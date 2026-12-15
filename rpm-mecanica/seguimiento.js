(function () {
  'use strict';

  const { $, read, change, key, escape, service, statuses, checklist, stamp, total, price, status, inspection, chip, icon, dateLabel, setState, revertOrder, fieldError, focusHeading, closeOnEscape, feedback } = RPM;
  const input = $('#folio');
  const message = $('#folio-mensaje');
  const result = $('#orden-publica');
  const dialog = $('#aprobar-dialog');
  const error = $('#folio-error');
  const toast = feedback(() => (result.hidden ? input : $('h2', result)).focus());
  $('#contenido').append(toast.node);
  let folio = '';
  let lookupTimer;
  let reviewed = '';

  function notice(text, type = '') {
    message.hidden = !text;
    message.textContent = text;
    message.className = `notice ${type}`;
  }

  function budgetVersion(order) {
    return JSON.stringify([order.id, order.diagnosis, order.parts, order.labor]);
  }

  function showBooking(booking) {
    result.innerHTML = `<article class="surface booking-ticket"><p class="eyebrow">Cita ${booking.id} · DEMO</p><h2 tabindex="-1">${escape(booking.car)}</h2>${chip('Cita confirmada', 'calendar', 'i1')}
      <dl class="facts"><div><dt>Servicio</dt><dd>${service(booking.serviceId).name}</dd></div>
      <div><dt>Horario en Puebla</dt><dd>${dateLabel(booking.date)} · ${booking.time}</dd></div></dl><p>En la demo, presenta este folio en recepción a la hora de tu cita. Cuando el taller reciba el auto podrás consultar el avance con el mismo folio.</p></article>`;
  }

  function showOrder(order) {
    const budget = order.state >= 2 && total(order) > 0;
    const actualStage = statuses[order.state];
    result.innerHTML = `<div class="surface order-banner"><div><p class="eyebrow mono">Orden ${order.id}</p><h2 tabindex="-1">${escape(order.car)}</h2><p>${service(order.serviceId).name}</p></div>${status(order.state)}
      <p class="order-next">${actualStage.text}</p>${budget && order.state === 2 ? '<button class="btn primary" id="revisar-presupuesto" type="button">Revisar presupuesto</button>' : ''}</div>
      <div class="tracking-grid"><section class="surface timeline-card" aria-labelledby="timeline-title"><h3 id="timeline-title">Avance de la orden</h3>
        <ol class="timeline">${statuses.map((stage, index) => `<li class="${index < order.state ? 'past' : ''}" ${index === order.state ? 'aria-current="step"' : ''}>
          <span class="timeline-marker" aria-hidden="true">${icon(index < order.state ? 'check' : index === order.state ? stage.icon : 'clock')}</span><div><b>${stage.name}</b>
          <small>${index === order.state ? 'Etapa actual · ' : ''}${order.history[index] ? stamp(order.history[index]) : 'Pendiente'}</small></div></li>`).join('')}</ol>
        </section><div class="order-stack"><section class="surface check-card" aria-labelledby="check-title"><h3 id="check-title">Puntos de revisión</h3>
          <ul class="checklist">${checklist.map((item, index) => `<li><span>${item}</span>${inspection(order.checks[index])}</li>`).join('')}</ul>
          ${order.state >= 2 && order.diagnosis ? `<p class="diagnosis">${escape(order.diagnosis)}</p>` : ''}
        </section><section class="surface budget-card" aria-labelledby="presupuesto-title"><h3 id="presupuesto-title">Presupuesto</h3>
        ${budget ? `<dl class="budget-lines">${order.parts.map(([name, cost, quantity]) => `<div><dt>${escape(name)} <small>× ${quantity}</small></dt><dd>${price(cost * quantity)}</dd></div>`).join('')}
        <div><dt>Mano de obra</dt><dd>${price(order.labor)}</dd></div><div class="total"><dt>Total</dt><dd>${price(total(order))}</dd></div></dl>` : '<p class="notice">El presupuesto aparecerá después del diagnóstico. Guarda tu folio para volver a consultarlo.</p>'}
        ${budget && order.state === 2 ? `<button class="btn primary" id="aprobar" type="button">${icon('check')}Autorizar presupuesto</button>` : ''}
        ${order.approved ? `<p class="notice success">${icon('check')} Presupuesto autorizado · ${stamp(order.approved.at)}</p>` : ''}
        </section></div></div>`;

    const approve = $('#aprobar');
    if (approve) {
      $('#revisar-presupuesto').addEventListener('click', () => focusHeading($('#presupuesto-title')));
      approve.addEventListener('click', () => {
        reviewed = budgetVersion(order);
        $('#aprobar-copy').textContent = `Vas a autorizar ${price(total(order))} para la orden ${order.id}.`;
        dialog.showModal();
        $('#aprobar-cancelar').focus();
      });
    }
  }

  function render(focus = false) {
    const data = read();
    const order = data.orders.find((item) => item.id === folio);
    const booking = data.bookings.find((item) => item.id === folio);
    result.setAttribute('aria-busy', 'false');
    result.hidden = !order && !booking;
    if (order || booking) fieldError(input, error);
    if (order) { showOrder(order); notice(`Orden ${folio} encontrada. Estado: ${statuses[order.state].name}.`, 'sr-only'); }
    else if (booking) { showBooking(booking); notice(`Cita ${folio} encontrada.`, 'sr-only'); }
    else { notice(''); fieldError(input, error, `No encontramos ${folio}. Revisa el folio o prueba con RPM-1043.`); }
    if (focus) (result.hidden ? input : $('h2', result)).focus();
  }

  function lookup(value) {
    clearTimeout(lookupTimer);
    const normalized = value.trim().toUpperCase();
    folio = /^\d{4,}$/.test(normalized) ? `RPM-${normalized}` : normalized;
    input.value = folio;
    result.hidden = true;
    fieldError(input, error);
    if (!/^RPM-\d{4,}$/.test(folio)) {
      notice('');
      result.setAttribute('aria-busy', 'false');
      fieldError(input, error, 'Escribe un folio como RPM-1043. Lo encuentras en la confirmación de tu cita.');
      input.focus();
      return;
    }
    result.setAttribute('aria-busy', 'true');
    notice('Buscando la orden…');
    lookupTimer = setTimeout(() => render(true), 160);
  }

  $('#folio-form').addEventListener('submit', (event) => { event.preventDefault(); lookup(input.value); });
  input.addEventListener('input', () => fieldError(input, error));
  $('#folio-demo').addEventListener('click', () => lookup('RPM-1043'));
  closeOnEscape(dialog);
  dialog.addEventListener('close', () => { if ($('#aprobar') && !toast.node.contains(document.activeElement)) $('#aprobar').focus(); });
  $('#aprobar-cancelar').addEventListener('click', () => dialog.close());
  $('#aprobar-confirmar').addEventListener('click', () => {
    const record = change((data) => {
      const order = data.orders.find((item) => item.id === folio);
      if (!order || order.state !== 2 || order.approved || budgetVersion(order) !== reviewed || total(order) <= 0) return null;
      const previous = JSON.parse(JSON.stringify(order));
      order.approved = { at: new Date().toISOString(), amount: total(order) };
      setState(order, 3);
      return { previous, saved: JSON.parse(JSON.stringify(order)) };
    });
    dialog.close();
    render();
    if (record) {
      toast.show('Autorización registrada. La orden pasó a En reparación.', () => {
        const conflict = revertOrder(record.previous, record.saved);
        render();
        return conflict;
      }, true);
    } else {
      notice('La orden cambió. Revisa el presupuesto actualizado.', 'error');
      focusHeading(message);
    }
  });
  window.addEventListener('storage', (event) => { if (event.key === key && /^RPM-\d{4,}$/.test(folio) && !dialog.open) render(); });
  window.addEventListener('pageshow', (event) => { if (event.persisted && /^RPM-\d{4,}$/.test(folio)) render(); });

  const initial = new URLSearchParams(location.search).get('folio');
  if (initial) lookup(initial);
}());
