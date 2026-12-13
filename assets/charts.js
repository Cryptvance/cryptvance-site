/* All-coins market table (market cap above $1M) with search, sorting, 24h change and a 24h mini-chart, plus an interactive price chart. Needs cv-data.js. */
(function () {
  'use strict';
  var tb = document.getElementById('cv-top10'), box = document.getElementById('cv-chart');
  if (!tb || !box || !window.CV) return;
  var CV = window.CV, all = [], cur = null, days = 7, PAGE = 50, shown = PAGE, sortK = 'mcap', dir = -1, q = '';
  var note = document.getElementById('cv-note'), title = document.getElementById('cv-chart-title'), tabs = document.getElementById('cv-ranges');
  var more = document.getElementById('cv-more'), cnt = document.getElementById('cv-count'), inp = document.getElementById('cv-q'), head = document.getElementById('cv-head');

  function cap(n) {
    if (!(n > 0)) return '–';
    var u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']];
    for (var i = 0; i < u.length; i++) if (n >= u[i][0]) return '$' + (n / u[i][0]).toFixed(n / u[i][0] >= 100 ? 0 : 2) + u[i][1];
    return '$' + Math.round(n).toLocaleString('en-US');
  }
  function chg(c, k) { var td = CV.el('td', 'cv-ch ' + (c[k] >= 0 ? 'up' : 'dn'), CV.pct(c[k])); return td; }

  /* 24h mini-charts: bulk series for the top 500, lazy per-coin fetch (2 at a time, only rows on screen) for the rest */
  var sIdx = null, sMap = {}, cells = {}, io = null, fq = [], busy = 0;
  function indexSparks(list) {
    var id = {}, key = {};
    list.forEach(function (x) { id[x[0]] = x; key[x[1] + '|' + x[2]] = x[3]; });
    sIdx = { id: id, key: key };
  }
  function sparkFor(c) {
    if (sMap[c.id]) return sMap[c.id];
    if (!sIdx) return null;
    var sym = String(c.symbol).toLowerCase(), gid = c.pp ? String(c.id).split('-').slice(1).join('-') : c.id, x = sIdx.id[gid];
    return (x && x[1] === sym ? x[3] : sIdx.key[sym + '|' + String(c.name).toLowerCase()]) || null;
  }
  function putSpark(c, pts) {
    var td = cells[c.id]; if (!td) return;
    td.textContent = ''; td.appendChild(CV.spark(pts, 64, 24, String(c.symbol).toUpperCase() + ' price, last 24 hours'));
  }
  function pump() {
    while (busy < 2 && fq.length) {
      var c = fq.shift(); busy++;
      CV.history(c, 1).then(function (r) { var v = r.data.map(function (p) { return p[1]; }); if (v.length > 1) { sMap[this.id] = v; putSpark(this, v); } }.bind(c)).catch(function () {}).then(function () { busy--; pump(); });
    }
  }
  function lazy(entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      var c = e.target._c; if (c && !sMap[c.id] && fq.indexOf(c) < 0) { fq.push(c); pump(); }
    });
  }  function drawRow(c) {
    var tr = CV.el('tr'); tr.tabIndex = 0; tr.setAttribute('data-id', c.id);
    tr.appendChild(CV.el('td', 'cv-rk', String(c.rank)));
    var td = CV.el('td', 'cv-nm');
    if (/^https:\/\//.test(c.image || '')) { var im = CV.el('img'); im.src = c.image; im.alt = ''; im.width = 22; im.height = 22; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.onerror = function () { im.style.visibility = 'hidden'; }; td.appendChild(im); }
    td.appendChild(CV.el('b', '', String(c.symbol).toUpperCase())); tr.appendChild(td);
    tr.title = c.name; tr.setAttribute('aria-label', c.name + ' (' + String(c.symbol).toUpperCase() + ')');
    tr.appendChild(CV.el('td', 'cv-pr', CV.fmt(c.price)));
    tr.appendChild(CV.el('td', 'cv-mc', cap(c.mcap)));
    tr.appendChild(chg(c, 'c24'));
    var sp = CV.el('td', 'cv-sp'), pts = sparkFor(c); cells[c.id] = sp;
    sp.appendChild(CV.spark(pts, 64, 24, String(c.symbol).toUpperCase() + ' price, last 24 hours')); tr.appendChild(sp);
    if (!pts && io) { tr._c = c; io.observe(tr); }
    function pick() { cur = c; load(); mark(); try { title.scrollIntoView({ block: 'start' }); } catch (e) {} }
    tr.addEventListener('click', pick);
    tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    return tr;
  }
  function view() {
    var t = q.trim().toLowerCase(), l = all;
    if (t) l = l.filter(function (c) { return c.name.toLowerCase().indexOf(t) > -1 || String(c.symbol).toLowerCase().indexOf(t) > -1; });
    var k = sortK, d = dir;
    return l.slice().sort(function (a, b) {
      if (k === 'name') return d * a.name.localeCompare(b.name);
      var x = a[k], y = b[k]; x = x == null || isNaN(x) ? -Infinity : x; y = y == null || isNaN(y) ? -Infinity : y;
      return d * (x - y) || a.rank - b.rank;
    });
  }
  function mark() { [].forEach.call(tb.children, function (r) { r.classList.toggle('on', !!cur && r.getAttribute('data-id') === cur.id); }); }
  function paint() {
    var l = view(); tb.textContent = ''; cells = {}; fq = []; if (io) io.disconnect();
    l.slice(0, shown).forEach(function (c) { tb.appendChild(drawRow(c)); });
    if (!l.length) { var tr = CV.el('tr'), td = CV.el('td', 'muted', all.length ? 'No coin matches your search.' : 'Loading live prices…'); td.colSpan = 6; tr.appendChild(td); tb.appendChild(tr); }
    if (cnt) cnt.textContent = all.length ? 'Showing ' + Math.min(shown, l.length).toLocaleString('en-US') + ' of ' + l.length.toLocaleString('en-US') + ' coins with a market cap above $1M.' : '';
    if (more) more.hidden = l.length <= shown;
    mark();
  }
  function load() {
    if (!cur) return;
    title.textContent = cur.name + ' price, ' + (days === 1 ? '24 hours' : days === 365 ? '1 year' : days + ' days');
    box.classList.add('busy');
    if (!box.firstChild || box.querySelector('.cv-fail')) CV.skel(box, 'chart', { label: 'Loading chart\u2026' });
    CV.history(cur, days).then(function (r) {
      box.classList.remove('busy'); CV.chart(box, r.data, days);
      note.textContent = r.stale ? 'Showing saved data from ' + CV.ago(r.t) + '. Live sources are not answering right now.' : 'Hover or touch the chart to read a price. Tap a coin in the table to chart it.';
    }).catch(function () { box.classList.remove('busy'); CV.fail(box, { what: 'the price chart', retry: function () { CV.skel(box, 'chart', { label: 'Loading chart\u2026' }); load(); } }); });
  }
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-d]'); if (!b) return;
    days = +b.getAttribute('data-d');
    [].forEach.call(tabs.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    load();
  });
  if (head) head.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-k]'); if (!b) return;
    var k = b.getAttribute('data-k');
    if (k === sortK) dir = -dir; else { sortK = k; dir = k === 'name' ? 1 : -1; }
    [].forEach.call(head.querySelectorAll('th'), function (th) { th.removeAttribute('aria-sort'); });
    b.parentNode.setAttribute('aria-sort', dir < 0 ? 'descending' : 'ascending');
    shown = PAGE; paint();
  });
  if (inp) inp.addEventListener('input', function () { q = inp.value; shown = PAGE; paint(); });
  if (more) more.addEventListener('click', function () { shown += 100; paint(); });

  function set(r, first) {
    all = r.data;
    if (first || !cur) cur = all.filter(function (c) { return c.symbol === 'btc'; })[0] || all[0];
    else cur = all.filter(function (c) { return c.id === cur.id; })[0] || cur;
    paint();
  }
  if (window.IntersectionObserver) io = new IntersectionObserver(lazy, { rootMargin: '200px' });
  var sk = CV.peek && CV.peek('sparks24'); if (sk && sk.data && sk.data.length) indexSparks(sk.data);
  CV.sparks().then(function (r) { indexSparks(r.data); if (all.length) paint(); }).catch(function () {});
  var pk = CV.peek && CV.peek('allcoins'), painted = false;
  if (pk && pk.data && pk.data.length) { set(pk, true); load(); painted = true; }
  function loadAll() {
    CV.allcoins().then(function (r) {
      set(r, !painted); if (!painted) load(); painted = true;
      if (r.stale) note.textContent = 'Showing saved prices from ' + CV.ago(r.t) + '.';
    }).catch(function () {
      var again = function () { CV.skel(tb, 'rows', { cols: 6, n: 8 }); if (!cur) CV.skel(box, 'chart', { label: 'Loading chart\u2026' }); loadAll(); };
      CV.fail(tb, { row: true, cols: 6, what: 'live prices', retry: again });
      if (!cur) CV.fail(box, { what: 'the price chart', retry: again });   /* the chart waits for the coin list, so it needs a way back too */
    });
  }
  if (!box.firstChild) CV.skel(box, 'chart', { label: 'Loading chart\u2026' });
  loadAll();
  /* back online: refresh the table and the chart without waiting for the next timer */
  addEventListener('online', function () { if (document.hidden || !all.length) return; CV.allcoins().then(function (r) { if (!r.stale) { set(r, false); load(); } }).catch(function () {}); });
  /* refresh every minute, with a visible countdown and a signal when new prices arrive */
  var EVERY = 60, ticks = 0, due = Date.now() + EVERY * 1000, going = false, hold = 0;
  var live = document.getElementById('cv-live'), txt = document.getElementById('cv-next'), say = document.getElementById('cv-say');
  function signal(ok) {
    hold = Date.now() + 3000;
    txt.textContent = ok ? '\u2713 Prices updated' : 'Couldn\u2019t refresh. Showing earlier prices';
    say.textContent = txt.textContent;
    live.className = 'cv-live ' + (ok ? 'ok' : 'bad');
  }
  function refresh() {
    going = true; txt.textContent = 'Updating\u2026'; say.textContent = '';
    var full = ++ticks % 5 === 0 || !all.length;   /* full list every 5th minute */
    (full ? CV.allcoins() : CV.top()).then(function (r) {
      if (!r.stale) {
        if (full) set(r, false); else merge(r.data);
        note.textContent = 'Tap a coin in the table to chart it.'; if (window.dm) window.dm();
      }
      signal(!r.stale);
    }).catch(function () { signal(false); }).then(function () { going = false; due = Date.now() + EVERY * 1000; });
  }
  function merge(list) {
    var by = {};
    function k(c) { return (c.symbol + '|' + c.name).toLowerCase(); }
    list.forEach(function (c) { if (c.price > 0) by[k(c)] = c; });
    all.forEach(function (c) { var n = by[k(c)]; if (n) { c.price = n.price; c.mcap = n.mcap; c.c24 = n.c24; } });
    paint();
  }
  setInterval(function () {
    if (document.hidden || going || Date.now() < hold) return;
    var left = Math.ceil((due - Date.now()) / 1000);
    if (left <= 0) return refresh();
    live.className = 'cv-live'; txt.textContent = 'Next price update in ' + left + 's';
  }, 500);
})();
