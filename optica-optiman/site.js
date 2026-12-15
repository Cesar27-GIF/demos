/* Sitio del cliente: consulta de pedido, examen en pasos, catálogo de ejemplo. */
(function () {
  'use strict';
  var S = window.OB, h = S.h, $ = function (i) { return document.getElementById(i); };
  function ico(n) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + n); s.appendChild(u); return s; }
  function limpia(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }

  /* ---------- ¿Ya están mis lentes? ---------- */
  var ICO = { recibido: 'box', laboratorio: 'lens', listo: 'bag', entregado: 'check' };
  var TXT = { recibido: 'Registramos tu pedido.', laboratorio: 'Tus lentes se están elaborando.', listo: 'Ya puedes pasar por ellos.', entregado: 'Pedido entregado.' };
  function campoErr(inp, err, msg) { err.textContent = msg || ''; if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  $('f-ped').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var fo = $('p-folio'), te = $('p-tel'), r = S.consultar(S.abrir(), fo.value, te.value), out = limpia($('res'));
    campoErr(fo, $('e-folio'), r.campo === 'folio' ? r.msg : ''); campoErr(te, $('e-tel'), r.campo === 'tel' ? r.msg : '');
    if (!r.ok) {
      if (r.campo === 'folio') fo.focus(); else if (r.campo === 'tel') te.focus();
      out.appendChild(h('div', r.campo ? { class: 'vacio' } : { class: 'aviso', role: 'alert' }, h('p', { text: r.campo ? 'Corrige el campo marcado y vuelve a consultar.' : r.msg })));
      if (!r.campo) out.appendChild(sucTel(null));
      return;
    }
    var p = r.pedido, s = S.SUC[p.suc], i = S.ESTADOS.indexOf(p.estado);
    out.appendChild(h('h3', { text: 'Pedido ' + p.folio + ' · ' + p.desc, style: 'font-size:1.375rem;margin-bottom:.75rem' }));
    out.appendChild(h('div', { class: 'prom' }, h('span', { text: 'Fecha prometida:' }), h('b', { text: S.fechaLarga(p.prometida) })));
    if (p.atrasado) out.appendChild(h('div', { class: 'aviso', role: 'alert' }, h('b', { text: 'Tu pedido va con ' + p.dias + (p.dias === 1 ? ' día' : ' días') + ' de retraso. ' }),
      'Lamentamos la molestia. Llama a la sucursal ' + s.nombre + ' para confirmar la nueva fecha: ', h('a', { href: 'tel:+52' + s.tel, text: s.telTxt }), '.'));
    else if (p.estado === 'listo') out.appendChild(h('div', { class: 'aviso ok' }, h('b', { text: 'Tus lentes ya están listos. ' }), 'Pasa por ellos a ' + s.dir + '.'));
    var ol = h('ol', { class: 'linea', 'aria-label': 'Línea de tu pedido' });
    S.ESTADOS.forEach(function (e, k) {
      var cls = k < i || (k === i && e === 'entregado') ? 'hecho' : k === i ? 'ahora' + (p.atrasado ? ' tarde' : '') : '';
      ol.appendChild(h('li', { class: cls, 'aria-current': k === i ? 'step' : null },
        h('span', { class: 'pt' }, ico(cls.indexOf('tarde') > -1 ? 'alert' : ICO[e])),
        h('span', { class: 'tx' }, h('b', { text: S.ETQ[e] + (k === i ? ' (ahora)' : cls === 'hecho' ? ' (completado)' : '') }), h('span', { text: k === i ? TXT[e] : '' }))));
    });
    out.appendChild(ol);
    out.appendChild(sucTel(s));
  });
  function sucTel(s) {
    var box = h('p', { class: 'nota' }, s ? 'Sucursal de tu pedido: ' + s.nombre + ' · ' : '¿Dudas? ');
    (s ? [s] : [S.SUC.a4, S.SUC.a2]).forEach(function (x, k) { if (k) box.appendChild(document.createTextNode(' · ')); box.appendChild(h('a', { href: 'tel:+52' + x.tel, text: (s ? '' : x.nombre + ' ') + x.telTxt })); });
    return box;
  }
  $('demo-fill').addEventListener('click', function () { $('p-folio').value = 'OB-1040'; $('p-tel').value = '555 012 3403'; $('f-ped').requestSubmit(); });

  /* ---------- examen de la vista (3 pasos) ---------- */
  var W = { paso: 1, suc: '', fecha: '', ini: null, nombre: '', tel: '', listo: false };
  var box = $('ex-box');
  function resumen() {
    var set = function (id, v, vac) { var e = $(id); e.textContent = v || vac; e.className = v ? '' : 'vac'; };
    set('rs-suc', W.suc ? S.SUC[W.suc].nombre : '', 'Sin elegir');
    set('rs-fh', W.ini != null ? S.fechaLarga(W.fecha) + ', ' + S.hhmm(W.ini) : '', 'Sin elegir');
    set('rs-cn', W.nombre ? W.nombre + (W.tel ? ' · ' + S.telTxt(S.tel(W.tel) || W.tel) : '') : '', 'Sin llenar');
  }
  function pasos() {
    return h('ol', { class: 'pasos', 'aria-label': 'Pasos' }, ['Sucursal', 'Día y hora', 'Tus datos'].map(function (t, i) {
      return h('li', { class: W.paso > i + 1 ? 'ok' : '', 'aria-current': W.paso === i + 1 ? 'step' : null }, h('b', { text: String(i + 1) }), t);
    }));
  }
  function ir(n) { W.paso = n; ex(true); }
  function ex(foco) {
    limpia(box); resumen();
    if (W.listo) return fin();
    var tit = ['', 'Elige la sucursal', 'Elige día y hora', 'Tus datos de contacto'][W.paso], hd = h('h3', { text: tit, tabindex: '-1' }), err = h('p', { class: 'err', role: 'alert' });
    box.appendChild(pasos()); box.appendChild(hd);
    if (W.paso === 1) {
      var o = h('div', { class: 'opts', style: 'margin-top:1rem' });
      Object.keys(S.SUC).forEach(function (k) {
        o.appendChild(h('button', { type: 'button', class: 'opt', 'aria-pressed': String(W.suc === k), onclick: function () { W.suc = k; W.ini = null; ex(); var b = box.querySelector('[aria-pressed="true"]'); if (b) b.focus(); } },
          h('b', { text: S.SUC[k].nombre }), h('span', { text: S.SUC[k].dir })));
      });
      box.appendChild(o); box.appendChild(err);
      box.appendChild(h('div', { class: 'nav-p' }, h('button', { class: 'btn azul', type: 'button', onclick: function () { if (!W.suc) { err.textContent = 'Elige una sucursal para continuar.'; return; } ir(2); } }, 'Continuar')));
    } else if (W.paso === 2) {
      var d = S.abrir(), min = S.hoy(), horas = h('div', { class: 'horas', role: 'group', 'aria-label': 'Horas disponibles' }), cnt = h('p', { class: 'nota', 'aria-live': 'polite', style: 'margin-top:.5rem' });
      if (!W.fecha) { W.fecha = S.sigLaboral(min); for (var n = 0; n < 14 && !S.libres(d, W.suc, W.fecha).length; n++) W.fecha = S.sigLaboral(S.suma(W.fecha, 1)); }
      var fe = h('input', { type: 'date', id: 'x-fecha', min: min, max: S.suma(min, S.MAXD), value: W.fecha, onchange: function () { W.fecha = fe.value; W.ini = null; pintar(); resumen(); } });
      function pintar() {
        limpia(horas); var l = S.libres(S.load(), W.suc, W.fecha);
        cnt.textContent = l.length ? l.length + ' horas libres ese día' : '';
        if (!l.length) horas.appendChild(h('p', { class: 'nota', text: 'No hay horas libres ese día (demo: lunes a sábado). Prueba otro día.' }));
        l.forEach(function (m) { horas.appendChild(h('button', { type: 'button', class: 'hora', 'aria-pressed': String(W.ini === m), onclick: function (e) { W.ini = m; Array.prototype.forEach.call(horas.children, function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); resumen(); } }, S.hhmm(m))); });
      }
      box.appendChild(h('label', { class: 'campo', style: 'margin-top:1rem' }, h('span', { text: 'Día' }), fe, h('small', { text: 'Sucursal ' + S.SUC[W.suc].nombre + ' · lunes a sábado (horario de la demo)' })));
      pintar(); box.appendChild(cnt); box.appendChild(horas); box.appendChild(err);
      box.appendChild(h('div', { class: 'nav-p' }, h('button', { class: 'btn out', type: 'button', onclick: function () { ir(1); } }, 'Atrás'),
        h('button', { class: 'btn azul', type: 'button', onclick: function () { if (W.ini == null) { err.textContent = 'Elige una hora de la lista para continuar.'; return; } ir(3); } }, 'Continuar')));
    } else {
      var no = h('input', { id: 'x-nom', maxlength: '80', autocomplete: 'name', value: W.nombre, 'aria-describedby': 'x-en' }), te = h('input', { id: 'x-tel', type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '222 123 4567', value: W.tel, 'aria-describedby': 'x-et' });
      var en = h('span', { class: 'err', id: 'x-en', 'aria-live': 'polite' }), et = h('span', { class: 'err', id: 'x-et', 'aria-live': 'polite' });
      [no, te].forEach(function (i) { i.addEventListener('input', function () { W.nombre = no.value; W.tel = te.value; resumen(); }); });
      var f = h('form', { class: 'cols', novalidate: true, style: 'margin-top:1rem', onsubmit: function (e) {
        e.preventDefault(); W.nombre = no.value; W.tel = te.value;
        var nOk = !!S.tel(W.tel), mOk = W.nombre.trim().length >= 2;
        campoErr(no, en, mOk ? '' : 'Escribe tu nombre completo.'); campoErr(te, et, nOk ? '' : 'El teléfono debe tener 10 dígitos, por ejemplo 222 123 4567.');
        if (!mOk) return no.focus(); if (!nOk) return te.focus();
        var d2 = S.abrir(), r = S.solicitar(d2, { suc: W.suc, fecha: W.fecha, ini: W.ini, nombre: W.nombre, tel: W.tel });
        if (!r.ok) { err.textContent = r.msg + ' Vuelve al paso 2.'; return; }
        S.save(d2); W.listo = true; ex(true);
      } },
        h('label', { class: 'campo' }, h('span', { text: 'Nombre completo' }), no, en), h('label', { class: 'campo' }, h('span', { text: 'Teléfono (10 dígitos)' }), te, et), err,
        h('div', { class: 'nav-p', style: 'margin-top:0' }, h('button', { class: 'btn out', type: 'button', onclick: function () { W.nombre = no.value; W.tel = te.value; ir(2); } }, 'Atrás'), h('button', { class: 'btn azul', type: 'submit' }, 'Enviar solicitud')));
      box.appendChild(f);
    }
    if (foco) hd.focus();
  }
  function fin() {
    var s = S.SUC[W.suc], hd = h('h3', { text: 'Solicitud enviada', tabindex: '-1' });
    box.appendChild(h('div', { class: 'fin' }, hd,
      h('p', { text: W.nombre + ', pediste examen de la vista el ' + S.fechaLarga(W.fecha) + ' a las ' + S.hhmm(W.ini) + ' en la sucursal ' + s.nombre + '.' }),
      h('p', { text: 'Qué sigue:', style: 'margin-top:.75rem;font-weight:600' }),
      h('ol', {}, h('li', { text: 'La óptica revisa su agenda y te llama o escribe al ' + S.telTxt(S.tel(W.tel)) + ' para confirmar.' }), h('li', { text: 'Si esa hora no se puede, te propone otra cercana.' }), h('li', { text: 'Tu hora no queda apartada hasta que te confirmen.' })),
      h('button', { class: 'btn out', type: 'button', onclick: function () { W = { paso: 1, suc: '', fecha: '', ini: null, nombre: '', tel: '', listo: false }; ex(true); } }, 'Pedir otra cita')));
    hd.focus();
  }
  ex();

  /* ---------- armazones de ejemplo (dibujos lineales, sin fotos) ---------- */
  var LENTE = {
    redondo: 'M34 55a36 36 0 1 0 72 0a36 36 0 1 0 -72 0z', rect: 'M34 38a12 12 0 0 1 12-12h50a12 12 0 0 1 12 12v32a14 14 0 0 1-14 14H48a14 14 0 0 1-14-14z',
    gato: 'M32 36q0-12 16-10l54 6q10 2 8 24q-4 28-36 28q-40 0-42-28z', aviador: 'M32 32q40-14 78 0q4 38-26 50q-42 6-52-50z', sport: 'M30 46a16 16 0 0 1 16-16h56a16 16 0 0 1 16 16v14a20 20 0 0 1-20 20H50a20 20 0 0 1-20-20z'
  };
  function marco(forma, trazo, sol, esc) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), a = (esc || 1);
    s.setAttribute('viewBox', '0 0 240 110'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Dibujo de armazón ' + forma);
    var g = '<g transform="translate(120 55) scale(' + a + ') translate(-120 -55)" fill="none" stroke="currentColor" stroke-width="' + trazo + '" stroke-linejoin="round" stroke-linecap="round">';
    var L = '<path d="' + LENTE[forma] + '"' + (sol ? ' fill="currentColor" fill-opacity=".22"' : '') + '/><path d="M34 44L8 36"/>';
    g += L + '<g transform="translate(240 0) scale(-1 1)">' + L + '</g><path d="M106 46q14-10 28 0"/></g>';
    s.innerHTML = g; return s;
  }
  var CAT = [
    ['Clásicos', 5, false, 1, [['redondo', 'Redondo'], ['rect', 'Rectangular'], ['gato', 'Ojo de gato']]],
    ['Metálicos finos', 2, false, 1, [['aviador', 'Aviador'], ['redondo', 'Redondo'], ['rect', 'Rectangular']]],
    ['Deportivos', 6, false, 1, [['sport', 'Envolvente'], ['sport', 'Ligero']]],
    ['Infantiles', 4, false, .8, [['redondo', 'Redondo'], ['rect', 'Rectangular']]],
    ['Para sol', 4, true, 1, [['aviador', 'Aviador'], ['gato', 'Ojo de gato'], ['sport', 'Deportivo']]]];
  var cat = 'Todos', fil = $('filtros'), rej = $('rejilla');
  function catalogo() {
    limpia(fil); limpia(rej);
    ['Todos'].concat(CAT.map(function (c) { return c[0]; })).forEach(function (n) {
      fil.appendChild(h('button', { type: 'button', class: 'fil', 'aria-pressed': String(cat === n), onclick: function () { cat = n; catalogo(); var b = fil.querySelector('[aria-pressed="true"]'); if (b) b.focus(); } }, n));
    });
    CAT.forEach(function (c) { if (cat !== 'Todos' && cat !== c[0]) return;
      c[4].forEach(function (m, i) { rej.appendChild(h('article', { class: 'arm' }, marco(m[0], c[1], c[2], c[3]), h('h3', { text: m[1] + ' · ejemplo ' + (i + 1) }), h('p', { class: 'm', text: c[0] }), h('p', { class: 'p', text: 'Precio en sucursal' }))); });
    });
  }
  catalogo();
})();
