'use strict';

/* Lógica común: presets de consultorio, datos de ejemplo, citas, almacenamiento y utilidades de UI.
   Reales (ficha.md): nombre, doctor/a, direcciones y los servicios marcados real. Todo lo demás es DEMO. */
(function (root) {
  const POR = 'por confirmar';
  const STEP = 30;
  const NOW_MIN = 650; // 10:50, hora fija de la demo para que "Ahora" tenga contenido
  const BLOCK = ['programada', 'confirmada', 'llego', 'enconsulta', 'terminada'];
  const OPEN = ['programada', 'confirmada', 'llego', 'enconsulta'];

  const TYPES = {
    valoracion: { name: 'Valoración', dur: 30, desc: 'Primera revisión y plan de tratamiento.', bring: ['Identificación oficial', 'Radiografías o estudios previos, si los tienes', 'Lista de medicamentos que tomas'] },
    limpieza: { name: 'Limpieza dental', dur: 60, desc: 'Limpieza y revisión de encías.', bring: ['Identificación oficial', 'Cepillarte los dientes antes de llegar'] },
    ortodoncia: { name: 'Ortodoncia', dur: 30, desc: 'Valoración o control de brackets y alineadores.', bring: ['Identificación oficial', 'Radiografías o fotos de tratamientos previos, si las tienes', 'Tu retenedor o alineador actual, si lo usas'] },
    odontopediatria: { name: 'Odontopediatría', dur: 30, desc: 'Revisión y cuidado dental para niñas y niños.', bring: ['Identificación del adulto acompañante', 'Cartilla de salud de la niña o el niño, si la tiene'] },
    urgencia: { name: 'Urgencia', dur: 30, desc: 'Dolor fuerte, golpe o diente roto.', confirm: true, bring: [] }
  };

  const W5 = [[540, 840], [960, 1140]];
  const PRESETS = {
    muelita: {
      id: 'muelita', name: 'Muelita Tapada Clínica Dental', short: 'Muelita Tapada', doctor: 'Dr. Luis Alberto Ortega Contreras',
      kind: 'Odontología general, ortodoncia y odontopediatría', art: 'tooth', phone: POR,
      lead: 'Odontología general, ortodoncia y odontopediatría en Bella Vista, Puebla. Agenda tu cita en línea, sin llamadas.',
      typeIds: ['valoracion', 'limpieza', 'ortodoncia', 'odontopediatria', 'urgencia'], realTypes: ['valoracion', 'ortodoncia', 'odontopediatria'],
      sedes: [{ id: 'bella-vista', name: 'Bella Vista', address: 'Av. 21 Ote. 1601, Bella Vista, Puebla 72533', q: 'Av. 21 Ote. 1601, Bella Vista, Puebla 72533, Puebla, México', chairs: 2, week: { 1: W5, 2: W5, 3: W5, 4: W5, 5: W5, 6: [[540, 780]] } }],
      services: [
        { name: 'Odontología general', desc: 'Revisión, diagnóstico y tratamiento de problemas dentales frecuentes.', icon: 'tooth', real: true },
        { name: 'Ortodoncia', desc: 'Brackets y alineadores con controles periódicos.', icon: 'brace', real: true },
        { name: 'Odontopediatría', desc: 'Atención dental para niñas y niños, en un ambiente tranquilo.', icon: 'child', real: true },
        { name: 'Limpieza dental', desc: 'Limpieza profunda y revisión de encías.', icon: 'drop', real: false },
        { name: 'Blanqueamiento', desc: 'Aclarado dental en consultorio.', icon: 'shine', real: false },
        { name: 'Resinas', desc: 'Restauraciones del color de tu diente.', icon: 'shield', real: false }
      ],
      treat: ['Ortodoncia · control mensual', 'Seguimiento infantil', 'Limpieza cada seis meses', 'Blanqueamiento · sesión 2 de 2']
    },
    banuelos: {
      id: 'banuelos', name: 'Consultorio Dental Dra. Mayte Bañuelos Juárez', short: 'Dra. Bañuelos', doctor: 'Dra. Mayte Bañuelos Juárez',
      kind: 'Odontología con dos sedes: Tlaxcala y San Andrés Cholula', art: 'chair', phone: POR,
      lead: 'Consulta dental en Tlaxcala y San Andrés Cholula. Elige sede, día y hora desde aquí.',
      typeIds: ['valoracion', 'limpieza', 'ortodoncia', 'urgencia'], realTypes: ['valoracion'],
      sedes: [
        { id: 'tlaxcala', name: 'Tlaxcala', address: 'Blvd. Mariano Sánchez local 12, Centro, Tlaxcala 90000', q: 'Blvd. Mariano Sánchez local 12, Centro, Tlaxcala 90000, México', chairs: 1, week: { 1: [[600, 840], [960, 1140]], 3: [[600, 840], [960, 1140]], 5: [[600, 840], [960, 1140]] } },
        { id: 'cholula', name: 'San Andrés Cholula', address: 'Torres Médicas, Anillo Periférico Ecológico 3507, San Andrés Cholula', q: 'Torres Médicas, Anillo Periférico Ecológico 3507, San Andrés Cholula, Puebla, México', chairs: 2, week: { 2: W5, 4: W5, 6: [[540, 780]] } }
      ],
      services: [
        { name: 'Consulta dental', desc: 'Revisión, diagnóstico y tratamiento con la Dra. Bañuelos.', icon: 'tooth', real: true },
        { name: 'Limpieza dental', desc: 'Limpieza y revisión de encías.', icon: 'drop', real: false },
        { name: 'Ortodoncia', desc: 'Valoración y controles de ortodoncia.', icon: 'brace', real: false },
        { name: 'Blanqueamiento', desc: 'Aclarado dental en consultorio.', icon: 'shine', real: false },
        { name: 'Resinas', desc: 'Restauraciones del color de tu diente.', icon: 'shield', real: false },
        { name: 'Extracciones', desc: 'Retiro de piezas dentales con anestesia local.', icon: 'tooth', real: false }
      ],
      treat: ['Ortodoncia · control mensual', 'Limpieza cada seis meses', 'Blanqueamiento · sesión 2 de 2']
    }
  };

  const FIRST = ['Ximena', 'Mateo', 'Regina', 'Diego', 'Camila', 'Sebastián', 'Valentina', 'Emilio', 'Lucía', 'Andrés'];
  const LAST = ['Aguilar', 'Bravo', 'Cortés', 'Domínguez', 'Esquivel', 'Fuentes', 'Guerra', 'Herrera', 'Lozano', 'Márquez'];

  const pad = n => String(n).padStart(2, '0');
  const time = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const asDate = s => new Date(s + 'T12:00:00Z');
  const dkey = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const addDays = (s, n) => { const d = asDate(s); d.setUTCDate(d.getUTCDate() + n); return dkey(d); };
  const weekday = s => asDate(s).getUTCDay();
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
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const dayShort = (data, d) => d === data.now.day ? 'Hoy' : d === addDays(data.now.day, 1) ? 'Mañana' : cap(dateText(d, { weekday: 'short', day: 'numeric' }).replace('.', ''));

  /* ---------- Horarios y disponibilidad ---------- */
  const getSede = (P, id) => P.sedes.find(s => s.id === id) || null;
  const hours = (sede, day) => sede.week[weekday(day)] || [];
  const blocks = a => BLOCK.includes(a.status);
  function starts(sede, day, dur) {
    const out = [];
    hours(sede, day).forEach(([a, b]) => { for (let s = a; s + dur <= b; s += STEP) out.push(s); });
    return out;
  }
  function freeChair(data, sede, day, start, dur) {
    for (let c = 1; c <= sede.chairs; c++) {
      if (!data.appts.some(a => blocks(a) && a.sede === sede.id && a.chair === c && a.day === day && start < a.start + a.dur && a.start < start + dur)) return c;
    }
    return 0;
  }
  const isPast = (data, day, start) => day < data.now.day || (day === data.now.day && start <= data.now.min);
  function availability(data, sedeId, typeId, day) {
    const sede = getSede(PRESETS[data.preset], sedeId);
    const dur = TYPES[typeId].dur;
    return starts(sede, day, dur).filter(s => !isPast(data, day, s)).map(s => ({ start: s, free: freeChair(data, sede, day, s, dur) > 0 }));
  }
  function openDays(data, sedeId, typeId, n = 7) {
    const out = [];
    for (let i = 0; out.length < n && i < 28; i++) {
      const d = addDays(data.now.day, i);
      if (availability(data, sedeId, typeId, d).some(x => x.free)) out.push(d);
    }
    return out;
  }
  function nextOpenDay(P, sedeId, after) {
    const sede = getSede(P, sedeId);
    for (let i = 1; i <= 14; i++) { const d = addDays(after, i); if (hours(sede, d).length) return d; }
    return null;
  }
  const apptsOn = (data, sedeId, day) => data.appts.filter(a => a.sede === sedeId && a.day === day).sort((a, b) => a.start - b.start || a.chair - b.chair);
  const getAppt = (data, id) => data.appts.find(a => a.id === id) || null;
  const getPatient = (data, id) => data.patients.find(p => p.id === id);
  function nextAppt(data, p) {
    return data.appts.filter(a => a.patientId === p.id && OPEN.includes(a.status)).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)[0] || null;
  }
  const clash = (data, patientId, day, start, dur) => data.appts.some(a => a.patientId === patientId && blocks(a) && a.day === day && start < a.start + a.dur && a.start < start + dur);

  const DN = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  function hoursText(sede) {
    const groups = {};
    [1, 2, 3, 4, 5, 6, 0].forEach(d => { const w = sede.week[d]; if (w) (groups[JSON.stringify(w)] = groups[JSON.stringify(w)] || { w, days: [] }).days.push(DN[d]); });
    return Object.values(groups).map(g => g.days.join(', ') + ' ' + g.w.map(([a, b]) => time(a) + '–' + time(b)).join(' y ')).join(' · ');
  }

  /* ---------- Datos de ejemplo ---------- */
  function seed(pid, anchor) {
    const P = PRESETS[pid];
    const data = { v: 1, preset: pid, anchor, seq: 3000, me: null, patients: [], appts: [] };
    let day = anchor;
    for (let i = 1; i <= 14 && !P.sedes.some(s => hours(s, day).length); i++) day = addDays(anchor, i);
    data.now = { day, min: NOW_MIN };
    for (let i = 0; i < 20; i++) {
      data.patients.push({ id: 'p' + i, name: FIRST[i % 10] + ' ' + LAST[(i * 3 + (i > 9 ? 1 : 0)) % 10], phone: '555 010 ' + (1000 + i), treatment: i % 3 === 0 ? P.treat[(i / 3) % P.treat.length] : null });
    }
    const pool = P.typeIds.filter(t => !TYPES[t].confirm);
    P.sedes.forEach(sede => {
      for (let off = 0; off < 10; off++) {
        const d = addDays(day, off);
        for (let chair = 1; chair <= sede.chairs; chair++) {
          hours(sede, d).forEach(([a, b]) => {
            let s = a;
            while (s < b) {
              const h = hash(sede.id + d + chair + s);
              const type = pool[h % pool.length];
              const dur = TYPES[type].dur;
              const p = data.patients[(h >>> 3) % 20];
              if (h % 100 < 58 && s + dur <= b && !clash(data, p.id, d, s, dur)) {
                const a2 = { id: 'C' + (++data.seq), sede: sede.id, chair, day: d, start: s, dur, type, patientId: p.id, status: 'programada' };
                if (d === day) {
                  if (s + dur <= data.now.min) a2.status = h % 9 === 0 ? 'noshow' : 'terminada';
                  else if (s <= data.now.min) a2.status = 'enconsulta';
                  else if (s - data.now.min <= 25 && h % 2 === 0) a2.status = 'llego';
                  else a2.status = h % 4 ? 'confirmada' : 'programada';
                } else a2.status = h % 5 < 2 ? 'confirmada' : 'programada';
                if (a2.status === 'programada' && h % 7 === 0) a2.notified = true;
                data.appts.push(a2);
                s += Math.ceil(dur / STEP) * STEP;
              } else s += STEP;
            }
          });
        }
      }
    });
    return data;
  }

  /* ---------- Acciones (lógica pura sobre data) ---------- */
  function book(data, o) {
    const P = PRESETS[data.preset];
    const sede = getSede(P, o.sede);
    const t = TYPES[o.type];
    if (!sede) throw fail('Elige la sede donde quieres tu cita.', 'sede');
    if (!t || !P.typeIds.includes(o.type)) throw fail('Elige el tipo de consulta.', 'type');
    if (t.confirm) throw fail('Las urgencias se confirman por WhatsApp con el consultorio.', 'type');
    const start = Number(o.start);
    if (!o.day || !Number.isFinite(start)) throw fail('Elige el día y la hora de tu cita.', 'when');
    const phone = String(o.phone || '').trim();
    const name = String(o.name || '').trim();
    if (digits(phone).length !== 10) throw fail('Escribe un teléfono de 10 dígitos, por ejemplo 555 010 1002.', 'phone');
    // Sin pistas sobre si el teléfono existe: nuevo nunca se enlaza a un expediente; recurrente se enlaza si existe y si no, queda por verificar.
    let p = o.kind === 'recurrente' ? data.patients.find(x => digits(x.phone) === digits(phone)) : null;
    if (o.kind !== 'recurrente' && name.length < 2) throw fail('Escribe tu nombre para apartar la cita.', 'name');
    if (!starts(sede, o.day, t.dur).includes(start)) throw fail('Ese horario no existe en esta sede. Elige otro.', 'slot');
    if (isPast(data, o.day, start)) throw fail('Ese horario ya pasó. Elige otro.', 'past');
    if (p && clash(data, p.id, o.day, start, t.dur)) throw fail('Ya tienes una cita que se cruza con ese horario.', 'dup');
    const chair = freeChair(data, sede, o.day, start, t.dur);
    if (!chair) throw fail('Ese horario se acaba de ocupar. Elige otro.', 'taken');
    if (!p) { p = { id: 'p' + (++data.seq), name: name || 'Paciente por verificar', phone, treatment: null }; data.patients.push(p); }
    const a = { id: 'C' + (++data.seq), sede: sede.id, chair, day: o.day, start, dur: t.dur, type: o.type, patientId: p.id, status: 'programada', kind: o.kind === 'recurrente' ? 'recurrente' : 'nuevo' };
    data.appts.push(a);
    data.me = a.id;
    return { appt: a, patient: p, sede, type: t };
  }

  const FLOW = {
    arrive: ['llego', ['programada', 'confirmada']], start: ['enconsulta', ['llego']],
    finish: ['terminada', ['enconsulta']], noshow: ['noshow', ['programada', 'confirmada']],
    confirm: ['confirmada', ['programada']], cancel: ['cancelada', ['programada', 'confirmada', 'llego']]
  };
  function advance(data, id, action) {
    const a = getAppt(data, id);
    const f = FLOW[action];
    if (!a || !f || !f[1].includes(a.status)) throw fail('Esa cita ya cambió. Revisa la agenda.', 'state');
    if (action === 'start') {
      const busy = data.appts.find(x => x !== a && x.sede === a.sede && x.chair === a.chair && x.day === a.day && x.status === 'enconsulta');
      if (busy) throw fail('El sillón ' + a.chair + ' está ocupado con ' + getPatient(data, busy.patientId).name + '. Termina esa consulta primero.', 'chair');
    }
    a.status = f[0];
    return { appt: a, patient: getPatient(data, a.patientId) };
  }
  function markNotified(data, id) { const a = getAppt(data, id); if (a) a.notified = true; }

  /* ---------- Almacenamiento (localStorage con respaldo en memoria) ---------- */
  let memOnly = false;
  const mem = {};
  const keyOf = pid => 'consultorio-dental-demo-v1-' + pid;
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
        if (d.v === 1 && d.preset === pid && d.anchor === clock() && Array.isArray(d.patients) && Array.isArray(d.appts)) return d;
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
    const result = fn(data); // si lanza, no se guarda nada
    save(data);
    const after = rawGet(pid);
    // Deshacer solo si nadie más cambió los datos (otra pestaña); si no, se niega con aviso.
    return { result, undo: () => { if (rawGet(pid) !== after) return false; rawSet(pid, prev); return true; } };
  }

  /* ---------- Textos de WhatsApp (sin número: el del consultorio está por confirmar) ---------- */
  function whenText(data, a) {
    const sede = getSede(PRESETS[data.preset], a.sede);
    return TYPES[a.type].name + ', ' + dateText(a.day, { weekday: 'long', day: 'numeric', month: 'long' }) + ' a las ' + time(a.start) + ' en ' + sede.name;
  }
  const waBooked = (data, a) => wa('Hola, soy ' + getPatient(data, a.patientId).name + '. Agendé una cita en ' + PRESETS[data.preset].short + ' (DEMO): ' + whenText(data, a) + '. Quedo pendiente de su confirmación.');
  const waRemind = (data, a) => wa('Hola ' + getPatient(data, a.patientId).name + ', te escribe ' + PRESETS[data.preset].short + ' (DEMO). Te recordamos tu cita: ' + whenText(data, a) + '. ¿Nos confirmas tu asistencia respondiendo este mensaje?');
  const waUrgent = P => wa('Hola, quisiera saber si ' + P.short + ' atiende urgencias dentales y en qué horario (mensaje de la demo).');

  /* ---------- UI común ---------- */
  const paths = {
    check: '<path d="m5 12 4 4L19 6"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', right: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    left: '<path d="M20 12H5m6 6-6-6 6-6"/>', calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4m9-4v4m-13 3h17"/>',
    people: '<path d="M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-3.9M15 4.2a4 4 0 0 1 0 7.6"/><circle cx="9" cy="8" r="4"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    message: '<path d="M20.5 11.5a8 8 0 0 1-8 8H4l1.4-3.5a8 8 0 1 1 15.1-4.5Z"/><path d="M8.5 11.5h7"/>',
    alert: '<path d="M12 4 3 20h18Z"/><path d="M12 10v4m0 3v.01"/>', done: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
    minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>', search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.01"/>', hourglass: '<path d="M7 4h10M7 20h10M8 4c0 5 8 5 8 8s-8 3-8 8m8-16c0 5-8 5-8 8s8 3 8 8"/>',
    home: '<path d="m4 11 8-7 8 7v9H4Z"/><path d="M10 20v-6h4v6"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4Z"/><path d="M10 21h4"/>',
    tooth: '<path d="M7.5 3.5c-2.5 0-4 2-4 4.5 0 2.5 1.5 3.5 2 6 .5 2.5.8 6 2.5 6 1.7 0 1.5-4 3.5-4s1.8 4 3.5 4c1.7 0 2-3.5 2.5-6 .5-2.5 2-3.5 2-6 0-2.5-1.5-4.5-4-4.5-1.8 0-2.2.8-4 .8S9.3 3.5 7.5 3.5Z"/>',
    brace: '<rect x="3" y="8.5" width="18" height="7" rx="3.5"/><path d="M8 8.5v7m4-7v7m4-7v7"/>',
    child: '<circle cx="12" cy="7" r="3.5"/><path d="M6 21v-3a6 6 0 0 1 12 0v3M10.5 7h.01M13.5 7h.01"/>',
    drop: '<path d="M12 3.5s6 6.2 6 10.5a6 6 0 0 1-12 0c0-4.300 6-10.500 6-10.500Z"/>',
    shine: '<path d="m12 4 1.800 5.200L19 11l-5.200 1.800L12 18l-1.800-5.200L5 11l5.200-1.800Z"/>',
    shield: '<path d="M12 3.500 5 6v5.500c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6Z"/><path d="m9 12 2.200 2.200L15 10"/>',
    chair: '<path d="M5 6c0 5 1 8 4 9h9m-9 0v5m-3 0h8"/><rect x="3.500" y="3" width="4" height="8" rx="2"/>',
    clipboard: '<rect x="5" y="4.500" width="14" height="16.500" rx="2"/><path d="M9 4.500h6v-1.500H9ZM8.500 11h7m-7 4h5"/>',
    play: '<path d="M8 5.500v13l10-6.500Z"/>'
  };
  const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
  const STATUS = {
    programada: ['warn', 'clock', 'Por confirmar'], confirmada: ['ok', 'check', 'Confirmada'], llego: ['info', 'user', 'En sala de espera'],
    enconsulta: ['info', 'chair', 'En consulta'], terminada: ['muted', 'done', 'Terminada'], noshow: ['bad', 'alert', 'No llegó'], cancelada: ['bad', 'close', 'Cancelada']
  };
  const chip = (key, label) => { const s = STATUS[key]; return '<span class="chip ' + s[0] + '">' + icon(s[1]) + safe(label || s[2]) + '</span>'; };

  /* Ilustraciones propias del hero: diente con cepillo (Muelita) y sillón dental (Bañuelos). */
  const TOOTH = 'M60 10C30 10 8 34 8 70c0 30 16 46 22 80 6 36 10 62 28 62 18 0 20-42 42-42s24 42 42 42c18 0 22-26 28-62 6-34 22-50 22-80 0-36-22-60-52-60-16 0-26 10-40 10S76 10 60 10Z';
  const ART = {
    tooth: '<svg class="art" viewBox="0 0 480 400" role="img" aria-labelledby="art-t"><title id="art-t">Un diente junto a un cepillo de dientes con pasta</title>' +
      '<circle class="a-soft" cx="240" cy="205" r="178"/>' +
      '<circle class="a-line" cx="86" cy="96" r="11"/><circle class="a-line" cx="60" cy="140" r="6"/><circle class="a-line" cx="410" cy="82" r="9"/>' +
      '<g transform="translate(110 70) scale(1.1)"><path class="a-main" d="' + TOOTH + '"/><path class="a-shade" d="M150 40c14 6 24 24 22 46"/>' +
      '<path class="a-shade" d="M34 56c4-16 14-26 30-30"/></g>' +
      '<g transform="translate(330 262) rotate(-38)"><rect class="a-acc" x="44" y="-11" width="150" height="22" rx="11"/><rect class="a-acc" x="14" y="-7" width="40" height="14" rx="6"/>' +
      '<rect class="a-main" x="-50" y="-15" width="76" height="30" rx="9"/>' +
      '<g class="a-bristle"><rect x="-44" y="-33" width="7" height="20" rx="3"/><rect x="-32" y="-33" width="7" height="20" rx="3"/><rect x="-20" y="-33" width="7" height="20" rx="3"/><rect x="-8" y="-33" width="7" height="20" rx="3"/><rect x="4" y="-33" width="7" height="20" rx="3"/><rect x="16" y="-33" width="7" height="20" rx="3"/></g>' +
      '<rect class="a-paste" x="-46" y="-42" width="70" height="12" rx="6"/></g>' +
      '<circle class="a-bubble" cx="336" cy="104" r="16"/><circle class="a-bubble" cx="372" cy="138" r="10"/><circle class="a-bubble" cx="318" cy="150" r="7"/></svg>',
    chair: '<svg class="art" viewBox="0 0 480 400" role="img" aria-labelledby="art-t"><title id="art-t">Un sillón dental con lámpara y bandeja de instrumental</title>' +
      '<circle class="a-soft" cx="240" cy="205" r="178"/>' +
      '<circle class="a-ring" cx="64" cy="70" r="40"/><g transform="translate(42 46) scale(.22)"><path class="a-main" d="' + TOOTH + '"/></g>' +
      '<path class="a-line" d="M60 346H430"/>' +
      '<path class="a-beam" d="M318 112 410 232 260 232Z"/>' +
      '<path class="a-stroke" d="M398 346V128c0-34-30-52-70-52"/><rect class="a-acc" x="278" y="62" width="64" height="30" rx="14"/><circle class="a-main" cx="312" cy="77" r="6"/>' +
      '<rect class="a-main" x="196" y="326" width="150" height="18" rx="9"/><rect class="a-acc" x="256" y="270" width="26" height="60" rx="6"/>' +
      '<g transform="rotate(-20 190 260)"><rect class="a-acc" x="140" y="106" width="58" height="168" rx="26"/><rect class="a-main" x="128" y="92" width="82" height="40" rx="18"/></g>' +
      '<rect class="a-acc" x="168" y="244" width="178" height="38" rx="18"/>' +
      '<g transform="rotate(14 340 262)"><rect class="a-acc" x="332" y="248" width="64" height="26" rx="12"/></g>' +
      '<path class="a-stroke" d="M170 230c40 12 80 6 110-10"/>' +
      '<rect class="a-main" x="28" y="224" width="86" height="12" rx="6"/><path class="a-stroke" d="M72 236v110"/><path class="a-stroke" d="M44 220v-28m16 28v-34m16 34v-22"/></svg>'
  };

  function presetId() {
    let id = 'muelita';
    try { id = new URLSearchParams(location.search).get('clinica') || 'muelita'; } catch (e) { /* sin URL */ }
    return PRESETS[id] ? id : 'muelita';
  }
  function hydrate(pid) {
    const P = PRESETS[pid];
    document.documentElement.dataset.preset = pid;
    document.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = icon(e.dataset.icon); });
    document.querySelectorAll('[data-p]').forEach(e => { e.textContent = P[e.dataset.p] || ''; });
    document.querySelectorAll('[data-art]').forEach(e => { e.innerHTML = ART[P.art]; });
    document.querySelectorAll('[data-switch]').forEach(box => {
      box.innerHTML = Object.keys(PRESETS).map(k => '<a href="' + box.dataset.switch + '?clinica=' + k + '"' + (k === pid ? ' aria-current="true"' : '') + '>' + safe(PRESETS[k].short) + '</a>').join('');
    });
    document.querySelectorAll('[data-link]').forEach(a => { a.href = a.dataset.link + '?clinica=' + pid; });
    document.title = P.short + ' · DEMO · ' + document.title.split('·').pop().trim();
  }

  // Tras reconstruir con innerHTML: devuelve el foco al botón equivalente o, si no existe, al título.
  function keepFocus(fn, fallbackSel) {
    const a = document.activeElement;
    let sel = null;
    if (a && a !== document.body) {
      if (a.id) sel = '#' + a.id;
      else {
        const at = [...a.attributes].filter(x => /^data-(act|id|day|start|sede|type|map|view)$/.test(x.name));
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

  root.Clinica = {
    PRESETS, TYPES, STATUS, presetId, hydrate, icon, chip, safe, norm, digits, money, time, addDays, dateText, cap, plural, dayShort, wa,
    getSede, hours, hoursText, starts, freeChair, availability, openDays, nextOpenDay, apptsOn, getAppt, getPatient, nextAppt, isPast,
    seed, book, advance, markNotified, load, save, act, whenText, waBooked, waRemind, waUrgent, keepFocus, toast, bindToast,
    setToday: f => { clock = f; }, isTemporary: () => memOnly
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Clinica;
})(typeof window !== 'undefined' ? window : globalThis);
