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
})();
