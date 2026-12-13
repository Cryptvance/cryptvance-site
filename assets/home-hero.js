/* Home hero: the halving countdown chip.
   Needs cv-data.js (CV.get, CV.height, CV.fmt, CV.pct, CV.spark, CV.ago). */
(function () {
  'use strict';
  var CV = window.CV, $ = function (i) { return document.getElementById(i); };
  if (!CV || !CV.get) return;

  /* ---------- Halving chip (same constants as halving.js) ---------- */
  var chip = $('hh-halving'), out = $('hh-hv');
  var LAST = 840000, NEXT = 1050000, LAST_TS = Date.UTC(2024, 3, 20, 0, 9, 27), BLOCK_MS = 600000;
  var target = 0, est = true, lastDays = -1;
  function z(n) { return n < 10 ? '0' + n : '' + n; }
  function setTarget(h, estimated) {
    target = Date.now() + Math.max(0, NEXT - h) * BLOCK_MS; est = estimated; lastDays = -1; tick();
  }
  function tick() {
    if (!out || !target) return;
    var ms = Math.max(0, target - Date.now()), s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
    if (ms <= 0) { out.textContent = 'due now'; return; }
    out.textContent = (est ? '~' : '') + d + 'd ' + z(Math.floor(s % 86400 / 3600)) + 'h ' + z(Math.floor(s % 3600 / 60)) + 'm ' + z(s % 60) + 's';
    if (d !== lastDays && chip) {   /* keep the spoken label calm: it changes once a day, not every second */
      lastDays = d;
      chip.setAttribute('aria-label', 'Next Bitcoin halving in about ' + d + ' days. Open the countdown.');
    }
  }
  if (chip && out) {
    setTarget(LAST + Math.floor((Date.now() - LAST_TS) / BLOCK_MS), true);   /* instant estimate, no network */
    var hv = function () { CV.height().then(function (r) { setTarget(r.data, false); }).catch(function () {}); };
    hv();
    setInterval(tick, 1000);
    setInterval(function () { if (!document.hidden) hv(); }, 60000);
  }
})();
