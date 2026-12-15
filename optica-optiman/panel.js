/* Panel de la óptica: Hoy, Pedidos, Citas, Solicitudes. Todo cambio: aviso "Hecho · Deshacer" (8 s). */
(function () {
  'use strict';
  var S = window.OB, h = S.h, $ = function (i) { return document.getElementById(i); };
  var NS = 'http://www.w3.org/2000/svg';
  function ico(n) { var s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + n); s.appendChild(u); return s; }
  function limpia(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  var ICO = { recibido: 'box', laboratorio: 'lens', listo: 'bag', entregado: 'check' };
  var TABS = [['hoy', 'Hoy'], ['pedidos', 'Pedidos'], ['citas', 'Citas'], ['solicitudes', 'Solicitudes']];
  var V = { tab: 'hoy', suc: 'a4', fecha: S.hoy() };
  var vista = $('vista'), toastEl = $('toast'), dlg = $('dlg'), toastT = null, undoFn = null;

  function datos() { return S.abrir(); }
  function bd(e, txt) { return h('span', { class: 'bd ' + e }, ico(ICO[e] || 'alert'), txt || S.ETQ[e]); }
  function btn(t, cls, fn, extra) { return h('button', Object.assign({ type: 'button', class: 'btn ' + (cls || ''), onclick: fn }, extra || {}), t); }

  /* ---------- aviso con deshacer ---------- */
  function toast(msg, undo, plano) {
    clearTimeout(toastT); limpia(toastEl); undoFn = undo || null;
    toastEl.appendChild(h('span', { text: plano ? msg : 'Hecho · ' + msg }));
    if (undo) toastEl.appendChild(btn('Deshacer', 'sm', usarUndo));
    toastEl.classList.add('on'); arrancar();
  }
  function arrancar() { clearTimeout(toastT); if (!dlg.open) toastT = setTimeout(ocultar, 8000); } // pausa mientras hay un diálogo abierto
  function ocultar() { undoFn = null; toastEl.classList.remove('on'); setTimeout(function () { if (!toastEl.classList.contains('on')) limpia(toastEl); }, 250); }
  function usarUndo() { var f = undoFn; if (f) { ocultar(); f(); } }
  ['mouseenter', 'focusin'].forEach(function (e) { toastEl.addEventListener(e, function () { clearTimeout(toastT); }); });
  ['mouseleave', 'focusout'].forEach(function (e) { toastEl.addEventListener(e, function () { if (toastEl.classList.contains('on')) arrancar(); }); });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && undoFn && !dlg.open && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) { e.preventDefault(); usarUndo(); } });

  // ejecuta un cambio, lo guarda y ofrece deshacer. fn(d) devuelve {ok:false,msg} para abortar.
  function act(msg, fn) {
    var d = datos(), antes = S.clon(d), r = fn(d);
    if (r && r.ok === false) { toast(r.msg, null, true); return r; }
    var ch = S.cambios(antes, d); S.save(d); render(true);
    toast(msg, function () { var x = S.load(); S.revertir(x, ch); S.save(x); render(true); toast('Deshecho', null, true); });
    return r || { ok: true };
  }

  /* ---------- diálogos ---------- */
  function abrirDlg(titulo, cuerpo, acciones) {
    limpia(dlg);
    dlg.appendChild(h('div', { class: 'dl' }, h('h2', { id: 'dlg-t', text: titulo }), cuerpo, h('div', { class: 'acc' }, acciones)));
    clearTimeout(toastT); // el aviso Deshacer espera a que se cierre el diálogo
    if (!dlg.open) dlg.showModal();
    var p = dlg.querySelector('input,select,textarea,.btn'); if (p) p.focus();
  }
  function cerrarDlg() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () { if (toastEl.classList.contains('on')) arrancar(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) cerrarDlg(); });
  function confirmar(titulo, texto, si, fn) {
    abrirDlg(titulo, h('p', { text: texto }), [btn('No, volver', 'out', cerrarDlg), btn(si, 'peligro', function () { cerrarDlg(); fn(); })]);
  }
  function campo(label, input, ayuda) { return h('label', { class: 'campo' }, h('span', { text: label }), input, ayuda ? h('small', { text: ayuda }) : null); }
  function copiar(ta, st) {
    ta.focus(); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    if (!ok && navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { st.textContent = 'Mensaje copiado.'; }, function () { st.textContent = 'Selecciona el texto y copia con Ctrl+C.'; });
    else st.textContent = ok ? 'Mensaje copiado.' : 'Selecciona el texto y copia con Ctrl+C.';
  }

  // vista previa de WhatsApp: teléfonos de ejemplo no abren WhatsApp
  function dlgWa(titulo, p, msg, extra, acciones) {
    var ta = h('textarea', { readonly: true, rows: 6, 'aria-label': 'Mensaje de WhatsApp' }), st = h('p', { class: 'nota', 'aria-live': 'polite' }), url = p.demo ? null : S.waUrl(p.tel, msg);
    ta.value = msg;
    var cuerpo = h('div', { class: 'dl', style: 'padding:0' }, h('p', { class: 'nota', text: 'Para: ' + p.nombre + ' · ' + S.telTxt(p.tel) + (p.demo ? ' (teléfono de ejemplo: solo vista previa, no se envía nada)' : '') }), extra, ta, st);
    var acc = [btn('Copiar mensaje', 'out', function () { copiar(ta, st); })], a = null;
    if (url) { a = h('a', { class: 'btn azul', href: url, target: '_blank', rel: 'noopener' }, ico('wa'), 'Abrir WhatsApp'); acc.push(a); }
    abrirDlg(titulo, cuerpo, acc.concat(acciones || [], [btn('Cerrar', 'out', cerrarDlg)]));
    return function (m) { ta.value = m; if (a) a.setAttribute('href', S.waUrl(p.tel, m)); }; // el enlace siempre lleva el texto visible
  }
  function avisoListo(p) {
    dlgWa('Avisar: tus lentes están listos', p, S.msgListo(p), null, p.avisado ? [] : [btn('Ya avisé al cliente', 'azul', function () {
      cerrarDlg(); act('Aviso marcado como enviado (' + p.folio + ')', function (d) { d.ped.forEach(function (x) { if (x.id === p.id) x.avisado = true; }); }); })]);
  }
  function avisoRetraso(p) {
    var f = h('input', { type: 'date', min: S.hoy(), max: S.suma(S.hoy(), 120), value: S.sigLaboral(S.suma(S.hoy(), 3)) }), setMsg;
    var cuerpo = campo('Nueva fecha prometida', f, 'Hoy la fecha prometida vencida es ' + S.fechaLarga(p.prometida) + '.');
    setMsg = dlgWa('Avisar retraso (' + p.folio + ')', p, S.msgRetraso(p, f.value), cuerpo, [btn('Guardar nueva fecha', 'azul', function () {
      var r = S.reprogramar(S.load(), p.id, f.value); if (!r.ok) { toast(r.msg, null, true); return; }
      cerrarDlg(); act('Nueva fecha para ' + p.folio + ': ' + S.fechaCorta(f.value), function (d) { return S.reprogramar(d, p.id, f.value); }); })]);
    f.addEventListener('change', function () { if (f.value && f.value >= S.hoy()) setMsg(S.msgRetraso(p, f.value)); });
  }

  /* ---------- Pedidos ---------- */
  function dlgNuevoPedido() {
    var d = datos(), err = h('p', { class: 'err', role: 'alert' });
    var no = h('input', { autocomplete: 'off', required: true }), te = h('input', { type: 'tel', inputmode: 'tel', placeholder: '222 123 4567' }), de = h('input', { value: 'Lentes graduados', maxlength: 80 });
    var su = h('select', {}, Object.keys(S.SUC).map(function (k) { return h('option', { value: k, text: S.SUC[k].nombre }); }));
    var fe = h('input', { type: 'date', min: S.hoy(), max: S.suma(S.hoy(), 120), value: S.sigLaboral(S.suma(S.hoy(), 5)) }), fo = h('input', { placeholder: 'Se asigna solo' });
    var cuerpo = h('form', { class: 'cols', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var r = S.crearPedido(S.load(), { nombre: no.value, tel: te.value, suc: su.value, desc: de.value, prometida: fe.value, folio: fo.value });
      if (!r.ok) { err.textContent = r.msg; return; }
      cerrarDlg(); act('Pedido creado (' + r.pedido.folio + ')', function (x) { return S.crearPedido(x, { nombre: no.value, tel: te.value, suc: su.value, desc: de.value, prometida: fe.value, folio: fo.value }); });
    } }, campo('Nombre del cliente', no), campo('Teléfono (10 dígitos)', te, 'Con este teléfono el cliente consulta su pedido.'), campo('Qué es', de), campo('Sucursal donde se recoge', su), campo('Fecha prometida', fe, 'La que le dices al cliente.'), campo('Folio', fo, 'Déjalo vacío y se asigna el siguiente.'), err,
      h('button', { type: 'submit', class: 'sr', tabindex: '-1' }, 'Crear'));
    cuerpo.id = 'f-nuevo';
    abrirDlg('Nuevo pedido', cuerpo, [btn('Cancelar', 'out', cerrarDlg), btn('Crear pedido', 'azul', function () { cuerpo.requestSubmit(); })]);
  }
  function tarjetaPedido(p) {
    var tarde = S.atrasado(p), acc = h('div', { class: 'acc' });
    var sig = { recibido: ['Enviar a laboratorio', 'laboratorio'], laboratorio: ['Marcar listo y avisar', 'listo'], listo: ['Entregar al cliente', 'entregado'] }[p.estado];
    if (sig) acc.appendChild(btn(sig[0], p.estado === 'laboratorio' ? 'azul' : p.estado === 'listo' && !p.avisado ? 'out' : 'azul', function () {
      act(p.folio + ': ' + S.ETQ[sig[1]], function (d) { S.moverPedido(d, p.id, sig[1]); });
      if (sig[1] === 'listo') avisoListo(S.load().ped.filter(function (x) { return x.id === p.id; })[0]);
    }));
    if (p.estado === 'listo') acc.appendChild(btn(p.avisado ? 'Ver aviso enviado' : 'Avisar por WhatsApp', p.avisado ? 'out' : 'azul', function () { avisoListo(p); }));
    if (tarde) acc.appendChild(btn('Avisar retraso', 'peligro', function () { avisoRetraso(p); }));
    return h('article', { class: 'ped' + (tarde ? ' tarde' : ''), 'aria-label': 'Pedido ' + p.folio },
      h('div', { class: 'f' }, h('span', { text: p.folio }), tarde ? bd('atraso', 'Atrasado ' + S.diasAtraso(p) + (S.diasAtraso(p) === 1 ? ' día' : ' días')) : null),
      h('b', { text: p.nombre }), h('small', { text: p.desc + ' · ' + S.SUC[p.suc].nombre }),
      h('small', { text: (p.estado === 'entregado' ? 'Prometida: ' : 'Prometida para: ') + S.fechaCorta(p.prometida) + (p.estado === 'listo' ? (p.avisado ? ' · cliente avisado' : ' · falta avisar al cliente') : '') }), acc);
  }
  function vPedidos(d) {
    var o = h('div', {});
    o.appendChild(h('h1', { class: 'vt', tabindex: '-1', text: 'Pedidos' }));
    o.appendChild(h('div', { class: 'barra' }, btn('Nuevo pedido', 'azul', dlgNuevoPedido)));
    o.appendChild(h('div', { class: 'leyenda', 'aria-label': 'Leyenda de estados' }, 'Estados:', S.ESTADOS.map(function (e) { return bd(e); }), bd('atraso', 'Fecha prometida vencida')));
    var t = h('div', { class: 'tablero' });
    S.ESTADOS.forEach(function (e) {
      var l = d.ped.filter(function (p) { return p.estado === e; }).sort(function (a, b) { return a.prometida < b.prometida ? -1 : 1; });
      if (e === 'entregado') l = l.slice(0, 6);
      var c = h('section', { class: 'col', 'aria-label': S.ETQ[e] }, h('h3', {}, ico(ICO[e]), S.ETQ[e] + ' · ' + l.length));
      if (!l.length) c.appendChild(h('p', { class: 'nota', style: 'padding:.25rem' }, 'Sin pedidos aquí.'));
      l.forEach(function (p) { c.appendChild(tarjetaPedido(p)); }); t.appendChild(c);
    });
    o.appendChild(t); return o;
  }

  /* ---------- Citas ---------- */
  function dlgAgendar(suc, fecha, ini, sol) {
    var err = h('p', { class: 'err', role: 'alert' }), d = datos();
    var no = h('input', { autocomplete: 'off', value: sol ? sol.nombre : '' }), te = h('input', { type: 'tel', inputmode: 'tel', placeholder: '222 123 4567', value: sol ? S.telTxt(sol.tel) : '' });
    var su = h('select', {}, Object.keys(S.SUC).map(function (k) { return h('option', { value: k, text: S.SUC[k].nombre, selected: k === suc }); }));
    var fe = h('input', { type: 'date', min: S.hoy(), max: S.suma(S.hoy(), S.MAXD), value: fecha }), ho = h('select', { 'aria-describedby': 'ho-n' }), ok = btn('Agendar cita', 'azul', function () { f.requestSubmit(); }), hn = h('small', { id: 'ho-n', 'aria-live': 'polite' });
    function horas() {
      limpia(ho); var l = S.libres(S.load(), su.value, fe.value);
      if (!l.length) ho.appendChild(h('option', { value: '', text: 'Sin horas libres ese día' }));
      ok.disabled = !l.length; hn.textContent = l.length ? l.length + ' horas libres' : 'Elige otro día o sucursal.';
      l.forEach(function (m) { ho.appendChild(h('option', { value: m, text: S.hhmm(m), selected: m === ini })); });
    }
    su.addEventListener('change', horas); fe.addEventListener('change', horas); horas();
    var f = h('form', { class: 'cols', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var o = { suc: su.value, fecha: fe.value, ini: parseInt(ho.value, 10), nombre: no.value, tel: te.value, sol: sol ? sol.id : null };
      var r = S.agendar(JSON.parse(JSON.stringify(S.load())), o); if (!r.ok) { err.textContent = r.msg; return; }
      cerrarDlg(); act('Cita agendada: ' + S.fechaCorta(o.fecha) + ' ' + S.hhmm(o.ini), function (x) { return S.agendar(x, o); });
    } }, campo('Nombre del paciente', no), campo('Teléfono (10 dígitos)', te), campo('Sucursal', su), campo('Día', fe), campo('Hora (solo horas libres)', ho), hn, err, h('button', { type: 'submit', class: 'sr', tabindex: '-1' }, 'Agendar'));
    abrirDlg(sol ? 'Agendar solicitud de ' + sol.nombre : 'Agendar examen de la vista', f, [btn('Cancelar', 'out', cerrarDlg), ok]);
  }
  function filaCita(c, hora) {
    var cls = 'fila' + (c.estado === 'cancelada' ? ' cancelada' : ''), acc = [];
    if (c.estado === 'pendiente') {
      acc.push(btn('Llegó', 'azul sm', function () { act(c.nombre + ' llegó', function (d) { S.estadoCita(d, c.id, 'llego'); }); }));
      acc.push(btn('Cancelar cita', 'out sm', function () { confirmar('¿Cancelar la cita de ' + c.nombre + '?', S.fechaLarga(c.fecha) + ' a las ' + S.hhmm(c.ini) + '. La hora queda libre. Puedes deshacerlo 8 segundos.', 'Sí, cancelar', function () { act('Cita cancelada', function (d) { S.estadoCita(d, c.id, 'cancelada'); }); }); }));
    }
    var est = { pendiente: 'Por llegar', llego: 'Ya llegó', cancelada: 'Cancelada' }[c.estado];
    return h('li', { class: cls }, h('span', { class: 'hr', text: S.hhmm(c.ini) }), h('span', { class: 't' }, h('b', { text: c.nombre }), h('span', { text: S.telTxt(c.tel) + ' · ' + est + (hora ? ' · ' + S.SUC[c.suc].nombre : '') })), acc);
  }
  function vCitas(d) {
    var o = h('div', {}), ds = h('input', { type: 'date', value: V.fecha, min: S.hoy(), max: S.suma(S.hoy(), S.MAXD), onchange: function () { if (ds.value) { V.fecha = ds.value; render(true); } } });
    o.appendChild(h('h1', { class: 'vt', tabindex: '-1', text: 'Citas' }));
    o.appendChild(h('div', { class: 'barra' },
      h('div', { role: 'group', 'aria-label': 'Sucursal', style: 'display:flex;gap:.4rem;flex-wrap:wrap' }, Object.keys(S.SUC).map(function (k) { return h('button', { type: 'button', class: 'fil', 'aria-pressed': String(V.suc === k), onclick: function () { V.suc = k; render(true); } }, S.SUC[k].nombre); })),
      campo('Día', ds), btn('Día anterior', 'out', function () { var x = S.suma(V.fecha, -1); if (x >= S.hoy()) { V.fecha = x; render(true); } }), btn('Día siguiente', 'out', function () { V.fecha = S.suma(V.fecha, 1); render(true); })));
    o.appendChild(h('p', { class: 'nota', style: 'margin-bottom:.75rem', text: S.SUC[V.suc].nombre + ' · ' + S.fechaLarga(V.fecha) + ' · horario de la demo: 10:00 a 18:00, lunes a sábado. Las horas libres no chocan con otra cita.' }));
    var ul = h('ul', { class: 'lista' }), hay = {};
    d.citas.filter(function (c) { return c.suc === V.suc && c.fecha === V.fecha; }).forEach(function (c) { if (c.estado !== 'cancelada' || !hay[c.ini]) hay[c.ini] = c; });
    if (S.H.dias.indexOf(S.dow(V.fecha)) < 0) ul.appendChild(h('li', { class: 'vacio-p' }, 'Ese día no hay exámenes en la demo. Elige otro día.'));
    else for (var m = S.H.ini; m + S.H.paso <= S.H.fin; m += S.H.paso) (function (m) {
      var c = hay[m], ocupada = d.citas.some(function (x) { return x.suc === V.suc && x.fecha === V.fecha && x.estado !== 'cancelada' && x.ini === m; });
      if (c && c.estado !== 'cancelada') ul.appendChild(filaCita(c));
      else if (V.fecha === S.hoy() && m < S.ahoraMin()) return;
      else if (!ocupada) ul.appendChild(h('li', { class: 'fila libre' }, h('span', { class: 'hr', text: S.hhmm(m) }), h('span', { class: 't' }, h('span', { text: 'Libre' })), btn('Agendar', 'out sm', function () { dlgAgendar(V.suc, V.fecha, m); })));
    })(m);
    o.appendChild(ul); return o;
  }

  /* ---------- Solicitudes ---------- */
  function vSol(d) {
    var o = h('div', {}), nu = d.sol.filter(function (s) { return s.estado === 'nueva'; }), at = d.sol.filter(function (s) { return s.estado !== 'nueva'; });
    o.appendChild(h('h1', { class: 'vt', tabindex: '-1', text: 'Solicitudes del sitio' }));
    o.appendChild(h('p', { class: 'nota', style: 'margin-bottom:1rem', text: 'Personas que pidieron examen de la vista desde el sitio. Su hora no queda apartada hasta que la agendes.' }));
    var ul = h('ul', { class: 'lista' });
    if (!nu.length) ul.appendChild(h('li', { class: 'vacio-p' }, 'Sin solicitudes nuevas. Cuando alguien pida cita en el sitio, aparece aquí.', h('a', { class: 'btn out sm', href: 'index.html#examen' }, 'Probar desde el sitio')));
    nu.forEach(function (s) {
      ul.appendChild(h('li', { class: 'fila' }, h('span', { class: 't' }, h('b', { text: s.nombre }), h('span', { text: S.telTxt(s.tel) + ' · ' + S.SUC[s.suc].nombre + ' · ' + S.fechaCorta(s.fecha) + ' ' + S.hhmm(s.ini) })),
        btn('Agendar', 'azul sm', function () { dlgAgendar(s.suc, s.fecha, s.ini, s); }),
        btn('Descartar', 'out sm', function () { confirmar('¿Descartar la solicitud de ' + s.nombre + '?', 'Dejará de aparecer entre las nuevas. Puedes deshacerlo 8 segundos.', 'Sí, descartar', function () { act('Solicitud descartada', function (x) { S.estadoSol(x, s.id, 'descartada'); }); }); })));
    });
    o.appendChild(ul);
    if (at.length) { o.appendChild(h('h2', { text: 'Ya atendidas' })); var u2 = h('ul', { class: 'lista' }); at.slice(0, 8).forEach(function (s) { u2.appendChild(h('li', { class: 'fila cancelada' }, h('span', { class: 't' }, h('b', { text: s.nombre }), h('span', { text: S.fechaCorta(s.fecha) + ' ' + S.hhmm(s.ini) + ' · ' + (s.estado === 'agendada' ? 'Agendada' : 'Descartada') })))); }); o.appendChild(u2); }
    return o;
  }

  /* ---------- Hoy ---------- */
  function vHoy(d) {
    var o = h('div', {}), t = S.hoy(), ci = d.citas.filter(function (c) { return c.fecha === t && c.estado !== 'cancelada'; }).sort(function (a, b) { return a.ini - b.ini; });
    var pend = ci.filter(function (c) { return c.estado === 'pendiente'; }), listos = d.ped.filter(function (p) { return p.estado === 'listo' && !p.avisado; }), nu = d.sol.filter(function (s) { return s.estado === 'nueva'; });
    var lab = d.ped.filter(function (p) { return p.estado === 'laboratorio'; }).length, atr = S.atrasados(d).length;
    o.appendChild(h('h1', { class: 'vt', tabindex: '-1', text: 'Hoy · ' + S.fechaLarga(t) }));
    if (!d.ayuda) o.appendChild(h('section', { class: 'ayuda', 'aria-labelledby': 't-ay' }, h('h2', { id: 't-ay', text: 'Cómo usar este panel' }),
      h('ul', {}, h('li', { text: 'Cada pedido y cada cita muestra un botón con lo que sigue; púlsalo cuando lo hagas.' }), h('li', { text: 'Si un pedido pasa su fecha prometida, aparece en rojo arriba con el botón "Avisar retraso".' }), h('li', { text: 'Todo cambio se puede deshacer 8 segundos. Cancelar y descartar piden confirmación.' })),
      btn('Entendido', 'out', function () { act('Ayuda oculta', function (x) { x.ayuda = true; }); })));
    o.appendChild(h('ul', { class: 'metr' },
      h('li', {}, h('b', { text: String(ci.length) }), ci.length === 1 ? 'examen hoy' : 'exámenes hoy'),
      h('li', { class: atr ? 'rojo' : '' }, h('b', { text: String(atr) }), atr === 1 ? 'pedido atrasado' : 'pedidos atrasados'),
      h('li', {}, h('b', { text: String(listos.length) }), listos.length === 1 ? 'aviso de lentes listos por mandar' : 'avisos de lentes listos por mandar'),
      h('li', {}, h('b', { text: String(lab) }), lab === 1 ? 'pedido en laboratorio' : 'pedidos en laboratorio'),
      h('li', {}, h('b', { text: String(nu.length) }), nu.length === 1 ? 'solicitud nueva del sitio' : 'solicitudes nuevas del sitio')));
    o.appendChild(h('h2', { text: 'Ahora' }));
    var ul = h('ul', { class: 'lista' });
    pend.slice(0, 3).forEach(function (c) { ul.appendChild(filaCita(c, true)); });
    listos.forEach(function (p) { ul.appendChild(h('li', { class: 'fila' }, h('span', { class: 't' }, h('b', { text: p.folio + ' · ' + p.nombre }), h('span', { text: 'Lentes listos · falta avisar al cliente' })), btn('Avisar por WhatsApp', 'azul sm', function () { avisoListo(p); }))); });
    if (nu.length) ul.appendChild(h('li', { class: 'fila' }, h('span', { class: 't' }, h('b', { text: nu.length + (nu.length === 1 ? ' solicitud nueva' : ' solicitudes nuevas') }), h('span', { text: 'Sin agendar' })), btn('Revisar solicitudes', 'out sm', function () { ir('solicitudes'); })));
    if (!ul.children.length) ul.appendChild(h('li', { class: 'vacio-p' }, 'Nada pendiente por ahora.', btn('Nuevo pedido', 'out sm', dlgNuevoPedido)));
    o.appendChild(ul);
    o.appendChild(h('h2', { text: 'Exámenes de hoy' }));
    var u2 = h('ul', { class: 'lista' }); ci.forEach(function (c) { u2.appendChild(filaCita(c, true)); });
    if (!ci.length) u2.appendChild(h('li', { class: 'vacio-p' }, 'Sin exámenes hoy.', btn('Agendar uno', 'out sm', function () { V.fecha = t; ir('citas'); })));
    o.appendChild(u2); return o;
  }

  /* ---------- alerta de atrasados + estructura ---------- */
  function alerta(d) {
    var a = $('alerta'); limpia(a); var l = S.atrasados(d); if (!l.length) return;
    var ul = h('ul', {});
    l.slice(0, 4).forEach(function (p) {
      ul.appendChild(h('li', {}, h('span', { text: p.folio + ' · ' + p.nombre + ' · prometido para ' + S.fechaCorta(p.prometida) + ' (' + S.diasAtraso(p) + (S.diasAtraso(p) === 1 ? ' día' : ' días') + ' de atraso, ' + S.ETQ[p.estado].toLowerCase() + ')' }), btn('Avisar retraso', 'sm', function () { avisoRetraso(p); })));
    });
    a.appendChild(h('section', { class: 'al', role: 'region', 'aria-label': 'Pedidos atrasados' }, h('div', { class: 'al-in' }, h('h2', {}, ico('alert'), l.length + (l.length === 1 ? ' pedido atrasado: avisa al cliente' : ' pedidos atrasados: avisa a los clientes')), ul, l.length > 4 ? h('p', { text: 'Y ' + (l.length - 4) + ' más en Pedidos.' }) : null)));
  }
  function ir(t) { V.tab = t; location.hash = t; render(true); }
  function render(foco) {
    var d = datos(); alerta(d);
    var tabs = limpia($('tabs')), nu = d.sol.filter(function (s) { return s.estado === 'nueva'; }).length;
    TABS.forEach(function (t) { tabs.appendChild(h('button', { type: 'button', class: V.tab === t[0] ? 'on' : '', 'aria-current': V.tab === t[0] ? 'page' : null, onclick: function () { ir(t[0]); } }, t[1] + (t[0] === 'solicitudes' && nu ? ' · ' + nu + ' nuevas' : ''))); });
    limpia(vista).appendChild({ hoy: vHoy, pedidos: vPedidos, citas: vCitas, solicitudes: vSol }[V.tab](d));
    if (foco) { var t = vista.querySelector('.vt'); if (t && !dlg.open) t.focus({ preventScroll: true }); }
  }
  $('reset').addEventListener('click', function () {
    confirmar('¿Restablecer el ejemplo?', 'Se borran los pedidos, citas y solicitudes de este navegador y vuelven los datos de ejemplo. No se puede deshacer.', 'Sí, restablecer', function () { var d = S.sembrar(S.load()); S.save(d); render(true); toast('Ejemplo restablecido', null, true); });
  });
  window.addEventListener('storage', function (e) { if (e.key === S.KEY && !dlg.open) render(false); });
  var hsh = location.hash.slice(1); if (TABS.some(function (t) { return t[0] === hsh; })) V.tab = hsh;
  render(false);
})();
