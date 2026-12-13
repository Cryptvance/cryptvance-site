(function(g){
var $=function(i){return document.getElementById(i)};
function N(s){s=String(s==null?'':s).replace(/[,\s$]/g,'');return s===''?NaN:+s}
function usd(n){if(!isFinite(n))return'--';var a=Math.abs(n);return(n<0?'-':'')+'$'+(a>=1?a.toLocaleString('en-US',{maximumFractionDigits:2}):a>=.01?a.toFixed(4):a.toPrecision(3))}
function pct(n,s){return isFinite(n)?(s&&n>0?'+':'')+n.toFixed(2)+'%':'--'}
function cls(n){return n>=0?'pos':'neg'}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function G(u,ttl,map){var k='cv-c:'+u,now=Date.now(),c=null;
try{c=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}
if(c&&now-c.t<ttl)return Promise.resolve({data:c.d,t:c.t,stale:false});
return fetch(u).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(d){if(map)d=map(d);try{localStorage.setItem(k,JSON.stringify({t:now,d:d}))}catch(e){}return{data:d,t:now,stale:false}}).catch(function(e){if(c)return{data:c.d,t:c.t,stale:true};throw e})}
function MK(a){return a.map(function(c){return{id:c.id,s:c.symbol,n:c.name,i:c.image,p:c.current_price,c:c.price_change_percentage_24h_in_currency,c7:c.price_change_percentage_7d_in_currency,c30:c.price_change_percentage_30d_in_currency,v:c.total_volume,r:c.market_cap_rank}})}
var SK=/^(usdt|usdc|dai|usde|fdusd|tusd|usdd|pyusd|usds|usdp|gusd|frax|lusd|susds|susde|usd0|usdtb|usdy|buidl|xaut|paxg|wbtc|weth|steth|wsteth|weeth|cbbtc|cbeth|reth|wbeth|eusd|rlusd|usdg|usd1|ousg)$/i;
function junk(c){return SK.test(c.s)||/wrapped|staked|bridged|restaked|binance-peg|\busd|usd\b|stable/i.test(c.n)}

var X={N:N,usd:usd,pct:pct,MK:MK,junk:junk};
X.cc=function(n){return isFinite(n)?cls(n):''};X.td=function(x,c){return el('td',c,x)};
X.tbl=function(head,rows){var w=el('div','tw'),t=el('table','tbl'),th=el('thead'),tr=el('tr'),tb=el('tbody');head.forEach(function(h){var c=el('th',0,h);c.scope='col';tr.appendChild(c)});th.appendChild(tr);t.appendChild(th);rows.forEach(function(r){tb.appendChild(r)});t.appendChild(tb);w.appendChild(t);return w};
X.coinCell=function(c){var d=el('td');if(c.i){var im=el('img');im.src=c.i;im.alt='';im.loading='lazy';d.appendChild(im)}d.appendChild(document.createTextNode(c.n+' '));d.appendChild(el('small',0,(c.s||'').toUpperCase()));return d};
X.rows=function(id,list){var r=document.getElementById(id);r.textContent='';list.forEach(function(x){var d=el('div');d.appendChild(el('span',0,x[0]));d.appendChild(el('b',x[2]||'',x[1]));r.appendChild(d)})};
X.hhmm=function(t,st){return 'Updated '+new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+(st?' (saved copy, the data provider is busy)':'')};
X.API='https://api.coingecko.com/api/v3/';
X.ev=function(n,d){try{window.umami&&window.umami.track(n,d)}catch(e){}};
if(typeof module!=='undefined')module.exports=X;
if(typeof document!=='undefined'){g.CV=X;X.$=$;X.el=el;X.G=G;X.cls=cls;
}
})(typeof window!=='undefined'?window:this);

/* Copy-link buttons (card pages) */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-copy]');if(!b)return;var u=b.getAttribute('data-copy'),t=b.textContent;function ok(){b.textContent='Link copied';setTimeout(function(){b.textContent=t},1800)}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(ok,function(){})}else{var x=document.createElement('textarea');x.value=u;document.body.appendChild(x);x.select();try{document.execCommand('copy');ok()}catch(err){}x.remove()}});

/* v114: friendly loading and "unavailable" states.
   CV.skel(box, kind, opts)  fills a container with a loading skeleton: 'card', 'chart', 'lines', 'news', or 'rows' (a <tbody>).
   CV.fail(box, opts)        swaps in a calm "couldn't load" card with a Try again button. It also retries by itself when the
                             connection comes back. opts: what, text, retry, row (box is a <tbody>), cols.
   CV.failNote(node, text, retry)  the same idea as one line of text plus a small Try again button, for tight spaces. */
