/* Sitio del paciente: WhatsApp, esquema de zonas, reserva en 3 pasos y "Mi plan". Usa store.js (R4) y ui.js (UI). */
(function () {
  'use strict';
  var nombre1 = function (n) { return n.split(' ')[0]; }, WA = '522223520004', h = UI.h, $ = function (i) { return document.getElementById(i); };

  // WhatsApp con texto prellenado
  Array.prototype.forEach.call(document.querySelectorAll('[data-wa]'), function (a) { a.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(a.getAttribute('data-wa')); });

  /* ---------- esquema de zonas (SVG simple) ---------- */
  (function () {
    var svg = $('spine'), NS = 'http://www.w3.org/2000/svg';
    function s(tag, at, par) { var e = document.createElementNS(NS, tag); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); (par || svg).appendChild(e); return e; }
    function cx(y) { return 130 + 9 * Math.sin((y - 40) / 60); }
    function vert(par, y, w, ht) { s('rect', { class: 'v', x: (cx(y) - w / 2).toFixed(1), y: y, width: w, height: ht, rx: 3 }, par); }
    s('ellipse', { class: 'lin', cx: 130, cy: 30, rx: 21, ry: 25 });
    var g = {};
    ['Cuello', 'Hombro', 'Espalda'].forEach(function (z) { g[z] = s('g', { class: 'z', 'data-z': z }); });
    var y, i;
    for (i = 0; i < 7; i++) vert(g.Cuello, 62 + i * 12.5, 20, 9);
    for (i = 0; i < 12; i++) vert(g.Espalda, 150 + i * 12.4, 26 + i * .7, 10);
    for (i = 0; i < 5; i++) vert(g.Espalda, 308 + i * 18, 38, 13);
    s('path', { class: 'lin', d: 'M56 150 Q92 138 126 146 M134 146 Q168 138 204 150' }, g.Hombro);
    s('circle', { class: 'v', cx: 46, cy: 158, r: 14 }, g.Hombro); s('circle', { class: 'v', cx: 214, cy: 158, r: 14 }, g.Hombro);
    s('text', { x: 46, y: 130, 'text-anchor': 'middle' }, g.Hombro).textContent = 'Hombro';
    s('path', { class: 'lin', d: 'M146 98 H168' }, g.Cuello); s('text', { x: 172, y: 102 }, g.Cuello).textContent = 'Cuello';
    s('path', { class: 'lin', d: 'M156 262 H178' }, g.Espalda); s('text', { x: 182, y: 266 }, g.Espalda).textContent = 'Espalda';
    function marca(z, on) { g[z].classList.toggle('on', on); }
    Array.prototype.forEach.call($('zlist').querySelectorAll('li'), function (li) {
      var z = li.getAttribute('data-z');
      ['mouseenter', 'focusin'].forEach(function (e) { li.addEventListener(e, function () { marca(z, true); }); });
      ['mouseleave', 'focusout'].forEach(function (e) { li.addEventListener(e, function () { marca(z, false); }); });
    });
  })();

  /* ---------- reserva ---------- */
  var E = { paso: 1, zona: '', motivo: '', fecha: '', ini: null }, form = $('rf');
  function err(id, msg, campo) { $(id).textContent = msg || ''; if (campo) campo.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; }
  function pintaZonas() {
    UI.vaciar($('opZona'));
    R4.ZONAS.forEach(function (z) {
      $('opZona').appendChild(h('button', { type: 'button', class: 'op', 'aria-pressed': String(E.zona === z), onclick: function () { E.zona = z; err('eZona', ''); pintaZonas(); resumen(); } }, z));
    });
  }
  R4.MOTIVOS.forEach(function (m) { $('motivo').appendChild(h('option', { value: m }, m)); });
  $('motivo').addEventListener('change', function () { E.motivo = this.value; err('eMotivo', '', this); resumen(); });
  function dias() { var r = [], f = R4.sigHabil(R4.hoy()); for (var i = 0; i < 8; i++, f = R4.sigHabil(f)) r.push(f); return r; }
  function pintaDias() {
    UI.vaciar($('opDia'));
    dias().forEach(function (f) {
      var p = R4.fechaCorta(f).split(' ');
      $('opDia').appendChild(h('button', { type: 'button', class: 'op', 'aria-pressed': String(E.fecha === f), onclick: function () { E.fecha = f; E.ini = null; err('eDia', ''); pintaDias(); pintaHoras(); resumen(); } }, p[0], h('small', { text: p[1] + ' ' + p[2] })));
    });
  }
  function pintaHoras() {
    var box = UI.vaciar($('opHora'));
    if (!E.fecha) { box.appendChild(h('p', { class: 'hint', text: 'Primero elige un día.' })); return; }
    var l = R4.libres(R4.load(), E.fecha, R4.DUR.valoracion);
    if (!l.length) { box.appendChild(h('p', { class: 'hint', text: 'Sin horarios ese día. Elige otro día.' })); return; }
    l.forEach(function (m) { box.appendChild(h('button', { type: 'button', class: 'op', 'aria-pressed': String(E.ini === m), onclick: function () { E.ini = m; err('eHora', ''); pintaHoras(); resumen(); } }, R4.hhmm(m))); });
  }
  function resumen() {
    var p = [];
    if (E.zona) p.push(['Zona', E.zona]); if (E.motivo) p.push(['Motivo', E.motivo]);
    if (E.fecha) p.push(['Día', R4.fechaLarga(E.fecha)]); if (E.ini != null) p.push(['Hora', R4.hhmm(E.ini)]);
    var r = UI.vaciar($('resumen'));
    if (!p.length) return r.appendChild(document.createTextNode('Tu elección aparecerá aquí.'));
    p.forEach(function (x, i) { if (i) r.appendChild(document.createTextNode(' · ')); r.appendChild(h('span', { class: 'muted', text: x[0] + ': ' })); r.appendChild(h('b', { text: x[1] })); });
  }
  function ver(n) {
    E.paso = n;
    Array.prototype.forEach.call(form.querySelectorAll('[data-paso]'), function (p) { p.hidden = +p.getAttribute('data-paso') !== n; });
    $('pn').innerHTML = 'Paso <b>' + n + '</b> de 3';
    Array.prototype.forEach.call(form.querySelectorAll('.dot'), function (d, i) { d.classList.toggle('on', i < n); });
    $('atras').hidden = n === 1; $('sig').textContent = n === 3 ? 'Enviar solicitud' : 'Siguiente';
    if (n === 2) { pintaDias(); pintaHoras(); }
  }
  function foco(n) { var e = form.querySelector('[data-paso="' + n + '"] button, [data-paso="' + n + '"] input'); if (e) e.focus(); }
  var GRUPO = { zona: '#opZona button', fecha: '#opDia button', ini: '#opHora button' };
  function valida(n) {
    if (n === 1) { err('eZona', E.zona ? '' : 'Elige la zona que te molesta.'); err('eMotivo', E.motivo ? '' : 'Elige qué te trae.', $('motivo')); }
    if (n === 2) { err('eDia', E.fecha ? '' : 'Elige un día.'); err('eHora', E.ini != null ? '' : 'Elige una hora.'); }
    if (n === 3) {
      err('eNombre', $('nombre').value.trim().length >= 2 && !/[<>]/.test($('nombre').value) ? '' : 'Escribe tu nombre.', $('nombre'));
      err('eTel', R4.tel($('tel').value) ? '' : 'Escribe 10 dígitos, por ejemplo 222 123 4567.', $('tel'));
      err('eConsent', $('consent').checked ? '' : 'Marca la casilla para continuar.', $('consent'));
    }
    return !form.querySelector('[data-paso="' + n + '"] .err:not(:empty)');
  }
  // foco al primer error: control con aria-invalid o, en grupos de botones, el primer botón del grupo
  function focoError() {
    var p = form.querySelector('[data-paso="' + E.paso + '"] .err:not(:empty)'), e = p && p.previousElementSibling;
    if (e && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) e = e.querySelector('button, input') || e;
    if (e) e.focus();
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!valida(E.paso)) { focoError(); return; }
    if (E.paso < 3) { ver(E.paso + 1); foco(E.paso); return; }
    var d = R4.load(), r = R4.crearSolicitud(d, { nombre: $('nombre').value, tel: $('tel').value, zona: E.zona, motivo: E.motivo, nota: $('nota').value, fecha: E.fecha, ini: E.ini, consent: $('consent').checked });
    if (!r.ok) {   // horario tomado u otro problema: se enruta por r.campo
      if (r.campo === 'fecha' || r.campo === 'ini') { E.ini = null; ver(2); err(r.campo === 'fecha' ? 'eDia' : 'eHora', r.msg + ' Elige otra.'); pintaHoras(); focoError(); }
      else if (r.campo === 'zona' || r.campo === 'motivo') { ver(1); err(r.campo === 'zona' ? 'eZona' : 'eMotivo', r.msg, r.campo === 'motivo' ? $('motivo') : null); focoError(); }
      else { err({ nombre: 'eNombre', tel: 'eTel', consent: 'eConsent' }[r.campo] || 'eTel', r.msg, $({ nombre: 'nombre', tel: 'tel', consent: 'consent' }[r.campo] || 'tel')); focoError(); }
      return;
    }
    R4.save(d); fin(r.sol);
  });
  $('atras').addEventListener('click', function () { ver(E.paso - 1); foco(E.paso); });
  function fin(s) {
    var txt = 'Hola, soy ' + s.nombre + '. Pedí una valoración en el sitio para ' + s.zona + ': ' + R4.fechaLarga(s.fecha) + ' a las ' + R4.hhmm(s.ini) + '. Mi teléfono: ' + R4.telFmt(s.tel) + '.';
    form.hidden = true;
    var l = UI.vaciar($('listo')); l.hidden = false;
    l.appendChild(h('h3', { text: 'Solicitud enviada, ' + s.nombre.split(' ')[0] }));
    l.appendChild(h('p', { text: R4.fechaLarga(s.fecha) + ' a las ' + R4.hhmm(s.ini) + ' · ' + s.zona + '. Todavía no es una cita confirmada.' }));
    l.appendChild(h('p', { class: 'sm', style: 'font-weight:600;margin-bottom:0', text: 'Qué sigue' }));
    l.appendChild(h('ol', {}, h('li', { text: 'La clínica revisa tu solicitud.' }), h('li', { text: 'Te escribe por WhatsApp al ' + R4.telFmt(s.tel) + ' para confirmar el horario.' }), h('li', { text: 'Llegas a Torres Médicas 5, consultorio 3, primer piso.' })));
    l.appendChild(h('div', { class: 'cta', style: 'margin-top:18px' },
      h('a', { class: 'btn', href: 'https://wa.me/' + WA + '?text=' + encodeURIComponent(txt), target: '_blank', rel: 'noopener' }, 'Avisar por WhatsApp'),
      h('button', { type: 'button', class: 'btn ghost', onclick: nueva }, 'Hacer otra solicitud')));
    if (!R4.persiste()) l.insertBefore(h('p', { class: 'aviso mal', text: 'Modo privado: tu navegador no guarda datos; la solicitud se pierde al cerrar la pestaña.' }), l.firstChild);
    l.focus();
  }
  function nueva() {
    E = { paso: 1, zona: '', motivo: '', fecha: '', ini: null }; form.reset(); $('listo').hidden = true; form.hidden = false;
    $('motivo').value = ''; pintaZonas(); resumen(); ver(1); $('rf').scrollIntoView({ block: 'nearest' });
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-zona]'), function (b) {
    b.addEventListener('click', function () { if (form.hidden) nueva(); E.zona = b.getAttribute('data-zona'); ver(1); pintaZonas(); resumen(); $('reservar').scrollIntoView(); setTimeout(function () { $('motivo').focus({ preventScroll: true }); }, 350); });
  });
  pintaZonas(); ver(1);

  /* ---------- Mi plan ---------- */
  $('ejemplo').addEventListener('click', function () { $('ptel').value = '222 000 0001'; $('pf').requestSubmit(); });
  $('pf').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var out = UI.vaciar($('planOut')), inp = $('ptel'), t = R4.tel(inp.value);
    if (!t) { err('ePlan', 'Escribe 10 dígitos, por ejemplo 222 000 0001.', inp); inp.focus(); return; }
    err('ePlan', '', inp);
    var d = R4.load(), p = R4.porTel(d, t);
    if (!p) { out.appendChild(h('p', { class: 'aviso', text: 'No encontramos un plan con ese teléfono. Si ya eres paciente, escríbenos por WhatsApp y lo revisamos.' })); return; }
    var pl = R4.plan(d, p), px = R4.proxima(d, p), bar = h('div', { class: 'pasos-ses', role: 'img', 'aria-label': pl.hechas + ' de ' + pl.total + ' sesiones hechas' });
    for (var i = 0; i < pl.total; i++) bar.appendChild(h('i', { class: i < pl.hechas ? 'ok' : '' }));
    out.appendChild(h('div', { class: 'mock' },
      h('header', {}, h('h3', { text: nombre1(p.nombre) + ' · ' + p.zona }), h('span', { class: 'chip demo', text: 'Datos de ejemplo' })),
      h('p', { class: 'cuenta' }, String(pl.hechas), h('small', { text: ' de ' + pl.total + ' sesiones hechas · te ' + (pl.restantes === 1 ? 'falta 1' : pl.restantes ? 'faltan ' + pl.restantes : 'faltan 0') })),
      bar,
      h('p', { text: px ? 'Próxima cita: ' + R4.fechaLarga(px.fecha) + ' a las ' + R4.hhmm(px.ini) : 'Sin próxima cita agendada. Escríbenos por WhatsApp para agendarla.' }),
      h('h3', { style: 'font-size:1.05rem;margin:18px 0 4px', text: 'Ejercicios en casa' }),
      p.ejercicios.length ? h('ul', { class: 'lista-ej' }, p.ejercicios.map(function (e) { return h('li', {}, h('span', { text: e.n }), h('span', { text: e.r })); })) : h('p', { class: 'muted', text: 'Aún no tienes ejercicios asignados.' }),
      h('p', { class: 'sm muted', style: 'margin:12px 0 0', text: 'Tu fisioterapeuta ajusta estos ejercicios en tus sesiones.' })));
  });
})();
