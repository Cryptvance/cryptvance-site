/* Cryptvance theme controller (v71).
   Loaded synchronously in <head> so the right theme is set before first paint (no flash).
   Default is dark, as before. The choice is saved in localStorage under "cv-theme" and kept in sync
   across open tabs. This file replaces the copies that used to live inside app.js and several pages. */
(function () {
  'use strict';
  var KEY = 'cv-theme', root = document.documentElement;
  var BAR = { dark: '#0b1020', light: '#ffffff' };   // browser UI colour, matches the header

  var SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">';
  var SUN = SVG + '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"/></svg>';
  var MOON = SVG + '<path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z"/></svg>';

  function stored() {
    try { var t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; }
  }
  function current() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  /* High contrast mode (v114). Saved under "cv-contrast" as "more" or "off". With nothing saved it follows the
     device setting (prefers-contrast: more). It sits on top of the light or dark theme as html[data-contrast="more"]. */
  var CKEY = 'cv-contrast';
  var CSVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 3.4v17.2a8.6 8.6 0 0 0 0-17.2z" fill="currentColor" stroke="none"/></svg>';
  function cStored() { try { var t = localStorage.getItem(CKEY); return t === 'more' || t === 'off' ? t : null; } catch (e) { return null; } }
  function cSystem() { return !!(window.matchMedia && matchMedia('(prefers-contrast: more)').matches); }
  function cOn() { return root.getAttribute('data-contrast') === 'more'; }
  function cPaint() {
    var c = document.getElementById('contrast'); if (!c) return;
    c.setAttribute('aria-pressed', cOn() ? 'true' : 'false');
    c.setAttribute('aria-label', 'High contrast mode');
    c.setAttribute('title', cOn() ? 'High contrast: on' : 'High contrast: off');
  }
  function cApply(on) { if (on) root.setAttribute('data-contrast', 'more'); else root.removeAttribute('data-contrast'); cPaint(); }
  function mountContrast(after) {
    if (document.getElementById('contrast')) return;
    var c = document.createElement('button');
    c.type = 'button'; c.id = 'contrast'; c.className = 'theme cv-contrast'; c.innerHTML = CSVG;
    after.parentNode.insertBefore(c, after.nextSibling);
    cPaint();
    c.addEventListener('click', function () {
      var on = !cOn();
      root.classList.add('cv-anim'); cApply(on);
      try { localStorage.setItem(CKEY, on ? 'more' : 'off'); } catch (e) {}
      setTimeout(function () { root.classList.remove('cv-anim'); }, 350);
    });
  }

  function paint() {
    var dark = current() === 'dark';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', BAR[current()]);
    var b = document.getElementById('theme');
    if (b) {
      b.innerHTML = dark ? SUN : MOON;
      b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      b.setAttribute('title', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }
  function apply(t) { root.setAttribute('data-theme', t); paint(); }

  apply(stored() || 'dark');                       // runs before the page is drawn
  cApply((cStored() || (cSystem() ? 'more' : 'off')) === 'more');
  if (window.matchMedia) { try { matchMedia('(prefers-contrast: more)').addEventListener('change', function (e) { if (!cStored()) cApply(e.matches); }); } catch (e) {} }

  document.addEventListener('DOMContentLoaded', function () {
    paint();
    var b = document.getElementById('theme');
    if (!b) return;
    mountContrast(b);
    b.addEventListener('click', function () {
      var n = current() === 'dark' ? 'light' : 'dark';
      root.classList.add('cv-anim');
      apply(n);
      try { localStorage.setItem(KEY, n); } catch (e) {}
      setTimeout(function () { root.classList.remove('cv-anim'); }, 350);
    });
  });

  window.addEventListener('storage', function (e) {   // another tab changed it
    if (e.key === KEY && (e.newValue === 'light' || e.newValue === 'dark')) apply(e.newValue);
    if (e.key === CKEY) cApply((e.newValue || (cSystem() ? 'more' : 'off')) === 'more');
  });
  window.addEventListener('pageshow', function (e) {  // back/forward cache: re-read the saved choice
    if (e.persisted) { apply(stored() || 'dark'); cApply((cStored() || (cSystem() ? 'more' : 'off')) === 'more'); }
  });
})();

/* Async-loaded stylesheets (<link data-async media="print">): switch to all media once loaded.
   Replaces the old inline onload handler so the CSP can forbid inline event handlers. */
document.addEventListener('DOMContentLoaded', function () {
  [].forEach.call(document.querySelectorAll('link[data-async]'), function (l) {
    var go = function () { l.media = 'all'; };
    if (l.sheet) go(); else l.addEventListener('load', go);
  });
});
