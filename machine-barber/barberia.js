'use strict';

/* Lógica común: servicios, barberos, disponibilidad, citas, silla, lealtad, almacenamiento y utilidades de UI.
   Reales (ficha.md): nombre, dirección, teléfono, horario 10:00 a 21:00 todos los días.
   Todo lo demás (servicios, precios, barberos, clientes, sellos) es DEMO. */
(function (root) {
  const PLACE = {
    name: 'Machine Barber Shop',
    address: 'Atlixcáyotl 1504, Reserva Territorial Atlixcáyotl, Puebla',
    mapAddress: 'Atlixcáyotl 1504, Reserva Territorial Atlixcáyotl, Puebla, México',
    phone: '222 225 1838', tel: '+522222251838', hours: 'Todos los días de 10:00 a 21:00'
  };
  const OPEN = 600, CLOSE = 1260, STEP = 15, SPAN = 14, STAMPS = 10;
  const SERVICES = {
    corte: { name: 'Corte', desc: 'Degradado o clásico, con lavado y peinado.', dur: 45, price: 180, cut: true },
    combo: { name: 'Corte y barba', desc: 'Corte más barba con toalla caliente.', dur: 75, price: 280, cut: true },
    barba: { name: 'Barba y navaja', desc: 'Perfilado con navaja y toalla caliente.', dur: 30, price: 130, cut: false },
    nino: { name: 'Corte infantil', desc: 'Hasta 12 años.', dur: 30, price: 150, cut: true },
    perfil: { name: 'Perfilado', desc: 'Contorno y cuello, sin corte completo.', dur: 15, price: 90, cut: false }
  };
  const BARBERS = {
    b1: { name: 'Iván Robledo', short: 'Iván', spec: 'Degradados y fade' },
    b2: { name: 'Chuy Arenas', short: 'Chuy', spec: 'Barba y navaja' },
    b3: { name: 'Leo Cardoso', short: 'Leo', spec: 'Clásico e infantil' }
  };
  const BIDS = Object.keys(BARBERS), SIDS = Object.keys(SERVICES);
  const LIVE = ['booked', 'arrived', 'inchair'];
  const ACTIVE = LIVE.concat('done');
  const FIRST = ['Alejandro', 'Mateo', 'Diego', 'Emiliano', 'Sebastián', 'Rodrigo', 'Andrés', 'Fernando', 'Gael', 'Ricardo', 'Santiago', 'Héctor'];
  const LAST = ['Aguilar', 'Bravo', 'Cortés', 'Domínguez', 'Esquivel', 'Fuentes', 'Guerra', 'Herrera', 'Lozano', 'Márquez', 'Nájera', 'Ocampo'];
  const MIX = ['corte', 'corte', 'combo', 'barba', 'corte', 'nino', 'perfil', 'combo', 'corte', 'barba'];

  const pad = n => String(n).padStart(2, '0');
  const time = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const asDate = s => new Date(s + 'T12:00:00Z');
  const dkey = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const addDays = (s, n) => { const d = asDate(s); d.setUTCDate(d.getUTCDate() + n); return dkey(d); };
  const dayDiff = (a, b) => Math.round((asDate(b) - asDate(a)) / 864e5);
  const realToday = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  let clock = realToday;
  const dateText = (s, o) => asDate(s).toLocaleDateString('es-MX', Object.assign({ weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }, o));
  const cap = v => v.charAt(0).toLocaleUpperCase('es-MX') + v.slice(1);
  const safe = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const norm = v => String(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const digits = v => String(v).replace(/\D/g, '');
  const money = n => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n);
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const wa = text => 'https://wa.me/?text=' + encodeURIComponent(text);
  const fail = (message, code) => Object.assign(new Error(message), { code });

  /* ---------- Ocupación y disponibilidad ---------- */
  // En silla: cuenta desde que empezó de verdad y nunca se libera en el mismo minuto. Llegó con hora vencida: ocupa su turno desde ahora.
  const endOf = (data, a) => a.status === 'inchair' ? Math.max((a.startedAt != null ? a.startedAt : a.start) + a.dur, data.now.min + STEP)
    : a.status === 'arrived' ? Math.max(a.start + a.dur, data.now.min + a.dur)
    : a.status === 'done' && a.endAt != null ? a.endAt : a.start + a.dur;
  const isFree = (data, day, barber, start, dur, ignore) => !data.appts.some(a =>
    a.day === day && a.barber === barber && a.id !== ignore && ACTIVE.includes(a.status) && start < endOf(data, a) && a.start < start + dur);
  const load_ = (data, day, b) => data.appts.filter(a => a.day === day && a.barber === b && ACTIVE.includes(a.status)).length;
  const pickLeast = (data, day, list) => list.slice().sort((x, y) => load_(data, day, x) - load_(data, day, y) || BIDS.indexOf(x) - BIDS.indexOf(y))[0];
  const inWindow = (data, day) => /^\d{4}-\d{2}-\d{2}$/.test(String(day)) && day >= data.now.day && day <= addDays(data.now.day, SPAN - 1);

  function slots(data, day, service, barber) {
    const s = SERVICES[service];
    if (!s || !inWindow(data, day) || (barber !== 'any' && !BARBERS[barber])) return [];
    const cands = barber === 'any' ? BIDS : [barber], out = [];
    for (let t = OPEN; t + s.dur <= CLOSE; t += STEP) {
      if (day === data.now.day && t < data.now.min) continue;
      const free = cands.filter(b => isFree(data, day, b, t, s.dur));
      if (free.length) out.push({ start: t, barber: pickLeast(data, day, free) });
    }
    return out;
  }
  function nextSlot(data, service, barber) {
    for (let i = 0; i < SPAN; i++) {
      const day = addDays(data.now.day, i), l = slots(data, day, service, barber);
      if (l.length) return { day, start: l[0].start, barber: l[0].barber };
    }
    return null;
  }

  /* ---------- Datos de ejemplo ---------- */
  function seed(anchor) {
    const data = { v: 1, anchor, seq: 3000, me: null, now: { day: anchor, min: 13 * 60 + 10 }, clients: [], appts: [] };
    for (let i = 0; i < 20; i++) {
      const name = i < 12 ? FIRST[i] + ' ' + LAST[i] : FIRST[(i - 5) % 12] + ' ' + LAST[(i + 4) % 12];
      const hist = [];
      for (let k = 0; k < (i % 4) + 2; k++) {
        const sv = SIDS[(i + k) % 5];
        hist.push({ day: addDays(anchor, -(7 * (k + 1) + (i % 5))), service: sv, barber: BIDS[(i + k) % 3], paid: SERVICES[sv].price });
      }
      data.clients.push({ id: 'c' + i, name, phone: '555 020 ' + (1000 + i), stamps: i % 7 === 0 ? STAMPS : (i * 3 + 2) % STAMPS, hist });
    }
    for (let d = 0; d < SPAN; d++) {
      const day = addDays(anchor, d);
      BIDS.forEach(b => {
        let cur = OPEN + (hash(day + b) % 3) * STEP;
        for (let n = 0; n < 20; n++) {
          const h = hash(day + b + cur);
          const sv = MIX[h % MIX.length], dur = SERVICES[sv].dur;
          if (cur + dur > CLOSE) break;
          const a = { id: 'C' + (++data.seq), day, start: cur, dur, barber: b, service: sv, clientId: 'c' + ((h >>> 3) % 20), guest: '', status: 'booked', walkin: false, ts: data.seq };
          if (d === 0) {
            if (cur + dur <= data.now.min) a.status = h % 13 === 0 ? 'noshow' : 'done';
            else if (cur <= data.now.min) a.status = 'inchair';
            else if (cur - data.now.min <= 15 && h % 2) a.status = 'arrived';
            if (h % 9 === 0 && (a.status === 'done' || a.status === 'inchair')) { a.clientId = null; a.guest = 'Sin cita'; a.walkin = true; }
          }
          data.appts.push(a);
          cur += dur + [0, 0, 15, 30, 45, 75][h % 6];
        }
      });
    }
    return data;
  }

  /* ---------- Acciones (lógica pura sobre data) ---------- */
  const getClient = (data, id) => data.clients.find(c => c.id === id) || null;
  const getAppt = (data, id) => data.appts.find(a => a.id === id) || null;
  const who = (data, a) => { const c = getClient(data, a.clientId); return c ? c.name : (a.guest || 'Sin cita'); };
  const findClient = (data, phone, name) => data.clients.find(c => digits(c.phone) === digits(phone) && norm(c.name) === norm(String(name || '').trim())) || null;

  function ensureClient(data, name, phone) {
    name = String(name || '').trim();
    if (name.length < 2) throw fail('Escribe el nombre para apartar la cita.', 'name');
    if (digits(phone).length !== 10) throw fail('Escribe un teléfono de 10 dígitos, por ejemplo 555 020 1000.', 'phone');
    let c = data.clients.find(x => digits(x.phone) === digits(phone));
    if (c && norm(c.name) !== norm(name)) throw fail('Ese teléfono ya está asociado a otro nombre de ejemplo. Usa otro número.', 'phone');
    if (!c) { c = { id: 'c' + (++data.seq), name, phone: phone.trim(), stamps: 0, hist: [] }; data.clients.push(c); }
    return c;
  }

  function book(data, o) {
    if (!SERVICES[o.service]) throw fail('Elige un servicio.', 'service');
    if (o.barber !== 'any' && !BARBERS[o.barber]) throw fail('Elige un barbero o el primero disponible.', 'barber');
    const had = data.clients.length;
    const c = ensureClient(data, o.name, o.phone);
    try {
      const slot = slots(data, o.day, o.service, o.barber).find(x => x.start === o.start);
      if (!slot) throw fail('Ese horario ya no está disponible. Elige otro.', 'slot');
      const dur = SERVICES[o.service].dur;
      if (data.appts.some(a => a.clientId === c.id && a.day === o.day && LIVE.includes(a.status) && o.start < a.start + a.dur && a.start < o.start + dur)) throw fail('Ya tienes una cita que se cruza con ese horario. Revisa Mis citas.', 'dup');
      const a = { id: 'C' + (++data.seq), day: o.day, start: o.start, dur, barber: slot.barber, service: o.service, clientId: c.id, guest: '', status: 'booked', walkin: false, ts: data.seq };
      data.appts.push(a);
      data.me = c.id;
      return { appt: a, client: c };
    } catch (e) { if (data.clients.length > had) data.clients.length = had; throw e; }
  }

  const upcoming = (data, cid) => data.appts.filter(a => a.clientId === cid && ['booked', 'arrived'].includes(a.status) && (a.day > data.now.day || (a.day === data.now.day && a.start + a.dur > data.now.min)))
    .sort((x, y) => x.day.localeCompare(y.day) || x.start - y.start);

  function cancel(data, id) {
    const a = getAppt(data, id);
    if (!a || a.status !== 'booked') throw fail('Esa cita ya no se puede cancelar.', 'state');
    if (a.day === data.now.day && a.start <= data.now.min) throw fail('La cita ya empezó; avisa en la barbería.', 'started');
    a.status = 'cancelled';
    return { appt: a };
  }

  /* Panel */
  function arrive(data, id) {
    const a = getAppt(data, id);
    if (!a || a.status !== 'booked') throw fail('Esa cita ya cambió. Revisa la lista.', 'state');
    a.status = 'arrived'; a.arrivedAt = data.now.min;
    return { appt: a };
  }
  function startSvc(data, id) {
    const a = getAppt(data, id);
    if (!a || a.status !== 'arrived') throw fail('Marca Llegó antes de empezar.', 'state');
    const busy = data.appts.find(x => x.barber === a.barber && x.status === 'inchair');
    if (busy) throw fail('La silla de ' + BARBERS[a.barber].short + ' sigue ocupada. Termina el servicio actual.', 'busy');
    a.status = 'inchair'; a.startedAt = data.now.min;
    return { appt: a };
  }
  function finish(data, id) {
    const a = getAppt(data, id);
    if (!a || a.status !== 'inchair') throw fail('Ese servicio no está en la silla.', 'state');
    const s = SERVICES[a.service], c = getClient(data, a.clientId);
    a.status = 'done'; a.endAt = Math.max(a.startedAt != null ? a.startedAt + 5 : a.start + 5, data.now.min);
    let reward = false, reached = false;
    a.paid = s.price;
    if (c && s.cut) {
      if (c.stamps >= STAMPS) { reward = true; a.paid = 0; c.stamps = 0; } else { c.stamps++; reached = c.stamps >= STAMPS; }
    }
    if (c) c.hist.unshift({ id: a.id, day: a.day, service: a.service, barber: a.barber, paid: a.paid });
    return { appt: a, client: c, reward, reached };
  }
  function noShow(data, id) {
    const a = getAppt(data, id);
    if (!a || a.status !== 'booked') throw fail('Esa cita ya cambió. Revisa la lista.', 'state');
    a.status = 'noshow';
    return { appt: a };
  }
  function cancelPanel(data, id) {
    const a = getAppt(data, id);
    if (!a || !['booked', 'arrived'].includes(a.status)) throw fail('Esa cita ya no se puede cancelar.', 'state');
    a.status = 'cancelled';
    return { appt: a };
  }
  function walkIn(data, service, name, phone) {
    const s = SERVICES[service];
    if (!s) throw fail('Elige un servicio.', 'service');
    name = String(name || '').trim();
    if (!name && String(phone || '').trim()) throw fail('Escribe el nombre si capturas teléfono.', 'name');
    let c = null;
    if (String(phone || '').trim()) c = ensureClient(data, name, phone);
    let best = null;
    BIDS.forEach(b => {
      for (let t = data.now.min; t + s.dur <= CLOSE; t++) {
        if (isFree(data, data.now.day, b, t, s.dur)) { if (!best || t < best.t) best = { t, b }; break; }
      }
    });
    if (!best) throw fail('Hoy ya no caben más servicios de ese tipo. Ofrece otro día.', 'full');
    const a = { id: 'C' + (++data.seq), day: data.now.day, start: best.t, dur: s.dur, barber: best.b, service, clientId: c ? c.id : null, guest: c ? '' : (name || 'Sin cita'), status: 'arrived', walkin: true, arrivedAt: data.now.min, ts: data.seq };
    data.appts.push(a);
    return { appt: a, wait: best.t - data.now.min };
  }
  function advance(data, min) {
    if (data.now.min + min > CLOSE - 1) throw fail('La demo llega al cierre. Usa Deshacer o recarga mañana.', 'close');
    data.now.min += min;
    return { now: data.now.min };
  }

  function summary(data, day) {
    const list = data.appts.filter(a => a.day === day);
    const by = st => list.filter(a => a.status === st).length;
    const price = a => a.paid != null ? a.paid : SERVICES[a.service].price;
    const per = BIDS.map(b => {
      const mine = list.filter(a => a.barber === b && ACTIVE.includes(a.status));
      return { id: b, done: mine.filter(a => a.status === 'done').length, chair: mine.filter(a => a.status === 'inchair').length,
        pending: mine.filter(a => ['booked', 'arrived'].includes(a.status)).length,
        mins: mine.reduce((n, a) => n + a.dur, 0), income: mine.filter(a => a.status === 'done').reduce((n, a) => n + price(a), 0) };
    });
    return {
      total: list.filter(a => a.status !== 'cancelled').length, done: by('done'), chair: by('inchair'), waiting: by('arrived'), booked: by('booked'),
      noshow: by('noshow'), cancelled: by('cancelled'), walkin: list.filter(a => a.walkin && a.status !== 'cancelled').length,
      income: per.reduce((n, p) => n + p.income, 0),
      expected: list.filter(a => LIVE.includes(a.status)).reduce((n, a) => n + SERVICES[a.service].price, 0), per, capacity: (CLOSE - OPEN)
    };
  }

  /* ---------- Almacenamiento (localStorage con respaldo en memoria) ---------- */
  let memOnly = false, mem = null;
  const KEY = 'machine-barber-demo-v1';
  function useMemory() {
    if (memOnly) return;
    memOnly = true;
    if (typeof document !== 'undefined') {
      const n = document.querySelector('[data-storage-notice]');
      if (n) { const p = document.createElement('p'); p.className = 'notice'; p.textContent = 'Almacenamiento temporal: los cambios se pierden al recargar y no se ven en otras pestañas.'; n.append(p); }
    }
  }
  function rawGet() {
    if (!memOnly) { try { return localStorage.getItem(KEY); } catch (e) { useMemory(); } }
    return mem;
  }
  function rawSet(text) {
    mem = text;
    if (!memOnly) { try { localStorage.setItem(KEY, text); } catch (e) { useMemory(); } }
  }
  function load() {
    const raw = rawGet();
    if (raw) {
      try {
        const d = JSON.parse(raw);
        if (d.v === 1 && d.anchor === clock() && Array.isArray(d.clients) && Array.isArray(d.appts)) return d;
      } catch (e) { /* datos dañados o de otro día: se regeneran */ }
    }
    const d = seed(clock());
    rawSet(JSON.stringify(d));
    return d;
  }
  const save = data => rawSet(JSON.stringify(data));
  function act(fn) {
    const data = load();
    const prev = JSON.stringify(data);
    const result = fn(data);
    save(data);
    const after = rawGet();
    // Deshacer solo si nadie más cambió los datos (otra pestaña); si no, se niega con aviso.
    return { result, undo: () => { if (rawGet() !== after) return false; rawSet(prev); return true; } };
  }
  function reset() { rawSet(JSON.stringify(seed(clock()))); }

  /* ---------- UI común ---------- */
  const paths = {
    check: '<path d="m5 12 4 4L19 6"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', right: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    left: '<path d="M20 12H5m6 6-6-6 6-6"/>', calendar: '<rect x="3.500" y="5" width="17" height="16" rx="2"/><path d="M7.500 3v4m9-4v4m-13 3h17"/>',
    people: '<path d="M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-3.900M15 4.200a4 4 0 0 1 0 7.600"/><circle cx="9" cy="8" r="4"/>',
    pin: '<path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>',
    phone: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    message: '<path d="M20.500 11.500a8 8 0 0 1-8 8H4l1.400-3.500a8 8 0 1 1 15.100-4.500Z"/><path d="M8.500 11.500h7"/>',
    alert: '<path d="M12 4 3 20h18Z"/><path d="M12 10v4m0 3v.01"/>', done: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.500 2.500L16 9"/>',
    minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>', search: '<circle cx="10.500" cy="10.500" r="5.500"/><path d="m15 15 4 4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.01"/>', hourglass: '<path d="M7 4h10M7 20h10M8 4c0 5 8 5 8 8s-8 3-8 8m8-16c0 5-8 5-8 8s8 3 8 8"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.100 8.100 20 20M8.100 15.900 20 4"/>',
    play: '<path d="M8 5v14l11-7Z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>', chart: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H3"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11M12 9c-4 0-5-5-2-5 2 0 2 3 2 5Zm0 0c4 0 5-5 2-5-2 0-2 3-2 5Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', home: '<path d="m4 11 8-7 8 7v9H4Z"/><path d="M10 20v-6h4v6"/>'
  };
  const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
  const STATUS = {
    booked: ['muted', 'calendar', 'Con cita'], arrived: ['warn', 'hourglass', 'Llegó'], inchair: ['live', 'scissors', 'En silla'],
    done: ['ok', 'done', 'Terminado'], cancelled: ['bad', 'close', 'Cancelada'], noshow: ['bad', 'alert', 'No llegó']
  };
  const chip = (key, label) => { const s = STATUS[key]; return '<span class="chip ' + s[0] + '">' + icon(s[1]) + safe(label || s[2]) + '</span>'; };

  // Tarjeta de lealtad: c = cliente o null (ejemplo con 6 sellos).
  function loyalty(c, example) {
    const n = c ? c.stamps : 6;
    const dots = Array.from({ length: STAMPS }, (_, i) => '<li class="' + (i < n ? 'on' : '') + '"><span class="sr">' + (i < n ? 'Sello ' + (i + 1) + ' puesto' : 'Sello ' + (i + 1) + ' vacío') + '</span>' + (i < n ? icon('scissors') : '<span aria-hidden="true">' + (i + 1) + '</span>') + '</li>').join('');
    const msg = n >= STAMPS ? 'Tu siguiente corte es gratis.' : 'Llevas ' + n + ' de ' + STAMPS + ' sellos. Te faltan ' + (STAMPS - n) + ' para un corte gratis.';
    return '<div class="card-loyal' + (n >= STAMPS ? ' ready' : '') + '"><div class="cl-head"><strong>Tarjeta de lealtad</strong><span>' + safe(PLACE.name) + '</span></div>' +
      '<ol class="stamps" aria-label="Sellos">' + dots + '</ol><p class="cl-msg">' + (n >= STAMPS ? icon('gift') : '') + safe(msg) + '</p>' +
      (example ? '<p class="cl-tag">Ejemplo DEMO. Reserva o consulta tus citas para ver la tuya.</p>' : (c ? '<p class="cl-tag">' + safe(c.name) + ' · DEMO</p>' : '')) + '</div>';
  }

  function hydrate() {
    document.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = icon(e.dataset.icon); });
    document.querySelectorAll('[data-p]').forEach(e => { e.textContent = PLACE[e.dataset.p] || ''; });
  }

  // Tras reconstruir con innerHTML: devuelve el foco al botón equivalente o, si no existe, al título.
  function keepFocus(fn, fallbackSel) {
    const a = document.activeElement;
    let sel = null;
    if (a && a !== document.body) {
      if (a.id) sel = '#' + a.id;
      else {
        const at = [...a.attributes].filter(x => /^data-(act|id|day|slot|svc|bar|cancel|step|view|appt|client|open)$/.test(x.name));
        if (at.length) sel = a.tagName.toLowerCase() + at.map(x => '[' + x.name + '="' + x.value.replace(/"/g, '\\"') + '"]').join('');
      }
    }
    fn();
    if (!sel || (a && a.isConnected)) return;
    const t = document.querySelector(sel) || document.querySelector(fallbackSel);
    if (!t) return;
    if (!/^(BUTTON|A|INPUT|SELECT)$/.test(t.tagName)) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  }

  let toastTimer, toastUndo;
  function toast(message, undo) {
    const box = document.getElementById('toast');
    if (!box) return;
    clearTimeout(toastTimer);
    toastUndo = undo || null;
    document.getElementById('toast-msg').textContent = undo ? message + ' ·' : message;
    document.getElementById('toast-undo').hidden = !undo;
    box.hidden = false;
    toastTimer = setTimeout(() => { box.hidden = true; toastUndo = null; }, 8000);
  }
  function bindToast(afterUndo) {
    const b = document.getElementById('toast-undo');
    if (!b) return;
    b.addEventListener('click', () => {
      if (!toastUndo) return;
      const fn = toastUndo;
      toast(fn() === false ? 'No se pudo deshacer: los datos cambiaron en otra pestaña o vista' : 'Cambio deshecho');
      afterUndo();
    });
  }

  root.Barber = {
    PLACE, SERVICES, BARBERS, BIDS, SIDS, OPEN, CLOSE, STEP, SPAN, STAMPS, STATUS, LIVE,
    icon, chip, loyalty, hydrate, keepFocus, toast, bindToast, safe, norm, digits, money, time, addDays, dayDiff, dateText, cap, wa,
    slots, nextSlot, isFree, endOf, seed, book, cancel, upcoming, arrive, startSvc, finish, noShow, cancelPanel, walkIn, advance, summary,
    getClient, getAppt, who, findClient, load, save, act, reset,
    setToday: f => { clock = f; }, isTemporary: () => memOnly
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Barber;
})(typeof window !== 'undefined' ? window : globalThis);
