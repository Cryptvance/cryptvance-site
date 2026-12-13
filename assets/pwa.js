/* Cryptvance PWA layer (v114): service worker, a styled install prompt, and the offline badge on the Markets page. */
(function () {
  'use strict';
  var root = document.documentElement;
  if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function mk(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }

  /* ---------- offline badge: any <span data-offline-badge hidden> on the page (the Markets page has one) ---------- */
  var badge = null, backTimer = 0, wasOff = false;
  function savedAgo() {
    var t = 0;
    ['allcoins', 'mk10'].forEach(function (k) { try { var o = JSON.parse(localStorage.getItem('cvd:' + k) || 'null'); if (o && o.t > t) t = o.t; } catch (e) {} });
    if (!t) return '';
    var m = Math.max(1, Math.round((Date.now() - t) / 60000));
    return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago';
  }
  function paintBadge() {
    root.classList.toggle('cv-is-offline', navigator.onLine === false);
    if (!badge) return;
    clearTimeout(backTimer);
    if (navigator.onLine === false) {
      var ago = savedAgo();
      badge.className = 'cv-offline'; badge.hidden = false; wasOff = true;
      badge.textContent = ago ? 'Offline. Showing prices saved ' + ago + '.' : 'Offline. Live prices return when you reconnect.';
    } else if (wasOff) {
      wasOff = false; badge.className = 'cv-offline ok'; badge.hidden = false;
      badge.textContent = 'Back online. Refreshing prices.';
      backTimer = setTimeout(function () { badge.hidden = true; }, 3500);
    } else { badge.hidden = true; }
  }
  function initBadge() { badge = document.querySelector('[data-offline-badge]'); paintBadge(); }
  addEventListener('online', paintBadge); addEventListener('offline', paintBadge);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBadge); else initBadge();

  /* ---------- install prompt ---------- */
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var ua = navigator.userAgent || '';
  var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var skip = /^\/(offline|404)(\.html)?$/.test(location.pathname);
  var deferred = null, card = null, queued = false;
  var pv = 0; try { pv = (+sessionStorage.getItem('cv-pv') || 0) + 1; sessionStorage.setItem('cv-pv', String(pv)); } catch (e) {}

  function snoozed() { return get('cv-installed') === '1' || Date.now() < (+get('cv-install-until') || 0); }
  function snooze() {   /* first "Not now" waits a week, later ones 45 days */
    var n = (+get('cv-install-n') || 0) + 1; put('cv-install-n', String(n));
    put('cv-install-until', String(Date.now() + (n > 1 ? 45 : 7) * 864e5));
  }
  function hide() {
    if (!card) return;
    var c = card; card = null; c.classList.remove('on'); root.classList.remove('cv-has-install');
    setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 400);
  }
  function show() {
    if (card || standalone || snoozed() || skip) return;
    if (document.hidden) { document.addEventListener('visibilitychange', function w() { if (!document.hidden) { document.removeEventListener('visibilitychange', w); show(); } }); return; }
    if (root.classList.contains('menu-open')) { setTimeout(show, 5000); return; }
    var guide = !deferred && ios;      /* iPhone and iPad have no install event: show how to do it by hand */
    if (!deferred && !guide) return;
    card = mk('div', 'cv-install'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-labelledby', 'cv-in-t'); card.setAttribute('aria-describedby', 'cv-in-d');
    var img = new Image(); img.src = '/icons/icon-192.png'; img.alt = ''; img.width = 48; img.height = 48; card.appendChild(img);
    var t = mk('b', '', 'Install Cryptvance'); t.id = 'cv-in-t'; card.appendChild(t);
    var d = mk('p', '', guide ? 'Tap Share, then Add to Home Screen, for one-tap access and offline reading.' : 'Add it to your home screen for one-tap access and offline reading. Free, no app store.'); d.id = 'cv-in-d'; card.appendChild(d);
    var act = mk('div', 'cv-in-act');
    if (!guide) {
      var yes = mk('button', 'cv-in-yes', 'Install'); yes.type = 'button';
      yes.addEventListener('click', function () {
        var ev = deferred; deferred = null; if (!ev) { hide(); return; }
        try { ev.prompt(); (ev.userChoice || Promise.resolve({})).then(function (r) { if (r && r.outcome === 'accepted') put('cv-installed', '1'); else snooze(); hide(); }, hide); } catch (e) { hide(); }
      });
      act.appendChild(yes);
    }
    var no = mk('button', 'cv-in-no', guide ? 'Got it' : 'Not now'); no.type = 'button';
    no.addEventListener('click', function () { snooze(); hide(); });
    act.appendChild(no); card.appendChild(act);
    card.addEventListener('keydown', function (e) { if (e.key === 'Escape') { snooze(); hide(); } });
    document.body.appendChild(card); root.classList.add('cv-has-install');
    void card.offsetWidth; card.classList.add('on');
  }
  function queue() {
    if (queued || standalone || snoozed() || skip) return;
    queued = true; setTimeout(show, pv >= 2 ? 4000 : 25000);   /* second page of a visit: soon. First page: after 25 s of reading */
  }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; queue(); });
  addEventListener('appinstalled', function () { put('cv-installed', '1'); deferred = null; hide(); });
  if (ios) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queue); else queue(); }
})();
