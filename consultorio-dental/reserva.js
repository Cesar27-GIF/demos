'use strict';

/* Sitio del paciente: servicios, agendar cita (sede, consulta, paciente, día/hora), confirmación, preguntas y mapa. */
(() => {
  const C = window.Clinica;
  const pid = C.presetId();
  const P = C.PRESETS[pid];
  const $ = id => document.getElementById(id);
  const S = { sede: P.sedes.length === 1 ? P.sedes[0].id : null, type: null, day: null, start: null, map: P.sedes[0].id, showForm: false };
  const form = $('form');

  C.hydrate(pid);

  /* ---------- Contenido estático del preset ---------- */
  $('services').innerHTML = P.services.map(s => `<li class="card"><span class="ico">${C.icon(s.icon)}</span><h3>${C.safe(s.name)}</h3><p>${C.safe(s.desc)}</p>
    <p class="meta"><span class="tag ${s.real ? 'real' : ''}">${s.real ? 'Real' : 'DEMO'}</span> Precio por confirmar</p></li>`).join('');

  const faq = [
    ['¿Cómo agendo mi cita?', 'Elige sede, tipo de consulta, día y hora en esta página. En la demo la cita queda "Por confirmar" hasta que el consultorio la confirme.'],
    ['¿Qué llevo a mi primera cita?', 'Identificación oficial y, si las tienes, radiografías previas y la lista de medicamentos que tomas. Al agendar te mostramos qué llevar según la consulta (texto DEMO).'],
    ['¿Atienden urgencias?', 'Por confirmar con el consultorio. Si tienes dolor fuerte, elige Urgencia al agendar y pregunta por WhatsApp.'],
    [P.id === 'muelita' ? '¿Atienden a niñas y niños?' : '¿Atienden a niñas y niños?', P.id === 'muelita' ? 'Sí, el consultorio ofrece odontopediatría. Elige esa consulta al agendar.' : 'Por confirmar con el consultorio.'],
    ['¿Cuáles son las formas de pago?', 'Por confirmar con el consultorio.'],
    ['¿Puedo cambiar o cancelar mi cita?', 'Sí. Desde la confirmación en esta página puedes cancelarla, o avisar por WhatsApp. El plazo mínimo de aviso está por confirmar.']
  ];
  if (P.sedes.length > 1) faq.splice(1, 0, ['¿En qué sede me atienden?', 'La Dra. Bañuelos atiende en Tlaxcala y en San Andrés Cholula, en días distintos (días de ejemplo DEMO). Al elegir sede solo verás los horarios de esa sede.']);
  $('faq').innerHTML = faq.map(([q, a]) => `<details><summary>${C.safe(q)}</summary><p>${C.safe(a)}</p></details>`).join('');

  const mapUrl = s => 'https://www.google.com/maps?q=' + encodeURIComponent(s.q) + '&output=embed';
  const routeUrl = s => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(s.q);
  function renderMap() {
    const s = C.getSede(P, S.map);
    $('map-tabs').innerHTML = P.sedes.length > 1 ? P.sedes.map(x => `<button type="button" class="opt" data-map="${x.id}" aria-pressed="${x.id === S.map}">${C.icon('pin')}${C.safe(x.name)}</button>`).join('') : '';
    $('map-info').innerHTML = `<h3>${C.safe(s.name)}</h3><p>${C.safe(s.address)}</p><p class="meta">Horario de ejemplo (DEMO): ${C.safe(C.hoursText(s))}. Horario real: [POR CONFIRMAR].</p>
      <a class="btn primary" href="${routeUrl(s)}" target="_blank" rel="noopener">${C.icon('right')}Cómo llegar</a>`;
    const f = $('map');
    if (f.dataset.src !== mapUrl(s)) { f.dataset.src = mapUrl(s); f.src = mapUrl(s); }
  }
  $('map-tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-map]');
    if (!b) return;
    S.map = b.dataset.map;
    C.keepFocus(renderMap, '#map-tabs button');
  });

  /* ---------- Formulario ---------- */
  const kind = () => form.elements.kind.value;
  function renderSede() {
    $('sede-opts').innerHTML = P.sedes.length === 1
      ? `<p class="fixed">${C.icon('pin')}<span><strong>${C.safe(P.sedes[0].name)}</strong> · ${C.safe(P.sedes[0].address)}</span></p>`
      : P.sedes.map(s => `<button type="button" class="opt" data-sede="${s.id}" aria-pressed="${s.id === S.sede}">${C.icon('pin')}<span><strong>${C.safe(s.name)}</strong><small>${C.safe(s.address)}</small></span></button>`).join('');
  }
  function renderTypes() {
    $('type-opts').innerHTML = P.typeIds.map(id => { const t = C.TYPES[id]; return `<button type="button" class="opt" data-type="${id}" aria-pressed="${id === S.type}"><span><strong>${C.safe(t.name)}</strong><small>${t.confirm ? 'Disponibilidad por confirmar' : t.dur + ' min · ' + C.safe(t.desc)}</small>${P.realTypes.includes(id) || t.confirm ? '' : '<small><span class="tag">DEMO</span> Servicio de ejemplo</small>'}</span></button>`; }).join('');
    const t = C.TYPES[S.type];
    const note = $('type-note');
    note.hidden = !(t && t.confirm);
    if (t && t.confirm) note.innerHTML = `<p>${C.icon('info')}Si se atienden urgencias y en qué horario está <strong>por confirmar</strong>. No hay agenda en línea para urgencias: escribe al consultorio y pregunta.</p><a class="btn primary" href="${C.waUrgent(P)}" target="_blank" rel="noopener">${C.icon('message')}Preguntar por WhatsApp</a>`;
  }
  function renderWhen() {
    const t = S.type && C.TYPES[S.type];
    const ready = S.sede && t && !t.confirm;
    $('f-when').hidden = $('f-who').hidden = $('submit').hidden = !(t ? !t.confirm : true);
    if (!ready) { $('days').innerHTML = ''; $('slots').innerHTML = `<p class="meta">${C.icon('info')}Elige ${S.sede ? 'el tipo de consulta' : 'la sede y el tipo de consulta'} para ver horarios.</p>`; return; }
    const data = C.load(pid);
    const days = C.openDays(data, S.sede, S.type);
    if (!days.includes(S.day)) { S.day = days[0] || null; S.start = null; }
    if (!days.length) { $('days').innerHTML = ''; $('slots').innerHTML = '<div class="empty"><p>Sin horarios disponibles en los próximos días para esta sede. Escribe por WhatsApp y te ayudamos.</p></div>'; return; }
    $('days').innerHTML = days.map(d => `<button type="button" class="opt day" data-day="${d}" aria-pressed="${d === S.day}"><strong>${C.safe(C.dayShort(data, d))}</strong></button>`).join('');
    const slots = C.availability(data, S.sede, S.type, S.day);
    if (!slots.some(x => x.start === S.start && x.free)) S.start = null;
    $('slots').innerHTML = slots.map(x => x.free
      ? `<button type="button" class="slot" data-start="${x.start}" aria-pressed="${x.start === S.start}">${C.time(x.start)}</button>`
      : `<button type="button" class="slot" disabled aria-label="${C.time(x.start)}, ocupado">${C.time(x.start)}<small>Ocupado</small></button>`).join('');
  }
  function renderKind() {
    const rec = kind() === 'recurrente';
    $('name-field').hidden = rec;
    $('kind-hint').innerHTML = rec ? 'DEMO: para probar paciente recurrente usa el teléfono 555 010 1002. En producción: verificación con código por WhatsApp.' : 'Usaremos tu teléfono para confirmar la cita por WhatsApp.';
  }
  const render = () => C.keepFocus(() => { renderSede(); renderTypes(); renderWhen(); renderKind(); }, '#t-ag');

  form.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.type === 'submit') return;
    if (b.dataset.sede) { S.sede = b.dataset.sede; S.day = S.start = null; S.map = S.sede; renderMap(); }
    if (b.dataset.type) { S.type = b.dataset.type; S.start = null; }
    if (b.dataset.day) { S.day = b.dataset.day; S.start = null; }
    if (b.dataset.start) S.start = Number(b.dataset.start);
    clearErr();
    render();
  });
  form.addEventListener('change', e => { if (e.target.name === 'kind') { clearErr(); renderKind(); } });

  function clearErr() {
    $('err').hidden = true;
    ['name', 'phone'].forEach(f => { $(f + '-err').hidden = true; $(f).removeAttribute('aria-invalid'); });
  }
  function showErr(e) {
    clearErr();
    if (e.code === 'name' || e.code === 'phone') {
      const m = $(e.code + '-err');
      m.textContent = e.message; m.hidden = false;
      $(e.code).setAttribute('aria-invalid', 'true');
      $(e.code).focus();
      return;
    }
    const el = $('err');
    el.innerHTML = C.icon('alert') + C.safe(e.message);
    el.hidden = false;
    if (['slot', 'past', 'taken'].includes(e.code)) { S.start = null; renderWhen(); }
    el.scrollIntoView({ block: 'nearest' });
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    try {
      const r = C.act(pid, d => C.book(d, { sede: S.sede, type: S.type, kind: kind(), day: S.day, start: S.start, name: $('name').value, phone: $('phone').value }));
      S.showForm = false;
      clearErr();
      $('name').value = $('phone').value = '';
      renderDone(true);
      C.toast('Hecho: cita agendada', () => { const ok = r.undo(); return ok; });
    } catch (err) { showErr(err); }
  });

  /* ---------- Confirmación / mi cita ---------- */
  function renderDone(focus) {
    const data = C.load(pid);
    const a = data.me && C.getAppt(data, data.me);
    const live = a && ['programada', 'confirmada', 'llego', 'enconsulta'].includes(a.status);
    const ended = a && !live && S.ack !== a.id;
    const box = $('done');
    form.hidden = !!(live || ended) && !S.showForm;
    box.hidden = !((live || ended) && !S.showForm);
    if (box.hidden) { render(); renderMap(); return; }
    if (ended) {
      const msg = { cancelada: 'El consultorio canceló tu cita. Puedes agendar otra.', noshow: 'El consultorio registró que no llegaste a tu cita. Puedes agendar otra.', terminada: 'Tu consulta ya quedó registrada como terminada.' }[a.status];
      box.innerHTML = `<h3 id="done-t">${C.icon('info')}Cambió el estado de tu cita</h3><p>${C.safe(C.cap(C.dateText(a.day, { weekday: 'long', day: 'numeric', month: 'long' })))}, ${C.time(a.start)} · ${C.chip(a.status)}</p><p>${msg}</p>
        <button type="button" class="btn primary" data-act="again">${C.icon('plus')}Agendar otra cita</button>`;
      if (focus) box.focus();
      return;
    }
    const t = C.TYPES[a.type];
    const sede = C.getSede(P, a.sede);
    const p = C.getPatient(data, a.patientId);
    box.innerHTML = `<h3 id="done-t">${C.icon('done')}Tu cita quedó agendada</h3>
      <p class="big-when">${C.safe(C.cap(C.dateText(a.day, { weekday: 'long', day: 'numeric', month: 'long' })))}, ${C.time(a.start)}</p>
      <p>${a.kind === 'recurrente' ? 'Paciente recurrente' : C.safe(p.name)} · ${C.safe(t.name)} · ${C.safe(sede.name)}</p>
      <p>${C.chip(a.status)} <span class="meta">${a.status === 'programada' ? 'El consultorio la confirmará por WhatsApp.' : ''}</span></p>
      <p class="meta">${C.safe(sede.address)}</p>
      ${t.bring.length ? `<h4>Qué llevar</h4><ul class="bring">${t.bring.map(x => `<li>${C.icon('check')}${C.safe(x)}</li>`).join('')}</ul>` : ''}
      <div class="hero-cta">
        <a class="btn primary" href="${C.waBooked(data, a)}" target="_blank" rel="noopener">${C.icon('message')}Enviar por WhatsApp</a>
        <button type="button" class="btn outline" data-act="again">${C.icon('plus')}Agendar otra cita</button>
        <button type="button" class="btn outline" data-act="cancel" data-id="${a.id}">Cancelar cita</button>
      </div>
      <p class="meta">El WhatsApp se abre sin destinatario porque el número del consultorio está por confirmar.</p>`;
    if (focus) $('done-t').parentElement.focus();
  }
  $('done').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    if (b.dataset.act === 'again') { S.showForm = true; const d0 = C.load(pid); if (d0.me) S.ack = d0.me; renderDone(); $('f-sede').scrollIntoView({ block: 'start' }); }
    if (b.dataset.act === 'cancel') {
      if (!window.confirm('¿Cancelar tu cita?')) return;
      try {
        const r = C.act(pid, d => C.advance(d, b.dataset.id, 'cancel'));
        S.showForm = false; S.ack = b.dataset.id;
        renderDone();
        C.toast('Hecho: cita cancelada', r.undo);
      } catch (err) { C.toast(err.message); renderDone(); }
    }
  });

  C.bindToast(() => { S.showForm = false; renderDone(); });
  window.addEventListener('storage', () => renderDone());
  renderDone();
  renderMap();
})();
