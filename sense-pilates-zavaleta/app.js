const $ = selector => document.querySelector(selector)
const hour = 3600000
const format = (ms, options) => new Date(ms).toLocaleString('es-MX', {
  timeZone: 'America/Mexico_City', ...options
})
const date = ms => format(ms, {day:'numeric', month:'long'})
const time = ms => format(ms, {hour:'2-digit', minute:'2-digit', hourCycle:'h23'})
const stamp = ms => date(ms) + ' · ' + time(ms)
const user = 'Tu perfil DEMO'
const tabs = [...document.querySelectorAll('nav button')]
const dialog = $('dialog')
let mode, days, day, selected, sessions

function reset() {
  mode = 0
  sessions = []
  // Simular un solo lugar gestionable por sesión, sin atribuir aforo al estudio.
  const now = Date.now()
  const midnight = Date.parse(new Date(now).toLocaleDateString("en-GB", {timeZone:"America/Mexico_City",year:'numeric',month:'2-digit',day:'2-digit'})
    .split('/').reverse().join('-') + 'T00:00:00-06:00')
  for (let i = 0; i < 8; i++) {
    ;['Reformer', 'Mat', 'Reformer', 'Mat'].forEach((name,j) => {
      const start = midnight + (24*i + [8,10,17,19][j])*hour
      if (start > now) sessions.push({
        name, start, guest:j === 1 ? 'Perfil A' : null,
        queue:j === 1 ? ['Perfil B'] : [], arrived:false
      })
    })
  }
  days = [...new Set(sessions.map(s => date(s.start)))].slice(0,7)
  day = date(midnight + 24*hour)
  selected = null
  render()
}

function ask(title, message, action) {
  $('#title').textContent = title
  $('#details').textContent = message
  $('#confirm').onclick = () => {
    dialog.close()
    action()
  }
  dialog.showModal()
}
$('#back').onclick = () => dialog.close()
$('#reset').onclick = () => ask('¿Reiniciar demo?', 'Se borrarán los cambios de esta sesión.', reset)
tabs.forEach((tab,i) => tab.onclick = () => {
  mode = i
  selected = null
  render()
})

function change(s) {
  const booked = s.guest === user
  const waiting = s.queue.includes(user)
  const cutoff = s.start - 6*hour
  const locked = () => booked && Date.now() > cutoff
  const limit = 'Cancelación hasta el ' + stamp(cutoff) + ' (6 h antes).'
  if (locked()) return render('El plazo de cancelación terminó. ' + limit)
  const title = booked ? 'Cancelar reserva' : waiting ? 'Salir de la lista' :
    s.guest ? 'Entrar en espera' : 'Reservar lugar'
  const note = waiting ? 'Perderás tu turno.' : s.guest && !booked ?
    'Si se libera el lugar, la primera persona en espera pasa a la clase. ' + limit :
    booked ? 'El lugar quedará libre para otra persona.' : limit
  ask(title, s.name + ' · ' + stamp(s.start) + '. ' + note + ' Solo simulación.', () => {
    if (locked() || Date.now() >= s.start) return render('El plazo terminó.')
    if (booked) release(s)
    else if (waiting) s.queue.splice(s.queue.indexOf(user),1)
    else if (s.guest) s.queue.push(user)
    else s.guest = user
    render(booked ? 'Reserva cancelada.' : waiting ? 'Saliste de la lista.' :
      s.guest === user ? 'Reserva DEMO confirmada. Consulta Mis reservas.' : 'Estás en espera.')
  })
}

function release(s) {
  s.guest = s.queue.shift() || null
  s.arrived = false
}

