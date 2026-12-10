(function () {
  var D = window.CV_QUIZ, root = document.getElementById('course');
  if (!D || !root) return;
  var KEY = 'cv:quiz', best = {};
  try { best = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(best)); } catch (e) {} }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) p.appendChild(arguments[i]); return p; }
  function link(href, txt, cls) { var a = el('a', cls || 'cq-btn', txt); a.href = href; return a; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function track(n) { try { window.umami && window.umami.track(n); } catch (e) {} }
  function home() {
    add(root, el('h2', '', 'Pick a quiz'), el('p', '', 'Each quiz has 5 questions and shows the answer straight away. No sign-up and no certificate needed.'));
    var g = el('div', 'cq-list');
    D.quizzes.forEach(function (z) {
      var a = link('quizzes.html#' + z.id, '', 'cq-mod'), d = el('span');
      a.appendChild(el('span', 'cq-n', best[z.id] != null ? String(best[z.id]) : '?'));
      add(d, el('b', '', z.title), el('small', '', z.desc + (best[z.id] != null ? ' Best: ' + best[z.id] + '/' + z.q.length : '')));
      a.appendChild(d); g.appendChild(a);
    });
    root.appendChild(g);
    add(root, el('p', '', 'Want the full programme? Take the course and earn a certificate.'), link('course.html', 'Go to the course', 'cq-btn alt'));
  }
  function run(z) {
    var box = el('section', 'cq-box'), i = 0, score = 0, qs = shuffle(z.q);
    add(root, link('quizzes.html', '\u2190 All quizzes', 'cq-back'), el('h2', '', z.title), box);
    function show() {
      box.textContent = '';
      var q = qs[i], chosen = -1, opts = shuffle(q.a.map(function (t, k) { return { t: t, ok: k === 0 }; }));
      var p = el('progress'); p.max = qs.length; p.value = i;
      add(box, el('p', 'cq-meta', 'Question ' + (i + 1) + ' of ' + qs.length), p, el('h3', 'cq-q', q.q));
      var wrap = el('div', 'cq-opts'), btns = [], fb = el('div', 'cq-fb'), next = el('button', 'cq-btn', i + 1 < qs.length ? 'Next' : 'See result');
      fb.setAttribute('aria-live', 'polite'); next.type = 'button'; next.disabled = true;
      opts.forEach(function (o) {
        var b = el('button', 'cq-o', o.t); b.type = 'button'; btns.push(b);
        b.onclick = function () {
          if (chosen > -1) return; chosen = 1;
          btns.forEach(function (x, j) { x.disabled = true; if (opts[j].ok) x.classList.add('ok'); });
          if (o.ok) score++; else b.classList.add('bad');
          fb.textContent = (o.ok ? 'Correct. ' : 'Not quite. ') + q.e; next.disabled = false;
        };
        wrap.appendChild(b);
      });
      next.onclick = function () { if (++i < qs.length) show(); else done(); };
      add(box, wrap, fb, next);
    }
    function done() {
      if (best[z.id] == null || score > best[z.id]) { best[z.id] = score; save(); }
      track('quiz_' + z.id); box.textContent = '';
      var k = D.quizzes.indexOf(z), nx = D.quizzes[(k + 1) % D.quizzes.length];
      var retry = el('button', 'cq-btn alt', 'Try again'); retry.type = 'button'; retry.onclick = route;
      add(box, el('h3', '', 'You scored ' + score + ' / ' + qs.length), el('p', '', score === qs.length ? 'Perfect score.' : score >= 4 ? 'Strong result.' : 'Worth another go. Read the explanations and retry.'),
        link('quizzes.html#' + nx.id, 'Next: ' + nx.title), retry, link('scams.html', 'Scam alerts', 'cq-btn alt'));
    }
    show();
  }
  function route() {
    var h = (location.hash || '').replace('#', ''), z = D.quizzes.filter(function (x) { return x.id === h; })[0];
    root.textContent = ''; if (z) run(z); else home();
    var t = root.querySelector('h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route); route();
})();
