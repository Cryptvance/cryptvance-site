/* Bitcoin price card for the homepage. Needs cv-data.js. Target: #btc-card */
(function () {
  'use strict';
  var box = document.getElementById('btc-card'); if (!box || !window.CV) return;
  var CV = window.CV;
  function chg(label, v) { var s = CV.el('span', 'btc-ch' + (v == null ? '' : v >= 0 ? ' up' : ' dn')); s.appendChild(CV.el('small', 'muted', label + ' ')); s.appendChild(CV.el('b', '', CV.pct(v))); return s; }
  function draw(c, t) {
    box.textContent = '';
    var top = CV.el('div', 'btc-top');
    if (/^https:\/\//.test(c.image || '')) { var im = CV.el('img'); im.src = c.image; im.alt = ''; im.width = 36; im.height = 36; im.referrerPolicy = 'no-referrer'; im.onerror = function () { im.remove(); }; top.appendChild(im); }
    var nm = CV.el('div'); nm.appendChild(CV.el('b', '', 'Bitcoin')); nm.appendChild(CV.el('small', 'muted', ' BTC')); top.appendChild(nm);
    box.appendChild(top);
    box.appendChild(CV.el('div', 'btc-p', CV.fmt(c.price)));
    var row = CV.el('div', 'btc-row'); row.appendChild(chg('24h', c.c24)); row.appendChild(chg('7d', c.c7));
    if (c.mcap) { var mc = CV.el('span', 'btc-ch'); mc.appendChild(CV.el('small', 'muted', 'Market cap ')); mc.appendChild(CV.el('b', '', '$' + (c.mcap / 1e12).toFixed(2) + 'T')); row.appendChild(mc); }
    box.appendChild(row);
    if (c.spark && c.spark.length > 1) { var sp = CV.el('div', 'btc-sp'); sp.appendChild(CV.spark(c.spark, 320, 70)); box.appendChild(sp); }
    box.appendChild(CV.el('p', 'muted btc-n', 'Updated ' + CV.ago(t) + '. Not financial advice.'));
  }
  function load() {
    CV.markets().then(function (r) {
      var c = (r.data || []).filter(function (x) { return x.id === 'bitcoin' || String(x.symbol).toLowerCase() === 'btc'; })[0];
      if (!c) throw new Error('nobtc'); draw(c, r.t);
    }).catch(function () { if (!box.querySelector('.btc-p')) { box.textContent = ''; box.appendChild(CV.el('p', 'muted', 'Price is unavailable right now. Try again in a minute.')); } });
  }
  var pk = CV.peek && CV.peek('mk10');
  if (pk) { var pc = (pk.data || []).filter(function (x) { return x.id === 'bitcoin' || String(x.symbol).toLowerCase() === 'btc'; })[0]; if (pc) draw(pc, pk.t); }
  load(); setInterval(function () { if (!document.hidden) load(); }, 60000);
})();
