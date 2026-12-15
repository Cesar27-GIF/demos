'use strict';

window.Maison = (() => {
  const zone = 'America/Mexico_City';
  const demoMinutes = 720;
  const storageKey = 'maison-nails-demo-v1';
  const resourceError = 'No pudimos leer o guardar los datos de la demo. Revisa que tu navegador permita el almacenamiento local e inténtalo de nuevo.';
  const services = [
    { id: 'manicure', name: 'Manicure Maison', category: 'Manos', description: 'Cuidado de cutículas, hidratación y esmalte tradicional.', duration: 45, price: 480 },
    { id: 'gel', name: 'Manicure en gel', category: 'Manos', description: 'Preparación de la uña y color en gel.', duration: 60, price: 650 },
    { id: 'pedicure', name: 'Pedicure spa', category: 'Pies', description: 'Baño tibio, exfoliación y esmaltado tradicional.', duration: 60, price: 720 },
    { id: 'ritual', name: 'Ritual de manos y pies', category: 'Spa', description: 'Exfoliación, mascarilla y masaje de manos y pies.', duration: 75, price: 890 }
  ];
  const staff = [
    { id: 'ines', name: 'Inés Duarte', initials: 'ID', role: 'Manicure y gel', services: ['manicure', 'gel'], start: 600, end: 1080, pause: [780, 840] },
    { id: 'julia', name: 'Julia Salvat', initials: 'JS', role: 'Manicure y pedicure', services: ['manicure', 'gel', 'pedicure'], start: 600, end: 1140, pause: [840, 900] },
    { id: 'nora', name: 'Nora Beltrán', initials: 'NB', role: 'Pedicure y rituales', services: ['pedicure', 'ritual'], start: 660, end: 1140, pause: [810, 870] }
  ];
  const statuses = { pending: 'Pendiente', confirmed: 'Confirmada', completed: 'Finalizada', cancelled: 'Cancelada' };
  const plans = [
    { id: 'manos', name: 'Manos Maison', kind: 'Membresía mensual', description: 'Dos manicures Maison por mes.', uses: 2, price: 850 },
    { id: 'rituales', name: 'Tres rituales', kind: 'Paquete de visitas', description: 'Tres rituales de manos y pies.', uses: 3, price: 2350 }
  ];
  const paths = {
    'north-east': '<path d="M7 17 17 7M7 7h10v10"/>',
    right: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    left: '<path d="M20 12H5m6 6-6-6 6-6"/>',
    prev: '<path d="m14 6-6 6 6 6"/>',
    next: '<path d="m10 6 6 6-6 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4m9-4v4m-13 3h17"/>',
    people: '<path d="M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-3.9M15 4.2a4 4 0 0 1 0 7.6"/><circle cx="9" cy="8" r="4"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/>',
    message: '<path d="M20.5 11.5a8 8 0 0 1-8 8H4l1.4-3.5a8 8 0 1 1 15.1-4.5Z"/><path d="M8.5 11.5h7"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    finished: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
    blocked: '<circle cx="12" cy="12" r="9"/><path d="m6 18 12-12"/>'
  };

  const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
  document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
  const safe = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es-MX');
  const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
  const money = value => currency.format(value);
  const dateKey = date => date.toISOString().slice(0, 10);
  const asDate = day => new Date(`${day}T12:00:00Z`);
  const clockParts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
  function today() {
    const parts = Object.fromEntries(clockParts.formatToParts().map(part => [part.type, part.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }
  function addDays(day, offset) {
    const date = asDate(day);
    date.setUTCDate(date.getUTCDate() + offset);
    return dateKey(date);
  }
  const validDay = day => /^\d{4}-\d{2}-\d{2}$/.test(day ?? '') && !Number.isNaN(+asDate(day)) && dateKey(asDate(day)) === day;
  const dateText = (day, options = { weekday: 'long', month: 'long', day: 'numeric' }) => asDate(day).toLocaleDateString('es-MX', { ...options, timeZone: 'UTC' });
  const cap = value => value.charAt(0).toLocaleUpperCase('es-MX') + value.slice(1);
  const time = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const getService = id => services.find(service => service.id === id);
  const getStaff = id => staff.find(person => person.id === id);
  const getClient = (data, id) => data.clients.find(client => client.id === id);
  const occupied = (start, end, otherStart, otherEnd) => start < otherEnd && end > otherStart;
  const isSunday = day => asDate(day).getUTCDay() === 0;

  function seed() {
    const anchor = today();
    const clients = ['Elisa Robledo', 'Marina Soler', 'Renata Luján', 'Alma Ríos', 'Camila Neri', 'Lucía Olmedo', 'Vera Castañeda', 'Paula Soria', 'Isabel Aranda', 'Sofía Lemus'].map((name, index) => ({ id: `client-${index}`, name, phone: '' }));
    const fixtures = [
      [0, 0, 'manicure', 'ines', 600, 'completed'], [0, 1, 'gel', 'ines', 690, 'completed'],
      [0, 2, 'gel', 'ines', 855, 'confirmed'], [0, 3, 'manicure', 'ines', 960, 'pending'],
      [0, 4, 'pedicure', 'julia', 630, 'completed'], [0, 5, 'manicure', 'julia', 750, 'confirmed'],
      [0, 6, 'gel', 'julia', 930, 'confirmed'], [0, 7, 'ritual', 'nora', 660, 'completed'],
      [0, 8, 'pedicure', 'nora', 885, 'pending'], [0, 9, 'ritual', 'nora', 1005, 'confirmed'],
      [1, 2, 'gel', 'ines', 660, 'confirmed'], [1, 4, 'pedicure', 'julia', 720, 'pending'],
      [1, 7, 'ritual', 'nora', 900, 'confirmed'], [-6, 0, 'manicure', 'ines', 690, 'completed'],
      [-8, 4, 'pedicure', 'julia', 720, 'completed'], [-10, 7, 'ritual', 'nora', 900, 'completed'],
      [-12, 2, 'gel', 'ines', 600, 'cancelled']
    ];
    const appointments = fixtures.flatMap(([offset, clientIndex, serviceId, staffId, start, status], index) => {
      const date = addDays(anchor, offset);
      if (offset !== 0 && isSunday(date)) return [];
      return [{ id: `M-${1001 + index}`, date, clientId: clients[clientIndex].id, serviceId, staffId, start, status }];
    });
    const memberships = [
      { planId: 'manos', clientId: 'client-0', used: 1, expires: addDays(anchor, 18) },
      { planId: 'manos', clientId: 'client-2', used: 0, expires: addDays(anchor, 24) },
      { planId: 'rituales', clientId: 'client-7', used: 2, expires: addDays(anchor, 37) },
      { planId: 'rituales', clientId: 'client-4', used: 3, expires: addDays(anchor, 11) }
    ];
    return { anchor, clients, appointments, memberships };
  }

  let snapshot = null;
  let memoryOnly = false;

  function useMemory() {
    memoryOnly = true;
    const notice = document.querySelector('[data-storage-notice]');
    if (notice) {
      const message = document.createElement('p');
      message.className = 'feedback';
      message.textContent = 'Almacenamiento temporal. Los cambios de esta vista se perderán al recargar o salir de la página y no aparecerán en otras vistas o pestañas.';
      notice.append(message);
    }
  }

  const store = {
    get() {
      if (!memoryOnly) {
        try {
          snapshot = localStorage.getItem(storageKey);
        } catch {
          useMemory();
        }
      }
      return snapshot;
    },
    set(value) {
      snapshot = value;
      if (!memoryOnly) {
        try {
          localStorage.setItem(storageKey, value);
        } catch {
          useMemory();
        }
      }
    }
  };

  function read() {
    try {
      const stored = store.get();
      if (stored === null) {
        const data = seed();
        save(data);
        return data;
      }
      const data = JSON.parse(stored);
      if (!validDay(data.anchor) || !Array.isArray(data.clients) || !Array.isArray(data.appointments) || !Array.isArray(data.memberships)) throw new Error('Invalid state');
      if (!data.clients.every(client => typeof client.id === 'string' && typeof client.name === 'string' && typeof client.phone === 'string')) throw new Error('Invalid client');
      if (!data.appointments.every(appointment => typeof appointment.id === 'string' && validDay(appointment.date) && getClient(data, appointment.clientId) && getService(appointment.serviceId) && getStaff(appointment.staffId) && Number.isInteger(appointment.start) && Object.hasOwn(statuses, appointment.status))) throw new Error('Invalid appointment');
      if (!data.memberships.every(item => plans.some(plan => plan.id === item.planId) && getClient(data, item.clientId) && validDay(item.expires) && Number.isInteger(item.used))) throw new Error('Invalid membership');
      return data;
    } catch {
      throw new Error(resourceError);
    }
  }

  function save(data) {
    try {
      store.set(JSON.stringify(data));
    } catch {
      throw new Error(resourceError);
    }
  }

  function update(change) {
    const commit = () => {
      const data = read();
      const result = change(data);
      save(data);
      return result;
    };
    return !memoryOnly && navigator.locks ? navigator.locks.request(storageKey, commit) : Promise.resolve().then(commit);
  }

  function shift(data, staffId, day) {
    const person = getStaff(staffId);
    if (!person || (isSunday(day) && day !== data.anchor)) return null;
    return person;
  }

  function available(data, serviceId, staffId, day, start, ignoreId = '') {
    const service = getService(serviceId);
    const person = shift(data, staffId, day);
    if (!person || !service || !person.services.includes(serviceId)) return false;
    const end = start + service.duration;
    if (start < person.start || end > person.end || occupied(start, end, ...person.pause)) return false;
    return !data.appointments.some(appointment => appointment.date === day && appointment.staffId === staffId && appointment.id !== ignoreId && appointment.status !== 'cancelled' && occupied(start, end, appointment.start, appointment.start + getService(appointment.serviceId).duration));
  }

  function slots(data, serviceId, staffId, day) {
    if (!validDay(day) || day < today() || day > addDays(today(), 27)) return [];
    const person = shift(data, staffId, day);
    if (!person) return [];
    const first = day === today() ? Math.max(demoMinutes, person.start) : person.start;
    const times = [];
    for (let start = first; start < person.end; start += 15) {
      if (available(data, serviceId, staffId, day, start)) times.push(start);
    }
    return times;
  }

  const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();

  function reserve(selection, name, phone) {
    return update(data => {
      if (!slots(data, selection.serviceId, selection.staffId, selection.date).includes(selection.start)) {
        const error = new Error('Ese horario ya no está disponible. Elige otro para continuar.');
        error.code = 'unavailable';
        throw error;
      }
      let client = data.clients.find(entry => entry.phone === phone);
      if (client && normalize(client.name) !== normalize(name)) {
        const error = new Error('Ese teléfono ya está asociado a otro nombre de prueba. Usa otro número de ejemplo.');
        error.code = 'phone';
        throw error;
      }
      if (!client) {
        client = { id: `client-${randomId()}`, name, phone };
        data.clients.push(client);
      }
      const appointment = { ...selection, id: `M-${randomId()}`, clientId: client.id, status: 'confirmed' };
      data.appointments.push(appointment);
      return appointment;
    });
  }

  function changeStatus(id, status, expectedStatus) {
    return update(data => {
      const appointment = data.appointments.find(entry => entry.id === id);
      if (!appointment || !Object.hasOwn(statuses, status)) throw new Error('No se encontró el estado de esa cita.');
      if (expectedStatus !== undefined && appointment.status !== expectedStatus) {
        throw new Error('La cita cambió en otra vista. Revisa su estado antes de continuar.');
      }
      if (appointment.status === 'cancelled' && status !== 'cancelled' && !available(data, appointment.serviceId, appointment.staffId, appointment.date, appointment.start, id)) {
        throw new Error('Ese espacio se reservó después de cancelar la cita. Elige otra hora desde el sitio de reservas.');
      }
      appointment.status = status;
      return appointment;
    });
  }

  function onStorage(callback) {
    window.addEventListener('storage', event => {
      if (!memoryOnly && (event.key === storageKey || event.key === null)) callback();
    });
  }

  async function copyText(field) {
    try {
      await navigator.clipboard.writeText(field.value);
      return true;
    } catch {
      field.focus();
      field.select();
      return false;
    }
  }

  return { services, staff, statuses, plans, demoMinutes, icon, safe, normalize, money, today, addDays, validDay, dateText, cap, time, getService, getStaff, getClient, shift, read, slots, reserve, changeStatus, onStorage, copyText, isTemporary: () => memoryOnly };
})();