function roster(s) {
  const panel = document.createElement('article')
  panel.innerHTML = `<h3>${s.name} · ${time(s.start)}</h3>
    <p>${date(s.start)} · Límite de cancelación: ${stamp(s.start-6*hour)}</p>`
  if (s.guest) {
    panel.insertAdjacentHTML('beforeend', `<div class="person">${s.guest}
      <button class="primary">${s.arrived ? 'Deshacer llegada' : 'Registrar llegada'}</button></div>
      <button id="reminder">Ver recordatorio</button>`)
    panel.querySelector('button').onclick = () => {
      s.arrived = !s.arrived
      render(s.arrived ? 'Llegada registrada.' : 'Registro deshecho.')
    }
    panel.querySelector('#reminder').onclick = () => {
      $('#status').textContent = 'Vista previa de WhatsApp · Sin envío · Tu clase de ' +
        s.name + ' en Sense Zavaleta es el ' + stamp(s.start) + '.'
    }
    if (!s.arrived && Date.now() <= s.start-6*hour) {
      panel.insertAdjacentHTML('beforeend','<button id="release">Cancelar reserva</button>')
      panel.querySelector('#release').onclick = () => ask('Cancelar reserva',
        s.guest + ' · ' + stamp(s.start) + '. Se asignará el lugar por orden de espera.', () => {
          if (Date.now() > s.start-6*hour) return render('El plazo terminó.')
          release(s)
          render(s.guest ? 'Lugar asignado a ' + s.guest + '.' : 'Lugar disponible.')
        })
    }
  } else panel.insertAdjacentHTML('beforeend','<p>Sin reserva en el lugar de prueba.</p>')
  panel.insertAdjacentHTML('beforeend','<p>En espera · ' + (s.queue.join(' → ') || 'Lista vacía') + '</p>')
  return panel
}

function render(message = '') {
  const staff = mode === 2
  tabs.forEach((tab,i) => i === mode ? tab.setAttribute('aria-current','page') : tab.removeAttribute('aria-current'))
  $('main').classList.toggle('staff',staff)
  $('h1').textContent = ['Reserva tu clase','Mis reservas','Recepción'][mode]
  $('#hint').textContent = 'Agenda DEMO · Hora de Puebla · ' +
    (staff ? 'Un lugar de prueba por clase' : 'Reserva obligatoria. Cancela con al menos 6 h de anticipación.')
  $('#status').textContent = message
  const img = $('img')
  if (!staff && img.dataset.mode !== String(mode)) {
    img.dataset.mode = mode
    img.className = ''
    img.onload = () => img.className = 'loaded'
    img.src = 'https://images.unsplash.com/photo-' +
      (mode ? '1783841193384-4269c68aa050' : '1747239202356-764770773c9a') + '?w=1000&auto=format&q=80'
  }
  const dates = $('#dates')
  dates.replaceChildren()
  if (mode !== 1) days.forEach(d => {
    const ms = sessions.find(s => date(s.start) === d).start
    const button = document.createElement('button')
    button.innerHTML = format(ms,{weekday:'short'}).replace('.','') + '<b>' + d.split(' ')[0] + '</b>'
    button.setAttribute('aria-pressed', d === day)
    button.setAttribute('aria-label', d)
    button.onclick = () => { day = d; selected = null; render() }
    dates.append(button)
  })
  const visible = sessions.filter(s => mode === 1 ?
    s.guest === user || s.queue.includes(user) : date(s.start) === day)
  if (!visible.includes(selected)) selected = visible[0]
  const rows = document.createElement('div')
  if (!visible.length) {
    rows.innerHTML = '<p>Aún no tienes reservas ni clases en espera.</p><button class="primary">Ver clases</button>'
    rows.querySelector('button').onclick = () => tabs[0].click()
  } else if (mode !== 1) rows.innerHTML = '<p>' + day + '</p>'
  visible.forEach(s => {
    const row = document.createElement('div')
    row.className = 'row'
    const mine = s.guest === user
    const waiting = s.queue.includes(user)
    const past = Date.now() >= s.start
    const state = past ? 'Iniciada' : mine ? 'Reservada' : waiting ? 'En espera' :
      s.guest ? 'Cupo completo' : 'Disponible'
    const action = staff ? selected === s ? 'Abierta' : 'Abrir' : past ? '' :
      mine ? 'Cancelar' : waiting ? 'Salir de lista' : s.guest ? 'Lista de espera' : 'Reservar'
    row.innerHTML = `<time>${time(s.start)}</time><div class="info"><h3>${s.name}</h3>
      <small>${mode === 1 ? date(s.start) + ' · ' : ''}${state}</small></div>`
    if (action) {
      const button = document.createElement('button')
      button.textContent = action
      if (staff ? selected === s : !s.guest) button.className = 'primary'
      button.onclick = () => {
        if (staff) { selected = s; render() }
        else change(s)
      }
      row.append(button)
    }
    rows.append(row)
  })
  $('#list').replaceChildren(rows)
  if (staff && selected) $('#list').append(roster(selected))
}
reset()
