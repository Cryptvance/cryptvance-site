/* Halving page logic. Needs cv-data.js. */
(function () {
  'use strict';
  var CV = window.CV, $ = function (i) { return document.getElementById(i); };
  if (!CV || !$('hv-d')) return;
  var LAST = 840000, NEXT = 1050000, LAST_TS = Date.UTC(2024, 3, 20, 0, 9, 27), target = 0, est = false;
  function supply(h) { var s = 0, r = 50, b = h; while (b > 0) { var n = Math.min(b, 210000); s += n * r; b -= n; r /= 2; } return s; }
  function z(n) { return n < 10 ? '0' + n : '' + n; }
  function show(h, estimated) {
    est = estimated;
    var left = Math.max(0, NEXT - h);
    target = Date.now() + left * 600000;
    $('hv-h').textContent = h.toLocaleString('en-US') + (estimated ? ' (est.)' : '');
    $('hv-left').textContent = left.toLocaleString('en-US');
    var pc = Math.min(100, Math.max(0, (h - LAST) / (NEXT - LAST) * 100));
    $('hv-pct').textContent = pc.toFixed(1) + '%'; $('hv-bar').style.width = pc.toFixed(1) + '%';
    $('hv-date').textContent = new Date(target).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
    var sp = supply(h); $('hv-sup').textContent = '≈ ' + Math.round(sp).toLocaleString('en-US') + ' BTC (' + (sp / 21e6 * 100).toFixed(1) + '% of 21M)';
    $('hv-note').textContent = estimated ? 'Live block height is unavailable, so this is estimated from the date of the last halving (a block every 10 minutes on average).' : 'Estimated from the live block height. Blocks arrive about every 10 minutes on average, so the real date can shift by days.';
  }
  function tick() {
    var ms = Math.max(0, target - Date.now()), s = Math.floor(ms / 1000);
    $('hv-d').textContent = Math.floor(s / 86400); $('hv-hr').textContent = z(Math.floor(s % 86400 / 3600)); $('hv-m').textContent = z(Math.floor(s % 3600 / 60)); $('hv-s').textContent = z(s % 60);
  }
  function refresh() {
    CV.height().then(function (r) { show(r.data, false); }).catch(function () { show(LAST + Math.floor((Date.now() - LAST_TS) / 600000), true); });
  }
  show(LAST + Math.floor((Date.now() - LAST_TS) / 600000), true); tick(); refresh();
  setInterval(tick, 1000); setInterval(function () { if (!document.hidden) refresh(); }, 60000);
  /* BTC chart */
  var box = $('hv-chart'), tabs = $('hv-ranges'), coin = { id: 'bitcoin', symbol: 'btc' }, days = 365;
  function load() { box.classList.add('busy'); CV.history(coin, days).then(function (r) { box.classList.remove('busy'); CV.chart(box, r.data, days); }).catch(function () { box.classList.remove('busy'); box.textContent = 'Chart unavailable right now.'; }); }
  tabs.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button[data-d]'); if (!b) return; days = +b.getAttribute('data-d'); [].forEach.call(tabs.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); load(); });
  load();
})();
