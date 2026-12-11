/* Cryptvance engagement features. Everything runs in the browser; nothing is sent anywhere.
   1) reading-progress bar on articles  2) Save button on articles  3) the Saved page list */
(function () {
  'use strict';
  var KEY = 'cv:saved', path = location.pathname.replace(/\.html$/, '');
  function read() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 200))); return true; } catch (e) { return false; } }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function track(n) { try { window.umami && window.umami.track(n); } catch (e) {} }
  var KINDS = { g: 'Glossary', guides: 'Guide', facts: 'Fact check', scams: 'Scam alert', security: 'Security tip' };
  var seg = path.split('/')[1], isArticle = !!KINDS[seg] && path.split('/').length === 3 && !!document.querySelector('main .art');

  /* ---------- reading progress ---------- */
  if (isArticle) {
    var bar = el('div', 'rp-bar'); bar.setAttribute('aria-hidden', 'true');
    var fill = el('div', 'rp-fill'); bar.appendChild(fill); document.body.appendChild(bar);
    var busy = false;
    function upd() {
      busy = false;
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      fill.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, h.scrollTop / max)) : 0).toFixed(3) + ')';
    }
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd); upd();
  }

  /* ---------- Save button ---------- */
  if (isArticle) {
    var hero = document.querySelector('.hero'), h1 = document.querySelector('main h1');
    if (hero && h1) {
      var btn = el('button', 'btn alt save-btn'); btn.type = 'button';
      var eyebrow = document.querySelector('.hero .eyebrow');
      function has() { return read().some(function (x) { return x.u === path; }); }
      function paint() { var on = has(); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.textContent = on ? '\u2605 Saved' : '\u2606 Save for later'; }
      btn.onclick = function () {
        var a = read(), i = -1; a.forEach(function (x, k) { if (x.u === path) i = k; });
        if (i > -1) a.splice(i, 1); else { a.unshift({ u: path, t: h1.textContent.trim().slice(0, 120), k: KINDS[seg], ts: Date.now() }); track('save_page'); }
        if (!write(a)) { btn.textContent = 'Saving is blocked in this browser'; return; }
        paint();
      };
      paint(); hero.appendChild(btn);
    }
  }

  /* ---------- Saved page ---------- */
  var list = document.getElementById('saved-list');
  if (list) {
    var empty = document.getElementById('saved-empty');
    function render() {
      list.textContent = ''; var a = read();
      empty.hidden = a.length > 0;
      a.forEach(function (x) {
        if (!x || typeof x.u !== 'string' || x.u.charAt(0) !== '/' || x.u.indexOf('//') === 0) return;
        var card = el('div', 'tile sv-card'), link = el('a', 'sv-link'); link.href = x.u + '.html';
        link.appendChild(el('b', '', String(x.k || 'Saved'))); link.appendChild(el('h3', '', String(x.t || x.u)));
        var rm = el('button', 'btn alt sv-rm', 'Remove'); rm.type = 'button';
        rm.setAttribute('aria-label', 'Remove ' + String(x.t || 'page') + ' from saved');
        rm.onclick = function () { write(read().filter(function (y) { return y.u !== x.u; })); render(); };
        card.appendChild(link); card.appendChild(rm); list.appendChild(card);
      });
    }
    render();
  }

  /* ---------- Newsletter signup (Netlify Forms, same method as the contact form) ---------- */
  var nf = document.getElementById('nl-f');
  if (nf) {
    var ns = document.getElementById('nl-s'), nb = document.getElementById('nl-b');
    if (/[?&]subscribed=1/.test(location.search)) ns.textContent = 'Thanks, you are subscribed.';
    nf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (nf.elements['bot-field'] && nf.elements['bot-field'].value) { nf.reset(); ns.textContent = 'Thanks, you are subscribed.'; return; }
      var em = nf.elements.email; if (!em || !em.value.trim() || (em.checkValidity && !em.checkValidity())) { ns.textContent = 'Please enter a valid email address.'; return; }
      nb.disabled = true; ns.textContent = 'Subscribing\u2026';
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(nf)).toString() })
        .then(function (r) { if (!r.ok) throw new Error('x'); nf.reset(); ns.textContent = 'Thanks, you are subscribed.'; track('newsletter_signup'); nb.disabled = false; })
        .catch(function () { ns.textContent = 'Could not subscribe. Please try again, or message @Cryptvance on X.'; nb.disabled = false; });
    });
  }
})();
