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
