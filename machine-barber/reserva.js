'use strict';

/* Vista del cliente: flujo de reserva en 4 pasos, tarjeta de lealtad y Mis citas. */
(function () {
  const B = Barber, esc = B.safe, $ = id => document.getElementById(id);
  const S = { step: 1, service: null, barber: 'any', day: null, start: null, name: '', phone: '', error: '', errorField: '', done: null };
  const M = { cid: null, name: '', phone: '', error: '' };
  const STEPS = ['Servicio', 'Barbero', 'Día y hora', 'Tus datos'];

  const dayLabel = (data, d) => d === data.now.day ? 'Hoy' : d === B.addDays(data.now.day, 1) ? 'Mañana' : B.cap(B.dateText(d, { weekday: 'short', day: undefined, month: undefined }).replace('.', ''));
  const longDay = d => B.cap(B.dateText(d));
  const when = (data, d, t) => (d === data.now.day ? 'hoy' : d === B.addDays(data.now.day, 1) ? 'mañana' : B.dateText(d, { weekday: 'long', day: 'numeric', month: 'short' })) + ' a las ' + B.time(t);

  function progress() {
    return '<p class="step-n">Paso ' + S.step + ' de 4 · ' + STEPS[S.step - 1] + '</p><ol class="steps" aria-hidden="true">' +
      STEPS.map((s, i) => '<li class="' + (i + 1 < S.step ? 'past' : i + 1 === S.step ? 'now' : '') + '"></li>').join('') + '</ol>';
  }
  const nav = (canNext, nextLabel) => '<div class="actions sticky">' +
    (S.step > 1 ? '<button type="button" class="btn outline" data-act="back"><span data-i="left"></span>Atrás</button>' : '') +
    '<button type="button" class="btn primary" data-act="next"' + (canNext ? '' : ' disabled') + '>' + esc(nextLabel || 'Continuar') + B.icon('right') + '</button></div>';

  function stepService() {
    return '<h3 id="step-h" tabindex="-1">Elige el servicio</h3><div class="grid-cards" role="group" aria-labelledby="step-h">' +
      B.SIDS.map(id => { const s = B.SERVICES[id], on = S.service === id; return '<button type="button" class="opt" data-svc="' + id + '" aria-pressed="' + on + '">' +
        '<span class="opt-t">' + esc(s.name) + '</span><span class="opt-d">' + esc(s.desc) + '</span>' +
        '<span class="opt-m">' + s.dur + ' min · ' + B.money(s.price) + ' <i>DEMO</i></span>' + (on ? '<span class="opt-ok">' + B.icon('check') + 'Elegido</span>' : '') + '</button>'; }).join('') +
      '</div>' + nav(!!S.service);
  }

  function stepBarber(data) {
    const nxt = id => { const n = B.nextSlot(data, S.service, id); return n ? 'Próximo hueco: ' + when(data, n.day, n.start) : 'Sin horarios en 14 días'; };
    const card = (id, title, sub) => { const on = S.barber === id; return '<button type="button" class="opt" data-bar="' + id + '" aria-pressed="' + on + '">' +
      '<span class="opt-t">' + esc(title) + '</span><span class="opt-d">' + esc(sub) + '</span><span class="opt-m">' + esc(nxt(id)) + '</span>' + (on ? '<span class="opt-ok">' + B.icon('check') + 'Elegido</span>' : '') + '</button>'; };
    return '<h3 id="step-h" tabindex="-1">Elige con quién</h3><div class="grid-cards" role="group" aria-labelledby="step-h">' +
      card('any', 'Primero disponible', 'Te asignamos a quien esté libre a la hora que elijas.') +
      B.BIDS.map(id => card(id, B.BARBERS[id].name, B.BARBERS[id].spec + ' · DEMO')).join('') + '</div>' + nav(true);
  }

  function stepTime(data) {
    const days = Array.from({ length: B.SPAN }, (_, i) => B.addDays(data.now.day, i));
    if (!S.day) S.day = days[0];
    const counts = {};
    days.forEach(d => { counts[d] = B.slots(data, d, S.service, S.barber).length; });
    const list = B.slots(data, S.day, S.service, S.barber);
    const group = (title, a, b) => { const g = list.filter(x => x.start >= a && x.start < b); return g.length ? '<h4>' + title + '</h4><div class="slots">' + g.map(x =>
      '<button type="button" class="slot" data-slot="' + x.start + '" aria-pressed="' + (S.start === x.start) + '"><b>' + B.time(x.start) + '</b>' + (S.barber === 'any' ? '<small>' + esc(B.BARBERS[x.barber].short) + '</small>' : '') + '</button>').join('') + '</div>' : ''; };
    return '<h3 id="step-h" tabindex="-1">Elige día y hora</h3><p class="muted">Abierto todos los días de 10:00 a 21:00. Solo ves horarios libres.</p>' +
      '<div class="days" role="group" aria-label="Días">' + days.map(d => '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + (S.day === d) + '"' + (counts[d] ? '' : ' disabled') + '>' +
        '<span>' + esc(dayLabel(data, d)) + '</span><b>' + Number(d.slice(8)) + '</b><small>' + (counts[d] ? counts[d] + ' libres' : 'Sin lugar') + '</small></button>').join('') + '</div>' +
      '<p class="sel-day">' + esc(longDay(S.day)) + '</p>' +
      (list.length ? group('Mañana', 0, 780) + group('Tarde', 780, 1080) + group('Noche', 1080, 1440)
        : '<p class="empty">' + B.icon('info') + 'No quedan horarios este día. Prueba otro día o elige "Primero disponible".</p>') +
      nav(S.start != null);
  }

  function stepData(data) {
    const s = B.SERVICES[S.service], slot = B.slots(data, S.day, S.service, S.barber).find(x => x.start === S.start);
    if (!slot) return '<h3 id="step-h" tabindex="-1">Ese horario ya no está libre</h3><p>Elige otro horario.</p><div class="actions"><button type="button" class="btn primary" data-act="back">Elegir otro horario</button></div>';
    const err = f => S.errorField === f ? ' aria-invalid="true" aria-describedby="form-err"' : '';
    return '<h3 id="step-h" tabindex="-1">Confirma tus datos</h3>' +
      '<dl class="sum"><div><dt>Servicio</dt><dd>' + esc(s.name) + ' · ' + s.dur + ' min · ' + B.money(s.price) + ' <i>DEMO</i></dd></div><div><dt>Barbero</dt><dd>' + esc(B.BARBERS[slot.barber].name) + (S.barber === 'any' ? ' (primero disponible)' : '') + '</dd></div>' +
      '<div><dt>Cuándo</dt><dd>' + esc(B.cap(when(data, S.day, S.start))) + '</dd></div></dl>' +
      '<form id="book-form" novalidate><label for="f-name">Nombre</label><input id="f-name" name="name" autocomplete="name" value="' + esc(S.name) + '"' + err('name') + '>' +
      '<label for="f-phone">Teléfono (10 dígitos)</label><input id="f-phone" name="phone" inputmode="tel" autocomplete="tel" value="' + esc(S.phone) + '"' + err('phone') + '>' +
      '<p id="form-err" class="form-err" role="alert">' + (S.error ? B.icon('alert') + esc(S.error) : '') + '</p>' +
      '<div class="actions sticky"><button type="button" class="btn outline" data-act="back"><span data-i="left"></span>Atrás</button><button type="submit" class="btn primary">' + B.icon('check') + 'Confirmar cita</button></div></form>';
  }

  function confirmation(data) {
    const d = S.done, a = d.appt, c = B.getClient(data, a.clientId) || d.client, s = B.SERVICES[a.service], br = B.BARBERS[a.barber];
    const msg = 'Hola, soy ' + c.name + '. Reservé en Machine Barber Shop (demo): ' + s.name + ' con ' + br.name + ', ' + when(data, a.day, a.start) + '. Folio ' + a.id + '.';
    return '<div class="confirm"><p class="ok-line">' + B.icon('done') + 'Cita confirmada</p><h3 id="step-h" tabindex="-1">' + esc(B.cap(when(data, a.day, a.start))) + '</h3>' +
      '<dl class="sum"><div><dt>Servicio</dt><dd>' + esc(s.name) + ' · ' + s.dur + ' min</dd></div><div><dt>Barbero</dt><dd>' + esc(br.name) + '</dd></div><div><dt>Folio</dt><dd>' + esc(a.id) + '</dd></div></dl>' +
      '<div class="actions"><a class="btn primary" target="_blank" rel="noopener" href="' + esc(B.wa(msg)) + '">' + B.icon('message') + 'Avisar por WhatsApp</a>' +
      '<button type="button" class="btn outline" data-act="again">' + B.icon('plus') + 'Reservar otra cita</button></div>' +
      '<p class="muted small">El botón abre WhatsApp con el texto ya escrito para que lo envíes tú. No se manda nada solo.</p>' +
      '<div class="loyal-wrap">' + B.loyalty(c) + '</div></div>';
  }

  function renderFlow() {
    const data = B.load();
    let html;
    if (S.done) html = confirmation(data);
    else html = progress() + (S.step === 1 ? stepService() : S.step === 2 ? stepBarber(data) : S.step === 3 ? stepTime(data) : stepData(data));
    $('flow').innerHTML = html;
    $('flow').querySelectorAll('[data-i]').forEach(e => { e.innerHTML = B.icon(e.dataset.i); });
  }

  function renderLoyalty() {
    const c = B.getClient(B.load(), M.cid || B.load().me);
    $('loyalty').innerHTML = B.loyalty(c, !c);
  }

  function renderMine() {
    const data = B.load(), c = B.getClient(data, M.cid);
    if (!c) {
      $('mine').innerHTML = '<form id="find-form" class="find" novalidate><div><label for="m-name">Nombre</label><input id="m-name" autocomplete="name" value="' + esc(M.name) + '"></div>' +
        '<div><label for="m-phone">Teléfono</label><input id="m-phone" inputmode="tel" autocomplete="tel" value="' + esc(M.phone) + '"></div>' +
        '<button type="submit" id="m-go" class="btn primary">' + B.icon('search') + 'Ver mis citas</button><p class="form-err" role="alert">' + (M.error ? B.icon('alert') + esc(M.error) : '') + '</p></form>';
      return;
    }
    const up = B.upcoming(data, c.id);
    const hist = c.hist.slice(0, 3);
    $('mine').innerHTML = '<div class="mine-head"><p><b>' + esc(c.name) + '</b> · DEMO</p><button type="button" class="btn outline compact" data-act="other">Cambiar de persona</button></div>' +
      (up.length ? '<ul class="appts">' + up.map(a => '<li><div><b>' + esc(B.cap(when(data, a.day, a.start))) + '</b><span>' + esc(B.SERVICES[a.service].name) + ' con ' + esc(B.BARBERS[a.barber].name) + '</span>' + B.chip(a.status) + '</div>' +
        (a.status === 'booked' ? '<button type="button" class="btn outline" data-cancel="' + a.id + '">' + B.icon('close') + 'Cancelar cita</button>' : '<span class="muted small">Ya llegaste. Pide cambios en la barbería.</span>') + '</li>').join('') + '</ul>'
        : '<p class="empty">' + B.icon('calendar') + 'No tienes citas próximas. <a href="#reservar">Reservar cita</a></p>') +
      (hist.length ? '<h3 class="mini">Últimas visitas</h3><ul class="plain hist">' + hist.map(h => '<li>' + esc(B.cap(B.dateText(h.day, { weekday: undefined, year: 'numeric' }))) + ' · ' + esc(B.SERVICES[h.service].name) + ' · ' + esc(B.BARBERS[h.barber].short) + '</li>').join('') + '</ul>' : '');
  }

  function renderAll(fallback) { B.keepFocus(() => { renderFlow(); renderMine(); renderLoyalty(); }, typeof fallback === 'string' ? fallback : '#step-h'); }

  /* ---------- Eventos ---------- */
  function goStep(n) { S.step = n; S.error = ''; S.errorField = ''; renderAll(); const h = $('step-h'); if (h) h.focus({ preventScroll: false }); }

  $('flow').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.svc) { S.service = t.dataset.svc; S.day = null; S.start = null; renderAll(); return; }
    if (t.dataset.bar) { S.barber = t.dataset.bar; S.start = null; renderAll(); return; }
    if (t.dataset.day) { S.day = t.dataset.day; S.start = null; renderAll(); return; }
    if (t.dataset.slot) { S.start = Number(t.dataset.slot); renderAll(); return; }
    if (t.dataset.act === 'next' && !t.disabled) goStep(S.step + 1);
    else if (t.dataset.act === 'back') goStep(S.step - 1);
    else if (t.dataset.act === 'again') { Object.assign(S, { step: 1, service: null, barber: 'any', day: null, start: null, done: null }); goStep(1); }
  });

  $('flow').addEventListener('submit', e => {
    e.preventDefault();
    S.name = $('f-name').value; S.phone = $('f-phone').value;
    try {
      const run = B.act(data => B.book(data, { service: S.service, barber: S.barber, day: S.day, start: S.start, name: S.name, phone: S.phone }));
      S.done = { appt: run.result.appt, client: run.result.client }; M.cid = run.result.client.id; S.error = '';
      B.toast('Cita confirmada', () => { const ok = run.undo(); if (ok !== false) { S.done = null; S.step = 4; M.cid = null; } return ok; });
      renderAll(); const h = $('step-h'); if (h) h.focus();
    } catch (err) {
      S.error = err.message; S.errorField = err.code === 'name' || err.code === 'phone' ? err.code : '';
      renderAll(); const f = S.errorField && $(S.errorField === 'name' ? 'f-name' : 'f-phone'); if (f) f.focus();
      if (err.code === 'slot' || err.code === 'dup') B.toast(err.message);
    }
  });

  $('mine').addEventListener('submit', e => {
    e.preventDefault();
    M.name = $('m-name').value; M.phone = $('m-phone').value;
    const c = B.findClient(B.load(), M.phone, M.name);
    if (!c) { M.error = 'No encontramos citas con ese nombre y teléfono. Revisa los datos.'; renderMine(); return; }
    M.cid = c.id; M.error = ''; renderAll('#t-cit');
  });
  $('mine').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.act === 'other') { M.cid = null; M.name = M.phone = ''; renderAll('#t-cit'); return; }
    if (t.dataset.cancel) {
      const d0 = B.load(), a0 = B.getAppt(d0, t.dataset.cancel);
      if (a0 && !window.confirm('¿Cancelar tu cita ' + when(d0, a0.day, a0.start) + '? Podrás deshacerlo unos segundos.')) return;
      try {
        const run = B.act(data => B.cancel(data, t.dataset.cancel));
        B.toast('Cita cancelada', run.undo);
      } catch (err) { B.toast(err.message); }
      renderAll('#t-cit');
    }
  });

  window.addEventListener('storage', e => { if (e.key === 'machine-barber-demo-v1') renderAll(); });
  B.bindToast(() => renderAll());
  B.hydrate();
  $('map').src = 'https://www.google.com/maps?q=' + encodeURIComponent(B.PLACE.mapAddress) + '&output=embed';
  $('route').href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(B.PLACE.mapAddress);
  const q = new URLSearchParams(location.search);
  if (q.get('svc') && B.SERVICES[q.get('svc')]) { S.service = q.get('svc'); S.step = Number(q.get('paso')) || 2; }
  M.cid = B.load().me;
  renderAll();
})();
