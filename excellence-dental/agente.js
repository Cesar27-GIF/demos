/* Asistente simulado de Excellence Dental. Sin red ni IA externa. Demo: guarda solicitudes y preguntas sin respuesta en el almacenamiento compartido (store.js) para el panel. */
(function (root) {
  'use strict';
  var WA = '522215208596', TEL = '221 520 8596';
  var ST = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./store.js') : root.ExStore;
  function cfg() { try { return ST ? ST.cfg() : {}; } catch (e) { return {}; } }
  var MENU = ['Agendar cita', 'Muelas del juicio', 'Implantes', 'Sedes', 'Horario', 'Precios', 'Promo MUELITAS', 'Soy odontólogo', 'Tengo dolor / urgencia'];
  var ORDEN = ['nombre', 'trat', 'dia', 'turno'];
  var SEDE = 'Puebla (San Miguel 610, Bugambilias)', OTRA = /cuernav|plaza flor|morelos/;
  var CAMPOS = { nombre: 'nombre', trat: 'tratamiento', dia: 'día', turno: 'turno', tel: 'teléfono' };
  var TRAT = [
    { k: 'Muelas del juicio / extracción quirúrgica', re: /muela|cordal|tercer|juicio|extraccion|sacar/,
      info: 'La Dra. realiza cirugía de terceros molares (muelas del juicio) y extracciones quirúrgicas.' },
    { k: 'Implantes dentales', re: /implante/,
      info: 'Realiza implantes dentales, corona sobre implante (atornillada estética) y prótesis completa sobre 4 implantes.' },
    { k: 'Prótesis, coronas o puente', re: /protesis|corona|puente|zirconio|carilla/,
      info: 'Hace prótesis fija o puente de zirconio, coronas y carillas, y corona sobre implante.' },
    { k: 'Diseño de sonrisa / resinas', re: /sonrisa|resina|estetic/,
      info: 'Ofrece diseño de sonrisa (casos antes y después en su Instagram) y resinas anteriores estéticas.' },
    { k: 'Biopsia o frenilectomía', re: /biopsia|frenil/,
      info: 'Realiza biopsias y frenilectomías (cirugía bucal menor).' },
    { k: 'Cirugía regenerativa / PRF', re: /regenera|preservacion|injerto|prf|preprotesic|hueso/,
      info: 'Hace cirugía preprotésica y regenerativa, preservación alveolar, regeneración ósea guiada y PRF, según valoración.' },
    { k: 'Apoyo quirúrgico a odontólogo', re: /odontolog|colega|apoyo/, info: '' },
    { k: 'Aún no sé / valoración general', re: /no se|valoracion|general|revision|indeciso/, info: '' }
  ];

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9\/\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function limpiar(s) {
    return String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  }
  function wa(texto) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(texto); }
  function R(text, chips, actions) { return { text: text, chips: chips || [], actions: actions || [] }; }
  var A_WA = { label: 'Escribir a la Dra. por WhatsApp', url: wa('Hola, quiero hacer una pregunta') };
  function pasarDra() { return [A_WA]; }

  /* ---------- urgencias ---------- */
  function urgencia(n) {
    if (/(dificultad|problema|trabajo)\s+(para|al)\s+(respirar|tragar)|no (puedo|logro) (respirar|tragar)|me ahogo|falta de aire/.test(n)) {
      return R('Si tienes dificultad para respirar o tragar, acude ahora a urgencias médicas o llama al 911. No puedo diagnosticar.\n\nDespués puedes escribir o llamar a la Dra. al ' + TEL + '.',
        [], [{ label: 'Llamar al ' + TEL, url: 'tel:+' + WA }]);
    }
    var dolorCirugia = /\bduele\b|\bdoler\b|dolor/.test(n) && /cirugia|implante|procedimiento|operacion|anestesia|extraccion/.test(n) &&
      !/\bme (duele|dolio)|tengo dolor|siento dolor|mucho dolor/.test(n);
    if (dolorCirugia) return null;
    if (/\b(dolor|duele|duelen|dolio|sangrado|sangra|sangrando|hinchazon|hinchado|hinchada|inflamacion|inflamado|urgencia|urgente|emergencia|pus|fiebre|absceso|infeccion)\b/.test(n)) {
      return R('Si tienes dolor fuerte, sangrado o inflamación, escribe o llama directo a la Dra. al ' + TEL + ' para que valore tu caso. Yo no puedo diagnosticar'+(cfg().horario ? '.' : ' y aún no tengo confirmado su horario de atención.')+'\n\nSi hay dificultad para respirar o tragar, acude a urgencias médicas de inmediato.',
        ['Agendar cita', 'Sedes'],
        [{ label: 'Llamar al ' + TEL, url: 'tel:+' + WA }, { label: 'Escribir por WhatsApp', url: wa('Hola, tengo una urgencia dental y necesito orientación'), alt: true }]);
    }
    return null;
  }

  /* ---------- intenciones ---------- */
  function promo() { return PROMO.replace('[POR CONFIRMAR]', cfg().promo || '[POR CONFIRMAR]'); }
  var PROMO = 'Promoción publicada en su Instagram el 2 de noviembre de 2026:\n• 2 muelas del juicio: $5,000\n• 4 muelas del juicio: $7,000\nIncluye valoración clínica y radiográfica, enjuague con clorhexidina, kit de higiene, inicio de tratamiento farmacológico según valoración y retiro de puntos.\n\nVigencia: [POR CONFIRMAR]. Sujeto a valoración. Para pedirla, escribe MUELITAS por WhatsApp.';
  var SEDES = 'Puebla: Calle San Miguel 610, Col. Bugambilias, 72580.\n(En San Martín Texmelucan solo apoya a otros odontólogos en sus consultorios.)';

  function intencion(n, s, sinAgendar) {
    if (/muelitas|promo|oferta|descuento/.test(n))
      return R(promo(), ['Agendar cita', 'Precios'], [{ label: 'Escribir MUELITAS por WhatsApp', url: wa('MUELITAS') }]);
    if (/\b(duele|doler|dolor)\b/.test(n))
      return R('Eso lo responde mejor la Dra. según tu caso; yo no puedo prometer ni descartar molestias. Pregúntale por WhatsApp o en tu valoración.', ['Agendar cita'], pasarDra());
    if (/precio|costo|cuesta|cuanto|cobra|tarifa|presupuesto/.test(n)) {
      if (/valoracion|consulta|revision/.test(n))
        return R(cfg().valoracion ? 'Costo de la valoración: ' + cfg().valoracion + '. La Dra. lo confirma por WhatsApp.'
          : 'El costo de la valoración aún no está confirmado: [POR CONFIRMAR]. La Dra. te lo dice por WhatsApp.', ['Agendar cita'], pasarDra());
      if (/muela|cordal|tercer|juicio/.test(n)) return R(promo(), ['Agendar cita'], [{ label: 'Escribir MUELITAS por WhatsApp', url: wa('MUELITAS') }]);
      return R('Solo tengo publicado el precio de la promoción de muelas del juicio (2 por $5,000, 4 por $7,000, vigencia por confirmar). Los demás costos, como implantes o prótesis, se definen en la valoración y no los tengo. ¿Te paso con la Dra.?',
        ['Promo MUELITAS', 'Agendar cita'], pasarDra());
    }
    if (OTRA.test(n))
      return R('Por ahora la Dra. atiende pacientes en Puebla; para otra ciudad pregunta por WhatsApp.', ['Agendar cita'], pasarDra());
    if (/odontolog|colega|cirujano|catalogo|apoyo quirurgico/.test(n))
      return R('La Dra. apoya a colegas con cirugía bucal en su propio consultorio (por ejemplo ortodoncia y periodoncia), en Puebla y San Martín Texmelucan. En su Instagram dice: "Pide mi catálogo de procedimientos y costos sin compromiso".',
        ['Sedes'], [{ label: 'Pedir catálogo por WhatsApp', url: wa('Hola, soy odontólogo y quiero el catálogo de procedimientos de apoyo quirúrgico') }]);
    if (!sinAgendar && /cita|agendar|agenda|valoracion|reservar|apartar|quiero ir|consulta\b/.test(n)) {
      s.paso = 'nombre'; s.d = {}; s.editar = false; s.solId = null; s.creada = null;
      return R('Perfecto, armo tu solicitud paso a paso. ¿Cómo te llamas?');
    }
    if (/donde|ubicacion|direccion|sede|llegar|mapa|texmelucan|puebla/.test(n))
      return R(SEDES, ['Agendar cita'], [{ label: 'Cómo llegar a Puebla', url: 'https://www.google.com/maps/search/?api=1&query=Excellence+Dental,+San+Miguel+610,+Bugambilias,+Puebla', alt: true }]);
    if (/horario|abren|abierto|abierta|a que hora|cierran|atienden|atencion|hora de|disponibilidad/.test(n))
      return R(cfg().horario ? 'Horario de atención: ' + cfg().horario + '. Las citas se piden por WhatsApp y la Dra. te confirma la disponibilidad.'
        : 'El horario aún no está confirmado: [POR CONFIRMAR]. Las citas se piden por WhatsApp y la Dra. te dice la disponibilidad.', ['Agendar cita'], pasarDra());
    for (var i = 0; i < TRAT.length; i++) {
      if (TRAT[i].info && TRAT[i].re.test(n)) {
        var extra = i === 0 ? ' Hay una promoción de muelas del juicio (escribe "muelitas" para verla).' : '';
        return R(TRAT[i].info + extra + ' El costo se define en la valoración.', ['Agendar cita', 'Precios']);
      }
    }
    if (/quien|doctora|\bdra\b|brenda|especialidad|cedula|especialista/.test(n))
      return R('La Dra. Brenda Cervantes realiza cirugía bucal e implantes. Su cédula profesional y de especialidad aún están por confirmar.', ['Agendar cita', 'Sedes']);
    if (/instagram|casos|fotos|antes y despues|redes|facebook/.test(n))
      return R('Puedes ver sus casos reales en su Instagram: @excellence_dental_puebla.', [], [{ label: 'Abrir su Instagram', url: 'https://www.instagram.com/excellence_dental_puebla' }]);
    if (/^(hola|buen[oa]s|hey|que tal|saludos|ola)\b/.test(n))
      return R('Hola, soy el asistente automático de Excellence Dental. Puedo contarte de tratamientos y sedes, y armar tu solicitud de cita para la Dra. Cervantes. ¿En qué te ayudo?', MENU);
    if (/gracias|muy amable|perfecto/.test(n)) return R('Con gusto. Si necesitas algo más, aquí sigo.', MENU);
    if (/adios|hasta luego|nos vemos|bye/.test(n)) return R('Hasta pronto. Cuando quieras, aquí estoy.');
    return null;
  }

  function fallback() {
    return R('Ese dato no lo tengo confirmado, y no quiero inventarlo. Puedo pasarte con la Dra. por WhatsApp, o ayudarte con lo siguiente.', MENU, pasarDra());
  }

  /* ---------- flujo de cita ---------- */
  var DIAS_SEM = /\b(lunes|martes|miercoles|jueves|viernes)\b/, DIAS_FIN = /\b(sabado|sabados|domingo|domingos|finde)\b|fines? de semana/;
  var MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre';
  function diaValido(n) {
    if (DIAS_SEM.test(n) || DIAS_FIN.test(n)) return true;
    if (/\b(hoy|manana|pasado manana|esta semana|proxima semana|la semana que viene|cualquier dia|indistinto|el que puedan|me da igual|sin preferencia)\b/.test(n)) return true;
    var m = n.match(new RegExp('\\b(\\d{1,2})\\s*(?:/|de)\\s*(\\d{1,2}|' + MESES + ')\\b'));
    if (!m) return false;
    var d = +m[1], mes = /^\d+$/.test(m[2]) ? +m[2] : 1;
    return d >= 1 && d <= 31 && mes >= 1 && mes <= 12;
  }
  function pregunta(p, s) {
    switch (p) {
      case 'nombre': return R('¿Cómo te llamas?');
      case 'trat': return R('¿Qué tratamiento te interesa?', TRAT.map(function (t) { return t.k; }));
      case 'dia': return R('¿Qué día prefieres? Por ejemplo "sábado", "mañana" o "20/12".', ['Esta semana', 'Fin de semana', 'Cualquier día']);
      case 'tel': return R('¿A qué teléfono de 10 dígitos te responde la Dra. por WhatsApp? Es opcional; si prefieres no dejarlo, elige Omitir.', ['Omitir']);
      default: return R('¿En qué turno? La Dra. confirmará la hora exacta.', ['Mañana', 'Tarde', 'Indistinto']);
    }
  }
  function validar(p, raw, n, s) {
    var m, i;
    if (p === 'nombre') {
      var nom = raw.replace(/^(me llamo|mi nombre es|soy)\s+/i, '').trim();
      // una frase como "quiero agendar una cita" no es un nombre
      if (/\b(quiero|agendar|cita|valoraci[oó]n|hola|buen[oa]s|informaci[oó]n|precio|cu[aá]nto)\b/i.test(nom)) return { ok: false, msg: 'Claro, vamos a agendar. Para empezar, escribe solo tu nombre (por ejemplo: Ana López).' };
      if (!/^[\p{L}][\p{L} .'’-]{1,59}$/u.test(nom)) return { ok: false, msg: 'No pude leer tu nombre. Escríbelo solo con letras (2 a 60 caracteres).' };
      return { ok: true, val: nom };
    }
    if (p === 'trat') {
      for (i = 0; i < TRAT.length; i++) if (TRAT[i].re.test(n)) return { ok: true, val: TRAT[i].k };
      return { ok: false, msg: 'No reconocí ese tratamiento. Elige una opción o escribe, por ejemplo, "implantes".' };
    }
    if (p === 'dia') {
      if (!diaValido(n)) return { ok: false, msg: 'No entendí el día. Escribe, por ejemplo, "sábado", "mañana", "20/12" o "cualquier día".' };
      m = limpiar(raw).slice(0, 40);
      return { ok: true, val: m.charAt(0).toUpperCase() + m.slice(1) };
    }
    if (p === 'tel') {
      if (/^(omitir|no|sin|ninguno|nada|prefiero no)\b/.test(n)) return { ok: true, val: '' };
      var t = ST && ST.tel(raw);
      if (!t) return { ok: false, msg: 'El teléfono debe tener 10 dígitos, por ejemplo 55 1234 5678. Si prefieres no dejarlo, elige Omitir.' };
      return { ok: true, val: t };
    }
    if (/indistinto|cualquiera|da igual|el que sea|ambos|los dos/.test(n)) return { ok: true, val: 'Indistinto' };
    if (/manana|temprano|\bam\b/.test(n)) return { ok: true, val: 'Mañana' };
    if (/tarde|\bpm\b|vespertino/.test(n)) return { ok: true, val: 'Tarde' };
    return { ok: false, msg: 'Elige Mañana, Tarde o Indistinto.' };
  }
  function mensajeWA(d) {
    return 'Hola Dra. Cervantes, soy ' + d.nombre + '. Quiero agendar una valoración.\n' +
      'Tratamiento: ' + d.trat + '\nSede: ' + SEDE + '\nDía preferido: ' + d.dia + '\nTurno: ' + d.turno +
      '\n(Solicitud armada con el asistente de la web)';
  }
  function resumen(s) {
    var d = s.d;
    return R('Revisa tu solicitud:\n• Nombre: ' + d.nombre + '\n• Tratamiento: ' + d.trat + '\n• Sede: ' + SEDE + '\n• Día preferido: ' + d.dia + '\n• Turno: ' + d.turno +
      '\n• Teléfono: ' + (d.tel ? d.tel : 'no indicado (opcional)') +
      '\n\nLa Dra. confirma día, hora y costo de la valoración. No se envía nada hasta que toques el botón.' +
      (d.tel ? '' : '\nSi quieres que la Dra. te responda por WhatsApp, agrega tu teléfono (opcional).'),
      ['Cambiar nombre', 'Cambiar tratamiento', 'Cambiar día', 'Cambiar turno', d.tel ? 'Cambiar teléfono' : 'Agregar teléfono', 'Empezar de nuevo'],
      [{ label: 'Enviar a la Dra. por WhatsApp', url: wa(mensajeWA(d)), guardar: true }]);
  }
  function campoDe(n) {
    if (/nombre/.test(n)) return 'nombre';
    if (/tratamiento|procedimiento/.test(n)) return 'trat';
    if (/\bdia\b|fecha/.test(n)) return 'dia';
    if (/turno|hora/.test(n)) return 'turno';
    if (/telefono|celular|numero|whats/.test(n)) return 'tel';
    return null;
  }
  function flujo(s, raw, n) {
    var p = s.paso, r, i;
    if (p === 'confirm') {
      if (/^[\d\s().+-]{4,18}$/.test(raw) && ST) {
        var tl = ST.tel(raw), rt = resumen(s);
        if (tl) { s.d.tel = tl; return resumen(s); }
        rt.text = 'El teléfono debe tener 10 dígitos, por ejemplo 55 1234 5678.\n\n' + rt.text; return rt;
      }
      if (/cambi|corregi|editar|modificar|agregar|anadir|telefono|celular/.test(n)) {
        var f = campoDe(n);
        if (!f) return R('¿Qué quieres cambiar?', ORDEN.map(function (k) { return 'Cambiar ' + CAMPOS[k]; }));
        s.paso = f; s.editar = true; return pregunta(f, s);
      }
      i = intencion(n, s, true);
      var rs = resumen(s);
      if (i) { rs.text = i.text + '\n\nTu solicitud sigue lista:\n' + rs.text; rs.actions = i.actions.concat(rs.actions); return rs; }
      rs.text = 'Tu solicitud está lista. Toca el botón para abrir WhatsApp con tu mensaje, o cambia algún dato.';
      return rs;
    }
    r = validar(p, raw, n, s);
    if (!r.ok) {
      var q = pregunta(p, s);
      i = p === 'nombre' ? null : intencion(n, s, true);
      if (i) return R(i.text + '\n\n' + q.text, q.chips, i.actions);
      return R(r.msg, q.chips);
    }
    s.d[p] = r.val;
    if (s.editar) { s.editar = false; s.paso = 'confirm'; return resumen(s); }
    var sig = ORDEN[ORDEN.indexOf(p) + 1];
    if (!sig) { s.paso = 'confirm'; return resumen(s); }
    s.paso = sig; return pregunta(sig, s);
  }

  function crear() {
    var s = { paso: null, d: {}, editar: false, solId: null, creada: null };
    return {
      s: s,
      inicio: function () {
        return R('Hola, soy el asistente automático de Excellence Dental. Puedo contarte de tratamientos y sedes, y armar tu solicitud de cita para la Dra. Brenda Cervantes. ¿En qué te ayudo?', MENU);
      },
      guardar: function () {
        var d = s.d;
        if (s.paso !== 'confirm' || !ST) return null;
        if (!s.solId) { s.solId = ST.id('s'); s.creada = new Date().toISOString(); }
        return ST.guardarSolicitud({ id: s.solId, nombre: d.nombre, tel: d.tel || '', tratamiento: d.trat, sede: SEDE, dia: d.dia, turno: d.turno,
          creada: s.creada, estado: 'nueva', origen: 'asistente' });
      },
      responder: function (texto) {
        var enFlujo = !!s.paso, r = interno(texto);
        try { registrar(limpiar(texto), r, enFlujo); } catch (e) { /* el registro nunca debe romper el chat */ }
        return r;
      }
    };
    function interno(texto) {
        var raw = limpiar(texto);
        if (!raw) return R('Escribe tu mensaje o elige una opción.', MENU);
        var n = norm(raw), u;
        if (/empezar de nuevo|empezar otra vez|reiniciar|volver a empezar|^cancelar|^menu$|^salir$/.test(n)) {
          s.paso = null; s.d = {}; s.editar = false; s.solId = null; s.creada = null;
          return R('Listo, empezamos de nuevo. ¿En qué te ayudo?', MENU);
        }
        u = urgencia(n);
        if (u) {
          if (s.paso) u.text += '\n\nCuando quieras, seguimos con tu solicitud.';
          return u;
        }
        if (s.paso) return flujo(s, raw, n);
        return intencion(n, s) || fallback();
    }
  }

  /* registro para el panel: tema de cada pregunta (fuera del flujo de cita) y preguntas sin respuesta */
  function tema(n) {
    if (urgencia(n)) return 'Urgencias';
    var T = [['Promo MUELITAS', /muelitas|promo|oferta|descuento/], ['Precios', /precio|costo|cuesta|cuanto|cobra|tarifa|presupuesto/],
      ['Colegas', /odontolog|colega|cirujano|catalogo|apoyo quirurgico/], ['Agendar cita', /cita|agendar|agenda|valoracion|reservar|apartar|quiero ir|consulta\b/],
      ['Sedes', /donde|ubicacion|direccion|sede|llegar|mapa|texmelucan|puebla|cuernav|plaza flor|morelos/], ['Horario', /horario|abren|abierto|abierta|a que hora|cierran|atienden|atencion|disponibilidad/],
      ['Muelas del juicio', /muela|cordal|tercer|juicio|extraccion|sacar/], ['Implantes', /implante/]];
    for (var i = 0; i < T.length; i++) if (T[i][1].test(n)) return T[i][0];
    return 'Otros';
  }
  function registrar(raw, r, enFlujo) {
    if (!ST || enFlujo || !raw) return;
    var n = norm(raw), t = tema(n), sin = /\[POR CONFIRMAR\]|por confirmar|no lo tengo confirmado/i.test(r.text), campo = null;
    if (sin) campo = /Vigencia: \[POR CONFIRMAR\]/.test(r.text) ? 'promo' : /horario aún no está confirmado/.test(r.text) ? 'horario'
      : /valoración aún no está confirmado/.test(r.text) ? 'valoracion' : null;
    ST.conversacion(t, sin, raw, campo);
  }

  var API = { crear: crear, norm: norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document === 'undefined') return;

  /* ---------- interfaz ---------- */
  function ui() {
    var ag = crear(), iniciado = false, ocupado = false, previo = null, inertados = [];
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function ticks() {
      var ns = 'http://www.w3.org/2000/svg', v = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
      v.setAttribute('viewBox', '0 0 18 14'); v.setAttribute('aria-hidden', 'true');
      p.setAttribute('d', 'M1.5 7.5l3.5 3.5 6.5-7M7 10.5l1 .5 8-7.5'); v.appendChild(p); return v;
    }
    function hora() { return new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }); }

    var fab = h('button', 'ag-fab'); fab.type = 'button'; fab.setAttribute('aria-haspopup', 'dialog');
    fab.setAttribute('aria-label', 'Escribir al asistente'); fab.title = 'Escribir al asistente';
    fab.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11.5h7M8.5 14.5h4"/></svg>';
    var panel = h('div', 'ag'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'ag-tt');
    var head = h('div', 'ag-head'), av = h('div', 'ag-av', 'ED'); av.setAttribute('aria-hidden', 'true');
    var ti = h('div', 'ag-ti'), tt = h('b', null, 'Excellence Dental · Asistente'); tt.id = 'ag-tt';
    var st = h('small', null, 'en línea'); st.setAttribute('aria-hidden', 'true'); ti.appendChild(tt); ti.appendChild(st);
    var x = h('button', 'ag-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar asistente');
    head.appendChild(av); head.appendChild(ti); head.appendChild(x);
    var note = h('p', 'ag-note', 'Asistente automático. No da diagnósticos. Tus datos solo se usan para armar tu mensaje. En esta demo, la solicitud se guarda solo en este navegador.');
    var log = h('div', 'ag-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite'); log.setAttribute('aria-label', 'Conversación');
    var form = h('form', 'ag-form'), lab = h('label', 'sr', 'Escribe tu mensaje'), inp = h('input', 'ag-in');
    inp.type = 'text'; inp.maxLength = 200; inp.id = 'ag-in'; inp.autocomplete = 'off'; inp.placeholder = 'Escribe tu mensaje'; lab.htmlFor = 'ag-in';
    var send = h('button', 'ag-send'); send.type = 'submit'; send.setAttribute('aria-label', 'Enviar mensaje');
    var sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), sp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '22'); sv.setAttribute('height', '22'); sv.setAttribute('aria-hidden', 'true');
    sp.setAttribute('d', 'M4 12l16-8-6 16-3-7z'); sp.setAttribute('fill', 'none'); sp.setAttribute('stroke', 'currentColor'); sp.setAttribute('stroke-width', '1.8'); sp.setAttribute('stroke-linejoin', 'round');
    sv.appendChild(sp); send.appendChild(sv);
    form.appendChild(lab); form.appendChild(inp); form.appendChild(send);
    panel.appendChild(head); panel.appendChild(note); panel.appendChild(log); panel.appendChild(form);
    document.body.appendChild(fab); document.body.appendChild(panel);

    function bajar() { log.scrollTop = log.scrollHeight; }
    function quitarChips() { var c = log.querySelectorAll('.ag-chips'); for (var i = 0; i < c.length; i++) c[i].remove(); }
    function burbuja(quien, texto, r) {
      var m = h('div', 'ag-m ' + quien), b = h('div', 'ag-b ' + (quien === 'me' ? 'me' : 'bot'), texto);
      var t = h('div', 'ag-t'); t.appendChild(document.createTextNode(hora()));
      if (quien === 'me') t.appendChild(ticks());
      b.appendChild(t); m.appendChild(b);
      if (r) {
        (r.actions || []).forEach(function (a) {
          var l = h('a', 'ag-act' + (a.alt ? ' alt' : ''), a.label); l.href = a.url;
          if (/^https/.test(a.url)) { l.target = '_blank'; l.rel = 'noopener'; }
          if (a.guardar) l.addEventListener('click', function () {
            var g = ag.guardar();
            if (g && !m.querySelector('.ag-ok')) { var ok = h('div', 'ag-t ag-ok', 'Solicitud registrada en el panel de la Dra. (demo).'); ok.setAttribute('role', 'status'); m.appendChild(ok); }
          });
          m.appendChild(l);
        });
        if (r.chips && r.chips.length) {
          var cs = h('div', 'ag-chips');
          r.chips.forEach(function (c) {
            var k = h('button', 'ag-chip', c); k.type = 'button';
            k.addEventListener('click', function () { enviar(c); }); cs.appendChild(k);
          });
          m.appendChild(cs);
        }
      }
      log.appendChild(m); bajar();
    }
    function responder(r) {
      ocupado = true; st.textContent = 'escribiendo…';
      var pt = h('div', 'ag-m'), pb = h('div', 'ag-b bot'), dots = h('span', 'ag-dots'); pt.setAttribute('aria-hidden', 'true');
      dots.appendChild(h('i')); dots.appendChild(h('i')); dots.appendChild(h('i')); pb.appendChild(dots); pt.appendChild(pb); log.appendChild(pt); bajar();
      setTimeout(function () {
        pt.remove(); st.textContent = 'en línea'; burbuja('bot', r.text, r); ocupado = false;
      }, reduce ? 150 : 500 + Math.min(r.text.length * 5, 600));
    }
    function enviar(t) {
      t = String(t || '').trim(); if (!t) return;
      if (ocupado) { inp.value = ''; return enviarCuando(t); } // no perder lo que escribió mientras responde
      quitarChips(); burbuja('me', t); inp.value = ''; responder(ag.responder(t));
    }
    function abrir(op, msg) {
      previo = op || document.activeElement; panel.hidden = false; fab.hidden = true; document.body.classList.add('ag-open');
      inertados = [];
      Array.prototype.forEach.call(document.body.children, function (e) {
        if (e !== panel && e.tagName !== 'SCRIPT' && !e.inert) { e.inert = true; inertados.push(e); }
      });
      if (!iniciado) { iniciado = true; responder(ag.inicio()); }
      if (msg) enviarCuando(msg);
      inp.focus();
    }
    function enviarCuando(msg) { var t = setInterval(function () { if (!ocupado) { clearInterval(t); enviar(msg); } }, 100); }
    function cerrar() {
      panel.hidden = true; fab.hidden = heroVis; document.body.classList.remove('ag-open');
      inertados.forEach(function (e) { e.inert = false; }); inertados = [];
      function vis(e) { return e && document.contains(e) && e.getClientRects().length > 0; }
      var f = vis(previo) ? previo : vis(fab) ? fab : document.querySelector('[data-agent-open]') || document.body;
      f.focus();
    }
    // el flotante sobra mientras se ve otro "Agendar" (hero, CTA final) o el pie, para no tapar contenido
    var heroVis = false, hc = document.querySelector('[data-hero-cta]'), visibles = new Set();
    if (hc && 'IntersectionObserver' in window) {
      fab.hidden = heroVis = true;
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) visibles.add(e.target); else visibles.delete(e.target); });
        document.body.classList.toggle('hero-cta', visibles.has(hc));
        heroVis = visibles.size > 0; if (panel.hidden) fab.hidden = heroVis;
      });
      [hc, document.querySelector('.final'), document.querySelector('footer')].forEach(function (el) { if (el) io.observe(el); });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); enviar(inp.value); });
    x.addEventListener('click', cerrar);
    fab.addEventListener('click', function () { abrir(fab); });
    document.addEventListener('click', function (e) {
      var o = e.target.closest && e.target.closest('[data-agent-open]');
      if (o) { e.preventDefault(); abrir(o, o.getAttribute('data-agent-msg')); }
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); cerrar(); return; }
      if (e.key !== 'Tab') return;
      var f = panel.querySelectorAll('button:not([disabled]),a[href],input'); if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui();
})(typeof window !== 'undefined' ? window : globalThis);
