/* Lógica pura de la demo (agenda, carnet, recordatorios). Sin DOM: la prueba la ejecuta en node. */
(function (root) {
  'use strict';
  var S = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./store.js') : root.VetStore;
  var ABRE = 540, CIERRA = 1200, DUR = 30; // 9:00 a 20:00, citas de 30 min (la clínica confirma su horario real)
  var MOTIVOS = ['Consulta general', 'Vacuna', 'Desparasitación', 'Cirugía o valoración', 'Otro motivo'];
  var ESPECIES = ['Perro', 'Gato', 'Otra'];
  // intervalos de ejemplo; la clínica define los suyos
  var CAT = [
    { n: 'Rabia', t: 'vacuna', dias: 365 }, { n: 'Múltiple (perro)', t: 'vacuna', dias: 365 },
    { n: 'Triple felina', t: 'vacuna', dias: 365 }, { n: 'Desparasitación interna', t: 'desp', dias: 90 },
    { n: 'Desparasitación externa', t: 'desp', dias: 30 }
  ];
  var ESTADOS = { pendiente: 'Por confirmar', confirmada: 'Confirmada', llego: 'En sala de espera', atendida: 'Atendida', cancelada: 'Cancelada' };
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function iso(dt) { return dt.getFullYear() + '-' + p2(dt.getMonth() + 1) + '-' + p2(dt.getDate()); }
  function hoyISO() { return iso(new Date()); }
  function ahoraMin() { var n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
  function parse(s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2], 12); }
  function suma(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function difDias(a, b) { return Math.round((parse(a) - parse(b)) / 864e5); } // a - b
  function fmt(s) { var d = parse(s); return DIAS[d.getDay()] + ' ' + d.getDate() + ' ' + MESES[d.getMonth()]; }
  function fmtCorta(s) { var d = parse(s); return d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear(); }
  function hhmm(m) { var h = Math.floor(m / 60); return (h % 12 || 12) + ':' + p2(m % 60) + ' ' + (h < 12 ? 'a.m.' : 'p.m.'); }
  function validaISO(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s; }
  function limpio(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 60); }

  function choque(d, fecha, ini, excluir) {
    var r = null;
    d.citas.forEach(function (c) {
      if (c.id !== excluir && c.estado !== 'cancelada' && c.fecha === fecha && ini < c.ini + c.dur && c.ini < ini + DUR) r = c;
    });
    return r;
  }
  function libres(d, fecha, hoy, ahora, excluir) {
    var out = [];
    for (var m = ABRE; m + DUR <= CIERRA; m += DUR) {
      if (fecha === hoy && m <= ahora) continue;
      if (!choque(d, fecha, m, excluir)) out.push(m);
    }
    return out;
  }
  // valida y normaliza los datos de una cita o solicitud; devuelve {ok,msg,v}
  function validar(o, hoy, ahora, d, excluir) {
    var v = { mascota: limpio(o.mascota, 40), especie: ESPECIES.indexOf(o.especie) >= 0 ? o.especie : '', motivo: limpio(o.motivo, 80), dueno: limpio(o.dueno, 60), tel: S.tel(o.tel), fecha: o.fecha, ini: +o.ini };
    if (!v.mascota) return { ok: false, msg: 'Escribe el nombre de la mascota.', campo: 'mascota' };
    if (!v.especie) return { ok: false, msg: 'Elige si es perro, gato u otra.', campo: 'especie' };
    if (!v.motivo) return { ok: false, msg: 'Elige el motivo de la visita.', campo: 'motivo' };
    if (!v.dueno) return { ok: false, msg: 'Escribe tu nombre.', campo: 'dueno' };
    if (!v.tel) return { ok: false, msg: 'El teléfono debe tener 10 dígitos, por ejemplo 221 105 1600.', campo: 'tel' };
    if (!validaISO(v.fecha)) return { ok: false, msg: 'Elige un día.', campo: 'fecha' };
    if (!(v.ini >= ABRE && v.ini + DUR <= CIERRA && (v.ini - ABRE) % DUR === 0)) return { ok: false, msg: 'Elige una hora entre 9:00 a.m. y 8:00 p.m.', campo: 'ini' };
    if (v.fecha < hoy || (v.fecha === hoy && v.ini <= ahora)) return { ok: false, msg: 'Esa hora ya pasó. Elige otra.', campo: 'ini' };
    var c = choque(d, v.fecha, v.ini, excluir);
    if (c) return { ok: false, msg: 'Choca con la cita de ' + c.mascota + ' a las ' + hhmm(c.ini) + '. Elige otra hora.', campo: 'ini' };
    return { ok: true, v: v };
  }
  function solicitar(d, o, hoy, ahora) {
    var r = validar(o, hoy, ahora, d); if (!r.ok) return r;
    var s = Object.assign({ id: S.id('s'), creada: new Date().toISOString(), estado: 'nueva', origen: 'sitio' }, r.v);
    d.sol.unshift(s); if (d.sol.length > 200) d.sol.length = 200;
    return { ok: true, sol: s };
  }
  function agendar(d, o, hoy, ahora) {
    var r = validar(o, hoy, ahora, d); if (!r.ok) return r;
    var sol = o.sol ? d.sol.filter(function (x) { return x.id === o.sol; })[0] : null;
    if (o.sol && !sol) return { ok: false, msg: 'La solicitud ya no existe.' };
    if (sol && sol.estado !== 'nueva') return { ok: false, msg: 'Esa solicitud ya se atendió.' };
    var c = Object.assign({ id: S.id('c'), sol: o.sol || null, dur: DUR, estado: 'confirmada' }, r.v);
    d.citas.push(c); if (sol) sol.estado = 'agendada';
    return { ok: true, cita: c };
  }
  function mover(d, id, fecha, ini, hoy, ahora) {
    var c = d.citas.filter(function (x) { return x.id === id; })[0]; if (!c) return { ok: false, msg: 'La cita ya no existe.' };
    var r = validar(Object.assign({}, c, { fecha: fecha, ini: ini }), hoy, ahora, d, id); if (!r.ok) return r;
    c.fecha = r.v.fecha; c.ini = r.v.ini; return { ok: true, cita: c };
  }
  function estadoCita(d, id, estado) { var c = d.citas.filter(function (x) { return x.id === id; })[0]; if (c && ESTADOS[estado]) c.estado = estado; return c; }
  function descartar(d, id) { var s = d.sol.filter(function (x) { return x.id === id; })[0]; if (s && s.estado === 'nueva') s.estado = 'descartada'; return s; }
  // deshacer por registro: diff(antes, despues) lista lo tocado; revertir(d, cambios) lo devuelve sobre datos recién leídos
  var COLS = ['sol', 'citas', 'pac'];
  function diff(a, b) {
    var out = [];
    COLS.forEach(function (col) {
      var ma = {}; a[col].forEach(function (x) { ma[x.id] = JSON.stringify(x); });
      b[col].forEach(function (x) { var j = JSON.stringify(x); if (ma[x.id] !== j) out.push({ col: col, id: x.id, previo: ma[x.id] === undefined ? null : ma[x.id] }); delete ma[x.id]; });
      Object.keys(ma).forEach(function (id) { out.push({ col: col, id: id, previo: ma[id] }); });
    });
    return out;
  }
  function revertir(d, cambios) {
    cambios.forEach(function (c) {
      var i = -1; d[c.col].forEach(function (x, j) { if (x.id === c.id) i = j; });
      if (c.previo === null) { if (i >= 0) d[c.col].splice(i, 1); } else if (i >= 0) d[c.col][i] = JSON.parse(c.previo); else d[c.col].push(JSON.parse(c.previo));
    });
    return d;
  }

  function aplicarRegistro(d, pacId, nombre, fecha, hoy, dias) {
    var p = d.pac.filter(function (x) { return x.id === pacId; })[0]; if (!p) return { ok: false, msg: 'No encontré al paciente.' };
    var it = CAT.filter(function (x) { return x.n === nombre; })[0];
    if (!it) return { ok: false, msg: 'Elige una vacuna o desparasitación.', campo: 'nombre' };
    if (!validaISO(fecha) || fecha > hoy) return { ok: false, msg: 'La fecha de aplicación no puede ser futura.', campo: 'fecha' };
    var n = dias == null || dias === '' ? it.dias : +dias;
    if (!(n >= 1 && n <= 1100)) return { ok: false, msg: 'Los días hasta la próxima deben ser de 1 a 1100.', campo: 'dias' };
    p.reg = p.reg.filter(function (r) { return r.nombre !== nombre; });
    var r = { id: S.id('r'), tipo: it.t, nombre: nombre, fecha: fecha, prox: suma(fecha, n), aviso: null };
    p.reg.push(r); return { ok: true, reg: r };
  }
  function cambiarProx(d, pacId, regId, prox) {
    var p = d.pac.filter(function (x) { return x.id === pacId; })[0], r = p && p.reg.filter(function (x) { return x.id === regId; })[0];
    if (!r || !validaISO(prox) || prox < r.fecha) return { ok: false, msg: 'La próxima fecha debe ser posterior a la aplicación.', campo: 'fecha' };
    r.prox = prox; r.aviso = null; return { ok: true, reg: r };
  }
  function nuevoPaciente(d, o) {
    var m = limpio(o.mascota, 40), du = limpio(o.dueno, 60), t = S.tel(o.tel);
    if (!m || ESPECIES.indexOf(o.especie) < 0) return { ok: false, msg: 'Escribe el nombre y la especie de la mascota.', campo: 'mascota' };
    if (!du) return { ok: false, msg: 'Escribe el nombre del dueño.', campo: 'dueno' };
    if (!t) return { ok: false, msg: 'El teléfono debe tener 10 dígitos.', campo: 'tel' };
    var dup = d.pac.filter(function (p) { return p.tel === t && p.mascota.toLowerCase() === m.toLowerCase(); })[0];
    if (dup) return { ok: true, pac: dup, existia: true };
    var p = { id: S.id('p'), mascota: m, especie: o.especie, dueno: du, tel: t, ej: false, reg: [] };
    d.pac.push(p); return { ok: true, pac: p };
  }
  function buscarPorTel(d, raw) { var t = S.tel(raw); return t ? d.pac.filter(function (p) { return p.tel === t; }) : null; }
  // registros que vencen en <= dias (incluye vencidos), del más urgente al menos
  function recordatorios(d, hoy, dias) {
    var out = [];
    d.pac.forEach(function (p) { p.reg.forEach(function (r) {
      var f = difDias(r.prox, hoy);
      if (f <= (dias == null ? 7 : dias)) out.push({ pac: p, reg: r, faltan: f, avisado: !!(r.aviso && r.aviso >= suma(r.prox, -14)) });
    }); });
    return out.sort(function (a, b) { return a.faltan - b.faltan; });
  }
  function textoRecordatorio(p, r, hoy) {
    var f = difDias(r.prox, hoy), cuando = f < 0 ? 'ya venció el ' + fmtCorta(r.prox) : f === 0 ? 'toca hoy' : 'le toca el ' + fmt(r.prox);
    return 'Hola ' + p.dueno.split(' ')[0] + ', le escribe Mi angel vet. A ' + p.mascota + ' le corresponde su ' + (r.tipo === 'vacuna' ? 'vacuna ' : '') + r.nombre.toLowerCase() + ' (' + cuando + '). ¿Le agendamos una cita? Responda a este mensaje o llame al 221 105 1600.';
  }
  function waUrl(tel10, texto) { return 'https://wa.me/52' + tel10 + (texto ? '?text=' + encodeURIComponent(texto) : ''); }

  // datos de ejemplo, relativos a hoy. Teléfonos del rango ficticio 555 010 00xx
  function sembrar(d, hoy) {
    if (d.sembrado) return d;
    var R = function (n, t, dias, hace) { return { id: S.id('r'), tipo: t, nombre: n, fecha: suma(hoy, -hace), prox: suma(hoy, dias), aviso: null }; };
    var P = function (m, e, du, t, reg) { return { id: S.id('p'), mascota: m, especie: e, dueno: du, tel: t, ej: true, reg: reg }; };
    d.pac = [
      P('Luna', 'Perro', 'Mariana Torres', '5550100001', [R('Rabia', 'vacuna', 3, 362), R('Múltiple (perro)', 'vacuna', 41, 324), R('Desparasitación interna', 'desp', 5, 85)]),
      P('Max', 'Perro', 'Jorge Ramírez', '5550100002', [R('Rabia', 'vacuna', 120, 245), R('Desparasitación externa', 'desp', -2, 32)]),
      P('Michi', 'Gato', 'Ana Lucía Pérez', '5550100003', [R('Triple felina', 'vacuna', 6, 359), R('Desparasitación interna', 'desp', 52, 38)]),
      P('Toby', 'Perro', 'Familia Sánchez', '5550100004', [R('Múltiple (perro)', 'vacuna', 210, 155), R('Rabia', 'vacuna', 210, 155)]),
      P('Nala', 'Gato', 'Carlos Ortega', '5550100005', [R('Desparasitación interna', 'desp', 26, 64)])
    ];
    var C = function (off, ini, p, motivo, est) { return { id: S.id('c'), sol: null, mascota: p.mascota, especie: p.especie, motivo: motivo, dueno: p.dueno, tel: p.tel, fecha: suma(hoy, off), ini: ini, dur: DUR, estado: est }; };
    d.citas = [C(0, 570, d.pac[1], 'Consulta general', 'atendida'), C(0, 630, d.pac[0], 'Vacuna', 'llego'), C(0, 690, d.pac[2], 'Desparasitación', 'confirmada'),
      C(0, 1020, d.pac[3], 'Cirugía o valoración', 'pendiente'), C(1, 600, d.pac[4], 'Consulta general', 'pendiente')];
    var Sx = function (m, e, du, t, motivo, off, ini) { return { id: S.id('s'), creada: new Date().toISOString(), estado: 'nueva', origen: 'sitio', mascota: m, especie: e, motivo: motivo, dueno: du, tel: t, fecha: suma(hoy, off), ini: ini }; };
    d.sol = [Sx('Rocky', 'Perro', 'Daniela Ruiz', '5550100006', 'Consulta general', 1, 660), Sx('Pelusa', 'Gato', 'Héctor Mejía', '5550100007', 'Vacuna', 2, 1080)];
    d.sembrado = true; return d;
  }

  var API = { ABRE: ABRE, CIERRA: CIERRA, DUR: DUR, MOTIVOS: MOTIVOS, ESPECIES: ESPECIES, CAT: CAT, ESTADOS: ESTADOS, hoyISO: hoyISO, ahoraMin: ahoraMin, suma: suma, difDias: difDias,
    fmt: fmt, fmtCorta: fmtCorta, hhmm: hhmm, choque: choque, libres: libres, solicitar: solicitar, agendar: agendar, mover: mover, estadoCita: estadoCita, descartar: descartar,
    diff: diff, revertir: revertir, aplicarRegistro: aplicarRegistro, cambiarProx: cambiarProx, nuevoPaciente: nuevoPaciente, buscarPorTel: buscarPorTel,
    recordatorios: recordatorios, textoRecordatorio: textoRecordatorio, waUrl: waUrl, sembrar: sembrar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.VetLogica = API;
})(typeof window !== 'undefined' ? window : globalThis);
