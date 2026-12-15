/* Cryptvance search (v142): ranked results, typo tolerance, match highlight, kind labels, keyboard navigation, shareable ?q= links. */
(function () {
  'use strict';
  var q = document.getElementById('q'), res = document.getElementById('res'), msg = document.getElementById('msg'), data = null, tm = 0;
  if (!q || !res || !msg) return;

  var KIND = { g: 'Glossary', guides: 'Guide', facts: 'Fact check', scams: 'Scam alert', security: 'Security tip' };
  /* short names people actually type, mapped to words the pages use */
  var ALIAS = { btc: ['bitcoin'], eth: ['ethereum', 'ether'], '2fa': ['two-factor', 'two factor'], mnemonic: ['seed phrase'], recovery: ['seed phrase'],
    ledger: ['hardware wallet'], trezor: ['hardware wallet'], 'cold storage': ['cold wallet'], gas: ['gas fee'], rug: ['rug pull'], l2: ['layer 2'],
    usdt: ['stablecoin', 'tether'], usdc: ['stablecoin'], defi: ['decentralized finance'], scammed: ['scam'], hacked: ['hack', 'drainer'], tax: ['taxes'], kyc: ['know your customer'] };
  var SUGGEST = ['seed phrase', 'halving', 'scam', 'stablecoin', 'hardware wallet', 'phishing'];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function kindOf(u) { var seg = u.split('/')[1] || ''; return KIND[seg] && u.split('/').length === 3 ? KIND[seg] : 'Page'; }
  function words(s) { return s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }

  /* edit distance with an early exit, used only for typos on words of 4+ letters */
  function near(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return false;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return false;
      prev = cur;
    }
    return prev[b.length] <= max;
  }

  function load() {
    if (data) return Promise.resolve(data);
    return fetch('/assets/search-index.json?v=4c8e8ad0').then(function (r) { return r.json(); }).then(function (d) {
      d.forEach(function (p) { p._t = p.t.toLowerCase(); p._d = p.d.toLowerCase(); p._x = p.x.toLowerCase(); p._w = words(p.t + ' ' + p.d); p._k = kindOf(p.u); });
      data = d; return d;
    });
  }

  /* score one page for one typed word (and its aliases); 0 means no match */
  function wordScore(p, w) {
    var alts = [w].concat(ALIAS[w] || []), best = 0;
    alts.forEach(function (a) {
      var s = 0, i = p._t.indexOf(a);
      if (i > -1) s = (i === 0 || /[^a-z0-9]/.test(p._t.charAt(i - 1))) ? 14 : 10;
      else if (p._d.indexOf(a) > -1) s = 4;
      else if (p._x.indexOf(a) > -1) s = 1;
      if (alts.length > 1 && a !== w && s) s = Math.max(1, s - 2);
      if (s > best) best = s;
    });
    if (!best && w.length >= 4) {
      var max = w.length >= 8 ? 2 : 1;
      var tw = words(p.t);
      for (var k = 0; k < tw.length; k++) if (near(w, tw[k], max)) { best = 9; break; }   /* typo of a title word */
      if (!best) for (k = 0; k < p._w.length; k++) if (near(w, p._w[k], max)) { best = 3; break; }
    }
    return best;
  }

  function hl(text, ws) {
    var terms = ws.slice(); ws.forEach(function (w) { (ALIAS[w] || []).forEach(function (a) { terms.push(a); }); });
    terms = terms.filter(function (t) { return t.length > 1; }).sort(function (a, b) { return b.length - a.length; });
    if (!terms.length) return esc(text);
    var re = new RegExp('(' + terms.map(reEsc).join('|') + ')', 'ig'), out = '', last = 0, m;
    while ((m = re.exec(text))) { out += esc(text.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>'; last = m.index + m[0].length; if (m[0].length === 0) re.lastIndex++; }
    return out + esc(text.slice(last));
  }

  function chips(list) {
    var d = document.createElement('div'); d.className = 'sr-sug';
    list.forEach(function (t) { var a = document.createElement('a'); a.href = '/search.html?q=' + encodeURIComponent(t); a.textContent = t; d.appendChild(a); });
    return d;
  }
  function clearChips() { var o = msg.parentNode.querySelector('.sr-sug'); if (o) o.remove(); }

  function run() {
    var raw = q.value.trim(), t = raw.toLowerCase();
    res.innerHTML = ''; clearChips();
    try { history.replaceState(null, '', raw ? '?q=' + encodeURIComponent(raw) : location.pathname); } catch (e) {}
    if (t.length < 2) { msg.textContent = 'Type at least 2 letters, or try one of these:'; msg.parentNode.insertBefore(chips(SUGGEST), msg.nextSibling); return; }
    var ws = words(t); if (!ws.length) { msg.textContent = 'Try a word or two.'; return; }
    load().then(function (d) {
      var out = [];
      d.forEach(function (p) {
        var s = 0, ok = true;
        ws.forEach(function (w) { var a = wordScore(p, w); if (!a) ok = false; s += a; });
        if (!ok) return;
        if (p._t.indexOf(t) > -1) s += 12;                       /* whole phrase in the title */
        if (p._t.replace(/:.*$| \|.*$/, '').trim() === t) s += 25; /* the title is exactly what was typed */
        out.push([s, p]);
      });
      out.sort(function (a, b) { return b[0] - a[0] || a[1].t.length - b[1].t.length; });
      out = out.slice(0, 24);
      if (!out.length) { msg.textContent = 'No results for \u201c' + raw + '\u201d. Try a different word, or one of these:'; msg.parentNode.insertBefore(chips(SUGGEST), msg.nextSibling); return; }
      msg.textContent = out.length + ' result' + (out.length > 1 ? 's' : '') + '. Press the down arrow to move into the list.';
      res.innerHTML = out.map(function (o) {
        var p = o[1];
        return '<a class="tile" href="' + esc(p.u) + '"><span class="sr-k">' + esc(p._k) + '</span><b>' + hl(p.t.replace(/ \| .*$/, ''), ws) + '</b><p>' + hl(p.d, ws) + '</p></a>';
      }).join('');
    }).catch(function () { if (window.CV && CV.failNote) CV.failNote(msg, 'Search is unavailable right now.', run); else msg.textContent = 'Search is unavailable right now.'; });
  }

  q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(run, 120); });
  q.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { var f = res.querySelector('a'); if (f) { e.preventDefault(); f.focus(); } } });
  res.addEventListener('keydown', function (e) {
    var a = e.target.closest && e.target.closest('a'); if (!a) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var n = e.key === 'ArrowDown' ? a.nextElementSibling : a.previousElementSibling;
      if (n) n.focus(); else if (e.key === 'ArrowUp') q.focus();
    } else if (e.key === 'Escape') { q.focus(); }
  });

  var pre = new URLSearchParams(location.search).get('q');
  if (pre) { q.value = pre; run(); } else { run(); }
  load().catch(function () {});   /* warm the index */
})();
