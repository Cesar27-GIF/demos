'use strict';

/* Lógica común: presets, datos de ejemplo, reservas, lista de espera, check-in, almacenamiento y utilidades de UI.
   Todo el contenido es DEMO. Solo dirección, teléfono, IG y días de la ficha.md son reales. */
(function (root) {
  const POR_CONFIRMAR = 'por confirmar';
  const PRESETS = {
    nova: {
      id: 'nova', name: 'NOVA Studio', kind: 'Pilates reformer y barre',
      lead: 'Pilates reformer y barre en Lomas de Angelópolis. Es necesario reservar.',
      address: 'P.º Sinfonía, Lomas de Angelópolis', phone: '220 175 7145', ig: '@novamx.studio',
      hours: 'El horario cambia cada día. Es necesario reservar. Horas exactas: ' + POR_CONFIRMAR + '.',
      photo: ['1747239202356-764770773c9a', 'Mujer practicando pilates en una máquina reformer dentro de un estudio luminoso'], policyHours: 4,
      types: { reformer: { name: 'Reformer', dur: 50, cap: 8 }, barre: { name: 'Barre', dur: 50, cap: 12 }, flow: { name: 'Mat flow', dur: 50, cap: 10 } },
      coaches: { c1: 'Renata Ibáñez', c2: 'Mariana Cuevas', c3: 'Sofía Beltrán' },
      week: {
        1: [[420, 'reformer', 'c1'], [570, 'barre', 'c2'], [1110, 'reformer', 'c3']],
        2: [[480, 'flow', 'c3'], [630, 'reformer', 'c1'], [1140, 'barre', 'c2']],
        3: [[450, 'reformer', 'c2'], [570, 'reformer', 'c1'], [1050, 'flow', 'c3'], [1140, 'reformer', 'c2']],
        4: [[510, 'barre', 'c1'], [1080, 'reformer', 'c3']],
        5: [[420, 'reformer', 'c3'], [540, 'barre', 'c2'], [1020, 'flow', 'c1']],
        6: [[540, 'reformer', 'c1'], [630, 'barre', 'c2']]
      },
      plans: [
        { id: 'suelta', name: 'Clase suelta', desc: 'Una clase, sin compromiso.', classes: 1, days: 7, price: 280 },
        { id: 'p8', name: 'Paquete 8 clases', desc: 'Ocho clases para usar en 45 días.', classes: 8, days: 45, price: 1920 },
        { id: 'p12', name: 'Paquete 12 clases', desc: 'Doce clases para usar en 60 días.', classes: 12, days: 60, price: 2640 },
        { id: 'mensual', name: 'Mensual ilimitado', desc: 'Todas las clases del mes.', classes: null, days: 30, price: 3200 }
      ]
    },
    firma: {
      id: 'firma', name: 'Firma Pilates Studio', kind: 'Pilates',
      lead: 'Pilates en Reserva Territorial Atlixcáyotl, frente a Ibero. Aquí se reserva tu lugar en cada clase.',
      address: 'Av. del Sol 9, Reserva Territorial Atlixcáyotl (frente a Ibero)', phone: '222 484 5903', ig: '',
      hours: 'Lunes a jueves en la mañana y en la tarde, viernes en la mañana. Fin de semana cerrado. Horas exactas: ' + POR_CONFIRMAR + '.',
      photo: ['1783841193384-4269c68aa050', 'Estudio de pilates amplio con máquinas reformer alineadas'], policyHours: 6,
      types: { mat: { name: 'Pilates mat', dur: 55, cap: 12 }, reformer: { name: 'Pilates reformer', dur: 55, cap: 6 }, suave: { name: 'Pilates suave', dur: 55, cap: 10 } },
      coaches: { c1: 'Ana Lucero', c2: 'Paola Serrano', c3: 'Jimena Robles' },
      week: {
        1: [[420, 'mat', 'c1'], [495, 'reformer', 'c2'], [570, 'suave', 'c3'], [1080, 'reformer', 'c1'], [1155, 'mat', 'c2']],
        2: [[420, 'reformer', 'c2'], [495, 'mat', 'c3'], [570, 'reformer', 'c1'], [1080, 'mat', 'c3'], [1155, 'suave', 'c1']],
        3: [[420, 'mat', 'c3'], [495, 'reformer', 'c1'], [570, 'suave', 'c2'], [1080, 'reformer', 'c2'], [1155, 'mat', 'c1']],
        4: [[420, 'reformer', 'c1'], [495, 'mat', 'c2'], [570, 'reformer', 'c3'], [1080, 'suave', 'c3'], [1155, 'reformer', 'c2']],
        5: [[420, 'mat', 'c2'], [495, 'reformer', 'c3'], [570, 'suave', 'c1']]
      },
      plans: [
        { id: 'suelta', name: 'Clase suelta', desc: 'Una clase, sin compromiso.', classes: 1, days: 7, price: 260 },
        { id: 'p8', name: 'Paquete 8 clases', desc: 'Ocho clases para usar en 45 días.', classes: 8, days: 45, price: 1760 },
        { id: 'p12', name: 'Paquete 12 clases', desc: 'Doce clases para usar en 60 días.', classes: 12, days: 60, price: 2400 },
        { id: 'mensual', name: 'Mensual ilimitado', desc: 'Todas las clases del mes.', classes: null, days: 30, price: 2900 }
      ]
    },
    lomas: {
      id: 'lomas', name: 'Lomas Training', kind: 'Funcional y CrossFit',
      lead: 'Funcional y CrossFit en Lomas de Angelópolis. La reserva es obligatoria.',
      address: 'Av. del Castillo 5421, Centro Lomas, Lomas de Angelópolis', phone: '222 688 1478', ig: '',
      hours: 'Lunes a viernes en horario partido, sábado de 9:00 a 12:00. Reserva obligatoria. Horas exactas entre semana: ' + POR_CONFIRMAR + '.',
      photo: ['1534258936925-c58bed479fcb', 'Dos personas entrenando con cuerdas de batalla en un gimnasio'], policyHours: 3,
      types: { wod: { name: 'CrossFit WOD', dur: 60, cap: 14 }, fuerza: { name: 'Fuerza', dur: 60, cap: 12 }, funcional: { name: 'Funcional', dur: 60, cap: 16 } },
      coaches: { c1: 'Héctor Valdés', c2: 'Mauricio Preciado', c3: 'Karla Ledesma' },
      week: {
        1: [[360, 'wod', 'c1'], [420, 'funcional', 'c3'], [1050, 'fuerza', 'c2'], [1110, 'wod', 'c1'], [1170, 'funcional', 'c3']],
        2: [[360, 'fuerza', 'c2'], [420, 'wod', 'c1'], [1050, 'wod', 'c3'], [1110, 'funcional', 'c2'], [1170, 'wod', 'c1']],
        3: [[360, 'wod', 'c3'], [420, 'funcional', 'c1'], [1050, 'funcional', 'c2'], [1110, 'fuerza', 'c3'], [1170, 'wod', 'c2']],
        4: [[360, 'fuerza', 'c1'], [420, 'wod', 'c2'], [1050, 'wod', 'c1'], [1110, 'funcional', 'c3'], [1170, 'fuerza', 'c2']],
        5: [[360, 'wod', 'c2'], [420, 'funcional', 'c3'], [1050, 'wod', 'c3'], [1110, 'fuerza', 'c1'], [1170, 'funcional', 'c1']],
        6: [[540, 'wod', 'c1'], [600, 'funcional', 'c2'], [660, 'wod', 'c3']]
      },
      plans: [
        { id: 'suelta', name: 'Clase suelta', desc: 'Una clase, sin compromiso.', classes: 1, days: 7, price: 220 },
        { id: 'p8', name: 'Paquete 8 clases', desc: 'Ocho clases para usar en 40 días.', classes: 8, days: 40, price: 1480 },
        { id: 'p12', name: 'Paquete 12 clases', desc: 'Doce clases para usar en 45 días.', classes: 12, days: 45, price: 1980 },
        { id: 'mensual', name: 'Mensual ilimitado', desc: 'Todas las clases del mes.', classes: null, days: 30, price: 2400 }
      ]
    }
  };

  const FIRST = ['Ximena', 'Mateo', 'Regina', 'Diego', 'Camila', 'Sebastián', 'Valentina', 'Emilio', 'Lucía', 'Andrés', 'Fernanda', 'Rodrigo'];
  const LAST = ['Aguilar', 'Bravo', 'Cortés', 'Domínguez', 'Esquivel', 'Fuentes', 'Guerra', 'Herrera', 'Lozano', 'Márquez', 'Nájera', 'Ocampo'];
  const EXP = [4, 9, 2, 21, 35, 6, 15, 28, 3, 40, 12, 24];
  const OPEN_STATES = ['booked', 'waitlist', 'checkedin'];

  const pad = n => String(n).padStart(2, '0');
  const time = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const asDate = s => new Date(s + 'T12:00:00Z');
  const dkey = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const addDays = (s, n) => { const d = asDate(s); d.setUTCDate(d.getUTCDate() + n); return dkey(d); };
  const weekday = s => asDate(s).getUTCDay();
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

  /* ---------- Clases y cupo ---------- */
  function classesOn(data, day) {
    const P = PRESETS[data.preset];
    return (P.week[weekday(day)] || []).map(([start, type, coach]) => {
      const t = P.types[type];
      return { id: day + '@' + start, day, start, end: start + t.dur, type, typeName: t.name, coach, coachName: P.coaches[coach], cap: t.cap };
    });
  }
  function getClass(data, id) {
    const [day, start] = String(id).split('@');
    return classesOn(data, day).find(c => c.start === Number(start)) || null;
  }
  function openDays(data, n = 7) {
    const out = [];
    for (let i = 0; out.length < n && i < 21; i++) {
      const d = addDays(data.now.day, i);
      if (classesOn(data, d).length) out.push(d);
    }
    return out;
  }
  function counts(data, c) {
    const list = data.bookings.filter(b => b.classId === c.id);
    const taken = list.filter(b => b.status === 'booked' || b.status === 'checkedin').length;
    return { taken, wait: list.filter(b => b.status === 'waitlist').length, left: Math.max(0, c.cap - taken) };
  }
  const started = (data, c) => c.day < data.now.day || (c.day === data.now.day && c.start <= data.now.min);
  const getStudent = (data, id) => data.students.find(s => s.id === id);
  const getPlan = (data, id) => PRESETS[data.preset].plans.find(p => p.id === id);

  /* ---------- Datos de ejemplo ---------- */
  function seed(pid, anchor) {
    const P = PRESETS[pid];
    const data = { v: 1, preset: pid, anchor, seq: 2000, me: null, students: [], bookings: [] };
    data.now = { day: anchor, min: 0 };
    for (let i = 0; i < 21 && !classesOn(data, data.now.day).length; i++) data.now.day = addDays(anchor, i + 1);
    const first = classesOn(data, data.now.day);
    data.now.min = first[0].start - 20;
    for (let i = 0; i < 24; i++) {
      const name = i < 12 ? FIRST[i] + ' ' + LAST[i] : FIRST[(i - 7) % 12] + ' ' + LAST[(i + 3) % 12];
      let plan = null;
      if (i % 6 !== 5) {
        const def = P.plans[1 + (i % 3)];
        plan = { planId: def.id, left: def.classes == null ? null : ((i * 3) % 7) + (i % 4 === 0 ? 0 : 1), expires: addDays(data.now.day, EXP[i % 12]) };
      }
      data.students.push({ id: 'a' + i, name, phone: '555 010 ' + (1000 + i), plan });
    }
    openDays(data, 7).forEach(day => classesOn(data, day).forEach(c => {
      const h = hash(c.id);
      const full = h % 5 === 0;
      const n = full ? c.cap : Math.min(c.cap - 1, Math.max(1, Math.round(c.cap * (0.25 + (h % 7) / 10))));
      const past = started(data, c);
      for (let k = 0; k < n; k++) {
        const st = data.students[(h + k) % 24];
        data.bookings.push({ id: 'R' + (++data.seq), classId: c.id, studentId: st.id, status: past ? ((h + k) % 7 === 0 ? 'noshow' : 'checkedin') : 'booked', ts: data.seq });
      }
      if (full && !past) for (let k = 0; k < (h % 3) + 1; k++) {
        data.bookings.push({ id: 'R' + (++data.seq), classId: c.id, studentId: data.students[(h + n + k) % 24].id, status: 'waitlist', ts: data.seq });
      }
    }));
    return data;
  }

  /* ---------- Acciones (lógica pura sobre data) ---------- */
  function reserve(data, classId, name, phone) {
    const c = getClass(data, classId);
    if (!c) throw fail('Esa clase ya no existe. Elige otra del horario.', 'class');
    if (started(data, c)) throw fail('Esa clase ya empezó. Elige otra del horario.', 'started');
    name = String(name || '').trim();
    if (name.length < 2) throw fail('Escribe tu nombre para apartar el lugar.', 'name');
    if (digits(phone).length !== 10) throw fail('Escribe un teléfono de 10 dígitos, por ejemplo 555 010 1000.', 'phone');
    let s = data.students.find(x => digits(x.phone) === digits(phone));
    if (s && norm(s.name) !== norm(name)) throw fail('Ese teléfono ya está asociado a otro nombre de ejemplo. Usa otro número.', 'phone');
    if (s && data.bookings.some(b => b.classId === classId && b.studentId === s.id && OPEN_STATES.includes(b.status))) throw fail('Ya tienes lugar o espera en esta clase. Revisa Mis reservas.', 'dup');
    if (!s) { s = { id: 'a' + (++data.seq), name, phone: phone.trim(), plan: null }; data.students.push(s); }
    const status = counts(data, c).left > 0 ? 'booked' : 'waitlist';
    const b = { id: 'R' + (++data.seq), classId, studentId: s.id, status, ts: data.seq };
    data.bookings.push(b);
    data.me = s.id;
    const position = status === 'waitlist' ? data.bookings.filter(x => x.classId === classId && x.status === 'waitlist' && x.ts <= b.ts).length : 0;
    return { booking: b, student: s, cls: c, position };
  }

  const isLate = (data, c) => dayDiff(data.now.day, c.day) * 1440 + c.start - data.now.min < PRESETS[data.preset].policyHours * 60;
  // Se descuenta solo si cancela tarde una reserva con lugar y el paquete tiene clases contadas.
  function willCharge(data, b) {
    const s = getStudent(data, b.studentId);
    return b.status === 'booked' && isLate(data, getClass(data, b.classId)) && !!(s.plan && s.plan.left > 0);
  }
  function findStudent(data, phone, name) {
    return data.students.find(s => digits(s.phone) === digits(phone) && norm(s.name) === norm(String(name || '').trim())) || null;
  }

  function cancel(data, bookingId) {
    const b = data.bookings.find(x => x.id === bookingId);
    if (!b || !['booked', 'waitlist'].includes(b.status)) throw fail('Esa reserva ya no se puede cancelar.', 'state');
    const c = getClass(data, b.classId);
    if (started(data, c)) throw fail('La clase ya empezó; no se puede cancelar.', 'started');
    const wasBooked = b.status === 'booked';
    b.status = 'cancelled';
    const late = wasBooked && isLate(data, c);
    const s = getStudent(data, b.studentId);
    if (late && s.plan && s.plan.left > 0) { s.plan.left--; b.charged = true; }
    if (late) b.late = true;
    let promoted = null;
    if (wasBooked) {
      promoted = data.bookings.filter(x => x.classId === c.id && x.status === 'waitlist').sort((x, y) => x.ts - y.ts)[0] || null;
      if (promoted) { promoted.status = 'booked'; promoted.promoted = true; }
    }
    return { booking: b, late, promoted, student: s, cls: c };
  }

  function checkIn(data, bookingId) {
    const b = data.bookings.find(x => x.id === bookingId);
    if (!b || b.status !== 'booked') throw fail('Esa reserva ya cambió. Revisa la lista.', 'state');
    const s = getStudent(data, b.studentId);
    b.status = 'checkedin';
    let warn = '';
    const state = planState(data, s)[0];
    if (state === 'expired') { warn = 'Paquete vencido · cobrar clase suelta'; b.cobrar = true; }
    else if (state === 'none' || state === 'empty') { warn = (state === 'empty' ? 'Sin clases en el paquete' : 'Sin paquete') + ' · cobrar clase suelta'; b.cobrar = true; }
    else if (s.plan.left != null) { s.plan.left--; b.charged = true; }
    return { booking: b, student: s, warn };
  }

  function markNotified(data, bookingId) {
    const b = data.bookings.find(x => x.id === bookingId);
    if (b) b.notified = true;
  }

  function planState(data, s) {
    if (!s.plan) return ['none', 'Sin paquete'];
    if (s.plan.expires < data.now.day) return ['expired', 'Vencido'];
    if (s.plan.left === 0) return ['empty', 'Sin clases'];
    if (dayDiff(data.now.day, s.plan.expires) <= 7 || (s.plan.left != null && s.plan.left <= 1)) return ['soon', 'Por vencer'];
    return ['ok', 'Vigente'];
  }

  /* ---------- Almacenamiento (localStorage con respaldo en memoria) ---------- */
  let memOnly = false;
  const mem = {};
  const keyOf = pid => 'estudio-fitness-demo-v1-' + pid;
  function useMemory() {
    if (memOnly) return;
    memOnly = true;
    if (typeof document !== 'undefined') {
      const n = document.querySelector('[data-storage-notice]');
      if (n) { const p = document.createElement('p'); p.className = 'notice'; p.textContent = 'Almacenamiento temporal: los cambios se pierden al recargar y no se ven en otras pestañas.'; n.append(p); }
    }
  }
  function rawGet(pid) {
    if (!memOnly) { try { return localStorage.getItem(keyOf(pid)); } catch (e) { useMemory(); } }
    return mem[pid] == null ? null : mem[pid];
  }
  function rawSet(pid, text) {
    mem[pid] = text;
    if (!memOnly) { try { localStorage.setItem(keyOf(pid), text); } catch (e) { useMemory(); } }
  }
  function load(pid) {
    const raw = rawGet(pid);
    if (raw) {
      try {
        const d = JSON.parse(raw);
        if (d.v === 1 && d.preset === pid && d.anchor === clock() && Array.isArray(d.students) && Array.isArray(d.bookings)) return d;
      } catch (e) { /* datos dañados o de otro día: se regeneran */ }
    }
    const d = seed(pid, clock());
    rawSet(pid, JSON.stringify(d));
    return d;
  }
  const save = data => rawSet(data.preset, JSON.stringify(data));
  function act(pid, fn) {
    const data = load(pid);
    const prev = JSON.stringify(data);
    const result = fn(data);
    save(data);
    const after = rawGet(pid);
    // Deshacer solo si nadie más cambió los datos (otra pestaña); si no, se niega con aviso.
    return { result, undo: () => { if (rawGet(pid) !== after) return false; rawSet(pid, prev); return true; } };
  }

  /* ---------- UI común ---------- */
  const paths = {
    check: '<path d="m5 12 4 4L19 6"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', right: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    left: '<path d="M20 12H5m6 6-6-6 6-6"/>', calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4m9-4v4m-13 3h17"/>',
    people: '<path d="M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-3.9M15 4.2a4 4 0 0 1 0 7.6"/><circle cx="9" cy="8" r="4"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>',
    phone: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    message: '<path d="M20.500 11.500a8 8 0 0 1-8 8H4l1.400-3.500a8 8 0 1 1 15.100-4.500Z"/><path d="M8.500 11.500h7"/>',
    ticket: '<path d="M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 1 0-6V6H3Z"/><path d="M14 6v12" stroke-dasharray="2 3"/>',
    alert: '<path d="M12 4 3 20h18Z"/><path d="M12 10v4m0 3v.01"/>', done: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.500 2.500L16 9"/>',
    minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>', search: '<circle cx="10.500" cy="10.500" r="5.500"/><path d="m15 15 4 4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.01"/>', hourglass: '<path d="M7 4h10M7 20h10M8 4c0 5 8 5 8 8s-8 3-8 8m8-16c0 5-8 5-8 8s8 3 8 8"/>',
    home: '<path d="m4 11 8-7 8 7v9H4Z"/><path d="M10 20v-6h4v6"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4Z"/><path d="M10 21h4"/>'
  };
  const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
  const STATUS = {
    booked: ['ok', 'check', 'Reservada'], waitlist: ['warn', 'hourglass', 'En espera'], checkedin: ['ok', 'done', 'Asistió'],
    cancelled: ['bad', 'close', 'Cancelada'], noshow: ['bad', 'alert', 'No llegó'],
    ok: ['ok', 'check', 'Vigente'], soon: ['warn', 'clock', 'Por vencer'], empty: ['bad', 'alert', 'Sin clases'], expired: ['bad', 'close', 'Vencido'], none: ['muted', 'minus', 'Sin paquete']
  };
  const chip = (key, label) => { const s = STATUS[key]; return '<span class="chip ' + s[0] + '">' + icon(s[1]) + safe(label || s[2]) + '</span>'; };

  function presetId() {
    let id = 'nova';
    try { id = new URLSearchParams(location.search).get('estudio') || 'nova'; } catch (e) { /* sin URL */ }
    return PRESETS[id] ? id : 'nova';
  }

  function hydrate(pid) {
    const P = PRESETS[pid];
    document.documentElement.dataset.preset = pid;
    document.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = icon(e.dataset.icon); });
    document.querySelectorAll('[data-p]').forEach(e => { e.textContent = P[e.dataset.p] || ''; });
    document.querySelectorAll('[data-switch]').forEach(box => {
      const page = box.dataset.switch;
      box.innerHTML = Object.keys(PRESETS).map(k => '<a href="' + page + '?estudio=' + k + '"' + (k === pid ? ' aria-current="true"' : '') + '>' + safe(k === 'lomas' ? 'Lomas Training' : k === 'nova' ? 'NOVA' : 'Firma') + '</a>').join('');
    });
    document.querySelectorAll('[data-link]').forEach(a => { a.href = a.dataset.link + '?estudio=' + pid; });
    document.title = P.name + ' · DEMO · ' + (document.title.split('·').pop().trim());
  }

  // Tras reconstruir con innerHTML: devuelve el foco al botón equivalente o, si no existe, al título.
  function keepFocus(fn, fallbackSel) {
    const a = document.activeElement;
    let sel = null;
    if (a && a !== document.body) {
      if (a.id) sel = '#' + a.id;
      else {
        const at = [...a.attributes].filter(x => /^data-(act|id|day|book|cancel|clear|next|back|mine|close)$/.test(x.name));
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

  root.Estudio = {
    PRESETS, presetId, hydrate, icon, chip, STATUS, safe, norm, digits, money, time, addDays, dayDiff, dateText, cap, wa,
    classesOn, getClass, openDays, counts, started, getStudent, getPlan, planState, isLate, willCharge, findStudent, keepFocus,
    seed, reserve, cancel, checkIn, markNotified, load, save, act, toast, bindToast,
    setToday: f => { clock = f; }, isTemporary: () => memOnly
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Estudio;
})(typeof window !== 'undefined' ? window : globalThis);
