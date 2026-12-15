'use strict';

/* Panel de la barbería (tablet): Ahora, Agenda, Clientes, Resumen, cliente sin cita. */
(function () {
  const B = Barber, esc = B.safe, $ = id => document.getElementById(id);
  const V = { view: 'ahora', day: null, q: '', sel: null };
  const ROW = 46; // px por tramo de 15 min en la agenda (objetivo táctil mínimo)
  const VIEWS = ['ahora', 'agenda', 'clientes', 'resumen'];
  const sv = a => B.SERVICES[a.service];
  const bn = id => B.BARBERS[id].name;

  /* ---------- Ejecutar acciones con aviso y deshacer ---------- */
  function run(fn) {
    try { const r = B.act(fn); B.toast(r.result.msg, r.undo); }
    catch (e) { B.toast(e.message); }
    render();
  }
  const ACT = {
    arrive: (d, id) => { const r = B.arrive(d, id); r.msg = B.who(d, r.appt) + ' llegó'; return r; },
    start: (d, id) => { const r = B.startSvc(d, id); r.msg = B.who(d, r.appt) + ' en la silla de ' + B.BARBERS[r.appt.barber].short; return r; },
    finish: (d, id) => {
      const r = B.finish(d, id), n = B.who(d, r.appt);
      r.msg = r.reward ? n + ' terminó · corte gratis aplicado' : r.reached ? n + ' terminó · sello 10, el siguiente corte es gratis' : r.client && sv(r.appt).cut ? n + ' terminó · sello ' + r.client.stamps + ' de 10' : n + ' terminó';
      return r;
    },
    noshow: (d, id) => { const r = B.noShow(d, id); r.msg = B.who(d, r.appt) + ' marcado como no llegó'; return r; },
    cancel: (d, id) => { const r = B.cancelPanel(d, id); r.msg = 'Cita de ' + B.who(d, r.appt) + ' cancelada'; return r; }
  };
  const ASK = { cancel: 'Cancelar la cita de', noshow: 'Marcar como "No llegó" a' };
  function doAct(kind, id) {
    if (ASK[kind]) {
      const d = B.load(), a = B.getAppt(d, id);
      if (a && !window.confirm(ASK[kind] + ' ' + B.who(d, a) + ' (' + B.time(a.start) + ', ' + bn(a.barber) + ')? Podrás deshacerlo unos segundos.')) return;
    }
    run(d => ACT[kind](d, id));
  }

  /* ---------- Ahora ---------- */
  function barberCard(data, b) {
    const now = data.now.min, list = data.appts.filter(a => a.day === data.now.day && a.barber === b);
    const chair = list.find(a => a.status === 'inchair');
    const queue = list.filter(a => a.status === 'booked' || a.status === 'arrived').sort((x, y) => x.start - y.start);
    const next = queue[0];
    let seat;
    if (chair) {
      const from = chair.startedAt != null ? chair.startedAt : chair.start, pct = Math.max(4, Math.min(100, Math.round((now - from) / chair.dur * 100)));
      const over = now - (chair.start + chair.dur);
      seat = '<div class="seat live"><p class="seat-k">' + B.chip('inchair') + '</p><p class="seat-n">' + esc(B.who(data, chair)) + '</p>' +
        '<p class="seat-s">' + esc(sv(chair).name) + ' · ' + B.time(from) + ' a ' + B.time(chair.start + chair.dur) + (chair.walkin ? ' · sin cita' : '') + '</p>' +
        '<div class="bar" role="img" aria-label="Avance del servicio ' + pct + ' por ciento"><i style="width:' + pct + '%"></i></div>' +
        (over > 0 ? '<p class="seat-w">' + B.icon('alert') + 'Lleva ' + over + ' min de más</p>' : '') +
        '<button type="button" class="btn primary wide" data-do="finish" data-id="' + chair.id + '">' + B.icon('stop') + 'Terminar</button></div>';
    } else {
      seat = '<div class="seat free"><p class="seat-k"><span class="chip ok">' + B.icon('check') + 'Silla libre</span></p><p class="seat-s">Nadie en la silla ahora.</p></div>';
    }
    let nx = '';
    if (next) {
      const c = B.getClient(data, next.clientId), late = next.status === 'booked' && next.start < now ? now - next.start : 0;
      const btns = next.status === 'booked'
        ? '<button type="button" class="btn primary" data-do="arrive" data-id="' + next.id + '">' + B.icon('check') + 'Llegó</button>' + (late >= 15 ? '<button type="button" class="btn outline" data-do="noshow" data-id="' + next.id + '">' + B.icon('close') + 'No llegó</button>' : '')
        : '<button type="button" class="btn primary" data-do="start" data-id="' + next.id + '"' + (chair ? ' disabled aria-describedby="why-' + b + '"' : '') + '>' + B.icon('scissors') + 'Empezar</button>';
      nx = '<div class="next"><p class="k">Sigue</p><p class="seat-n">' + esc(B.who(data, next)) + '</p><p class="seat-s">' + B.time(next.start) + ' · ' + esc(sv(next).name) + (next.walkin ? ' · sin cita' : '') + '</p>' +
        '<p class="tags">' + B.chip(next.status, next.status === 'booked' && late ? 'Tarde ' + late + ' min' : null) + (c && c.stamps >= B.STAMPS && sv(next).cut ? '<span class="chip gift">' + B.icon('gift') + 'Corte gratis</span>' : '') + '</p>' +
        '<div class="actions">' + btns + '</div>' + (next.status === 'arrived' && chair ? '<p class="muted small" id="why-' + b + '">Termina el servicio actual para empezar.</p>' : '') + '</div>';
      const more = queue.slice(1, 3);
      if (more.length) nx += '<ul class="later" aria-label="Después"><li class="k">Después</li>' + more.map(a => '<li><b>' + B.time(a.start) + '</b> ' + esc(B.who(data, a)) + ' <span>' + esc(sv(a).name) + '</span></li>').join('') + '</ul>';
    } else nx = '<div class="next"><p class="k">Sigue</p><p class="seat-s">Sin más citas hoy.</p></div>';
    return '<article class="bcard" aria-labelledby="bc-' + b + '"><header><h3 id="bc-' + b + '">' + esc(bn(b)) + '</h3><span>' + esc(B.BARBERS[b].spec) + '</span></header>' + seat + nx + '</article>';
  }

  function viewAhora(data) {
    const s = B.summary(data, data.now.day);
    return '<div class="strip"><p><b>' + s.chair + '</b> en silla</p><p><b>' + s.waiting + '</b> en sala de espera</p><p><b>' + s.booked + '</b> con cita por llegar</p><p><b>' + s.done + '</b> terminados</p></div>' +
      '<div class="bgrid">' + B.BIDS.map(b => barberCard(data, b)).join('') + '</div>';
  }

  /* ---------- Agenda ---------- */
  function viewAgenda(data) {
    const day = V.day || data.now.day, slotsN = (B.CLOSE - B.OPEN) / B.STEP;
    const hours = Array.from({ length: (B.CLOSE - B.OPEN) / 60 }, (_, i) => '<span style="top:' + (i * 4 * ROW) + 'px">' + B.time(B.OPEN + i * 60) + '</span>').join('');
    const cols = B.BIDS.map(b => {
      const blocks = data.appts.filter(a => a.day === day && a.barber === b && a.status !== 'cancelled').map(a => {
        const top = (a.start - B.OPEN) / B.STEP * ROW, h = a.dur / B.STEP * ROW - 2, st = B.STATUS[a.status];
        return '<button type="button" class="blk s-' + a.status + '" style="top:' + top + 'px;height:' + h + 'px" data-open="' + a.id + '" aria-label="' + esc(B.time(a.start) + ' ' + B.who(data, a) + ', ' + sv(a).name + ', ' + st[2]) + '">' +
          '<b>' + B.time(a.start) + '</b> <span>' + esc(B.who(data, a)) + '</span>' + '<small>' + esc(sv(a).name) + ' · ' + esc(st[2]) + '</small></button>';
      }).join('');
      return '<div class="col"><div class="col-h">' + esc(B.BARBERS[b].name) + '</div><div class="col-b" style="height:' + slotsN * ROW + 'px;background-size:100% ' + 4 * ROW + 'px">' + blocks + '</div></div>';
    }).join('');
    const nowLine = day === data.now.day ? '<div class="nowline" style="top:' + ((data.now.min - B.OPEN) / B.STEP * ROW) + 'px"><span>' + B.time(data.now.min) + '</span></div>' : '';
    return '<div class="daynav"><button type="button" class="btn outline compact" data-nav="-1"' + (day <= data.now.day ? ' disabled' : '') + '>' + B.icon('left') + 'Día anterior</button>' +
      '<h2 class="day-t">' + esc(B.cap(B.dateText(day))) + (day === data.now.day ? ' · hoy' : '') + '</h2>' +
      '<button type="button" class="btn outline compact" data-nav="1"' + (day >= B.addDays(data.now.day, B.SPAN - 1) ? ' disabled' : '') + '>Día siguiente' + B.icon('right') + '</button></div>' +
      '<div class="agenda-scroll"><div class="agenda"><div class="axis" style="height:' + slotsN * ROW + 'px"><div class="col-h"></div>' + hours + '</div>' + cols + nowLine + '</div></div>' +
      '<p class="legend">' + ['booked', 'arrived', 'inchair', 'done', 'noshow'].map(k => B.chip(k)).join('') + '</p>';
  }

  /* ---------- Clientes ---------- */
  function clientHistory(data, c) {
    const ids = new Set(c.hist.map(h => h.id).filter(Boolean));
    return c.hist.concat(data.appts.filter(a => a.clientId === c.id && a.status === 'done' && !ids.has(a.id)).map(a => ({ id: a.id, day: a.day, service: a.service, barber: a.barber, paid: a.paid != null ? a.paid : sv(a).price })))
      .sort((x, y) => y.day.localeCompare(x.day));
  }
  function clientList(data) {
    const q = B.norm(V.q.trim());
    const qd = B.digits(V.q);
    const list = data.clients.filter(c => !q || B.norm(c.name).includes(q) || (qd && B.digits(c.phone).includes(qd))).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (!list.length) return '<p class="empty">' + B.icon('search') + 'Nadie coincide con esa búsqueda.</p>';
    return '<ul class="clist">' + list.map(c => '<li><button type="button" data-client="' + c.id + '" aria-pressed="' + (V.sel === c.id) + '"><b>' + esc(c.name) + '</b><span>' + esc(c.phone) + '</span>' +
      '<em class="' + (c.stamps >= B.STAMPS ? 'gift' : '') + '">' + (c.stamps >= B.STAMPS ? 'Corte gratis' : c.stamps + ' de ' + B.STAMPS + ' sellos') + '</em></button></li>').join('') + '</ul>';
  }
  function clientDetail(data) {
    const c = B.getClient(data, V.sel);
    if (!c) return '<p class="empty">' + B.icon('user') + 'Elige un cliente para ver su historial y sellos.</p>';
    const up = B.upcoming(data, c.id), hist = clientHistory(data, c);
    return '<h3>' + esc(c.name) + '</h3><p class="muted">' + esc(c.phone) + ' · DEMO</p>' + B.loyalty(c) +
      '<h4>Próximas citas</h4>' + (up.length ? '<ul class="plain">' + up.map(a => '<li>' + esc(B.cap(B.dateText(a.day, { weekday: 'short', month: 'short' }))) + ' ' + B.time(a.start) + ' · ' + esc(sv(a).name) + ' · ' + esc(B.BARBERS[a.barber].short) + '</li>').join('') + '</ul>' : '<p class="muted">Sin citas próximas.</p>') +
      '<h4>Historial</h4>' + (hist.length ? '<ul class="plain">' + hist.map(h => '<li>' + esc(B.dateText(h.day, { weekday: undefined, year: 'numeric', month: 'short' })) + ' · ' + esc(B.SERVICES[h.service].name) + ' · ' + esc(B.BARBERS[h.barber].short) + ' · ' + (h.paid === 0 ? 'Gratis' : B.money(h.paid)) + '</li>').join('') + '</ul>' : '<p class="muted">Sin visitas.</p>');
  }
  function viewClientes(data) {
    return '<div class="cl-wrap"><div><label for="q">Buscar cliente</label><input id="q" type="search" autocomplete="off" placeholder="Nombre o teléfono" value="' + esc(V.q) + '"><div id="cl-list">' + clientList(data) + '</div></div><div id="cl-detail" class="detail" aria-live="polite">' + clientDetail(data) + '</div></div>';
  }

  /* ---------- Resumen ---------- */
  function viewResumen(data) {
    const s = B.summary(data, data.now.day);
    const tile = (k, v, sub) => '<div class="tile"><span>' + k + '</span><b>' + v + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
    return '<div class="tiles">' + tile('Citas de hoy', s.total, s.walkin + ' sin cita') + tile('Terminados', s.done, s.chair + ' en silla ahora') + tile('Por atender', s.booked + s.waiting, s.waiting + ' ya llegaron') +
      tile('No llegaron', s.noshow, s.cancelled + ' canceladas') + tile('Ingreso de ejemplo', B.money(s.income), 'DEMO · cobrado') + tile('Por cobrar', B.money(s.expected), 'DEMO · pendiente') + '</div>' +
      '<h2 class="sec">Por barbero</h2><div class="per">' + s.per.map(p => { const pct = Math.min(100, Math.round(p.mins / s.capacity * 100));
        return '<div class="per-row"><b>' + esc(bn(p.id)) + '</b><span>' + p.done + ' terminados · ' + p.chair + ' en silla · ' + p.pending + ' por atender · ' + B.money(p.income) + '</span>' +
          '<div class="bar" role="img" aria-label="Agenda ocupada ' + pct + ' por ciento"><i style="width:' + pct + '%"></i></div><small>' + pct + ' % de la agenda del día ocupada</small></div>'; }).join('') + '</div>';
  }

  /* ---------- Dibujo ---------- */
  function render() {
    const data = B.load();
    B.keepFocus(() => {
      $('clock').textContent = B.time(data.now.min);
      document.querySelectorAll('#panel-nav a').forEach(a => { if (a.dataset.view === V.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      $('app').innerHTML = V.view === 'agenda' ? viewAgenda(data) : V.view === 'clientes' ? viewClientes(data) : V.view === 'resumen' ? viewResumen(data) : viewAhora(data);
    }, '#main');
  }
  function route() { const h = location.hash.slice(1); V.view = VIEWS.includes(h) ? h : 'ahora'; if (V.view !== 'agenda') V.day = null; render(); }

  /* ---------- Cita en diálogo ---------- */
  function openAppt(id) {
    const data = B.load(), a = B.getAppt(data, id);
    if (!a) return;
    const c = B.getClient(data, a.clientId), st = a.status;
    const b = (k, ic, label, cls) => '<button type="button" class="btn ' + (cls || 'outline') + '" data-do="' + k + '" data-id="' + a.id + '">' + B.icon(ic) + label + '</button>';
    const btns = st === 'booked' ? b('arrive', 'check', 'Llegó', 'primary') + b('noshow', 'close', 'No llegó') + b('cancel', 'minus', 'Cancelar cita')
      : st === 'arrived' ? b('start', 'scissors', 'Empezar', 'primary') + b('cancel', 'minus', 'Cancelar cita')
      : st === 'inchair' ? b('finish', 'stop', 'Terminar', 'primary') : '';
    $('appt-body').innerHTML = '<h2 id="appt-t">' + esc(B.who(data, a)) + '</h2><p class="tags">' + B.chip(st) + (a.walkin ? '<span class="chip muted">' + B.icon('plus') + 'Sin cita</span>' : '') + '</p>' +
      '<dl class="sum"><div><dt>Servicio</dt><dd>' + esc(sv(a).name) + ' · ' + sv(a).dur + ' min · ' + B.money(sv(a).price) + '</dd></div><div><dt>Barbero</dt><dd>' + esc(bn(a.barber)) + '</dd></div>' +
      '<div><dt>Hora</dt><dd>' + esc(B.cap(B.dateText(a.day, { weekday: 'short', month: 'short' }))) + ', ' + B.time(a.start) + ' a ' + B.time(B.endOf(data, a)) + '</dd></div>' +
      (c ? '<div><dt>Cliente</dt><dd>' + esc(c.phone) + ' · ' + (c.stamps >= B.STAMPS ? 'corte gratis disponible' : c.stamps + ' de ' + B.STAMPS + ' sellos') + '</dd></div>' : '') + '</dl>' +
      '<div class="actions">' + btns + '<button type="button" class="btn ghost-d" data-close>Cerrar</button></div>';
    $('dlg-appt').showModal();
  }

  /* ---------- Eventos ---------- */
  $('app').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.do) return doAct(t.dataset.do, t.dataset.id);
    if (t.dataset.open) return openAppt(t.dataset.open);
    if (t.dataset.nav) { V.day = B.addDays(V.day || B.load().now.day, Number(t.dataset.nav)); return render(); }
    if (t.dataset.client) { V.sel = t.dataset.client; return render(); }
  });
  $('app').addEventListener('input', e => {
    if (e.target.id !== 'q') return;
    V.q = e.target.value; const data = B.load(); $('cl-list').innerHTML = clientList(data);
  });
  $('dlg-appt').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.do) { $('dlg-appt').close(); doAct(t.dataset.do, t.dataset.id); } else if (t.hasAttribute('data-close')) $('dlg-appt').close();
  });
  $('adv').addEventListener('click', () => run(d => { const r = B.advance(d, 15); r.msg = 'Reloj DEMO: ' + B.time(r.now); return r; }));

  $('w-svc').innerHTML = B.SIDS.map(id => '<option value="' + id + '">' + esc(B.SERVICES[id].name + ' · ' + B.SERVICES[id].dur + ' min') + '</option>').join('');
  $('walk-open').addEventListener('click', () => { $('walk-err').textContent = ''; $('walk-form').reset(); $('dlg-walk').showModal(); });
  $('dlg-walk').addEventListener('click', e => { if (e.target.closest('[data-close]')) $('dlg-walk').close(); });
  $('walk-form').addEventListener('submit', e => {
    e.preventDefault();
    try {
      const r = B.act(d => {
        const x = B.walkIn(d, $('w-svc').value, $('w-name').value, $('w-phone').value);
        x.msg = B.who(d, x.appt) + ' pasa con ' + B.BARBERS[x.appt.barber].short + (x.wait > 0 ? ' en ' + x.wait + ' min' : ' ahora');
        return x;
      });
      $('dlg-walk').close(); B.toast(r.result.msg, r.undo); render();
    } catch (err) { $('walk-err').innerHTML = B.icon('alert') + esc(err.message); }
  });

  // Tarjeta de primer uso
  let seen = false; try { seen = localStorage.getItem('machine-barber-help') === '1'; } catch (e) { /* sin almacenamiento */ }
  $('help').hidden = seen;
  $('help-ok').addEventListener('click', () => { $('help').hidden = true; try { localStorage.setItem('machine-barber-help', '1'); } catch (e) { /* sin almacenamiento */ } $('main').focus(); });

  window.addEventListener('storage', e => { if (e.key === 'machine-barber-demo-v1') render(); });
  B.bindToast(render);
  B.hydrate();
  window.addEventListener('hashchange', route);
  route();
})();
