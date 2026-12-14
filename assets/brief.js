/* Daily Brief (v143).
   - Homepage promo: fills in today's date (#bp-date).
   - brief.html (#brief-root): date line, market pulse from CV.top(), and a term, a safety tip and a myth picked from
     the site's own search index. The top stories come from news.js, which already fills #cv-news.
   Picks rotate once a day (UTC) and are the same for everyone. Everything is written with textContent, never innerHTML. */
(function () {
  'use strict';
  var now = new Date();
  var short = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  var promo = document.getElementById('bp-date');
  if (promo) promo.textContent = short;

  var root = document.getElementById('brief-root');
  if (!root) return;
  var CV = window.CV;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  /* date line */
  var dl = document.getElementById('brief-date');
  if (dl) {
    var iso = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    var t = el('time', '', now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    t.setAttribute('datetime', iso);
    dl.textContent = ''; dl.appendChild(t);
  }

  /* market pulse */
  var pulse = document.getElementById('brief-pulse'), pn = document.getElementById('brief-pulse-note');
  function card(label, name, price, c24) {
    var c = el('div', 'bp-card');
    c.appendChild(el('small', '', label));
    c.appendChild(el('b', '', name));
    c.appendChild(el('span', '', price));
    var ch = el('span', c24 >= 0 ? 'bp-up' : 'bp-dn', CV.pct(c24) + ' in 24h');
    c.appendChild(ch);
    return c;
  }
  function bySym(list, s) { for (var i = 0; i < list.length; i++) if (String(list[i].symbol).toUpperCase() === s) return list[i]; return null; }
  if (pulse && CV && CV.top) {
    CV.top().then(function (r) {
      var l = (r.data || []).filter(function (c) { return c && c.price > 0 && isFinite(c.c24); });
      var btc = bySym(l, 'BTC'), eth = bySym(l, 'ETH');
      /* movers among the 20 biggest coins, leaving out stablecoins, which barely move */
      var top = l.slice().sort(function (a, b) { return (b.mcap || 0) - (a.mcap || 0); }).slice(0, 20).filter(function (c) { return !/^(USDT|USDC|DAI|USDE|FDUSD|TUSD|USDS|PYUSD)$/i.test(c.symbol); });
      var up = top.slice().sort(function (a, b) { return b.c24 - a.c24; })[0];
      var dn = top.slice().sort(function (a, b) { return a.c24 - b.c24; })[0];
      pulse.textContent = '';
      if (btc) pulse.appendChild(card('Bitcoin', 'BTC', CV.fmt(btc.price), btc.c24));
      if (eth) pulse.appendChild(card('Ethereum', 'ETH', CV.fmt(eth.price), eth.c24));
      if (up) pulse.appendChild(card('Top 20 gainer', String(up.symbol).toUpperCase(), CV.fmt(up.price), up.c24));
      if (dn && dn !== up) pulse.appendChild(card('Top 20 loser', String(dn.symbol).toUpperCase(), CV.fmt(dn.price), dn.c24));
      if (!pulse.children.length) throw 0;
      if (pn) pn.textContent = (r.stale ? 'Saved prices from ' + CV.ago(r.t) + '. Live feeds are not answering. ' : '') + 'Prices can be delayed. Not financial advice.';
    }).catch(function () {
      pulse.textContent = '';
      pulse.appendChild(el('p', 'muted', 'Prices are not available right now. Try the markets page.'));
    });
  }

  /* term, safety tip and myth of the day */
  var picks = document.getElementById('brief-picks');
  if (picks) {
    var day = Math.floor(Date.now() / 864e5);
    fetch('/assets/search-index.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (all) {
      function pool(prefixes) {
        return all.filter(function (p) { return prefixes.some(function (x) { return p.u.indexOf(x) === 0; }); })
          .sort(function (a, b) { return a.u < b.u ? -1 : 1; });
      }
      function nth(list, off) { return list.length ? list[(day + off) % list.length] : null; }
      function name(p, kind) {
        var t = String(p.t || '').split(' | ')[0];
        if (kind === 'term') t = t.replace(/:\s*crypto glossary$/i, '');
        if (kind === 'myth') t = t.replace(/\.?\s*Fact check.*$/i, '');
        if (kind === 'tip') t = t.replace(/:\s*how the scam works$/i, '');
        return t;
      }
      var defs = [
        ['Term of the day', nth(pool(['/g/']), 0), 'term'],
        ['Stay-safe tip', nth(pool(['/security/', '/scams/']), 3), 'tip'],
        ['Myth, checked', nth(pool(['/facts/']), 7), 'myth']
      ];
      picks.textContent = '';
      defs.forEach(function (d) {
        if (!d[1]) return;
        var a = el('a', 'bk'); a.href = d[1].u;
        a.appendChild(el('span', 'bk-k', d[0]));
        a.appendChild(el('b', '', name(d[1], d[2])));
        a.appendChild(el('span', '', d[1].d));
        picks.appendChild(a);
      });
      if (!picks.children.length) throw 0;
    }).catch(function () {
      picks.textContent = '';
      var p = el('p', 'muted'); p.appendChild(document.createTextNode('Could not load today’s picks. Browse the '));
      var g = el('a', 'lnk', 'glossary'); g.href = '/glossary.html'; p.appendChild(g); p.appendChild(document.createTextNode('.'));
      picks.appendChild(p);
    });
  }
})();
