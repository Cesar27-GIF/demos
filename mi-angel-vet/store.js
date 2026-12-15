/* Almacenamiento compartido (sitio y panel). localStorage con respaldo en memoria. */
(function (root) {
  'use strict';
  var KEY = 'miangelvet.v1', mem = null, ls = null, persiste = false;
  try {
    if (typeof document !== 'undefined') { ls = root.localStorage; ls.setItem(KEY + '.t', '1'); ls.removeItem(KEY + '.t'); persiste = true; }
  } catch (e) { ls = null; persiste = false; }

  function vacio() { return { v: 1, sembrado: false, ayuda: false, sol: [], citas: [], pac: [] }; }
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
  var API = { KEY: KEY, load: load, save: save, id: id, tel: tel, persiste: function () { return persiste; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.VetStore = API;
})(typeof window !== 'undefined' ? window : globalThis);
