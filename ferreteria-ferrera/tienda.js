'use strict';

/* Vista cliente: catálogo buscable, existencias por sucursal, carrito de cotización, WhatsApp, apartado y pedido de piezas. */
(function () {
  const F = window.Ferrera;
  const $ = s => document.querySelector(s);
  const ui = { q: '', cat: 'todos', only: false };
  let cart = F.loadCart();
  let opener = null;
  const wide = () => window.matchMedia && window.matchMedia('(min-width: 1040px)').matches;
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  const saveCart = () => F.saveCart(cart);
  const bName = b => F.BRANCHES[b].name;

  /* ---------- Catálogo ---------- */
  function renderCats() {
    const counts = {};
    F.search(ui.q, 'todos').forEach(p => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
    const total = Object.values(counts).reduce((s, n) => s + n, 0);
    const btn = (id, label, n) => '<button type="button" class="tag" data-act="cat" data-cat="' + id + '" aria-pressed="' + (ui.cat === id) + '"><span data-ico></span>' + F.safe(label) + ' <span class="n">' + n + '</span></button>';
    $('#cats').innerHTML = btn('todos', 'Todo', total) + Object.keys(F.CATS).map(k => btn(k, F.CATS[k], counts[k] || 0)).join('');
    $('#cats').querySelectorAll('[data-cat]').forEach(b => { const ic = b.querySelector('[data-ico]'); if (b.dataset.cat === 'todos') ic.remove(); else ic.outerHTML = F.icon(b.dataset.cat); });
  }

  function card(p, data) {
    const b = cart.branch, other = F.BIDS.find(x => x !== b);
    const a = F.available(data, p.id, b), lv = F.level(data, p.id, b), oa = F.available(data, p.id, other);
    const line = cart.items.find(i => i.id === p.id);
    const label = lv === 'out' ? 'Agotado' : lv === 'low' ? 'Quedan ' + a : a + ' disponibles';
    const buy = line
      ? '<div class="stepper" role="group" aria-label="Cantidad de ' + F.safe(p.name) + '"><button type="button" data-act="dec" data-id="' + p.id + '" aria-label="Quitar una pieza">' + F.icon('minus') + '</button>' +
        '<input type="number" min="0" max="999" inputmode="numeric" value="' + line.qty + '" data-act="qty" data-id="' + p.id + '" aria-label="Cantidad"><button type="button" data-act="inc" data-id="' + p.id + '" aria-label="Agregar una pieza">' + F.icon('plus') + '</button></div>'
      : '<button type="button" class="btn primary add" data-act="add" data-id="' + p.id + '">' + F.icon('plus') + 'Agregar a cotización</button>';
    return '<article class="card"><div class="card-top"><span class="glyph">' + F.icon(p.cat) + '</span><div><h3>' + F.safe(p.name) + '</h3><p class="spec">' + F.safe(p.spec) + '</p></div></div>' +
      '<p class="uses">Para: ' + F.safe(p.uses.split(', ').slice(0, 3).join(', ')) + '</p>' +
      '<p class="stock"><span class="b">' + bName(b) + '</span>' + F.levelChip(lv, label) + '</p>' +
      '<p class="other">' + bName(other) + ': ' + (oa ? oa + ' pzas' : 'agotado') + '</p>' +
      '<div class="buy"><p class="price"><strong>' + F.money(p.price) + '</strong><small>DEMO · por ' + F.safe(p.unit) + '</small></p>' + buy + '</div>' +
      '<p class="sku">' + F.safe(p.sku) + '</p></article>';
  }

  function renderGrid() {
    const data = F.load();
    let list = F.search(ui.q, ui.cat);
    if (ui.only) list = list.filter(p => F.available(data, p.id, cart.branch) > 0);
    $('#result-count').textContent = plural(list.length, 'producto', 'productos') + ' · existencias en ' + bName(cart.branch) + (ui.q ? ' · búsqueda: ' + ui.q : '');
    $('#grid').innerHTML = list.length ? list.map(p => card(p, data)).join('') :
      '<div class="empty"><span class="glyph">' + F.icon('search') + '</span><h3>Sin resultados' + (ui.q ? ' para "' + F.safe(ui.q) + '"' : '') + '</h3><p>Prueba con otra medida o uso' + (ui.only ? ', o quita "Solo con existencia"' : '') + '. Si no está en el catálogo, podemos buscarla.</p>' +
      '<button type="button" class="btn primary" data-act="ask">' + F.icon('help') + 'Pedir esta pieza</button></div>';
  }

  /* ---------- Carrito ---------- */
  function renderCart() {
    const data = F.load();
    const n = cart.items.reduce((s, i) => s + i.qty, 0);
    const total = cart.items.reduce((s, i) => s + i.qty * F.getProduct(i.id).price, 0);
    $('#cart-count').textContent = n;
    const bar = $('#cart-bar');
    bar.hidden = !n;
    $('#cart-bar-text').textContent = plural(n, 'pieza', 'piezas') + ' · ' + F.money(total);
    $('#cart-lines').innerHTML = cart.items.length ? cart.items.map(i => {
      const p = F.getProduct(i.id), av = F.available(data, i.id, cart.branch);
      return '<div class="line"><div class="line-main"><p class="line-name">' + F.safe(p.name) + '</p><p class="spec">' + F.safe(p.spec) + '</p>' +
        (i.qty > av ? '<p>' + F.chip('warn', 'alert', av ? 'Solo hay ' + av + ' en ' + bName(cart.branch) : 'Sin existencia en ' + bName(cart.branch) + ': solo cotiza') + '</p>' : '') + '</div>' +
        '<div class="line-side"><div class="stepper small" role="group" aria-label="Cantidad de ' + F.safe(p.name) + '"><button type="button" data-act="dec" data-id="' + p.id + '" data-in="cart" aria-label="Quitar una pieza">' + F.icon('minus') + '</button>' +
        '<input type="number" min="0" max="999" inputmode="numeric" value="' + i.qty + '" data-act="qty" data-id="' + p.id + '" data-in="cart" aria-label="Cantidad"><button type="button" data-act="inc" data-id="' + p.id + '" data-in="cart" aria-label="Agregar una pieza">' + F.icon('plus') + '</button></div>' +
        '<p class="line-total">' + F.money(i.qty * p.price) + '</p><button type="button" class="icon-btn" data-act="remove" data-id="' + p.id + '" aria-label="Quitar ' + F.safe(p.name) + '">' + F.icon('trash') + '</button></div></div>';
    }).join('') : '<p class="empty-cart">' + F.icon('cart') + 'Aún no hay piezas. Agrega productos del catálogo para cotizar.</p>';
    $('#cart-total').innerHTML = n ? '<span>Total de referencia · precios DEMO</span><strong>' + F.money(total) + '</strong>' : '';
    $('#cart-form').hidden = !n;
    $('#cart-branch').textContent = bName(cart.branch);
  }

  function render() { F.keepFocus(() => { renderCats(); renderGrid(); renderCart(); }, '#catalogo'); }

  function setQty(id, qty) {
    const prev = JSON.stringify(cart);
    qty = Math.min(999, Math.floor(Number(qty)) || 0);
    const i = cart.items.findIndex(x => x.id === id);
    if (i < 0 && qty > 0) cart.items.push({ id, qty });
    else if (i >= 0 && qty < 1) {
      cart.items.splice(i, 1);
      F.toast('Quitaste ' + F.getProduct(id).name, () => { cart = JSON.parse(prev); saveCart(); render(); return true; });
    } else if (i >= 0) cart.items[i].qty = qty;
    saveCart();
    render();
  }
  const qtyOf = id => (cart.items.find(i => i.id === id) || { qty: 0 }).qty;

  /* ---------- Hoja del carrito (móvil) ---------- */
  const BG = '.demo-bar, .site-head, [data-storage-notice], .hero, #intro, .catalog, .band, .places, .site-foot, #cart-bar';
  const setExpanded = v => document.querySelectorAll('[data-act="open-cart"]').forEach(b => b.setAttribute('aria-expanded', v));
  function openCart(from) {
    const a = $('#carrito');
    if (wide()) { a.scrollIntoView({ block: 'start' }); a.focus({ preventScroll: true }); return; }
    opener = from || document.activeElement;
    a.classList.add('open');
    a.setAttribute('role', 'dialog'); a.setAttribute('aria-modal', 'true');
    document.querySelectorAll(BG).forEach(e => { e.inert = true; });
    setExpanded('true');
    document.body.classList.add('lock');
    $('#cart-h').focus();
  }
  function closeCart() {
    const a = $('#carrito');
    a.classList.remove('open');
    a.removeAttribute('role'); a.removeAttribute('aria-modal');
    document.querySelectorAll(BG).forEach(e => { e.inert = false; });
    setExpanded('false');
    document.body.classList.remove('lock');
    if (opener && opener.isConnected && !opener.hidden) opener.focus();
    opener = null;
  }
  function trapTab(e) {
    const a = $('#carrito');
    if (e.key !== 'Tab' || !a.classList.contains('open')) return;
    const f = [...a.querySelectorAll('button, a[href], input, textarea, select, [tabindex="0"]')].filter(x => !x.disabled && x.offsetParent !== null);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === a || document.activeElement.id === 'cart-h')) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Envío ---------- */
  const fields = { name: 'f-name', phone: 'f-phone' };
  function readForm() {
    cart.name = F.clean($('#f-name').value, 60);
    cart.phone = F.phone10($('#f-phone').value);
    cart.note = F.clean($('#f-note').value, 200);
    saveCart();
  }
  function showError(box, msg, field) {
    $(box).textContent = msg;
    document.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
    if (field) { const el = document.getElementById(field); el.setAttribute('aria-invalid', 'true'); el.focus(); }
  }
  function submit(kind) {
    readForm();
    $('#form-error').textContent = '';
    let res;
    try {
      res = F.act(d => F.createOrder(d, { kind, name: cart.name, phone: cart.phone, note: cart.note, branch: cart.branch, items: cart.items }));
    } catch (e) {
      if (!e.code) throw e;
      showError('#form-error', e.message, fields[e.code]);
      return;
    }
    const o = res.result, url = F.wa(F.quoteText(o));
    cart.items = [];
    saveCart();
    if (kind === 'quote') window.open(url, '_blank', 'noopener');
    const done = $('#cart-done');
    done.innerHTML = '<div class="done">' + F.icon('done') + '<div><h3>' + (kind === 'quote' ? 'Cotización ' + F.safe(o.id) + ' lista' : 'Apartado ' + F.safe(o.id) + ' registrado') + '</h3>' +
      (kind === 'quote'
        ? '<p>Se abrió WhatsApp con el mensaje. Si no se abrió, usa el botón. Mostrador la verá en su panel.</p><p><a class="btn primary wa" href="' + F.safe(url) + '" target="_blank" rel="noopener">' + F.icon('message') + 'Abrir WhatsApp</a></p><pre class="msg">' + F.safe(F.quoteText(o)) + '</pre>'
        : '<p>Aparta ' + F.safe(plural(F.orderPieces(o), 'pieza', 'piezas')) + ' en ' + F.safe(bName(o.branch)) + ' por ' + F.safe(F.money(F.orderTotal(o))) + ' (precio DEMO). Te avisamos al ' + F.safe(o.phone) + ' cuando esté listo. Dirección de la sucursal: por confirmar.</p>') +
      '<p><button type="button" class="btn" data-act="again">' + F.icon('plus') + 'Nueva cotización</button></p></div></div>';
    $('#cart-body').hidden = true;
    done.hidden = false;
    render();
    $('#cart-h').focus();
  }

  function sendRequest() {
    $('#req-error').textContent = '';
    $('#req-ok').textContent = '';
    try {
      const r = F.act(d => F.addRequest(d, { text: $('#r-text').value, name: $('#r-name').value, phone: $('#r-phone').value, branch: cart.branch })).result;
      $('#r-text').value = '';
      $('#req-ok').innerHTML = F.icon('check') + 'Pedido ' + F.safe(r.id) + ' enviado. El mostrador lo revisa y te contesta por teléfono.';
    } catch (e) {
      if (!e.code) throw e;
      showError('#req-error', e.message, { text: 'r-text', name: 'r-name', phone: 'r-phone' }[e.code]);
    }
  }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.tagName === 'INPUT') return;
    const act = b.dataset.act, id = b.dataset.id;
    if (act === 'add') { setQty(id, 1); const t = document.querySelector('#grid [data-act="inc"][data-id="' + id + '"]'); if (t) t.focus(); }
    else if (act === 'inc') setQty(id, qtyOf(id) + 1);
    else if (act === 'dec' || act === 'remove') {
      setQty(id, act === 'dec' ? qtyOf(id) - 1 : 0);
      if (!qtyOf(id)) { const t = document.querySelector((b.dataset.in === 'cart' ? '#cart-lines [data-act="remove"]' : '#grid [data-act="add"][data-id="' + id + '"]')) || $('#cart-h'); t.focus(); }
    }
    else if (act === 'cat') { ui.cat = b.dataset.cat; render(); }
    else if (act === 'term') { ui.q = b.dataset.q; $('#q').value = ui.q; ui.cat = 'todos'; render(); $('#catalogo').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    else if (act === 'focus-search') setTimeout(() => $('#q').focus(), 0);
    else if (act === 'open-cart') openCart(b);
    else if (act === 'close-cart') closeCart();
    else if (act === 'quote' || act === 'pickup') submit(act);
    else if (act === 'request') sendRequest();
    else if (act === 'again') { $('#cart-done').hidden = true; $('#cart-body').hidden = false; render(); closeCart(); $('#q').focus(); }
    else if (act === 'ask') { $('#r-text').value = ui.q; $('#pidelo').scrollIntoView(); $('#r-text').focus(); }
    else if (act === 'dismiss-intro') { $('#intro').hidden = true; try { localStorage.setItem('ferrera-intro', '1'); } catch (x) { /* sin almacenamiento */ } $('#q').focus(); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.act === 'qty') { setQty(t.dataset.id, t.value); return; }
    if (t.name === 'branch') { cart.branch = t.value; saveCart(); render(); }
    if (t.id === 'only-stock') { ui.only = t.checked; render(); }
  });
  $('#q').addEventListener('input', e => { ui.q = e.target.value.slice(0, 60); renderCats(); renderGrid(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#carrito').classList.contains('open')) closeCart(); trapTab(e); });
  window.addEventListener('storage', () => {
    cart = F.loadCart();
    [['#f-name', cart.name], ['#f-phone', cart.phone], ['#f-note', cart.note]].forEach(([sel, v]) => { if (document.activeElement !== $(sel)) $(sel).value = v; });
    document.querySelector('input[name="branch"][value="' + cart.branch + '"]').checked = true;
    render();
  });
  window.addEventListener('focus', () => render());

  /* ---------- Inicio ---------- */
  F.hydrate();
  F.bindToast(render);
  const pb = F.param('sucursal'), pc = F.param('cat'), pq = F.param('q');
  if (pb && F.has(F.BRANCHES, pb)) { cart.branch = pb; saveCart(); }
  if (pc && F.has(F.CATS, pc)) ui.cat = pc;
  if (pq) { ui.q = pq.slice(0, 60); $('#q').value = ui.q; }
  document.querySelector('input[name="branch"][value="' + cart.branch + '"]').checked = true;
  $('#f-name').value = cart.name; $('#f-phone').value = cart.phone; $('#f-note').value = cart.note;
  $('#r-name').value = cart.name; $('#r-phone').value = cart.phone;
  let seen = false;
  try { seen = localStorage.getItem('ferrera-intro') === '1'; } catch (x) { /* sin almacenamiento */ }
  $('#intro').hidden = seen;
  render();
})();
