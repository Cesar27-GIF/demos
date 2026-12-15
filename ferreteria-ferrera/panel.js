'use strict';

/* Vista mostrador: Ahora, Pedidos, Inventario y Resumen del día. */
(function () {
  const F = window.Ferrera;
  const $ = s => document.querySelector(s);
  const VIEWS = ['ahora', 'pedidos', 'inventario', 'resumen'];
  const ui = { view: 'ahora', b: '', st: 'todos', oq: '', iq: '', alerts: false, cat: '' };
  const bName = b => F.BRANCHES[b].name;
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  const S = F.safe;

  function run(fn, msg) {
    try {
      const r = F.act(fn);
      F.toast(typeof msg === 'function' ? msg(r.result) : msg, r.undo);
      render();
    } catch (e) {
      if (!e.code) throw e;
      F.toast(e.message);
      render();
    }
  }

  /* ---------- Piezas de UI ---------- */
  function orderCard(o) {
    const items = o.items.map(i => { const p = F.getProduct(i.id); return '<li><span class="q">' + i.qty + ' ×</span> ' + S(p.name) + ' <span class="spec">' + S(p.spec) + '</span></li>'; }).join('');
    const seg = F.STATUSES.map(s => '<button type="button" data-act="status" data-id="' + o.id + '" data-st="' + s + '" aria-pressed="' + (o.status === s) + '">' + S(F.STATUS_LABEL[s]) + '</button>').join('');
    const nx = F.NEXT[o.status];
    return '<article class="order ' + o.status + '"><header><div><h3>' + S(o.id) + ' · ' + S(o.name) + '</h3><p class="meta">' + (o.kind === 'pickup' ? 'Apartado para recoger' : 'Cotización') + ' · ' + S(bName(o.branch)) + ' · ' + S(F.ago(o.at)) + (o.phone ? ' · Tel. ' + S(o.phone) : ' · Sin teléfono') + '</p></div>' + F.statusChip(o.status) + '</header>' +
      '<details><summary>' + S(plural(F.orderPieces(o), 'pieza', 'piezas')) + ' · ' + S(F.money(F.orderTotal(o))) + ' <span class="hint">DEMO · ver piezas</span></summary><ul class="items">' + items + '</ul></details>' +
      (o.note ? '<p class="note">' + F.icon('info') + S(o.note) + '</p>' : '') +
      '<div class="order-actions"><div class="segment" role="group" aria-label="Estado de ' + S(o.id) + '">' + seg + '</div>' +
      (nx ? '<button type="button" class="btn primary" data-act="status" data-id="' + o.id + '" data-st="' + nx[0] + '">' + F.icon('check') + S(nx[1]) + '</button>' : '') +
      (o.phone ? '<a class="btn" href="' + S(F.waTo(o.phone, F.replyText(o))) + '" target="_blank" rel="noopener">' + F.icon('message') + 'Responder por WhatsApp</a>' : '<button type="button" class="btn" disabled>' + F.icon('message') + 'Sin teléfono para WhatsApp</button>') + '</div></article>';
  }
  const empty = (ic, t) => '<p class="empty-line">' + F.icon(ic) + S(t) + '</p>';
  const head = (title, n, id) => '<div class="sec-head"><h2 id="' + id + '">' + S(title) + '</h2><span class="n-badge">' + n + '</span></div>';
  const inB = o => !ui.b || o.branch === ui.b;

  function lowRows(data, max) {
    const rows = F.lowList(data, ui.b).sort((a, c) => a.n - c.n);
    return { rows, html: rows.slice(0, max).map(r => '<li><div><strong>' + S(r.p.name) + '</strong> <span class="spec">' + S(r.p.spec) + '</span><p class="meta">' + S(bName(r.b)) + ' · mínimo ' + r.p.min + '</p></div>' + F.levelChip(r.lv, r.lv === 'out' ? 'Agotado' : 'Quedan ' + r.n) +
      '<button type="button" class="btn" data-act="adj" data-id="' + r.p.id + '" data-b="' + r.b + '" data-d="10">' + F.icon('plus') + 'Reponer 10</button></li>').join('') };
  }

  /* ---------- Vistas ---------- */
  function vAhora(data) {
    const sm = F.summary(data, ui.b);
    const quotes = data.orders.filter(o => inB(o) && o.status === 'cotizar');
    const pickups = data.orders.filter(o => inB(o) && (o.status === 'apartado' || o.status === 'listo')).sort((a, c) => (a.status === 'listo') - (c.status === 'listo') || a.at - c.at);
    const reqs = data.requests.filter(r => !r.done && (!ui.b || r.branch === ui.b));
    const low = lowRows(data, 5);
    const tile = (v, n, label, ic, warn) => '<a class="tile' + (warn && n ? ' hot' : '') + '" href="#' + v + '">' + F.icon(ic) + '<strong>' + n + '</strong><span>' + S(label) + '</span></a>';
    return '<div class="view-head"><h1>Ahora</h1><p>' + S(new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase())) + ' · ' + S(ui.b ? bName(ui.b) : 'Todas las sucursales') + '</p>' +
      '<button type="button" class="btn" data-act="simulate">' + F.icon('plus') + 'Simular cotización nueva</button></div>' +
      '<div class="tiles">' + tile('pedidos', sm.toQuote, 'Cotizaciones por atender', 'bell', true) + tile('pedidos', sm.toPickup, 'Apartados por recoger (' + sm.ready + ' listos)', 'box') + tile('ahora', sm.requests, 'Piezas pedidas por clientes', 'help') + tile('inventario', sm.low, 'Alertas de existencia', 'alert', true) + '</div>' +
      '<div class="cols"><div class="col">' +
      '<section aria-labelledby="h-q">' + head('Cotizaciones nuevas', quotes.length, 'h-q') + (quotes.length ? quotes.map(orderCard).join('') : empty('check', 'Sin cotizaciones por atender.')) + '</section>' +
      '<section aria-labelledby="h-p">' + head('Apartados por recoger', pickups.length, 'h-p') + (pickups.length ? pickups.map(orderCard).join('') : empty('check', 'Nada por recoger por ahora.')) + '</section></div>' +
      '<div class="col side"><section aria-labelledby="h-r">' + head('Pedidos de piezas', reqs.length, 'h-r') + (reqs.length ? '<ul class="plain">' + reqs.map(r => '<li><div><strong>' + S(r.name) + '</strong> <span class="meta">' + S(bName(r.branch)) + ' · ' + S(F.ago(r.at)) + '</span><p>' + S(r.text) + '</p></div><div class="row-actions"><a class="btn" href="' + S(F.waTo(r.phone, 'Hola ' + r.name + ', sobre la pieza que pediste en ' + F.BUSINESS.name + ': ')) + '" target="_blank" rel="noopener">' + F.icon('message') + 'Responder</a><button type="button" class="btn" data-act="resolve" data-id="' + r.id + '">' + F.icon('check') + 'Marcar atendido</button></div></li>').join('') + '</ul>' : empty('check', 'Sin pedidos de piezas.')) + '</section>' +
      '<section aria-labelledby="h-l">' + head('Existencia baja', low.rows.length, 'h-l') + (low.rows.length ? '<ul class="plain">' + low.html + '</ul>' + (low.rows.length > 5 ? '<p><a class="btn quiet" href="#inventario">Ver las ' + low.rows.length + ' alertas</a></p>' : '') : empty('check', 'Sin alertas de existencia.')) + '</section></div></div>';
  }

  function pList(data) {
    const all = data.orders.filter(inB);
    const q = F.norm(ui.oq);
    const list = all.filter(o => (ui.st === 'todos' || o.status === ui.st) && (!q || F.norm(o.id + ' ' + o.name).includes(q)));
    return '<p class="result-row" role="status">' + S(plural(list.length, 'pedido', 'pedidos')) + '</p><div class="order-list">' + (list.length ? list.map(orderCard).join('') : empty('search', 'No hay pedidos con ese filtro.')) + '</div>';
  }
  function vPedidos(data) {
    const all = data.orders.filter(inB);
    const cnt = s => s === 'todos' ? all.length : all.filter(o => o.status === s).length;
    const chips = ['todos'].concat(F.STATUSES).map(s => '<button type="button" class="tag" data-act="stfilter" data-st="' + s + '" aria-pressed="' + (ui.st === s) + '">' + S(s === 'todos' ? 'Todos' : F.STATUS_LABEL[s]) + ' <span class="n">' + cnt(s) + '</span></button>').join('');
    return '<div class="view-head"><h1>Pedidos</h1><p>' + S(ui.b ? bName(ui.b) : 'Todas las sucursales') + '</p></div>' +
      '<div class="toolbar"><div class="field search"><label for="oq">Buscar por folio o nombre</label><div class="input-wrap">' + F.icon('search') + '<input id="oq" type="search" autocomplete="off" maxlength="60" value="' + S(ui.oq) + '"></div></div></div>' +
      '<div class="cats" role="group" aria-label="Filtrar por estado">' + chips + '</div><div id="plist">' + pList(data) + '</div>';
  }

  function stockCell(data, p, b) {
    const phys = data.stock[p.id][b], res = F.reserved(data, p.id, b), lv = F.level(data, p.id, b);
    return '<div class="cell"><span class="b">' + S(bName(b)) + '</span><div class="stepper small" role="group" aria-label="Existencia de ' + S(p.name) + ' en ' + S(bName(b)) + '">' +
      '<button type="button" data-act="adj" data-id="' + p.id + '" data-b="' + b + '" data-d="-1" aria-label="Quitar una pieza en ' + S(bName(b)) + '">' + F.icon('minus') + '</button>' +
      '<input type="number" min="0" max="9999" inputmode="numeric" value="' + phys + '" data-act="set" data-id="' + p.id + '" data-b="' + b + '" aria-label="Existencia en ' + S(bName(b)) + '">' +
      '<button type="button" data-act="adj" data-id="' + p.id + '" data-b="' + b + '" data-d="1" aria-label="Agregar una pieza en ' + S(bName(b)) + '">' + F.icon('plus') + '</button></div>' +
      '<button type="button" class="btn quiet" data-act="adj" data-id="' + p.id + '" data-b="' + b + '" data-d="10">+10</button>' +
      F.levelChip(lv, lv === 'ok' ? 'Bien' : lv === 'low' ? 'Baja' : 'Agotado') + (res ? '<small>' + res + ' apartadas</small>' : '') + '</div>';
  }
  function iList(data) {
    const bs = ui.b ? [ui.b] : F.BIDS;
    let list = F.search(ui.iq, ui.cat || 'todos');
    if (ui.alerts) list = list.filter(p => bs.some(b => F.level(data, p.id, b) !== 'ok'));
    return '<p class="result-row" role="status">' + S(plural(list.length, 'producto', 'productos')) + (ui.iq ? ' · búsqueda: ' + S(ui.iq) : '') + '</p>' +
      '<div class="inv">' + (list.length ? list.map(p => '<article class="inv-row"><div class="inv-name"><span class="glyph">' + F.icon(p.cat) + '</span><div><h3>' + S(p.name) + '</h3><p class="spec">' + S(p.spec) + '</p><p class="sku">' + S(p.sku) + ' · mínimo ' + p.min + ' · ' + S(F.money(p.price)) + ' DEMO</p></div></div>' + bs.map(b => stockCell(data, p, b)).join('') + '</article>').join('') : empty('search', 'Sin productos con ese filtro.')) + '</div>';
  }
  function vInventario(data) {
    const opts = '<option value="">Todas las categorías</option>' + Object.keys(F.CATS).map(k => '<option value="' + k + '"' + (ui.cat === k ? ' selected' : '') + '>' + S(F.CATS[k]) + '</option>').join('');
    return '<div class="view-head"><h1>Inventario</h1><p>' + S(ui.b ? bName(ui.b) : 'Todas las sucursales') + ' · existencia física; las piezas apartadas se descuentan de lo disponible</p></div>' +
      '<div class="toolbar"><div class="field search"><label for="iq">Buscar producto, medida o uso</label><div class="input-wrap">' + F.icon('search') + '<input id="iq" type="search" autocomplete="off" maxlength="60" value="' + S(ui.iq) + '"></div></div>' +
      '<div class="field"><label for="icat">Categoría</label><select id="icat">' + opts + '</select></div>' +
      '<label class="check"><input type="checkbox" id="ialerts"' + (ui.alerts ? ' checked' : '') + '><span>Solo alertas</span></label></div><div id="ilist">' + iList(data) + '</div>';
  }

  function vResumen(data) {
    const sm = F.summary(data, ui.b), per = F.BIDS.map(b => [b, F.summary(data, b)]);
    const max = sm.top.length ? sm.top[0].qty : 1;
    const tile = (n, label) => '<div class="tile static"><strong>' + n + '</strong><span>' + S(label) + '</span></div>';
    return '<div class="view-head"><h1>Resumen del día</h1><p>' + S(ui.b ? bName(ui.b) : 'Todas las sucursales') + ' · datos de ejemplo</p></div>' +
      '<div class="tiles">' + tile(sm.received, 'Pedidos recibidos') + tile(sm.delivered, 'Entregados') + tile(F.money(sm.soldValue), 'Entregado (precios DEMO)') + tile(F.money(sm.openValue), 'En cotización o apartado (DEMO)') + '</div>' +
      '<div class="cols"><div class="col"><section aria-labelledby="h-t"><div class="sec-head"><h2 id="h-t">Lo más pedido hoy</h2></div>' +
      (sm.top.length ? '<ol class="bars">' + sm.top.map(t => '<li><span class="bar-label">' + S(t.p.name) + ' <span class="spec">' + S(t.p.spec) + '</span></span><span class="bar"><i style="width:' + Math.max(6, Math.round(t.qty / max * 100)) + '%"></i></span><strong>' + t.qty + '</strong></li>').join('') + '</ol>' : empty('info', 'Aún no hay pedidos.')) + '</section></div>' +
      '<div class="col side"><section aria-labelledby="h-b"><div class="sec-head"><h2 id="h-b">Por sucursal</h2></div><table class="table"><thead><tr><th scope="col">Sucursal</th><th scope="col">Pedidos</th><th scope="col">Por recoger</th><th scope="col">Alertas</th></tr></thead><tbody>' +
      per.map(([b, s]) => '<tr><th scope="row">' + S(bName(b)) + '</th><td>' + s.received + '</td><td>' + s.toPickup + '</td><td>' + s.low + '</td></tr>').join('') + '</tbody></table>' +
      '<p class="fine">Pedidos de piezas sin atender: ' + sm.requests + '.</p></section></div></div>';
  }

  /* ---------- Render ---------- */
  function render() {
    F.keepFocus(() => {
      const data = F.load();
      $('#view').innerHTML = { ahora: vAhora, pedidos: vPedidos, inventario: vInventario, resumen: vResumen }[ui.view](data);
      document.querySelectorAll('#panel-nav a').forEach(a => { if (a.dataset.view === ui.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      F.hydrate();
    }, '#main');
  }
  function route() {
    const v = location.hash.slice(1);
    ui.view = VIEWS.includes(v) ? v : ui.view;
    render();
    if (VIEWS.includes(v)) { document.title = 'Ferretería Ferrera · DEMO · ' + document.querySelector('#panel-nav [data-view="' + ui.view + '"]').textContent.trim(); }
  }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.tagName === 'INPUT') return;
    const act = b.dataset.act, id = b.dataset.id;
    if (act === 'status') {
      const st = b.dataset.st;
      run(d => F.setStatus(d, id, st), o => o.id + ': ' + F.STATUS_LABEL[st]);
    } else if (act === 'adj') {
      const p = F.getProduct(id), bb = b.dataset.b, dl = Number(b.dataset.d);
      run(d => { const before = d.stock[id][bb]; F.adjustStock(d, id, bb, 'add', dl); return before + ' → ' + d.stock[id][bb]; }, r => p.name + ' en ' + bName(bb) + ': ' + r);
    } else if (act === 'resolve') run(d => F.resolveRequest(d, id, true), 'Pedido de pieza atendido');
    else if (act === 'stfilter') { ui.st = b.dataset.st; render(); }
    else if (act === 'simulate') {
      const names = ['Obra Santa Cruz (DEMO)', 'Rosa Elena Vázquez (DEMO)', 'Plomería Hernández (DEMO)'], pick = [['p17', 6], ['p19', 4], ['p21', 2]], n = Date.now() % 3;
      run(d => F.createOrder(d, { kind: 'quote', name: names[n], phone: '', branch: ui.b || 'pue', items: n === 0 ? pick : n === 1 ? [['p42', 2], ['p40', 1]] : [['p25', 100], ['p26', 6]] }), o => 'Entró la cotización ' + o.id);
    } else if (act === 'reset') { if (!window.confirm('Se borran los pedidos y existencias de ejemplo de hoy y se vuelve a empezar. ¿Restablecer?')) return; F.reset(); F.toast('Datos de ejemplo restablecidos'); render(); }
    else if (act === 'dismiss-intro') { $('#intro').hidden = true; try { localStorage.setItem('ferrera-intro-panel', '1'); } catch (x) { /* sin almacenamiento */ } }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.act === 'set') {
      const p = F.getProduct(t.dataset.id), bb = t.dataset.b, v = t.value;
      run(d => { const before = d.stock[t.dataset.id][bb]; F.adjustStock(d, t.dataset.id, bb, 'set', v); return before + ' → ' + d.stock[t.dataset.id][bb]; }, r => p.name + ' en ' + bName(bb) + ': ' + r);
    } else if (t.id === 'b-filter') { ui.b = t.value; render(); }
    else if (t.id === 'icat') { ui.cat = t.value; render(); }
    else if (t.id === 'ialerts') { ui.alerts = t.checked; render(); }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'iq') { ui.iq = e.target.value.slice(0, 60); $('#ilist').innerHTML = iList(F.load()); F.hydrate(); }
    else if (e.target.id === 'oq') { ui.oq = e.target.value.slice(0, 60); $('#plist').innerHTML = pList(F.load()); F.hydrate(); }
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('storage', render);
  window.addEventListener('focus', render);

  /* ---------- Inicio ---------- */
  F.hydrate();
  F.bindToast(render);
  const pb = F.param('sucursal'), pv = F.param('vista');
  if (pb && F.has(F.BRANCHES, pb)) ui.b = pb;
  if (pv && VIEWS.includes(pv) && !location.hash) ui.view = pv;
  $('#b-filter').value = ui.b;
  let seen = false;
  try { seen = localStorage.getItem('ferrera-intro-panel') === '1'; } catch (x) { /* sin almacenamiento */ }
  $('#intro').hidden = seen;
  route();
})();
