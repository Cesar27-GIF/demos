/* Panel de la clínica (demo). Las acciones pasan por act(): guarda, avisa "Hecho · Deshacer" y re-dibuja. */
(function () {
  'use strict';
  var S = window.VetStore, L = window.VetLogica;
  var VISTAS = [['hoy', 'Hoy'], ['solicitudes', 'Solicitudes'], ['agenda', 'Agenda'], ['pacientes', 'Pacientes'], ['recordatorios', 'Recordatorios']];
  var ICO = { pendiente: '○', confirmada: '◑', llego: '●', atendida: '✓', cancelada: '✕' };
  var app = document.getElementById('app'), toastEl = document.getElementById('toast');
  var d, vista = 'hoy', fechaAg = L.hoyISO(), selPac = null, q = '', tt = null, undoFn = null, ultimo = null;
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var hoy = function () { return L.hoyISO(); };
  var by = function (a, id) { return a.filter(function (x) { return x.id === id; })[0]; };
  var esEj = function (tel) { return /^555010/.test(tel); };

  function toast(msg, undo) {
    clearTimeout(tt); undoFn = undo || null;
    toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button">Deshacer</button>' : '');
    toastEl.classList.add('on');
    if (undo) toastEl.querySelector('button').onclick = hacerUndo;
    arma();
  }
  function arma() { clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on'); undoFn = null; }, 8000); }
  function hacerUndo() { var f = undoFn; toastEl.classList.remove('on'); undoFn = null; if (f) f(); }
  toastEl.addEventListener('mouseenter', function () { clearTimeout(tt); });
  toastEl.addEventListener('focusin', function () { clearTimeout(tt); });
  toastEl.addEventListener('mouseleave', arma);
  toastEl.addEventListener('focusout', arma);
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && undoFn && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); hacerUndo(); }
  });
  // act: relee los datos (otra pestaña pudo cambiarlos), aplica fn(x) y guarda; deshacer revierte solo los registros tocados
  function act(fn, msg) {
    d = S.load(); var antes = JSON.parse(JSON.stringify(d)), r = fn(d);
    if (r && r.ok === false) return r;
    var ch = L.diff(antes, d); S.save(d); render();
    toast('Hecho · ' + msg, function () { d = L.revertir(S.load(), ch); S.save(d); render(); toast('Deshecho'); enfocar(); });
    return r || { ok: true };
  }
  // foco: tras re-dibujar vuelve al botón equivalente; si ya no existe, a "Deshacer"; si no, al contenido
  function enfocar() {
    var el = null;
    if (ultimo) { var sel = '[data-a="' + ultimo.a + '"]'; ['id', 'v', 'p', 'm', 'n'].forEach(function (k) { if (ultimo[k] != null) sel += '[data-' + k + '="' + ultimo[k] + '"]'; }); el = app.querySelector(sel); }
    if (!el && toastEl.classList.contains('on')) el = toastEl.querySelector('button');
    (el || document.getElementById('vista')).focus();
  }
  function errorCampo(fm, r) {
    Array.prototype.forEach.call(fm.querySelectorAll('[aria-invalid]'), function (i) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); });
    Array.prototype.forEach.call(fm.querySelectorAll('.err'), function (e) { e.textContent = ''; });
    var msg = typeof r === 'string' ? r : r.msg, c = r.campo && fm.querySelector('[data-campo="' + r.campo + '"]');
    var er = (c && c.closest('.f').querySelector('.err')) || fm.querySelector('#e-gen');
    er.textContent = msg;
    if (c) { c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', er.id); c.focus(); }
  }
  function modal(titulo, html, ok, okTxt) {
    var dlg = document.createElement('dialog'); dlg.setAttribute('aria-labelledby', 'dlg-t');
    dlg.innerHTML = '<form novalidate><h2 id="dlg-t">' + esc(titulo) + '</h2>' + html + '<p class="err" id="e-gen" role="alert"></p><div class="acts" style="justify-content:flex-end"><button type="button" class="btn out" data-x>' + (ok ? 'Cancelar' : 'Cerrar') + '</button>' + (ok ? '<button class="btn">' + (okTxt || 'Guardar') + '</button>' : '') + '</div></form>';
    document.body.appendChild(dlg);
    var fm = dlg.firstChild;
    // cada campo (.f) tiene su mensaje de error propio, enlazado con aria-describedby
    Array.prototype.forEach.call(fm.querySelectorAll('.f'), function (f, i) { var p = document.createElement('p'); p.className = 'err'; p.id = 'e-' + i; p.setAttribute('role', 'alert'); f.appendChild(p); });
    dlg.addEventListener('close', function () { dlg.remove(); enfocar(); });
    fm.querySelector('[data-x]').onclick = function () { dlg.close(); };
    fm.onsubmit = function (e) { e.preventDefault(); if (!ok) return dlg.close(); var m = ok(fm); if (m) errorCampo(fm, m); else dlg.close(); };
    dlg.showModal(); var p = fm.querySelector('input,select'); if (p) p.focus();
    return dlg;
  }
  function horasOpts(fecha, sel, excluir) {
    var l = L.libres(d, fecha, hoy(), L.ahoraMin(), excluir);
    return l.length ? l.map(function (m) { return '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + L.hhmm(m) + '</option>'; }).join('') : '<option value="">Sin horas libres</option>';
  }
  function copiar(t, btn) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { btn.textContent = 'Copiado'; }, function () { btn.textContent = 'Selecciona el texto y copia'; });
    else btn.textContent = 'Selecciona el texto y copia';
  }
  // WhatsApp: teléfono real abre wa.me; de ejemplo solo vista previa + Copiar
  function wa(tel, texto, ej, alAbrir) {
    if (!ej) { window.open(L.waUrl(tel, texto), '_blank', 'noopener'); if (alAbrir) alAbrir(); return; }
    var dlg = modal('Vista previa del mensaje', '<p class="meta">Teléfono de ejemplo (' + esc(tel) + '): no se envía nada. Con un teléfono real se abre WhatsApp con este texto.</p><p class="prev">' + esc(texto) + '</p><button type="button" class="btn out" id="cp">Copiar</button>');
    dlg.querySelector('#cp').onclick = function () { copiar(texto, this); };
  }
  var est = function (e) { return '<span class="est ' + (e === 'cancelada' ? 'v' : e === 'llego' || e === 'confirmada' ? 's' : '') + '"><span aria-hidden="true">' + ICO[e] + '</span>' + L.ESTADOS[e] + '</span>'; };
  var leyenda = '<ul class="leyenda" aria-label="Leyenda de estados">' + Object.keys(L.ESTADOS).map(function (e) { return '<li>' + est(e) + '</li>'; }).join('') + '</ul>';
  var msgCita = function (c) { return 'Hola ' + c.dueno.split(' ')[0] + ', le escribe Mi angel vet. Cita de ' + c.mascota + ': ' + L.fmt(c.fecha) + ' a las ' + L.hhmm(c.ini) + '. Si necesita cambiarla, responda a este mensaje.'; };
  var msgSol = function (s) { return 'Hola ' + s.dueno.split(' ')[0] + ', le escribe Mi angel vet. Recibimos su solicitud de cita para ' + s.mascota + ' (' + L.fmt(s.fecha) + ', ' + L.hhmm(s.ini) + '). ¿Le confirmamos ese horario?'; };
  var opts = function (a) { return a.map(function (e) { return '<option>' + e + '</option>'; }).join(''); };

  /* ---------- vistas ---------- */
  function filaCita(c) {
    var sig = { pendiente: ['Confirmar', 'confirmada'], confirmada: ['Llegó', 'llego'], llego: ['Terminar consulta', 'atendida'] }[c.estado], vivo = c.estado === 'pendiente' || c.estado === 'confirmada';
    return '<li class="fila"><span class="hr">' + L.hhmm(c.ini) + '</span><div class="qu"><b>' + esc(c.mascota) + ' · ' + esc(c.especie) + '</b><span>' + esc(c.motivo) + ' · ' + esc(c.dueno) + '</span></div><div class="ac">' + est(c.estado) +
      (sig ? '<button class="btn sm" data-a="estado" data-id="' + c.id + '" data-v="' + sig[1] + '">' + sig[0] + '</button>' : '') +
      (vivo ? '<button class="btn out sm" data-a="wacita" data-id="' + c.id + '">Avisar por WhatsApp</button><button class="btn bad sm" data-a="estado" data-id="' + c.id + '" data-v="cancelada">Cancelar cita</button>' : '') + '</div></li>';
  }
  function vHoy() {
    var cs = d.citas.filter(function (c) { return c.fecha === hoy(); }).sort(function (a, b) { return a.ini - b.ini; });
    var vivas = cs.filter(function (c) { return c.estado !== 'atendida' && c.estado !== 'cancelada'; }).sort(function (a, b) { return (b.estado === 'llego') - (a.estado === 'llego') || a.ini - b.ini; });
    var ahora = vivas.slice(0, 3), resto = cs.filter(function (c) { return ahora.indexOf(c) < 0; });
    var nSol = d.sol.filter(function (s) { return s.estado === 'nueva'; }).length, n = function (k) { return cs.filter(function (c) { return c.estado === k; }).length; };
    return '<div class="vhead"><h1>Hoy · ' + esc(L.fmt(hoy())) + '</h1></div><ul class="mets"><li>' + cs.length + (cs.length === 1 ? ' cita hoy' : ' citas hoy') + '</li><li>' + n('pendiente') + ' por confirmar</li><li>' + n('llego') + ' en sala de espera</li><li>' + n('atendida') + ' atendidas</li><li><a href="#solicitudes">' + nSol + (nSol === 1 ? ' solicitud nueva' : ' solicitudes nuevas') + '</a></li></ul>' + leyenda +
      '<h2 class="sec">Ahora</h2>' + (ahora.length ? '<ul class="lista">' + ahora.map(filaCita).join('') + '</ul>' : '<p class="vacio">Nada pendiente por ahora · <a href="#agenda">Crear cita en la agenda</a></p>') +
      '<h2 class="sec">Resto del día</h2>' + (resto.length ? '<ul class="lista">' + resto.map(filaCita).join('') + '</ul>' : '<p class="vacio">Sin más citas hoy.</p>');
  }
  function vSol() {
    var ss = d.sol.filter(function (s) { return s.estado === 'nueva'; });
    return '<div class="vhead"><h1>Solicitudes de cita</h1><p>Llegan desde el sitio. Agéndalas en el horario pedido u otro libre.</p></div>' +
      (ss.length ? '<ul class="lista">' + ss.map(function (s) {
        return '<li class="fila"><span class="hr">' + esc(L.fmt(s.fecha)) + '<br>' + L.hhmm(s.ini) + '</span><div class="qu"><b>' + esc(s.mascota) + ' · ' + esc(s.especie) + (esEj(s.tel) ? ' <span class="ej">Ejemplo</span>' : '') + '</b><span>' + esc(s.motivo) + ' · ' + esc(s.dueno) + ' · ' + esc(s.tel) + '</span></div><div class="ac"><button class="btn sm" data-a="agendar" data-id="' + s.id + '">Agendar</button><button class="btn out sm" data-a="wasol" data-id="' + s.id + '">Responder por WhatsApp</button><button class="btn bad sm" data-a="descartar" data-id="' + s.id + '">Descartar</button></div></li>'; }).join('') + '</ul>'
        : '<p class="vacio">Sin solicitudes nuevas · Cuando alguien agende desde el sitio, aparece aquí.</p>');
  }
  function vAgenda() {
    var h = hoy(), rows = '';
    for (var m = L.ABRE; m + L.DUR <= L.CIERRA; m += L.DUR) {
      var c = L.choque(d, fechaAg, m), paso = fechaAg < h || (fechaAg === h && m <= L.ahoraMin());
      if (c && c.ini !== m) continue;
      rows += '<li class="fila' + (c ? '' : ' sub2') + '"><span class="hr">' + L.hhmm(m) + '</span><div class="qu">' + (c ? '<b>' + esc(c.mascota) + ' · ' + esc(c.especie) + '</b><span>' + esc(c.motivo) + ' · ' + esc(c.dueno) + '</span>' : '<span>Libre' + (paso ? ' (ya pasó)' : '') + '</span>') + '</div><div class="ac">' +
        (c ? est(c.estado) + (c.estado === 'atendida' ? '' : '<button class="btn out sm" data-a="mover" data-id="' + c.id + '">Mover</button><button class="btn bad sm" data-a="estado" data-id="' + c.id + '" data-v="cancelada">Cancelar cita</button>') : paso ? '' : '<button class="btn out sm" data-a="nueva" data-m="' + m + '">Agendar aquí</button>') + '</div></li>';
    }
    return '<div class="vhead"><h1>Agenda</h1><p>Ejemplo: una cita a la vez, de 30 min <span class="pend">por confirmar con la clínica</span> (la clínica define cuántas atiende). Horario de 9:00 a.m. a 8:00 p.m.; días por confirmar.</p></div>' +
      '<div class="bar-f"><button class="btn out" data-a="dia" data-n="-1">Día anterior</button><div class="f"><label for="ag-f">Día</label><input id="ag-f" type="date" value="' + fechaAg + '"></div><button class="btn out" data-a="dia" data-n="1">Día siguiente</button><button class="btn out" data-a="dia" data-n="0">Hoy</button></div>' +
      '<h2 class="sec">' + esc(L.fmt(fechaAg)) + '</h2>' + leyenda + '<ul class="lista">' + rows + '</ul>';
  }
  function carnet(p) {
    var h = hoy(), regs = p.reg.slice().sort(function (a, b) { return a.prox < b.prox ? -1 : 1; });
    return '<div class="card"><h2>' + esc(p.mascota) + ' · ' + esc(p.especie) + (p.ej ? ' <span class="ej">Ejemplo</span>' : '') + '</h2><p class="meta">Dueño: ' + esc(p.dueno) + ' · ' + esc(p.tel) + '</p>' +
      '<div class="acts" style="margin:12px 0"><button class="btn" data-a="aplicar" data-id="' + p.id + '">Aplicar vacuna o desparasitación</button></div>' +
      (regs.length ? '<table class="t"><thead><tr><th>Aplicación</th><th>Última</th><th>Próxima</th><th>Estado</th><th><span class="sr">Acción</span></th></tr></thead><tbody>' + regs.map(function (r) {
        var n = L.difDias(r.prox, h), e = n < 0 ? '<span class="est v"><span aria-hidden="true">!</span>Vencida hace ' + (-n) + ' d</span>' : n <= 7 ? '<span class="est s"><span aria-hidden="true">◑</span>Toca en ' + n + ' d</span>' : '<span class="est"><span aria-hidden="true">✓</span>Al corriente</span>';
        return '<tr><td data-l="Aplicación">' + esc(r.nombre) + '</td><td data-l="Última">' + L.fmtCorta(r.fecha) + '</td><td data-l="Próxima"><strong>' + L.fmtCorta(r.prox) + '</strong></td><td data-l="Estado">' + e + '</td><td><button class="btn out sm" data-a="prox" data-p="' + p.id + '" data-id="' + r.id + '">Editar próxima fecha</button></td></tr>'; }).join('') + '</tbody></table>'
        : '<p class="vacio">Sin registros · Aplica la primera vacuna o desparasitación.</p>') + '</div>';
  }
  function vPac() {
    var ps = d.pac.filter(function (p) { return (p.mascota + ' ' + p.dueno + ' ' + p.tel).toLowerCase().indexOf(q.toLowerCase()) >= 0; }), sel = by(d.pac, selPac);
    return '<div class="vhead"><h1>Pacientes</h1><p>Mascota, dueño y carnet de vacunas.</p></div><div class="bar-f"><div class="f"><label for="bq">Buscar por mascota, dueño o teléfono</label><input id="bq" type="search" value="' + esc(q) + '"></div><button class="btn" data-a="npac">Nuevo paciente</button></div>' +
      '<div class="pgrid"><ul class="lista pl" aria-label="Lista de pacientes">' + (ps.length ? ps.map(function (p) { return '<li><button data-a="selpac" data-id="' + p.id + '"' + (p.id === selPac ? ' aria-current="true"' : '') + '><b>' + esc(p.mascota) + '</b> · ' + esc(p.especie) + '<span>' + esc(p.dueno) + (p.ej ? ' · ejemplo' : '') + '</span></button></li>'; }).join('') : '<li class="vacio">Sin resultados · <button class="btn out sm" data-a="limpiar">Borrar búsqueda</button></li>') + '</ul>' +
      '<div>' + (sel ? carnet(sel) : '<p class="vacio">Elige un paciente para ver su carnet.</p>') + '</div></div>';
  }
  function vRec() {
    var rs = L.recordatorios(d, hoy(), 7);
    return '<div class="vhead"><h1>Recordatorios</h1><p>Vacunas y desparasitaciones vencidas o que vencen en los próximos 7 días.</p></div><ul class="mets"><li>' + rs.length + ' por avisar esta semana</li><li>' + rs.filter(function (r) { return r.faltan < 0; }).length + ' ya vencidas</li></ul>' +
      (rs.length ? '<ul class="lista">' + rs.map(function (x) {
        var cu = x.faltan < 0 ? 'Vencida hace ' + (-x.faltan) + ' d' : x.faltan === 0 ? 'Toca hoy' : 'Toca en ' + x.faltan + ' d';
        return '<li class="fila"><span class="hr">' + L.fmtCorta(x.reg.prox).replace(/ \d{4}$/, '') + '</span><div class="qu"><b>' + esc(x.pac.mascota) + ' · ' + esc(x.reg.nombre) + (x.pac.ej ? ' <span class="ej">Ejemplo</span>' : '') + '</b><span>' + esc(x.pac.dueno) + ' · ' + esc(x.pac.tel) + '</span></div><div class="ac"><span class="est ' + (x.faltan < 0 ? 'v' : 's') + '"><span aria-hidden="true">' + (x.faltan < 0 ? '!' : '◑') + '</span>' + cu + '</span>' + (x.avisado ? '<span class="est"><span aria-hidden="true">✓</span>Avisado</span>' : '') + '<button class="btn sm" data-a="recordar" data-p="' + x.pac.id + '" data-id="' + x.reg.id + '">' + (x.avisado ? 'Enviar de nuevo' : 'Enviar recordatorio') + '</button></div></li>'; }).join('') + '</ul>'
        : '<p class="vacio">Nada por avisar esta semana · Al aplicar una vacuna, su próxima fecha entra aquí cuando se acerque.</p>');
  }

  function render() {
    var nSol = d.sol.filter(function (s) { return s.estado === 'nueva'; }).length;
    var vw = { hoy: vHoy, solicitudes: vSol, agenda: vAgenda, pacientes: vPac, recordatorios: vRec }[vista]();
    var foco = document.activeElement && document.activeElement.id === 'bq';
    app.innerHTML = '<header class="top"><div class="wrap"><div class="hbar"><div class="brand">Panel de la clínica<small>Mi angel vet · demo</small></div><div class="acts" style="align-items:center"><span class="ej">Datos de ejemplo</span><a class="btn out sm" href="index.html">Ver sitio</a></div></div>' +
      '<nav class="tabs" aria-label="Secciones">' + VISTAS.map(function (v) { return '<a class="tab" href="#' + v[0] + '"' + (v[0] === vista ? ' aria-current="page"' : '') + '>' + v[1] + (v[0] === 'solicitudes' && nSol ? '<span class="bd" aria-label="' + nSol + ' nuevas">' + nSol + '</span>' : '') + '</a>'; }).join('') + '</nav></div></header>' +
      '<main id="vista" class="wrap" tabindex="-1">' + (d.ayuda ? '' : '<div class="ayuda"><h2>Cómo usar este panel</h2><ul><li>Cada cita muestra un botón con lo siguiente por hacer: Confirmar, Llegó, Terminar consulta.</li><li>Todo lo que hagas se puede deshacer durante 8 segundos.</li><li>Recordatorios muestra qué vacunas vencen esta semana.</li></ul><button class="btn sm" data-a="ayuda">Entendido</button></div>') + vw +
      '<p class="meta" style="margin-top:32px;border-top:1px solid var(--line);padding-top:12px">Demo: los datos viven en este navegador' + (S.persiste() ? '' : ' (solo esta pestaña; el navegador no guarda)') + '. <button class="btn out sm" data-a="reset">Restablecer datos de ejemplo</button></p></main>';
    if (foco) { var b = document.getElementById('bq'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
  }

  /* ---------- acciones ---------- */
  var A = {
    ayuda: function () { d.ayuda = true; S.save(d); render(); },
    reset: function () { if (!window.confirm('Se borran los cambios y vuelven los datos de ejemplo. ¿Continuar?')) return; d = L.sembrar({ v: 1, sembrado: false, ayuda: true, sol: [], citas: [], pac: [] }, hoy()); S.save(d); render(); toast('Datos de ejemplo restablecidos'); },
    estado: function (b) { var c = by(d.citas, b.dataset.id), v = b.dataset.v; if (v === 'cancelada' && !window.confirm('¿Cancelar la cita de ' + c.mascota + '? Podrás deshacerlo unos segundos.')) return; act(function (x) { L.estadoCita(x, c.id, v); }, v === 'cancelada' ? 'cita de ' + c.mascota + ' cancelada' : c.mascota + ': ' + L.ESTADOS[v].toLowerCase()); },
    wacita: function (b) { var c = by(d.citas, b.dataset.id); wa(c.tel, msgCita(c), esEj(c.tel)); },
    wasol: function (b) { var s = by(d.sol, b.dataset.id); wa(s.tel, msgSol(s), esEj(s.tel)); },
    descartar: function (b) { var s = by(d.sol, b.dataset.id); if (!window.confirm('¿Descartar la solicitud de ' + s.mascota + '? Podrás deshacerlo unos segundos.')) return; act(function (x) { L.descartar(x, s.id); }, 'solicitud de ' + s.mascota + ' descartada'); },
    agendar: function (b) {
      var s = by(d.sol, b.dataset.id), dlg = modal('Agendar a ' + s.mascota, '<div class="f"><label for="g-f">Día</label><input id="g-f" data-campo="fecha" type="date" min="' + hoy() + '" value="' + s.fecha + '"></div><div class="f"><label for="g-h">Hora libre</label><select id="g-h" data-campo="ini">' + horasOpts(s.fecha, s.ini) + '</select><small id="g-n"></small></div>', function (fm) {
        var r = act(function (x) { return L.agendar(x, Object.assign({}, s, { sol: s.id, fecha: fm.querySelector('#g-f').value, ini: fm.querySelector('#g-h').value }), hoy(), L.ahoraMin()); }, 'cita agendada para ' + s.mascota);
        return r.ok === false ? r : null;
      }, 'Agendar cita');
      var nota = function () { var f = dlg.querySelector('#g-f').value; dlg.querySelector('#g-h').innerHTML = horasOpts(f, s.ini); dlg.querySelector('#g-n').textContent = f === s.fecha && L.libres(d, f, hoy(), L.ahoraMin()).indexOf(s.ini) < 0 ? 'La hora que pidió ya no está libre.' : ''; };
      dlg.querySelector('#g-f').onchange = nota; nota();
    },
    nueva: function (b) {
      var m = +b.dataset.m;
      modal('Nueva cita · ' + L.fmt(fechaAg) + ', ' + L.hhmm(m), '<div class="f"><label for="n-m">Mascota</label><input id="n-m" data-campo="mascota" maxlength="40"></div><div class="f"><label for="n-e">Especie</label><select id="n-e" data-campo="especie">' + opts(L.ESPECIES) + '</select></div><div class="f"><label for="n-mo">Motivo</label><select id="n-mo" data-campo="motivo">' + opts(L.MOTIVOS) + '</select></div><div class="f"><label for="n-d">Dueño</label><input id="n-d" data-campo="dueno" maxlength="60"></div><div class="f"><label for="n-t">Teléfono (10 dígitos)</label><input id="n-t" data-campo="tel" type="tel" inputmode="tel"></div>', function (fm) {
        var g = function (i) { return fm.querySelector(i).value; };
        var r = act(function (x) { return L.agendar(x, { mascota: g('#n-m'), especie: g('#n-e'), motivo: g('#n-mo'), dueno: g('#n-d'), tel: g('#n-t'), fecha: fechaAg, ini: m }, hoy(), L.ahoraMin()); }, 'cita agendada');
        return r.ok === false ? r : null;
      }, 'Agendar cita');
    },
    mover: function (b) {
      var c = by(d.citas, b.dataset.id), dlg = modal('Mover cita de ' + c.mascota, '<div class="f"><label for="v-f">Día</label><input id="v-f" data-campo="fecha" type="date" min="' + hoy() + '" value="' + c.fecha + '"></div><div class="f"><label for="v-h">Hora libre</label><select id="v-h" data-campo="ini">' + horasOpts(c.fecha, c.ini, c.id) + '</select></div>', function (fm) {
        var r = act(function (x) { return L.mover(x, c.id, fm.querySelector('#v-f').value, +fm.querySelector('#v-h').value, hoy(), L.ahoraMin()); }, 'cita de ' + c.mascota + ' movida');
        return r.ok === false ? r : null;
      }, 'Mover');
      dlg.querySelector('#v-f').onchange = function () { dlg.querySelector('#v-h').innerHTML = horasOpts(this.value, c.ini, c.id); };
    },
    dia: function (b) { var n = +b.dataset.n; fechaAg = n === 0 ? hoy() : L.suma(fechaAg, n); render(); document.getElementById('vista').focus(); },
    selpac: function (b) { selPac = b.dataset.id; render(); },
    limpiar: function () { q = ''; render(); },
    npac: function () {
      modal('Nuevo paciente', '<div class="f"><label for="p-m">Mascota</label><input id="p-m" data-campo="mascota" maxlength="40"></div><div class="f"><label for="p-e">Especie</label><select id="p-e" data-campo="especie">' + opts(L.ESPECIES) + '</select></div><div class="f"><label for="p-d">Dueño</label><input id="p-d" data-campo="dueno" maxlength="60"></div><div class="f"><label for="p-t">Teléfono (10 dígitos)</label><input id="p-t" data-campo="tel" type="tel" inputmode="tel"></div>', function (fm) {
        var g = function (i) { return fm.querySelector(i).value; };
        var r = act(function (x) { var n = L.nuevoPaciente(x, { mascota: g('#p-m'), especie: g('#p-e'), dueno: g('#p-d'), tel: g('#p-t') }); if (n.ok) selPac = n.pac.id; return n; }, 'paciente guardado');
        if (r.existia) { toast('Ya estaba registrado'); }
        return r.ok === false ? r : null;
      }, 'Guardar paciente');
    },
    aplicar: function (b) {
      var p = by(d.pac, b.dataset.id), por = function (n) { return L.CAT.filter(function (c) { return c.n === n; })[0].dias; };
      var dlg = modal('Aplicar a ' + p.mascota, '<div class="f"><label for="a-n">Qué se aplicó</label><select id="a-n" data-campo="nombre">' + opts(L.CAT.map(function (c) { return c.n; })) + '</select></div><div class="f"><label for="a-f">Fecha de aplicación</label><input id="a-f" data-campo="fecha" type="date" max="' + hoy() + '" value="' + hoy() + '"></div><div class="f"><label for="a-d">Días hasta la próxima</label><input id="a-d" data-campo="dias" type="number" min="1" max="1100"><small id="a-p"></small></div>', function (fm) {
        var r = act(function (x) { return L.aplicarRegistro(x, p.id, fm.querySelector('#a-n').value, fm.querySelector('#a-f').value, hoy(), fm.querySelector('#a-d').value); }, 'carnet de ' + p.mascota + ' actualizado');
        return r.ok === false ? r : null;
      }, 'Guardar en el carnet');
      var calc = function () { var di = dlg.querySelector('#a-d'), f = dlg.querySelector('#a-f').value; if (f && +di.value > 0) dlg.querySelector('#a-p').textContent = 'Próxima fecha: ' + L.fmtCorta(L.suma(f, +di.value)) + '. Intervalo de ejemplo; la clínica decide el suyo.'; };
      dlg.querySelector('#a-n').oninput = function () { dlg.querySelector('#a-d').value = por(this.value); calc(); };
      dlg.querySelector('#a-f').oninput = calc; dlg.querySelector('#a-d').oninput = calc;
      dlg.querySelector('#a-d').value = por(dlg.querySelector('#a-n').value); calc();
    },
    prox: function (b) {
      var p = by(d.pac, b.dataset.p), r = by(p.reg, b.dataset.id);
      modal('Próxima ' + r.nombre.toLowerCase() + ' de ' + p.mascota, '<div class="f"><label for="x-f">Nueva fecha</label><input id="x-f" data-campo="fecha" type="date" min="' + r.fecha + '" value="' + r.prox + '"></div>', function (fm) {
        var rr = act(function (x) { return L.cambiarProx(x, p.id, r.id, fm.querySelector('#x-f').value); }, 'fecha actualizada'); return rr.ok === false ? rr : null;
      });
    },
    recordar: function (b) {
      var p = by(d.pac, b.dataset.p), r = by(p.reg, b.dataset.id), t = L.textoRecordatorio(p, r, hoy());
      wa(p.tel, t, p.ej, function () { act(function (x) { var pp = by(x.pac, p.id), rr = pp && by(pp.reg, r.id); if (rr) rr.aviso = hoy(); }, 'recordatorio de ' + p.mascota + ' abierto en WhatsApp (marcado como avisado)'); });
    }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b || !A[b.dataset.a]) return;
    if (b.tagName === 'A') e.preventDefault();
    ultimo = { a: b.dataset.a, id: b.dataset.id, v: b.dataset.v, p: b.dataset.p, m: b.dataset.m, n: b.dataset.n };
    A[b.dataset.a](b);
    if (!document.querySelector('dialog[open]')) enfocar();
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'bq') { q = e.target.value; render(); } });
  document.addEventListener('change', function (e) { if (e.target.id === 'ag-f' && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { fechaAg = e.target.value; render(); } });
  window.addEventListener('storage', function () { if (!document.querySelector('dialog')) { d = S.load(); render(); } });
  function ruta() { var h = location.hash.slice(1); vista = VISTAS.some(function (v) { return v[0] === h; }) ? h : 'hoy'; d = S.load(); render(); if (h) document.getElementById('vista').focus(); }
  window.addEventListener('hashchange', ruta);
  d = L.sembrar(S.load(), hoy()); S.save(d); ruta();
})();
