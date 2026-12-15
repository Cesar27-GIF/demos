'use strict';

(() => {
  const M = window.Maison;
  const outlet = document.querySelector('#admin-view');
  const viewTop = document.querySelector('#view-top');
  const viewContent = document.querySelector('#view-content');
  const nav = document.querySelector('#admin-nav');
  const dialog = document.querySelector('#admin-dialog');
  const dialogContent = document.querySelector('#dialog-content');
  const announcement = document.querySelector('#admin-announcement');
  const help = document.querySelector('#panel-help');
  const dismissHelp = document.querySelector('#dismiss-help');
  const notice = document.querySelector('#action-notice');
  const noticeMessage = document.querySelector('#action-message');
  const undoButton = document.querySelector('#undo-action');
  const helpKey = 'maison-nails-panel-ayuda-v1';
  const views = ['agenda', 'clientas', 'membresias', 'recordatorios'];
  const headings = {
    agenda: ['Agenda del estudio', 'Citas e ingresos por jornada.'],
    clientas: ['Clientas', 'Busca una ficha y consulta su historial de citas.'],
    membresias: ['Membresías', 'Consulta planes, paquetes, vigencias y visitas disponibles.'],
    recordatorios: ['Recordatorios', 'Prepara el texto de WhatsApp para las próximas citas.']
  };
  const statusIcons = { confirmed: 'check', pending: 'clock', completed: 'finished', cancelled: 'close', blocked: 'blocked' };
  const statusActions = { pending: 'Marcar pendiente', confirmed: 'Confirmar cita', completed: 'Finalizar cita', cancelled: 'Cancelar cita' };
  const requestedDay = new URLSearchParams(location.search).get('fecha');
  const axisStart = 600;
  const axisEnd = 1140;
  const state = { view: 'agenda', date: M.validDay(requestedDay) ? requestedDay : M.today(), staffId: '', query: '', membership: 'all', plan: '', reminder: '' };
  let dialogContext = null;
  let dialogTrigger = null;
  let saving = false;
  let undoAction = null;
  let feedbackTimer;
  let returnTo = null;

  function title(text, caption, action = '') {
    return `<header class="view-title"><div><h1 id="view-title" tabindex="-1">${text}</h1><p>${caption}</p></div>${action}</header>`;
  }

  const status = (value, label = M.statuses[value]) => `<span class="status-text ${value}">${M.icon(statusIcons[value])}${label}</span>`;
  const createLink = (day = M.today(), style = 'primary') => `<a class="button ${style}" href="index.html?fecha=${day}">${M.icon('plus')} Crear cita</a>`;
  const initials = name => name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toLocaleUpperCase('es-MX');
  const timing = (start, end) => `--at:${(start - axisStart) / 60};--hours:${(end - start) / 60}`;
  const appointmentTime = appointment => `${M.time(appointment.start)}–${M.time(appointment.start + M.getService(appointment.serviceId).duration)}`;
  const canFinish = appointment => appointment.date < M.today() || (appointment.date === M.today() && appointment.start + M.getService(appointment.serviceId).duration <= M.demoMinutes);

  function appointmentAction(appointment, name, surface, consultOnly = false) {
    const prepare = appointment.status === 'confirmed' && !canFinish(appointment);
    const next = { pending: 'confirmed', confirmed: 'completed', cancelled: 'confirmed' }[appointment.status];
    const label = appointment.status === 'cancelled' ? 'Recuperar cita' : statusActions[next];
    const change = next && !consultOnly && !prepare;
    const action = change ? label : prepare && !consultOnly ? 'Preparar cita' : 'Consultar cita';
    return `<button type="button" class="button primary appointment-action" data-appointment="${M.safe(appointment.id)}" data-surface="${surface}" ${change ? `data-status="${next}" data-before="${appointment.status}"` : ''} aria-label="${M.safe(`${action} de ${name}`)}">${action}</button>`;
  }

  function appointmentBlock(data, appointment) {
    const service = M.getService(appointment.serviceId);
    const name = M.getClient(data, appointment.clientId).name;
    return `<article class="appointment ${appointment.status}" style="${timing(appointment.start, appointment.start + service.duration)}">
      <div class="appointment-time">${appointmentTime(appointment)} ${status(appointment.status)}</div><strong>${M.safe(name)}</strong><span class="appointment-service">${service.name}</span>
      <div class="appointment-actions">${appointmentAction(appointment, name, 'calendar')}${appointment.status === 'pending' || (appointment.status === 'confirmed' && canFinish(appointment)) ? `<button class="icon-button appointment-detail" type="button" data-appointment="${M.safe(appointment.id)}" data-surface="calendar-detail" aria-label="Consultar detalle de la cita de ${M.safe(name)}">${M.icon('calendar')}</button>` : ''}</div>
    </article>`;
  }

  function renderNow(data) {
    const today = M.today();
    const ordered = data.appointments.filter(appointment => appointment.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
    const nextHour = ordered.filter(appointment => appointment.date === today && appointment.start >= M.demoMinutes && appointment.start < M.demoMinutes + 60 && ['pending', 'confirmed'].includes(appointment.status));
    const pending = ordered.filter(appointment => appointment.status === 'pending' && !nextHour.includes(appointment));
    const queue = [...nextHour, ...pending];
    return `<section class="now-panel" aria-labelledby="now-title">
      <header><h2 id="now-title">Ahora</h2><p>Próxima hora desde las ${M.time(M.demoMinutes)} (DEMO) y citas por confirmar.</p></header>
      ${queue.length ? `<ul class="now-list">${queue.slice(0, 4).map(appointment => {
        const client = M.getClient(data, appointment.clientId);
        const day = appointment.date === today ? 'Hoy' : M.dateText(appointment.date, { day: 'numeric', month: 'short' });
        return `<li><div><strong>${M.safe(client.name)}</strong><p>${day} · ${M.time(appointment.start)} · ${M.getService(appointment.serviceId).name} · ${M.getStaff(appointment.staffId).name}</p>${status(appointment.status)}</div>${appointmentAction(appointment, client.name, 'now')}</li>`;
      }).join('')}</ul>${queue.length > 4 ? `<p class="now-more">${queue.length - 4} más. Cambia la fecha en la agenda para consultar las demás citas.</p>` : ''}` : `<div class="now-empty"><p>Sin citas en la próxima hora ni citas por confirmar.</p><button class="button primary" type="button" data-action="view-today">Consultar agenda de hoy</button></div>`}
    </section>`;
  }

  function renderAgenda(data) {
    const day = state.date;
    const all = data.appointments.filter(appointment => appointment.date === day);
    const appointments = all.filter(appointment => appointment.status !== 'cancelled');
    const pending = appointments.filter(appointment => appointment.status === 'pending');
    const completed = appointments.filter(appointment => appointment.status === 'completed');
    const revenue = completed.reduce((total, appointment) => total + M.getService(appointment.serviceId).price, 0);
    const people = M.staff.filter(person => !state.staffId || person.id === state.staffId);
    const visible = appointments.filter(appointment => people.some(person => person.id === appointment.staffId));
    const cancelled = all.filter(appointment => appointment.status === 'cancelled' && people.some(person => person.id === appointment.staffId));
    const dayLabel = M.cap(M.dateText(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    const times = Array.from({ length: (axisEnd - axisStart) / 60 + 1 }, (_, index) => M.time(axisStart + index * 60));
    const unit = visible.length === 1 ? 'cita programada' : 'citas programadas';
    return `<dl class="daily-stats">
        <div><dt>${appointments.length === 1 ? 'Cita del día' : 'Citas del día'}</dt><dd>${appointments.length}</dd></div>
        <div><dt>${pending.length === 1 ? 'Cita por confirmar' : 'Citas por confirmar'}</dt><dd>${pending.length}</dd></div>
        <div><dt>${completed.length === 1 ? 'Cita finalizada' : 'Citas finalizadas'}</dt><dd>${completed.length}</dd></div>
        <div class="revenue-stat"><dt>Importe de servicios finalizados</dt><dd>${M.money(revenue)} <span>MXN</span></dd></div>
      </dl>
      <section class="calendar-panel" aria-labelledby="calendar-title">
        <header class="calendar-toolbar">
          <div><h2 id="calendar-title" tabindex="-1">${dayLabel}</h2><p>${visible.length} ${unit} · Hora del centro de México</p></div>
          <div class="calendar-controls">
            <button id="today-button" class="button outline compact" type="button" data-action="today">Hoy</button>
            <div class="button-pair">
              <button id="prev-day" class="icon-button" type="button" data-day="-1" aria-label="Día anterior">${M.icon('prev')}</button>
              <button id="next-day" class="icon-button" type="button" data-day="1" aria-label="Día siguiente">${M.icon('next')}</button>
            </div>
            <input id="agenda-date" class="date-input" type="date" value="${day}" aria-label="Ir a una fecha">
            <select id="staff-filter" aria-label="Filtrar por especialista"><option value="">Todo el equipo</option>${M.staff.map(person => `<option value="${person.id}" ${state.staffId === person.id ? 'selected' : ''}>${person.name}</option>`).join('')}</select>
          </div>
        </header>
        <div class="calendar-legend" role="group" aria-label="Estados de la agenda">${['confirmed', 'pending', 'completed', 'cancelled'].map(value => status(value)).join('')}${status('blocked', 'Fuera de turno o pausa')}</div>
        ${visible.length ? '' : `<div class="calendar-empty">${people.some(person => M.shift(data, person.id, day)) ? `<strong>Sin citas en esta vista</strong><p>Crea una cita o cambia el filtro de especialista.</p>${createLink(day)}` : '<strong>El equipo no tiene turno este día</strong><p>Elige otra fecha para consultar sus citas.</p><button class="button primary" type="button" data-action="choose-date">Elegir fecha</button>'}</div>`}
        <div id="calendar-scroll" class="calendar-scroll" tabindex="0" role="region" aria-label="Agenda por columnas de especialistas. Desplázate para ver todas las columnas.">
          <div class="calendar-grid" style="--columns:${people.length}">
            <div class="time-column"><div class="time-column-head">Hora</div><div class="time-axis">${times.map((label, index) => `<div style="--at:${index}">${label}</div>`).join('')}</div></div>
            ${people.map(person => {
              const shift = M.shift(data, person.id, day);
              const blocks = shift ? [[axisStart, shift.start], shift.pause, [shift.end, axisEnd]].filter(([start, end]) => start < end) : [[axisStart, axisEnd]];
              const entries = visible.filter(appointment => appointment.staffId === person.id).sort((a, b) => a.start - b.start);
              return `<section class="staff-column" aria-label="Citas de ${person.name}"><header class="staff-column-head"><span class="initials" aria-hidden="true">${person.initials}</span><div><h3>${person.name}</h3><p>${shift ? `${M.time(shift.start)}–${M.time(shift.end)}` : 'Sin turno'}</p></div></header>
                <div class="staff-track">${times.slice(0, -1).map((_, index) => `<span class="hour-line" style="--at:${index}" aria-hidden="true"></span>`).join('')}
                ${blocks.map(([start, end]) => `<span class="track-block" style="${timing(start, end)}" ${end - start >= 45 ? '' : 'aria-hidden="true"'}>${end - start >= 45 ? (shift && start === shift.pause[0] ? 'Pausa' : 'Fuera de turno') : ''}</span>`).join('')}
                ${entries.map(appointment => appointmentBlock(data, appointment)).join('')}</div></section>`;
            }).join('')}
          </div>
        </div>
        ${cancelled.length ? `<section class="cancelled-list"><h3>Citas canceladas</h3><ul class="now-list">${cancelled.map(appointment => {
          const name = M.getClient(data, appointment.clientId).name;
          return `<li><div><strong>${M.time(appointment.start)} · ${M.safe(name)}</strong> ${status('cancelled')}</div><div class="appointment-actions">${appointmentAction(appointment, name, 'cancelled')}<button class="button outline" type="button" data-appointment="${M.safe(appointment.id)}" data-surface="cancelled-detail">Consultar detalle</button></div></li>`;
        }).join('')}</ul></section>` : ''}
      </section>`;
  }

  function clientRows(data) {
    const query = M.normalize(state.query.trim());
    const numericQuery = query.replace(/[\s().-]/g, '');
    const clients = data.clients.filter(client => M.normalize(client.name).includes(query) || (/^\d+$/.test(numericQuery) && client.phone.includes(numericQuery))).sort((a, b) => a.name.localeCompare(b.name, 'es-MX'));
    return { count: clients.length, html: clients.length ? clients.map(client => {
      const visits = data.appointments.filter(appointment => appointment.clientId === client.id && appointment.status === 'completed');
      const last = visits.sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start)[0];
      return `<article class="directory-row"><span class="initials" aria-hidden="true">${M.safe(initials(client.name))}</span><span class="directory-identity"><strong>${M.safe(client.name)}</strong><small>${client.phone ? M.safe(client.phone) : 'Sin teléfono de prueba'}</small></span><span class="directory-count">${visits.length} ${visits.length === 1 ? 'visita finalizada' : 'visitas finalizadas'}</span><span class="directory-last">${last ? `Última visita · ${M.dateText(last.date, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Sin visitas finalizadas'}</span><button class="button primary" type="button" data-client="${M.safe(client.id)}" aria-label="Consultar ficha de ${M.safe(client.name)}">Consultar ficha</button></article>`;
    }).join('') : `<div class="feedback empty-state">${query ? '<p>No encontramos clientas. Prueba con otro nombre o teléfono.</p><button class="button primary" type="button" data-action="clear-search">Limpiar búsqueda</button>' : `<p>Aún no hay clientas. Crea una cita para añadir su ficha.</p>${createLink()}`}</div>` };
  }

  function renderClients(data) {
    const results = clientRows(data);
    return `<section class="record-panel" aria-label="Directorio de clientas">
        <div class="record-toolbar"><label class="search-field" for="client-search">${M.icon('search')}<span class="sr-only">Buscar por nombre o teléfono</span><input type="search" id="client-search" placeholder="Buscar por nombre o teléfono" value="${M.safe(state.query)}"></label><span id="client-count" role="status">${results.count} ${results.count === 1 ? 'clienta' : 'clientas'}</span></div>
        <div id="client-results">${results.html}</div>
      </section>`;
  }

  function membershipStatus(item) {
    const plan = M.plans.find(entry => entry.id === item.planId);
    if (item.used >= plan.uses) return ['completed', 'Agotado'];
    if (item.expires < M.today()) return ['cancelled', 'Vencido'];
    return ['confirmed', 'Vigente'];
  }

  function renderMemberships(data) {
    const items = data.memberships.filter(item => (!state.plan || item.planId === state.plan) && (state.membership === 'all' || state.membership === membershipStatus(item)[0]));
    const selectedPlan = M.plans.find(plan => plan.id === state.plan);
    return `<div class="plan-sheet" aria-label="Planes de ejemplo">${M.plans.map(plan => `<article><p class="plan-kind">${plan.kind}</p><h2>${plan.name}</h2><p>${plan.description}</p><p class="plan-price">${M.money(plan.price)} <small>MXN</small></p><button class="button primary" type="button" data-plan="${plan.id}" aria-label="Consultar clientas con ${plan.name}">Consultar clientas</button></article>`).join('')}</div>
      <section class="record-panel" aria-labelledby="members-title">
        <div class="record-toolbar"><h2 id="members-title" tabindex="-1">${selectedPlan ? `Clientas con ${selectedPlan.name}` : 'Planes asignados'}</h2><select id="membership-filter" aria-label="Filtrar por estado del plan">${[['all', 'Todos los estados'], ['confirmed', 'Vigentes'], ['completed', 'Agotados'], ['cancelled', 'Vencidos']].map(([value, label]) => `<option value="${value}" ${state.membership === value ? 'selected' : ''}>${label}</option>`).join('')}</select>${selectedPlan && items.length ? '<button class="button outline" type="button" data-action="all-plans">Mostrar todos los planes</button>' : ''}</div>
        <div class="calendar-legend membership-legend" role="group" aria-label="Estados de membresías">${status('confirmed', 'Vigente')}${status('completed', 'Agotado')}${status('cancelled', 'Vencido')}</div>
        ${items.length ? items.map(item => {
          const client = M.getClient(data, item.clientId);
          const plan = M.plans.find(entry => entry.id === item.planId);
          const [color, label] = membershipStatus(item);
          return `<article class="directory-row member-row"><span class="initials" aria-hidden="true">${M.safe(initials(client.name))}</span><span class="directory-identity"><strong>${M.safe(client.name)}</strong><small>${plan.name}</small></span><span class="directory-count">${plan.uses - item.used} de ${plan.uses} visitas disponibles</span><span class="directory-last">Vigencia hasta ${M.dateText(item.expires, { day: 'numeric', month: 'short', year: 'numeric' })}</span>${status(color, label)}<button class="button primary" type="button" data-client="${M.safe(client.id)}" data-profile="memberships" aria-label="Consultar visitas de ${M.safe(client.name)}">Consultar visitas</button></article>`;
        }).join('') : '<div class="feedback empty-state"><p>No hay planes asignados en esta vista. Cambia el filtro para consultar otras clientas.</p><button class="button primary" type="button" data-action="all-plans">Mostrar todos los planes asignados</button></div>'}
      </section>`;
  }

  function reminderMessage(data, appointment) {
    const client = M.getClient(data, appointment.clientId);
    const specialist = M.getStaff(appointment.staffId);
    const service = M.getService(appointment.serviceId);
    return `DEMO · Hola, ${client.name}. Te recordamos tu cita de ${service.name} en Maison Nails & Spa el ${M.dateText(appointment.date)} a las ${M.time(appointment.start)}, con ${specialist.name}. Tu referencia es ${appointment.id}.`;
  }

  function preview(data, appointment, id) {
    return `<div class="message-preview"><label for="${id}">Texto de WhatsApp</label><textarea id="${id}" rows="5" readonly>${M.safe(reminderMessage(data, appointment))}</textarea><p class="message-note" role="status">Vista previa · envío simulado</p><button class="button primary" type="button" data-copy="${id}">${M.icon('copy')} Copiar recordatorio</button></div>`;
  }

  function renderReminders(data) {
    const upcoming = data.appointments.filter(appointment => (appointment.date > M.today() || (appointment.date === M.today() && appointment.start >= M.demoMinutes)) && ['confirmed', 'pending'].includes(appointment.status)).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
    const selected = upcoming.find(appointment => appointment.id === state.reminder) ?? upcoming[0];
    if (!selected) return `<div class="feedback empty-state"><p>Sin próximas citas. Crea una cita para preparar su recordatorio.</p>${createLink()}</div>`;
    state.reminder = selected.id;
    const client = M.getClient(data, selected.clientId);
    return `<section class="record-panel reminders-panel" aria-labelledby="reminder-title">
        <div><h2 id="reminder-title">Vista previa del recordatorio</h2><div class="field"><label for="reminder-select">Cita</label><select id="reminder-select">${upcoming.map(appointment => `<option value="${M.safe(appointment.id)}" ${appointment.id === selected.id ? 'selected' : ''}>${M.safe(M.getClient(data, appointment.clientId).name)} · ${M.dateText(appointment.date, { day: 'numeric', month: 'short' })} · ${M.time(appointment.start)}</option>`).join('')}</select></div><p class="reminder-note">${status(selected.status)}</p><p class="reminder-note">Recordatorio de ejemplo para ${M.safe(client.name)}<br>24 h antes de la cita · ${M.cap(M.dateText(M.addDays(selected.date, -1)))} a las ${M.time(selected.start)}</p></div>
        ${preview(data, selected, 'reminder-message')}
      </section>`;
  }

  function render(focusId, scrollTo) {
    nav.querySelectorAll('a').forEach(link => {
      if (link.dataset.view === state.view) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    try {
      const data = M.read();
      const renderer = { agenda: renderAgenda, clientas: renderClients, membresias: renderMemberships, recordatorios: renderReminders }[state.view];
      viewTop.innerHTML = title(...headings[state.view], state.view === 'agenda' ? createLink(state.date) : '') + (state.view === 'agenda' ? renderNow(data) : '');
      viewContent.innerHTML = renderer(data);
    } catch (error) {
      viewTop.innerHTML = title(...headings[state.view]);
      viewContent.innerHTML = `<div class="feedback error" role="alert">${M.safe(error.message)} <button class="button primary" type="button" data-action="retry">Reintentar</button></div>`;
    }
    const calendar = document.querySelector('#calendar-scroll');
    if (calendar && scrollTo !== undefined) calendar.scrollLeft = scrollTo;
    if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  }

  function dialogHeader(titleText, label = '') {
    return `<header class="dialog-header"><div><h2 id="dialog-title" tabindex="-1">${M.safe(titleText)}</h2>${label ? `<p>${M.safe(label)}</p>` : ''}</div><button class="button outline" type="button" data-action="close">Cerrar</button></header>`;
  }

  function renderAppointment(data, appointment) {
    const service = M.getService(appointment.serviceId);
    const client = M.getClient(data, appointment.clientId);
    const specialist = M.getStaff(appointment.staffId);
    const mayRemind = ['pending', 'confirmed'].includes(appointment.status);
    const suggested = { pending: 'confirmed', cancelled: 'confirmed' }[appointment.status] || (appointment.status === 'confirmed' && canFinish(appointment) ? 'completed' : appointment.status);
    return `${dialogHeader(client.name, `Cita ${appointment.id}`)}
      <dl class="visit-details"><div><dt>Servicio</dt><dd>${service.name} · ${service.duration} min</dd></div><div><dt>Especialista</dt><dd>${specialist.name}</dd></div><div><dt>Día y hora</dt><dd>${M.cap(M.dateText(appointment.date))} · ${appointmentTime(appointment)}</dd></div><div><dt>Importe de ejemplo</dt><dd>${M.money(service.price)} MXN</dd></div><div><dt>Estado actual</dt><dd>${status(appointment.status)}</dd></div></dl>
      <form id="status-form" data-before="${appointment.status}"><div class="status-controls"><div class="field"><label for="appointment-status">Cambiar estado a</label><select id="appointment-status">${Object.entries(M.statuses).map(([value, label]) => `<option value="${value}" ${suggested === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div><button class="button primary" type="submit" ${suggested === appointment.status ? 'disabled' : ''}>${changeLabel(appointment.status, suggested)}</button></div><p id="status-feedback" class="feedback" role="status" hidden></p></form>
      ${mayRemind ? `<details class="dialog-reminder"><summary>Vista previa del recordatorio</summary>${preview(data, appointment, 'dialog-message')}</details>` : ''}
      ${dialogContext.back ? `<button class="text-button dialog-client-link" type="button" data-action="detail-back">${M.icon('left')} Volver a la ficha</button>` : `<button class="text-button dialog-client-link" type="button" data-client="${M.safe(client.id)}">Consultar historial de la clienta ${M.icon('right')}</button>`}`;
  }

  const changeLabel = (before, after) => before === after ? 'Actualizar cita' : before === 'cancelled' && after === 'confirmed' ? 'Recuperar cita' : statusActions[after];

  function renderProfile(data, client) {
    const entries = data.appointments.filter(appointment => appointment.clientId === client.id).sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start);
    const memberships = data.memberships.filter(item => item.clientId === client.id);
    const back = dialogContext.back;
    return `${dialogHeader(client.name, client.phone || 'Sin teléfono de prueba')}
      <section class="profile-section"><h3>Historial de citas</h3>${entries.length ? `<ul class="history-list">${entries.map(appointment => `<li><div><strong>${M.getService(appointment.serviceId).name}</strong><small>${M.cap(M.dateText(appointment.date, { day: 'numeric', month: 'short', year: 'numeric' }))} · ${M.time(appointment.start)} · ${M.getStaff(appointment.staffId).name}</small><div>${status(appointment.status)}</div></div>${appointmentAction(appointment, client.name, 'history', true)}</li>`).join('')}</ul>` : `<div class="feedback empty-state"><p>Aún no hay citas para esta clienta. Usa su nombre y teléfono de prueba al reservar.</p>${createLink()}</div>`}</section>
      <section class="profile-section"><h3 id="profile-memberships" tabindex="-1">Membresías y paquetes</h3>${memberships.length ? `<ul class="history-list">${memberships.map(item => {
        const plan = M.plans.find(entry => entry.id === item.planId);
        const [color, label] = membershipStatus(item);
        return `<li><div><strong>${plan.name}</strong><small>${plan.uses - item.used} de ${plan.uses} visitas disponibles · Vigencia hasta el ${M.dateText(item.expires, { day: 'numeric', month: 'short', year: 'numeric' })}</small><div>${status(color, label)}</div></div><button class="button primary" type="button" data-plan="${plan.id}">Consultar plan</button></li>`;
      }).join('')}</ul>` : '<div class="feedback empty-state"><p>Sin planes asignados. Abre Membresías para consultar los planes de ejemplo.</p><button class="button primary" type="button" data-action="all-plans">Consultar planes</button></div>'}</section>
      ${back ? `<button class="text-button dialog-client-link" type="button" data-action="detail-back">${M.icon('left')} Volver a la cita</button>` : ''}`;
  }

  function showDetail(context, trigger) {
    if (!dialog.open) dialogTrigger = trigger;
    dialogContext = context;
    try {
      const data = M.read();
      const entry = context.type === 'appointment' ? data.appointments.find(item => item.id === context.id) : M.getClient(data, context.id);
      if (!entry) throw new Error('Este registro ya no está disponible.');
      dialogContent.innerHTML = context.type === 'appointment' ? renderAppointment(data, entry) : renderProfile(data, entry);
    } catch (error) {
      dialogContent.innerHTML = `${dialogHeader('Detalle inaccesible')}<p class="feedback error" role="alert">${M.safe(error.message)}</p>`;
    }
    if (!dialog.open) dialog.showModal();
    const target = context.profile === 'memberships' ? dialog.querySelector('#profile-memberships') : null;
    (target ?? dialog.querySelector('#dialog-title')).focus();
  }

  function updateSection(focus = false) {
    const view = location.hash.slice(1);
    state.view = views.includes(view) ? view : 'agenda';
    render(focus ? 'view-title' : undefined);
    if (focus) window.scrollTo(0, 0);
  }

  function dateChanged(date, focusId) {
    if (!M.validDay(date)) return;
    state.date = date;
    const url = new URL(location.href);
    url.searchParams.set('fecha', date);
    try { history.replaceState(null, '', url); } catch { /* Algunos navegadores restringen la URL de un archivo local. */ }
    render(focusId);
    announcement.textContent = `Agenda del ${M.dateText(date)}`;
  }

  function focusOrigin(trigger) {
    if (trigger?.isConnected && outlet.contains(trigger) && !trigger.closest('[hidden]')) {
      trigger.focus();
      return;
    }
    const buttons = [...outlet.querySelectorAll('button')];
    const matched = buttons.filter(button => (trigger?.dataset.appointment && trigger.dataset.appointment === button.dataset.appointment) || (trigger?.dataset.client && trigger.dataset.client === button.dataset.client));
    (matched.find(button => button.dataset.surface === trigger.dataset.surface) ?? matched[0] ?? document.getElementById('view-title'))?.focus();
  }

  function clearNotice() {
    if (document.activeElement === undoButton && !dialog.open) focusOrigin(returnTo);
    notice.hidden = true;
    undoAction = null;
  }

  function showNotice(message, undo = null, trigger = null) {
    clearTimeout(feedbackTimer);
    undoAction = undo;
    returnTo = trigger;
    notice.hidden = false;
    noticeMessage.textContent = undo ? `${message} ·` : message;
    if (!undo && document.activeElement === undoButton) focusOrigin(trigger);
    undoButton.hidden = !undo;
    announcement.textContent = undo ? `${message} · Deshacer. Disponible durante 8 segundos.` : message;
    if (undo) undoButton.focus({ preventScroll: true });
    feedbackTimer = setTimeout(clearNotice, 8000);
  }

  function refreshView() {
    render(undefined, document.querySelector('#calendar-scroll')?.scrollLeft);
  }

  async function saveStatus(id, before, after, trigger, form) {
    if (before === after || saving) return;
    if (after === 'cancelled' && !window.confirm('¿Cancelar esta cita? Su horario quedará disponible para otra reserva.')) return;
    const feedback = form?.querySelector('#status-feedback');
    const origin = dialog.open ? dialogTrigger : trigger;
    const select = form?.querySelector('select');
    saving = true;
    try {
      if (feedback) {
        select.disabled = true;
        feedback.className = 'feedback feedback-loading';
        feedback.textContent = 'Guardando la cita…';
        feedback.hidden = false;
      }
      await M.changeStatus(id, after, before);
      refreshView();
      if (dialog.open) dialog.close();
      showNotice('Hecho', async () => {
        await M.changeStatus(id, before, after);
        refreshView();
      }, origin);
    } catch (error) {
      if (feedback) {
        feedback.className = 'feedback error';
        feedback.textContent = error.message;
        trigger.focus();
      } else {
        refreshView();
        focusOrigin(origin);
        showNotice(error.message);
      }
    } finally {
      if (select) select.disabled = false;
      saving = false;
    }
  }

  function setHelpDismissed(dismissed) {
    help.hidden = dismissed;
    try {
      if (dismissed) localStorage.setItem(helpKey, '1');
      else localStorage.removeItem(helpKey);
    } catch { /* La ayuda se puede descartar con almacenamiento temporal. */ }
  }

  function openPlans(plan) {
    state.plan = plan;
    state.membership = 'all';
    if (dialog.open) dialog.close();
    if (state.view !== 'membresias') location.hash = 'membresias';
    else {
      render();
      document.getElementById('members-title').focus();
    }
  }

  async function actionClick(event) {
    const button = event.target.closest('button');
    if (!button || saving) return;
    const { day, action, appointment, client, copy, plan, profile, before, status: nextStatus } = button.dataset;
    if (day) dateChanged(M.addDays(state.date, Number(day)), button.id);
    if (action === 'today') dateChanged(M.today(), button.id);
    if (action === 'view-today') {
      state.staffId = '';
      dateChanged(M.today());
      document.getElementById('calendar-title')?.focus();
    }
    if (action === 'choose-date') document.getElementById('agenda-date')?.focus();
    if (action === 'clear-search') {
      state.query = '';
      render('client-search');
    }
    if (plan || action === 'all-plans') openPlans(plan || '');
    if (action === 'retry') render('view-title');
    if (action === 'close') dialog.close();
    if (action === 'detail-back') showDetail(dialogContext.back);
    if (nextStatus) await saveStatus(appointment, before, nextStatus, button);
    else if (appointment || client) {
      const type = appointment ? 'appointment' : 'client';
      const id = appointment || client;
      const back = dialog.open ? dialogContext : null;
      const context = back?.back?.type === type && back.back.id === id ? back.back : { type, id, back, profile };
      showDetail(context, button);
    }
    if (copy) {
      const copied = await M.copyText(document.getElementById(copy));
      if (copied) button.innerHTML = `${M.icon('check')} Copiar de nuevo`;
      const note = button.closest('.message-preview').querySelector('.message-note');
      note.textContent = copied ? 'Hecho · Recordatorio copiado' : 'Texto seleccionado. Usa el comando de copiar de tu dispositivo.';
    }
  }

  outlet.addEventListener('click', actionClick);
  dialog.addEventListener('click', actionClick);
  outlet.addEventListener('change', event => {
    const input = event.target;
    if (input.id === 'agenda-date') {
      if (M.validDay(input.value)) dateChanged(input.value, input.id);
      else input.value = state.date;
    }
    if (input.id === 'staff-filter') { state.staffId = input.value; render(input.id); }
    if (input.id === 'membership-filter') { state.membership = input.value; render(input.id); }
    if (input.id === 'reminder-select') { state.reminder = input.value; render(input.id); }
  });
  outlet.addEventListener('input', event => {
    if (event.target.id !== 'client-search') return;
    state.query = event.target.value;
    try {
      const results = clientRows(M.read());
      document.querySelector('#client-results').innerHTML = results.html;
      document.querySelector('#client-count').textContent = `${results.count} ${results.count === 1 ? 'clienta' : 'clientas'}`;
    } catch (error) {
      document.querySelector('#client-results').innerHTML = `<p class="feedback error" role="alert">${M.safe(error.message)}</p>`;
      document.querySelector('#client-count').textContent = '';
    }
  });

  dialog.addEventListener('change', event => {
    if (event.target.id !== 'appointment-status') return;
    const form = event.target.form;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = event.target.value === form.dataset.before;
    submit.textContent = changeLabel(form.dataset.before, event.target.value);
    form.querySelector('#status-feedback').hidden = true;
  });
  dialog.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.target;
    await saveStatus(dialogContext.id, form.dataset.before, form.querySelector('select').value, form.querySelector('[type="submit"]'), form);
  });
  dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
  dialog.addEventListener('close', () => {
    if (document.activeElement !== undoButton && !outlet.contains(document.activeElement)) focusOrigin(dialogTrigger);
    dialogTrigger = null;
    dialogContext = null;
  });

  dismissHelp.addEventListener('click', () => {
    if (saving) return;
    setHelpDismissed(true);
    showNotice('Hecho', () => setHelpDismissed(false), dismissHelp);
  });

  undoButton.addEventListener('click', async () => {
    if (!undoAction || saving) return;
    const undo = undoAction;
    const origin = returnTo;
    saving = true;
    clearTimeout(feedbackTimer);
    try {
      await undo();
      showNotice('Cambio deshecho', null, origin);
    } catch (error) {
      refreshView();
      showNotice(`No se pudo deshacer. ${error.message}`, null, origin);
    } finally {
      saving = false;
    }
  });

  M.onStorage(() => {
    const focused = document.activeElement;
    const start = focused?.id === 'client-search' ? focused.selectionStart : null;
    const end = focused?.id === 'client-search' ? focused.selectionEnd : null;
    refreshView();
    if (start != null) document.getElementById('client-search')?.setSelectionRange(start, end);
    if (focused?.id && !focused.isConnected) document.getElementById(focused.id)?.focus({ preventScroll: true });
    else if (focused?.dataset && !focused.isConnected) focusOrigin(focused);
  });
  try { help.hidden = localStorage.getItem(helpKey) === '1'; } catch { help.hidden = false; }
  window.addEventListener('hashchange', () => updateSection(true));
  updateSection();
})();
