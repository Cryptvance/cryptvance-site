/* Cryptvance shared data layer: every feed tries several free APIs in order, then falls back to the last saved copy. */
(function () {
  'use strict';
  var CV = window.CV = window.CV || {};
  function jfetch(url, type, ms) {
    var ctl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 6000);
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      clearTimeout(to);
      if (!r.ok) throw new Error('http ' + r.status);
      return type === 'text' ? r.text() : r.json();
    }, function (e) { clearTimeout(to); throw e; });
  }
  function rd(k) { try { var o = JSON.parse(localStorage.getItem('cvd:' + k) || 'null'); return o && o.d ? o : null; } catch (e) { return null; } }
  function wr(k, d) { try { localStorage.setItem('cvd:' + k, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} }
  /* Reliability helpers:
     - one request per key at a time (several scripts asking for the same data share one fetch)
     - a source that just failed (for example rate limited) is skipped for 90 s while another source exists
     - CV.peek(key) returns the saved copy at once so pages can paint before the network answers */
  var pending = {}, cool = {};
  CV.peek = function (key) { var c = rd(key); return c ? { data: c.d, t: c.t, stale: true } : null; };
  /* get(key, ttlMs, [fn returning Promise, ...]) -> Promise({data, stale, t}) */
  CV.get = function (key, ttl, sources) {
    var c = rd(key);
    if (c && Date.now() - c.t < ttl) return Promise.resolve({ data: c.d, stale: false, t: c.t });
    if (pending[key]) return pending[key];
    var i = 0;
    function next() {
      while (i < sources.length - 1 && cool[key + ':' + i] && Date.now() - cool[key + ':' + i] < 90000) i++;
      if (i >= sources.length) {
        if (c) return { data: c.d, stale: true, t: c.t };
        throw new Error('all sources failed');
      }
      var n = i, fn = sources[i++];
      return Promise.resolve().then(fn).then(function (d) {
        if (!d || (Array.isArray(d) && !d.length)) throw new Error('empty');
        delete cool[key + ':' + n]; wr(key, d); return { data: d, stale: false, t: Date.now() };
      }).catch(function () { cool[key + ':' + n] = Date.now(); return next(); });
    }
    var p = Promise.resolve().then(next);
    var done = function () { delete pending[key]; };
    p.then(done, done);
    return (pending[key] = p);
  };

  /* ---- Top 10 markets: CoinGecko, then CoinPaprika ---- */
  CV.markets = function () {
    return CV.get('mk10', 60000, [
      function () {
        return jfetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=10&page=1&sparkline=true&price_change_percentage=24h,7d').then(function (l) {
          try {
            localStorage.setItem('cv-top10', JSON.stringify({ t: Date.now(), d: l.map(function (c) { return { id: c.id, symbol: c.symbol, image: c.image, current_price: c.current_price, price_change_percentage_24h: c.price_change_percentage_24h }; }) }));
          } catch (e) {}
          return l.map(function (c) {
            var p = c.sparkline_in_7d && c.sparkline_in_7d.price || [];
            return { id: c.id, symbol: c.symbol, name: c.name, image: c.image, price: c.current_price, c24: c.price_change_percentage_24h, c7: c.price_change_percentage_7d_in_currency, mcap: c.market_cap, spark: p };
          });
        });
      },
      function () {
        return jfetch('https://api.coinpaprika.com/v1/tickers?quotes=USD&limit=10').then(function (l) {
          return l.map(function (c) {
            var q = c.quotes && c.quotes.USD || {};
            return { id: c.id, symbol: (c.symbol || '').toLowerCase(), name: c.name, image: 'https://static.coinpaprika.com/coin/' + c.id + '/logo.png', price: q.price, c24: q.percent_change_24h, c7: q.percent_change_7d, mcap: q.market_cap, spark: [] };
          });
        });
      }
    ]);
  };

  /* ---- All coins above $1M market value: CoinPaprika (one request), then CoinGecko (top 500) ---- */
  CV.MIN_MCAP = 1e6;
  CV.allcoins = function () {
    function clean(l) {
      l = l.filter(function (c) { return c.mcap > CV.MIN_MCAP && c.price > 0; }).sort(function (a, b) { return b.mcap - a.mcap; });
      l.forEach(function (c, i) { c.rank = i + 1; });
      return l;
    }
    return CV.get('allcoins', 55000, [
      function () {
        return jfetch('https://api.coinpaprika.com/v1/tickers?quotes=USD', 'json', 25000).then(function (l) {
          return clean(l.map(function (c) {
            var q = c.quotes && c.quotes.USD || {};
            return { id: c.id, pp: 1, symbol: (c.symbol || '').toLowerCase(), name: c.name, image: 'https://static.coinpaprika.com/coin/' + c.id + '/logo.png', price: q.price, mcap: q.market_cap, c24: q.percent_change_24h };
          }));
        });
      },
      function () {
        var u = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&price_change_percentage=24h&page=';
        return Promise.all([jfetch(u + 1, 'json', 15000), jfetch(u + 2, 'json', 15000).catch(function () { return []; })]).then(function (a) {
          return clean(a[0].concat(a[1]).map(function (c) {
            return { id: c.id, symbol: c.symbol, name: c.name, image: c.image, price: c.current_price, mcap: c.market_cap, c24: c.price_change_percentage_24h_in_currency };
          }));
        });
      }
    ]);
  };

  /* ---- Top 100 only: the light request used for the every-minute update ---- */
  CV.top = function () {
    return CV.get('top100', 55000, [
      function () {
        return jfetch('https://api.coinpaprika.com/v1/tickers?quotes=USD&limit=100', 'json', 15000).then(function (l) {
          return l.map(function (c) { var q = c.quotes && c.quotes.USD || {}; return { symbol: c.symbol, name: c.name, price: q.price, mcap: q.market_cap, c24: q.percent_change_24h }; });
        });
      },
      function () {
        return jfetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1', 'json', 15000).then(function (l) {
          return l.map(function (c) { return { symbol: c.symbol, name: c.name, price: c.current_price, mcap: c.market_cap, c24: c.price_change_percentage_24h }; });
        });
      }
    ]);
  };

  /* ---- 24h mini-charts for the table: one CoinGecko call per 250 coins carries a 7-day hourly series; we keep the last 24 points.
     Returns [[geckoId, symbol, name, [prices...]], ...] for the top 500. Coins outside it are filled in lazily with CV.history. ---- */
  CV.sparks = function () {
    return CV.get('sparks24', 600000, [function () {
      var u = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&sparkline=true&page=';
      return Promise.all([jfetch(u + 1, 'json', 20000), jfetch(u + 2, 'json', 20000).catch(function () { return []; })]).then(function (a) {
        var out = [];
        a[0].concat(a[1]).forEach(function (c) {
          var p = c.sparkline_in_7d && c.sparkline_in_7d.price;
          if (p && p.length > 24) out.push([c.id, String(c.symbol).toLowerCase(), String(c.name).toLowerCase(), p.slice(-24).map(function (v) { return +Number(v).toPrecision(6); })]);
        });
        return out;
      });
    }]);
  };

  /* ---- Price history: CoinGecko, then CryptoCompare ---- */
  CV.history = function (coin, days) {
    var sym = String(coin.symbol || 'btc').toUpperCase();
    return CV.get('hist:' + coin.id + ':' + days, days <= 1 ? 120000 : 600000, [
      function () {
        return jfetch('https://api.coingecko.com/api/v3/coins/' + encodeURIComponent(coin.pp ? String(coin.id).split('-').slice(1).join('-') : coin.id) + '/market_chart?vs_currency=usd&days=' + days).then(function (d) { return d.prices; });
      },
      function () {
        var hourly = days <= 30, lim = hourly ? days * 24 : days;
        return jfetch('https://min-api.cryptocompare.com/data/v2/' + (hourly ? 'histohour' : 'histoday') + '?fsym=' + sym + '&tsym=USD&limit=' + lim).then(function (d) {
          return d.Data.Data.map(function (x) { return [x.time * 1000, x.close]; });
        });
      }
    ]);
  };

  /* ---- Bitcoin block height: mempool.space, Blockstream, blockchain.info ---- */
  CV.height = function () {
    function num(x) { var h = parseInt(x, 10); if (!(h > 800000)) throw new Error('bad height'); return h; }
    return CV.get('btc-height', 45000, [
      function () { return jfetch('https://mempool.space/api/blocks/tip/height', 'text').then(num); },
      function () { return jfetch('https://blockstream.info/api/blocks/tip/height', 'text').then(num); },
      function () { return jfetch('https://blockchain.info/q/getblockcount?cors=true', 'text').then(num); }
    ]);
  };

  /* ---- News: RSS feeds via rss2json, proxy fallback ---- */
  function plain(h) { try { return (new DOMParser().parseFromString(String(h || ''), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } }
  /* Many feeds (CryptoSlate, for one) only put the picture inside the story's HTML. */
  function inlineImg(h) { var m = /<img[^>]+src=["'](https:\/\/[^"']+)/i.exec(String(h || '')); return m ? m[1].replace(/&amp;/g, '&') : ''; }
  /* A publisher's label must never sit on another publisher's stories: reject a reply whose links are mostly on a different site. */
  function fromPublisher(feed, list) {
    function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
    var want = host(feed), ok = list.filter(function (n) { return host(n.url) === want; }).length;
    if (!ok || ok * 2 < list.length) throw new Error('wrong feed');
    return list;
  }
  function rss(feed, name) {
    return function () {
      return jfetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(feed)).then(function (d) {
        if (d.status && d.status !== 'ok') throw new Error('rss');
        return d.items.map(function (i) {
          return { title: plain(i.title), url: i.link, source: name, ts: Date.parse(String(i.pubDate).replace(' ', 'T') + 'Z') || Date.parse(i.pubDate) || 0, img: i.thumbnail || (i.enclosure && i.enclosure.link) || inlineImg(i.content || i.description), desc: plain(i.description).slice(0, 600) };
        });
      });
    };
  }
  /* Our own first-party feed proxy (netlify/edge-functions/rss-proxy.js): same origin, allow-listed publishers only, cached at the edge. */
  function xml(feed, name) {
    return function () {
      return jfetch('/api/rss?url=' + encodeURIComponent(feed), 'text', 9000).then(function (t) {
        var doc = new DOMParser().parseFromString(t, 'text/xml'), out = [];
        if (doc.getElementsByTagName('parsererror').length) throw new Error('xml');
        Array.prototype.forEach.call(doc.getElementsByTagName('item'), function (i) {
          var g = function (k) { var e = i.getElementsByTagName(k)[0]; return e ? e.textContent : ''; };
          var im = '', m = i.getElementsByTagName('media:thumbnail')[0] || i.getElementsByTagName('media:content')[0], en = i.getElementsByTagName('enclosure')[0];
          if (m && m.getAttribute('url')) im = m.getAttribute('url');
          else if (en && /^image\//.test(en.getAttribute('type') || '') && en.getAttribute('url')) im = en.getAttribute('url');
          if (!im) im = inlineImg(g('content:encoded') || g('description'));
          if (!/^https:\/\//.test(im)) im = '';
          out.push({ title: plain(g('title')), url: g('link').trim(), source: name, ts: Date.parse(g('pubDate')) || 0, img: im, desc: plain(g('description')).slice(0, 600) });
        });
        if (!out.length) throw new Error('empty'); return out;
      });
    };
  }
  /* each feed: our proxy first, rss2json only if that fails */
  function feed(url, name) { var a = xml(url, name), b = rss(url, name), check = function (l) { return fromPublisher(url, l); }; return function () { return a().then(check).catch(function () { return b().then(check); }); }; }
  /* Crypto-only gate. Every publisher also runs general business and tech stories, so each story must prove it is about crypto:
     a crypto term in the headline, or at least two in the summary (one passing mention is not enough). */
  var CRYPTO = /\b(bitcoins?|btc|ethereum|ether|eth|crypto[a-z-]*|blockchains?|stablecoins?|defi|web3|nfts?|altcoins?|meme ?coins?|solana|xrp|dogecoin|doge|cardano|bnb|litecoin|toncoin|binance|coinbase|kraken|bybit|okx|bitget|bitfinex|tether|usdt|usdc|metamask|uniswap|hyperliquid|aave|chainlink|polkadot|sui network|on-?chain|digital[- ]assets?|digital currenc(y|ies)|cbdcs?|tokeni[sz](e|ed|es|ing|ation)|tokens? (sales?|launch(es)?|unlocks?|burns?|holders?)|satoshi|saylor|microstrategy|halving|airdrops?|staking|mt\.? gox|bitgo|galaxy digital|zcash|aptos|bittensor|ondo|world liberty|polymarket|mainnet|testnet|privacy coins?|token (plunges?|surges?|crash(es)?))\b/gi;
  var PUBLISHERS = /\b(bitcoin magazine|cryptoslate|cointelegraph|coindesk|the block|decrypt)\b/gi;
  CV.isCrypto = function (n) {
    function hits(t) { return (String(t || '').match(CRYPTO) || []).length; }
    var title = String((n && n.title) || '');
    /* "Ripple" the company, not "ripple effects" */
    if (hits(title) || /\bRipple\b(?![- ][Ee]ffect)/.test(title)) return true;
    return hits(String((n && (n.desc || n.summary)) || '').replace(PUBLISHERS, ' ')) >= 2;
  };

  var newsP = null;
  CV.news = function () {
    var c = null; try { c = JSON.parse(localStorage.getItem('cvd:news4') || 'null'); } catch (e) {}
    if (c && c.d && Date.now() - c.t < 300000) return Promise.resolve({ data: c.d, stale: false, t: c.t });
    if (newsP) return newsP;
    function safe(fn) { return Promise.resolve().then(fn).catch(function () { return []; }); }
    function merge(lists) {
      var seen = {}, list = [];
      lists.forEach(function (l) { (l || []).forEach(function (n) { var k = (n.url || n.title || '').split('?')[0]; if (n.title && k && !seen[k]) { seen[k] = 1; list.push(n); } }); });
      list = list.filter(CV.isCrypto);
      list.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      return list.slice(0, 90);
    }
    /* v97: CryptoCompare news removed (it returns 401). Ask the RSS feeds in parallel; if all are empty, try the proxy fallback. */
    var p = Promise.resolve([]).then(function (first) {
      var list = merge([first]);
      /* Crypto publishers only. General finance feeds (CNBC) were removed; CV.isCrypto screens what is left. */
      return Promise.all([
        safe(feed('https://cointelegraph.com/rss', 'Cointelegraph')),
        safe(feed('https://www.coindesk.com/arc/outboundfeeds/rss/', 'CoinDesk')),
        safe(feed('https://decrypt.co/feed', 'Decrypt')),
        safe(feed('https://bitcoinmagazine.com/feed', 'Bitcoin Magazine')),
        safe(feed('https://www.theblock.co/rss.xml', 'The Block')),
        safe(feed('https://cryptoslate.com/feed/', 'CryptoSlate'))
      ]).then(function (all) { return merge([list].concat(all)); });
    }).then(function (list) {
      if (list.length) { try { localStorage.setItem('cvd:news4', JSON.stringify({ t: Date.now(), d: list })); } catch (e) {} return { data: list, stale: false, t: Date.now() }; }
      if (c && c.d) return { data: c.d, stale: true, t: c.t };
      throw new Error('all sources failed');
    });
    var done = function () { newsP = null; };
    p.then(done, done);
    return (newsP = p);
  };

  /* ---- Drawing helpers ---- */
  var NS = 'http://www.w3.org/2000/svg';
  function s(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  CV.el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  CV.fmt = function (p) {
    if (p == null || isNaN(p)) return '–';
    var o = p >= 1000 ? { maximumFractionDigits: 0 } : p >= 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : p >= 0.01 ? { minimumFractionDigits: 4, maximumFractionDigits: 4 } : { minimumFractionDigits: 6, maximumFractionDigits: 6 };
    return '$' + p.toLocaleString('en-US', o);
  };
  CV.pct = function (c) { return c == null || isNaN(c) ? '–' : (c >= 0 ? '▲' : '▼') + Math.abs(c).toFixed(1) + '%'; };
  CV.ago = function (ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago';
  };
  CV.spark = function (vals, w, h, label) {
    w = w || 110; h = h || 32;
    var svg = s('svg', { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h, role: 'img', 'aria-label': label || '7-day price trend' });
    if (!vals || vals.length < 2) { svg.appendChild(s('line', { x1: 4, x2: w - 4, y1: h / 2, y2: h / 2, stroke: 'currentColor', 'stroke-opacity': '.3', 'stroke-dasharray': '3 3' })); return svg; }
    var step = Math.max(1, Math.floor(vals.length / 48)), v = [];
    for (var i = 0; i < vals.length; i += step) v.push(vals[i]);
    v.push(vals[vals.length - 1]);
    var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), r = (mx - mn) || 1;
    var pts = v.map(function (y, i) { return (i / (v.length - 1) * (w - 2) + 1).toFixed(1) + ',' + (h - 3 - (y - mn) / r * (h - 6)).toFixed(1); });
    var up = v[v.length - 1] >= v[0], col = up ? '#2de2c4' : '#ff7a8a';
    svg.appendChild(s('polygon', { points: '1,' + h + ' ' + pts.join(' ') + ' ' + (w - 1) + ',' + h, fill: col, 'fill-opacity': '.14' }));
    svg.appendChild(s('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': '1.8', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    return svg;
  };
  /* Full chart with hover readout. pts = [[ms, price], ...] */
  CV.chart = function (box, pts, days) {
    box.textContent = '';
    if (!pts || pts.length < 2) { box.appendChild(CV.el('p', 'muted', 'No chart data right now.')); return; }
    var W = 700, H = 280, pl = 8, pr = 8;
    /* keep labels about 11px on screen: the SVG is scaled to its box, so enlarge the font in chart units on narrow screens */
    var bw = box.clientWidth || box.parentNode && box.parentNode.clientWidth || W, fs = Math.min(26, Math.max(11, Math.round(11 * W / Math.max(bw, 1)))), pt = fs + 6, pb = fs + 14;
    var mn = Infinity, mx = -Infinity;
    pts.forEach(function (p) { if (p[1] < mn) mn = p[1]; if (p[1] > mx) mx = p[1]; });
    var r = (mx - mn) || 1, t0 = pts[0][0], t1 = pts[pts.length - 1][0];
    function X(t) { return pl + (t - t0) / ((t1 - t0) || 1) * (W - pl - pr); }
    function Y(v) { return pt + (1 - (v - mn) / r) * (H - pt - pb); }
    var up = pts[pts.length - 1][1] >= pts[0][1], col = up ? '#2de2c4' : '#ff7a8a';
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'cv-svg', role: 'img', 'aria-label': 'Price chart' });
    for (var g = 0; g < 4; g++) {
      var gy = pt + g * (H - pt - pb) / 3;
      svg.appendChild(s('line', { x1: pl, x2: W - pr, y1: gy, y2: gy, stroke: 'currentColor', 'stroke-opacity': '.12' }));
      var gv = mx - g * r / 3, lab = s('text', { x: pl + 2, y: gy - 3, fill: 'currentColor', 'fill-opacity': '.6', 'font-size': fs });
      lab.textContent = CV.fmt(gv); svg.appendChild(lab);
    }
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join('');
    svg.appendChild(s('path', { d: d + 'L' + X(t1).toFixed(1) + ' ' + (H - pb) + 'L' + X(t0).toFixed(1) + ' ' + (H - pb) + 'Z', fill: col, 'fill-opacity': '.12' }));
    svg.appendChild(s('path', { d: d, fill: 'none', stroke: col, 'stroke-width': '2', 'stroke-linejoin': 'round' }));
    [0, 1].forEach(function (k) {
      var t = k ? t1 : t0, dt = new Date(t), tx = s('text', { x: k ? W - pr : pl, y: H - 6, 'text-anchor': k ? 'end' : 'start', fill: 'currentColor', 'fill-opacity': '.6', 'font-size': fs });
      tx.textContent = days <= 1 ? dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : dt.toLocaleDateString([], { month: 'short', day: 'numeric', year: days > 90 ? '2-digit' : undefined });
      svg.appendChild(tx);
    });
    var line = s('line', { y1: pt, y2: H - pb, stroke: 'currentColor', 'stroke-opacity': '.4', visibility: 'hidden' });
    var dot = s('circle', { 'class': 'cv-dot', r: 4.5, fill: col, 'stroke-width': '2', visibility: 'hidden' });
    svg.appendChild(line); svg.appendChild(dot);
    var tip = CV.el('div', 'cv-tip'); tip.hidden = true;
    function move(e) {
      var rc = svg.getBoundingClientRect(), cx = (e.touches ? e.touches[0].clientX : e.clientX) - rc.left;
      var t = t0 + Math.min(1, Math.max(0, (cx / rc.width * W - pl) / (W - pl - pr))) * (t1 - t0), best = pts[0];
      for (var i = 0; i < pts.length; i++) if (Math.abs(pts[i][0] - t) < Math.abs(best[0] - t)) best = pts[i];
      var x = X(best[0]), y = Y(best[1]);
      line.setAttribute('x1', x); line.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
      line.setAttribute('visibility', 'visible'); dot.setAttribute('visibility', 'visible');
      tip.hidden = false; tip.textContent = CV.fmt(best[1]) + ' · ' + new Date(best[0]).toLocaleString([], days <= 1 ? { hour: '2-digit', minute: '2-digit' } : { month: 'short', day: 'numeric', year: 'numeric' });
      tip.style.left = Math.min(Math.max(x / W * 100, 18), 82) + '%';
    }
    function out() { line.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); tip.hidden = true; }
    svg.addEventListener('mousemove', move); svg.addEventListener('touchmove', move, { passive: true });
    svg.addEventListener('mouseleave', out); svg.addEventListener('touchend', out);
    box.appendChild(svg); box.appendChild(tip);
  };
})();
