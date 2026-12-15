/* Modelo compartido. Los datos de ejemplo se guardan en el navegador. */
(function () {
  'use strict';

  const key = 'rpm-mecanica-demo-v1';
  const zone = 'America/Mexico_City';
  const fileMode = location.protocol === 'file:';
  const demoPages = ['index.html', 'seguimiento.html', 'admin.html'];
  const statuses = [
    { name: 'Recibido', icon: 'clipboard', text: 'El taller recibió el vehículo. Vuelve a consultar con este folio para ver el diagnóstico.' },
    { name: 'Diagnóstico', icon: 'scan', text: 'El taller está revisando el vehículo. Vuelve a consultar con este folio para revisar el presupuesto.' },
    { name: 'Por autorizar', icon: 'clock', text: 'Revisa el importe y autoriza el presupuesto para que el taller pueda empezar la reparación.' },
    { name: 'En reparación', icon: 'wrench', text: 'El taller está realizando el servicio. Consulta el avance con este folio antes de ir por el vehículo.' },
    { name: 'Listo para recoger', icon: 'check', text: 'Presenta tu folio en recepción para recoger el vehículo.' }
  ];
  const services = [
    { id: 'mantenimiento', name: 'Mantenimiento preventivo', info: 'Aceite, filtros y revisión de puntos de desgaste.', icon: 'wrench', range: [1150, 1950] },
    { id: 'frenos', name: 'Sistema de frenos', info: 'Inspección de balatas, discos y líquido de frenos.', icon: 'brake', range: [1900, 3400] },
    { id: 'diagnostico', name: 'Diagnóstico general', info: 'Escaneo, revisión y localización de fallas.', icon: 'scan', range: [550, 1050] },
    { id: 'suspension', name: 'Dirección y suspensión', info: 'Revisión de ruidos, holguras y comportamiento al rodar.', icon: 'garage', range: [850, 1550] }
  ];
  const bays = ['Servicio rápido', 'Frenos y suspensión', 'Diagnóstico'];
  const times = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30'];
  const checklist = ['Revisión visual', 'Prueba funcional', 'Verificación final'];
  const inspections = ['Pendiente', 'Revisado', 'Requiere atención'];
  const icons = {
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    clipboard: '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h6"/>',
    wrench: '<path d="M21 6.5a5.5 5.5 0 0 1-7.4 5.2l-7.4 7.4a2 2 0 0 1-2.8-2.8l7.4-7.4A5.5 5.5 0 0 1 17.6 2L14 5.6 16.4 8 20 4.4c.6.6 1 1.3 1 2.1Z"/>',
    brake: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 5v1m0 12v1m-7-7h1m12 0h1"/>',
    scan: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M3 12h5l2-4 3 8 2-4h6"/>',
    garage: '<path d="M3 21V9l9-6 9 6v12M7 21V11h10v10M7 15h10m-10 3h10M2 21h20"/>',
    calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8m-7 5h1m4 0h1m-6 4h1m4 0h1"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 8v7m6-7v4"/>',
    link: '<path d="M10 7H5v12h12v-5M13 5h6v6m0-6-8 8"/>',
    check: '<path d="m5 12 4 4 10-9"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    message: '<path d="M20 15a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2zM7 9h9m-9 4h6"/>',
    alert: '<path d="M12 3 2 20h20L12 3Zm0 6v5m0 3v.1"/>',
    undo: '<path d="m9 5-5 5 5 5m-5-5h10a5 5 0 0 1 0 10"/>'
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const dateTime = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const moneyFormat = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const service = (id) => services.find((item) => item.id === id);
  const money = (amount) => `$${moneyFormat.format(amount)} MXN`;
  const price = (amount) => `${money(amount)} · DEMO`;
  const total = (order) => order.parts.reduce((sum, item) => sum + Math.round(item[1] * 100) * item[2], Math.round(order.labor * 100)) / 100;
  const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name] || ''}</svg>`;

  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((node) => node.insertAdjacentHTML('afterbegin', icon(node.dataset.icon)));
  }

  function dayKey(value = new Date()) {
    const parts = Object.fromEntries(dateTime.formatToParts(new Date(value)).map((part) => [part.type, part.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  const today = () => dayKey();

  function workshopMinutes(value = new Date()) {
    const formatter = new Intl.DateTimeFormat('es-MX', { timeZone: zone, hourCycle: 'h23', hour: 'numeric', minute: 'numeric' });
    const parts = Object.fromEntries(formatter.formatToParts(value).map((part) => [part.type, part.value]));
    return Number(parts.hour) * 60 + Number(parts.minute);
  }

  function addDays(date, offset) {
    const day = new Date(`${date}T12:00:00Z`);
    day.setUTCDate(day.getUTCDate() + offset);
    return day.toISOString().slice(0, 10);
  }

  function dateLabel(date, options = { weekday: 'long', day: 'numeric', month: 'long' }) {
    return new Intl.DateTimeFormat('es-MX', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  }

  function stamp(value) {
    return new Intl.DateTimeFormat('es-MX', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  }

  function seed() {
    const day = today();
    const tomorrow = addDays(day, 1);
    const nextOpen = new Date(`${tomorrow}T12:00:00Z`).getUTCDay() === 0 ? addDays(tomorrow, 1) : tomorrow;
    function order(number, car, name, serviceId, state, bay, diagnosis, parts, labor, checks) {
      const history = statuses.slice(0, state + 1).map((_, index) => `${day}T${['08:00', '08:40', '09:10', '09:25', '11:00'][index]}:00-06:00`);
      const entry = { id: `RPM-${number}`, car, name, serviceId, day, state, bay, diagnosis, parts, labor, checks, history, approved: null };
      if (state > 2) entry.approved = { at: history[3], amount: total(entry) };
      return entry;
    }
    return { next: 1100, bookings: [
      { id: 'RPM-1051', name: 'Alex Demo', car: 'Mazda 2 2021', serviceId: 'diagnostico', date: day, time: '13:30' },
      { id: 'RPM-1052', name: 'Carmen Demo', car: 'Toyota Yaris 2022', serviceId: 'mantenimiento', date: nextOpen, time: '10:30' }
    ], orders: [
      order(1041, 'Nissan Versa 2021', 'Sam Demo', 'mantenimiento', 0, null, '', [], 0, [0, 0, 0]),
      order(1042, 'Mazda CX-5 2020', 'Dani Demo', 'diagnostico', 1, 2, 'Se está revisando el origen del testigo de motor intermitente.', [], 0, [1, 0, 0]),
      order(1043, 'Volkswagen Jetta 2019', 'Luz Demo', 'frenos', 2, null, 'Las balatas delanteras muestran desgaste. Se propone sustituirlas y revisar la superficie de los discos.', [['Juego de balatas delanteras', 1280, 1], ['Limpiador de frenos', 160, 1]], 620, [2, 2, 0]),
      order(1044, 'Toyota Hilux 2022', 'Ari Demo', 'suspension', 3, 1, 'Bieleta delantera con holgura. Sustitución autorizada.', [['Bieleta delantera', 580, 2]], 720, [2, 1, 0]),
      order(1045, 'Kia Rio 2020', 'Ren Demo', 'mantenimiento', 3, 0, 'Servicio de aceite y filtros en curso.', [['Aceite de motor', 175, 4], ['Filtro de aceite', 190, 1]], 380, [1, 1, 0]),
      order(1046, 'Honda City 2023', 'Mar Demo', 'mantenimiento', 4, null, 'Cambio de aceite y filtro completado. Niveles verificados.', [['Aceite de motor', 165, 4], ['Filtro de aceite', 180, 1]], 380, [1, 1, 1])
    ] };
  }

  function valid(data) {
    const hasIdentity = (entry) => entry && /^RPM-\d{4,}$/.test(entry.id) && typeof entry.car === 'string' && typeof entry.name === 'string' && service(entry.serviceId);
    const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T12:00:00Z`));
    const validPart = (part) => Array.isArray(part) && typeof part[0] === 'string' && Number.isFinite(part[1]) && Number.isInteger(part[2]);
    return data && Number.isSafeInteger(data.next) && data.next >= 1100
      && Array.isArray(data.bookings) && data.bookings.every((item) => hasIdentity(item) && isDay(item.date) && times.includes(item.time))
      && Array.isArray(data.orders) && data.orders.every((item) => hasIdentity(item) && isDay(item.day)
        && Number.isInteger(item.state) && statuses[item.state] && (item.bay === null || bays[item.bay])
        && typeof item.diagnosis === 'string' && Number.isFinite(item.labor) && Array.isArray(item.parts) && item.parts.every(validPart)
        && Array.isArray(item.checks) && item.checks.length === checklist.length && item.checks.every((index) => Number.isInteger(index) && inspections[index])
        && Array.isArray(item.history) && item.history.every((value) => Number.isFinite(Date.parse(value)))
        && (item.approved === null || Number.isFinite(Date.parse(item.approved?.at))));
  }

  let memory = seed();
  let mode = 'local';
  let recovered = false;

  function storageMessage() {
    const banner = $('[data-storage]');
    if (!banner) return;
    banner.hidden = false;
    const message = mode === 'memory'
      ? 'Guardado en memoria. Los cambios se conservan mientras esta página está abierta.'
      : fileMode ? 'Guardado local. Usa los enlaces de la demo para continuar en otro archivo.' : 'Guardado en este navegador.';
    banner.textContent = recovered ? `Se restauraron los datos de ejemplo porque el guardado anterior era ilegible. ${message}` : message;
  }

  function disableStorage() {
    mode = 'memory';
    storageMessage();
  }

  function read() {
    if (mode === 'memory') return memory;
    let raw;
    try { raw = localStorage.getItem(key); } catch { disableStorage(); return memory; }
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (valid(data)) { memory = data; return memory; }
      } catch { /* Un guardado ilegible vuelve a la base de ejemplo. */ }
      recovered = true;
      memory = seed();
      storageMessage();
    }
    return memory;
  }

  function write(data) {
    memory = data;
    if (mode === 'local') {
      try { localStorage.setItem(key, JSON.stringify(data)); } catch { disableStorage(); }
    }
  }

  function change(update) {
    const data = read();
    const result = update(data);
    data.revision = Math.max(Date.now(), (Number(data.revision) || 0) + 1);
    write(data);
    return result;
  }

  function available(date, data = read()) {
    if (!date || date <= today() || date > addDays(today(), 8)) return [];
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    if (weekday === 0) return [];
    const blocked = ['12:00', weekday % 2 === 0 ? '15:00' : '13:30'];
    const slots = weekday === 6 ? times.slice(0, 3) : times;
    return slots.map((time) => ({ time, free: !blocked.includes(time) && !data.bookings.some((item) => item.date === date && item.time === time) }));
  }

  function bookingToOrder(booking) {
    return { ...booking, day: today(), state: 0, bay: null, diagnosis: '', parts: [], labor: 0, checks: [0, 0, 0], history: [new Date().toISOString()], approved: null };
  }

  function setState(order, next) {
    order.state = next;
    order.history[next] = new Date().toISOString();
    if (next === 4) order.bay = null;
  }

  function revertOrder(previous, saved) {
    return change((data) => {
      const index = data.orders.findIndex((order) => order.id === saved.id);
      if (index < 0 || JSON.stringify(data.orders[index]) !== JSON.stringify(saved)) return 'La orden cambió. Revisa el estado actual.';
      if (previous?.bay != null && data.orders.some((order) => order.id !== saved.id && order.state < 4 && order.bay === previous.bay)) {
        return 'La rampa anterior ya está ocupada. Revisa la asignación actual.';
      }
      if (previous) data.orders[index] = previous;
      else data.orders.splice(index, 1);
      return '';
    });
  }

  function fieldError(field, message, text = '') {
    message.textContent = text;
    message.hidden = !text;
    if (text) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  function focusHeading(heading) {
    heading.tabIndex = -1;
    heading.focus();
  }

  function closeOnEscape(dialog) {
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      dialog.close();
    });
  }

  function feedback(fallback) {
    const node = document.createElement('div');
    node.className = 'feedback';
    node.innerHTML = `<p role="status" tabindex="-1"></p><span class="feedback-dot" aria-hidden="true" hidden>·</span><button type="button" class="btn outline small" hidden>${icon('undo')}Deshacer</button>`;
    const label = $('p', node);
    const dot = $('span', node);
    const button = $('button', node);
    let timer;
    let undo;

    function show(message, reverse, focus = false) {
      clearTimeout(timer);
      undo = reverse;
      label.innerHTML = reverse ? `<strong>Hecho</strong><span class="sr-only">. ${escape(message)} Puedes deshacer durante ocho segundos.</span>` : escape(message);
      button.hidden = dot.hidden = !reverse;
      node.hidden = false;
      if (focus) label.focus({ preventScroll: true });
      timer = setTimeout(() => {
        if (node.contains(document.activeElement)) fallback();
        node.hidden = true;
        undo = null;
      }, 8000);
    }

    button.addEventListener('click', () => {
      if (!undo) return;
      const message = undo();
      if (message === false) return;
      show(message || 'Cambio deshecho.', null, node.contains(document.activeElement));
    });
    node.hidden = true;
    return { node, show };
  }

  function connectLocalFiles() {
    // Algunos navegadores aíslan localStorage por archivo. El fragmento local
    // conserva la sesión DEMO al pulsar un enlace interno y se retira al llegar.
    const params = new URLSearchParams(location.hash.slice(1));
    const snapshot = params.get('rpm-demo');
    if (snapshot) {
      const section = params.get('seccion');
      const fragment = section && /^#[a-z-]+$/.test(section) ? section : '';
      try { history.replaceState(null, '', `${location.pathname}${location.search}${fragment}`); }
      catch { /* Algunos navegadores restringen el historial de archivos locales. */ }
      try {
        const incoming = JSON.parse(snapshot);
        if (valid(incoming) && (Number(incoming.revision) || 0) > (Number(memory.revision) || 0)) write(incoming);
      } catch { /* El archivo conserva su estado de ejemplo si el fragmento es ilegible. */ }
    }

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || link.target || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const destination = new URL(link.href);
      if (destination.protocol !== 'file:' || new URL('.', destination).href !== new URL('.', location.href).href) return;
      if (destination.pathname === location.pathname || !demoPages.includes(destination.pathname.split('/').at(-1))) return;
      const data = read();
      if (!data.revision) return;
      const transfer = new URLSearchParams({ 'rpm-demo': JSON.stringify(data), seccion: destination.hash });
      destination.hash = transfer.toString();
      event.preventDefault();
      location.assign(destination);
    });
  }

  function initialize() {
    read();
    if (mode === 'local') {
      try { localStorage.setItem(`${key}-probe`, '1'); localStorage.removeItem(`${key}-probe`); } catch { disableStorage(); }
    }
    if (fileMode) connectLocalFiles();
    storageMessage();
    hydrateIcons();
  }

  const chip = (text, symbol, style = 'i0') => `<span class="status-chip ${style}">${icon(symbol)}${text}</span>`;
  const status = (index) => chip(statuses[index].name, statuses[index].icon, `s${index}`);
  const inspection = (index) => chip(inspections[index], ['clock', 'check', 'alert'][index], `i${index}`);
  const opts = '<option value="">Selecciona un servicio</option>' + services.map((item) => `<option value="${item.id}">${item.name}</option>`).join('');
  const folioLink = (id) => `seguimiento.html?folio=${encodeURIComponent(id)}`;

  window.RPM = { $, key, services, service, statuses, bays, checklist, inspections, escape, icon, dayKey, today, workshopMinutes, addDays, dateLabel, stamp, money, price, total, read, change, available, bookingToOrder, setState, revertOrder, chip, status, inspection, fieldError, focusHeading, closeOnEscape, feedback, opts, folioLink };
  initialize();
}());
