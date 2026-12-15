/* Panel de la clínica: Hoy, Solicitudes, Agenda semanal, Pacientes con plan, Recordatorios. Misma data que el sitio (store.js, clave r4.v1). */
(function () {
  'use strict';
  var h = UI.h, $ = function (i) { return document.getElementById(i); }, vista = $('vista');
  var TABS = [['hoy', 'Hoy'], ['solicitudes', 'Solicitudes'], ['agenda', 'Agenda'], ['pacientes', 'Pacientes'], ['recordatorios', 'Recordatorios']];
  var V = { semana: R4.lunes(R4.hoy()), fsol: 'nueva' };
  var EST = { 'programada': ['', '○', 'Por llegar'], 'llegó': ['llego', '●', 'Llegó'], 'en sesión': ['ses', '◐', 'En sesión'], 'terminó': ['fin', '✓', 'Terminó'], 'no llegó': ['no', '✕', 'No llegó'], 'cancelada': ['canc', '✕', 'Cancelada'] };
  var SIG = { 'programada': ['llegó', 'Llegó'], 'llegó': ['en sesión', 'Pasar a sesión'], 'en sesión': ['terminó', 'Terminó la sesión'] };
  var WA = '52';

  function vista0() { var v = (location.hash || '').slice(1); return TABS.some(function (t) { return t[0] === v; }) ? v : 'hoy'; }
  function porIni(a, b) { return (a.fecha + R4.hhmm(a.ini)) < (b.fecha + R4.hhmm(b.ini)) ? -1 : 1; }
  function est(e) { var x = EST[e]; return h('span', { class: 'est ' + x[0] }, h('span', { 'aria-hidden': 'true', text: x[1] }), x[2]); }
  function plural(n, s, p) { return n + ' ' + (n === 1 ? s : p); }
  function waLink(tel, txt) { return 'https://wa.me/' + WA + tel + '?text=' + encodeURIComponent(txt); }
  function nombre1(n) { return n.split(' ')[0]; }

  // acción sobre datos recién leídos; deshacer por registro (no pisa lo que llegó de otra pantalla). fn(d) devuelve {ok:false,msg,campo} si no procede.
  function act(msg, fn, fallo) {
    var antes = R4.load(), d = R4.load(), r = fn(d);
    if (r && r.ok === false) { if (fallo) fallo(r); else UI.toast(r.msg, null, true); return false; }
    var ch = R4.diff(antes, d); R4.save(d); render();
    UI.toast(msg, function () { var x = R4.load(), u = R4.revertir(x, ch); R4.save(x); render(); enfocar(null); UI.toast(u.ok ? 'Deshecho' : u.msg, null, true); });
    return true;
  }
  // foco: tras render o cerrar un diálogo se vuelve al mismo control (por clave) o, si ya no existe, al título de la vista
  function clave(e) { return e && e.tagName ? e.tagName + '|' + (e.getAttribute('aria-label') || e.textContent || e.id || '').trim() : null; }
  function enfocar(k) {
    var c = document.querySelectorAll('#vista button, #vista a, #vista input, #vista select, #vista summary, #tabs button');
    for (var i = 0; i < c.length; i++) if (k && clave(c[i]) === k) { c[i].focus(); return; }
    var t = vista.querySelector('h1'); if (t) t.focus();
  }
  function fld(errs, key, label, input) {
    var p = h('p', { class: 'err', id: 'e-' + key, role: 'alert' }); input.setAttribute('aria-describedby', 'e-' + key); errs[key] = { i: input, p: p };
    return h('div', { class: 'campo' }, h('label', { for: input.id, text: label }), input, p);
  }
  function limpiar(errs) { Object.keys(errs).forEach(function (k) { errs[k].p.textContent = ''; if (errs[k].i) errs[k].i.setAttribute('aria-invalid', 'false'); }); }
  function mostrar(errs, r) {
    var e = errs[r.campo] || errs.gen; e.p.textContent = r.msg;
    if (e.i) { e.i.setAttribute('aria-invalid', 'true'); e.i.focus(); }
  }

  /* ---------- diálogos ---------- */
  var abierto = null, pend = false;
  function post(k) { if (pend) { pend = false; render(); } enfocar(k); }
  function dialogo(titulo, cuerpo, botones) {
    var dlg = h('dialog', { 'aria-labelledby': 'dt' }, h('div', { class: 'dlg' }, h('h2', { id: 'dt', text: titulo }), cuerpo, botones ? h('div', { class: 'acciones' }, botones) : null));
    dlg._k = clave(document.activeElement);
    dlg.addEventListener('close', function () { if (abierto === dlg) { abierto = null; dlg.remove(); post(dlg._k); } });   // Esc
    document.body.appendChild(dlg); abierto = dlg; dlg.showModal(); return dlg;
  }
  function cerrar() { var d = abierto; if (!d) return; abierto = null; d.close(); d.remove(); post(d._k); }
  function cancelBtn() { return h('button', { type: 'button', class: 'btn ghost', onclick: cerrar }, 'Cancelar'); }
  function confirmar(titulo, texto, si, fn) {
    dialogo(titulo, h('p', { text: texto }), [cancelBtn(), h('button', { type: 'button', class: 'btn danger', onclick: function () { cerrar(); fn(); } }, si)]);
  }
  function opcionesHora(sel) {
    var s = h('select', { id: 'f-ini' }); for (var m = R4.INI; m + 45 <= R4.FIN; m += 15) s.appendChild(h('option', { value: m, selected: m === sel }, R4.hhmm(m))); return s;
  }
  // formulario de agenda / reagenda. pre: {sol, cita, nombre, tel, tipo, zona, fecha, ini}
  function formAgendar(pre) {
    var mover = !!pre.cita, errs = {}, sug = h('div'), gen = h('p', { class: 'err', role: 'alert' });
    errs.gen = { i: null, p: gen };
    var nom = h('input', { id: 'f-nom', value: pre.nombre || '', maxlength: 60, autocomplete: 'off', disabled: mover }),
      tl = h('input', { id: 'f-tel', type: 'tel', inputmode: 'numeric', value: pre.tel ? R4.telFmt(pre.tel) : '', disabled: mover, placeholder: '222 123 4567' }),
      tp = h('select', { id: 'f-tipo', disabled: mover }, h('option', { value: 'valoracion', selected: pre.tipo !== 'sesion' }, 'Primera valoración (60 min, ejemplo)'), h('option', { value: 'sesion', selected: pre.tipo === 'sesion' }, 'Sesión (45 min, ejemplo)')),
      fe = h('input', { id: 'f-fecha', type: 'date', value: pre.fecha || R4.hoy(), min: R4.hoy() }), hr = opcionesHora(pre.ini == null ? 600 : pre.ini);
    var form = h('form', { novalidate: true }, fld(errs, 'nombre', 'Nombre', nom), fld(errs, 'tel', 'Teléfono (10 dígitos)', tl), h('div', { class: 'campo' }, h('label', { for: 'f-tipo', text: 'Tipo de cita' }), tp),
      h('div', { class: 'dos' }, fld(errs, 'fecha', 'Día', fe), fld(errs, 'ini', 'Hora', hr)), gen, sug);
    function hueco() {
      var hu = R4.primerHueco(R4.load(), fe.value && fe.value >= R4.hoy() ? fe.value : R4.hoy(), R4.DUR[tp.value], +hr.value);
      UI.vaciar(sug); if (!hu) return;
      sug.appendChild(h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { fe.value = hu.fecha; hr.value = hu.ini; limpiar(errs); UI.vaciar(sug); hr.focus(); } }, 'Usar el primer hueco libre: ' + R4.fechaCorta(hu.fecha) + ' ' + R4.hhmm(hu.ini)));
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault(); limpiar(errs); UI.vaciar(sug);
      var o = { sol: pre.sol, nombre: nom.value, tel: tl.value, tipo: tp.value, zona: pre.zona, fecha: fe.value, ini: +hr.value };
      var ok = act(mover ? 'Cita reagendada' : 'Cita agendada', function (d) { return mover ? R4.mover(d, pre.cita, o) : R4.agendar(d, o); }, function (r) { mostrar(errs, r); if (r.campo === 'ini' || r.campo === 'fecha') hueco(); });
      if (ok) cerrar();
    });
    dialogo(mover ? 'Reagendar cita' : 'Agendar cita', form, [cancelBtn(), h('button', { type: 'button', class: 'btn', onclick: function () { form.requestSubmit(); } }, mover ? 'Reagendar' : 'Agendar')]);
    (mover ? fe : (pre.nombre ? fe : nom)).focus();
  }

  /* ---------- piezas ---------- */
  function planTxt(d, c) {
    var p = c.pac && d.pac.filter(function (x) { return x.id === c.pac; })[0];
    if (c.tipo === 'valoracion') return 'Primera valoración';
    if (!p) return 'Sesión';
    var pl = R4.plan(d, p); return 'Sesión · paquete ' + pl.hechas + ' de ' + pl.total;
  }
  function citaFila(d, c) {
    var sig = SIG[c.estado], acc = [];
    if (sig) acc.push(h('button', { type: 'button', class: 'btn sm', onclick: function () { act(c.nombre + ': ' + EST[sig[0]][2], function (x) { return R4.estadoCita(x, c.id, sig[0], c.estado); }); } }, sig[1]));
    if (c.estado === 'programada' || c.estado === 'llegó') acc.push(h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { act(c.nombre + ': No llegó', function (x) { return R4.estadoCita(x, c.id, 'no llegó', c.estado); }); } }, 'No llegó'));
    if (c.estado === 'no llegó' || c.estado === 'cancelada') acc.push(h('button', { type: 'button', class: 'btn sm', onclick: function () { formAgendar({ cita: c.id, nombre: c.nombre, tel: c.tel, tipo: c.tipo, fecha: R4.hoy(), ini: c.ini }); } }, 'Reagendar'));
    acc.push(h('button', { type: 'button', class: 'btn light sm', 'aria-label': 'Más acciones de la cita de ' + c.nombre, onclick: function () { detalle(c.id); } }, 'Más'));
    return h('div', { class: 'card fila' },
      h('div', { class: 'hora' }, R4.hhmm(c.ini), h('small', { text: 'a ' + R4.hhmm(c.ini + c.dur) + (c.fecha !== R4.hoy() ? ' · ' + R4.fechaCorta(c.fecha) : '') })),
      h('div', { class: 'quien' }, h('b', { text: c.nombre }), h('span', { text: planTxt(d, c) + (c.zona ? ' · ' + c.zona : '') + ' · ' }), est(c.estado)),
      h('div', { class: 'acc' }, acc));
  }
  function detalle(cid) {
    var d = R4.load(), c = d.citas.filter(function (x) { return x.id === cid; })[0]; if (!c) return;
    var estados = R4.TRANS[c.estado].filter(function (e) { return e !== 'cancelada'; }).map(function (e) {
      return h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { cerrar(); act(c.nombre + ': ' + EST[e][2], function (x) { return R4.estadoCita(x, cid, e, c.estado); }); } }, EST[e][2]);
    });
    dialogo(c.nombre, h('div', {},
      h('p', { text: R4.fechaLarga(c.fecha) + ', ' + R4.hhmm(c.ini) + ' a ' + R4.hhmm(c.ini + c.dur) + ' · ' + planTxt(d, c) + (c.zona ? ' · ' + c.zona : '') }),
      h('p', { class: 'muted', text: 'Teléfono ' + R4.telFmt(c.tel) }), est(c.estado),
      h('p', { class: 'sm', style: 'font-weight:600;margin:16px 0 8px', text: 'Cambiar estado' }), h('div', { class: 'btns' }, estados),
      h('p', { class: 'sm muted', style: 'margin-top:12px', text: 'Solo "Terminó" en una sesión descuenta del paquete.' })),
      [h('a', { class: 'btn ghost', target: '_blank', rel: 'noopener', href: waLink(c.tel, 'Hola ' + nombre1(c.nombre) + ', te escribimos de R4 Fisioterapia Regenerativa sobre tu cita del ' + R4.fechaLarga(c.fecha) + ' a las ' + R4.hhmm(c.ini) + '.') }, 'Escribir por WhatsApp'),
        h('button', { type: 'button', class: 'btn ghost', onclick: function () { cerrar(); formAgendar({ cita: cid, nombre: c.nombre, tel: c.tel, tipo: c.tipo, fecha: c.fecha, ini: c.ini }); } }, 'Reagendar'),
        c.estado === 'cancelada' ? null : h('button', { type: 'button', class: 'btn danger', onclick: function () { cerrar(); confirmar('¿Cancelar la cita de ' + c.nombre + '?', R4.fechaLarga(c.fecha) + ' a las ' + R4.hhmm(c.ini) + '. Se libera el horario. Puedes deshacerlo 8 segundos.', 'Sí, cancelar', function () { act('Cita cancelada', function (x) { return R4.estadoCita(x, cid, 'cancelada', c.estado); }); }); } }, 'Cancelar cita'),
        h('button', { type: 'button', class: 'btn', onclick: cerrar }, 'Cerrar')]);
  }
  function ayuda() {
    var d = R4.load(); if (d.ayuda) return null;
    return h('div', { class: 'help' }, h('div', {}, h('b', { text: 'Cómo usar este panel' }), h('ul', {},
      h('li', { text: 'Hoy: cada cita tiene un botón con lo que sigue (Llegó, Pasar a sesión, Terminó).' }),
      h('li', { text: 'Solicitudes: lo que piden los pacientes desde el sitio. Agenda, responde por WhatsApp o descarta.' }),
      h('li', { text: 'Todo cambio se puede deshacer 8 segundos. Los datos son de ejemplo.' }))),
      h('button', { type: 'button', class: 'btn light sm', onclick: function () { var x = R4.load(); x.ayuda = true; R4.save(x); render(); } }, 'Entendido'));
  }
  function vacio(t, s, btn) { return h('div', { class: 'card vacio' }, h('b', { text: t }), h('p', { text: s }), btn || null); }

  /* ---------- vistas ---------- */
  function vHoy(d) {
    var f = R4.hoy(), cs = d.citas.filter(function (c) { return c.fecha === f && c.estado !== 'cancelada'; }).sort(porIni),
      n = function (e) { return cs.filter(function (c) { return c.estado === e; }).length; },
      nuevas = d.sol.filter(function (s) { return s.estado === 'nueva'; }).length,
      porAvisar = R4.recordatorios(d).citas.filter(function (c) { return !c.avisado; }).length,
      activas = cs.filter(function (c) { return c.estado === 'en sesión' || c.estado === 'llegó'; }).concat(cs.filter(function (c) { return c.estado === 'programada'; })).slice(0, 3);
    var ahora = h('div', { class: 'card ahora' }, h('h2', { text: 'Ahora' }),
      h('ul', {}, activas.map(function (c) { return h('li', {}, h('span', {}, h('b', { text: R4.hhmm(c.ini) + ' ' + c.nombre }), ' · ', est(c.estado)), SIG[c.estado] ? h('button', { type: 'button', class: 'btn sm', onclick: function () { act(c.nombre + ': ' + EST[SIG[c.estado][0]][2], function (x) { return R4.estadoCita(x, c.id, SIG[c.estado][0], c.estado); }); } }, SIG[c.estado][1]) : null); }),
        nuevas ? h('li', {}, h('span', { text: plural(nuevas, 'solicitud nueva', 'solicitudes nuevas') + ' por responder' }), h('button', { type: 'button', class: 'btn sm', onclick: function () { ir('solicitudes'); } }, 'Ver solicitudes')) : null,
        porAvisar ? h('li', {}, h('span', { text: plural(porAvisar, 'paciente', 'pacientes') + ' por avisar (próximo día hábil)' }), h('button', { type: 'button', class: 'btn sm', onclick: function () { ir('recordatorios'); } }, 'Avisar por WhatsApp')) : null,
        !activas.length && !nuevas && !porAvisar ? h('li', { class: 'muted', text: 'Nada pendiente por ahora.' }) : null));
    return h('div', {}, ayuda(), h('h1', { text: 'Hoy · ' + R4.fechaLarga(f) }), h('p', { class: 'sub', text: 'Agenda del día. Los datos son de ejemplo.' }), ahora,
      h('ul', { class: 'resumen-hoy', style: 'margin-top:18px' }, [[cs.length, plural(cs.length, 'cita hoy', 'citas hoy').replace(/^\d+ /, '')], [n('programada'), 'por llegar'], [n('llegó'), 'en espera'], [n('en sesión'), 'en sesión'], [n('terminó'), 'terminadas'], [n('no llegó'), 'no llegaron']].map(function (x) { return h('li', {}, h('b', { text: x[0] }), ' ' + x[1]); })),
      cs.length ? h('div', { class: 'cards' }, cs.map(function (c) { return citaFila(d, c); })) : vacio('Sin citas hoy', 'Agenda una cita para empezar.', h('button', { class: 'btn', type: 'button', onclick: function () { formAgendar({}); } }, 'Agendar cita')),
      h('p', { class: 'leyenda' }, 'Estados: ', Object.keys(EST).map(function (e) { return est(e); })));
  }

  function vSol(d) {
    var ls = d.sol.filter(function (s) { return s.estado === V.fsol; }), cnt = function (e) { return d.sol.filter(function (s) { return s.estado === e; }).length; };
    var seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Filtrar solicitudes' }, [['nueva', 'Nuevas'], ['agendada', 'Agendadas'], ['descartada', 'Descartadas']].map(function (x) {
      return h('button', { type: 'button', class: 'op', 'aria-pressed': String(V.fsol === x[0]), onclick: function () { V.fsol = x[0]; render(); } }, x[1] + ' (' + cnt(x[0]) + ')');
    }));
    var cards = ls.map(function (s) {
      var b = [];
      if (s.estado === 'nueva') {
        b.push(h('button', { type: 'button', class: 'btn', onclick: function () { formAgendar({ sol: s.id, nombre: s.nombre, tel: s.tel, tipo: 'valoracion', zona: s.zona, fecha: s.fecha, ini: s.ini }); } }, 'Agendar valoración'));
        b.push(h('a', { class: 'btn ghost', target: '_blank', rel: 'noopener', href: waLink(s.tel, 'Hola ' + nombre1(s.nombre) + ', te escribimos de R4 Fisioterapia Regenerativa. Recibimos tu solicitud de valoración para el ' + R4.fechaLarga(s.fecha) + ' a las ' + R4.hhmm(s.ini) + '. ¿Te confirmamos ese horario?') }, 'Responder por WhatsApp'));
        b.push(h('button', { type: 'button', class: 'btn danger', onclick: function () { confirmar('¿Descartar la solicitud de ' + s.nombre + '?', 'Dejará de aparecer entre las nuevas. Puedes deshacerlo 8 segundos o reabrirla desde "Descartadas".', 'Sí, descartar', function () { act('Solicitud descartada', function (x) { return R4.estadoSol(x, s.id, 'descartada'); }); }); } }, 'Descartar'));
      } else if (s.estado === 'descartada') b.push(h('button', { type: 'button', class: 'btn ghost', onclick: function () { act('Solicitud reabierta', function (x) { return R4.estadoSol(x, s.id, 'nueva'); }); } }, 'Reabrir'));
      return h('div', { class: 'card sol' }, h('b', { text: s.nombre }), ' ', s.origen === 'sitio' ? h('span', { class: 'chip', text: 'Desde el sitio' }) : h('span', { class: 'chip demo', text: 'Datos de ejemplo' }),
        h('p', { class: 'meta', text: s.zona + ' · ' + s.motivo + ' · Prefiere ' + R4.fechaLarga(s.fecha) + ', ' + R4.hhmm(s.ini) + ' · Tel. ' + R4.telFmt(s.tel) + (s.nota ? ' · "' + s.nota + '"' : '') }), h('div', { class: 'btns' }, b));
    });
    return h('div', {}, h('h1', { text: 'Solicitudes' }), h('p', { class: 'sub', text: 'Lo que piden los pacientes desde el sitio. No es cita hasta que la agendes.' }), seg,
      cards.length ? h('div', { class: 'cards' }, cards) : vacio('Sin solicitudes ' + (V.fsol === 'nueva' ? 'nuevas' : V.fsol === 'agendada' ? 'agendadas' : 'descartadas'), 'Cuando alguien reserve en el sitio aparece aquí.', h('a', { class: 'btn ghost', href: 'index.html#reservar' }, 'Probar la reserva en el sitio')));
  }

  function vAgenda(d) {
    var dias = [0, 1, 2, 3, 4].map(function (i) { return R4.suma(V.semana, i); }), g = h('div', { class: 'grid' }), hoy = R4.hoy();
    function celda(el, col, fila, span) { el.style.gridColumn = String(col); el.style.gridRow = fila + (span ? ' / span ' + span : ''); return g.appendChild(el); }
    for (var m = R4.INI; m < R4.FIN; m += 30) {
      var fila = 2 + (m - R4.INI) / 15;
      celda(h('div', { class: 'ln' + (m % 60 ? '' : ' h') }), 2, fila, 1).style.gridColumn = '2 / -1';
      if (m % 60 === 0) celda(h('div', { class: 'th', text: R4.hhmm(m) }), 1, fila, 2);
    }
    dias.forEach(function (f, i) {
      celda(h('div', { class: 'dh' + (f === hoy ? ' hoy' : ''), text: R4.fechaCorta(f) }), i + 2, 1);
      var col = h('div', { class: 'col' }); col.style.gridColumn = String(i + 2); g.appendChild(col);
      for (var m2 = R4.INI; m2 + 45 <= R4.FIN; m2 += 30) if (R4.validarSlot(d, { fecha: f, ini: m2, dur: 45 }).ok) {
        (function (m3) { celda(h('button', { type: 'button', class: 'libre', tabindex: '-1', 'aria-hidden': 'true', onclick: function () { formAgendar({ fecha: f, ini: m3 }); } }, 'Agendar ' + R4.hhmm(m3)), i + 2, 2 + (m3 - R4.INI) / 15, 2); })(m2);
      }
      d.citas.filter(function (c) { return c.fecha === f && c.estado !== 'cancelada' && c.estado !== 'no llegó'; }).forEach(function (c) {
        celda(h('button', { type: 'button', class: 'cita ' + EST[c.estado][0], onclick: function () { detalle(c.id); }, 'aria-label': R4.hhmm(c.ini) + ' ' + c.nombre + ', ' + EST[c.estado][2] },
          h('b', { text: R4.hhmm(c.ini) + ' ' + c.nombre }), h('span', { text: (c.tipo === 'sesion' ? 'Sesión' : 'Valoración') + ' · ' + EST[c.estado][1] + ' ' + EST[c.estado][2] })), i + 2, 2 + (c.ini - R4.INI) / 15, c.dur / 15);
      });
    });
    var fin = R4.suma(V.semana, 4);
    return h('div', {}, h('h1', { text: 'Agenda de la semana' }), h('p', { class: 'sub', text: 'Toca un hueco libre para agendar. El sistema no deja empalmar citas.' }),
      h('div', { class: 'cab-s' },
        h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { V.semana = R4.suma(V.semana, -7); render(); } }, 'Semana anterior'),
        h('strong', { text: R4.fechaCorta(V.semana) + ' al ' + R4.fechaCorta(fin) }),
        h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { V.semana = R4.suma(V.semana, 7); render(); } }, 'Semana siguiente'),
        h('button', { type: 'button', class: 'btn light sm', onclick: function () { V.semana = R4.lunes(hoy); render(); } }, 'Esta semana'), h('span', { class: 'sp' }),
        h('button', { type: 'button', class: 'btn sm', onclick: function () { formAgendar({}); } }, 'Agendar cita')),
      h('div', { class: 'sem', role: 'region', 'aria-label': 'Agenda semanal, se desplaza de lado', tabindex: '0' }, g),
      h('p', { class: 'leyenda' }, 'Estados: ', Object.keys(EST).slice(0, 4).map(function (e) { return est(e); })));
  }

  function vPac(d) {
    var cards = d.pac.map(function (p) {
      var pl = R4.plan(d, p), px = R4.proxima(d, p);
      return h('div', { class: 'card' }, h('b', { text: p.nombre }), ' ', p.ejemplo ? h('span', { class: 'chip demo', text: 'Datos de ejemplo' }) : null,
        h('p', { class: 'muted', style: 'margin:2px 0 0', text: (p.zona || 'Zona sin definir') + ' · Tel. ' + R4.telFmt(p.tel) }),
        h('div', { class: 'barra', role: 'img', 'aria-label': pl.hechas + ' de ' + pl.total + ' sesiones' }, h('i', { style: 'width:' + Math.round(pl.hechas / pl.total * 100) + '%' })),
        h('p', { style: 'margin:0 0 10px', text: pl.hechas + ' de ' + pl.total + ' sesiones hechas · ' + (pl.restantes === 0 ? 'paquete completo' : plural(pl.restantes, 'sesión restante', 'sesiones restantes')) + (px ? ' · Próxima: ' + R4.fechaCorta(px.fecha) + ' ' + R4.hhmm(px.ini) : ' · Sin próxima cita') }),
        h('div', { class: 'btns' },
          h('button', { type: 'button', class: 'btn sm', onclick: function () { var hu = R4.primerHueco(R4.load(), R4.sigHabil(R4.hoy()), R4.DUR.sesion) || {}; formAgendar({ nombre: p.nombre, tel: p.tel, tipo: 'sesion', zona: p.zona, fecha: hu.fecha, ini: hu.ini }); } }, 'Agendar sesión'),
          h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { notaDlg(p.id); } }, 'Anotar evolución')),
        h('details', {}, h('summary', { text: 'Ejercicios en casa (' + p.ejercicios.length + ')' }), p.ejercicios.length ? h('ul', {}, p.ejercicios.map(function (e) { return h('li', { text: e.n + ' · ' + e.r }); })) : h('p', { class: 'muted sm', text: 'Sin ejercicios asignados.' })),
        h('details', {}, h('summary', { text: 'Notas de evolución (' + p.notas.length + ')' }), p.notas.length ? h('ul', {}, p.notas.map(function (n) { return h('li', { text: R4.fechaCorta(n.f) + ' · ' + n.t }); })) : h('p', { class: 'muted sm', text: 'Sin notas todavía.' })));
    });
    return h('div', {}, h('h1', { text: 'Pacientes con plan' }), h('p', { class: 'sub', text: 'Sesiones del paquete y notas breves de seguimiento. Las sesiones se descuentan solas al marcar "Terminó".' }),
      h('div', { class: 'btns', style: 'margin-bottom:16px' }, h('button', { type: 'button', class: 'btn', onclick: nuevoDlg }, 'Nuevo paciente con plan')),
      cards.length ? h('div', { class: 'cards' }, cards) : vacio('Sin pacientes con plan', 'Crea el primero para llevar sus sesiones.'));
  }
  function notaDlg(pid) {
    var errs = {}, ta = h('textarea', { id: 'n-t', maxlength: 140 });
    var f = h('form', { novalidate: true }, fld(errs, 'nota', 'Nota breve de seguimiento', ta), h('p', { class: 'hint', text: 'Máximo 140 caracteres. No registres diagnósticos ni datos clínicos sensibles.' }));
    f.addEventListener('submit', function (ev) { ev.preventDefault(); limpiar(errs); if (act('Nota guardada', function (d) { return R4.nota(d, pid, ta.value); }, function (r) { mostrar(errs, r); })) cerrar(); });
    dialogo('Anotar evolución', f, [cancelBtn(), h('button', { type: 'button', class: 'btn', onclick: function () { f.requestSubmit(); } }, 'Guardar nota')]); ta.focus();
  }
  function nuevoDlg() {
    var errs = {}, nom = h('input', { id: 'p-n', maxlength: 60 }), tl = h('input', { id: 'p-t', type: 'tel', inputmode: 'numeric', placeholder: '222 123 4567' }),
      tot = h('input', { id: 'p-s', type: 'number', min: 1, max: 40, value: 8 }), zn = h('select', { id: 'p-z' }, R4.ZONAS.map(function (z) { return h('option', { value: z, text: z }); }));
    var f = h('form', { novalidate: true }, fld(errs, 'nombre', 'Nombre', nom), fld(errs, 'tel', 'Teléfono (10 dígitos)', tl),
      h('div', { class: 'dos' }, fld(errs, 'total', 'Sesiones del paquete', tot), h('div', { class: 'campo' }, h('label', { for: 'p-z', text: 'Zona' }), zn)));
    f.addEventListener('submit', function (ev) { ev.preventDefault(); limpiar(errs); if (act('Paciente creado', function (d) { return R4.nuevoPaciente(d, { nombre: nom.value, tel: tl.value, total: tot.value, zona: zn.value }); }, function (r) { mostrar(errs, r); })) cerrar(); });
    dialogo('Nuevo paciente con plan', f, [cancelBtn(), h('button', { type: 'button', class: 'btn', onclick: function () { f.requestSubmit(); } }, 'Crear plan')]); nom.focus();
  }

  function marcaAviso(x, id, v) { var y = x.citas.filter(function (z) { return z.id === id; })[0]; if (!y) return { ok: false, msg: 'Esa cita ya no existe.' }; y.avisado = v; return { ok: true }; }
  function vRec(d) {
    var r = R4.recordatorios(d), por = r.citas.filter(function (c) { return !c.avisado; }).length;
    var cards = r.citas.map(function (c) {
      var txt = R4.textoRecordatorio(c);
      return h('div', { class: 'card recor' }, h('b', { text: R4.hhmm(c.ini) + ' · ' + c.nombre }), ' ', c.avisado ? h('span', { class: 'est fin' }, h('span', { 'aria-hidden': 'true', text: '✓' }), 'Avisado') : h('span', { class: 'est llego' }, h('span', { 'aria-hidden': 'true', text: '○' }), 'Por avisar'),
        h('p', { class: 'msg', text: txt }),
        c.avisado ? h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { act('Marcado sin avisar', function (x) { return marcaAviso(x, c.id, false); }); } }, 'Marcar sin avisar')
          : h('button', { type: 'button', class: 'btn', onclick: function () { window.open(waLink(c.tel, txt), '_blank', 'noopener'); act('Aviso a ' + nombre1(c.nombre) + ' marcado', function (x) { return marcaAviso(x, c.id, true); }); } }, 'Avisar por WhatsApp'));
    });
    return h('div', {}, h('h1', { text: 'Recordatorios del próximo día hábil' }), h('p', { class: 'sub', text: R4.fechaLarga(r.fecha) + ' · ' + plural(por, 'paciente por avisar', 'pacientes por avisar') + ' · ' + (r.citas.length - por) + ' avisados. Tú envías cada mensaje; nada sale solo.' }),
      cards.length ? h('div', { class: 'cards' }, cards) : vacio('Sin citas para mañana', 'Cuando agendes citas para el ' + R4.fechaLarga(r.fecha) + ' aparecen aquí.', h('button', { type: 'button', class: 'btn', onclick: function () { formAgendar({ fecha: r.fecha }); } }, 'Agendar cita')));
  }

  /* ---------- armado ---------- */
  function ir(v) { if (location.hash === '#' + v) render(); else location.hash = v; vista.focus({ preventScroll: true }); }
  function render() {
    var ae = document.activeElement, dentro = ae && (vista.contains(ae) || $('tabs').contains(ae)), k = dentro ? clave(ae) : null;
    var d = R4.load(), v = vista0(), nuevas = d.sol.filter(function (s) { return s.estado === 'nueva'; }).length,
      porAv = R4.recordatorios(d).citas.filter(function (c) { return !c.avisado; }).length, nums = { solicitudes: nuevas, recordatorios: porAv };
    var tabs = UI.vaciar($('tabs'));
    TABS.forEach(function (t) {
      tabs.appendChild(h('button', { type: 'button', 'aria-current': t[0] === v ? 'page' : null, onclick: function () { ir(t[0]); } }, t[1], nums[t[0]] ? h('span', { class: 'n', 'aria-hidden': 'true', text: nums[t[0]] }) : null, nums[t[0]] ? h('span', { class: 'sr', text: ' (' + nums[t[0]] + ' pendientes)' }) : null));
    });
    var f = { hoy: vHoy, solicitudes: vSol, agenda: vAgenda, pacientes: vPac, recordatorios: vRec }[v];
    UI.vaciar(vista).appendChild(f(d));
    if (dentro) enfocar(k);
  }
  window.addEventListener('hashchange', render);
  window.addEventListener('storage', function () { if (abierto) pend = true; else render(); });
  $('reset').addEventListener('click', function () { confirmar('¿Restablecer los datos de ejemplo?', 'Se borran las solicitudes, citas y pacientes guardados en este navegador y vuelven los datos de ejemplo. No se puede deshacer.', 'Sí, restablecer', function () { R4.save(R4.sembrar(R4.vacio())); V.semana = R4.lunes(R4.hoy()); render(); UI.toast('Ejemplo restablecido', null, true); }); });
  render();
})();
