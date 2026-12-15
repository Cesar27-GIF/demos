/* Sitio del dueño de mascota: agendar en 3 pasos y carnet por teléfono. */
(function () {
  'use strict';
  var S = window.VetStore, L = window.VetLogica;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var d = L.sembrar(S.load(), L.hoyISO()); S.save(d);

  var paso = 1, v = { mascota: '', especie: '', motivo: '', fecha: '', ini: null, dueno: '', tel: '' };
  var f = $('#f-cita');
  var radio = function (name, val, txt, sel) { return '<label class="opt"><input type="radio" name="' + name + '" value="' + esc(val) + '"' + (sel ? ' checked' : '') + '><span>' + txt + '</span></label>'; };
  $('#esp').innerHTML = L.ESPECIES.map(function (e) { return radio('especie', e, e); }).join('');
  $('#m-motivo').innerHTML += L.MOTIVOS.map(function (m) { return '<option>' + m + '</option>'; }).join('');

  function dias() {
    var h = L.hoyISO(), out = [];
    for (var i = 0; i < 8; i++) out.push(L.suma(h, i));
    $('#dias').innerHTML = out.map(function (x) { var p = L.fmt(x).split(' '); return radio('fecha', x, '<span>' + p[0] + '</span><b>' + p[1] + ' ' + p[2] + '</b>', v.fecha === x); }).join('');
  }
  function horas() {
    if (!v.fecha) { $('#horas').innerHTML = '<p class="meta">Primero elige un día.</p>'; return; }
    var libres = L.libres(S.load(), v.fecha, L.hoyISO(), L.ahoraMin());
    if (v.ini != null && libres.indexOf(v.ini) < 0) v.ini = null;
    $('#horas').innerHTML = libres.length ? libres.map(function (m) { return radio('ini', m, L.hhmm(m), v.ini === m); }).join('') : '<p class="meta">Sin horas libres ese día. Elige otro día o llama al 221 105 1600.</p>';
  }
  function resumen() {
    var row = function (t, x) { return '<dt>' + t + '</dt><dd' + (x ? '' : ' class="vacio"') + '>' + (x ? esc(x) : 'Por elegir') + '</dd>'; };
    $('#resumen').innerHTML = row('Mascota', v.mascota && (v.mascota + (v.especie ? ' · ' + v.especie : ''))) + row('Motivo', v.motivo) +
      row('Día y hora', v.fecha && v.ini != null ? L.fmt(v.fecha) + ', ' + L.hhmm(v.ini) : v.fecha ? L.fmt(v.fecha) : '') + row('Dueño', v.dueno) + row('Teléfono', v.tel);
  }
  function ver(foco) {
    Array.prototype.forEach.call(f.querySelectorAll('[data-paso]'), function (e) { e.hidden = +e.dataset.paso !== paso; });
    Array.prototype.forEach.call($('#stepper').children, function (li, i) { li.className = i + 1 < paso ? 'ok' : ''; if (i + 1 === paso) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    $('#paso-t').textContent = 'Paso ' + paso + ' de 3';
    $('#atras').hidden = paso === 1; $('#sig').textContent = paso === 3 ? 'Enviar solicitud' : 'Siguiente';
    limpiaErr(); if (paso === 2) { dias(); horas(); }
    resumen(); if (foco) $('#paso-t').focus();
  }
  function leer() {
    v.mascota = $('#m-nombre').value.trim(); v.motivo = $('#m-motivo').value; v.dueno = $('#d-nombre').value.trim(); v.tel = $('#d-tel').value.trim();
    var e = f.querySelector('input[name=especie]:checked'); v.especie = e ? e.value : '';
    var fe = f.querySelector('input[name=fecha]:checked'); v.fecha = fe ? fe.value : v.fecha;
    var h = f.querySelector('input[name=ini]:checked'); if (h) v.ini = +h.value;
  }
  // error junto al campo, enlazado con aria-describedby y aria-invalid
  function limpiaErr() { Array.prototype.forEach.call(f.querySelectorAll('[aria-invalid]'), function (i) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }); Array.prototype.forEach.call(f.querySelectorAll('.err'), function (p) { p.textContent = ''; }); }
  function error(m, el) {
    limpiaErr(); var g = el && el.closest('.f'), p = g && g.querySelector('.err');
    if (g && !p) { p = document.createElement('p'); p.className = 'err'; p.setAttribute('role', 'alert'); p.id = 'e-' + (el.name || el.id); g.appendChild(p); }
    (p || $('#err')).textContent = m;
    if (el) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', p.id); el.focus(); }
  }
  f.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); var antes = v.fecha; leer(); if (e.target.name === 'fecha' && v.fecha !== antes) { v.ini = null; horas(); } resumen(); });
  $('#atras').addEventListener('click', function () { leer(); paso--; ver(true); });
  f.addEventListener('submit', function (e) {
    e.preventDefault(); leer();
    if (paso === 1) {
      if (!v.mascota) return error('Escribe el nombre de tu mascota.', $('#m-nombre'));
      if (!v.especie) return error('Elige si es perro, gato u otra.', f.querySelector('input[name=especie]'));
      if (!v.motivo) return error('Elige el motivo de la visita.', $('#m-motivo'));
    } else if (paso === 2) {
      if (!v.fecha) return error('Elige un día.', f.querySelector('input[name=fecha]'));
      if (v.ini == null) return error('Elige una hora disponible.', f.querySelector('input[name=ini]'));
    } else {
      if (!v.dueno) return error('Escribe tu nombre.', $('#d-nombre'));
      if (!S.tel(v.tel)) return error('El teléfono debe tener 10 dígitos, por ejemplo 221 105 1600.', $('#d-tel'));
      d = S.load(); var r = L.solicitar(d, v, L.hoyISO(), L.ahoraMin());
      if (!r.ok) { if (/Choca|pasó/.test(r.msg)) { paso = 2; ver(true); return error(r.msg, f.querySelector('input[name=fecha]')); } return error(r.msg); }
      S.save(d); return listo(r.sol);
    }
    paso++; ver(true);
  });
  function listo(s) {
    f.hidden = true; $('.resumen').hidden = true;
    var ok = $('#ok'); ok.hidden = false;
    ok.innerHTML = '<h3>Solicitud enviada</h3><p><strong>' + esc(s.mascota) + '</strong> · ' + esc(L.fmt(s.fecha)) + ', ' + L.hhmm(s.ini) + ' · aún no es una cita confirmada.</p>' +
      '<p>Qué sigue: la clínica te confirma por WhatsApp o llamada al ' + esc(s.tel) + '. Si es urgente, llama al <a href="tel:+522211051600">221 105 1600</a>.</p>' +
      (S.persiste() ? '' : '<p class="meta">Tu navegador no guarda datos entre visitas; la demo funciona solo en esta pestaña.</p>') +
      '<button class="btn out" id="otra" type="button">Agendar otra mascota</button>';
    ok.focus(); $('#otra').addEventListener('click', function () { location.reload(); });
  }
  ver(false);

  // carnet por teléfono
  function est(f2, hoy) {
    var n = L.difDias(f2, hoy);
    if (n < 0) return '<span class="est v">Vencida hace ' + (-n) + ' d</span>';
    if (n <= 7) return '<span class="est s">Toca en ' + n + ' d</span>';
    return '<span class="est">Al corriente</span>';
  }
  $('#f-carnet').addEventListener('submit', function (e) {
    e.preventDefault(); var err = $('#c-err'), out = $('#carnet'), hoy = L.hoyISO();
    var ps = L.buscarPorTel(S.load(), $('#c-tel').value); out.innerHTML = '';
    if (!ps) { err.textContent = 'El teléfono debe tener 10 dígitos, por ejemplo 55 5010 0001.'; $('#c-tel').setAttribute('aria-invalid', 'true'); $('#c-tel').focus(); return; }
    if (!ps.length) { err.textContent = 'No encontramos mascotas con ese teléfono. Pide a la clínica que registre a tu mascota en tu próxima visita.'; return; }
    err.textContent = ''; $('#c-tel').removeAttribute('aria-invalid');
    out.innerHTML = ps.map(function (p) {
      var regs = p.reg.slice().sort(function (a, b) { return a.prox < b.prox ? -1 : 1; });
      return '<article class="card"><h3>' + esc(p.mascota) + ' · ' + esc(p.especie) + (p.ej ? ' <span class="ej">Ejemplo</span>' : '') + '</h3><p class="meta">Dueño: ' + esc(p.dueno.split(' ')[0]) + '</p>' +
        (regs.length ? '<table class="t"><thead><tr><th>Aplicación</th><th>Última</th><th>Próxima</th><th>Estado</th></tr></thead><tbody>' + regs.map(function (r) {
          return '<tr><td data-l="Aplicación">' + esc(r.nombre) + '</td><td data-l="Última">' + L.fmtCorta(r.fecha) + '</td><td data-l="Próxima"><strong>' + L.fmtCorta(r.prox) + '</strong></td><td data-l="Estado">' + est(r.prox, hoy) + '</td></tr>'; }).join('') + '</tbody></table>'
          : '<p class="vacio">Aún sin registros. La clínica los agrega en cada visita.</p>') + '</article>';
    }).join('');
  });
})();
