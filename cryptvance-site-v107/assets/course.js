(function () {
  var D = window.CV_COURSE, root = document.getElementById('course');
  if (!D || !root) return;
  var KEY = 'cv:course', NEED = 0.8, M = D.modules, Q = D.q, st = { m: {}, f: null, name: '' };
  try { var s0 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s0 && s0.m) st = s0; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) p.appendChild(arguments[i]); return p; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function link(href, txt, cls) { var a = el('a', cls || 'cq-btn', txt); a.href = href; return a; }
  function track(n) { try { window.umami && window.umami.track(n); } catch (e) {} }
  function doneCount() { return M.filter(function (m) { return st.m[m.id]; }).length; }
  function list(items, tag) { var u = el(tag || 'ul'); items.forEach(function (x) { u.appendChild(el('li', '', x)); }); return u; }
  function prog(v, max) { var p = el('progress'); p.max = max; p.value = v; p.setAttribute('aria-label', 'Progress'); return p; }

  /* One quiz engine. mode 'practice' shows the answer at once; 'exam' only at the end. */
  function quiz(box, qs, mode, onDone) {
    var i = 0, score = 0, log = [];
    function show() {
      box.textContent = '';
      var q = qs[i], chosen = -1, opts = shuffle(q.a.map(function (t, k) { return { t: t, ok: k === 0 }; }));
      add(box, el('p', 'cq-meta', 'Question ' + (i + 1) + ' of ' + qs.length), prog(i, qs.length), el('h3', 'cq-q', q.q));
      var qh = box.querySelector('h3'); qh.id = 'cq-qh'; qh.tabIndex = -1; if (i > 0) qh.focus({ preventScroll: true });
      var wrap = el('div', 'cq-opts'), btns = [], next = el('button', 'cq-btn', i + 1 < qs.length ? 'Next' : (mode === 'exam' ? 'Finish' : 'Done'));
      next.type = 'button'; next.disabled = true;
      var fb = el('div', 'cq-fb'); fb.setAttribute('aria-live', 'polite'); wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-labelledby', 'cq-qh');
      opts.forEach(function (o, k) {
        var b = el('button', 'cq-o', o.t); b.type = 'button'; btns.push(b);
        b.onclick = function () {
          if (mode === 'practice') {
            if (chosen > -1) return; chosen = k;
            btns.forEach(function (x, j) { x.disabled = true; if (opts[j].ok) { x.classList.add('ok'); x.setAttribute('aria-label', opts[j].t + ' (correct answer)'); } });
            if (!o.ok) { b.classList.add('bad'); b.setAttribute('aria-label', o.t + ' (your answer, incorrect)'); }
            fb.textContent = (o.ok ? 'Correct. ' : 'Not quite. ') + q.e;
          } else {
            chosen = k; btns.forEach(function (x, j) { x.classList.toggle('sel', j === k); x.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
          }
          next.disabled = false; if (mode === 'practice') next.focus({ preventScroll: true });
        };
        wrap.appendChild(b);
      });
      next.onclick = function () {
        var ok = opts[chosen].ok; if (ok) score++;
        log.push({ q: q, mine: opts[chosen].t, ok: ok });
        if (++i < qs.length) { show(); box.scrollIntoView({ block: 'start' }); } else onDone(score, log);
      };
      add(box, wrap, fb, next);
    }
    show();
  }

  function home() {
    var n = doneCount();
    add(root, el('h2', '', 'Your progress'), el('p', '', 'Work through the 10 short modules in any order. Each ends with a quick check. Then take the 50-question final. Score 80% or more (40 correct) to earn a downloadable certificate of completion.'),
      prog(n, M.length), el('p', 'cq-meta', n + ' of ' + M.length + ' modules complete'));
    var g = el('div', 'cq-list');
    M.forEach(function (m, k) {
      var a = link('course.html#' + m.id, '', 'cq-mod'); a.appendChild(el('span', 'cq-n', st.m[m.id] ? '\u2713' : String(k + 1)));
      var d = el('span'); add(d, el('b', '', m.title), el('small', '', m.intro)); a.appendChild(d); g.appendChild(a);
    });
    root.appendChild(g);
    var f = el('div', 'cq-final'); add(f, el('h3', '', 'Final assessment'));
    if (n < M.length) add(f, el('p', '', 'Unlocks when all 10 modules are complete.'));
    else add(f, el('p', '', st.f ? 'Best score: ' + st.f.best + ' / ' + Q.length + '.' : '50 questions. You need 40 correct.'), link('course.html#final', st.f ? 'Take the final again' : 'Start the final'));
    if (st.f && st.f.pass) add(f, link('course.html#certificate', 'Get your certificate', 'cq-btn alt'));
    root.appendChild(f);
    root.appendChild(el('p', 'cq-meta', 'Educational content, not financial advice. The certificate marks completion of this course. It is not an accredited qualification.'));
  }

  function lesson(m) {
    var k = M.indexOf(m);
    add(root, link('course.html', '\u2190 All modules', 'cq-back'), el('p', 'cq-meta', 'Module ' + (k + 1) + ' of ' + M.length), el('h2', '', m.title), el('p', 'lead', m.intro));
    m.tips.forEach(function (t) {
      var s = el('section', 'cq-tip');
      add(s, el('h3', '', t.title), el('p', '', t.lead), el('h4', '', 'What to do'), list(t.steps, 'ol'));
      if (t.mist.length) add(s, el('h4', '', 'Common mistakes'), list(t.mist));
      add(s, link('security/' + t.slug + '.html', 'Read the full tip', 'cq-more'));
      root.appendChild(s);
    });
    var box = el('section', 'cq-box'); add(box, el('h3', '', 'Check yourself'), el('p', '', 'Two quick questions. You see the answer straight away.'));
    var start = el('button', 'cq-btn', st.m[m.id] ? 'Try the check again' : 'Start the check'); start.type = 'button'; box.appendChild(start); root.appendChild(box);
    start.onclick = function () {
      var qs = Q.filter(function (q) { return q.m === k + 1; }).slice(0, 2);
      quiz(box, qs, 'practice', function () {
        st.m[m.id] = 1; save(); box.textContent = '';
        var nx = M[k + 1];
        add(box, el('h3', '', 'Module complete'), el('p', '', doneCount() + ' of ' + M.length + ' modules done.'), nx ? link('course.html#' + nx.id, 'Next: ' + nx.title) : link('course.html#final', doneCount() === M.length ? 'Go to the final' : 'Back to modules'));
      });
    };
  }

  function final() {
    add(root, link('course.html', '\u2190 All modules', 'cq-back'), el('h2', '', 'Final assessment'));
    if (doneCount() < M.length) { add(root, el('p', '', 'Finish all 10 modules first. ' + doneCount() + ' of ' + M.length + ' are done.'), link('course.html', 'Back to modules')); return; }
    var box = el('section', 'cq-box'); add(box, el('p', '', Q.length + ' questions, one at a time, no hints until the end. You need ' + Math.ceil(Q.length * NEED) + ' correct (80%). You can retake it as often as you like.'));
    var go = el('button', 'cq-btn', 'Start'); go.type = 'button'; box.appendChild(go); root.appendChild(box);
    go.onclick = function () {
      quiz(box, shuffle(Q), 'exam', function (score, log) {
        var pass = score >= Math.ceil(Q.length * NEED), f = st.f || { best: 0 };
        f.best = Math.max(f.best || 0, score);
        if (pass && (!f.pass || score >= (f.passScore || 0))) { f.pass = true; f.passScore = score; f.passDate = new Date().toISOString().slice(0, 10); }
        st.f = f; save(); track(pass ? 'course_pass' : 'course_fail');
        box.textContent = '';
        add(box, el('h3', '', pass ? 'You passed: ' + score + ' / ' + Q.length : 'Not yet: ' + score + ' / ' + Q.length), el('p', '', pass ? 'Well done. Your certificate is ready.' : 'You need ' + Math.ceil(Q.length * NEED) + ' to pass. Review the answers below and try again.'));
        if (pass) box.appendChild(link('course.html#certificate', 'Get your certificate'));
        var again = el('button', 'cq-btn alt', 'Retake the final'); again.type = 'button'; again.onclick = function () { route(); }; box.appendChild(again);
        var wrong = log.filter(function (x) { return !x.ok; });
        if (wrong.length) {
          box.appendChild(el('h3', '', 'Review: ' + wrong.length + ' to revisit'));
          wrong.forEach(function (x) { var r = el('div', 'cq-rev'); add(r, el('b', '', x.q.q), el('p', 'bad', 'Your answer: ' + x.mine), el('p', 'ok', 'Correct: ' + x.q.a[0]), el('p', '', x.q.e)); box.appendChild(r); });
        }
        box.scrollIntoView({ block: 'start' });
      });
    };
  }

  function wrapText(c, text, x, y, w, lh) {
    var words = text.split(' '), line = '';
    words.forEach(function (wd) { var t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w && line) { c.fillText(line, x, y); line = wd; y += lh; } else line = t; });
    c.fillText(line, x, y);
  }
  function draw(cv, name, score, iso) {
    var W = 1600, H = 1131, c = cv.getContext('2d'); cv.width = W; cv.height = H;
    c.fillStyle = '#fbf8f1'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#0b1020'; c.lineWidth = 14; c.strokeRect(50, 50, W - 100, H - 100);
    c.strokeStyle = '#c9a227'; c.lineWidth = 4; c.strokeRect(78, 78, W - 156, H - 156);
    c.textAlign = 'center'; c.fillStyle = '#0b1020';
    c.font = '800 34px Inter, system-ui, sans-serif'; c.fillText('CRYPTVANCE', W / 2, 190);
    c.font = '700 84px Georgia, serif'; c.fillText('Certificate of Completion', W / 2, 330);
    c.fillStyle = '#4a5472'; c.font = '30px Inter, system-ui, sans-serif'; c.fillText('This certifies that', W / 2, 430);
    var fs = 110; c.fillStyle = '#0b1020';
    do { c.font = 'italic 700 ' + fs + 'px Georgia, serif'; fs -= 4; } while (c.measureText(name).width > 1250 && fs > 40);
    c.fillText(name, W / 2, 560);
    c.strokeStyle = '#c9a227'; c.lineWidth = 3; c.beginPath(); c.moveTo(330, 600); c.lineTo(W - 330, 600); c.stroke();
    c.fillStyle = '#2b3350'; c.font = '34px Inter, system-ui, sans-serif';
    wrapText(c, 'has completed all 10 modules of the Cryptvance Crypto Security Course and passed the final assessment with a score of ' + Math.round(score / Q.length * 100) + '%.', W / 2, 700, 1100, 54);
    var d = new Date(iso + 'T00:00:00');
    c.fillStyle = '#0b1020'; c.font = '700 34px Inter, system-ui, sans-serif'; c.fillText(d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), W / 2, 900);
    c.fillStyle = '#4a5472'; c.font = '26px Inter, system-ui, sans-serif'; c.fillText('cryptvance.netlify.app', W / 2, 948);
    c.font = '22px Inter, system-ui, sans-serif'; c.fillText('Certificate of completion for educational purposes. Not an accredited qualification.', W / 2, 1000);
  }
  function cert() {
    add(root, link('course.html', '\u2190 All modules', 'cq-back'), el('h2', '', 'Your certificate'));
    if (!st.f || !st.f.pass) { add(root, el('p', '', 'Pass the final with 80% or more to unlock your certificate.'), link('course.html#final', 'Go to the final')); return; }
    var lab = el('label', 'cq-lab', 'Name on the certificate'), inp = el('input'); inp.type = 'text'; inp.maxLength = 40; inp.value = st.name || ''; inp.placeholder = 'Your name'; inp.autocomplete = 'name';
    lab.appendChild(inp); var cv = el('canvas', 'cq-cv'), dl = el('button', 'cq-btn', 'Download PNG'); dl.type = 'button';
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Certificate preview');
    function r() { var n = inp.value.trim() || 'Your name'; draw(cv, n, st.f.passScore, st.f.passDate); dl.disabled = !inp.value.trim(); }
    inp.oninput = function () { st.name = inp.value.trim(); save(); r(); };
    dl.onclick = function () {
      cv.toBlob(function (b) { if (!b) return; var u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'cryptvance-security-certificate.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); track('course_certificate'); }, 'image/png');
    };
    var shm = 'I completed the Cryptvance crypto security course and passed the final. Learn the basics for free:', shu = 'https://cryptvance.netlify.app/course.html',
      sh = el('div', 'cq-share'), sx = link('https://x.com/intent/post?text=' + encodeURIComponent(shm) + '&url=' + encodeURIComponent(shu) + '&via=Cryptvance', 'Share on X', 'cq-btn alt'),
      sw = link('https://wa.me/?text=' + encodeURIComponent(shm + ' ' + shu), 'Share on WhatsApp', 'cq-btn alt');
    [sx, sw].forEach(function (a) { a.target = '_blank'; a.rel = 'noopener'; a.onclick = function () { track('course_share'); }; sh.appendChild(a); });
    add(root, lab, cv, dl, sh); r();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(r);
  }

  function route() {
    var h = (location.hash || '').replace('#', ''), m = M.filter(function (x) { return x.id === h; })[0];
    root.textContent = '';
    if (m) lesson(m); else if (h === 'final') final(); else if (h === 'certificate') cert(); else home();
    var t = root.querySelector('h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route); route();
})();
