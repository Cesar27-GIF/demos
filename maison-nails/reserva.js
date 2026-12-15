'use strict';

(() => {
  const M = window.Maison;
  const content = document.querySelector('#booking-content');
  const progress = document.querySelector('#booking-progress');
  const summary = document.querySelector('#booking-summary');
  const announcement = document.querySelector('#booking-announcement');
  const coverAction = document.querySelector('#cover-action');
  const closeAction = document.querySelector('#close-action');
  const steps = ['Servicio', 'Especialista', 'Horario', 'Datos'];
  const categories = ['Todos', 'Manos', 'Pies', 'Spa'];
  const requestedDay = new URLSearchParams(location.search).get('fecha');
  const firstDay = M.validDay(requestedDay) && requestedDay >= M.today() && requestedDay <= M.addDays(M.today(), 27) ? requestedDay : M.addDays(M.today(), 1);
  const state = { step: 0, category: 'Todos', serviceId: '', staffId: '', date: firstDay, start: null, week: Math.floor((Date.parse(firstDay) - Date.parse(M.today())) / 604800000), name: '', phone: '', booking: null, busy: false, notice: '' };
  let slotRequest = 0;
  let renderedStep = state.step;

  function heading(title, description) {
    return `<header class="step-heading"><h2 id="step-title" tabindex="-1">${title}</h2><p>${description}</p></header>`;
  }

  function controls(enabled, text) {
    return `<div class="step-actions">${state.step ? `<button class="button plain" type="button" data-action="back">${M.icon('left')} Atrás</button>` : ''}<button class="button primary" ${state.step === 3 ? 'type="submit"' : 'type="button" data-action="next"'} ${enabled ? '' : 'disabled'}>${text} ${M.icon('right')}</button></div>`;
  }

  function renderProgress() {
    progress.innerHTML = `<ol class="progress-list">${steps.map((label, index) => {
      const past = index < state.step;
      const current = index === state.step;
      const inner = `<span class="step-number">${index + 1}</span><span>${label}</span>${past ? '<span class="sr-only">completado</span>' : ''}`;
      return `<li class="${past ? 'past' : ''}" ${current ? 'aria-current="step"' : ''}>${past && !state.booking ? `<button type="button" data-step="${index}">${inner}</button>` : `<span class="progress-item">${inner}</span>`}</li>`;
    }).join('')}</ol>`;
  }

  function renderSummary() {
    const service = M.getService(state.serviceId);
    const person = M.getStaff(state.staffId);
    const when = state.start === null ? 'Por elegir' : `${M.dateText(state.date, { day: 'numeric', month: 'short' })} · ${M.time(state.start)}`;
    summary.innerHTML = `<dl class="receipt-list">
      <div><dt>Servicio</dt><dd>${service ? `${service.name} · ${service.duration} min` : 'Por elegir'}</dd></div>
      <div><dt>Especialista</dt><dd>${person ? person.name : 'Por elegir'}</dd></div>
      <div><dt>Día y hora</dt><dd>${when}</dd></div>
      ${service ? `<div class="receipt-total"><dt>Importe de ejemplo</dt><dd>${M.money(service.price)} MXN</dd></div>` : ''}
    </dl>`;
  }

  function optionLabel(selected, object) {
    return `<span class="selection-action">${selected ? `${M.icon('check')} ${object === 'servicio' ? 'Seleccionado' : 'Seleccionada'}` : `Elegir ${object}`}</span>`;
  }

  function renderServices() {
    const shown = M.services.filter(service => state.category === 'Todos' || state.category === service.category);
    const selected = M.getService(state.serviceId);
    const hiddenSelection = selected && !shown.includes(selected);
    return `${heading('Elige tu servicio', 'Consulta la duración y los importes de ejemplo en MXN.')}
      <div class="filters" aria-label="Categoría de servicio" role="group">${categories.map((category, index) => `<button type="button" class="filter" data-category="${index}" aria-pressed="${state.category === category}">${category}</button>`).join('')}</div>
      <div class="service-list" aria-label="Servicios" role="group">${shown.map(service => `<button type="button" class="service-row" data-service="${service.id}" aria-pressed="${state.serviceId === service.id}">
        <span class="service-copy"><span class="service-name">${service.name}</span><span class="service-description">${service.description}</span></span>
        <span class="service-meta"><span>${M.money(service.price)}</span><small>${service.duration} min</small></span>${optionLabel(state.serviceId === service.id, 'servicio')}
      </button>`).join('')}</div>
      ${hiddenSelection ? `<p class="filtered-selection">Servicio seleccionado · ${selected.name}</p>` : ''}
      ${controls(Boolean(state.serviceId), 'Elegir especialista')}`;
  }

  function renderStaff() {
    const people = M.staff.filter(person => person.services.includes(state.serviceId));
    return `${heading('Elige a tu especialista', 'Estas especialistas realizan el tratamiento que elegiste.')}
      <div class="service-list specialist-list" aria-label="Especialistas" role="group">${people.map(person => `<button type="button" class="service-row specialist-row" data-staff="${person.id}" aria-pressed="${state.staffId === person.id}">
        <span class="initials" aria-hidden="true">${person.initials}</span><span class="service-copy"><span class="service-name">${person.name}</span><span class="service-description">${person.role}</span></span>${optionLabel(state.staffId === person.id, 'especialista')}
      </button>`).join('')}</div>${controls(Boolean(state.staffId), 'Elegir horario')}`;
  }

  function renderSchedule() {
    const days = Array.from({ length: 7 }, (_, index) => M.addDays(M.today(), state.week * 7 + index));
    const month = day => M.cap(M.dateText(day, { month: 'long', year: 'numeric' }));
    const first = month(days[0]);
    const last = month(days[6]);
    return `${heading('Elige día y hora', 'Los horarios se muestran en la hora del centro de México.')}
      <div class="week-heading"><h3>${first === last ? first : `${first} / ${last}`}</h3><div class="button-pair">
        <button class="icon-button" data-week="-1" type="button" aria-label="Semana anterior" ${state.week === 0 ? 'disabled' : ''}>${M.icon('prev')}</button>
        <button class="icon-button" data-week="1" type="button" aria-label="Semana siguiente" ${state.week === 3 ? 'disabled' : ''}>${M.icon('next')}</button>
      </div></div>
      <div class="date-grid" role="group" aria-label="Días">${days.map(day => `<button class="date-option" type="button" data-date="${day}" aria-label="${M.dateText(day)}" aria-pressed="${state.date === day}"><span>${day === M.today() ? 'Hoy' : M.cap(M.dateText(day, { weekday: 'short' }).replace('.', ''))}</span><strong>${Number(day.slice(-2))}</strong>${M.icon('check')}</button>`).join('')}</div>
      ${state.notice ? `<p class="feedback error schedule-notice" role="alert">${M.safe(state.notice)}</p>` : ''}
      <div id="slot-list"><p class="feedback feedback-loading" role="status">Consultando horarios…</p></div>${controls(false, 'Completar datos')}`;
  }

  function refreshSlots() {
    const request = ++slotRequest;
    const day = state.date;
    setTimeout(() => {
      if (state.step !== 2 || request !== slotRequest) return;
      const outlet = document.querySelector('#slot-list');
      const next = content.querySelector('[data-action="next"]');
      try {
        const data = M.read();
        const times = M.slots(data, state.serviceId, state.staffId, day);
        if (!times.includes(state.start)) state.start = null;
        const groups = [['Mañana', times.filter(start => start < 720)], ['Tarde', times.filter(start => start >= 720)]];
        outlet.innerHTML = times.length ? groups.filter(([, list]) => list.length).map(([label, list]) => `<section class="slot-group"><h3>${label}</h3><div class="time-grid" role="group" aria-label="Horarios de ${label.toLowerCase()}">${list.map(start => `<button class="time-option" type="button" data-time="${start}" aria-pressed="${state.start === start}">${M.time(start)}${M.icon('check')}</button>`).join('')}</div></section>`).join('') : `<div class="feedback empty-state"><strong>${M.shift(data, state.staffId, day) ? 'Sin horarios disponibles este día' : 'No hay turno este día'}</strong><p>Elige otro día o pulsa Atrás para cambiar de especialista.</p></div>`;
        next.disabled = state.start === null;
        announcement.textContent = times.length ? `${times.length} horarios disponibles` : 'Sin horarios disponibles';
        renderSummary();
      } catch (error) {
        outlet.innerHTML = `<div class="feedback error" role="alert">${M.safe(error.message)} <button class="text-button" type="button" data-action="retry">Reintentar</button></div>`;
        next.disabled = true;
      }
    }, 180);
  }

  function renderContact() {
    return `${heading('Completa tu reserva', 'Usa un nombre y un teléfono de prueba para guardar la cita.')}
      <form id="contact-form" novalidate>
        <div class="contact-fields">
          <div class="field"><label for="client-name">Nombre completo</label><input id="client-name" name="name" type="text" required maxlength="70" placeholder="Ej. Ana Prado" value="${M.safe(state.name)}" aria-describedby="name-error"><small class="field-error" id="name-error"></small></div>
          <div class="field"><label for="client-phone">Teléfono de prueba</label><input id="client-phone" name="phone" type="tel" inputmode="tel" required maxlength="20" placeholder="000 000 0000" value="${M.safe(state.phone)}" aria-describedby="phone-error"><small class="field-error" id="phone-error"></small></div>
        </div>
        <p id="contact-error" class="feedback error" role="alert" hidden></p>
        <p id="contact-loading" class="feedback feedback-loading" role="status" hidden>Guardando tu cita…</p>
        ${controls(true, 'Confirmar cita')}
      </form>`;
  }

  function confirmation() {
    const service = M.getService(state.serviceId);
    const person = M.getStaff(state.staffId);
    const message = `DEMO · Hola, Maison Nails & Spa. Tengo una reserva de ejemplo para ${service.name} con ${person.name} el ${M.dateText(state.date)} a las ${M.time(state.start)}. Mi referencia es ${state.booking.id}.`;
    const label = M.isTemporary() ? 'Reserva de ejemplo guardada temporalmente en esta página' : 'Reserva de ejemplo';
    return `<div class="confirmation-mark">${M.icon('check')}</div>
      ${heading('Tu cita quedó reservada', `Referencia ${M.safe(state.booking.id)} · ${label}`)}
      <p class="booking-next">Guarda tu referencia para identificar la cita en recepción. Si quieres compartirla, abre WhatsApp, elige el contacto y envía el mensaje desde ahí.</p>
      <section class="message-preview" aria-labelledby="message-title">
        <div class="message-heading"><h3 id="message-title">Mensaje para WhatsApp</h3><button class="text-button" type="button" data-action="copy">${M.icon('copy')} Copiar</button></div>
        <textarea id="booking-message" readonly rows="4" aria-labelledby="message-title">${M.safe(message)}</textarea>
      </section>
      <div class="step-actions confirm-actions"><button class="button plain" type="button" data-action="restart">Hacer otra reserva</button><a class="button primary" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp ${M.icon('north-east')}</a></div>
      <a class="text-link after-confirm" href="admin.html?fecha=${state.date}">Ver esta fecha en el panel ${M.icon('right')}</a>`;
  }

  function render(focus = '') {
    renderProgress();
    renderSummary();
    coverAction.textContent = state.booking ? 'Ver confirmación' : state.step ? 'Continuar reserva' : 'Elegir tratamiento';
    closeAction.textContent = state.booking ? 'Ver confirmación' : 'Ir a la reserva';
    const markup = state.booking ? confirmation() : [renderServices, renderStaff, renderSchedule, renderContact][state.step]();
    content.innerHTML = renderedStep === state.step ? markup : `<div class="step-entering">${markup}</div>`;
    renderedStep = state.step;
    if (state.step === 2) refreshSlots();
    if (focus) content.querySelector(focus)?.focus();
  }

  function go(step) {
    state.step = step;
    state.notice = '';
    announcement.textContent = '';
    render('#step-title');
  }

  progress.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (button && !state.busy) go(Number(button.dataset.step));
  });

  content.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || state.busy) return;
    const { category, service, staff, week, date, time, action } = button.dataset;
    if (category !== undefined) {
      state.category = categories[Number(category)];
      render(`[data-category="${category}"]`);
    } else if (service) {
      if (state.serviceId !== service) Object.assign(state, { serviceId: service, staffId: '', start: null });
      render(`[data-service="${service}"]`);
    } else if (staff) {
      if (state.staffId !== staff) Object.assign(state, { staffId: staff, start: null });
      render(`[data-staff="${staff}"]`);
    } else if (week) {
      state.week += Number(week);
      state.date = M.addDays(M.today(), state.week * 7);
      state.start = null;
      state.notice = '';
      render(`[data-date="${state.date}"]`);
    } else if (date) {
      if (state.date !== date) Object.assign(state, { date, start: null, notice: '' });
      render(`[data-date="${state.date}"]`);
    } else if (time !== undefined) {
      state.start = Number(time);
      content.querySelectorAll('[data-time]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
      content.querySelector('[data-action="next"]').disabled = false;
      content.querySelector('.schedule-notice')?.remove();
      state.notice = '';
      renderSummary();
    } else if (action === 'next' || action === 'back') {
      go(state.step + (action === 'next' ? 1 : -1));
    } else if (action === 'retry') {
      render(`[data-date="${state.date}"]`);
    } else if (action === 'copy') {
      const copied = await M.copyText(document.querySelector('#booking-message'));
      if (copied) button.innerHTML = `${M.icon('check')} Copiado`;
      announcement.textContent = copied ? 'Mensaje copiado' : 'Mensaje seleccionado. Usa el comando de copiar de tu dispositivo.';
    } else if (action === 'restart') {
      Object.assign(state, { booking: null, category: 'Todos', serviceId: '', staffId: '', start: null, name: '', phone: '' });
      go(0);
    }
  });

  function fieldError(input, message) {
    const error = document.getElementById(input.getAttribute('aria-describedby'));
    error.textContent = message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  content.addEventListener('input', event => {
    if (!event.target.matches('#contact-form input')) return;
    state[event.target.name] = event.target.value;
    fieldError(event.target, '');
  });

  content.addEventListener('submit', async event => {
    event.preventDefault();
    if (state.busy) return;
    const form = event.target;
    const nameInput = form.elements.namedItem('name');
    const phoneInput = form.elements.namedItem('phone');
    state.name = nameInput.value;
    state.phone = phoneInput.value;
    const name = state.name.trim().replace(/\s+/g, ' ');
    const phone = state.phone.replace(/[\s().-]/g, '');
    const nameError = name.length < 3 || !/\p{L}/u.test(name) ? 'Escribe un nombre de al menos 3 caracteres.' : '';
    const phoneError = !/^\d{10}$/.test(phone) ? 'Escribe un teléfono de prueba de 10 dígitos.' : '';
    const notice = form.querySelector('#contact-error');
    const loading = form.querySelector('#contact-loading');
    notice.hidden = true;
    fieldError(nameInput, nameError);
    fieldError(phoneInput, phoneError);
    if (nameError || phoneError) {
      (nameError ? nameInput : phoneInput).focus();
      return;
    }
    state.busy = true;
    Array.from(form.elements).forEach(element => { element.disabled = true; });
    loading.hidden = false;
    try {
      const { serviceId, staffId, date, start } = state;
      state.booking = await M.reserve({ serviceId, staffId, date, start }, name, phone);
      state.step = steps.length;
      render('#step-title');
    } catch (error) {
      if (error.code === 'unavailable') {
        Object.assign(state, { step: 2, start: null, notice: error.message });
        render('#step-title');
      } else {
        Array.from(form.elements).forEach(element => { element.disabled = false; });
        loading.hidden = true;
        if (error.code === 'phone') {
          fieldError(phoneInput, error.message);
          phoneInput.focus();
        } else {
          notice.textContent = error.message;
          notice.hidden = false;
          form.querySelector('[type="submit"]').focus();
        }
      }
    } finally {
      state.busy = false;
    }
  });

  M.onStorage(() => { if (state.step === 2) refreshSlots(); });
  render();

  if ('IntersectionObserver' in window) {
    const entranceObserver = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(({ target }) => {
        target.classList.add('section-entering');
        entranceObserver.unobserve(target);
      });
    }, { rootMargin: '0px 0px -24px 0px' });
    document.querySelectorAll('[data-reveal]').forEach(section => entranceObserver.observe(section));
  }
})();
