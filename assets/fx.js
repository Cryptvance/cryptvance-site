/* Cryptvance fx (v127): animated hero network, glass-card glow and tilt, transaction explainer trigger.
   CSP safe: no inline styles or attributes, only classes and CSSOM. Everything fails soft. */
(function () {
  'use strict';
  var d = document, w = window;
  var fine = false, reduce = false;
  try {
    fine = w.matchMedia('(hover:hover) and (pointer:fine)').matches;
    reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  function rgb(v, f) {
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((v || '').trim());
    if (!m) return f;
    var h = m[1]; if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  }

  /* ---------- 1. Hero: a living blockchain network behind the homepage hero.
     Deliberately NOT tied to prefers-reduced-motion: it always runs. ---------- */
  function heroBg() {
    var hero = d.querySelector('.home-hero'), main = d.getElementById('main');
    if (!hero || !main) return;
    var cv = d.createElement('canvas');
    if (!cv.getContext) return;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    cv.className = 'fx-hero-bg'; cv.setAttribute('aria-hidden', 'true');
    main.classList.add('fx-home'); main.insertBefore(cv, main.firstChild);

    var W = 1, H = 1, dpr = 1, nodes = [], pk = [], mouse = { x: -999, y: -999 };
    var col = { a: [10, 122, 104], g: [138, 106, 31], dark: false };
    var visible = true, last = 0, spawnAt = 0, LINK = 140;

    function colors() {
      var cs = getComputedStyle(d.documentElement);
      col.a = rgb(cs.getPropertyValue('--accent'), col.a);
      col.g = rgb(cs.getPropertyValue('--gold'), col.g);
      var b = rgb(cs.getPropertyValue('--bg'), [11, 16, 32]);
      col.dark = (b[0] + b[1] + b[2]) < 380;
    }
    function seed() {
      var n = Math.round(Math.min(W < 600 ? 38 : 70, Math.max(26, W * H / 16000)));
      nodes = []; pk = [];
      for (var i = 0; i < n; i++) {
        nodes.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3,
          r: 1.3 + Math.random() * 1.7, blk: Math.random() < .2, gold: Math.random() < .24,
          rot: Math.random() * 6.28, fl: 0
        });
      }
    }
    function size() {
      var r = cv.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(1.5, w.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      LINK = W < 600 ? 105 : 145;
      seed();
    }
    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }
    function near(i, not) {
      var a = nodes[i], out = [];
      for (var j = 0; j < nodes.length; j++) {
        if (j === i || j === not) continue;
        var dx = nodes[j].x - a.x, dy = nodes[j].y - a.y;
        if (dx * dx + dy * dy < LINK * LINK) out.push(j);
      }
      return out;
    }
    function spawn() {
      if (pk.length >= 7) return;
      var i = (Math.random() * nodes.length) | 0, n = near(i, -1);
      if (!n.length) return;
      pk.push({ a: i, b: n[(Math.random() * n.length) | 0], t: 0, hops: 1 + ((Math.random() * 3) | 0) });
    }
    function hexPath(x, y, r, rot) {
      ctx.beginPath();
      for (var k = 0; k < 6; k++) {
        var an = rot + k * Math.PI / 3, px = x + Math.cos(an) * r, py = y + Math.sin(an) * r;
        if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
    }
    function frame(t) {
      requestAnimationFrame(frame);
      if (!visible || d.hidden) { last = t; return; }
      var dt = Math.min(48, t - last || 16); last = t;
      var k = dt / 16, dark = col.dark;
      var lineA = dark ? .46 : .4, dotA = dark ? .95 : .8;
      ctx.clearRect(0, 0, W, H);
      var i, j, a, b, dx, dy, dist, c;

      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        a.x += a.vx * k; a.y += a.vy * k; a.rot += .004 * k;
        if (a.x < -10) a.x = W + 10; else if (a.x > W + 10) a.x = -10;
        if (a.y < -10) a.y = H + 10; else if (a.y > H + 10) a.y = -10;
        dx = mouse.x - a.x; dy = mouse.y - a.y; dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150 && dist > 1) { a.x += dx / dist * .35 * k; a.y += dy / dist * .35 * k; }
        if (a.fl > 0) a.fl = Math.max(0, a.fl - .02 * k);
      }
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j]; dx = b.x - a.x; dy = b.y - a.y;
          if (dx > LINK || dx < -LINK || dy > LINK || dy < -LINK) continue;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist >= LINK) continue;
          ctx.strokeStyle = rgba(col.a, lineA * (1 - dist / LINK));
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        dx = mouse.x - a.x; dy = mouse.y - a.y; dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 170) {
          ctx.strokeStyle = rgba(col.g, (dark ? .5 : .45) * (1 - dist / 170));
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i]; c = a.gold ? col.g : col.a;
        var glow = a.fl;
        if (a.blk) {
          ctx.strokeStyle = rgba(c, dotA * .8 + glow * .2); ctx.lineWidth = 1.2;
          hexPath(a.x, a.y, a.r * 3.1 + glow * 3, a.rot); ctx.stroke();
          ctx.fillStyle = rgba(c, .1 + glow * .35); ctx.fill();
        } else {
          ctx.fillStyle = rgba(c, dotA + glow * .4);
          ctx.beginPath(); ctx.arc(a.x, a.y, a.r + glow * 2.2, 0, 6.2832); ctx.fill();
        }
        if (glow > .05) {
          ctx.strokeStyle = rgba(col.g, glow * .6); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(a.x, a.y, 6 + (1 - glow) * 18, 0, 6.2832); ctx.stroke();
        }
      }
      /* transactions hopping node to node */
      for (i = pk.length - 1; i >= 0; i--) {
        var p = pk[i], A = nodes[p.a], B = nodes[p.b];
        p.t += .026 * k;
        if (p.t >= 1) {
          B.fl = 1;
          var nx = p.hops > 0 ? near(p.b, p.a) : [];
          if (nx.length) { p.a = p.b; p.b = nx[(Math.random() * nx.length) | 0]; p.t = 0; p.hops--; }
          else pk.splice(i, 1);
          continue;
        }
        var x = A.x + (B.x - A.x) * p.t, y = A.y + (B.y - A.y) * p.t;
        var g = ctx.createRadialGradient(x, y, 0, x, y, 12);
        g.addColorStop(0, rgba(col.g, .95)); g.addColorStop(1, rgba(col.g, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.2832); ctx.fill();
        ctx.fillStyle = rgba(col.g, 1); ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 6.2832); ctx.fill();
      }
      if (t > spawnAt) { spawn(); spawnAt = t + 520 + Math.random() * 700; }
    }

    colors(); size();
    try {
      new MutationObserver(colors).observe(d.documentElement, { attributes: true });
    } catch (e) {}
    var rt = 0;
    w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 150); });
    w.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    }, { passive: true });
    d.documentElement.addEventListener('mouseleave', function () { mouse.x = mouse.y = -999; });
    w.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') mouse.x = mouse.y = -999; });
    if ('IntersectionObserver' in w) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(cv);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 2. Glass cards: cursor glow and a gentle 3D tilt (mouse only) ---------- */
  function cards() {
    if (!fine) return;
    var sel = '.tile,.hh-card,.hh-chip,.box', tiltSel = '.tile,.hh-card';
    var cur = null;
    function leave(el) {
      el.classList.remove('fx-hot');
      el.style.removeProperty('--mx'); el.style.removeProperty('--my');
      el.style.removeProperty('transform');
    }
    d.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var t = e.target && e.target.closest ? e.target.closest(sel) : null;
      if (t !== cur) { if (cur) leave(cur); cur = t; if (cur) cur.classList.add('fx-hot'); }
      if (!cur) return;
      var r = cur.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      cur.style.setProperty('--mx', x.toFixed(0) + 'px'); cur.style.setProperty('--my', y.toFixed(0) + 'px');
      if (!reduce && cur.matches(tiltSel) && r.width < 700) {
        var px = x / r.width - .5, py = y / r.height - .5;
        cur.style.transform = 'perspective(900px) rotateX(' + (-py * 5).toFixed(2) + 'deg) rotateY(' + (px * 6).toFixed(2) + 'deg) translateY(-3px)';
      }
    }, { passive: true });
    d.documentElement.addEventListener('mouseleave', function () { if (cur) { leave(cur); cur = null; } });
  }

  /* ---------- 3. Transaction explainer: restart from step 1 each time it scrolls into view ---------- */
  function explainer() {
    var figs = d.querySelectorAll('.txf');
    if (!figs.length) return;
    if (!('IntersectionObserver' in w)) { [].forEach.call(figs, function (f) { f.classList.add('txf-go'); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { e.target.classList.toggle('txf-go', e.isIntersecting); });
    }, { threshold: .35 });
    [].forEach.call(figs, function (f) { io.observe(f); });
  }

  function init() {
    try { heroBg(); } catch (e) {}
    try { cards(); } catch (e) {}
    try { explainer(); } catch (e) {}
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
