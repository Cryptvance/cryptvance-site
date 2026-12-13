/* Cryptvance fx2 (v129): richer mobile menu, micro-interactions (save burst, quiz confetti, press feel),
   and "Share as image" cards for fact checks. Everything runs in the browser, nothing is sent anywhere.
   CSP safe: no inline styles or attributes, only classes and CSSOM. Fails soft. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduce = false;
  try { reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function track(n) { try { w.umami && w.umami.track(n); } catch (e) {} }

  /* ---------- 8. Menu: saved count, quick links, swipe right to close ---------- */
  function menuPlus() {
    var m = d.getElementById('menu'), b = d.getElementById('menu-btn');
    if (!m || !b) return;

    var foot = el('div', 'mx-foot');
    [['About', 'about.html'], ['Disclaimer', 'disclaimer.html'], ['Privacy', 'privacy.html'], ['Support', 'support.html'], ['Contact', 'contact.html']].forEach(function (l) {
      var a = el('a', '', l[0]); a.href = '/' + l[1]; foot.appendChild(a);
    });
    m.appendChild(foot);

    function count() { try { var a = JSON.parse(localStorage.getItem('cv:saved') || '[]'); return Array.isArray(a) ? a.length : 0; } catch (e) { return 0; } }
    function badge() {
      var a = m.querySelector('a[href$="saved.html"]'); if (!a) return;
      var host = a.querySelector('b') || a, old = host.querySelector('.mx-badge'), n = count();
      if (old) old.remove();
      if (n > 0) { var bd = el('span', 'mx-badge', String(n)); bd.setAttribute('aria-label', n + ' saved'); host.appendChild(bd); }
    }
    badge();
    d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.save-btn')) setTimeout(badge, 60); });
    w.addEventListener('storage', badge);

    var sx = 0, sy = 0;
    m.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    m.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0];
      if (t.clientX - sx > 90 && Math.abs(t.clientY - sy) < 60 && b.getAttribute('aria-expanded') === 'true') b.click();
    }, { passive: true });
  }

  /* ---------- 9. Micro-interactions ---------- */
  function burst(btn) {
    var wrap = el('span', 'fx-burst'); wrap.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < 8; k++) { var p = el('i', 'fx-spark'); p.style.setProperty('--a', (k * 45) + 'deg'); wrap.appendChild(p); }
    btn.appendChild(wrap); setTimeout(function () { wrap.remove(); }, 800);
  }
  function confetti(n, ox, oy) {
    if (reduce) return;
    var c = el('canvas', 'fx-confetti'); c.setAttribute('aria-hidden', 'true');
    var W = c.width = w.innerWidth, H = c.height = w.innerHeight, x = c.getContext('2d');
    if (!x) return;
    d.body.appendChild(c);
    var cols = ['#2fe6c8', '#e0bf7a', '#ffffff', '#ff6b7a', '#8b7cff'], ps = [];
    for (var i = 0; i < n; i++) {
      var a = (-100 + (Math.random() - .5) * 90) * Math.PI / 180, sp = 7 + Math.random() * 9;
      ps.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: 5 + Math.random() * 6, r: Math.random() * 6.28, vr: (Math.random() - .5) * .35, c: cols[i % cols.length], sh: Math.random() < .35 });
    }
    var t0 = 0;
    (function loop(t) {
      if (!t0) t0 = t;
      x.clearRect(0, 0, W, H);
      var live = 0;
      ps.forEach(function (p) {
        p.vy += .26; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        if (p.y < H + 30) live++;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c;
        if (p.sh) { x.beginPath(); x.arc(0, 0, p.s / 2, 0, 6.2832); x.fill(); } else x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66);
        x.restore();
      });
      if (live && t - t0 < 4500) requestAnimationFrame(loop); else c.remove();
    })(0);
  }
  function micro() {
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var sb = t.closest('.save-btn');
      if (sb && !reduce) {
        setTimeout(function () {
          if (sb.getAttribute('aria-pressed') !== 'true') return;
          sb.classList.remove('fx-pop'); void sb.offsetWidth; sb.classList.add('fx-pop'); burst(sb);
          setTimeout(function () { sb.classList.remove('fx-pop'); }, 700);
        }, 30);
      }
      var th = t.closest('.theme');
      if (th && !reduce) { th.classList.remove('fx-spin'); void th.offsetWidth; th.classList.add('fx-spin'); setTimeout(function () { th.classList.remove('fx-spin'); }, 600); }
    });
    /* quiz result: confetti for a perfect or strong score */
    if ('MutationObserver' in w) {
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          [].forEach.call(m.addedNodes, function (n) {
            if (n.nodeType !== 1) return;
            var hs = n.matches && n.matches('h3') ? [n] : (n.querySelectorAll ? [].slice.call(n.querySelectorAll('h3')) : []);
            hs.forEach(function (h) {
              var r = /^You scored (\d+) \/ (\d+)/.exec(h.textContent || ''); if (!r) return;
              var sc = +r[1], tot = +r[2]; if (!tot) return;
              var bb = h.getBoundingClientRect();
              if (sc === tot) confetti(170, bb.left + bb.width / 2, Math.min(w.innerHeight * .7, Math.max(120, bb.top + 40)));
              else if (sc / tot >= .8) confetti(70, bb.left + bb.width / 2, Math.min(w.innerHeight * .7, Math.max(120, bb.top + 40)));
            });
          });
        });
      }).observe(d.body, { childList: true, subtree: true });
    }
  }

  /* ---------- 11. Share as image (fact checks) ---------- */
  function wrap(x, text, maxW) {
    var words = String(text).replace(/\s+/g, ' ').trim().split(' '), lines = [], line = '';
    words.forEach(function (wd) {
      var test = line ? line + ' ' + wd : wd;
      if (x.measureText(test).width > maxW && line) { lines.push(line); line = wd; } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function loadImg(src) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; }); }

  function drawCard(claim, vLabel, vColor, fact, slug) {
    var S = 1080, cv = el('canvas'); cv.width = cv.height = S;
    var x = cv.getContext('2d'), SANS = 'Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', DISP = 'Orbitron,Inter,system-ui,sans-serif';
    var fonts = ['800 64px Inter', '500 36px Inter', '700 36px Inter', '700 40px Orbitron', '500 30px Orbitron'];
    return Promise.all(fonts.map(function (f) { return d.fonts && d.fonts.load ? d.fonts.load(f).catch(function () {}) : null; }))
      .then(function () { return loadImg('/assets/logo-mark-156.png'); })
      .then(function (logo) {
        /* background */
        x.fillStyle = '#0b1020'; x.fillRect(0, 0, S, S);
        var g1 = x.createRadialGradient(S, 0, 0, S, 0, 760); g1.addColorStop(0, 'rgba(47,230,200,.20)'); g1.addColorStop(1, 'rgba(47,230,200,0)'); x.fillStyle = g1; x.fillRect(0, 0, S, S);
        var g2 = x.createRadialGradient(0, S, 0, 0, S, 700); g2.addColorStop(0, 'rgba(224,191,122,.16)'); g2.addColorStop(1, 'rgba(224,191,122,0)'); x.fillStyle = g2; x.fillRect(0, 0, S, S);
        /* network, seeded by the slug so each card is unique but repeatable */
        var seed = 0; for (var k = 0; k < slug.length; k++) seed = (seed * 31 + slug.charCodeAt(k)) | 0;
        var R = rng(seed), nodes = [];
        for (k = 0; k < 46; k++) nodes.push({ x: R() * S, y: R() * S });
        x.lineWidth = 1.2;
        nodes.forEach(function (a, i) { nodes.forEach(function (b, j) { if (j <= i) return; var dx = a.x - b.x, dy = a.y - b.y, dd = Math.sqrt(dx * dx + dy * dy); if (dd < 210) { x.strokeStyle = 'rgba(47,230,200,' + (.16 * (1 - dd / 210)).toFixed(3) + ')'; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } }); });
        nodes.forEach(function (a, i) { x.fillStyle = i % 4 === 0 ? 'rgba(224,191,122,.55)' : 'rgba(47,230,200,.45)'; x.beginPath(); x.arc(a.x, a.y, 2.6, 0, 6.2832); x.fill(); });
        /* frame */
        x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 2;
        if (x.roundRect) { x.beginPath(); x.roundRect(30, 30, S - 60, S - 60, 36); x.stroke(); } else x.strokeRect(30, 30, S - 60, S - 60);
        /* header */
        var PAD = 84, maxW = S - PAD * 2;
        if (logo) x.drawImage(logo, PAD, 78, 84, 84);
        x.fillStyle = '#e0bf7a'; x.font = '700 42px ' + DISP; x.textBaseline = 'middle';
        if ('letterSpacing' in x) x.letterSpacing = '5px';
        x.fillText('CRYPTVANCE', PAD + 106, 112);
        x.font = '500 22px ' + DISP; x.fillStyle = 'rgba(230,240,255,.55)'; x.fillText('FACT CHECK', PAD + 108, 150);
        if ('letterSpacing' in x) x.letterSpacing = '0px';
        /* verdict pill */
        x.font = '800 34px ' + SANS; if ('letterSpacing' in x) x.letterSpacing = '3px';
        var lab = String(vLabel).toUpperCase(), tw = x.measureText(lab).width, ph = 66, pw = tw + 64, py = 232;
        x.strokeStyle = vColor; x.lineWidth = 3; x.fillStyle = 'rgba(255,255,255,.04)';
        x.beginPath(); if (x.roundRect) x.roundRect(PAD, py, pw, ph, ph / 2); else x.rect(PAD, py, pw, ph); x.fill(); x.stroke();
        x.fillStyle = vColor; x.textBaseline = 'middle'; x.fillText(lab, PAD + 32, py + ph / 2 + 2);
        if ('letterSpacing' in x) x.letterSpacing = '0px';
        /* claim, shrunk until it fits in 5 lines */
        var size = claim.length <= 42 ? 92 : claim.length <= 72 ? 78 : 66, lines;
        for (; size >= 48; size -= 4) { x.font = '800 ' + size + 'px ' + SANS; lines = wrap(x, '“' + claim.replace(/\.$/, '') + '”', maxW); if (lines.length <= 5) break; }
        x.fillStyle = '#ffffff'; x.textBaseline = 'alphabetic';
        var y = 400, lh = size * 1.14;
        lines.forEach(function (l) { x.fillText(l, PAD, y); y += lh; });
        /* divider */
        y += 6; var dg = x.createLinearGradient(PAD, 0, PAD + 260, 0); dg.addColorStop(0, '#2fe6c8'); dg.addColorStop(1, '#e0bf7a');
        x.fillStyle = dg; x.fillRect(PAD, y, 260, 6); y += 62;
        /* the fact */
        x.fillStyle = '#2fe6c8'; x.font = '700 26px ' + SANS; if ('letterSpacing' in x) x.letterSpacing = '5px'; x.fillText('THE FACT', PAD, y); if ('letterSpacing' in x) x.letterSpacing = '0px';
        y += 56; var fs = 40, fl;
        for (; fs >= 28; fs -= 2) { x.font = '500 ' + fs + 'px ' + SANS; fl = wrap(x, fact, maxW); if (y + fl.length * fs * 1.42 < S - 190) break; }
        x.fillStyle = '#d5dcee';
        fl.forEach(function (l) { x.fillText(l, PAD, y); y += fs * 1.42; });
        /* footer */
        x.fillStyle = '#2fe6c8'; x.font = '700 32px ' + SANS; x.textBaseline = 'middle'; x.fillText('cryptvance.netlify.app', PAD, S - 98);
        x.textAlign = 'right'; x.fillStyle = 'rgba(230,240,255,.6)'; x.font = '500 26px ' + DISP; x.fillText('Crypto, decoded.', S - PAD, S - 98);
        x.textAlign = 'left';
        return cv;
      });
  }

  function shareCard() {
    var p = location.pathname.replace(/\.html$/, '');
    if (!/^\/facts\/[^/]+$/.test(p)) return;
    var h1 = d.querySelector('main h1'), vb = d.querySelector('.verdict .vb'), vs = d.querySelector('.verdict .vshort'), box = d.querySelector('.verdict');
    if (!h1 || !vb || !vs || !box || !d.createElement('canvas').getContext) return;
    var slug = p.split('/')[2];
    var row = el('div', 'vshare'), btn = el('button', 'btn alt share-img-btn', 'Share as image'), msg = el('span', 'vshare-msg');
    btn.type = 'button'; msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    row.appendChild(btn); row.appendChild(msg); box.appendChild(row);
    var busy = false;
    btn.addEventListener('click', function () {
      if (busy) return; busy = true; btn.disabled = true; msg.textContent = 'Making your card…';
      var color = '#ff6b7a'; try { color = getComputedStyle(vb).color || color; } catch (e) {}
      drawCard(h1.textContent.trim(), vb.textContent.trim(), color, vs.textContent.trim(), slug).then(function (cv) {
        cv.toBlob(function (blob) {
          busy = false; btn.disabled = false;
          if (!blob) { msg.textContent = 'Could not make the image in this browser.'; return; }
          var name = 'cryptvance-' + slug + '.png', file = null;
          try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
          track('share_image');
          if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
            msg.textContent = '';
            navigator.share({ files: [file], title: h1.textContent.trim(), text: h1.textContent.trim() + ' ' + vb.textContent.trim() + ' via Cryptvance', url: location.href.replace(/\.html$/, '') }).catch(function () {});
          } else {
            var a = el('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; d.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
            msg.textContent = 'Image saved. Post it anywhere.';
          }
        }, 'image/png');
      }).catch(function () { busy = false; btn.disabled = false; msg.textContent = 'Could not make the image.'; });
    });
  }

  function init() {
    try { menuPlus(); } catch (e) {}
    try { micro(); } catch (e) {}
    try { shareCard(); } catch (e) {}
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