(function () {
  'use strict';
  var CV = window.CV; if (!CV || !CV.el) return;
  var el = CV.el;
  var SV = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">';
  var ICON_OFF = SV + '<path d="M2.5 8.8a15 15 0 0 1 4-2.4M21.5 8.8a15 15 0 0 0-8-3.7M5.6 12.6a10 10 0 0 1 3-1.8M18.4 12.6a10 10 0 0 0-4.2-2.5M8.9 16.4a5 5 0 0 1 6.2 0"/><circle cx="12" cy="19.6" r="1"/><path d="M3 3l18 18"/></svg>';
  var ICON_WAIT = SV + '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  CV.skel = function (box, kind, o) {
    o = o || {}; box.textContent = '';
    if (kind === 'rows') {
      for (var i = 0; i < (o.n || 8); i++) {
        var tr = el('tr', 'sk-row'); tr.setAttribute('aria-hidden', 'true');
        for (var c = 0; c < (o.cols || 6); c++) { var td = el('td'); td.appendChild(el('i')); tr.appendChild(td); }
        box.appendChild(tr);
      }
      box.setAttribute('aria-busy', 'true'); return;
    }
    if (kind === 'news') {
      for (var n = 0; n < 4; n++) { var k = el('div', 'cv-sk'); k.setAttribute('aria-hidden', 'true'); k.innerHTML = '<i></i><div><em></em><em></em><em></em></div>'; box.appendChild(k); }
      return;
    }
    var w = el('div', 'cv-skl cv-skl-' + kind); w.setAttribute('role', 'status');
    w.appendChild(el('span', 'sr-only', o.label || 'Loading\u2026'));
    var add = function (cls) { var s = el('span', cls); s.setAttribute('aria-hidden', 'true'); w.appendChild(s); };
    if (kind === 'chart') { add('sk-b sk-chart'); }
    else if (kind === 'card') { add('sk-l sk-w40'); add('sk-l sk-big'); add('sk-l sk-w70'); add('sk-b sk-spark'); }
    else { add('sk-l sk-w90'); add('sk-l sk-w70'); add('sk-l sk-w40'); }
    box.appendChild(w);
  };

  CV.fail = function (box, o) {
    o = o || {};
    if (CV._rt && Date.now() - CV._rt < 700) {   /* a retry that fails instantly would just flicker */
      var wait = 700 - (Date.now() - CV._rt); setTimeout(function () { CV.fail(box, o); }, wait); return;
    }
    var old = box.querySelector('.cv-fail');
    if (old && !old.classList.contains('trying')) return;   /* already showing: a background refresh must not reset it */
    var off = navigator.onLine === false;
    var card = el('div', 'cv-fail'); card.setAttribute('role', 'status');
    var ic = el('span', 'cv-fail-ic'); ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = off ? ICON_OFF : ICON_WAIT; card.appendChild(ic);
    var tx = el('div', 'cv-fail-tx');
    tx.appendChild(el('b', '', off ? 'You\u2019re offline' : 'Couldn\u2019t load ' + (o.what || 'this')));
    tx.appendChild(el('p', '', off ? 'Reconnect and we\u2019ll try again for you. Anything saved on this device still works.' : (o.text || 'The data providers aren\u2019t answering right now. This usually clears up within a minute.')));
    card.appendChild(tx);
    var btn = null;
    if (o.retry) {
      btn = el('button', 'cv-retry', 'Try again'); btn.type = 'button';
      btn.addEventListener('click', function () {
        if (card.classList.contains('trying')) return;
        card.classList.add('trying'); btn.disabled = true; btn.textContent = 'Trying\u2026'; CV._refocus = box; CV._rt = Date.now();
        o.retry();
        setTimeout(function () { if (card.isConnected && card.classList.contains('trying')) { card.classList.remove('trying'); btn.disabled = false; btn.textContent = 'Try again'; } }, 8000);
      });
      card.appendChild(btn);
      var auto = function () { removeEventListener('online', auto); if (card.isConnected && !card.classList.contains('trying')) btn.click(); };
      addEventListener('online', auto);
    }
    if (o.row) {
      box.textContent = ''; var tr = el('tr'), td = el('td'); td.colSpan = o.cols || 6; td.appendChild(card); tr.appendChild(td); box.appendChild(tr);
      box.removeAttribute('aria-busy');
    } else { box.textContent = ''; box.appendChild(card); }
    if (btn && CV._refocus === box) { CV._refocus = null; setTimeout(function () { try { btn.focus(); } catch (e) {} }, 0); }
  };

  CV.failNote = function (node, text, retry) {
    node.textContent = text + ' ';
    var b = el('button', 'cv-retry-link', 'Try again'); b.type = 'button';
    b.addEventListener('click', function () { b.disabled = true; b.textContent = 'Trying\u2026'; retry(); });
    node.appendChild(b);
    var auto = function () { removeEventListener('online', auto); if (b.isConnected && !b.disabled) b.click(); };
    addEventListener('online', auto);
  };
})();
