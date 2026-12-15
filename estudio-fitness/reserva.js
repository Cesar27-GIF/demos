'use strict';

/* Vista de cliente: horario, filtros, reservar en 2 pasos, lista de espera, mis reservas. */
(() => {
  const E = window.Estudio;
  const pid = E.presetId();
  const P = E.PRESETS[pid];
  const $ = s => document.querySelector(s);
  const dialog = $('#dialog');
  const body = $('#dialog-body');
  const S = { day: null, type: '', coach: '', slot: '' };
  let D = null;

  E.hydrate(pid);
  $('#hero-title').textContent = P.name;
  $('#loc-phone').textContent = P.phone;
  if (P.ig) $('#loc-ig-line').hidden = false;
  document.querySelectorAll('[data-icon-chip]').forEach(e => { e.insertAdjacentHTML('afterbegin', E.icon(e.dataset.iconChip)); });
  const hi = $('#hero-img'); hi.src = 'https://images.unsplash.com/photo-' + P.photo[0] + '?w=900&auto=format&q=70'; hi.alt = P.photo[1];
  $('#map').src = 'https://www.google.com/maps?q=' + encodeURIComponent(P.address + ', Puebla, México') + '&output=embed';
  $('#day-tabs').setAttribute('role', 'group');
  $('#f-type').innerHTML = '<option value="">Todos los tipos</option>' + Object.entries(P.types).map(([k, t]) => `<option value="${k}">${E.safe(t.name)}</option>`).join('');
  $('#f-coach').innerHTML = '<option value="">Todos los coaches</option>' + Object.entries(P.coaches).map(([k, n]) => `<option value="${k}">${E.safe(n)}</option>`).join('');

  const when = c => `${E.cap(E.dateText(c.day, { weekday: 'long', day: 'numeric', month: 'short' }))} · ${E.time(c.start)}–${E.time(c.end)}`;
  const mineOn = (data, c) => data.me ? data.bookings.find(b => b.classId === c.id && b.studentId === data.me && ['booked', 'waitlist', 'checkedin'].includes(b.status)) : null;

  function spots(data, c) {
    const n = E.counts(data, c);
    if (E.started(data, c)) return '<span class="chip muted">' + E.icon('clock') + 'Ya empezó</span>';
    if (n.left === 0) return `<span class="chip warn">${E.icon('hourglass')}Lleno · ${n.wait} en espera</span>`;
    return `<span class="chip ${n.left <= 2 ? 'warn' : 'ok'}">${E.icon('people')}${n.left} ${n.left === 1 ? 'lugar' : 'lugares'}</span>`;
  }

  function renderList(data) {
    const days = E.openDays(data, 7);
    if (!days.includes(S.day)) S.day = days[0];
    $('#day-tabs').innerHTML = days.map(d => {
      const label = d === data.now.day ? 'Hoy' : E.cap(E.dateText(d, { weekday: 'short', day: undefined, month: undefined }).replace('.', ''));
      return `<button type="button" class="day" data-day="${d}" aria-pressed="${d === S.day}"><span>${label}</span><strong>${E.dateText(d, { weekday: undefined, day: 'numeric', month: 'short' }).replace('.', '')}</strong></button>`;
    }).join('');
    const list = E.classesOn(data, S.day).filter(c => (!S.type || c.type === S.type) && (!S.coach || c.coach === S.coach) && (!S.slot || (S.slot === 'am') === (c.start < 720)));
    $('#class-list').innerHTML = list.length ? list.map(c => {
      const mine = mineOn(data, c);
      const n = E.counts(data, c);
      let action;
      if (E.started(data, c)) action = '<span class="muted-text">Terminada o en curso</span>';
      else if (mine) action = `<a class="btn outline" href="#mis-reservas">${E.icon('check')}${mine.status === 'waitlist' ? 'En tu lista de espera' : 'Reservada: ver'}</a>`;
      else action = `<button type="button" class="btn primary" data-book="${c.id}" aria-label="${n.left ? 'Reservar' : 'Entrar a la lista de espera de'} ${E.safe(c.typeName)} de las ${E.time(c.start)}">${n.left ? 'Reservar' : 'Lista de espera'}</button>`;
      return `<article class="class-card${E.started(data, c) ? ' past' : ''}" data-cid="${c.id}"><div class="c-time"><strong>${E.time(c.start)}</strong><span>${c.end - c.start} min</span></div><div class="c-main"><h3>${E.safe(c.typeName)}</h3><p>Coach ${E.safe(c.coachName)}</p></div><div class="c-spots">${spots(data, c)}</div><div class="c-act">${action}</div></article>`;
    }).join('') : '<div class="empty"><p>Sin clases con estos filtros ese día.</p><button type="button" class="btn primary" data-clear>Quitar filtros</button></div>';
  }

  function renderPlans() {
    $('#plans').innerHTML = P.plans.map(p => `<article class="plan"><span class="demo-tag small">DEMO · precio de ejemplo</span><h3>${E.safe(p.name)}</h3><p>${E.safe(p.desc)}</p><p class="price">${E.money(p.price)} <small>MXN</small></p><p class="plan-meta">${p.classes == null ? 'Clases ilimitadas' : p.classes + (p.classes === 1 ? ' clase' : ' clases')} · vigencia ${p.days} días</p><a class="btn outline" target="_blank" rel="noopener" href="${E.wa('Hola, quiero informes del ' + p.name + ' en ' + P.name + ' (demo).')}">${E.icon('message')}Preguntar por WhatsApp</a></article>`).join('');
  }

  function renderMine(data) {
    const me = data.me && E.getStudent(data, data.me);
    if (!me) {
      $('#mis-sub').textContent = 'Aún no hay reservas en este navegador.';
      $('#mine').innerHTML = `<div class="empty"><p>Reserva una clase o busca con tu teléfono.</p><form id="lookup" novalidate><label>Teléfono<input name="phone" inputmode="tel" autocomplete="tel" placeholder="555 010 1000"></label><label>Nombre con el que reservaste<input name="name" autocomplete="name" maxlength="60" placeholder="Ximena Aguilar"></label><p class="field-hint">DEMO: sin verificación real. En producción: acceso con código por WhatsApp.</p><button class="btn outline" type="submit">Buscar mis reservas</button><p class="field-error" id="lookup-err" role="alert"></p></form></div>`;
      return;
    }
    $('#mis-sub').textContent = `Reservas de ${me.name}.`;
    const mine = data.bookings.filter(b => b.studentId === me.id).map(b => ({ b, c: E.getClass(data, b.classId) })).filter(x => x.c).sort((x, y) => (x.b.status === 'cancelled') - (y.b.status === 'cancelled') || x.c.day.localeCompare(y.c.day) || x.c.start - y.c.start);
    $('#mine').innerHTML = mine.length ? '<ul class="mine-list">' + mine.map(({ b, c }) => {
      const open = ['booked', 'waitlist'].includes(b.status) && !E.started(data, c);
      const pos = b.status === 'waitlist' ? ` · lugar ${data.bookings.filter(x => x.classId === c.id && x.status === 'waitlist' && x.ts <= b.ts).length}` : '';
      return `<li class="mine-item"><div><strong>${E.safe(c.typeName)}</strong><p>${when(c)} · Coach ${E.safe(c.coachName)}</p>${E.chip(b.status)}${pos}${b.promoted ? ' · subiste de la lista de espera' : ''}${b.late ? ' · cancelada tarde' + (b.charged ? ', se descontó la clase' : '') : ''}</div>${open ? `<button type="button" class="btn outline" data-cancel="${b.id}">Cancelar reserva</button>` : ''}</li>`;
    }).join('') + `</ul><p class="policy">${E.icon('info')}Política de ejemplo: cancela hasta ${P.policyHours} horas antes sin costo. Después se descuenta la clase del paquete.</p><p class="policy">${E.icon('info')}DEMO: sin verificación real. En producción: acceso con código por WhatsApp.</p>` : '<div class="empty"><p>Sin reservas todavía. Elige una clase del horario.</p><a class="btn primary" href="#horario">Ver horario</a></div>';
  }

  function render() {
    const data = E.load(pid);
    E.keepFocus(() => { renderList(data); renderMine(data); }, '#t-horario');
  }

  /* ---- diálogo de reserva (2 pasos + confirmación) ---- */
  const openDialog = () => { if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', ''); };
  const closeDialog = () => { if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); afterClose(); };

  function summary(data, c) {
    return `<div class="summary"><strong>${E.safe(c.typeName)}</strong><span>${when(c)}</span><span>Coach ${E.safe(c.coachName)}</span>${spots(data, c)}</div>`;
  }

  function drawDialog() {
    const data = E.load(pid);
    const c = E.getClass(data, D.classId);
    const full = E.counts(data, c).left === 0;
    const head = (t, step) => `<header class="dlg-head"><div><h2 id="dialog-title" tabindex="-1">${t}</h2>${step ? `<p class="step">Paso ${step} de 2</p>` : ''}</div><button type="button" class="btn outline compact" data-close>Cerrar</button></header>`;
    if (D.step === 1) {
      body.innerHTML = `${head(full ? 'Entrar a la lista de espera' : 'Reservar clase', 1)}${summary(data, c)}
        <ul class="facts">
          <li>${E.icon('clock')}<span><strong>Política de cancelación (ejemplo).</strong> Cancela hasta ${P.policyHours} horas antes sin costo. Después se descuenta la clase de tu paquete.</span></li>
          <li>${E.icon('ticket')}<span><strong>Pago.</strong> Con tu paquete o clase suelta de ${E.money(P.plans[0].price)} (DEMO), se cobra en recepción.</span></li>
          ${full ? `<li>${E.icon('hourglass')}<span><strong>Cómo funciona la espera.</strong> Si alguien cancela, subes solo y recibes aviso por WhatsApp.</span></li>` : ''}
        </ul>
        <div class="dlg-actions"><button type="button" class="btn primary" data-next>Continuar con mis datos${E.icon('right')}</button></div>`;
    } else if (D.step === 2) {
      const err = D.error || {};
      body.innerHTML = `${head('Tus datos', 2)}${summary(data, c)}
        <form id="book-form" novalidate>
          <label for="f-name">Nombre</label><input id="f-name" name="name" autocomplete="name" value="${E.safe(D.name || '')}" aria-describedby="e-name" ${err.name ? 'aria-invalid="true"' : ''}><p class="field-error" id="e-name" role="alert">${E.safe(err.name || '')}</p>
          <label for="f-phone">Teléfono (10 dígitos)</label><input id="f-phone" name="phone" inputmode="tel" autocomplete="tel" value="${E.safe(D.phone || '')}" aria-describedby="e-phone h-phone" ${err.phone ? 'aria-invalid="true"' : ''}><p class="field-hint" id="h-phone">Para probar con una alumna de ejemplo: Ximena Aguilar · 555 010 1000.</p><p class="field-error" id="e-phone" role="alert">${E.safe(err.phone || '')}</p>
          <p class="field-error" role="alert">${E.safe(err.other || '')}</p>
          <div class="dlg-actions two"><button type="button" class="btn outline" data-back>${E.icon('left')}Atrás</button><button type="submit" class="btn primary">${full ? 'Anotarme en la espera' : 'Confirmar reserva'}</button></div>
        </form>`;
    } else {
      const r = D.result;
      const waitlist = r.booking.status === 'waitlist';
      const text = waitlist
        ? `Hola, soy ${r.student.name}. Quedé en la lista de espera (lugar ${r.position}) de ${r.cls.typeName}, ${when(r.cls)}, en ${P.name}. (DEMO)`
        : `Hola, soy ${r.student.name}. Reservé ${r.cls.typeName}, ${when(r.cls)}, en ${P.name}. (DEMO)`;
      body.innerHTML = `${head(waitlist ? 'Estás en la lista de espera' : 'Reserva confirmada')}${summary(data, r.cls)}
        <p class="status-line">${E.chip(r.booking.status)}${waitlist ? ` Lugar ${r.position} en la espera.` : ` Referencia ${r.booking.id}.`}</p>
        <h3 class="sub">Qué sigue</h3>
        <ol class="next">${waitlist
          ? '<li>Si alguien cancela, subes automáticamente.</li><li>Te avisamos por WhatsApp apenas se libere el lugar.</li><li>Puedes salir de la espera en Mis reservas.</li>'
          : `<li>Llega 10 minutos antes y avisa en recepción.</li><li>Cancela en Mis reservas hasta ${P.policyHours} horas antes sin costo.</li><li>Si tienes paquete, la clase se descuenta al llegar.</li>`}</ol>
        <div class="dlg-actions two"><a class="btn outline" target="_blank" rel="noopener" href="${E.wa(text)}">${E.icon('message')}Enviar por WhatsApp</a><button type="button" class="btn primary" data-mine>Ver mis reservas</button></div>`;
    }
    const t = $('#dialog-title');
    if (t) t.focus();
  }

  function openBooking(classId) {
    const data = E.load(pid);
    const me = data.me && E.getStudent(data, data.me);
    D = { classId, step: 1, name: me ? me.name : '', phone: me ? me.phone : '', error: null, result: null, undo: null };
    drawDialog();
    openDialog();
  }

  function submitBooking(form) {
    D.name = form.name.value;
    D.phone = form.phone.value;
    try {
      const run = E.act(pid, data => E.reserve(data, D.classId, D.name, D.phone));
      D.result = run.result;
      D.undo = run.undo;
      D.step = 3;
      D.error = null;
    } catch (e) {
      D.error = e.code === 'name' ? { name: e.message } : e.code === 'phone' ? { phone: e.message } : { other: e.message };
    }
    drawDialog();
    if (D.error) { const f = D.error.name ? '#f-name' : D.error.phone ? '#f-phone' : null; if (f) $(f).focus(); }
    render();
  }

  dialog.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !D) return;
    if (b.hasAttribute('data-close')) closeDialog();
    if (b.hasAttribute('data-next')) { D.step = 2; drawDialog(); }
    if (b.hasAttribute('data-back')) { D.name = $('#f-name').value; D.phone = $('#f-phone').value; D.step = 1; D.error = null; drawDialog(); }
    if (b.hasAttribute('data-mine')) { closeDialog(); location.hash = 'mis-reservas'; }
  });
  dialog.addEventListener('submit', e => { e.preventDefault(); if (D) submitBooking(e.target); });
  function afterClose() {
    if (!D) return;
    if (D.step === 3) {
      const b = D.result.booking;
      E.toast(b.status === 'waitlist' ? 'Hecho: estás en la lista de espera' : 'Hecho: reserva guardada', D.undo);
    }
    const cid = D.classId;
    D = null;
    render();
    const t = document.querySelector('[data-cid="' + cid + '"] .c-act .btn');
    if (t) t.focus({ preventScroll: true });
  }
  dialog.addEventListener('close', afterClose); // Esc o cierre nativo; closeDialog también la llama (idempotente)

  /* ---- eventos de la página ---- */
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.day) { S.day = b.dataset.day; render(); }
    if (b.dataset.book) openBooking(b.dataset.book);
    if (b.hasAttribute('data-clear')) { S.type = S.coach = S.slot = ''; ['#f-type', '#f-coach', '#f-slot'].forEach(s => { $(s).value = ''; }); render(); }
    if (b.dataset.cancel) {
      const data = E.load(pid);
      const bk = data.bookings.find(x => x.id === b.dataset.cancel);
      const c = bk && E.getClass(data, bk.classId);
      const charge = !!(c && bk && E.willCharge(data, bk));
      if (!window.confirm(charge ? `Faltan menos de ${P.policyHours} horas: se descuenta la clase de tu paquete. ¿Cancelar la reserva?` : '¿Cancelar esta reserva? Tu lugar queda disponible para otra persona.')) return;
      try {
        const run = E.act(pid, d => E.cancel(d, b.dataset.cancel));
        E.toast(run.result.booking.charged ? 'Hecho: reserva cancelada, se descontó la clase' : 'Hecho: reserva cancelada', run.undo);
      } catch (err) { E.toast(err.message); }
      render();
    }
  });
  $('#f-type').addEventListener('change', e => { S.type = e.target.value; render(); });
  $('#f-coach').addEventListener('change', e => { S.coach = e.target.value; render(); });
  $('#f-slot').addEventListener('change', e => { S.slot = e.target.value; render(); });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'lookup') return;
    e.preventDefault();
    const phone = E.digits(e.target.phone.value);
    const found = E.findStudent(E.load(pid), phone, e.target.name.value);
    if (!found) { $('#lookup-err').textContent = 'No encontramos esa combinación de teléfono y nombre. Escríbelos igual que al reservar.'; return; }
    E.act(pid, d => { d.me = found.id; });
    render();
  });
  E.bindToast(render);
  window.addEventListener('storage', render);
  render();
  window.Reserva = { render, openBooking };
})();
