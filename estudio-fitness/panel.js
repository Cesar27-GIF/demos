'use strict';

/* Panel de recepción: Ahora, lista de clase con asistencia, espera, alumnos y vencimientos. */
(() => {
  const E = window.Estudio;
  const pid = E.presetId();
  const P = E.PRESETS[pid];
  const app = document.getElementById('app');
  const helpKey = 'estudio-fitness-panel-ayuda-v1';
  const views = ['hoy', 'alumnos', 'vencimientos'];
  const S = { view: 'hoy', classId: null, q: '' };

  E.hydrate(pid);

  const planLabel = (data, s) => {
    if (!s.plan) return 'Sin paquete';
    const def = E.getPlan(data, s.plan.planId);
    return `${def.name} · ${s.plan.left == null ? 'clases ilimitadas' : 'quedan ' + s.plan.left + (s.plan.left === 1 ? ' clase' : ' clases')} · vence ${E.dateText(s.plan.expires, { weekday: undefined, day: 'numeric', month: 'short' }).replace('.', '')}`;
  };
  const planChip = (data, s) => { const [k, l] = E.planState(data, s); return E.chip(k, l); };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const dayWhen = (data, c) => `${c.day === data.now.day ? 'Hoy' : E.cap(E.dateText(c.day, { weekday: 'long', day: 'numeric', month: 'short' }))} · ${E.time(c.start)}–${E.time(c.end)}`;

  function nowClass(data) {
    const list = E.classesOn(data, data.now.day);
    return list.find(c => c.start <= data.now.min && c.end > data.now.min) || list.find(c => c.start > data.now.min) || null;
  }

  function waLink(text) { return E.wa(text); }
  function promoText(data, b) {
    const s = E.getStudent(data, b.studentId);
    const c = E.getClass(data, b.classId);
    return `Hola ${s.name}, te escribe ${P.name} (DEMO). Se liberó un lugar y ya quedaste reservada en ${c.typeName}, ${dayWhen(data, c)}. Si no puedes asistir, cancela desde tu reserva.`;
  }
  function planText(data, s) {
    const [k] = E.planState(data, s);
    const head = `Hola ${s.name}, te escribe ${P.name} (DEMO). `;
    if (k === 'none') return head + 'Si quieres entrenar con nosotros, tenemos paquetes y membresías. Responde este mensaje y te contamos.';
    const def = E.getPlan(data, s.plan.planId);
    const d = E.dateText(s.plan.expires, { weekday: undefined, day: 'numeric', month: 'long' });
    if (k === 'expired') return head + `Tu ${def.name} venció el ${d}. Si quieres renovar, responde este mensaje.`;
    if (k === 'empty') return head + `A tu ${def.name} ya no le quedan clases. Si quieres renovar, responde este mensaje.`;
    return head + `Tu ${def.name} vence el ${d} y ${s.plan.left == null ? 'tienes clases ilimitadas hasta esa fecha' : 'te quedan ' + plural(s.plan.left, 'clase', 'clases')}. Si quieres renovar, responde este mensaje.`;
  }

  /* ---------- Hoy ---------- */
  function summary(data) {
    const list = E.classesOn(data, data.now.day);
    const day = data.bookings.filter(b => list.some(c => c.id === b.classId));
    const n = st => day.filter(b => b.status === st).length;
    const free = list.filter(c => !E.started(data, c)).reduce((t, c) => t + E.counts(data, c).left, 0);
    const items = [
      [list.length, list.length === 1 ? 'clase hoy' : 'clases hoy'],
      [n('booked') + n('checkedin'), 'reservas'],
      [n('checkedin'), n('checkedin') === 1 ? 'persona llegó' : 'personas llegaron'],
      [n('booked'), n('booked') === 1 ? 'persona por llegar' : 'personas por llegar'],
      [n('waitlist'), n('waitlist') === 1 ? 'persona en espera' : 'personas en espera'],
      [free, free === 1 ? 'lugar libre por ocupar' : 'lugares libres por ocupar']
    ];
    return `<section aria-labelledby="t-res"><h2 id="t-res" class="sec-title">Resumen del día</h2><dl class="stats">${items.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
  }

  function nowBlock(data) {
    const c = nowClass(data);
    const pend = data.bookings.filter(b => b.promoted && !b.notified && b.status === 'booked');
    let inner;
    if (!c) inner = '<div class="empty"><p>Sin más clases hoy. Revisa la lista de clases del día.</p></div>';
    else {
      const n = E.counts(data, c);
      const coming = data.bookings.filter(b => b.classId === c.id && b.status === 'booked');
      const arrived = data.bookings.filter(b => b.classId === c.id && b.status === 'checkedin').length;
      const delta = c.start - data.now.min;
      inner = `<h3>${E.safe(c.typeName)} · ${E.time(c.start)}–${E.time(c.end)} · Coach ${E.safe(c.coachName)}</h3>
        <p class="meta">${delta > 0 ? 'Empieza en ' + delta + ' min' : 'En curso'} · ${plural(coming.length, 'persona por llegar', 'personas por llegar')} · ${plural(arrived, 'ya llegó', 'ya llegaron')} · ${plural(n.left, 'lugar libre', 'lugares libres')} · ${n.wait} en espera</p>
        ${coming.length ? '<ul class="rows">' + coming.map(b => { const s = E.getStudent(data, b.studentId); return `<li class="row"><div class="who"><strong>${E.safe(s.name)}</strong><small>${E.safe(planLabel(data, s))}</small></div><div class="st">${planChip(data, s)}</div><button class="btn primary" type="button" data-act="arrive" data-id="${b.id}" aria-label="Registrar llegada de ${E.safe(s.name)}">${E.icon('check')}Llegó</button></li>`; }).join('') + '</ul>' : '<div class="empty"><p>Nadie pendiente de llegar en esta clase.</p></div>'}`;
    }
    const alerts = pend.length ? `<div class="alerts"><h3>Subieron de la lista de espera</h3><ul class="rows">${pend.map(b => { const s = E.getStudent(data, b.studentId); const c2 = E.getClass(data, b.classId); return `<li class="row"><div class="who"><strong>${E.safe(s.name)}</strong><small>${E.safe(c2.typeName)} · ${dayWhen(data, c2)}</small></div><div class="st">${E.chip('booked')}</div><button class="btn primary" type="button" data-act="wa-promo" data-id="${b.id}" aria-label="Avisar por WhatsApp a ${E.safe(s.name)}">${E.icon('message')}Avisar por WhatsApp</button></li>`; }).join('')}</ul></div>` : '';
    return `<section class="now" aria-labelledby="t-now"><header><h2 id="t-now">Ahora</h2><p>Hora de la demo: ${E.time(data.now.min)} · ${E.cap(E.dateText(data.now.day, { weekday: 'long', day: 'numeric', month: 'long' }))}</p></header>${inner}${alerts}</section>`;
  }

  function roster(data) {
    const day = E.classesOn(data, data.now.day);
    const sel = (S.classId && day.find(c => c.id === S.classId)) || nowClass(data) || day[0];
    if (!sel) return '';
    S.classId = sel.id;
    const bs = data.bookings.filter(b => b.classId === sel.id);
    const order = { booked: 1, checkedin: 0, noshow: 2 };
    const main = bs.filter(b => b.status in order).sort((a, b) => order[a.status] - order[b.status] || a.ts - b.ts);
    const wait = bs.filter(b => b.status === 'waitlist').sort((a, b) => a.ts - b.ts);
    const n = E.counts(data, sel);
    const past = E.started(data, sel);
    const row = (b, pos) => {
      const s = E.getStudent(data, b.studentId);
      const acts = [];
      if (b.status === 'booked') acts.push(`<button class="btn primary" type="button" data-act="arrive" data-id="${b.id}" aria-label="Registrar llegada de ${E.safe(s.name)}">${E.icon('check')}Llegó</button>`);
      if (b.promoted && !b.notified) acts.push(`<button class="btn primary" type="button" data-act="wa-promo" data-id="${b.id}" aria-label="Avisar por WhatsApp a ${E.safe(s.name)}">${E.icon('message')}Avisar por WhatsApp</button>`);
      if (['booked', 'waitlist'].includes(b.status) && !past) acts.push(`<button class="btn outline" type="button" data-act="cancel" data-id="${b.id}" aria-label="${b.status === 'waitlist' ? 'Sacar de la espera a' : 'Cancelar reserva de'} ${E.safe(s.name)}">${b.status === 'waitlist' ? 'Sacar de la espera' : 'Cancelar reserva'}</button>`);
      return `<li class="row"><div class="who"><strong>${E.safe(s.name)}</strong><small>${E.safe(planLabel(data, s))}${b.promoted ? ' · subió de la lista de espera' : ''}${b.charged ? ' · clase descontada' : ''}${b.cobrar ? ' · cobrar clase suelta' : ''}</small></div><div class="st">${E.chip(b.status, b.status === 'waitlist' ? 'En espera, lugar ' + pos : undefined)}</div><div class="acts">${acts.join('')}</div></li>`;
    };
    return `<section aria-labelledby="t-day"><h2 id="t-day" class="sec-title">Clases del día</h2>
      <div class="class-pick" role="group" aria-label="Elegir clase">${day.map(c => { const k = E.counts(data, c); return `<button type="button" class="pick" data-act="pick" data-id="${c.id}" aria-pressed="${c.id === sel.id}"><strong>${E.time(c.start)}</strong><span>${E.safe(c.typeName)}</span><small>${E.started(data, c) ? 'ya empezó' : plural(k.left, 'lugar', 'lugares')}${k.wait ? ' · ' + k.wait + ' en espera' : ''}</small></button>`; }).join('')}</div>
      <div class="roster"><header><h3>Lista de clase · ${E.safe(sel.typeName)} ${E.time(sel.start)}</h3><p class="meta">${plural(n.taken, 'persona con lugar', 'personas con lugar')} de ${sel.cap} · ${plural(n.wait, 'persona en espera', 'personas en espera')}</p></header>
      ${main.length ? '<ul class="rows">' + main.map(b => row(b)).join('') + '</ul>' : '<div class="empty"><p>Sin reservas en esta clase.</p></div>'}
      ${wait.length ? '<h4>Lista de espera</h4><ul class="rows">' + wait.map((b, i) => row(b, i + 1)).join('') + '</ul>' : ''}</div></section>`;
  }

  /* ---------- Alumnos y vencimientos ---------- */
  function studentRow(data, s) {
    return `<li class="row"><div class="who"><strong>${E.safe(s.name)}</strong><small>${E.safe(s.phone)} · ${E.safe(planLabel(data, s))}</small></div><div class="st">${planChip(data, s)}</div><div class="acts"><button class="btn primary" type="button" data-act="wa-plan" data-id="${s.id}" aria-label="Avisar por WhatsApp a ${E.safe(s.name)}">${E.icon('message')}Avisar por WhatsApp</button></div></li>`;
  }
  function alumnos(data) {
    const q = E.norm(S.q.trim());
    const list = data.students.filter(s => !q || E.norm(s.name).includes(q) || E.digits(s.phone).includes(E.digits(q) || '#')).sort((a, b) => a.name.localeCompare(b.name, 'es-MX'));
    return `<section aria-labelledby="t-al"><h2 id="t-al" class="sec-title">Alumnos</h2>
      <label class="search" for="q">${E.icon('search')}<span class="sr">Buscar por nombre o teléfono</span><input id="q" type="search" placeholder="Buscar por nombre o teléfono" value="${E.safe(S.q)}"></label>
      <p class="meta" id="q-count" role="status">${plural(list.length, 'alumno', 'alumnos')}</p>
      <ul class="rows" id="q-list">${list.length ? list.map(s => studentRow(data, s)).join('') : '<li class="empty"><p>No encontramos alumnos con esa búsqueda.</p></li>'}</ul></section>`;
  }
  function vencimientos(data) {
    const list = data.students.filter(s => ['soon', 'empty', 'expired'].includes(E.planState(data, s)[0])).sort((a, b) => (a.plan.expires).localeCompare(b.plan.expires));
    return `<section aria-labelledby="t-ve"><h2 id="t-ve" class="sec-title">Vencimientos próximos</h2><p class="meta">${plural(list.length, 'alumno por renovar', 'alumnos por renovar')}: paquetes que vencen en 7 días, con 1 clase o sin clases.</p>
      ${list.length ? '<ul class="rows">' + list.map(s => studentRow(data, s)).join('') + '</ul>' : '<div class="empty"><p>Sin vencimientos próximos.</p></div>'}</section>`;
  }

  function render() {
    document.querySelectorAll('#panel-nav [data-view]').forEach(a => { if (a.dataset.view === S.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    try {
      const data = E.load(pid);
      E.keepFocus(() => { app.innerHTML = S.view === 'hoy' ? nowBlock(data) + summary(data) + roster(data) : S.view === 'alumnos' ? alumnos(data) : vencimientos(data); }, '#t-now, #t-al, #t-ve');
    } catch (e) {
      app.innerHTML = `<div class="empty" role="alert"><p>No pudimos leer los datos de la demo.</p><button class="btn primary" type="button" data-act="retry">Reintentar</button></div>`;
    }
  }

  /* ---------- Acciones ---------- */
  function run(fn, message) {
    try {
      const r = E.act(pid, fn);
      E.toast('Hecho: ' + message(r.result), r.undo);
    } catch (e) { E.toast(e.message); }
    render();
  }
  function openWa(url) { try { window.open(url, '_blank', 'noopener'); } catch (e) { /* sin ventanas */ } }

  app.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const { act, id } = b.dataset;
    if (act === 'retry') render();
    if (act === 'pick') { S.classId = id; render(); }
    if (act === 'arrive') run(d => E.checkIn(d, id), r => `${r.student.name} llegó${r.warn ? '. ' + r.warn : ''}`);
    if (act === 'cancel') {
      const d0 = E.load(pid);
      const bk0 = d0.bookings.find(x => x.id === id);
      if (!bk0) return render();
      const nm = E.getStudent(d0, bk0.studentId).name;
      const msg = bk0.status === 'waitlist'
        ? `¿Sacar a ${nm} de la lista de espera?`
        : `¿Cancelar la reserva de ${nm}? ${E.willCharge(d0, bk0) ? 'Faltan menos de ' + P.policyHours + ' horas: se descuenta la clase de su paquete. ' : ''}${d0.bookings.some(x => x.classId === bk0.classId && x.status === 'waitlist') ? 'La primera persona de la espera sube sola.' : ''}`;
      if (!window.confirm(msg)) return;
      run(d => E.cancel(d, id), r => (r.booking.charged ? 'se descontó la clase. ' : '') + (r.promoted ? `reserva de ${r.student.name} cancelada. ${E.getStudent(E.load(pid), r.promoted.studentId).name} subió de la lista de espera` : `reserva de ${r.student.name} cancelada`));
    }
    if (act === 'wa-promo') {
      const data = E.load(pid);
      const bk = data.bookings.find(x => x.id === id);
      if (!bk) return render();
      openWa(waLink(promoText(data, bk)));
      run(d => { E.markNotified(d, id); return E.getStudent(d, bk.studentId); }, s => `aviso preparado para ${s.name}`);
    }
    if (act === 'wa-plan') {
      const data = E.load(pid);
      const s = E.getStudent(data, id);
      openWa(waLink(planText(data, s)));
      E.toast('Hecho: WhatsApp abierto con el texto listo para ' + s.name);
    }
  });
  app.addEventListener('input', e => {
    if (e.target.id !== 'q') return;
    S.q = e.target.value;
    const data = E.load(pid);
    const q = E.norm(S.q.trim());
    const list = data.students.filter(s => !q || E.norm(s.name).includes(q) || E.digits(s.phone).includes(E.digits(q) || '#')).sort((a, b) => a.name.localeCompare(b.name, 'es-MX'));
    document.getElementById('q-list').innerHTML = list.length ? list.map(s => studentRow(data, s)).join('') : '<li class="empty"><p>No encontramos alumnos con esa búsqueda.</p></li>';
    document.getElementById('q-count').textContent = plural(list.length, 'alumno', 'alumnos');
  });

  const help = document.getElementById('help');
  try { help.hidden = localStorage.getItem(helpKey) === '1'; } catch (e) { help.hidden = false; }
  document.getElementById('help-ok').addEventListener('click', () => {
    help.hidden = true;
    try { localStorage.setItem(helpKey, '1'); } catch (e) { /* ayuda temporal */ }
    E.toast('Hecho', () => { help.hidden = false; try { localStorage.removeItem(helpKey); } catch (e) { /* ayuda temporal */ } });
  });

  function route() { const v = location.hash.slice(1); if (v && !views.includes(v)) return; S.view = views.includes(v) ? v : 'hoy'; render(); }
  E.bindToast(render);
  window.addEventListener('hashchange', route);
  window.addEventListener('storage', render);
  route();
  window.Panel = { render };
})();
