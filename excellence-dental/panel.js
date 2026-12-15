/* Panel de la Dra. Brenda Cervantes (demo). Lógica pura arriba (probada con prueba-panel.js), interfaz abajo.
   Comparte localStorage 'excellence.v2' con el asistente (agente.js) y el sitio (index.html). */
(function (root) {
  'use strict';
  var ST = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./store.js') : root.ExStore;
  var TRATS = ST.TRATS, CAMPOS = ST.CAMPOS;

  /* ---------- reloj y reglas de la demo ---------- */
  var DEMO = { fecha: '2026-12-14', min: 600 };          // lunes 14 dic 2026, 10:00 (fijo y coherente con los datos de ejemplo)
  var GINI = 540, GFIN = 1140;                            // agenda 9:00-19:00. shortcut: horario real por confirmar, ajustar al confirmarlo
  var SEDES = {
    puebla: { id: 'puebla', nombre: 'Puebla', dias: [1, 2, 3, 4, 5], dir: 'Calle San Miguel 610, Col. Bugambilias, 72580, Puebla' }
  };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function dow(f) { return new Date(f + 'T12:00:00Z').getUTCDay(); }
  function suma(f, n) { var t = new Date(f + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function fechaOk(f) { return /^\d{4}-\d{2}-\d{2}$/.test(f || '') && !isNaN(Date.parse(f)) && suma(f, 0) === f; }
  function fmt(f, o) { return new Date(f + 'T12:00:00Z').toLocaleDateString('es-MX', Object.assign({ timeZone: 'UTC' }, o)); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function fechaLarga(f) { return cap(fmt(f, { weekday: 'long', day: 'numeric', month: 'long' })); }
  function fechaCorta(f) { return fmt(f, { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', ''); }
  function lunesDe(f) { var w = dow(f); return suma(f, w === 0 ? -6 : 1 - w); }
  function fmtTel(t) { return t ? t.slice(0, 3) + ' ' + t.slice(3, 6) + ' ' + t.slice(6) : 'Sin teléfono'; }
  function tt(t) { return /^Aún no sé/.test(t) ? 'valoración' : t; }
  function durDe(trat) { return /Biopsia|valoraci/i.test(trat || '') ? 30 : 60; }
  function dirSede() { return SEDES.puebla.dir; }
  function pac(d, id) { return d.pac.filter(function (p) { return p.id === id; })[0] || { id: id, nombre: 'Paciente', tel: '' }; }
  function cita(d, id) { return d.citas.filter(function (c) { return c.id === id; })[0]; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
  function err(msg) { return { ok: false, msg: msg }; }
  // supuesto de la demo: los días de atención NO están confirmados.
  // La Dra. los cambia en Asistente > Respuestas pendientes (cfg.dias); sin eso se usan SEDES[x].dias.
  var ORD = [1, 2, 3, 4, 5, 6, 0], DN = { 1: 'lunes', 2: 'martes', 3: 'miércoles', 4: 'jueves', 5: 'viernes', 6: 'sábado', 0: 'domingo' }, DL = { 1: 'L', 2: 'M', 3: 'X', 4: 'J', 5: 'V', 6: 'S', 0: 'D' };
  function diasDe(d, id) { var c = d.cfg && d.cfg.dias && d.cfg.dias[id]; return Array.isArray(c) && c.length ? ORD.filter(function (w) { return c.indexOf(w) >= 0; }) : SEDES[id].dias; }
  function corridas(l) { var r = [], c = []; l.forEach(function (w) { if (c.length && ORD.indexOf(c[c.length - 1]) === ORD.indexOf(w) - 1) c.push(w); else { c = [w]; r.push(c); } }); return r; }
  function diasLargo(l) { return corridas(l).map(function (r) { return r.length > 2 ? DN[r[0]] + ' a ' + DN[r[r.length - 1]] : r.map(function (w) { return DN[w]; }).join(' y '); }).join(', '); }
  function diasCorto(l) { return corridas(l).map(function (r) { return r.length > 1 ? DL[r[0]] + '–' + DL[r[r.length - 1]] : DL[r[0]]; }).join(','); }
  function guardarDias(d, v) {   // v = {puebla:[...]} o null para volver al supuesto
    if (!v) { delete d.cfg.dias; return { ok: true }; }
    var o = {};
    for (var k in SEDES) {
      var l = (v[k] || []).map(Number).filter(function (w) { return ORD.indexOf(w) >= 0; });
      if (!l.length) return err('Elige al menos un día de atención en ' + SEDES[k].nombre + '.');
      o[k] = l;
    }
    d.cfg.dias = o; return { ok: true };
  }
  function activa(c) { return c.estado !== 'cancelada' && c.estado !== 'noshow'; }

  function validarCita(d, o) {
    var s = SEDES[o.sede];
    if (!s) return err('Elige una sede.');
    if (!fechaOk(o.fecha)) return err('Elige una fecha válida.');
    var dl = diasDe(d, s.id);
    if (dl.indexOf(dow(o.fecha)) < 0) return err(s.nombre + ' atiende ' + diasLargo(dl) + (d.cfg.dias ? '' : ' (supuesto de la demo, por confirmar: se cambia en Asistente)') + '.');
    if (typeof o.ini !== 'number' || o.ini % 30 || o.ini < GINI || o.ini + o.dur > GFIN)
      return err('La hora debe estar entre ' + hhmm(GINI) + ' y ' + hhmm(GFIN) + ', en bloques de 30 min.');
    if (o.fecha < DEMO.fecha || (o.fecha === DEMO.fecha && o.ini < DEMO.min)) return err('Esa fecha y hora ya pasaron.');
    var c = d.citas.filter(function (x) { return x.id !== o.ignorar && x.fecha === o.fecha && activa(x) && o.ini < x.ini + x.dur && x.ini < o.ini + o.dur; })[0];
    if (c) return err('Choca con ' + pac(d, c.pac).nombre + ' (' + hhmm(c.ini) + '–' + hhmm(c.ini + c.dur) + ').');
    return { ok: true };
  }
  function primerHueco(d, sede, dur, desde) {
    for (var i = 0; i < 60; i++) {
      var f = suma(desde || DEMO.fecha, i);
      for (var m = GINI; m + dur <= GFIN; m += 30) if (validarCita(d, { sede: sede, fecha: f, ini: m, dur: dur }).ok) return { fecha: f, ini: m };
    }
    return null;
  }
  function agendar(d, o) {
    var nombre = String(o.nombre || '').trim().slice(0, 60), trat = o.trat, tel = '';
    if (o.pac) nombre = pac(d, o.pac).nombre;
    if (nombre.length < 2) return err('Escribe el nombre del paciente.');
    if (TRATS.indexOf(trat) < 0) return err('Elige el tratamiento.');
    if (o.tel) { tel = ST.tel(o.tel); if (!tel) return err('El teléfono debe tener 10 dígitos, por ejemplo 555 012 3456.'); }
    var dur = durDe(trat), v = validarCita(d, { sede: o.sede, fecha: o.fecha, ini: o.ini, dur: dur });
    if (!v.ok) return v;
    var p = o.pac ? pac(d, o.pac) : d.pac.filter(function (x) { return norm(x.nombre) === norm(nombre) && (!tel || !x.tel || x.tel === tel); })[0];   // mismo nombre con otro teléfono = otra persona
    if (!p || !d.pac.some(function (x) { return x.id === p.id; })) { p = { id: ST.id('p'), nombre: nombre, tel: tel, interes: trat }; d.pac.push(p); }
    else { if (tel) p.tel = tel; p.interes = trat; }
    var c = { id: ST.id('c'), pac: p.id, trat: trat, sede: o.sede, fecha: o.fecha, ini: o.ini, dur: dur, estado: 'programada' };
    if (o.sol) {
      c.sol = o.sol;
      d.sol.forEach(function (s) { if (s.id === o.sol) { s.estado = 'agendada'; s.cita = c.id; if (tel) s.tel = tel; } });
    }
    d.citas.push(c);
    return { ok: true, cita: c, pac: p };
  }
  function mover(d, id, o) {
    var c = cita(d, id), v;
    if (!c) return err('No encontré la cita.');
    v = validarCita(d, { sede: o.sede, fecha: o.fecha, ini: o.ini, dur: c.dur, ignorar: id });
    if (!v.ok) return v;
    c.sede = o.sede; c.fecha = o.fecha; c.ini = o.ini; c.recordado = false;
    if (c.estado === 'confirmada') c.estado = 'programada';   // al cambiar la hora hay que reconfirmar
    return { ok: true, cita: c };
  }
  function estadoCita(d, id, e) { var c = cita(d, id); if (!c) return err('No encontré la cita.'); c.estado = e; return { ok: true }; }
  function estadoSol(d, id, e) { d.sol.forEach(function (s) { if (s.id === id) s.estado = e; }); return { ok: true }; }
  function siguiente(c) {
    var hoy = c.fecha === DEMO.fecha;
    if (c.estado === 'programada') return hoy ? ['llego', 'Llegó'] : ['confirmada', 'Confirmar cita'];
    if (c.estado === 'confirmada') return hoy ? ['llego', 'Llegó'] : null;
    if (c.estado === 'llego') return ['enconsulta', 'En consulta'];
    if (c.estado === 'enconsulta') return ['terminada', 'Terminó'];
    return null;
  }
  function waUrl(tel, txt) { var t = ST.tel(tel); return t ? 'https://wa.me/52' + t + '?text=' + encodeURIComponent(txt) : null; }
  function msgConfirmacion(d, c) {
    var p = pac(d, c.pac), cf = d.cfg;
    return 'Hola ' + p.nombre + ', te escribe el consultorio de la Dra. Brenda Cervantes (Excellence Dental). Tu cita de ' + tt(c.trat) + ' queda para el ' +
      fechaLarga(c.fecha).toLowerCase() + ' a las ' + hhmm(c.ini) + ' en ' + SEDES[c.sede].nombre + ': ' + dirSede(c.sede, cf) + '. ¿Nos confirmas que asistirás? Gracias.';
  }
  function msgRecordatorio(d, c) {
    return 'Hola ' + pac(d, c.pac).nombre + ', te recordamos tu cita de mañana, ' + fechaLarga(c.fecha).toLowerCase() + ', a las ' + hhmm(c.ini) + ' en ' +
      SEDES[c.sede].nombre + ' (' + dirSede(c.sede, d.cfg) + '). Dra. Brenda Cervantes · Excellence Dental. ¿Nos confirmas?';
  }
  function msgSolicitud(s) {
    return 'Hola ' + s.nombre + ', te escribe el consultorio de la Dra. Brenda Cervantes (Excellence Dental). Recibimos tu solicitud de ' + tt(s.tratamiento) +
      ' en ' + SEDES.puebla.nombre + '. ¿Qué día y hora te acomodan? Te confirmamos la disponibilidad.';
  }
  function recordatorios(d) {
    var f = suma(DEMO.fecha, 1);
    return d.citas.filter(function (c) { return c.fecha === f && (c.estado === 'programada' || c.estado === 'confirmada'); }).sort(function (a, b) { return a.ini - b.ini; });
  }
  function temas(d) {
    var m = {}; d.conv.forEach(function (x) { m[x.tema] = (m[x.tema] || 0) + 1; });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  }
  function guardarRespuestas(d, vals) {
    var n = 0;
    Object.keys(CAMPOS).forEach(function (k) {
      if (vals[k] === undefined) return;
      var v = String(vals[k]).replace(/\s+/g, ' ').trim().slice(0, 120);
      if ((d.cfg[k] || '') !== v) n++;
      if (v) d.cfg[k] = v; else delete d.cfg[k];
    });
    d.pend.forEach(function (q) { if (q.campo && d.cfg[q.campo] && q.estado === 'abierta') q.estado = 'resuelta'; });
    return { ok: true, n: n };
  }
  // deshacer por registro: se guarda solo lo tocado (valor anterior) y se revierte sobre el storage actual
  var COLS = ['sol', 'pend', 'col', 'citas', 'pac'];
  function diff(a, b) {
    var ch = [];
    COLS.forEach(function (k) {
      var ma = {}, mb = {}; a[k].forEach(function (x) { ma[x.id] = x; }); b[k].forEach(function (x) { mb[x.id] = x; });
      Object.keys(mb).forEach(function (id) { if (!ma[id]) ch.push([k, id, null]); else if (JSON.stringify(ma[id]) !== JSON.stringify(mb[id])) ch.push([k, id, ma[id]]); });
      Object.keys(ma).forEach(function (id) { if (!mb[id]) ch.push([k, id, ma[id]]); });
    });
    Object.keys(CAMPOS).concat('dias').forEach(function (f) { if (JSON.stringify(a.cfg[f] || '') !== JSON.stringify(b.cfg[f] || '')) ch.push(['cfg', f, a.cfg[f] === undefined ? null : a.cfg[f]]); });
    return ch;
  }
  function revertir(d, ch) {
    ch.forEach(function (c) {
      var k = c[0], id = c[1], prev = c[2];
      if (k === 'cfg') { if (prev === null) delete d.cfg[id]; else d.cfg[id] = prev; return; }
      var i = -1; d[k].forEach(function (x, j) { if (x.id === id) i = j; });
      if (prev === null) { if (i >= 0) d[k].splice(i, 1); } else if (i >= 0) d[k][i] = prev; else d[k].push(prev);
    });
  }

  /* ---------- datos de ejemplo (ficticios) ---------- */
  function sembrar(d, conservar) {   // conservar: primera carga, deja lo que el asistente ya guardó
    var T = TRATS, real = conservar ? { sol: d.sol, pend: d.pend, conv: d.conv, col: d.col, cfg: d.cfg } : null, hoy = DEMO.fecha, mk = function (f, h, m) { return new Date(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8), h, m).toISOString(); };
    d.pac = [
      ['p1', 'Carlos Alberto Sánchez Gómez', '5550123401', 7], ['p2', 'Ana Laura Martínez López', '5550234512', 0], ['p3', 'José Luis Pérez Cruz', '5550345623', 1],
      ['p4', 'Sofía Ramírez Torres', '5550456734', 4], ['p5', 'Miguel Ángel Hernández Díaz', '5550567845', 2], ['p6', 'Daniela Flores Vega', '5550678956', 3],
      ['p7', 'Luis Fernando Morales Ruiz', '5550789067', 1], ['p8', 'Verónica Castillo Ríos', '5550890178', 5], ['p9', 'Ricardo Méndez Ortiz', '5550901289', 0],
      ['p10', 'Paola Jiménez Salazar', '5550112390', 1], ['p11', 'Gabriela Núñez Aguilar', '5550223401', 2]
    ].map(function (a) { return { id: a[0], nombre: a[1], tel: a[2], interes: T[a[3]], ej: 1 }; });
    var C = [
      ['c1', 'p1', 7, 0, 540, 'terminada'], ['c2', 'p2', 0, 0, 570, 'enconsulta'], ['c3', 'p3', 1, 0, 630, 'llego'], ['c4', 'p4', 4, 0, 720, 'confirmada'],
      ['c5', 'p5', 2, 0, 780, 'programada'], ['c6', 'p6', 3, 0, 960, 'programada'],
      ['c7', 'p7', 1, 1, 540, 'programada'], ['c8', 'p8', 5, 1, 660, 'programada'], ['c9', 'p9', 0, 1, 720, 'confirmada'],
      ['c10', 'p6', 3, 2, 1020, 'programada'], ['c11', 'p3', 1, 3, 660, 'confirmada']
    ].map(function (a) { return { id: a[0], pac: a[1], trat: T[a[2]], sede: 'puebla', fecha: suma(hoy, a[3]), ini: a[4], dur: durDe(T[a[2]]), estado: a[5], ej: 1 }; });
    // c12-c14 (antes en otra sede) pasan a Puebla, días de atención lun-vie
    C.push({ id: 'c12', pac: 'p10', trat: T[1], sede: 'puebla', fecha: suma(hoy, 4), ini: 600, dur: 60, estado: 'programada', ej: 1 },
      { id: 'c13', pac: 'p7', trat: T[1], sede: 'puebla', fecha: suma(hoy, 4), ini: 690, dur: 60, estado: 'programada', ej: 1 },
      { id: 'c14', pac: 'p11', trat: T[2], sede: 'puebla', fecha: suma(hoy, 7), ini: 600, dur: 60, estado: 'confirmada', ej: 1 });
    d.citas = C;
    d.sol = [
      { id: 'ej-s1', nombre: 'Fernanda Aguilar Ruiz', tel: '5550334512', tratamiento: T[1], sede: 'Puebla (San Miguel 610, Bugambilias)', dia: 'Martes', turno: 'Mañana', creada: mk(hoy, 8, 41), estado: 'nueva', origen: 'asistente' },
      { id: 'ej-s2', nombre: 'Jorge Contreras Vidal', tel: '', tratamiento: T[0], sede: 'Puebla (San Miguel 610, Bugambilias)', dia: 'Esta semana', turno: 'Tarde', creada: mk(hoy, 9, 27), estado: 'nueva', origen: 'asistente' },
      { id: 'ej-s3', nombre: 'Mariana Solís Herrera', tel: '5550445623', tratamiento: T[3], sede: 'Puebla (San Miguel 610, Bugambilias)', dia: 'Sábado', turno: 'Indistinto', creada: mk(suma(hoy, -1), 19, 5), estado: 'nueva', origen: 'sitio' },
      { id: 'ej-s4', nombre: 'Ricardo Méndez Ortiz', tel: '5550901289', tratamiento: T[0], sede: 'Puebla (San Miguel 610, Bugambilias)', dia: 'Martes', turno: 'Tarde', creada: mk(suma(hoy, -2), 12, 14), estado: 'agendada', origen: 'asistente', cita: 'c9' },
      { id: 'ej-s5', nombre: 'Laura Vázquez Mora', tel: '5550556734', tratamiento: T[7], sede: 'Puebla (San Miguel 610, Bugambilias)', dia: 'Cualquier día', turno: 'Indistinto', creada: mk(suma(hoy, -3), 17, 40), estado: 'descartada', origen: 'asistente' }
    ];
    d.col = [
      { id: 'ej-k1', nombre: 'Dr. Eduardo Palacios', esp: 'Ortodoncia', tel: '5550667845', nota: 'Pide el catálogo de procedimientos y costos de apoyo quirúrgico.', creada: mk(suma(hoy, -1), 20, 10), estado: 'nueva' },
      { id: 'ej-k2', nombre: 'Dra. Karla Montes', esp: 'Periodoncia', tel: '5550778956', nota: 'Quiere apoyo quirúrgico en su consultorio de Texmelucan.', creada: mk(suma(hoy, -4), 11, 2), estado: 'enviado' }
    ];
    d.pend = [
      ['horario', 'Horario', '¿A qué hora abren?', 4], ['valoracion', 'Precios', '¿Cuánto cuesta la valoración?', 3],
      ['promo', 'Promo MUELITAS', '¿Hasta cuándo es la promo de muelas del juicio?', 2], [null, 'Otros', '¿Aceptan tarjeta o meses sin intereses?', 1]
    ].map(function (a, i) { return { id: 'ej-q' + i, campo: a[0], clave: a[0] || 'o:' + a[2].toLowerCase(), tema: a[1], texto: a[2], veces: a[3], creada: mk(hoy, 8, i), estado: 'abierta' }; });
    d.conv = [];
    [['Muelas del juicio', 9], ['Implantes', 7], ['Precios', 6], ['Sedes', 6], ['Horario', 5], ['Agendar cita', 5], ['Promo MUELITAS', 4], ['Otros', 3], ['Urgencias', 2], ['Colegas', 2]]
      .forEach(function (a) { for (var i = 0; i < a[1]; i++) d.conv.push({ t: mk(suma(hoy, -(i % 6)), 9 + i, 5), tema: a[0] }); });
    if (real) { d.sol = real.sol.concat(d.sol); d.pend = real.pend.concat(d.pend); d.conv = d.conv.concat(real.conv); d.col = real.col.concat(d.col); d.cfg = real.cfg; }
    else d.cfg = {};
    d.sembrado = true;
    return d;
  }

  var LOGICA = { DEMO: DEMO, SEDES: SEDES, durDe: durDe, validarCita: validarCita, primerHueco: primerHueco, agendar: agendar, mover: mover, estadoCita: estadoCita,
    estadoSol: estadoSol, recordatorios: recordatorios, msgConfirmacion: msgConfirmacion, msgRecordatorio: msgRecordatorio, msgSolicitud: msgSolicitud, waUrl: waUrl,
    temas: temas, guardarRespuestas: guardarRespuestas, guardarDias: guardarDias, diasDe: diasDe, diff: diff, revertir: revertir, sembrar: sembrar, siguiente: siguiente, suma: suma, hhmm: hhmm };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGICA;
  if (typeof document === 'undefined') return;

  /* ====================== interfaz ====================== */
  var app = document.getElementById('app'), toastEl = document.getElementById('toast'), toastT = null;
  var V = { vista: 'hoy', sede: 'puebla', semana: lunesDe(DEMO.fecha), fEstado: 'nueva', fTrat: '', q: '' };
  var VISTAS = ['hoy', 'solicitudes', 'agenda', 'pacientes', 'asistente', 'colegas'];
  var NOMBRES = { hoy: 'Hoy', solicitudes: 'Solicitudes', agenda: 'Agenda', pacientes: 'Pacientes', asistente: 'Asistente', colegas: 'Colegas' };
  var ICO = {
    clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', check: 'M5 12.5l4.5 4.5L19 7.5', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-3.5 3.6-6 8-6s8 2.5 8 6',
    play: 'M8 5l11 7-11 7z', done: 'M2 12.5l4.5 4.5L14 8M10 15l2 2L22 7', close: 'M6 6l12 12M18 6L6 18', ban: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.6 5.6l12.8 12.8',
    wa: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z', plus: 'M12 5v14M5 12h14', prev: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6',
    inbox: 'M4 13l2-8h12l2 8v6H4zM4 13h5l1 2h4l1-2h5', pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
    arch: 'M4 5h16v4H4zM6 9v10h12V9M10 13h4'
  };
  var EST = {
    programada: ['Por confirmar', 'clock', 'e-prog'], confirmada: ['Confirmada', 'check', 'e-conf'], llego: ['En sala de espera', 'user', 'e-sala'], enconsulta: ['En consulta', 'play', 'e-cons'],
    terminada: ['Terminó', 'done', 'e-fin'], noshow: ['No llegó', 'ban', 'e-no'], cancelada: ['Cancelada', 'close', 'e-no'], nueva: ['Nueva', 'inbox', 'e-prog'],
    agendada: ['Agendada', 'check', 'e-conf'], descartada: ['Descartada', 'close', 'e-no'], enviado: ['Catálogo enviado', 'check', 'e-conf'], archivada: ['Archivada', 'arch', 'e-fin']
  };

  function h(t, a) {
    var e = document.createElement(t);
    if (a) Object.keys(a).forEach(function (k) {
      var v = a[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    [].slice.call(arguments, 2).forEach(function add(c) {
      if (c == null || c === false) return;
      if (Array.isArray(c)) c.forEach(add); else e.appendChild(c.nodeType ? c : document.createTextNode(c));
    });
    return e;
  }
  function icon(n) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICO[n] || ''); s.appendChild(p); return s;
  }
  function chip(e) { var x = EST[e] || [e, 'clock', 'e-fin']; return h('span', { class: 'chip ' + x[2] }, icon(x[1]), x[0]); }
  function btn(txt, cls, fn, ic, label) {
    return h('button', { type: 'button', class: 'btn ' + (cls || 'out'), onclick: fn, 'aria-label': label ? txt + ': ' + label : null }, ic ? icon(ic) : null, txt);
  }
  function ejTel(t) { return /^5550\d{6}$/.test(t || ''); }   // teléfonos de ejemplo (555 0xx xxxx): nunca abren wa.me
  function vistaPrevia(msg, alUsar) {
    var ta = h('textarea', { readonly: true, rows: 6, 'aria-label': 'Mensaje' }), st = h('p', { class: 'meta', 'aria-live': 'polite' }); ta.value = msg;
    var bt = [{ t: 'Cerrar' }];
    if (alUsar) bt.push({ t: 'Marcar como enviado', f: alUsar });
    bt.push({ t: 'Copiar mensaje', c: 'primary', f: function () {
      ta.select();
      try { if (navigator.clipboard) navigator.clipboard.writeText(msg); else document.execCommand('copy'); st.textContent = 'Mensaje copiado.'; } catch (e) { st.textContent = 'Selecciónalo y cópialo con Ctrl+C.'; }
      return false;
    } });
    modal('Así se enviaría (dato de ejemplo)', h('div', { class: 'form' }, h('p', { class: 'meta', text: 'El teléfono es de ejemplo, por eso no se abre WhatsApp. Con un paciente real, este botón abre el chat con el mensaje ya escrito.' }), ta, st), bt);
  }
  // botón de WhatsApp: abre wa.me con teléfonos reales; con los de ejemplo muestra el mensaje
  function enlace(txt, tel, msg, cls, label, alUsar) {
    var url = waUrl(tel, msg), al = label ? txt + ': ' + label : null;
    if (!url) return null;
    if (ejTel(ST.tel(tel))) return h('button', { type: 'button', class: 'btn ' + cls, 'aria-label': al, onclick: function () { vistaPrevia(msg, alUsar); } }, icon('wa'), txt);
    return h('a', { class: 'btn ' + cls, href: url, target: '_blank', rel: 'noopener', 'aria-label': al, onclick: alUsar }, icon('wa'), txt);
  }
  function vacio(t) { return h('p', { class: 'vacio', text: t }); }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function fechaHora(iso) { return cap(new Date(iso).toLocaleString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', '')); }
  function datos() { var d = ST.load(); if (!d.sembrado) { sembrar(d, true); ST.save(d); } return d; }

  var undoFn = null;
  function toast(msg, undo, plano) {
    clearTimeout(toastT); toastEl.textContent = ''; undoFn = undo || null;
    toastEl.appendChild(h('span', { text: plano ? msg : 'Hecho · ' + msg }));
    if (undo) toastEl.appendChild(h('button', { type: 'button', class: 'btn light sm', title: 'Ctrl+Z', 'aria-keyshortcuts': 'Control+Z', onclick: usarUndo }, 'Deshacer'));
    toastEl.classList.add('on'); arrancar();
  }
  function arrancar() { clearTimeout(toastT); toastT = setTimeout(ocultar, 8000); }
  function usarUndo() { var f = undoFn; if (!f) return; ocultar(); f(); }
  function ocultar() { undoFn = null; toastEl.classList.remove('on'); setTimeout(function () { if (!toastEl.classList.contains('on')) toastEl.textContent = ''; }, 200); }
  // el contador se detiene mientras el toast tiene el ratón o el foco (WCAG 2.2.1)
  ['mouseenter', 'focusin'].forEach(function (e) { toastEl.addEventListener(e, function () { clearTimeout(toastT); }); });
  ['mouseleave', 'focusout'].forEach(function (e) { toastEl.addEventListener(e, function () { if (toastEl.classList.contains('on')) arrancar(); }); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && undoFn && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); usarUndo(); }
  });
  // avisos de datos nuevos: región aparte, nunca pisan un "Hecho · Deshacer"
  var novEl = document.getElementById('novedad'), novT = null;
  function novedad(msg) { clearTimeout(novT); novEl.textContent = msg; novEl.classList.add('on'); novT = setTimeout(function () { novEl.classList.remove('on'); novEl.textContent = ''; }, 6000); }

  // ejecuta un cambio con aviso "Hecho · Deshacer"; si la lógica rechaza, devuelve el error sin tocar nada
  function act(msg, fn) {
    var antes = ST.load(), d = datos(), r = fn(d);
    if (r && r.ok === false) return r;
    var ch = diff(antes, d);
    ST.save(d); render(true);
    toast(msg, function () { var x = ST.load(); revertir(x, ch); ST.save(x); render(true); toast('Deshecho', null, true); });
    return r || { ok: true };
  }

  /* diálogos nativos (foco atrapado y Esc los da <dialog>) */
  function modal(titulo, cuerpo, botones) {
    var dlg = h('dialog', { class: 'dlg', 'aria-labelledby': 'dlg-t' }), msg = h('p', { class: 'err', role: 'alert' });
    function setErr(t) { msg.textContent = t || ''; }
    dlg.appendChild(h('h2', { id: 'dlg-t', text: titulo }));
    dlg.appendChild(cuerpo || h('span'));
    dlg.appendChild(msg);
    dlg.appendChild(h('div', { class: 'dlg-acts' }, botones.map(function (b) {
      if (b.href) return h('a', { class: 'btn ' + (b.c || 'out'), href: b.href, target: '_blank', rel: 'noopener', onclick: b.f }, icon('wa'), b.t);
      return h('button', { type: 'button', class: 'btn ' + (b.c || 'out'), onclick: function () { if (!b.f || b.f(setErr, dlg) !== false) dlg.close(); } }, b.t);
    })));
    dlg.addEventListener('close', function () {
      dlg.remove(); var m = document.getElementById('vista');
      if (m && (!document.activeElement || document.activeElement === document.body)) m.focus({ preventScroll: true });
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    document.body.appendChild(dlg); dlg.showModal(); return dlg;
  }
  function confirmar(titulo, texto, ok, fn) {
    modal(titulo, h('p', { text: texto }), [{ t: 'Cancelar', c: 'out' }, { t: ok, c: 'danger', f: function () { fn(); } }]);
  }
  function campo(label, input, ayuda) { return h('label', { class: 'campo' }, h('span', { text: label }), input, ayuda ? h('small', { text: ayuda }) : null); }

  // fecha + hora + hora con chequeo en vivo (se usa al agendar y al mover)
  function formHorario(d, o) {
    var sede = { value: 'puebla' };   // una sola sede
    var fecha = h('input', { type: 'date', min: DEMO.fecha, required: true }), hora = h('select'), chk = h('p', { class: 'chk', 'aria-live': 'polite' });
    fecha.value = o.fecha;
    function horas() {
      var v = +hora.value || o.ini; hora.textContent = '';
      for (var m = GINI; m + o.dur <= GFIN; m += 30) {
        var libre = validarCita(d, { sede: sede.value, fecha: fecha.value, ini: m, dur: o.dur, ignorar: o.ignorar }).ok;
        hora.appendChild(h('option', { value: m, text: hhmm(m) + '–' + hhmm(m + o.dur) + (libre ? '' : ' (no disponible)') }));
      }
      hora.value = v;
    }
    function ver() {
      var v = validarCita(d, vals()); horas(); chk.className = 'chk ' + (v.ok ? 'ok' : 'mal');
      chk.textContent = ''; chk.appendChild(icon(v.ok ? 'check' : 'close')); chk.appendChild(document.createTextNode(v.ok ? 'Horario libre.' : v.msg));
    }
    function vals() { return { sede: sede.value, fecha: fecha.value, ini: +hora.value, dur: o.dur, ignorar: o.ignorar }; }
    fecha.addEventListener('change', ver); hora.addEventListener('change', ver);
    horas(); hora.value = o.ini; ver();
    return { nodos: [campo('Fecha', fecha, 'Puebla atiende ' + diasLargo(diasDe(d, 'puebla')) + '.'), campo('Hora', hora, null), chk], vals: vals, setDur: function (n) { o.dur = n; ver(); } };
  }

  function dlgAgendar(o) {
    var d = datos(), trat = TRATS.indexOf(o.trat) >= 0 ? o.trat : TRATS[0], sede = o.sede || 'puebla', desde = DEMO.fecha;
    var w = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'].indexOf((norm(o.dia).match(/domingo|lunes|martes|miercoles|jueves|viernes|sabado/) || [])[0]);
    if (w >= 0) while (dow(desde) !== w) desde = suma(desde, 1);   // día que pidió el paciente, si lo dijo
    var hu = primerHueco(d, sede, durDe(trat), desde) || primerHueco(d, sede, durDe(trat)) || { fecha: DEMO.fecha, ini: GINI };
    var nombre = h('input', { type: 'text', maxlength: 60, value: o.nombre || '', readonly: !!(o.sol || o.pac), required: true });
    var tel = h('input', { type: 'tel', inputmode: 'tel', maxlength: 18, value: o.tel || '', placeholder: '555 012 3456' });
    var sel = h('select', null, TRATS.map(function (t) { return h('option', { value: t, text: t }); })); sel.value = trat;
    var info = h('p', { class: 'meta' });
    var f = formHorario(d, { sede: sede, fecha: hu.fecha, ini: hu.ini, dur: durDe(trat) });
    function dur() { info.textContent = 'Duración del bloque: ' + durDe(sel.value) + ' min según el tratamiento.'; }
    sel.addEventListener('change', function () { f.setDur(durDe(sel.value)); dur(); }); dur();
    var cuerpo = h('div', { class: 'form' }, campo('Paciente', nombre), campo('Teléfono (opcional, 10 dígitos)', tel), campo('Tratamiento', sel), info, f.nodos);
    modal('Agendar cita', cuerpo, [{ t: 'Cancelar' }, { t: 'Agendar', c: 'primary', f: function (setErr) {
      var v = f.vals(), r = act('Cita agendada · ' + fechaCorta(v.fecha) + ' ' + hhmm(v.ini), function (x) {
        return agendar(x, { sol: o.sol, pac: o.pac, nombre: nombre.value, tel: tel.value, trat: sel.value, sede: v.sede, fecha: v.fecha, ini: v.ini });
      });
      if (r.ok === false) { setErr(r.msg); return false; }
    } }]);
  }

  function dlgMover(id) {
    var d = datos(), c = cita(d, id), f = formHorario(d, { sede: c.sede, fecha: c.fecha, ini: c.ini, dur: c.dur, ignorar: id });
    modal('Mover cita de ' + pac(d, c.pac).nombre, h('div', { class: 'form' }, f.nodos), [{ t: 'Cancelar' }, { t: 'Mover cita', c: 'primary', f: function (setErr) {
      var v = f.vals(), r = act('Cita movida · ' + fechaCorta(v.fecha) + ' ' + hhmm(v.ini), function (x) { return mover(x, id, v); });
      if (r.ok === false) { setErr(r.msg); return false; }
    } }]);
  }

  function dlgCita(id) {
    var d = datos(), c = cita(d, id);
    if (!c) return toast('Esa cita ya no existe', null, true);
    var p = pac(d, c.pac), sig = siguiente(c), bt = [{ t: 'Cerrar' }];
    var det = h('dl', { class: 'det' }, [['Paciente', p.nombre], ['Teléfono', fmtTel(p.tel)], ['Tratamiento', c.trat], ['Cuándo', fechaLarga(c.fecha) + ', ' + hhmm(c.ini) + '–' + hhmm(c.ini + c.dur)],
      ['Sede', SEDES[c.sede].nombre + ' · ' + dirSede(c.sede, d.cfg)]].map(function (a) { return h('div', null, h('dt', { text: a[0] }), h('dd', { text: a[1] })); }));
    var msgC = activa(c) && c.estado !== 'terminada' ? msgConfirmacion(d, c) : 'Hola ' + p.nombre + ', te escribe el consultorio de la Dra. Brenda Cervantes (Excellence Dental).', url = waUrl(p.tel, msgC);
    if (url) bt.unshift(ejTel(ST.tel(p.tel)) ? { t: 'Mensaje por WhatsApp', f: function () { setTimeout(function () { vistaPrevia(msgC); }, 0); } } : { t: 'Mensaje por WhatsApp', href: url });
    if (activa(c) && c.estado !== 'terminada') {
      bt.unshift({ t: 'Cancelar cita', c: 'danger', f: function () { confirmar('¿Cancelar la cita de ' + p.nombre + '?', fechaLarga(c.fecha) + ' a las ' + hhmm(c.ini) + '. Puedes deshacerlo 8 segundos.', 'Sí, cancelar', function () { act('Cita cancelada', function (x) { return estadoCita(x, id, 'cancelada'); }); }); } });
      bt.unshift({ t: 'Mover', f: function () { setTimeout(function () { dlgMover(id); }, 0); } });
    }
    if (sig) bt.push({ t: sig[1], c: 'primary', f: function () { act(sig[1] + ' · ' + p.nombre, function (x) { return estadoCita(x, id, sig[0]); }); } });
    modal('Cita', h('div', null, chip(c.estado), det), bt);
  }

  function dlgTel(s) {
    var tel = h('input', { type: 'tel', inputmode: 'tel', maxlength: 18, placeholder: '555 012 3456', required: true });
    modal('Teléfono de ' + s.nombre, h('div', { class: 'form' }, h('p', { text: 'La solicitud llegó sin teléfono. Si el paciente te escribió por otro medio, anótalo para responderle por WhatsApp.' }), campo('Teléfono (10 dígitos)', tel)),
      [{ t: 'Cancelar' }, { t: 'Guardar teléfono', c: 'primary', f: function (setErr) {
        var t = ST.tel(tel.value); if (!t) { setErr('El teléfono debe tener 10 dígitos, por ejemplo 555 012 3456.'); return false; }
        act('Teléfono guardado', function (d) { d.sol.forEach(function (x) { if (x.id === s.id) x.tel = t; }); });
      } }]);
  }

  function dlgRecordatorios() {
    var d = datos(), l = recordatorios(d), f = suma(DEMO.fecha, 1);
    var cuerpo = l.length ? h('ul', { class: 'lista' }, l.map(function (c) {
      var p = pac(d, c.pac), ok = h('span', { class: 'meta', text: c.recordado ? 'Enviado' : '' });
      function marcar() { var x = ST.load(); x.citas.forEach(function (q) { if (q.id === c.id) q.recordado = true; }); ST.save(x); ok.textContent = 'Enviado'; }
      return h('li', { class: 'fila' }, h('div', { class: 'quien' }, h('strong', { text: hhmm(c.ini) + ' · ' + p.nombre }), h('small', { text: c.trat + ' · ' + SEDES[c.sede].nombre })),
        enlace('Enviar recordatorio', p.tel, msgRecordatorio(d, c), 'out', p.nombre, marcar) || h('span', { class: 'meta', text: 'Sin teléfono' }), ok);
    })) : vacio('Sin citas mañana. No hay recordatorios que enviar.');
    modal('Recordatorios de mañana · ' + fechaLarga(f), h('div', null, h('p', { class: 'meta', text: 'Cada botón abre WhatsApp con el mensaje listo; tú decides si enviarlo. Con teléfonos de ejemplo solo se muestra el mensaje.' }), cuerpo), [{ t: 'Cerrar', c: 'primary' }]);
  }

  /* ---------- tarjetas ---------- */
  function cardSol(d, s, compacta) {
    var c = s.cita ? cita(d, s.cita) : null, vivo = c && activa(c) && c.estado !== 'terminada';
    var txt = vivo ? msgConfirmacion(d, c) : msgSolicitud(s), acts = [];
    if (s.estado === 'nueva') acts.push(btn('Agendar', 'primary', function () { dlgAgendar({ sol: s.id, nombre: s.nombre, tel: s.tel, trat: s.tratamiento, sede: 'puebla', dia: s.dia }); }, 'plus', s.nombre));
    acts.push(enlace('Responder por WhatsApp', s.tel, txt, 'out', s.nombre) || btn('Responder por WhatsApp', 'out', function () { dlgTel(s); }, 'wa', s.nombre));
    if (s.estado === 'nueva') acts.push(btn('Descartar', 'ghost', function () {
      confirmar('¿Descartar la solicitud de ' + s.nombre + '?', 'Dejará de aparecer entre las nuevas. Puedes deshacerlo 8 segundos o reabrirla después.', 'Sí, descartar', function () { act('Solicitud descartada', function (x) { return estadoSol(x, s.id, 'descartada'); }); });
    }, null, s.nombre));
    if (s.estado === 'descartada') acts.push(btn('Reabrir', 'ghost', function () { act('Solicitud reabierta', function (x) { return estadoSol(x, s.id, 'nueva'); }); }, null, s.nombre));
    var info = [['Tratamiento', s.tratamiento], ['Sede', s.sede], ['Día preferido', s.dia], ['Turno', s.turno], ['Teléfono', fmtTel(s.tel)], ['Recibida', fechaHora(s.creada)]];
    if (compacta) info = [info[0], info[2], info[3], info[4]];
    if (c) info.push(['Cita', fechaCorta(c.fecha) + ' ' + hhmm(c.ini) + ' · ' + EST[c.estado][0]]);
    return h('article', { class: 'card sol' }, h('div', { class: 'card-h' }, h('h3', { text: s.nombre }), chip(s.estado), h('span', { class: 'tag', text: s.origen === 'sitio' ? 'Sitio' : 'Asistente' })),
      h('dl', { class: 'info' + (compacta ? ' mini' : '') }, info.map(function (a) { return h('div', null, h('dt', { text: a[0] }), h('dd', { text: a[1] })); })),
      h('div', { class: 'acts' }, acts));
  }
  function filaCita(d, c) {
    var p = pac(d, c.pac);
    return h('li', null, h('button', { type: 'button', class: 'fila clic', onclick: function () { dlgCita(c.id); }, 'aria-label': 'Ver cita de ' + p.nombre + ', ' + hhmm(c.ini) },
      h('span', { class: 'hora', text: hhmm(c.ini) }), h('span', { class: 'quien' }, h('strong', { text: p.nombre }), h('small', { text: c.trat + ' · ' + SEDES[c.sede].nombre })), chip(c.estado)));
  }
  function titulo(t, sub) { return h('div', { class: 'vhead' }, h('h1', { id: 'h-vista', text: t }), sub ? h('p', { class: 'meta', text: sub }) : null); }

  /* ---------- vistas ---------- */
  function vHoy(d) {
    var hoy = DEMO.fecha, lista = d.citas.filter(function (c) { return c.fecha === hoy && c.estado !== 'cancelada'; }).sort(function (a, b) { return a.ini - b.ini; });
    var nuevas = d.sol.filter(function (s) { return s.estado === 'nueva' && s.origen === 'asistente'; }), out = [];
    var enc = lista.filter(function (c) { return c.estado === 'enconsulta'; }), sala = lista.filter(function (c) { return c.estado === 'llego'; });
    var prox = lista.filter(function (c) { return c.estado === 'programada' || c.estado === 'confirmada'; });
    var sig = sala[0] || prox[0], porConf = d.citas.filter(function (c) { return c.estado === 'programada' && c.fecha >= hoy; }).length;
    out.push(titulo('Hoy', fechaLarga(hoy) + ' · ' + hhmm(DEMO.min) + ' (hora de la demo)'));
    if (!d.ayuda) out.push(h('section', { class: 'ayuda', 'aria-labelledby': 't-ay' }, h('h2', { id: 't-ay', text: 'Cómo usar este panel' }),
      h('ol', null, h('li', { text: 'Lo que pide acción está arriba: solicitudes nuevas y el siguiente paciente.' }), h('li', { text: 'Cada tarjeta tiene un botón principal con el siguiente paso.' }),
        h('li', { text: 'Todo cambio se puede deshacer 8 segundos; cancelar y descartar piden confirmación.' })),
      btn('Entendido', 'out', function () { var x = datos(); x.ayuda = true; ST.save(x); render(true); })));
    out.push(h('section', { class: 'card', 'aria-labelledby': 't-sol' }, h('div', { class: 'sec-h' }, h('h2', { id: 't-sol', text: 'Solicitudes nuevas del asistente' }),
      nuevas.length ? h('a', { class: 'lnk', href: '#solicitudes', text: 'Ver todas (' + nuevas.length + ')' }) : null),
      nuevas.length ? h('ul', { class: 'lista' }, nuevas.slice(0, 2).map(function (s) { return h('li', null, cardSol(d, s, true)); })) : vacio('Sin solicitudes nuevas. Cuando un paciente termine el asistente, aparecerá aquí sola.')));
    var ahora = h('section', { class: 'card ahora', 'aria-labelledby': 't-now' }, h('h2', { id: 't-now', text: 'Ahora' }));
    enc.forEach(function (c) {
      var p = pac(d, c.pac);
      ahora.appendChild(h('div', { class: 'enc' }, h('div', { class: 'quien' }, h('strong', { text: 'En consulta: ' + p.nombre }), h('small', { text: hhmm(c.ini) + '–' + hhmm(c.ini + c.dur) + ' · ' + c.trat })),
        btn('Terminó', sig ? 'out' : 'primary', function () { act('Terminó · ' + p.nombre, function (x) { return estadoCita(x, c.id, 'terminada'); }); }, 'done', p.nombre)));
    });
    if (sig) {
      var p = pac(d, sig.pac), espera = sig.estado === 'llego', tarde = !espera && sig.ini < DEMO.min;
      ahora.appendChild(h('div', { class: 'next' }, h('p', { class: 'eyebrow', text: 'Siguiente paciente' }), h('h3', { text: p.nombre }),
        h('p', { class: 'meta', text: hhmm(sig.ini) + '–' + hhmm(sig.ini + sig.dur) + ' · ' + sig.trat + (tarde ? ' · aún no llega' : '') }), chip(sig.estado),
        h('div', { class: 'acts' }, espera ? btn('En consulta', 'primary', function () { act('En consulta · ' + p.nombre, function (x) { return estadoCita(x, sig.id, 'enconsulta'); }); }, 'play', p.nombre)
          : [btn('Llegó', 'primary', function () { act('Llegó · ' + p.nombre, function (x) { return estadoCita(x, sig.id, 'llego'); }); }, 'user', p.nombre),
            btn('No llegó', 'out', function () { act('No llegó · ' + p.nombre, function (x) { return estadoCita(x, sig.id, 'noshow'); }); }, 'ban', p.nombre)])));
    } else if (!enc.length) ahora.appendChild(vacio('No hay más pacientes hoy. Revisa Solicitudes para llenar la agenda.'));
    out.push(ahora);
    var ls = [[lista.length, lista.length === 1 ? 'cita hoy' : 'citas hoy'], [nuevas.length, nuevas.length === 1 ? 'solicitud nueva' : 'solicitudes nuevas'],
      [porConf, porConf === 1 ? 'cita por confirmar' : 'citas por confirmar'], [d.pend.filter(function (q) { return q.estado === 'abierta'; }).length, 'preguntas sin respuesta']];
    out.push(h('section', { 'aria-labelledby': 't-res' }, h('h2', { id: 't-res', class: 'sr', text: 'Resumen del día' }),
      h('dl', { class: 'stats' }, ls.map(function (a) { return h('div', null, h('dt', { text: a[1] }), h('dd', { text: String(a[0]) })); }))));
    out.push(h('section', { class: 'card', 'aria-labelledby': 't-citas' }, h('h2', { id: 't-citas', text: 'Citas de hoy' }),
      lista.length ? h('ul', { class: 'lista' }, lista.map(function (c) { return filaCita(d, c); })) : vacio('Sin citas hoy. Agenda desde Solicitudes.')));
    return out;
  }

  function vSolicitudes(d) {
    var base = d.sol;
    var sel = h('select', { id: 'f-est' }, [['nueva', 'Nuevas'], ['agendada', 'Agendadas'], ['descartada', 'Descartadas'], ['', 'Todas']].map(function (a) { return h('option', { value: a[0], text: a[1] }); }));
    var st = h('select', { id: 'f-trat' }, h('option', { value: '', text: 'Todos los tratamientos' }), TRATS.map(function (t) { return h('option', { value: t, text: t }); }));
    sel.value = V.fEstado; st.value = V.fTrat;
    sel.addEventListener('change', function () { V.fEstado = sel.value; render(); }); st.addEventListener('change', function () { V.fTrat = st.value; render(); });
    var l = base.filter(function (s) { return (!V.fEstado || s.estado === V.fEstado) && (!V.fTrat || s.tratamiento === V.fTrat); });
    return [titulo('Solicitudes', 'Lo que llega del asistente y del sitio. Agenda, responde o descarta.'),
      h('div', { class: 'filtros' }, campo('Estado', sel), campo('Tratamiento', st)),
      l.length ? h('ul', { class: 'lista' }, l.map(function (s) { return h('li', null, cardSol(d, s)); })) : vacio(V.fEstado === 'nueva' && !V.fTrat ? 'Sin solicitudes nuevas. Cuando un paciente termine el asistente, aparecerá aquí.' : 'Nada con estos filtros. Prueba con "Todas".')];
  }

  function vAgenda(d) {
    var s = SEDES[V.sede], px = 1.5, alto = (GFIN - GINI) * px, dias = diasDe(d, V.sede).map(function (w) { return suma(V.semana, w === 0 ? 6 : w - 1); });
    var nav = h('div', { class: 'seg' }, h('button', { type: 'button', class: 'btn out', 'aria-label': 'Semana anterior', onclick: function () { V.semana = suma(V.semana, -7); render(); } }, icon('prev')),
      h('button', { type: 'button', class: 'btn out', onclick: function () { V.semana = lunesDe(DEMO.fecha); render(); } }, 'Esta semana'),
      h('button', { type: 'button', class: 'btn out', 'aria-label': 'Semana siguiente', onclick: function () { V.semana = suma(V.semana, 7); render(); } }, icon('next')));
    var eje = h('div', { class: 'eje', 'aria-hidden': 'true', style: 'height:' + alto + 'px' });
    for (var m = GINI; m < GFIN; m += 60) eje.appendChild(h('span', { style: 'top:' + (m - GINI) * px + 'px', text: hhmm(m) }));
    var cols = dias.map(function (f) {
      var cs = d.citas.filter(function (c) { return c.fecha === f && c.sede === V.sede && c.estado !== 'cancelada'; }).sort(function (a, b) { return a.ini - b.ini; });
      return h('div', { class: 'dia' + (f === DEMO.fecha ? ' hoy' : '') }, h('h3', { text: fechaCorta(f) + (f === DEMO.fecha ? ' · hoy' : '') }),
        h('div', { class: 'cuerpo', style: 'height:' + alto + 'px' }, f === DEMO.fecha && V.sede === 'puebla' ? h('span', { class: 'ahora-l', style: 'top:' + (DEMO.min - GINI) * px + 'px', 'aria-hidden': 'true' }) : null,
          cs.map(function (c) {
            var p = pac(d, c.pac), x = EST[c.estado];
            return h('button', { type: 'button', class: 'blk ' + x[2], style: '--t:' + (c.ini - GINI) * px + 'px;--h:' + c.dur * px + 'px', onclick: function () { dlgCita(c.id); },
              'aria-label': p.nombre + ', ' + hhmm(c.ini) + ' a ' + hhmm(c.ini + c.dur) + ', ' + x[0] }, h('b', { text: hhmm(c.ini) + ' ' + p.nombre }), h('span', null, icon(x[1]), x[0]));
          }), cs.length ? null : h('p', { class: 'vacio-d', text: 'Sin citas' })));
    });
    var leyenda = h('ul', { class: 'leyenda', 'aria-label': 'Estados' }, ['programada', 'confirmada', 'llego', 'enconsulta', 'terminada', 'noshow'].map(function (e) { return h('li', null, chip(e)); }));
    return [titulo('Agenda', 'Semana del ' + fechaLarga(V.semana).toLowerCase() + '. Bloques de 30 o 60 min según el tratamiento; sin choques.'),
      h('div', { class: 'toolbar' }, nav, btn('Recordatorios de mañana', 'primary', dlgRecordatorios, 'bell')),
      d.cfg.dias ? null : h('p', { class: 'aviso' }, icon('clock'), 'Días de atención en Puebla (' + diasLargo(diasDe(d, 'puebla')) + '): supuesto de la demo, por confirmar. Se cambian en Asistente > Respuestas pendientes.'),
      h('p', { class: 'meta', text: 'Horario de la agenda: ' + hhmm(GINI) + '–' + hhmm(GFIN) + ' (de ejemplo; el horario real está por confirmar).' }),
      h('div', { class: 'semana', style: 'grid-template-columns:52px repeat(' + dias.length + ',minmax(0,1fr))' }, eje, cols), leyenda];
  }

  function vPacientes(d) {
    var q = h('input', { type: 'search', id: 'q', value: V.q, placeholder: 'Nombre, teléfono o tratamiento', autocomplete: 'off' }), lista = h('div', { 'aria-live': 'polite' });
    function pinta() {
      var t = norm(V.q), l = d.pac.filter(function (p) { return !t || norm(p.nombre + ' ' + p.tel + ' ' + (p.interes || '')).indexOf(t) >= 0; });
      lista.textContent = '';
      if (!l.length) return lista.appendChild(vacio('Nadie coincide con "' + V.q + '". Revisa la escritura o borra la búsqueda.'));
      lista.appendChild(h('ul', { class: 'lista' }, l.map(function (p) {
        var cs = d.citas.filter(function (c) { return c.pac === p.id && c.estado !== 'cancelada'; }).sort(function (a, b) { return (a.fecha + pad(a.ini)) < (b.fecha + pad(b.ini)) ? -1 : 1; });
        var prox = cs.filter(function (c) { return c.fecha >= DEMO.fecha && activa(c) && c.estado !== 'terminada'; })[0], saludo = 'Hola ' + p.nombre + ', te escribe el consultorio de la Dra. Brenda Cervantes (Excellence Dental).';
        return h('li', null, h('details', { class: 'card pac' }, h('summary', null, h('span', { class: 'quien' }, h('strong', { text: p.nombre }),
          h('small', { text: (prox ? 'Próxima cita: ' + fechaCorta(prox.fecha) + ' ' + hhmm(prox.ini) : 'Sin próxima cita') + ' · ' + (p.interes || 'Sin tratamiento de interés') }))),
          h('dl', { class: 'info' }, h('div', null, h('dt', { text: 'Teléfono' }), h('dd', { text: fmtTel(p.tel) })), h('div', null, h('dt', { text: 'Tratamiento de interés' }), h('dd', { text: p.interes || '—' }))),
          h('h3', { class: 'sub', text: 'Historial de citas' }),
          cs.length ? h('ul', { class: 'hist' }, cs.slice().reverse().map(function (c) { return h('li', null, h('span', { text: fechaCorta(c.fecha) + ' ' + hhmm(c.ini) + ' · ' + c.trat + ' · ' + SEDES[c.sede].nombre }), chip(c.estado)); })) : vacio('Aún sin citas.'),
          h('div', { class: 'acts' }, btn('Nueva cita', 'primary', function () { dlgAgendar({ pac: p.id, nombre: p.nombre, tel: p.tel, trat: p.interes }); }, 'plus', p.nombre), enlace('WhatsApp', p.tel, saludo, 'out', p.nombre))));
      })));
    }
    q.addEventListener('input', function () { V.q = q.value; pinta(); }); pinta();
    return [titulo('Pacientes', 'Búsqueda, próxima cita e historial de citas. Sin datos clínicos.'), h('div', { class: 'filtros' }, campo('Buscar paciente', q)), lista,
      h('p', { class: 'nota' }, 'En producción: acceso con usuario y aviso de privacidad (LFPDPPP). Los datos de esta demo viven solo en este navegador.')];
  }

  function vAsistente(d) {
    var tm = temas(d), max = tm.length ? tm[0][1] : 1, abiertas = d.pend.filter(function (q) { return q.estado === 'abierta'; }), ins = {};
    var chks = {}, fe = h('p', { class: 'err', role: 'alert' }), conf = h('input', { type: 'checkbox', checked: !!d.cfg.dias });
    var dfs = h('fieldset', { class: 'dias-f' }, h('legend', { text: 'Días de atención en Puebla' }),
      h('p', { class: 'meta', text: d.cfg.dias ? 'Confirmados por la Dra.; la agenda solo deja citas esos días.' : 'Supuesto de la demo (Puebla lunes a viernes), por confirmar. La agenda usa estos días.' }),
      Object.keys(SEDES).map(function (id) {
        var act0 = diasDe(d, id); chks[id] = ORD.map(function (w) { var cb = h('input', { type: 'checkbox', value: w, checked: act0.indexOf(w) >= 0 }); cb.addEventListener('change', function () { conf.checked = true; }); return cb; });
        return h('div', { class: 'dias-s' }, h('b', { text: SEDES[id].nombre }), h('div', { class: 'dias-l' }, ORD.map(function (w, i) { return h('label', { class: 'chk-dia' }, chks[id][i], cap(DN[w])); })));
      }), h('label', { class: 'chk-dia' }, conf, 'Estos días ya están confirmados'));
    var form = h('form', { class: 'card', 'aria-labelledby': 't-resp', novalidate: true }, h('h2', { id: 't-resp', text: 'Respuestas pendientes' }),
      h('p', { class: 'meta', text: 'Lo que llenes aquí lo usan el asistente y el sitio en lugar de [POR CONFIRMAR]. En tu WhatsApp real se actualizaría igual.' }),
      Object.keys(CAMPOS).map(function (k) {
        var n = abiertas.filter(function (q) { return q.campo === k; }).reduce(function (a, q) { return a + (q.veces || 1); }, 0);
        ins[k] = h('input', { type: 'text', maxlength: 120, value: d.cfg[k] || '', placeholder: { horario: 'Ej. lunes a viernes, 10:00 a 18:00', valoracion: 'Ej. $500', promo: 'Ej. hasta el 31 de diciembre' }[k] });
        return campo(CAMPOS[k], ins[k], n ? 'Lo han preguntado ' + pl(n, 'vez', 'veces') + '.' : (d.cfg[k] ? 'El asistente ya responde con este dato.' : null));
      }), dfs, fe, h('div', { class: 'acts' }, h('button', { type: 'submit', class: 'btn primary' }, 'Guardar respuestas')));
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var v = {}; Object.keys(ins).forEach(function (k) { v[k] = ins[k].value; });
      var vd = {}; Object.keys(chks).forEach(function (id) { vd[id] = chks[id].filter(function (c) { return c.checked; }).map(function (c) { return +c.value; }); });
      fe.textContent = '';
      var r = act('Respuestas guardadas', function (x) { var g = guardarDias(x, conf.checked ? vd : null); return g.ok ? guardarRespuestas(x, v) : g; });
      if (r.ok === false) fe.textContent = r.msg;
    });
    var otras = abiertas.filter(function (q) { return !q.campo; });
    return [titulo('Asistente', 'Qué preguntan los pacientes y qué no supo responder.'),
      h('section', { class: 'card', 'aria-labelledby': 't-tem' }, h('h2', { id: 't-tem', text: 'Lo que más preguntan' }),
        tm.length ? h('ul', { class: 'temas' }, tm.map(function (a) {
          return h('li', null, h('span', { class: 'tn', text: a[0] }), h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.round(a[1] / max * 100) + '%' })), h('b', { text: pl(a[1], 'consulta', 'consultas') }));
        })) : vacio('Aún sin conversaciones. Escribe al asistente en el sitio y aquí verás los temas.')),
      form,
      otras.length ? h('section', { class: 'card', 'aria-labelledby': 't-otras' }, h('h2', { id: 't-otras', text: 'Otras preguntas sin respuesta' }),
        h('ul', { class: 'lista' }, otras.map(function (q) {
          return h('li', { class: 'fila' }, h('div', { class: 'quien' }, h('strong', { text: q.texto }), h('small', { text: pl(q.veces || 1, 'vez', 'veces') + ' · responde por WhatsApp o agrégala al asistente' })),
            btn('Marcar como resuelta', 'out', function () { act('Pregunta resuelta', function (x) { x.pend.forEach(function (z) { if (z.id === q.id) z.estado = 'resuelta'; }); }); }, 'check', q.texto));
        }))) : null];
  }

  function vColegas(d) {
    return [titulo('Colegas', 'Odontólogos que piden el catálogo de apoyo quirúrgico. Aparte de los pacientes.'),
      d.col.length ? h('ul', { class: 'lista' }, d.col.map(function (k) {
        var msgK = ('Hola ' + k.nombre + ', gracias por tu interés. Te comparto el catálogo de procedimientos y costos de apoyo quirúrgico de la Dra. Brenda Cervantes (Excellence Dental).'), acts = [];
        if (k.estado === 'nueva') {
          acts.push(enlace('Enviar catálogo por WhatsApp', k.tel, msgK, 'primary', k.nombre, function () { act('Catálogo enviado · ' + k.nombre, function (x) { x.col.forEach(function (z) { if (z.id === k.id) z.estado = 'enviado'; }); }); }));
          acts.push(btn('Archivar', 'ghost', function () { act('Colega archivado', function (x) { x.col.forEach(function (z) { if (z.id === k.id) z.estado = 'archivada'; }); }); }, null, k.nombre));
        } else if (k.estado === 'enviado') acts.push(btn('Archivar', 'out', function () { act('Colega archivado', function (x) { x.col.forEach(function (z) { if (z.id === k.id) z.estado = 'archivada'; }); }); }, 'arch', k.nombre));
        return h('li', null, h('article', { class: 'card sol' }, h('div', { class: 'card-h' }, h('h3', { text: k.nombre }), chip(k.estado), h('span', { class: 'tag', text: k.esp })),
          h('dl', { class: 'info' }, [['Teléfono', fmtTel(k.tel)], ['Mensaje', k.nota], ['Recibida', fechaHora(k.creada)]].map(function (a) { return h('div', null, h('dt', { text: a[0] }), h('dd', { text: a[1] })); })), h('div', { class: 'acts' }, acts)));
      })) : vacio('Sin solicitudes de colegas por ahora.'),
      h('p', { class: 'nota', text: 'El catálogo de procedimientos y costos lo adjunta la Dra. al enviar el mensaje: [POR CONFIRMAR].' })];
  }

  /* ---------- armazón ---------- */
  function render(foco) {
    var d = datos(), y = window.scrollY; V.conoc = {}; d.sol.forEach(function (s) { V.conoc[s.id] = 1; });
    var nuevas = d.sol.filter(function (s) { return s.estado === 'nueva'; }).length, abiertas = d.pend.filter(function (q) { return q.estado === 'abierta'; }).length;
    var badge = { solicitudes: nuevas, asistente: abiertas, colegas: d.col.filter(function (k) { return k.estado === 'nueva'; }).length };
    var cab = h('header', { class: 'top' }, h('div', { class: 'wrap hbar' }, h('div', { class: 'brand' }, h('b', { text: 'Excellence Dental' }), h('small', { text: 'Panel de la Dra. Brenda Cervantes' })),
      h('div', { class: 'bar-r' }, h('span', { class: 'ej', title: 'Pacientes y citas ficticios' }, 'Datos de ejemplo'), h('a', { class: 'btn out sm', href: 'index.html' }, 'Ver sitio'))),
      h('nav', { class: 'wrap tabs', 'aria-label': 'Secciones del panel' }, VISTAS.map(function (v) {
        return h('a', { class: 'tab', href: '#' + v, 'aria-current': V.vista === v ? 'page' : null }, NOMBRES[v], badge[v] ? h('span', { class: 'bd', 'aria-label': badge[v] + (v === 'asistente' ? ' pendientes' : ' nuevas') }, String(badge[v])) : null);
      })));
    var aviso = ST.persiste() ? null : h('p', { class: 'aviso mal', role: 'alert' }, icon('close'), 'Este navegador no permite guardar datos: los cambios se pierden al cerrar o recargar y el asistente del sitio no se conectará con el panel.');
    var main = h('main', { id: 'vista', class: 'wrap', tabindex: '-1' }, aviso, { hoy: vHoy, solicitudes: vSolicitudes, agenda: vAgenda, pacientes: vPacientes, asistente: vAsistente, colegas: vColegas }[V.vista](d));
    var pie = h('footer', { class: 'wrap pie' }, h('p', { class: 'meta', text: 'Panel de demostración con datos ficticios. Se guardan solo en este navegador.' }),
      btn('Restablecer ejemplo', 'ghost', function () {
        confirmar('¿Restablecer el ejemplo?', 'Se borran las solicitudes, citas y respuestas guardadas en este navegador y vuelven los datos de ejemplo. No se puede deshacer.', 'Sí, restablecer', function () {
          var x = ST.load(); x.ayuda = false; ST.save(sembrar(x)); render(true); toast('Ejemplo restablecido', null, true);
        });
      }));
    app.replaceChildren(cab, main, pie); document.title = NOMBRES[V.vista] + ' · Panel de la Dra. Cervantes';
    if (foco) main.focus({ preventScroll: true });
    window.scrollTo(0, y);
  }
  function ruta() { var v = location.hash.slice(1); V.vista = VISTAS.indexOf(v) >= 0 ? v : 'hoy'; }

  window.addEventListener('hashchange', function () { ruta(); render(true); window.scrollTo(0, 0); });
  window.addEventListener('storage', function (e) {
    if (e.key && e.key !== ST.KEY) return;
    var typing = document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) && app.contains(document.activeElement);
    var conoc = V.conoc || {}, nuevas = ST.load().sol.filter(function (s) { return s.estado === 'nueva' && !conoc[s.id]; });
    nuevas.forEach(function (s) { conoc[s.id] = 1; }); V.conoc = conoc;
    if (!typing) render();
    novedad(nuevas.length ? pl(nuevas.length, 'solicitud nueva', 'solicitudes nuevas') + ' del asistente' : 'Datos actualizados desde otra pestaña');
  });
  ruta(); render();
})(typeof window !== 'undefined' ? window : globalThis);
