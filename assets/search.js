(function(){var q=document.getElementById("q"),res=document.getElementById("res"),msg=document.getElementById("msg"),data=null;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function load(){return data?Promise.resolve(data):fetch("/assets/search-index.json?v=ef5cc4b7").then(function(r){return r.json()}).then(function(d){data=d;return d})}
function run(){var t=q.value.trim().toLowerCase();res.innerHTML="";
if(t.length<2){msg.textContent="Type at least 2 letters.";return}
var w=t.split(/\s+/);
load().then(function(d){var out=[];
d.forEach(function(p){var ti=p.t.toLowerCase(),de=p.d.toLowerCase(),tx=p.x.toLowerCase(),s=0,ok=true;
w.forEach(function(x){var a=0;if(ti.indexOf(x)>-1)a+=10;if(de.indexOf(x)>-1)a+=4;if(tx.indexOf(x)>-1)a+=1;if(!a)ok=false;s+=a});
if(ok)out.push([s,p])});
out.sort(function(a,b){return b[0]-a[0]});
out=out.slice(0,24);
msg.textContent=out.length?out.length+" result"+(out.length>1?"s":""):"No results. Try a different word.";
res.innerHTML=out.map(function(o){var p=o[1];return'<a class="tile" href="'+esc(p.u)+'"><b>'+esc(p.t)+'</b><p>'+esc(p.d)+'</p></a>'}).join("")
}).catch(function(){if(window.CV&&CV.failNote)CV.failNote(msg,"Search is unavailable right now.",run);else msg.textContent="Search is unavailable right now."})}
q.addEventListener("input",run);
var pre=new URLSearchParams(location.search).get("q");if(pre){q.value=pre;run()}
})();
