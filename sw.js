// Cryptvance service worker.
// V = small app shell, rebuilt each release (just the offline page and what it needs).
// RT = runtime cache that survives releases: every page and asset a visitor opens is kept for offline use.
var V='cv-a884d3f5',RT='cv-rt',
S=["/offline.html", "/assets/bundle-26884229.css", "/assets/footer.css", "/assets/theme.js", "/assets/nav.js", "/assets/nav-desktop.css", "/assets/pwa.js", "/assets/tips.js", "/assets/engage.js", "/assets/misc.js", "/assets/logo-dark.png", "/assets/logo-light.png", "/assets/logo-mark-156.png", "/assets/fonts/orbitron-700.woff2", "/assets/fonts/inter-500.woff2", "/assets/fonts/inter-700.woff2", "/manifest.webmanifest"],
B=["bundle-261ddbea.css", "bundle-26884229.css", "bundle-62b354f3.css", "bundle-63e60225.css", "bundle-6cbc78dc.css", "bundle-b622cb63.css", "bundle-b69650e8.css", "bundle-cadf7b35.css", "bundle-f910bbc9.css"];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return Promise.all(S.map(function(u){return c.add(u).catch(function(){})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==V&&x!==RT}).map(function(x){return caches.delete(x)}))}).then(function(){return caches.open(RT)}).then(function(c){return c.keys().then(function(rs){return Promise.all(rs.filter(function(r){var m=/\/(bundle-[0-9a-f]{8}\.css)$/.exec(new URL(r.url).pathname);return m&&B.indexOf(m[1])<0}).map(function(r){return c.delete(r)}))})}).then(function(){return self.clients.claim()}))});
// Entries are stored without the query string, so a new ?v= number never piles up copies.
function key(r){var u=new URL(r.url);return u.origin+u.pathname}
function put(r,n){if(n&&n.ok&&n.type==='basic'&&!n.redirected){var cp=n.clone();caches.open(RT).then(function(c){c.put(key(r),cp)}).catch(function(){})}return n}
self.addEventListener('fetch',function(e){var r=e.request,u=new URL(r.url);
if(r.method!=='GET'||u.origin!==location.origin||u.pathname==='/sw.js'||u.pathname.indexOf('/api/')===0)return;
if(r.mode==='navigate'){
var story=u.pathname.indexOf('/news/')===0;
var back=function(){return caches.match(r,{ignoreSearch:true}).then(function(m){return m||caches.match(story?'/news.html':(u.pathname==='/'?'/index.html':u.pathname+'.html'))}).then(function(m){return m||caches.match('/offline.html')})};
var net=fetch(r).then(function(n){return story?n:put(r,n)});
e.respondWith(Promise.race([net,new Promise(function(ok){setTimeout(function(){ok(null)},4000)})]).then(function(n){return n||back().then(function(m){return m||net})}).catch(back));return}
// Hashed stylesheets and the fonts never change under the same name: cache first, no network after the first visit.
if(/\/assets\/bundle-[0-9a-f]{8}\.css$/.test(u.pathname)||u.pathname.indexOf('/assets/fonts/')===0){e.respondWith(caches.match(r,{ignoreSearch:true}).then(function(m){return m||fetch(r).then(function(n){return put(r,n)})}));return}
if(/\.(js|css|json)$/.test(u.pathname)){e.respondWith(Promise.race([fetch(r).then(function(n){return put(r,n)}),new Promise(function(ok){setTimeout(function(){ok(null)},3000)})]).then(function(n){return n||caches.match(r,{ignoreSearch:true}).then(function(m){return m||fetch(r)})}).catch(function(){return caches.match(r,{ignoreSearch:true}).then(function(m){return m||Response.error()})}));return}
e.respondWith(caches.match(r,{ignoreSearch:true}).then(function(m){var f=fetch(r).then(function(n){return put(r,n)}).catch(function(){return m||Response.error()});return m||f}))});
