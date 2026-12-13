(function () {
  'use strict';
  // Fact check filter chips
  var chips = document.querySelectorAll('.chip[data-f]');
  if (chips.length) {
    var cards = document.querySelectorAll('#f-list .fact'), count = document.getElementById('f-count');
    var apply = function (f) {
      var n = 0;
      cards.forEach(function (c) { var show = f === 'all' || c.getAttribute('data-v') === f; c.hidden = !show; if (show) n++; });
      chips.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-f') === f ? 'true' : 'false'); });
      if (count) count.textContent = n + (n === 1 ? ' fact check' : ' fact checks');
    };
    chips.forEach(function (b) { b.addEventListener('click', function () { var f = b.getAttribute('data-f'); apply(f); try { history.replaceState(null, '', f === 'all' ? location.pathname : '#' + f); } catch (e) {} }); });
    var h = (location.hash || '').slice(1);
    apply(h && document.querySelector('.chip[data-f="' + h + '"]') ? h : 'all');
  }
  // Glossary search
  var q = document.getElementById('g-q');
  if (q) {
    var tiles = document.querySelectorAll('#g-list .tile'), groups = document.querySelectorAll('#g-list .gl-group'),
        cnt = document.getElementById('g-count'), empty = document.getElementById('g-empty');
    var run = function () {
      var s = q.value.trim().toLowerCase(), n = 0;
      tiles.forEach(function (t) { var show = !s || t.getAttribute('data-n').indexOf(s) !== -1; t.hidden = !show; if (show) n++; });
      groups.forEach(function (g) { g.hidden = !g.querySelector('.tile:not([hidden])'); });
      cnt.textContent = s ? n + (n === 1 ? ' term' : ' terms') : tiles.length + ' terms';
      empty.hidden = n !== 0;
    };
    q.addEventListener('input', run); run();
  }
  // Glossary A-Z bar (v137): sticks under the header, marks the letter being read, hides letters with no matches.
  var alpha = document.querySelector('.alpha');
  if (alpha && document.getElementById('g-list')) {
    var nav = document.querySelector('header.nav'), links = [].slice.call(alpha.querySelectorAll('a[href*="#l-"]'));
    var setTop = function () {
      var st = nav && getComputedStyle(nav).position === 'sticky';
      document.documentElement.style.setProperty('--g-top', (st ? nav.getBoundingClientRect().height : 0) + 'px');
    };
    setTop(); window.addEventListener('resize', setTop);
    var byId = {}; links.forEach(function (a) { byId[a.getAttribute('href').split('#')[1]] = a; });
    var mark = function (id) {
      links.forEach(function (a) {
        var on = a === byId[id];
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      var cur = byId[id];
      if (cur && alpha.scrollWidth > alpha.clientWidth) alpha.scrollTo({ left: cur.offsetLeft - (alpha.clientWidth - cur.offsetWidth) / 2, behavior: 'auto' });
    };
    var groups2 = [].slice.call(document.querySelectorAll('#g-list .gl-group'));
    var spy = function () {
      var line = alpha.getBoundingClientRect().bottom + 40, cur = null;
      groups2.forEach(function (g) { if (!g.hidden && g.getBoundingClientRect().top <= line) cur = g.id; });
      mark(cur);
    };
    var tick = false;
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; spy(); }); } }, { passive: true });
    if (q) q.addEventListener('input', function () {
      groups2.forEach(function (g) { var a = byId[g.id]; if (a) a.hidden = g.hidden; });
      spy();
    });
    spy();
  }
})();
