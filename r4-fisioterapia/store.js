/* Datos y reglas de la demo R4 (sitio + panel + pruebas). localStorage 'r4.v1' con respaldo en memoria.
   Todo dato de pacientes es DE EJEMPLO. Horario de ejemplo lun-vie 9:00-18:00 ([POR CONFIRMAR] con la clínica). */
(function (root) {
  'use strict';
  var KEY = 'r4.v1', mem = null, ls = null, persiste = false;
  try {
    if (typeof document !== 'undefined') { ls = root.localStorage; ls.setItem(KEY + '.t', '1'); ls.removeItem(KEY + '.t'); persiste = true; }
  } catch (e) { ls = null; persiste = false; }

  var ZONAS = ['Espalda', 'Cuello', 'Hombro', 'Otra zona o no sé'];
  var MOTIVOS = ['Dolor reciente', 'Dolor que se repite', 'Después de una lesión o cirugía', 'Quiero un plan de ejercicio', 'No sé, quiero que me valoren'];
  var INI = 540, FIN = 1080, DUR = { valoracion: 60, sesion: 45 };   // minutos desde 00:00
  var ESTADOS = ['programada', 'llegó', 'en sesión', 'terminó', 'no llegó', 'cancelada'];
  var VIVAS = ['programada', 'llegó', 'en sesión', 'terminó'];          // ocupan horario
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  /* ---------- almacenamiento ---------- */
  function vacio() { return { v: 1, sembrado: false, ayuda: false, sol: [], citas: [], pac: [] }; }
  function load() {
    var t = null, d = null, b = vacio();
    try { t = persiste ? ls.getItem(KEY) : mem; } catch (e) { t = mem; }
    try { d = t ? JSON.parse(t) : null; } catch (e) { d = null; }
    if (d && typeof d === 'object') Object.keys(b).forEach(function (k) {
      if (d[k] !== undefined && Array.isArray(d[k]) === Array.isArray(b[k]) && typeof d[k] === typeof b[k]) b[k] = d[k];
    });
    b.citas = b.citas.filter(function (c) { return c && ESTADOS.indexOf(c.estado) >= 0; });
    if (!b.sembrado) { sembrar(b, true); save(b); }
    return b;
  }
  function save(d) {
    var t = JSON.stringify(d); mem = t;
    try { if (ls) { ls.setItem(KEY, t); persiste = true; } } catch (e) { persiste = false; }
    return persiste;
  }
  // deshacer por registro: diff(antes, despues) -> cambios {col,id,antes,despues}; revertir sobre datos recién leídos
  // y solo si el registro sigue como lo dejó la acción (si otra pantalla lo tocó, no se pisa).
  var COLS = ['sol', 'citas', 'pac'];
  function diff(a, b) {
    var ch = [];
    COLS.forEach(function (col) {
      var ma = {}, mb = {};
      a[col].forEach(function (x) { ma[x.id] = x; }); b[col].forEach(function (x) { mb[x.id] = x; });
      Object.keys(mb).forEach(function (k) { if (!ma[k] || JSON.stringify(ma[k]) !== JSON.stringify(mb[k])) ch.push({ col: col, id: k, antes: ma[k] || null, despues: mb[k] }); });
      Object.keys(ma).forEach(function (k) { if (!mb[k]) ch.push({ col: col, id: k, antes: ma[k], despues: null }); });
    });
    return ch;
  }
  function revertir(d, ch) {
    var fallo = 0;
    ch.forEach(function (c) {
      var arr = d[c.col], i = -1;
      arr.forEach(function (x, j) { if (x.id === c.id) i = j; });
      var actual = i >= 0 ? JSON.stringify(arr[i]) : null;
      if (actual !== (c.despues ? JSON.stringify(c.despues) : null)) { fallo++; return; }
      if (c.antes && i >= 0) arr[i] = JSON.parse(JSON.stringify(c.antes));
      else if (c.antes) arr.push(JSON.parse(JSON.stringify(c.antes)));
      else arr.splice(i, 1);
    });
    return fallo ? { ok: false, msg: 'No se pudo deshacer todo: cambió en otra pantalla.' } : { ok: true };
  }
  function id(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ---------- fechas y teléfono ---------- */
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function aFecha(dt) { return dt.getFullYear() + '-' + p2(dt.getMonth() + 1) + '-' + p2(dt.getDate()); }
  function deFecha(f) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(f)); if (!m) return null; var dt = new Date(+m[1], m[2] - 1, +m[3], 12); return aFecha(dt) === f ? dt : null; }
  function dow(f) { return deFecha(f).getDay(); }
  function suma(f, n) { var dt = deFecha(f); dt.setDate(dt.getDate() + n); return aFecha(dt); }
  function sigHabil(f) { var x = suma(f, 1); while (dow(x) === 0 || dow(x) === 6) x = suma(x, 1); return x; }
  var HOY = null;
  function setHoy(f) { HOY = f; }
  function hoy() { var f = HOY || aFecha(new Date()); while (dow(f) === 0 || dow(f) === 6) f = suma(f, 1); return f; } // fin de semana: la demo usa el lunes
  function lunes(f) { var w = dow(f); return suma(f, w === 0 ? -6 : 1 - w); }
  function hhmm(m) { return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }
  function fechaCorta(f) { var dt = deFecha(f); return DIAS[dt.getDay()].slice(0, 3) + ' ' + dt.getDate() + ' ' + MESES[dt.getMonth()]; }
  function fechaLarga(f) { var dt = deFecha(f); return DIAS[dt.getDay()] + ' ' + dt.getDate() + ' de ' + MESES[dt.getMonth()]; }
  // 10 dígitos de México (acepta espacios, guiones, +52); null si no es válido
  function tel(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (/[^\d\s().+-]/.test(s)) return null;
    var n = s.replace(/\D/g, '');
    if (n.length === 12 && n.slice(0, 2) === '52') n = n.slice(2);
    else if (n.length === 13 && n.slice(0, 3) === '521') n = n.slice(3);
    return /^\d{10}$/.test(n) ? n : null;
  }
  function telFmt(t) { return t.slice(0, 3) + ' ' + t.slice(3, 6) + ' ' + t.slice(6); }
  function nombreOk(n) { n = String(n || '').replace(/\s+/g, ' ').trim(); return n.length >= 2 && n.length <= 60 && !/[<>]/.test(n) ? n : null; }

  /* ---------- agenda ---------- */
  function vivas(d, fecha) { return d.citas.filter(function (c) { return c.fecha === fecha && VIVAS.indexOf(c.estado) >= 0; }); }
  function validarSlot(d, o) {
    var dur = o.dur || DUR.sesion;
    if (!deFecha(o.fecha)) return { ok: false, campo: 'fecha', msg: 'Elige un día válido.' };
    if (o.fecha < hoy()) return { ok: false, campo: 'fecha', msg: 'Ese día ya pasó. Elige hoy o una fecha próxima.' };
    if (dow(o.fecha) === 0 || dow(o.fecha) === 6) return { ok: false, campo: 'fecha', msg: 'La agenda de ejemplo es de lunes a viernes.' };
    if (!Number.isInteger(o.ini) || o.ini % 15 || o.ini < INI || o.ini + dur > FIN) return { ok: false, campo: 'ini', msg: 'Fuera de horario: de ' + hhmm(INI) + ' a ' + hhmm(FIN) + ' (horario de ejemplo).' };
    var ch = vivas(d, o.fecha).filter(function (c) { return c.id !== o.excluir && o.ini < c.ini + c.dur && c.ini < o.ini + dur; })[0];
    if (ch) return { ok: false, campo: 'ini', msg: 'Choca con ' + ch.nombre + ' (' + hhmm(ch.ini) + ' a ' + hhmm(ch.ini + ch.dur) + '). Elige otra hora.', choque: ch };
    return { ok: true };
  }
  function libres(d, fecha, dur) {   // inicios libres cada 30 min
    var r = [];
    for (var m = INI; m + dur <= FIN; m += 30) if (validarSlot(d, { fecha: fecha, ini: m, dur: dur }).ok) r.push(m);
    return r;
  }
  function primerHueco(d, fecha, dur, desde) {
    var f = fecha;
    for (var i = 0; i < 14; i++, f = sigHabil(f)) { var l = libres(d, f, dur).filter(function (m) { return !(f === fecha && desde != null && m < desde); }); if (l.length) return { fecha: f, ini: l[0] }; }
    return null;
  }
  function porTel(d, t) { var n = tel(t); return n ? d.pac.filter(function (p) { return p.tel === n; })[0] || null : null; }
  function agendar(d, o) {
    var nombre = nombreOk(o.nombre), t = tel(o.tel), tipo = o.tipo === 'sesion' ? 'sesion' : 'valoracion', dur = DUR[tipo];
    if (!nombre) return { ok: false, campo: 'nombre', msg: 'Escribe el nombre del paciente.' };
    if (!t) return { ok: false, campo: 'tel', msg: 'El teléfono debe tener 10 dígitos (ej. 222 123 4567).' };
    if (o.sol) { var sl = d.sol.filter(function (x) { return x.id === o.sol; })[0]; if (!sl || sl.estado !== 'nueva') return { ok: false, msg: 'Esa solicitud ya fue atendida o cambió en otra pantalla.' }; }
    var v = validarSlot(d, { fecha: o.fecha, ini: o.ini, dur: dur }); if (!v.ok) return v;
    var p = porTel(d, t), c = { id: id('c'), pac: p ? p.id : null, sol: o.sol || null, nombre: nombre, tel: t, tipo: tipo, zona: o.zona || (p && p.zona) || '', fecha: o.fecha, ini: o.ini, dur: dur, estado: 'programada', avisado: false };
    d.citas.push(c);
    d.sol.forEach(function (s) { if (s.id === o.sol) s.estado = 'agendada'; });
    return { ok: true, cita: c };
  }
  function mover(d, cid, o) {
    var c = d.citas.filter(function (x) { return x.id === cid; })[0]; if (!c) return { ok: false, msg: 'Esa cita ya no existe.' };
    var v = validarSlot(d, { fecha: o.fecha, ini: o.ini, dur: c.dur, excluir: cid }); if (!v.ok) return v;
    c.fecha = o.fecha; c.ini = o.ini; c.avisado = false; c.estado = 'programada'; return { ok: true, cita: c };
  }
  // transiciones permitidas; "esperado" = estado que vio quien hizo clic (si cambió en otra pantalla, se rechaza)
  var TRANS = { 'programada': ['llegó', 'no llegó', 'cancelada'], 'llegó': ['en sesión', 'no llegó', 'programada', 'cancelada'], 'en sesión': ['terminó', 'llegó'],
    'terminó': ['en sesión'], 'no llegó': ['programada'], 'cancelada': ['programada'] };
  function estadoCita(d, cid, est, esperado) {
    var c = d.citas.filter(function (x) { return x.id === cid; })[0];
    if (!c || ESTADOS.indexOf(est) < 0) return { ok: false, msg: 'Esa cita ya no existe.' };
    if (esperado && c.estado !== esperado) return { ok: false, msg: 'La cita cambió en otra pantalla. Revisa y vuelve a intentar.' };
    if (c.estado === est) return { ok: true, cita: c };
    if (TRANS[c.estado].indexOf(est) < 0) return { ok: false, msg: 'No se puede pasar de "' + c.estado + '" a "' + est + '".' };
    if (est === 'programada' && vivas(d, c.fecha).some(function (x) { return x.id !== c.id && c.ini < x.ini + x.dur && x.ini < c.ini + c.dur; })) return { ok: false, msg: 'Ese horario ya está ocupado. Usa Reagendar.' };
    c.estado = est; return { ok: true, cita: c };
  }
  function estadoSol(d, sid, est) {
    var s = d.sol.filter(function (x) { return x.id === sid; })[0]; if (!s) return { ok: false, msg: 'Esa solicitud ya no existe.' };
    s.estado = est; return { ok: true, sol: s };
  }
  // sesiones del paquete: previas + citas de sesión terminadas (se calcula, así deshacer nunca descuadra)
  function plan(d, p) {
    var hechas = (p.previas || 0) + d.citas.filter(function (c) { return c.pac === p.id && c.tipo === 'sesion' && c.estado === 'terminó'; }).length;
    return { total: p.total, hechas: Math.min(hechas, p.total), restantes: Math.max(p.total - hechas, 0) };
  }
  function proxima(d, p) {
    var h = hoy();
    return d.citas.filter(function (c) { return c.pac === p.id && c.fecha >= h && (c.estado === 'programada' || c.estado === 'llegó'); })
      .sort(function (a, b) { return (a.fecha + hhmm(a.ini)) < (b.fecha + hhmm(b.ini)) ? -1 : 1; })[0] || null;
  }
  function nuevoPaciente(d, o) {
    var nombre = nombreOk(o.nombre), t = tel(o.tel), total = parseInt(o.total, 10);
    if (!nombre) return { ok: false, campo: 'nombre', msg: 'Escribe el nombre.' };
    if (!t) return { ok: false, campo: 'tel', msg: 'El teléfono debe tener 10 dígitos.' };
    if (porTel(d, t)) return { ok: false, campo: 'tel', msg: 'Ya hay un paciente con ese teléfono.' };
    if (!(total >= 1 && total <= 40)) return { ok: false, campo: 'total', msg: 'Sesiones del paquete: de 1 a 40.' };
    var p = { id: id('p'), nombre: nombre, tel: t, zona: o.zona || '', total: total, previas: 0, ejercicios: [], notas: [] };
    d.pac.push(p);
    d.citas.forEach(function (c) { if (c.tel === t && !c.pac) c.pac = p.id; });
    return { ok: true, pac: p };
  }
  function nota(d, pid, texto) {
    var p = d.pac.filter(function (x) { return x.id === pid; })[0], t = String(texto || '').trim().slice(0, 140);
    if (!p || !t) return { ok: false, campo: 'nota', msg: 'Escribe una nota breve.' };
    p.notas.unshift({ f: hoy(), t: t }); return { ok: true };
  }

  /* ---------- solicitudes desde el sitio ---------- */
  function crearSolicitud(d, o) {
    var nombre = nombreOk(o.nombre), t = tel(o.tel);
    if (ZONAS.indexOf(o.zona) < 0) return { ok: false, campo: 'zona', msg: 'Elige la zona que te molesta.' };
    if (MOTIVOS.indexOf(o.motivo) < 0) return { ok: false, campo: 'motivo', msg: 'Elige el motivo de tu visita.' };
    var v = validarSlot(d, { fecha: o.fecha, ini: o.ini, dur: DUR.valoracion });
    if (!v.ok) return v;
    if (!nombre) return { ok: false, campo: 'nombre', msg: 'Escribe tu nombre.' };
    if (!t) return { ok: false, campo: 'tel', msg: 'El teléfono debe tener 10 dígitos (ej. 222 123 4567).' };
    if (o.consent !== true) return { ok: false, campo: 'consent', msg: 'Marca la casilla para que la clínica pueda usar tus datos y contactarte.' };
    var rep = d.sol.filter(function (s) { return s.estado === 'nueva' && s.tel === t && s.fecha === o.fecha && s.ini === o.ini; })[0];
    if (rep) return { ok: true, sol: rep };
    var s = { id: id('s'), nombre: nombre, tel: t, zona: o.zona, motivo: o.motivo, nota: String(o.nota || '').trim().slice(0, 200), fecha: o.fecha, ini: o.ini, creada: new Date().toISOString(), estado: 'nueva', origen: 'sitio', consent: true };
    d.sol.unshift(s); if (d.sol.length > 200) d.sol.length = 200;
    return { ok: true, sol: s };
  }
  function recordatorios(d) {
    var f = sigHabil(hoy());
    return { fecha: f, citas: vivas(d, f).filter(function (c) { return c.estado === 'programada'; }).sort(function (a, b) { return a.ini - b.ini; }) };
  }
  function textoRecordatorio(c) {
    return 'Hola ' + c.nombre.split(' ')[0] + ', te escribimos de R4 Fisioterapia Regenerativa para recordarte tu ' + (c.tipo === 'sesion' ? 'sesión' : 'valoración') +
      ' del ' + fechaLarga(c.fecha) + ' a las ' + hhmm(c.ini) + '. Si no puedes venir, avísanos por este medio para reagendar.';
  }

  /* ---------- datos de ejemplo ---------- */
  function sembrar(d, conservar) {
    var h = hoy(), m = sigHabil(h), p3 = sigHabil(m), p4 = sigHabil(p3), ant = suma(h, -1);
    var ej = [
      { id: 'p1', nombre: 'Ana Torres', tel: '2220000001', zona: 'Espalda', total: 8, previas: 3,
        ejercicios: [{ n: 'Respiración diafragmática', r: '5 min, 1 vez al día' }, { n: 'Puente de glúteo', r: '2 series de 10, días alternos' }, { n: 'Caminata suave', r: '20 min, 4 días a la semana' }],
        notas: [{ f: ant, t: 'Llegó puntual; avanzó al siguiente nivel de ejercicios.' }, { f: suma(ant, -3), t: 'Refiere que ya sigue su rutina en casa.' }] },
      { id: 'p2', nombre: 'Luis Mendoza', tel: '2220000002', zona: 'Hombro', total: 6, previas: 4,
        ejercicios: [{ n: 'Movilidad de hombro con bastón', r: '2 series de 8, mañana y noche' }, { n: 'Remo con liga ligera', r: '2 series de 12, días alternos' }],
        notas: [{ f: suma(ant, -2), t: 'Se acordó espaciar las sesiones.' }] },
      { id: 'p3', nombre: 'Marta Ruiz', tel: '2220000003', zona: 'Cuello', total: 10, previas: 0,
        ejercicios: [{ n: 'Pausas de movilidad de cuello', r: 'Cada 2 horas de trabajo, 1 min' }], notas: [] }
    ].map(function (p) { p.ejemplo = true; return p; });
    var cs = [
      ['c1', 'p2', 'Luis Mendoza', '2220000002', 'sesion', 'Hombro', h, 540, 'terminó'],
      ['c2', 'p1', 'Ana Torres', '2220000001', 'sesion', 'Espalda', h, 600, 'en sesión'],
      ['c3', 'p3', 'Marta Ruiz', '2220000003', 'sesion', 'Cuello', h, 690, 'programada'],
      ['c4', null, 'Roberto Salas', '2220000004', 'valoracion', 'Espalda', h, 780, 'programada'],
      ['c5', 'p1', 'Ana Torres', '2220000001', 'sesion', 'Espalda', m, 570, 'programada'],
      ['c6', 'p2', 'Luis Mendoza', '2220000002', 'sesion', 'Hombro', m, 660, 'programada'],
      ['c7', null, 'Carla Vega', '2220000005', 'valoracion', 'Cuello', m, 720, 'programada'],
      ['c8', 'p3', 'Marta Ruiz', '2220000003', 'sesion', 'Cuello', p3, 840, 'programada']
    ].map(function (a) { return { id: a[0], pac: a[1], sol: null, nombre: a[2], tel: a[3], tipo: a[4], zona: a[5], fecha: a[6], ini: a[7], dur: DUR[a[4]], estado: a[8], avisado: false, ejemplo: true }; });
    var ss = [
      { id: 's1', nombre: 'Jorge Ibarra', tel: '2220000006', zona: 'Hombro', motivo: 'Después de una lesión o cirugía', nota: '', fecha: p3, ini: 600, creada: new Date().toISOString(), estado: 'nueva', origen: 'ejemplo' },
      { id: 's2', nombre: 'Sofía Núñez', tel: '2220000007', zona: 'Cuello', motivo: 'Dolor que se repite', nota: 'Prefiero por la tarde.', fecha: p4, ini: 960, creada: new Date().toISOString(), estado: 'nueva', origen: 'ejemplo' }
    ];
    d.pac = ej; d.citas = cs; d.sol = ss; d.sembrado = true;
    if (!conservar) d.ayuda = false;
    return d;
  }

  var API = { KEY: KEY, ZONAS: ZONAS, MOTIVOS: MOTIVOS, DUR: DUR, INI: INI, FIN: FIN, ESTADOS: ESTADOS, load: load, save: save, TRANS: TRANS, diff: diff, revertir: revertir, nombreOk: nombreOk, id: id,
    tel: tel, telFmt: telFmt, hhmm: hhmm, fechaCorta: fechaCorta, fechaLarga: fechaLarga, setHoy: setHoy, hoy: hoy, suma: suma, sigHabil: sigHabil, lunes: lunes, dow: dow,
    validarSlot: validarSlot, libres: libres, primerHueco: primerHueco, porTel: porTel, agendar: agendar, mover: mover, estadoCita: estadoCita, estadoSol: estadoSol, plan: plan,
    proxima: proxima, nuevoPaciente: nuevoPaciente, nota: nota, crearSolicitud: crearSolicitud, recordatorios: recordatorios, textoRecordatorio: textoRecordatorio,
    sembrar: sembrar, vacio: vacio, persiste: function () { return persiste; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.R4 = API;
})(typeof window !== 'undefined' ? window : globalThis);
