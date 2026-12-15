'use strict';

/* Lógica común: catálogo DEMO, existencias por sucursal, cotizaciones, apartados, pedidos especiales,
   almacenamiento (localStorage con respaldo en memoria) y utilidades de UI.
   Todo es DEMO. Real (ficha.md): nombre, que opera en Puebla y Tlaxcala. Direcciones, teléfono, horario y WhatsApp: por confirmar. */
(function (root) {
  const POR = 'por confirmar';
  const BUSINESS = { name: 'Ferretería Ferrera', area: 'Sucursales en Puebla y Tlaxcala · dirección ' + POR };
  const BRANCHES = { pue: { id: 'pue', name: 'Puebla' }, tla: { id: 'tla', name: 'Tlaxcala' } };
  const BIDS = ['pue', 'tla'];
  const CATS = {
    manual: 'Herramienta manual', electrica: 'Herramienta eléctrica', plomeria: 'Plomería',
    electricidad: 'Electricidad', fijacion: 'Fijación', pintura: 'Pintura'
  };
  const STATUSES = ['cotizar', 'apartado', 'listo', 'entregado'];
  const STATUS_LABEL = { cotizar: 'Cotizar', apartado: 'Apartado', listo: 'Listo para recoger', entregado: 'Entregado' };
  const NEXT = { cotizar: ['apartado', 'Apartar piezas'], apartado: ['listo', 'Marcar listo'], listo: ['entregado', 'Entregar en mostrador'] };

  // [categoría, nombre, medida, usos, unidad, precio DEMO, existencia Puebla, existencia Tlaxcala, mínimo]
  const RAW = [
    ['manual', 'Martillo de uña', '16 oz, mango de fibra', 'clavar, sacar clavos, carpintería', 'pza', 189, 24, 9, 6],
    ['manual', 'Martillo de bola', '24 oz, mango de madera', 'remachar, golpear metal', 'pza', 229, 3, 8, 4],
    ['manual', 'Desarmador plano', '1/4" x 6"', 'tornillos ranurados, muebles, electricidad', 'pza', 49, 40, 22, 10],
    ['manual', 'Desarmador de cruz', 'PH2 x 4"', 'tornillos de cruz, muebles, electrodomésticos', 'pza', 49, 36, 0, 10],
    ['manual', 'Pinzas de electricista', '8"', 'cortar alambre, pelar cable', 'pza', 159, 15, 11, 5],
    ['manual', 'Llave ajustable (perico)', '10"', 'tuercas, tubería, plomería', 'pza', 215, 18, 6, 5],
    ['manual', 'Flexómetro', '5 m (16 ft)', 'medir obra, carpintería', 'pza', 89, 52, 30, 12],
    ['manual', 'Nivel de burbuja', '24"', 'nivelar muros, pisos, repisas', 'pza', 175, 8, 2, 4],
    ['manual', 'Arco con segueta', '12"', 'cortar metal, tubo PVC', 'pza', 99, 14, 10, 5],
    ['electrica', 'Taladro percutor', '1/2", 650 W', 'perforar concreto, muro, madera', 'pza', 1290, 6, 3, 2],
    ['electrica', 'Esmeriladora angular', '4-1/2", 850 W', 'cortar y pulir metal', 'pza', 1090, 5, 0, 2],
    ['electrica', 'Sierra caladora', '600 W', 'cortar madera, curvas', 'pza', 1150, 4, 4, 2],
    ['electrica', 'Disco de corte para metal', '4-1/2" x 1 mm', 'esmeriladora, cortar varilla, perfil', 'pza', 24, 120, 85, 30],
    ['electrica', 'Juego de brocas para concreto', '5 pzas, 1/4" a 1/2"', 'taladro, muro, concreto, taquetes', 'juego', 189, 17, 12, 5],
    ['electrica', 'Lijadora orbital', '1/4 de hoja, 200 W', 'lijar madera, muebles, pintura', 'pza', 890, 3, 2, 2],
    ['electrica', 'Atornillador inalámbrico', '12 V, 2 baterías', 'atornillar, muebles, tablaroca', 'pza', 1190, 7, 1, 2],
    ['plomeria', 'Tubo PVC hidráulico', '1/2" x 6 m', 'agua fría, instalación, tubería', 'pza', 78, 60, 34, 15],
    ['plomeria', 'Codo PVC hidráulico 90°', '1/2"', 'unir tubería, esquina, agua', 'pza', 6, 300, 180, 80],
    ['plomeria', 'Cinta teflón', '3/4" x 10 m', 'sellar roscas, fugas, llaves', 'rollo', 12, 200, 140, 60],
    ['plomeria', 'Llave de paso de esfera', '1/2"', 'cortar agua, baño, cocina', 'pza', 98, 22, 14, 8],
    ['plomeria', 'Pegamento para PVC', '120 ml', 'unir tubo PVC, fugas', 'pza', 65, 31, 5, 10],
    ['plomeria', 'Manguera de jardín', '1/2" x 15 m', 'riego, jardín, lavar', 'pza', 245, 9, 12, 4],
    ['plomeria', 'Válvula de flotador', '1/2"', 'tinaco, tanque, nivel de agua', 'pza', 135, 13, 7, 5],
    ['electricidad', 'Cable THW cal. 12', 'rollo de 100 m', 'instalación eléctrica, casa, contactos', 'rollo', 1450, 6, 4, 3],
    ['electricidad', 'Cable THW cal. 14', 'por metro', 'iluminación, apagadores, instalación', 'm', 14, 400, 250, 100],
    ['electricidad', 'Apagador sencillo', '10 A, 127 V', 'luz, interruptor, pared', 'pza', 38, 45, 27, 12],
    ['electricidad', 'Contacto doble polarizado', '15 A, 127 V', 'enchufe, pared, instalación', 'pza', 49, 52, 31, 12],
    ['electricidad', 'Cinta de aislar', '18 mm x 9 m', 'aislar empalmes, cables', 'rollo', 22, 90, 60, 25],
    ['electricidad', 'Foco LED luz cálida', '9 W, rosca E27', 'iluminación, lámpara, ahorro', 'pza', 35, 150, 95, 40],
    ['electricidad', 'Extensión uso rudo', '10 m, 3 x 14', 'taller, obra, herramienta eléctrica', 'pza', 285, 14, 0, 5],
    ['electricidad', 'Interruptor termomagnético', '1 polo, 20 A', 'centro de carga, protección', 'pza', 118, 2, 12, 6],
    ['fijacion', 'Tornillo para tablaroca', '6 x 1", caja de 100', 'tablaroca, panel, yeso', 'caja', 55, 80, 60, 20],
    ['fijacion', 'Taquete expansivo', '1/4", bolsa de 50', 'colgar, muro, concreto, tornillo', 'bolsa', 42, 95, 70, 25],
    ['fijacion', 'Clavo de acero', '2", por kilo', 'carpintería, madera, cimbra', 'kg', 48, 50, 32, 15],
    ['fijacion', 'Pija para madera', '8 x 2", caja de 100', 'madera, muebles, carpintería', 'caja', 65, 40, 5, 15],
    ['fijacion', 'Tornillo hexagonal con tuerca', '3/8" x 2"', 'estructura, metal, herrería', 'pza', 8, 400, 220, 100],
    ['fijacion', 'Rondana plana', '3/8", bolsa de 50', 'tornillo, tuerca, herrería', 'bolsa', 36, 70, 45, 20],
    ['fijacion', 'Abrazadera sin fin', '1/2" a 1-1/4"', 'mangueras, tubos, sujetar', 'pza', 15, 120, 80, 30],
    ['fijacion', 'Remache pop', '1/8" x 1/2", caja de 100', 'unir lámina, metal', 'caja', 52, 33, 21, 10],
    ['pintura', 'Pintura vinílica blanca', 'cubeta de 19 L', 'muros interiores, techo, casa', 'cubeta', 1290, 7, 5, 3],
    ['pintura', 'Esmalte para metal y madera', '1 L', 'rejas, puertas, metal, madera', 'litro', 189, 12, 8, 4],
    ['pintura', 'Rodillo de felpa con charola', '9"', 'pintar muros, techo', 'juego', 119, 20, 14, 6],
    ['pintura', 'Brocha de cerda', '3"', 'pintar, esmalte, detalles', 'pza', 45, 35, 26, 10],
    ['pintura', 'Thinner', '1 L', 'diluir, limpiar brochas, esmalte', 'litro', 54, 25, 4, 8],
    ['pintura', 'Lija de agua', 'grano 220, pliego', 'lijar, acabado, pintura', 'pza', 9, 200, 150, 50],
    ['pintura', 'Cinta masking', '48 mm x 50 m', 'enmascarar, pintar, bordes', 'rollo', 48, 60, 48, 15],
    ['pintura', 'Sellador vinílico', 'cubeta de 19 L', 'preparar muro, antes de pintar', 'cubeta', 980, 3, 4, 2]
  ];
  const PRODUCTS = RAW.map((r, i) => ({
    id: 'p' + String(i + 1).padStart(2, '0'), sku: 'DEMO-' + String(i + 1).padStart(3, '0'),
    cat: r[0], name: r[1], spec: r[2], uses: r[3], unit: r[4], price: r[5], stock: { pue: r[6], tla: r[7] }, min: r[8]
  }));
  const BY_ID = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const getProduct = id => has(BY_ID, id) ? BY_ID[id] : null;

  /* ---------- Utilidades ---------- */
  const pad = n => String(n).padStart(2, '0');
  const safe = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const norm = v => String(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/["”″'’]/g, '');
  const digits = v => String(v).replace(/\D/g, '');
  // Quita la lada +52 / 521 si sobran dígitos; el resultado válido tiene exactamente 10.
  const phone10 = v => { const d = digits(v || ''); return d.length === 13 && d.startsWith('521') ? d.slice(3) : d.length === 12 && d.startsWith('52') ? d.slice(2) : d; };
  const money = n => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n);
  const wa = text => 'https://wa.me/?text=' + encodeURIComponent(text);
  const waTo = (phone, text) => 'https://wa.me/52' + phone10(phone) + '?text=' + encodeURIComponent(text);
  const fail = (message, code) => Object.assign(new Error(message), { code });
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  let clock = today;
  let nowFn = Date.now;
  const clean = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
  function ago(ts) {
    const m = Math.max(0, Math.round((nowFn() - ts) / 60000));
    if (m < 1) return 'hace un momento';
    if (m < 60) return 'hace ' + m + ' min';
    return 'hace ' + Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
  }

  /* ---------- Búsqueda ---------- */
  function search(query, cat) {
    // Ignora "pulgada(s)" y "in" (las medidas ya llevan "); plural simple: quita la s final.
    const tokens = norm(query).split(/\s+/).filter(t => t && !/^(pulgadas?|in)$/.test(t)).map(t => t.length > 3 ? t.replace(/s$/, '') : t);
    const out = [];
    PRODUCTS.forEach(p => {
      if (cat && cat !== 'todos' && p.cat !== cat) return;
      const name = norm(p.name), spec = norm(p.spec), rest = norm(p.uses + ' ' + CATS[p.cat] + ' ' + p.sku);
      let score = 0;
      for (const t of tokens) {
        if (name.includes(t)) score += 3; else if (spec.includes(t)) score += 2; else if (rest.includes(t)) score += 1; else return;
      }
      out.push({ p, score });
    });
    return out.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id)).map(x => x.p);
  }

  /* ---------- Existencias ---------- */
  const OPEN = ['apartado', 'listo'];
  function reserved(data, id, b) {
    let n = 0;
    data.orders.forEach(o => { if (o.branch === b && OPEN.includes(o.status)) o.items.forEach(i => { if (i.id === id) n += i.qty; }); });
    return n;
  }
  const available = (data, id, b) => Math.max(0, (data.stock[id] ? data.stock[id][b] : 0) - reserved(data, id, b));
  function level(data, id, b) {
    const a = available(data, id, b);
    return a <= 0 ? 'out' : a <= BY_ID[id].min ? 'low' : 'ok';
  }
  const lowList = (data, b) => PRODUCTS.flatMap(p => BIDS.filter(x => !b || x === b).map(x => ({ p, b: x, n: available(data, p.id, x), lv: level(data, p.id, x) }))).filter(r => r.lv !== 'ok');

  /* ---------- Pedidos ---------- */
  const orderTotal = o => o.items.reduce((s, i) => s + i.qty * i.price, 0);
  const orderPieces = o => o.items.reduce((s, i) => s + i.qty, 0);

  function cleanItems(items) {
    const map = new Map();
    (items || []).forEach(i => {
      const p = getProduct(i && i.id), q = Math.floor(Number(i && i.qty));
      if (!p || !(q >= 1)) return;
      map.set(p.id, Math.min(999, (map.get(p.id) || 0) + q));
    });
    return [...map].map(([id, qty]) => ({ id, qty, price: BY_ID[id].price }));
  }
  function createOrder(data, f) {
    const kind = f.kind === 'pickup' ? 'pickup' : 'quote';
    const name = clean(f.name, 60), phone = phone10(f.phone);
    if (name.length < 2) throw fail('Escribe tu nombre', 'name');
    if (kind === 'pickup' && phone.length < 10) throw fail('Escribe un teléfono de 10 dígitos para avisarte cuando esté listo', 'phone');
    if (phone && phone.length !== 10) throw fail('El teléfono debe tener 10 dígitos', 'phone');
    if (!has(BRANCHES, f.branch)) throw fail('Elige una sucursal', 'branch');
    const items = cleanItems(f.items);
    if (!items.length) throw fail('La cotización está vacía', 'items');
    if (kind === 'pickup') {
      const short = items.filter(i => i.qty > available(data, i.id, f.branch));
      if (short.length) throw fail('No alcanza la existencia en ' + BRANCHES[f.branch].name + ': ' + short.map(i => BY_ID[i.id].name + ' (hay ' + available(data, i.id, f.branch) + ')').join(', '), 'stock');
    }
    const o = {
      id: 'F-' + (++data.seq), kind, status: kind === 'pickup' ? 'apartado' : 'cotizar', name, phone,
      branch: f.branch, items, note: clean(f.note, 200), at: nowFn(), taken: null
    };
    data.orders.unshift(o);
    return o;
  }
  function setStatus(data, id, status) {
    const o = data.orders.find(x => x.id === id);
    if (!o) throw fail('Pedido no encontrado', 'missing');
    if (!STATUSES.includes(status)) throw fail('Estado no válido', 'status');
    if (o.status === status) return o;
    const leaving = !!o.taken && status !== 'entregado';
    const back = i => leaving ? ((o.taken.find(t => t.id === i.id) || { qty: 0 }).qty) : 0; // se devuelve antes de validar
    const own = i => OPEN.includes(o.status) ? i.qty : 0; // su propio apartado no cuenta como ajeno
    let check = null;
    if (OPEN.includes(status) && !OPEN.includes(o.status)) check = i => available(data, i.id, o.branch) + back(i);
    else if (status === 'entregado' && !o.taken) check = i => Math.max(0, data.stock[i.id][o.branch] - (reserved(data, i.id, o.branch) - own(i)));
    if (check) {
      const short = o.items.filter(i => i.qty > check(i));
      if (short.length) throw fail('No alcanza la existencia ' + (status === 'entregado' ? 'para entregar' : 'para apartar') + ': ' + short.map(i => BY_ID[i.id].name + ' (hay ' + check(i) + ')').join(', '), 'stock');
    }
    if (status === 'entregado' && !o.taken) {
      o.taken = o.items.map(i => ({ id: i.id, qty: i.qty }));
      o.taken.forEach(t => { data.stock[t.id][o.branch] -= t.qty; });
    } else if (leaving) {
      o.taken.forEach(t => { data.stock[t.id][o.branch] += t.qty; });
      o.taken = null;
    }
    o.status = status;
    return o;
  }
  function adjustStock(data, id, b, mode, n) {
    if (!has(BY_ID, id) || !has(BRANCHES, b)) throw fail('Producto o sucursal no válidos', 'missing');
    if (mode === 'set' && String(n == null ? '' : n).trim() === '') throw fail('Escribe una cantidad: no se cambió la existencia', 'qty');
    const cur = data.stock[id][b];
    const v = mode === 'set' ? Math.floor(Number(n)) : cur + Math.floor(Number(n));
    if (!Number.isFinite(v)) throw fail('Cantidad no válida', 'qty');
    data.stock[id][b] = Math.min(9999, Math.max(0, v));
    return data.stock[id][b];
  }
  function addRequest(data, f) {
    const text = clean(f.text, 300), name = clean(f.name, 60), phone = phone10(f.phone);
    if (text.length < 3) throw fail('Cuéntanos qué pieza buscas', 'text');
    if (name.length < 2) throw fail('Escribe tu nombre', 'name');
    if (phone.length !== 10) throw fail('Escribe un teléfono de 10 dígitos', 'phone');
    const r = { id: 'R-' + (++data.seq), text, name, phone, branch: has(BRANCHES, f.branch) ? f.branch : 'pue', at: nowFn(), done: false };
    data.requests.unshift(r);
    return r;
  }
  function resolveRequest(data, id, done) {
    const r = data.requests.find(x => x.id === id);
    if (!r) throw fail('Pedido especial no encontrado', 'missing');
    r.done = !!done;
    return r;
  }

  /* ---------- Textos de WhatsApp ---------- */
  function quoteText(o) {
    const lines = o.items.map(i => '- ' + i.qty + ' x ' + BY_ID[i.id].name + ' ' + BY_ID[i.id].spec + ' (' + BY_ID[i.id].sku + ')');
    return ['Hola, quiero una cotización en ' + BUSINESS.name + ' (sucursal ' + BRANCHES[o.branch].name + '). Folio ' + o.id + ':', ...lines,
      'Total de referencia (precios DEMO): ' + money(orderTotal(o)), o.note ? 'Nota: ' + o.note : '', 'Nombre: ' + o.name + (o.phone ? ' · Tel. ' + o.phone : '')].filter(Boolean).join('\n');
  }
  const replyText = o => 'Hola ' + o.name + ', te escribimos de ' + BUSINESS.name + ' por tu ' + (o.kind === 'pickup' ? 'apartado' : 'cotización') + ' ' + o.id + ' (' + orderPieces(o) + ' piezas, sucursal ' + BRANCHES[o.branch].name + '). Estado: ' + STATUS_LABEL[o.status] + '.';

  /* ---------- Resumen del día ---------- */
  function summary(data, b) {
    const os = data.orders.filter(o => !b || o.branch === b);
    const by = s => os.filter(o => o.status === s);
    const delivered = by('entregado');
    const tally = {};
    os.forEach(o => o.items.forEach(i => { tally[i.id] = (tally[i.id] || 0) + i.qty; }));
    const top = Object.entries(tally).sort((a, c) => c[1] - a[1] || a[0].localeCompare(c[0])).slice(0, 5).map(([id, qty]) => ({ p: BY_ID[id], qty }));
    return {
      received: os.length, toQuote: by('cotizar').length, toPickup: by('apartado').length + by('listo').length, ready: by('listo').length,
      delivered: delivered.length, soldValue: delivered.reduce((s, o) => s + orderTotal(o), 0),
      openValue: os.filter(o => o.status !== 'entregado').reduce((s, o) => s + orderTotal(o), 0),
      low: lowList(data, b).length, requests: data.requests.filter(r => !r.done && (!b || r.branch === b)).length, top
    };
  }

  /* ---------- Datos de ejemplo ---------- */
  function seed(anchor) {
    const data = { v: 2, anchor, seq: 1040, stock: {}, orders: [], requests: [] };
    PRODUCTS.forEach(p => { data.stock[p.id] = { pue: p.stock.pue, tla: p.stock.tla }; });
    const mk = (min, kind, status, name, phone, branch, items, note) => {
      const o = { id: 'F-' + (++data.seq), kind, status: 'cotizar', name, phone, branch, items: cleanItems(items.map(([id, qty]) => ({ id, qty }))), note: note || '', at: nowFn() - min * 60000, taken: null };
      data.orders.push(o);
      if (status !== 'cotizar') setStatus(data, o.id, status);
      return o;
    };
    mk(305, 'pickup', 'entregado', 'Rubén Cortés (DEMO)', '2220000101', 'pue', [['p13', 6], ['p14', 1]]);
    mk(190, 'quote', 'entregado', 'Taller Ibarra (DEMO)', '2410000102', 'tla', [['p16', 1], ['p03', 2]]);
    mk(95, 'pickup', 'listo', 'Marisol Pineda (DEMO)', '2220000103', 'pue', [['p17', 4], ['p18', 8], ['p19', 3]]);
    mk(48, 'pickup', 'apartado', 'Constructora Ríos (DEMO)', '2220000104', 'pue', [['p40', 2], ['p42', 3], ['p43', 4]], 'Pasa por ellos un residente de obra');
    mk(26, 'quote', 'cotizar', 'Maestro Gerardo Lima (DEMO)', '2220000105', 'pue', [['p10', 1], ['p14', 2], ['p13', 10], ['p07', 2]], 'Necesito precio por mayoreo');
    mk(14, 'quote', 'cotizar', 'Alejandra Montiel (DEMO)', '2410000106', 'tla', [['p40', 1], ['p42', 2], ['p45', 2]]);
    mk(5, 'quote', 'cotizar', 'Herrería Sánchez (DEMO)', '', 'tla', [['p11', 2], ['p36', 50], ['p37', 20]]);
    data.requests.push({ id: 'R-' + (++data.seq), text: 'Broca de tungsteno de 1" para muro, 40 cm de largo', name: 'Iván Ochoa (DEMO)', phone: '2220000107', branch: 'pue', at: nowFn() - 70 * 60000, done: false });
    return data;
  }

  /* ---------- Almacenamiento (localStorage con respaldo en memoria) ---------- */
  let memOnly = false;
  const mem = {};
  const KEY = 'ferreteria-ferrera-demo-v1-';
  function useMemory() {
    if (memOnly) return;
    memOnly = true;
    if (typeof document !== 'undefined') {
      const n = document.querySelector('[data-storage-notice]');
      if (n) { const p = document.createElement('p'); p.className = 'notice'; p.textContent = 'Almacenamiento temporal: los cambios se pierden al recargar y no se ven en otras pestañas.'; n.append(p); }
    }
  }
  function rawGet(k) {
    if (!memOnly) { try { return localStorage.getItem(KEY + k); } catch (e) { useMemory(); } }
    return mem[k] == null ? null : mem[k];
  }
  function rawSet(k, text) {
    mem[k] = text;
    if (!memOnly) { try { localStorage.setItem(KEY + k, text); } catch (e) { useMemory(); } }
  }
  function rawDel(k) {
    delete mem[k];
    if (!memOnly) { try { localStorage.removeItem(KEY + k); } catch (e) { useMemory(); } }
  }
  function load() {
    const raw = rawGet('data');
    if (raw) {
      try {
        const d = JSON.parse(raw);
        if (d.v === 2 && d.orders.every(o => STATUSES.includes(o.status) && has(BRANCHES, o.branch)) && d.anchor === clock() && Array.isArray(d.orders) && Array.isArray(d.requests) && d.stock) return d;
      } catch (e) { /* datos dañados o de otro día: se regeneran */ }
    }
    const d = seed(clock());
    rawSet('data', JSON.stringify(d));
    return d;
  }
  const save = data => rawSet('data', JSON.stringify(data));
  function act(fn) {
    const data = load();
    const prev = JSON.stringify(data);
    const result = fn(data);
    save(data);
    const after = rawGet('data');
    // Deshacer solo si nadie más cambió los datos (otra pestaña); si no, se niega.
    return { result, undo: () => { if (rawGet('data') !== after) return false; rawSet('data', prev); return true; } };
  }
  const reset = () => rawDel('data');
  function loadCart() {
    const base = { branch: 'pue', items: [], name: '', phone: '', note: '' };
    try {
      const c = JSON.parse(rawGet('cart') || 'null');
      if (c && typeof c === 'object') return { branch: has(BRANCHES, c.branch) ? c.branch : 'pue', items: cleanItems(c.items).map(i => ({ id: i.id, qty: i.qty })), name: clean(c.name, 60), phone: phone10(c.phone), note: clean(c.note, 200) };
    } catch (e) { /* carrito dañado */ }
    return base;
  }
  const saveCart = c => rawSet('cart', JSON.stringify(c));

  /* ---------- UI común ---------- */
  const P = {
    search: '<circle cx="10.500" cy="10.500" r="5.500"/><path d="m15 15 4 4"/>', cart: '<path d="M3 4h2.500l2 11h10l2-8H7"/><circle cx="9" cy="19" r="1.200"/><circle cx="17" cy="19" r="1.200"/>',
    pin: '<path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>',
    message: '<path d="M20.500 11.500a8 8 0 0 1-8 8H4l1.400-3.500a8 8 0 1 1 15.100-4.500Z"/><path d="M8.500 11.500h7"/>',
    check: '<path d="m5 12 4 4L19 6"/>', close: '<path d="m6 6 12 12M6 18 18 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    alert: '<path d="M12 4 3 20h18Z"/><path d="M12 10v4m0 3v.01"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    box: '<path d="m3.500 7.500 8.500-4 8.500 4v9l-8.500 4-8.500-4Z"/><path d="m3.500 7.500 8.500 4 8.500-4M12 11.500v9"/>',
    store: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M10 20v-5h4v5"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', home: '<path d="m4 11 8-7 8 7v9H4Z"/><path d="M10 20v-6h4v6"/>',
    bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4Z"/><path d="M10 21h4"/>', route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700m0 3v.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.01"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/>', chart: '<path d="M4 20V4m0 16h16M8 16v-5m4 5V8m4 8v-3"/>', done: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.500 2.500L16 9"/>',
    undo: '<path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12"/>', wrench: '<path d="M14.500 6.500a4 4 0 0 0 5 5L11 20a2.100 2.100 0 0 1-3-3l8.500-8.500"/>', refresh: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v5h-5"/>',
    manual: '<rect x="10" y="3" width="10" height="5.500" rx="1" transform="rotate(45 15 5.800)"/><path d="m12.500 9.500-8 8 2 2 8-8"/>',
    electrica: '<path d="M3 8h11a3 3 0 0 1 3 3v2H9l-1 6H5l1-6H3z"/><path d="M17 10h4"/>',
    plomeria: '<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/><path d="M9.500 15a2.500 2.500 0 0 0 2.500 2.500"/>',
    electricidad: '<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>',
    fijacion: '<path d="M6 4h12M12 4v3M8.500 7h7l-1 3 1 3-1 3-2.500 4-2.500-4-1-3 1-3z"/>',
    pintura: '<rect x="4" y="4" width="14" height="6" rx="1.500"/><path d="M18 7h2v5h-8v3"/><rect x="10.500" y="15" width="3" height="6" rx="1"/>'
  };
  const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  const LEVEL = { ok: ['ok', 'check', 'En existencia'], low: ['warn', 'alert', 'Pocas piezas'], out: ['bad', 'close', 'Agotado'] };
  const STAT = { cotizar: ['warn', 'bell'], apartado: ['info', 'box'], listo: ['ok', 'done'], entregado: ['muted', 'check'] };
  const chip = (cls, ic, label) => '<span class="chip ' + cls + '">' + icon(ic) + safe(label) + '</span>';
  const levelChip = (lv, label) => chip(LEVEL[lv][0], LEVEL[lv][1], label || LEVEL[lv][2]);
  const statusChip = s => chip(STAT[s][0], STAT[s][1], STATUS_LABEL[s]);

  function hydrate() {
    document.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = icon(e.dataset.icon); });
    document.querySelectorAll('[data-biz]').forEach(e => { e.textContent = BUSINESS[e.dataset.biz] || ''; });
  }
  function param(name) {
    try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; }
  }

  // Tras reconstruir con innerHTML: devuelve el foco al elemento equivalente o, si no existe, al fallback.
  function keepFocus(fn, fallbackSel) {
    const a = document.activeElement;
    let sel = null;
    if (a && a !== document.body) {
      if (a.id) sel = '#' + a.id;
      else {
        const at = [...a.attributes].filter(x => x.name.startsWith('data-'));
        if (at.length) sel = a.tagName.toLowerCase() + at.map(x => '[' + x.name + '="' + x.value.replace(/"/g, '\\"') + '"]').join('');
      }
    }
    fn();
    if (!sel || (a && a.isConnected)) return;
    const t = document.querySelector(sel) || (fallbackSel && document.querySelector(fallbackSel));
    if (!t) return;
    if (!/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  }

  let toastTimer, toastUndo;
  function toast(message, undo) {
    const box = document.getElementById('toast');
    if (!box) return;
    clearTimeout(toastTimer);
    toastUndo = undo || null;
    document.getElementById('toast-msg').textContent = undo ? message + ' ·' : message;
    document.getElementById('toast-undo').hidden = !undo;
    box.hidden = false;
    toastTimer = setTimeout(() => { box.hidden = true; toastUndo = null; }, 8000);
  }
  function bindToast(afterUndo) {
    const b = document.getElementById('toast-undo');
    if (!b) return;
    b.addEventListener('click', () => {
      if (!toastUndo) return;
      const fn = toastUndo;
      toast(fn() === false ? 'No se pudo deshacer: los datos cambiaron en otra pestaña' : 'Cambio deshecho');
      afterUndo();
    });
  }

  root.Ferrera = {
    BUSINESS, BRANCHES, BIDS, CATS, STATUSES, STATUS_LABEL, NEXT, PRODUCTS, getProduct, POR,
    safe, norm, digits, phone10, has, money, wa, waTo, clean, ago, search, available, reserved, level, lowList, orderTotal, orderPieces,
    createOrder, setStatus, adjustStock, addRequest, resolveRequest, quoteText, replyText, summary, seed,
    load, save, act, reset, loadCart, saveCart, cleanItems,
    icon, chip, levelChip, statusChip, hydrate, param, keepFocus, toast, bindToast,
    setToday: f => { clock = f; }, setNow: f => { nowFn = f; }, isTemporary: () => memOnly
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Ferrera;
})(typeof window !== 'undefined' ? window : globalThis);
