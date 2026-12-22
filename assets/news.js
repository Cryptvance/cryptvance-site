/* Crypto news feed with Share on X. Needs cv-data.js. Targets: #cv-news (data-limit optional), #cv-news-note */
(function () {
  'use strict';
  var box = document.getElementById('cv-news'); if (!box || !window.CV) return;
  var CV = window.CV, lim = +box.getAttribute('data-limit') || 20, st = document.getElementById('cv-news-note');
  var XLOGO = '<svg class="x-logo" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';

  /* Share on X: the tweet links to a Cryptvance page (news.html?t=...&u=...&s=...). That page opens the story
     card, which carries the link to the original story. */
  var SITE = 'https://cryptvance.netlify.app';
  /* Short stable id from the story's address (FNV-1a, base36). */
  function sid(u) { var h = 2166136261, t = String(u).split('?')[0].replace(/\/$/, ''); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
  function siteLink(n) { return SITE + '/news/' + sid(n.url); }
  function shareUrl(n) {
    var t = String(n.title || ''); if (t.length > 200) t = t.slice(0, 197).replace(/\s+\S*$/, '') + '…';
    return 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(t) + '&url=' + encodeURIComponent(siteLink(n)) + '&via=Cryptvance';
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function shareLink(n, cls) {
    var a = CV.el('a', cls || 'cv-share'); a.href = shareUrl(n); a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = 'Share on&nbsp;' + XLOGO; a.setAttribute('aria-label', 'Share this story on X');
    a.addEventListener('click', function () { try { window.umami && window.umami.track('news_share', { via: 'x' }); } catch (e) {} });
    return a;
  }

  /* AI summaries: written by a scheduled job in the cryptvance-data repo, keyed by the story id above. */
  var sums = {};
  function aiOf(n) { var e = n && n.url && sums[sid(n.url)]; return e && typeof e.s === 'string' ? e.s : ''; }
  function loadSums() {
    var ctl = window.AbortController ? new AbortController() : null, tm = ctl && setTimeout(function () { ctl.abort(); }, 4000);
    return fetch('https://raw.githubusercontent.com/Cryptvance/cryptvance-data/main/summaries.json', ctl ? { signal: ctl.signal } : {})
      .then(function (r) { if (tm) clearTimeout(tm); if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { return d && d.items && typeof d.items === 'object' ? d.items : {}; }).catch(function () { return {}; });
  }

  /* v96: skeleton rows while the first headlines load */
  (function () { if (box.querySelector('.cv-news-row')) return; box.textContent = ''; for (var i = 0; i < 4; i++) { var k = CV.el('div', 'cv-sk'); k.setAttribute('aria-hidden', 'true'); k.innerHTML = '<i></i><div><em></em><em></em><em></em></div>'; box.appendChild(k); } })();

  var dlg = null;
  function openCard(n, from) {
    if (!dlg) {
      dlg = CV.el('dialog', 'cv-nd'); dlg.setAttribute('aria-labelledby', 'cv-nd-t');
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    dlg.textContent = '';
    var x = CV.el('button', 'cv-nd-x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = function () { dlg.close(); };
    var body = CV.el('div', 'cv-nd-b');
    if (/^https:\/\//.test(n.img || '')) { var im = CV.el('img'); im.src = n.img; im.alt = ''; im.referrerPolicy = 'no-referrer'; im.onerror = function () { im.remove(); }; body.appendChild(im); }
    body.appendChild(CV.el('small', 'muted', (n.source || 'News') + (n.ts ? ' \u00b7 ' + CV.ago(n.ts) : '')));
    var h = CV.el('h2', '', n.title); h.id = 'cv-nd-t'; body.appendChild(h);
    var ai = aiOf(n);
    if (ai) body.appendChild(CV.el('span', 'cv-ai', 'AI summary'));
    body.appendChild(CV.el('p', ai ? 'cv-ai-t' : '', ai || n.desc || 'No summary available for this story.'));
    if (!ai) body.appendChild(CV.el('p', 'muted cv-nd-n', 'Summary shown for your convenience. Cryptvance does not write or endorse this story.'));
    var act = CV.el('div', 'cv-nd-act');
    var lbl = 'Read the original story' + (hostOf(n.url) ? ' on ' + hostOf(n.url) : ''); var o = CV.el('a', 'cv-nd-o', '\u2197'); o.href = n.url; o.target = '_blank'; o.rel = 'noopener nofollow'; o.setAttribute('aria-label', lbl); o.title = lbl; act.appendChild(o);
    act.appendChild(shareLink(n)); body.appendChild(act);
    dlg.appendChild(x); dlg.appendChild(body);
    dlg.onclose = function () { if (from && from.focus) from.focus(); };
    dlg.showModal();
  }
  function render(list) {
    box.textContent = '';
    list.filter(function (n) { return n.title && /^https:\/\//.test(n.url || ''); }).slice(0, lim).forEach(function (n) {
      var row = CV.el('div', 'cv-news-row');
      var a = CV.el('a', 'cv-news-it'); a.href = n.url; a.target = '_blank'; a.rel = 'noopener nofollow';
      if (box.getAttribute('data-img') !== '0') {
        /* Every row gets a thumbnail slot so the list lines up: the story image, or a neutral tile when there is none or it fails to load. */
        var ph = function () { var t = CV.el('span', 'cv-news-ph'); t.setAttribute('aria-hidden', 'true'); return t; };
        if (/^https:\/\//.test(n.img || '')) { var im = CV.el('img'); im.src = n.img; im.alt = ''; im.loading = 'lazy'; im.width = 120; im.height = 80; im.referrerPolicy = 'no-referrer'; im.onerror = function () { if (im.parentNode) im.parentNode.replaceChild(ph(), im); }; a.appendChild(im); }
        else a.appendChild(ph());
      }
      var d = CV.el('div'); d.appendChild(CV.el('b', '', n.title));
      var ai = aiOf(n);
      if (ai && (lim > 8 || box.hasAttribute('data-detail'))) { var ap = CV.el('p', 'muted cv-ai-t'); ap.appendChild(CV.el('span', 'cv-ai', 'AI summary')); ap.appendChild(document.createTextNode(ai)); d.appendChild(ap); }
      else if (n.desc && (lim > 8 || box.hasAttribute('data-detail'))) d.appendChild(CV.el('p', 'muted', n.desc.length > 180 ? n.desc.slice(0, 177).replace(/\s+\S*$/, '') + '…' : n.desc));
      d.appendChild(CV.el('small', 'muted', (n.source || 'News') + (n.ts ? ' \u00b7 ' + CV.ago(n.ts) : '')));
      a.appendChild(d);
      a.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button || !window.HTMLDialogElement) return; e.preventDefault(); openCard(n, a); });
      row.appendChild(a);
      var act = CV.el('div', 'cv-news-act'); act.appendChild(shareLink(n)); row.appendChild(act);
      box.appendChild(row);
    });
    if (!box.children.length) box.appendChild(CV.el('p', 'muted', 'No headlines right now.'));
  }

  var GH_URL = 'https://raw.githubusercontent.com/Cryptvance/cryptvance-data/main/news.json';
  function content() {
    var ctl = window.AbortController ? new AbortController() : null, tm = ctl && setTimeout(function () { ctl.abort(); }, 4000);
    return fetch(GH_URL, ctl ? { signal: ctl.signal } : {}).then(function (r) { if (tm) clearTimeout(tm); if (!r.ok) throw 0; return r.json(); }).then(function (d) { return d && Array.isArray(d.posts) ? d : {}; }).catch(function () { return {}; });
  }

  /* The live feed and our own posts load in parallel and the list is redrawn as each arrives,
     so a slow GitHub or feed never holds up the headlines. */
  var feed = null, own = null;

  /* v95: only important, breaking or trending crypto and finance stories. Roundups, price predictions, how-tos and
     opinion are dropped; a story needs a real news signal (a hack, a ruling, a big move, a major name or a big number). */
  var NOISE = /what happened in (crypto|the crypto)|here.?s what happened|daily (recap|roundup|digest)|weekly|this week in|week ahead|price (analysis|prediction|forecast|today)|prediction|could (hit|reach|soar|surge|rally)|might (hit|reach)|will .* reach \$|top \d+|\d+ (best|top) |best .* to buy|to buy now|how to |what is |what are |explained|explainer|guide|beginner|opinion|sponsored|press release|podcast|newsletter|quiz|review:|vs\.? |analyst:|technical analysis|\bTA\b|price watch|meme ?coin picks|crypto to (buy|watch)|altcoins? to|presale|giveaway|airdrop guide|where to|should you|is it (too late|worth)/i;
  var SIGNAL = /breaking|just in|urgent|alert|hack|exploit|stolen|theft|drain|scam|fraud|rug pull|lawsuit|sues?\b|sued|court|judge|ruling|settle|SEC\b|CFTC|DOJ|FBI|IRS|treasury|\bfed\b|federal reserve|powell|rate (cut|hike|decision)|interest rate|inflation|CPI\b|jobs report|payrolls|GDP|recession|tariff|sanction|ban(s|ned)?\b|approve[sd]?|approval|\bETF|spot (bitcoin|ether|solana|xrp)|regulat|law\b|bill\b|senate|congress|house passes|white house|trump|biden|europe|MiCA|IMF|world bank|central bank|ECB|bank of|banks?\b|arrest|charged|indict|convict|sentenc|bankrupt|insolven|collapse|liquidat|plunge|crash|tumble|slump|surge|soar|spike|rall(y|ies)|record|all-time high|\bATH\b|halving|\bIPO\b|earnings|acquir|merger|buyout|invest(s|ment) of|raises? \$|funding round|launch(es)? (mainnet|etf)|mainnet|upgrade|outage|halt|suspend|delist|list(s|ing) on|binance|coinbase|kraken|tether|USDT|USDC|circle|stablecoin|blackrock|fidelity|grayscale|strategy|microstrategy|saylor|bitcoin|ethereum|\bBTC\b|\bETH\b|solana|XRP|ripple|stocks?\b|S&P|nasdaq|dow\b|wall street|dollar|gold\b|oil\b|\$\s?\d[\d.,]*\s?(billion|million|bn|m\b|b\b|trillion)/i;
  var STRONG = /breaking|just in|urgent|hack|exploit|stolen|drain|lawsuit|sues?\b|SEC\b|CFTC|ruling|approve[sd]?|\bETF|ban(s|ned)?\b|arrest|charged|indict|bankrupt|collapse|liquidat|plunge|crash|surge|soar|record|all-time high|halving|\bfed\b|rate (cut|hike|decision)|CPI\b|tariff|\$\s?\d[\d.,]*\s?(billion|million|bn|trillion)/i;
  function important(n) {
    var t = String(n.title || '');
    if (NOISE.test(t)) return 0;
    if (STRONG.test(t)) return 2;
    return SIGNAL.test(t) ? 1 : 0;
  }
  function onlyImportant(list) {
    var sc = list.map(function (n) { return [n, important(n)]; });
    var top = sc.filter(function (x) { return x[1] > 0; }).map(function (x) { return x[0]; });
    if (top.length >= 6) return top;
    /* Quiet news day: top up with the next-best non-roundup stories so the page is never empty. */
    var more = sc.filter(function (x) { return !x[1] && !NOISE.test(String(x[0].title || '')); }).map(function (x) { return x[0]; });
    return top.concat(more).slice(0, 8);
  }
  function compose() {
    if (!feed && !(own && (own.posts || []).length)) return; /* keep the skeleton until something real arrives */
    var c = own || {}, hid = {};
    (c.hidden || []).forEach(function (u) { hid[String(u).trim()] = 1; });
    var mine = (c.posts || []).filter(function (p) { return p && p.title && /^https:\/\//.test(p.url || '') && (p.pin || CV.isCrypto(p)); });
    var rest = onlyImportant((feed ? feed.data : []).filter(function (n) { return !hid[n.url]; })).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    var pins = mine.filter(function (p) { return p.pin; }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    var others = mine.filter(function (p) { return !p.pin; }).concat(rest).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    render(pins.concat(others));
  }
  function go() {
    var failed = false;
    CV.news().then(function (r) {
      feed = r; compose(); nFeed = true; if (nOwn) showShared(true);
      if (st) st.textContent = r.stale ? 'Showing saved headlines from ' + CV.ago(r.t) + '. Live feeds are not answering.' : '';
    }).catch(function () {
      failed = true; nFeed = true; if (nOwn) showShared(true);
      if (!own || !(own.posts || []).length) { CV.fail(box, { what: 'the latest headlines', retry: function () { CV.skel(box, 'news'); go(); } }); }
    });
    loadSums().then(function (m) { sums = m; if (feed || own) compose(); });
    content().then(function (c) { own = c; nOwn = true; if (feed || !failed) compose(); if (nFeed) showShared(true); });
  }
  /* Opened from a shared link (/news/<id>): find the story in the feed and show its card. */
  var sm = /^\/news\/([a-z0-9]{1,10})\/?$/.exec(location.pathname), want = sm && sm[1], done = false, nFeed = false, nOwn = false;
  function showShared(final) {
    if (!want || done) return;
    var all = ((feed && feed.data) || []).concat((own && own.posts) || []), m = null;
    all.forEach(function (n) { if (!m && n && /^https:\/\//.test(n.url || '') && sid(n.url) === want) m = n; });
    if (m) { done = true; try { history.replaceState(null, '', '/news'); } catch (e) {} if (window.HTMLDialogElement) openCard(m, null); }
    else if (final) { done = true; try { history.replaceState(null, '', '/news'); } catch (e) {} if (st) st.textContent = 'That story is no longer in the live feed. Here are the latest headlines.'; }
  }
  var _compose = compose;
  compose = function () { _compose(); showShared(false); };

  var pk = CV.peek && CV.peek('news3');
  if (pk && pk.data && pk.data.length) { feed = { data: pk.data, t: pk.t, stale: true }; compose(); }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
