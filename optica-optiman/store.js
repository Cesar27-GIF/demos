/* Datos y lógica compartidos (sitio, panel y pruebas node). Clave 'optiman.v1' en localStorage con respaldo en memoria. */
(function (root) {
  'use strict';
  var KEY = 'optiman.v1', mem = null, ls = null, persiste = false;
  try {
    if (typeof document !== 'undefined') { ls = root.localStorage; ls.setItem(KEY + '.t', '1'); ls.removeItem(KEY + '.t'); persiste = true; }
  } catch (e) { ls = null; persiste = false; }

  // Solo datos de la ficha (Google Maps 2026-12-14). Horario real: [POR CONFIRMAR] (solo se sabe que abre 10 a.m.).
  var SUC = {
    a4: { id: 'a4', nombre: 'Av. 4 Poniente', dir: 'Av. 4 Pte. 910, Loc. A, San Pablo de los Frailes, 72000 Puebla', tel: '2221251736', telTxt: '222 125 1736', calif: '4.9', n: 491 },
    a2: { id: 'a2', nombre: 'Av. 2 Oriente', dir: 'Av. 2 Ote. 12, Puebla', tel: '2222427724', telTxt: '222 242 7724', calif: '4.8', n: 162 }
  };
  var ESTADOS = ['recibido', 'laboratorio', 'listo', 'entregado'];
  var ETQ = { recibido: 'Pedido recibido', laboratorio: 'En laboratorio', listo: 'Listo para recoger', entregado: 'Entregado' };
  // supuesto de la demo (no es el horario real): lunes a sábado, 10:00 a 18:00, citas de 30 min
  var H = { ini: 600, fin: 1080, paso: 30, dias: [1, 2, 3, 4, 5, 6] };
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function isoDe(dt) { return dt.getFullYear() + '-' + p2(dt.getMonth() + 1) + '-' + p2(dt.getDate()); }
  var MAXD = 60, reloj = null; // reservas hasta 60 días; pedidos hasta 120 // {fecha, min} para pruebas
  function hoy() { return reloj ? reloj.fecha : isoDe(new Date()); }
  function ahoraMin() { if (reloj) return reloj.min; var n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
  function setReloj(fecha, min) { reloj = fecha ? { fecha: fecha, min: min || 0 } : null; }
  function aFecha(iso) { return new Date(iso + 'T12:00:00'); }
  function suma(iso, n) { var x = aFecha(iso); x.setDate(x.getDate() + n); return isoDe(x); }
  function dow(iso) { return aFecha(iso).getDay(); }
  function fechaOk(iso) { return /^\d{4}-\d{2}-\d{2}$/.test(iso || '') && isoDe(aFecha(iso)) === iso; }
  function fechaCorta(iso) { var x = aFecha(iso); return DIAS[x.getDay()].slice(0, 3) + ' ' + x.getDate() + ' ' + MESES[x.getMonth()]; }
  function fechaLarga(iso) { var x = aFecha(iso); return DIAS[x.getDay()] + ' ' + x.getDate() + ' de ' + MESES[x.getMonth()]; }
  function hhmm(m) { return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }
  function sigLaboral(iso) { var f = iso; while (H.dias.indexOf(dow(f)) < 0) f = suma(f, 1); return f; }

  function vacio() { return { v: 1, sembrado: false, ayuda: false, ped: [], citas: [], sol: [] }; }
  function load() {
    var t = null, d = null, b = vacio();
    try { t = persiste ? ls.getItem(KEY) : mem; } catch (e) { t = mem; }
    try { d = t ? JSON.parse(t) : null; } catch (e) { d = null; }
    if (d && typeof d === 'object') Object.keys(b).forEach(function (k) {
      if (d[k] !== undefined && Array.isArray(d[k]) === Array.isArray(b[k]) && typeof d[k] === typeof b[k]) b[k] = d[k];
    });
    return b;
  }
  function save(d) {
    var t = JSON.stringify(d); mem = t;
    try { if (ls) { ls.setItem(KEY, t); persiste = true; } } catch (e) { persiste = false; }
    return persiste;
  }
  function id(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  // deshacer por registro: cambios(antes, despues) guarda solo lo tocado; revertir(datosFrescos, ch) no pisa lo ajeno
  function clon(x) { return JSON.parse(JSON.stringify(x)); }
  function cambios(a, b) {
    var ch = { r: [], ay: a.ayuda !== b.ayuda ? { v: a.ayuda } : null };
    ['ped', 'citas', 'sol'].forEach(function (k) {
      var ma = {}, mb = {};
      a[k].forEach(function (x) { ma[x.id] = x; }); b[k].forEach(function (x) { mb[x.id] = x; });
      Object.keys(ma).concat(Object.keys(mb).filter(function (i) { return !ma[i]; })).forEach(function (i) {
        if (JSON.stringify(ma[i]) !== JSON.stringify(mb[i])) ch.r.push({ k: k, id: i, antes: ma[i] ? clon(ma[i]) : null });
      });
    });
    return ch;
  }
  function revertir(d, ch) {
    ch.r.forEach(function (c) {
      var arr = d[c.k], ix = -1; arr.forEach(function (x, n) { if (x.id === c.id) ix = n; });
      if (c.antes) { if (ix >= 0) arr[ix] = c.antes; else arr.push(c.antes); } else if (ix >= 0) arr.splice(ix, 1);
    });
    if (ch.ay) d.ayuda = ch.ay.v;
    return d;
  }

  // 10 dígitos de México (acepta espacios, guiones, +52); null si no es válido
  function tel(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (/[^\d\s().+-]/.test(s)) return null;
    var n = s.replace(/\D/g, '');
    if (n.length === 12 && n.slice(0, 2) === '52') n = n.slice(2);
    else if (n.length === 13 && n.slice(0, 3) === '521') n = n.slice(3);
    return /^[2-9]\d{9}$/.test(n) ? n : null;
  }
  function telTxt(t) { return t && t.length === 10 ? t.slice(0, 3) + ' ' + t.slice(3, 6) + ' ' + t.slice(6) : t || ''; }
  function nombreOk(s) { s = String(s || '').trim().replace(/\s+/g, ' '); return s.length >= 2 && s.length <= 80 ? s : null; }
  function normFolio(s) {
    var x = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (/^\d{1,7}$/.test(x)) x = 'OB' + x;
    var m = /^OB(\d{1,7})$/.exec(x);
    return m && +m[1] > 0 ? 'OB-' + (+m[1]) : null;
  }
  function waUrl(t, txt) { var n = tel(t); return n ? 'https://wa.me/52' + n + '?text=' + encodeURIComponent(txt) : null; }

  /* ---------- citas ---------- */
  function validarCita(d, o) {
    if (!SUC[o.suc]) return { ok: false, msg: 'Elige una sucursal.' };
    if (!fechaOk(o.fecha) || o.fecha > suma(hoy(), MAXD)) return { ok: false, msg: 'Elige una fecha válida (hasta ' + MAXD + ' días desde hoy).' };
    if (H.dias.indexOf(dow(o.fecha)) < 0) return { ok: false, msg: 'Ese día no hay exámenes (demo: lunes a sábado). Elige otro día.' };
    if (!Number.isInteger(o.ini) || o.ini < H.ini || o.ini + H.paso > H.fin || (o.ini - H.ini) % H.paso) return { ok: false, msg: 'Elige una hora de la lista (10:00 a 17:30).' };
    if (o.fecha < hoy() || (o.fecha === hoy() && o.ini < ahoraMin())) return { ok: false, msg: 'Esa hora ya pasó. Elige una hora posterior.' };
    var c = d.citas.filter(function (x) { return x.id !== o.ignorar && x.suc === o.suc && x.fecha === o.fecha && x.estado !== 'cancelada' && o.ini < x.ini + x.dur && x.ini < o.ini + H.paso; })[0];
    if (c) return { ok: false, msg: 'Choca con ' + c.nombre + ' a las ' + hhmm(c.ini) + '. Elige otra hora.' };
    return { ok: true };
  }
  function libres(d, suc, fecha) {
    var r = [];
    for (var m = H.ini; m + H.paso <= H.fin; m += H.paso) if (validarCita(d, { suc: suc, fecha: fecha, ini: m }).ok) r.push(m);
    return r;
  }
  function datosPersona(o) {
    var n = nombreOk(o.nombre), t = tel(o.tel);
    if (!n) return { ok: false, msg: 'Escribe el nombre completo.' };
    if (!t) return { ok: false, msg: 'El teléfono debe tener 10 dígitos, por ejemplo 222 123 4567.' };
    return { ok: true, nombre: n, tel: t };
  }
  function agendar(d, o) {
    var p = datosPersona(o); if (!p.ok) return p;
    var v = validarCita(d, o); if (!v.ok) return v;
    var c = { id: id('c'), suc: o.suc, fecha: o.fecha, ini: o.ini, dur: H.paso, nombre: p.nombre, tel: p.tel, estado: 'pendiente', sol: o.sol || null };
    d.citas.push(c);
    if (o.sol) d.sol.forEach(function (s) { if (s.id === o.sol) s.estado = 'agendada'; });
    return { ok: true, cita: c };
  }
  // sitio: deja una solicitud (la óptica la confirma; no reserva la hora hasta que se agenda)
  function solicitar(d, o) {
    var p = datosPersona(o); if (!p.ok) return p;
    var v = validarCita(d, o); if (!v.ok) return v;
    var s = { id: id('s'), tipo: 'examen', suc: o.suc, fecha: o.fecha, ini: o.ini, nombre: p.nombre, tel: p.tel, estado: 'nueva', creada: new Date().toISOString() };
    d.sol.unshift(s); if (d.sol.length > 200) d.sol.length = 200;
    return { ok: true, sol: s };
  }
  function estadoCita(d, cid, e) { var c = d.citas.filter(function (x) { return x.id === cid; })[0]; if (c) c.estado = e; return c; }
  function estadoSol(d, sid, e) { var s = d.sol.filter(function (x) { return x.id === sid; })[0]; if (s) s.estado = e; return s; }

  /* ---------- pedidos ---------- */
  function siguienteFolio(d) {
    var m = 1000; d.ped.forEach(function (p) { var n = parseInt(String(p.folio).slice(3), 10); if (n > m) m = n; });
    return 'OB-' + (m + 1);
  }
  function crearPedido(d, o) {
    var pe = datosPersona(o); if (!pe.ok) return pe;
    if (!SUC[o.suc]) return { ok: false, msg: 'Elige la sucursal donde se recoge.' };
    var desc = String(o.desc || '').trim().slice(0, 80);
    if (!desc) return { ok: false, msg: 'Describe el pedido, por ejemplo "Lentes graduados".' };
    if (!fechaOk(o.prometida) || o.prometida < hoy() || o.prometida > suma(hoy(), 120)) return { ok: false, msg: 'La fecha prometida debe ser entre hoy y 120 días.' };
    var f = o.folio ? normFolio(o.folio) : siguienteFolio(d);
    if (!f) return { ok: false, msg: 'El folio debe verse así: OB-1050.' };
    if (d.ped.some(function (x) { return x.folio === f; })) return { ok: false, msg: 'Ese folio ya existe. Usa otro.' };
    var p = { id: id('p'), folio: f, nombre: pe.nombre, tel: pe.tel, suc: o.suc, desc: desc, estado: 'recibido', prometida: o.prometida, creada: hoy(), avisado: false, demo: !!o.demo, hist: [{ e: 'recibido', f: hoy() }] };
    d.ped.unshift(p);
    return { ok: true, pedido: p };
  }
  function moverPedido(d, pid, e) {
    var p = d.ped.filter(function (x) { return x.id === pid; })[0];
    if (!p || ESTADOS.indexOf(e) < 0) return null;
    if (p.estado !== e) { p.estado = e; p.hist.push({ e: e, f: hoy() }); if (e !== 'listo') p.avisado = false; }
    return p;
  }
  function reprogramar(d, pid, fecha) {
    var p = d.ped.filter(function (x) { return x.id === pid; })[0];
    if (!p) return { ok: false, msg: 'Ese pedido ya no existe.' };
    if (!fechaOk(fecha) || fecha < hoy() || fecha > suma(hoy(), 120)) return { ok: false, msg: 'La nueva fecha debe ser entre hoy y 120 días.' };
    p.prometida = fecha; return { ok: true, pedido: p };
  }
  function atrasado(p) { return (p.estado === 'recibido' || p.estado === 'laboratorio') && p.prometida < hoy(); }
  function atrasados(d) { return d.ped.filter(atrasado).sort(function (a, b) { return a.prometida < b.prometida ? -1 : 1; }); }
  function diasAtraso(p) { return Math.round((aFecha(hoy()) - aFecha(p.prometida)) / 864e5); }
  // cliente: folio + teléfono. Cualquier fallo devuelve el mismo mensaje y ningún dato del pedido.
  function consultar(d, folio, telRaw) {
    var f = normFolio(folio), t = tel(telRaw);
    if (!f) return { ok: false, campo: 'folio', msg: 'El folio se ve así: OB-1042.' };
    if (!t) return { ok: false, campo: 'tel', msg: 'El teléfono debe tener 10 dígitos.' };
    var p = d.ped.filter(function (x) { return x.folio === f && x.tel === t; })[0];
    if (!p) return { ok: false, campo: null, msg: 'No encontramos un pedido con ese folio y teléfono. Revisa los datos o llama a tu sucursal.' };
    return { ok: true, pedido: { folio: p.folio, estado: p.estado, prometida: p.prometida, suc: p.suc, desc: p.desc, atrasado: atrasado(p), dias: atrasado(p) ? diasAtraso(p) : 0 } };
  }
  function msgListo(p) {
    var s = SUC[p.suc];
    return 'Hola ' + p.nombre.split(' ')[0] + ', te escribe Óptica Optiman (sucursal ' + s.nombre + '). Tus lentes con folio ' + p.folio + ' ya están listos para recoger en ' + s.dir + '. Cualquier duda: ' + s.telTxt + '.';
  }
  function msgRetraso(p, nueva) {
    var s = SUC[p.suc];
    return 'Hola ' + p.nombre.split(' ')[0] + ', te escribe Óptica Optiman (sucursal ' + s.nombre + '). Tu pedido con folio ' + p.folio + ' va con retraso y no estará para ' + fechaLarga(p.prometida) + '. Nueva fecha estimada: ' + fechaLarga(nueva) + '. Disculpa la molestia; te avisamos en cuanto esté listo. Dudas: ' + s.telTxt + '.';
  }

  /* ---------- datos de ejemplo (todo DEMO) ---------- */
  function sembrar(d) {
    var t = hoy(), man = sigLaboral(suma(t, 1)), pas = sigLaboral(suma(man, 1));
    d.ped = []; d.citas = []; d.sol = [];
    [['OB-1038', 'Marisol Demo', '5550123401', 'a4', 'Lentes graduados', 'recibido', 4],
     ['OB-1039', 'Ernesto Demo', '5550123402', 'a2', 'Lentes con micas fotocromáticas', 'laboratorio', 2],
     ['OB-1040', 'Patricia Demo', '5550123403', 'a4', 'Lentes graduados', 'laboratorio', -3],
     ['OB-1041', 'Jorge Demo', '5550123404', 'a2', 'Armazón y micas', 'recibido', -1],
     ['OB-1042', 'Lucía Demo', '5550123405', 'a4', 'Lentes de lectura', 'listo', 0],
     ['OB-1043', 'Roberto Demo', '5550123406', 'a4', 'Lentes graduados', 'entregado', -2]].forEach(function (r) {
      var res = crearPedido(d, { folio: r[0], nombre: r[1], tel: r[2], suc: r[3], desc: r[4], prometida: t, demo: true });
      var p = res.pedido; p.prometida = suma(t, r[6]); p.creada = suma(t, r[6] - 7);
      p.hist = [{ e: 'recibido', f: p.creada }];
      ESTADOS.slice(1, ESTADOS.indexOf(r[5]) + 1).forEach(function (e) { p.hist.push({ e: e, f: suma(p.creada, p.hist.length * 2) }); });
      p.estado = r[5];
    });
    [['Citlali Demo', 'a4', t, 600], ['Mateo Demo', 'a4', t, 630], ['Elena Demo', 'a2', t, 660], ['Raúl Demo', 'a4', t, 720], ['Sofía Demo', 'a2', t, 990],
     ['Diego Demo', 'a4', man, 600], ['Valeria Demo', 'a2', man, 840]].forEach(function (r, i) {
      d.citas.push({ id: 'c' + i, suc: r[1], fecha: r[2], ini: r[3], dur: H.paso, nombre: r[0], tel: '55501235' + p2(10 + i), estado: 'pendiente', sol: null });
    });
    d.sol = [
      { id: 's-d1', tipo: 'examen', suc: 'a4', fecha: man, ini: 660, nombre: 'Andrea Demo', tel: '5550123520', estado: 'nueva', creada: new Date().toISOString() },
      { id: 's-d2', tipo: 'examen', suc: 'a2', fecha: pas, ini: 600, nombre: 'Héctor Demo', tel: '5550123521', estado: 'nueva', creada: new Date().toISOString() }];
    d.sembrado = true; d.ayuda = false;
    return d;
  }
  function abrir() { var d = load(); if (!d.sembrado) { sembrar(d); save(d); } return d; }

  function h(tag, attrs) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    });
    (function add(l) { l.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) add(c); else e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); })(Array.prototype.slice.call(arguments, 2));
    return e;
  }

  var API = { KEY: KEY, SUC: SUC, ESTADOS: ESTADOS, ETQ: ETQ, H: H, load: load, save: save, abrir: abrir, cambios: cambios, revertir: revertir, clon: clon, ahoraMin: ahoraMin, MAXD: MAXD, id: id,
    tel: tel, telTxt: telTxt, normFolio: normFolio, waUrl: waUrl, hoy: hoy, setReloj: setReloj, suma: suma, dow: dow, sigLaboral: sigLaboral, fechaCorta: fechaCorta, fechaLarga: fechaLarga, hhmm: hhmm,
    validarCita: validarCita, libres: libres, agendar: agendar, solicitar: solicitar, estadoCita: estadoCita, estadoSol: estadoSol,
    crearPedido: crearPedido, moverPedido: moverPedido, reprogramar: reprogramar, atrasado: atrasado, atrasados: atrasados, diasAtraso: diasAtraso, consultar: consultar,
    msgListo: msgListo, msgRetraso: msgRetraso, sembrar: sembrar, h: h, persiste: function () { return persiste; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.OB = API;
})(typeof window !== 'undefined' ? window : globalThis);
