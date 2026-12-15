'use strict';

/* Panel del consultorio: Ahora, agenda del día por sillón, confirmar citas de mañana, pacientes y resumen. */
(() => {
  const C = window.Clinica;
  const pid = C.presetId();
  const P = C.PRESETS[pid];
  const app = document.getElementById('app');
  const helpKey = 'consultorio-dental-panel-ayuda-v1';
  const views = ['hoy', 'manana', 'pacientes'];
  const S = { view: 'hoy', sede: null, q: '' };
  const safe = C.safe;
  const open = ['programada', 'confirmada', 'llego', 'enconsulta'];

  C.hydrate(pid);

  const data0 = C.load(pid);
  S.sede = (P.sedes.find(s => C.hours(s, data0.now.day).length) || P.sedes[0]).id;

  const when = (data, a) => `${C.cap(C.dayShort(data, a.day))} · ${C.time(a.start)}`;
  const hhmm = a => `${C.time(a.start)}–${C.time(a.start + a.dur)}`;
  const typeOf = a => C.TYPES[a.type].name;

  function row(data, a, acts, extra) {
    const p = C.getPatient(data, a.patientId);
    return `<li class="row"><div class="who"><strong>${safe(p.name)}</strong><small>${hhmm(a)} · ${safe(typeOf(a))} · Sillón ${a.chair}${a.kind === 'nuevo' ? ' · paciente nuevo' : ''}${extra ? ' · ' + safe(extra) : ''}</small></div><div class="st">${C.chip(a.status)}</div><div class="acts">${acts.join('')}</div></li>`;
  }
  const btn = (act, a, label, ic, cls, p) => `<button class="btn ${cls}" type="button" data-act="${act}" data-id="${a.id}" aria-label="${safe(label)}: ${safe(p.name)}">${ic ? C.icon(ic) : ''}${safe(label)}</button>`;

  /* ---------- Hoy ---------- */
  function closedToday(data) {
    const sede = C.getSede(P, S.sede);
    const nx = C.nextOpenDay(P, sede.id, data.now.day);
    return `<div class="empty"><p>Hoy no hay consulta en ${safe(sede.name)} (horario de ejemplo).${nx ? ' Próximo día de consulta: ' + safe(C.cap(C.dateText(nx, { weekday: 'long', day: 'numeric', month: 'long' }))) + '.' : ''}${P.sedes.length > 1 ? ' Cambia de sede arriba.' : ''}</p></div>`;
  }

  function nowBlock(data, list) {
    const live = list.filter(a => a.status === 'enconsulta');
    const wait = list.filter(a => a.status === 'llego');
    const coming = list.filter(a => ['programada', 'confirmada'].includes(a.status));
    const next = wait[0] || coming[0] || null;
    const head = `<header><h2 id="t-now">Ahora</h2><p>Hora de la demo: ${C.time(data.now.min)} · ${safe(C.cap(C.dateText(data.now.day, { day: 'numeric', month: 'long' })))}</p></header>`;
    let nextHtml;
    if (!next) nextHtml = '<div class="empty"><p>No hay más pacientes por atender hoy.</p></div>';
    else {
      const p = C.getPatient(data, next.patientId);
      const isWait = next.status === 'llego';
      const late = !isWait && next.start < data.now.min;
      nextHtml = `<div class="next"><p class="eyebrow">Siguiente paciente</p><h3>${safe(p.name)}</h3>
        <p class="meta">${hhmm(next)} · ${safe(typeOf(next))} · Sillón ${next.chair}${p.treatment ? ' · ' + safe(p.treatment) : ''}${late ? ' · llega con retraso' : ''}</p>
        <div class="acts">${C.chip(next.status)}${isWait ? btn('start', next, 'Pasar a consulta', 'play', 'primary', p) : btn('arrive', next, 'Llegó', 'check', 'primary', p) + (late ? btn('noshow', next, 'No llegó', 'close', 'outline', p) : '')}</div></div>`;
    }
    const group = (title, items, mk) => items.length ? `<h3 class="sub">${title}</h3><ul class="rows">${items.map(mk).join('')}</ul>` : '';
    const others = group('En consulta', live, a => { const p = C.getPatient(data, a.patientId); return row(data, a, [btn('finish', a, 'Terminar', 'done', 'primary', p)]); }) +
      group('En sala de espera', wait.filter(a => a !== next), a => { const p = C.getPatient(data, a.patientId); return row(data, a, [btn('start', a, 'Pasar a consulta', 'play', 'primary', p)]); }) +
      group('Por llegar', coming.filter(a => a !== next).slice(0, 4), a => { const p = C.getPatient(data, a.patientId); return row(data, a, [btn('arrive', a, 'Llegó', 'check', 'primary', p)]); });
    return `<section class="now" aria-labelledby="t-now">${head}${nextHtml}${others}</section>`;
  }

  function summary(data, list) {
    const n = st => list.filter(a => a.status === st).length;
    const nx = C.nextOpenDay(P, S.sede, data.now.day);
    const tom = nx ? C.apptsOn(data, S.sede, nx).filter(a => a.status === 'programada').length : 0;
    const items = [
      [list.filter(a => a.status !== 'cancelada').length, 'citas hoy'], [n('terminada'), n('terminada') === 1 ? 'paciente atendido' : 'pacientes atendidos'],
      [n('enconsulta'), 'en consulta'], [n('llego'), 'en sala de espera'], [n('programada') + n('confirmada'), 'por llegar'],
      [n('noshow'), n('noshow') === 1 ? 'no llegó' : 'no llegaron'], [tom, tom === 1 ? 'cita de mañana por confirmar' : 'citas de mañana por confirmar']
    ];
    return `<section aria-labelledby="t-res"><h2 id="t-res" class="sec-title">Resumen del día</h2><dl class="stats">${items.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
  }

  function agenda(data, list) {
    const sede = C.getSede(P, S.sede);
    const cols = [];
    for (let c = 1; c <= sede.chairs; c++) {
      const items = list.filter(a => a.chair === c);
      cols.push(`<div class="chair"><h3>Sillón ${c}</h3>${items.length ? '<ol class="agenda">' + items.map(a => {
        const p = C.getPatient(data, a.patientId);
        const can = ['programada', 'confirmada', 'llego'].includes(a.status);
        return `<li class="slot-row"><time>${C.time(a.start)}</time><div class="who"><strong>${safe(p.name)}</strong><small>${safe(typeOf(a))} · ${a.dur} min</small></div>${C.chip(a.status)}${can ? btn('cancel', a, 'Cancelar', '', 'outline compact', p) : ''}</li>`;
      }).join('') + '</ol>' : '<div class="empty"><p>Sin citas en este sillón.</p></div>'}</div>`);
    }
    return `<section aria-labelledby="t-ag"><h2 id="t-ag" class="sec-title">Agenda del día · ${safe(sede.name)}</h2><div class="chairs">${cols.join('')}</div></section>`;
  }

  function hoy(data) {
    const list = C.apptsOn(data, S.sede, data.now.day);
    if (!C.hours(C.getSede(P, S.sede), data.now.day).length) return `<section class="now"><header><h2 id="t-now">Ahora</h2></header>${closedToday(data)}</section>` + summary(data, list);
    return nowBlock(data, list) + summary(data, list) + agenda(data, list);
  }

  /* ---------- Mañana ---------- */
  function manana(data) {
    const day = C.nextOpenDay(P, S.sede, data.now.day);
    const sede = C.getSede(P, S.sede);
    if (!day) return '<section><h2 id="t-ma" class="sec-title">Citas de mañana</h2><div class="empty"><p>No hay días de consulta próximos en esta sede.</p></div></section>';
    const list = C.apptsOn(data, S.sede, day).filter(a => a.status !== 'cancelada');
    const ok = list.filter(a => a.status === 'confirmada').length;
    const label = C.cap(C.dateText(day, { weekday: 'long', day: 'numeric', month: 'long' }));
    return `<section aria-labelledby="t-ma"><h2 id="t-ma" class="sec-title">Confirmar citas · ${safe(label)}</h2>
      <p class="meta" role="status">${ok} de ${list.length} confirmadas · ${safe(sede.name)}${day !== C.addDays(data.now.day, 1) ? ' · próximo día de consulta' : ''}</p>
      ${list.length ? '<ul class="rows">' + list.map(a => {
        const p = C.getPatient(data, a.patientId);
        const acts = [];
        if (a.status === 'programada') acts.push(btn('confirm', a, 'Marcar confirmada', 'check', 'outline', p));
        acts.push(btn('wa-remind', a, a.notified ? 'Avisar de nuevo' : 'Avisar por WhatsApp', 'message', a.notified || a.status === 'confirmada' ? 'outline' : 'primary', p));
        return row(data, a, acts, a.notified ? 'avisada por WhatsApp' : '');
      }).join('') + '</ul>' : '<div class="empty"><p>No hay citas ese día.</p></div>'}</section>`;
  }

  /* ---------- Pacientes ---------- */
  function patientRows(data) {
    const q = C.norm(S.q.trim());
    const list = data.patients.filter(p => !q || C.norm(p.name).includes(q) || C.digits(p.phone).includes(C.digits(q) || '#')).sort((a, b) => a.name.localeCompare(b.name, 'es-MX'));
    return { list, html: list.length ? list.map(p => {
      const a = C.nextAppt(data, p);
      const sede = a && C.getSede(P, a.sede);
      return `<li class="row"><div class="who"><strong>${safe(p.name)}</strong><small>${safe(p.phone)} · ${p.treatment ? 'Tratamiento: ' + safe(p.treatment) : 'Sin tratamiento en curso'}</small>
        <small>${a ? 'Próxima cita: ' + safe(when(data, a) + ' · ' + typeOf(a) + (P.sedes.length > 1 ? ' · ' + sede.name : '')) : 'Sin próxima cita'}</small></div>
        <div class="st">${a ? C.chip(a.status) : ''}</div><div class="acts">${a ? btn('wa-remind', a, 'Avisar por WhatsApp', 'message', 'outline', p) : ''}</div></li>`;
    }).join('') : '<li class="empty"><p>No encontramos pacientes con esa búsqueda.</p></li>' };
  }
  function pacientes(data) {
    const r = patientRows(data);
    return `<section aria-labelledby="t-pa"><h2 id="t-pa" class="sec-title">Pacientes</h2>
      <p class="meta">Datos de ejemplo. En producción: acceso con usuario y aviso de privacidad (LFPDPPP).</p>
      <label class="search" for="q">${C.icon('search')}<span class="sr">Buscar por nombre o teléfono</span><input id="q" type="search" placeholder="Buscar por nombre o teléfono" value="${safe(S.q)}"></label>
      <p class="meta" id="q-count" role="status">${C.plural(r.list.length, 'paciente', 'pacientes')}</p>
      <ul class="rows" id="q-list">${r.html}</ul></section>`;
  }

  /* ---------- Render ---------- */
  function renderSedes() {
    const bar = document.getElementById('sede-bar');
    bar.hidden = P.sedes.length < 2;
    bar.innerHTML = P.sedes.map(s => `<button type="button" class="opt" data-sede="${s.id}" aria-pressed="${s.id === S.sede}">${C.icon('pin')}${safe(s.name)}</button>`).join('');
  }
  function render() {
    document.querySelectorAll('#panel-nav [data-view]').forEach(a => { if (a.dataset.view === S.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    try {
      const data = C.load(pid);
      C.keepFocus(() => { renderSedes(); app.innerHTML = { hoy, manana, pacientes }[S.view](data); }, '#t-now, #t-ma, #t-pa');
    } catch (e) {
      app.innerHTML = '<div class="empty" role="alert"><p>No pudimos leer los datos de la demo.</p><button class="btn primary" type="button" data-act="retry">Reintentar</button></div>';
    }
  }

  /* ---------- Acciones ---------- */
  function run(fn, message) {
    try {
      const r = C.act(pid, fn);
      C.toast('Hecho: ' + message(r.result), r.undo);
    } catch (e) { C.toast(e.message); }
    render();
  }
  const openWa = url => { try { window.open(url, '_blank', 'noopener'); } catch (e) { /* sin ventanas */ } };
  const MSG = {
    arrive: r => `${r.patient.name} llegó a la sala de espera`, start: r => `${r.patient.name} pasó a consulta en el sillón ${r.appt.chair}`,
    finish: r => `consulta de ${r.patient.name} terminada`, noshow: r => `${r.patient.name} marcado como no llegó`,
    confirm: r => `cita de ${r.patient.name} confirmada`, cancel: r => `cita de ${r.patient.name} cancelada`
  };

  document.getElementById('sede-bar').addEventListener('click', e => {
    const b = e.target.closest('[data-sede]');
    if (b) { S.sede = b.dataset.sede; render(); }
  });
  app.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const { act, id } = b.dataset;
    if (act === 'retry') return render();
    if (act === 'wa-remind') {
      const data = C.load(pid);
      const a = C.getAppt(data, id);
      if (!a) return render();
      openWa(C.waRemind(data, a));
      return run(d => { C.markNotified(d, id); return C.getPatient(d, a.patientId); }, p => `WhatsApp abierto con el aviso para ${p.name}`);
    }
    if (act === 'cancel') {
      const d0 = C.load(pid);
      const a0 = C.getAppt(d0, id);
      if (!a0) return render();
      if (!window.confirm(`¿Cancelar la cita de ${C.getPatient(d0, a0.patientId).name} (${when(d0, a0)})? El horario queda libre en el sitio.`)) return;
    }
    if (MSG[act]) run(d => C.advance(d, id, act), MSG[act]);
  });
  app.addEventListener('input', e => {
    if (e.target.id !== 'q') return;
    S.q = e.target.value;
    const r = patientRows(C.load(pid));
    document.getElementById('q-list').innerHTML = r.html;
    document.getElementById('q-count').textContent = C.plural(r.list.length, 'paciente', 'pacientes');
  });

  const help = document.getElementById('help');
  try { help.hidden = localStorage.getItem(helpKey) === '1'; } catch (e) { help.hidden = false; }
  document.getElementById('help-ok').addEventListener('click', () => {
    help.hidden = true;
    try { localStorage.setItem(helpKey, '1'); } catch (e) { /* ayuda temporal */ }
    C.toast('Hecho', () => { help.hidden = false; try { localStorage.removeItem(helpKey); } catch (e) { /* ayuda temporal */ } });
  });

  function route() { const v = location.hash.slice(1); if (v && !views.includes(v)) return; S.view = views.includes(v) ? v : 'hoy'; render(); }
  C.bindToast(render);
  window.addEventListener('hashchange', route);
  window.addEventListener('storage', render);
  route();
})();
