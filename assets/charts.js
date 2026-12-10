/* All-coins market table (market cap above $1M) with search, sorting, 24h / 7d / 30d change, plus an interactive price chart. Needs cv-data.js. */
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
  function drawRow(c) {
    var tr = CV.el('tr'); tr.tabIndex = 0; tr.setAttribute('data-id', c.id);
    tr.appendChild(CV.el('td', 'cv-rk', String(c.rank)));
    var td = CV.el('td', 'cv-nm');
    if (/^https:\/\//.test(c.image || '')) { var im = CV.el('img'); im.src = c.image; im.alt = ''; im.width = 22; im.height = 22; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.onerror = function () { im.style.visibility = 'hidden'; }; td.appendChild(im); }
    td.appendChild(CV.el('b', '', c.name)); td.appendChild(CV.el('small', 'muted', String(c.symbol).toUpperCase())); tr.appendChild(td);
    tr.appendChild(CV.el('td', 'cv-pr', CV.fmt(c.price)));
    tr.appendChild(CV.el('td', 'cv-mc', cap(c.mcap)));
    tr.appendChild(chg(c, 'c24')); tr.appendChild(chg(c, 'c7')); tr.appendChild(chg(c, 'c30'));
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
    var l = view(); tb.textContent = '';
    l.slice(0, shown).forEach(function (c) { tb.appendChild(drawRow(c)); });
    if (!l.length) { var tr = CV.el('tr'), td = CV.el('td', 'muted', all.length ? 'No coin matches your search.' : 'Loading live prices…'); td.colSpan = 7; tr.appendChild(td); tb.appendChild(tr); }
    if (cnt) cnt.textContent = all.length ? 'Showing ' + Math.min(shown, l.length).toLocaleString('en-US') + ' of ' + l.length.toLocaleString('en-US') + ' coins with a market cap above $1M.' : '';
    if (more) more.hidden = l.length <= shown;
    mark();
  }
  function load() {
    if (!cur) return;
    title.textContent = cur.name + ' price, ' + (days === 1 ? '24 hours' : days === 365 ? '1 year' : days + ' days');
    box.classList.add('busy');
    CV.history(cur, days).then(function (r) {
      box.classList.remove('busy'); CV.chart(box, r.data, days);
      note.textContent = r.stale ? 'Showing saved data from ' + CV.ago(r.t) + '. Live sources are not answering right now.' : 'Hover or touch the chart to read a price. Tap a coin in the table to chart it.';
    }).catch(function () { box.classList.remove('busy'); box.textContent = ''; box.appendChild(CV.el('p', 'muted', 'Chart data is unavailable for this coin right now. Try again in a minute.')); });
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
  var pk = CV.peek && CV.peek('allcoins'), painted = false;
  if (pk && pk.data && pk.data.length) { set(pk, true); load(); painted = true; }
  CV.allcoins().then(function (r) {
    set(r, !painted); if (!painted) load();
    if (r.stale) note.textContent = 'Showing saved prices from ' + CV.ago(r.t) + '.';
  }).catch(function () { tb.textContent = ''; var tr = CV.el('tr'), td = CV.el('td', 'muted', 'Live prices are unavailable right now.'); td.colSpan = 7; tr.appendChild(td); tb.appendChild(tr); });
  setInterval(function () { if (!document.hidden) CV.allcoins().then(function (r) { if (!r.stale) set(r, false); }).catch(function () {}); }, 300000);
})();
