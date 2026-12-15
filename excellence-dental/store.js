/* Almacenamiento compartido de la demo (sitio, asistente y panel). Clave 'excellence.v2' en localStorage (v1 tenía datos de otra sede: se ignora), con respaldo en memoria. */
(function (root) {
  'use strict';
  var KEY = 'excellence.v2', mem = null, ls = null, persiste = false;
  try {
    if (typeof document !== 'undefined') {
      ls = root.localStorage; ls.setItem(KEY + '.t', '1'); ls.removeItem(KEY + '.t'); persiste = true;
    }
  } catch (e) { ls = null; persiste = false; }

  var TRATS = ['Muelas del juicio / extracción quirúrgica', 'Implantes dentales', 'Prótesis, coronas o puente', 'Diseño de sonrisa / resinas',
    'Biopsia o frenilectomía', 'Cirugía regenerativa / PRF', 'Apoyo quirúrgico a odontólogo', 'Aún no sé / valoración general'];
  // campo de respuesta pendiente -> etiqueta
  var CAMPOS = { horario: 'Horario de atención', valoracion: 'Costo de la valoración', promo: 'Vigencia de la promo' };

  function vacio() { return { v: 1, sembrado: false, ayuda: false, sol: [], pend: [], conv: [], citas: [], pac: [], col: [], cfg: {} }; }
  function load() {
    var t = null, d = null, b = vacio();
    try { t = persiste ? ls.getItem(KEY) : mem; } catch (e) { t = mem; }
    try { d = t ? JSON.parse(t) : null; } catch (e) { d = null; }
    if (d && typeof d === 'object') Object.keys(b).forEach(function (k) {
      if (d[k] !== undefined && Array.isArray(d[k]) === Array.isArray(b[k]) && typeof d[k] === typeof b[k]) b[k] = d[k];
    });
    return b;
  }
  function save(d) {
    var t = JSON.stringify(d); mem = t;
    try { if (ls) { ls.setItem(KEY, t); persiste = true; } } catch (e) { persiste = false; }
    return persiste;
  }
  function id(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  // 10 dígitos de México (acepta espacios, guiones, +52); null si no es válido
  function tel(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (/[^\d\s().+-]/.test(s)) return null;
    var n = s.replace(/\D/g, '');
    if (n.length === 12 && n.slice(0, 2) === '52') n = n.slice(2);
    else if (n.length === 13 && n.slice(0, 3) === '521') n = n.slice(3);
    return /^\d{10}$/.test(n) ? n : null;
  }
  function cfg() { return load().cfg; }

  function guardarSolicitud(o) {
    var d = load(), i = -1;
    d.sol.forEach(function (x, j) { if (x.id === o.id) i = j; });
    if (i >= 0) { if (d.sol[i].estado !== 'nueva') return d.sol[i]; Object.keys(o).forEach(function (k) { d.sol[i][k] = o[k]; }); }
    else { d.sol.unshift(o); if (d.sol.length > 200) d.sol.length = 200; }
    save(d); return o;
  }
  // cuenta el tema; si no hubo respuesta, deja una pendiente (una por campo, o por texto si no hay campo)
  function conversacion(tema, sinResp, texto, campo) {
    var d = load(), t = String(texto || '').slice(0, 120), k = campo || ('o:' + t.toLowerCase()), p = null;
    d.conv.push({ t: new Date().toISOString(), tema: tema });
    if (d.conv.length > 400) d.conv.splice(0, d.conv.length - 400);
    if (sinResp && t) {
      d.pend.forEach(function (x) { if (x.estado === 'abierta' && (x.clave || x.campo || 'o:' + x.texto.toLowerCase()) === k) p = x; });
      if (p) { p.veces = (p.veces || 1) + 1; p.texto = t; }
      else d.pend.unshift({ id: id('q'), tema: tema, campo: campo || null, clave: k, texto: t, creada: new Date().toISOString(), veces: 1, estado: 'abierta' });
      if (d.pend.length > 100) d.pend.length = 100;
    }
    save(d);
  }

  // sitio: reemplaza los [POR CONFIRMAR] marcados con data-cfg por lo que llenó la Dra.
  function aplicarCfg() {
    var c = cfg(), els = document.querySelectorAll('[data-cfg]');
    Array.prototype.forEach.call(els, function (e) {
      if (e.dataset.orig === undefined) e.dataset.orig = e.textContent;
      var v = c[e.getAttribute('data-cfg')];
      e.textContent = v || e.dataset.orig; e.classList.toggle('pend', !v);
    });
  }
  if (typeof document !== 'undefined' && document.querySelector) {
    var ini = function () { if (document.querySelector('[data-cfg]')) { aplicarCfg(); root.addEventListener('storage', aplicarCfg); } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ini); else ini();
  }

  var API = { KEY: KEY, TRATS: TRATS, CAMPOS: CAMPOS, load: load, save: save, id: id, tel: tel, cfg: cfg, guardarSolicitud: guardarSolicitud,
    conversacion: conversacion, persiste: function () { return persiste; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.ExStore = API;
})(typeof window !== 'undefined' ? window : globalThis);
