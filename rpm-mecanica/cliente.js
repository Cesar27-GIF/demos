(function () {
  'use strict';

  const { $, services, service, icon, escape, opts, key, today, addDays, dateLabel, money, available, change, folioLink, chip, fieldError, feedback } = RPM;
  const booking = $('#agenda-form');
  const serviceSelect = $('#agenda-servicio');
  const quoteSelect = $('#cot-servicio');
  const quoteResult = $('#cot-resultado');
  const quoteBooking = $('#cot-agendar');
  const quoteSubmit = $('#cot-form button');
  const dayGrid = $('#agenda-dias');
  const slotGrid = $('#agenda-horas');
  const confirmation = $('#agenda-exito');
  const auto = $('#agenda-auto');
  const year = $('#agenda-anio');
  const customer = $('#agenda-nombre');
  const toast = feedback(() => $('h3', currentStep === 4 ? confirmation : $(`[data-step="${currentStep}"]`)).focus());
  $('#contenido').append(toast.node);
  let currentStep = 1;
  let selection = { date: '', time: '' };
  let slotTimer;

  serviceSelect.innerHTML = quoteSelect.innerHTML = opts;
  $('#servicios-lista').innerHTML = services.map((item) => `<article class="service-card">
    <span class="service-icon">${icon(item.icon)}</span><h3>${item.name}</h3><p>${item.info}</p>
    <a class="btn primary small" href="#agenda" data-agenda="${item.id}" aria-label="Agendar servicio · ${item.name}">Agendar servicio</a>
  </article>`).join('');

  const rotor = $('.rotor');
  const brake = $('.rotor-toggle', rotor);
  const rotorStatus = $('#rotor-status');
  brake.addEventListener('click', () => {
    const braking = rotor.classList.toggle('is-braking');
    brake.setAttribute('aria-pressed', String(braking));
    $('span', brake).textContent = braking ? 'Soltar freno' : 'Aplicar freno';
    rotorStatus.textContent = braking
      ? 'Las balatas presionan el disco por ambos lados.'
      : 'Las balatas se separan al soltar el freno.';
  });
  brake.hidden = false;

  if ('IntersectionObserver' in window && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        target.classList.add('section-enter');
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('[data-reveal]').forEach((section) => observer.observe(section));
  }

  function errorFor(id, text = '') {
    fieldError($(`#${id}`), $(`#${id}-error`), text);
  }

  function validate(fields) {
    let first;
    fields.forEach(([control, message]) => {
      errorFor(control.id, message);
      if (message && !first) first = control;
    });
    first?.focus();
    return !first;
  }

  function renderSummary() {
    const vehicle = [auto.value.trim(), year.value].filter(Boolean).join(' ');
    const schedule = selection.date ? `${dateLabel(selection.date)} · ${selection.time || 'Falta elegir hora'}` : 'Por elegir';
    $('#agenda-resumen').innerHTML = `<div><dt>Servicio</dt><dd>${service(serviceSelect.value)?.name || 'Por elegir'}</dd></div>
      <div><dt>Vehículo</dt><dd>${vehicle ? escape(vehicle) : 'Por indicar'}</dd></div><div><dt>Horario</dt><dd>${schedule}</dd></div>`;
  }

  function showStep(next, focus = true) {
    const backwards = next < currentStep;
    currentStep = next;
    booking.querySelectorAll('[aria-invalid="true"]').forEach((control) => errorFor(control.id));
    document.querySelectorAll('#agenda-pasos li').forEach((node, index) => {
      if (index + 1 === next) node.setAttribute('aria-current', 'step');
      else node.removeAttribute('aria-current');
      node.classList.toggle('is-done', index + 1 < next);
    });
    booking.querySelectorAll('[data-step]').forEach((node) => {
      const active = Number(node.dataset.step) === next;
      node.hidden = !active;
      node.querySelectorAll('input, select, button').forEach((control) => { control.disabled = !active || control.dataset.taken === 'true'; });
      if (active && focus) {
        node.style.setProperty('--step-offset', backwards ? '-4px' : '4px');
        node.classList.add('step-enter');
        $('h3', node).focus();
      }
      else node.classList.remove('step-enter');
    });
    booking.hidden = next === 4;
    confirmation.hidden = next !== 4;
    renderSummary();
    if (next === 4 && focus) { confirmation.classList.add('step-enter'); $('h3', confirmation).focus(); }
  }

  function renderDates() {
    const dates = Array.from({ length: 8 }, (_, index) => addDays(today(), index + 1));
    if (!dates.includes(selection.date)) selection = { date: '', time: '' };
    dayGrid.innerHTML = dates.map((date) => `<label class="choice date-choice">
      <input type="radio" name="dia" value="${date}" aria-label="${dateLabel(date)}" aria-describedby="agenda-dia-error" ${date === selection.date ? 'checked' : ''}>
      <span><b>${dateLabel(date, { day: 'numeric' })}</b><small>${dateLabel(date, { weekday: 'short', month: 'short' })}</small></span>
    </label>`).join('');
    renderSlots();
  }

  function renderSlots() {
    const slots = available(selection.date);
    if (!slots.some((slot) => slot.free && slot.time === selection.time)) selection.time = '';
    renderSummary();
    slotGrid.setAttribute('aria-busy', 'false');
    if (!selection.date) {
      slotGrid.innerHTML = '<p class="notice">Elige un día para consultar horarios.</p>';
      return;
    }
    if (!slots.some((slot) => slot.free)) {
      slotGrid.innerHTML = '<p class="notice" role="status">No hay horarios disponibles para ese día. Elige otra fecha.</p>';
      return;
    }
    slotGrid.innerHTML = `<p class="sr-only" role="status">${slots.filter((slot) => slot.free).length} horarios disponibles</p><div class="slot-grid">${slots.map((slot) => `<label class="choice">
      <input type="radio" name="hora" value="${slot.time}" aria-label="${slot.time}, ${slot.free ? 'disponible' : 'ocupado'}" aria-describedby="agenda-hora-error" ${slot.time === selection.time ? 'checked' : ''} ${slot.free ? '' : 'disabled data-taken="true"'}>
      <span><b class="mono">${slot.time}</b><small>${icon(slot.free ? 'check' : 'close')}${slot.free ? 'Disponible' : 'Ocupado'}</small></span>
    </label>`).join('')}</div>`;
  }

  function openBooking(serviceId) {
    if (currentStep === 4) resetBooking();
    serviceSelect.value = serviceId;
    showStep(1);
  }

  function resetBooking() {
    booking.reset();
    selection = { date: '', time: '' };
    showStep(1);
  }

  function slotError(text) {
    errorFor('agenda-hora', text);
    ($('input:not(:disabled)', slotGrid) || $('.date-choice input:checked', dayGrid))?.focus();
  }

  dayGrid.addEventListener('change', (event) => {
    selection = { date: event.target.value, time: '' };
    errorFor('agenda-dia');
    errorFor('agenda-hora');
    renderSummary();
    clearTimeout(slotTimer);
    slotGrid.setAttribute('aria-busy', 'true');
    slotGrid.innerHTML = '<p class="notice" role="status">Consultando horarios…</p>';
    slotTimer = setTimeout(renderSlots, 140);
  });
  slotGrid.addEventListener('change', (event) => { selection.time = event.target.value; errorFor('agenda-hora'); renderSummary(); });
  booking.addEventListener('input', (event) => {
    if (event.target.id && event.target.id !== 'agenda-form') { errorFor(event.target.id); renderSummary(); }
  });
  document.querySelectorAll('[data-agenda]').forEach((link) => link.addEventListener('click', () => openBooking(link.dataset.agenda)));
  booking.querySelectorAll('[data-back]').forEach((button) => button.addEventListener('click', () => showStep(Number(button.dataset.back))));

  function recoverSlot() {
    showStep(2);
    renderDates();
    slotError('Ese horario ya no está disponible. Elige otra hora o cambia de día.');
  }

  booking.addEventListener('submit', (event) => {
    event.preventDefault();
    const car = `${auto.value.trim()} ${year.value}`;
    if (currentStep === 1) {
      if (!validate([
        [serviceSelect, serviceSelect.value ? '' : 'Elige el servicio que necesita tu auto.'],
        [auto, auto.value.trim() ? '' : 'Escribe la marca y el modelo, por ejemplo Nissan Versa.'],
        [year, year.validity.valid ? '' : `Escribe un año entero entre ${year.min} y ${year.max}.`]
      ])) return;
      showStep(2);
      renderDates();
    } else if (currentStep === 2) {
      if (!selection.date) { errorFor('agenda-dia', 'Elige un día para ver sus horarios.'); $('input', dayGrid)?.focus(); return; }
      if (!selection.time) { slotError('Elige una hora disponible. Cambia de día si no hay lugares.'); return; }
      if (!available(selection.date).some((slot) => slot.time === selection.time && slot.free)) { recoverSlot(); return; }
      showStep(3);
    } else if (currentStep === 3) {
      const name = customer.value.trim();
      if (!validate([[customer, name ? '' : 'Escribe un nombre de ejemplo, como Alex Demo.']])) return;
      const entry = change((data) => {
        if (!available(selection.date, data).some((slot) => slot.time === selection.time && slot.free)) return null;
        const item = { id: `RPM-${data.next++}`, name, car, serviceId: serviceSelect.value, ...selection };
        data.bookings.push(item);
        return item;
      });
      if (!entry) { recoverSlot(); return; }
      confirmation.innerHTML = `<h3 tabindex="-1">Cita registrada</h3><div>${chip('Cita confirmada', 'check', 'i1')}</div>
        <dl class="facts"><div><dt>Folio DEMO</dt><dd class="mono">${entry.id}</dd></div></dl>
        <p><strong>Qué sigue.</strong> En esta demo, el siguiente paso es presentar tu folio en recepción a la hora elegida. Guarda el folio para consultar la cita y seguir la orden cuando el taller reciba tu auto.</p>
        <div class="actions"><a class="btn primary" href="${folioLink(entry.id)}">Consultar folio</a><button class="btn outline" type="button" id="agenda-otra">Agendar otra cita</button></div>`;
      showStep(4);
      $('#agenda-otra').addEventListener('click', resetBooking);
      toast.show('Cita registrada.', () => {
        const error = change((data) => {
          const index = data.bookings.findIndex((item) => item.id === entry.id);
          if (data.orders.some((order) => order.id === entry.id)) return 'El taller ya registró tu llegada. Consulta el folio para ver tu orden.';
          if (index < 0 || JSON.stringify(data.bookings[index]) !== JSON.stringify(entry)) return 'La cita cambió. Consulta tu folio para revisar su estado.';
          data.bookings.splice(index, 1);
          return '';
        });
        if (!error && currentStep === 4 && $('#agenda-otra')) {
          showStep(2);
          renderDates();
        } else if (!error && currentStep === 2) renderSlots();
        return error;
      });
    }
  });

  function resetQuote() {
    quoteResult.innerHTML = '<p>Selecciona un servicio y un tipo de vehículo para ver el rango DEMO.</p>';
    quoteBooking.hidden = true;
    quoteSubmit.classList.replace('outline', 'primary');
  }

  $('#cot-form').addEventListener('change', (event) => { errorFor(event.target.id); resetQuote(); });
  $('#cot-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const type = $('#cot-tipo');
    if (!validate([[quoteSelect, quoteSelect.value ? '' : 'Elige un servicio para calcular su rango.'], [type, type.value ? '' : 'Elige el tipo de vehículo.']])) return;
    const item = service(quoteSelect.value);
    const factor = { auto: 1, suv: 1.2, pickup: 1.4 }[type.value];
    const [low, high] = item.range.map((amount) => Math.round(amount * factor / 50) * 50);
    quoteResult.innerHTML = `<p class="eyebrow">Rango orientativo · DEMO</p><strong>${money(low).replace(' MXN', '')} – ${money(high)}</strong><p>${item.info} El importe depende del diagnóstico y de las piezas requeridas.</p>`;
    quoteBooking.hidden = false;
    quoteSubmit.classList.replace('primary', 'outline');
  });
  quoteBooking.addEventListener('click', () => openBooking(quoteSelect.value));
  window.addEventListener('storage', (event) => { if (event.key === key && currentStep === 2) renderSlots(); });
  showStep(1, false);
}());
