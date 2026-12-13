/* Scroll and page polish (v118): reading progress bar and gentle fade-in. CSP safe: no inline styles, classes and CSSOM only. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduce = false;
  try { reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* Reading progress bar: sits on the bottom edge of the sticky header, only on longer article pages. */
  function progress() {
    var art = d.querySelector('main .art'), nav = d.querySelector('header.nav');
    if (!art || !nav) return;
    var bar = d.createElement('div'), fill = d.createElement('i');
    bar.className = 'cv-progress'; bar.setAttribute('aria-hidden', 'true');
    bar.appendChild(fill); nav.appendChild(bar);
    var queued = false;
    function update() {
      queued = false;
      var r = art.getBoundingClientRect(), vh = w.innerHeight || 700;
      var span = r.height - vh * 0.5;
      if (span < vh * 0.9) { bar.className = 'cv-progress'; return; }
      var p = Math.min(1, Math.max(0, -r.top / span));
      bar.className = 'cv-progress' + (r.top < 0 ? ' on' : '');
      fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    function queue() { if (!queued) { queued = true; w.requestAnimationFrame(update); } }
    w.addEventListener('scroll', queue, { passive: true });
    w.addEventListener('resize', queue);
    update();
  }

  /* Fade-in as sections scroll into view. Only things below the fold are hidden, and only by script, so nothing is lost if it fails. */
  function reveal() {
    if (reduce || !('IntersectionObserver' in w)) return;
    var els = [].slice.call(d.querySelectorAll('.grid.tiles > .tile, .grid.tiles > .flip, main .art > h2, main .art > p, main .art > ul, main .art > ol, main .art > .txf, .sec-group, .hn-h, .home-learn .box, .hv-top, .hv-faq details'));
    if (!els.length) return;
    var vh = w.innerHeight || 700, pending = [];
    function show(el) {
      el.classList.add('cv-in');
      setTimeout(function () { el.classList.remove('cv-rv', 'cv-in'); el.style.removeProperty('--cv-d'); }, 1300);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    els.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.95) return;
      el.classList.add('cv-rv'); el.style.setProperty('--cv-d', ((pending.length % 4) * 70) + 'ms'); pending.push(el); io.observe(el);
    });
    /* safety net: never leave anything hidden */
    setTimeout(function () { pending.forEach(function (el) { if (el.classList.contains('cv-rv') && !el.classList.contains('cv-in')) show(el); }); }, 6000);
    w.addEventListener('beforeprint', function () { pending.forEach(show); });
  }

  function init() { try { progress(); } catch (e) {} try { reveal(); } catch (e) {} }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
