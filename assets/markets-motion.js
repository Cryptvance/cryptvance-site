/* Markets motion: rows fade in after the skeleton, prices count up once, sparklines draw in.
   Watches the table body, so it needs no changes to markets-dom.js's table code. */
(function () {
  'use strict';
  var tb = document.getElementById('cv-top10');
  if (!tb || !window.MutationObserver) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var state = 'skeleton', timer = 0, again = 0;   /* skeleton -> revealing -> done */

  function arm(svg) {
    var pl = svg && svg.querySelector && svg.querySelector('polyline');
    if (!pl) return;
    pl.setAttribute('pathLength', '1'); svg.classList.add('mv-draw');
  }
  /* count a cell's number up from zero, keeping the same decimals and wording */
  function roll(td, ms) {
    var txt = td.textContent, m = /^([^\d]*)([\d,]*\.?\d+)(.*)$/.exec(txt);
    if (!m) return;
    var dec = (m[2].split('.')[1] || '').length, end = parseFloat(m[2].replace(/,/g, ''));
    if (!(end > 0)) return;
    var t0 = 0;
    function frame(t) {
      if (!td.isConnected) return;
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      td.textContent = p >= 1 ? txt : m[1] + (end * e).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
      if (p < 1) requestAnimationFrame(frame); else td.style.minWidth = '';
    }
    requestAnimationFrame(frame);
  }
  function reveal() {
    clearTimeout(timer); state = 'revealing'; tb.removeAttribute('aria-busy');
    if (reduce) { state = 'done'; return; }
    tb.classList.add('mv-first');
    var rows = [].slice.call(tb.rows, 0, 24), cells = [];
    rows.forEach(function (r) {
      [r.querySelector('.cv-pr'), r.querySelector('.cv-ch')].forEach(function (c) { if (c) cells.push(c); });
      arm(r.querySelector('.cv-sp svg'));
    });
    /* hold each cell at its final width so the columns do not jump while the digits grow */
    var w = cells.map(function (c) { return c.getBoundingClientRect().width; });
    cells.forEach(function (c, i) { c.style.minWidth = w[i] + 'px'; roll(c, 850); });
    timer = setTimeout(finish, 1700);
  }
  function finish() { clearTimeout(timer); tb.classList.remove('mv-first'); state = 'done'; }

  /* Live price flash: each 60s refresh rebuilds the rows, so compare every price with the one we saw last time.
     Only refreshes 25 s to 2.5 min apart count, so the jump from a cached table to the first live prices does not flash. */
  var last = { t: 0, m: {} };
  function flash(c, up) {
    c.classList.remove('mv-up', 'mv-dn'); void c.offsetWidth; c.classList.add(up ? 'mv-up' : 'mv-dn');
    setTimeout(function () { c.classList.remove('mv-up', 'mv-dn'); }, 1700);
  }
  function diff() {
    var now = Date.now(), gap = now - last.t, ok = last.t && gap > 25000 && gap < 150000 && state === 'done' && !reduce, m = {};
    [].forEach.call(tb.rows, function (r) {
      var id = r.getAttribute('data-id'), c = r.querySelector('.cv-pr');
      if (!id || !c) return;
      var v = parseFloat(c.textContent.replace(/[^\d.]/g, ''));
      if (!(v > 0)) return;
      var o = last.m[id]; m[id] = v;
      if (ok && o && v !== o) flash(c, v > o);
    });
    last = { t: now, m: m };
  }

  new MutationObserver(function (list) {
    var rebuilt = false;   /* one table rebuild adds many rows: act once per batch, not once per row */
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.target === tb) {
        for (var j = 0; j < r.addedNodes.length; j++) if (r.addedNodes[j].getAttribute && r.addedNodes[j].getAttribute('data-id')) rebuilt = true;
      } else if (state === 'done' && !reduce && r.target.classList && r.target.classList.contains('cv-sp')) {
        for (var k = 0; k < r.addedNodes.length; k++) arm(r.addedNodes[k]);   /* a sparkline that arrived late */
      }
    }
    if (rebuilt) diff();
    if (rebuilt) { if (state === 'skeleton') reveal(); else if (state === 'revealing') { if (again++ < 2) reveal(); else finish(); } }
    else if (state === 'skeleton' && !tb.querySelector('.sk-row')) { tb.removeAttribute('aria-busy'); state = 'done'; }
  }).observe(tb, { childList: true, subtree: true });
})();
