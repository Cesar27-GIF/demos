/* Utilidades comunes (sitio y panel): crear nodos y aviso "Hecho · Deshacer" de 8 s. */
(function (root) {
  'use strict';
  function h(tag, a) {
    var e = document.createElement(tag); a = a || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k]; if (v == null || v === false) return;
      if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) kid(e, arguments[i]);
    return e;
  }
  function kid(e, c) { if (Array.isArray(c)) c.forEach(function (x) { kid(e, x); }); else if (c != null && c !== false) e.appendChild(typeof c === 'object' ? c : document.createTextNode(c)); }
  function vaciar(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }

  var el = null, t = null, undo = null;
  function toast(msg, fn, plano) {
    el = el || document.getElementById('toast'); if (!el) return;
    clearTimeout(t); vaciar(el); undo = fn || null;
    el.appendChild(h('span', { text: plano ? msg : 'Hecho · ' + msg }));
    if (fn) el.appendChild(h('button', { type: 'button', class: 'btn light sm', 'aria-keyshortcuts': 'Control+Z', onclick: usar }, 'Deshacer'));
    el.classList.add('on'); cuenta();
  }
  function cuenta() { clearTimeout(t); t = setTimeout(ocultar, 8000); }
  function ocultar() { undo = null; if (el) { el.classList.remove('on'); setTimeout(function () { if (!el.classList.contains('on')) vaciar(el); }, 200); } }
  function usar() { var f = undo; ocultar(); if (f) f(); }
  document.addEventListener('DOMContentLoaded', function () {
    el = document.getElementById('toast'); if (!el) return;
    ['mouseenter', 'focusin'].forEach(function (e) { el.addEventListener(e, function () { clearTimeout(t); }); });   // WCAG 2.2.1: pausa con ratón/foco
    ['mouseleave', 'focusout'].forEach(function (e) { el.addEventListener(e, function () { if (el.classList.contains('on')) cuenta(); }); });
    document.addEventListener('keydown', function (ev) { if ((ev.ctrlKey || ev.metaKey) && ev.key === 'z' && undo && !/INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || '')) { ev.preventDefault(); usar(); } });
  });
  root.UI = { h: h, vaciar: vaciar, toast: toast };
})(window);
