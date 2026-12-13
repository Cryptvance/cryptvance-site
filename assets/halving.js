/* Halving page logic. Needs cv-data.js. */
(function () {
  'use strict';
  var CV = window.CV, $ = function (i) { return document.getElementById(i); };
  if (!CV || !$('hv-d')) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var LAST = 840000, NEXT = 1050000, LAST_TS = Date.UTC(2024, 3, 20, 0, 9, 27), target = 0, est = false, shownH = -1;
  function supply(h) { var s = 0, r = 50, b = h; while (b > 0) { var n = Math.min(b, 210000); s += n * r; b -= n; r /= 2; } return s; }
  function z(n) { return n < 10 ? '0' + n : '' + n; }
  function show(h, estimated) {
    var left = Math.max(0, NEXT - h), prevH = shownH, prevEst = est;
    /* Only move the target when the height changes; otherwise each 60s refresh would push it forward and the clock would snap back. */
    if (h !== shownH || estimated !== est || !target) { target = Date.now() + left * 600000; shownH = h; }
    est = estimated;
    if (prevH > 0 && h > prevH && !prevEst && !estimated && !reduce) { var rg = $('hv-ring'); rg.classList.remove('hv-mined'); void rg.offsetWidth; rg.classList.add('hv-mined'); setTimeout(function () { rg.classList.remove('hv-mined'); }, 4800); }
    $('hv-h').textContent = h.toLocaleString('en-US') + (estimated ? ' (est.)' : '');
    $('hv-left').textContent = left.toLocaleString('en-US');
    var pc = Math.min(100, Math.max(0, (h - LAST) / (NEXT - LAST) * 100));
    $('hv-pct').textContent = pc.toFixed(1) + '%'; $('hv-ep').textContent = Math.max(0, h - LAST).toLocaleString('en-US');
    $('hv-arc').style.strokeDashoffset = (100 - pc).toFixed(2);
    $('hv-ring').setAttribute('aria-label', pc.toFixed(1) + '% of this halving epoch is complete (' + Math.max(0, h - LAST).toLocaleString('en-US') + ' of 210,000 blocks)');
    $('hv-date').textContent = new Date(target).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
    var sp = supply(h); $('hv-sup').textContent = '≈ ' + Math.round(sp).toLocaleString('en-US') + ' BTC (' + (sp / 21e6 * 100).toFixed(1) + '% of 21M)';
    $('hv-note').textContent = estimated ? 'Live block height is unavailable, so this is estimated from the date of the last halving (a block every 10 minutes on average).' : 'Estimated from the live block height. Blocks arrive about every 10 minutes on average, so the real date can shift by days.';
  }
  /* Flip digits: each digit is a small split-flap (top half falls, bottom half lands). Only digits that change flip. */
  function cell(ch) { var f = document.createElement('span'); f.className = 'fd'; f.setAttribute('data-v', ch);
    ['fd-h fd-top', 'fd-h fd-bot', 'fd-fl fd-ft', 'fd-fl fd-fb'].forEach(function (c) { var p = document.createElement('span'); p.className = c; p.appendChild(document.createElement('span')).textContent = ch; f.appendChild(p); });
    return f; }
  function flipTo(f, ch) {
    var old = f.getAttribute('data-v'); if (old === ch) return;
    var p = f.children; f.setAttribute('data-v', ch);
    if (reduce) { for (var i = 0; i < 4; i++) p[i].firstChild.textContent = ch; return; }
    f.classList.remove('go'); void f.offsetWidth;
    p[0].firstChild.textContent = ch; p[2].firstChild.textContent = old; p[3].firstChild.textContent = ch;
    f.classList.add('go');
    clearTimeout(f._t); f._t = setTimeout(function () { p[1].firstChild.textContent = ch; f.classList.remove('go'); }, 600);
  }
  function setDigits(el, str) {
    if (el.getAttribute('data-s') === null || el.children.length !== str.length) {   /* first draw, or the number of digits changed */
      el.textContent = ''; for (var i = 0; i < str.length; i++) el.appendChild(cell(str.charAt(i)));
    } else { for (var k = 0; k < str.length; k++) flipTo(el.children[k], str.charAt(k)); }
    el.setAttribute('data-s', str);
  }
  var lastMin = -1;
  function tick() {
    var ms = Math.max(0, target - Date.now()), s = Math.floor(ms / 1000), d = Math.floor(s / 86400), hr = Math.floor(s % 86400 / 3600), mi = Math.floor(s % 3600 / 60);
    setDigits($('hv-d'), '' + d); setDigits($('hv-hr'), z(hr)); setDigits($('hv-m'), z(mi)); setDigits($('hv-s'), z(s % 60));
    if (mi !== lastMin) { lastMin = mi; $('hv-cd').setAttribute('aria-label', 'Next halving in about ' + d + ' days, ' + hr + ' hours and ' + mi + ' minutes'); }
  }
  function refresh() {
    CV.height().then(function (r) { show(r.data, false); }).catch(function () { show(LAST + Math.floor((Date.now() - LAST_TS) / 600000), true); });
  }
  /* Add-to-calendar reminder (.ics). The date is an estimate, so the reminder fires a week early. */
  var note = $('hv-note');
  if (note && note.parentNode && window.Blob && window.URL) {
    var cal = document.createElement('button'); cal.type = 'button'; cal.className = 'btn alt hv-cal'; cal.textContent = 'Add halving reminder to calendar';
    cal.onclick = function () {
      var d = new Date(target), y = d.getFullYear(), m = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2), e = new Date(target + 86400000);
      var end = e.getFullYear() + ('0' + (e.getMonth() + 1)).slice(-2) + ('0' + e.getDate()).slice(-2);
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cryptvance//Halving//EN', 'BEGIN:VEVENT', 'UID:halving-' + y + m + dd + '@cryptvance.netlify.app',
        'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), 'DTSTART;VALUE=DATE:' + y + m + dd, 'DTEND;VALUE=DATE:' + end,
        'SUMMARY:Bitcoin halving (estimated date)', 'DESCRIPTION:Estimated from block height. Blocks arrive about every 10 minutes so the real date can shift by days. Live countdown: https://cryptvance.netlify.app/halving.html',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Bitcoin halving is expected in about a week', 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var u = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), a = document.createElement('a');
      a.href = u; a.download = 'bitcoin-halving.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      try { window.umami && window.umami.track('halving_calendar'); } catch (x) {}
    };
    note.parentNode.insertBefore(cal, note.nextSibling);
  }
  show(LAST + Math.floor((Date.now() - LAST_TS) / 600000), true); tick(); refresh();
  setInterval(tick, 1000); setInterval(function () { if (!document.hidden) refresh(); }, 60000);
  /* BTC chart */
  var box = $('hv-chart'), tabs = $('hv-ranges'), coin = { id: 'bitcoin', symbol: 'btc' }, days = 365;
  function load() { box.classList.add('busy'); CV.history(coin, days).then(function (r) { box.classList.remove('busy'); CV.chart(box, r.data, days); }).catch(function () { box.classList.remove('busy'); CV.fail(box, { what: 'the Bitcoin chart', retry: function () { CV.skel(box, 'chart', { label: 'Loading chart\u2026' }); load(); } }); }); }
  tabs.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button[data-d]'); if (!b) return; days = +b.getAttribute('data-d'); [].forEach.call(tabs.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); load(); });
  load();
})();
