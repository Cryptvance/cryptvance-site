(function(){
var b=document.getElementById('menu-btn'),m=document.getElementById('menu'),root=document.documentElement;
if(!b||!m)return;
var open=false,tm=0,red=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)');
var sc=document.createElement('div');sc.className='menu-scrim';sc.setAttribute('aria-hidden','true');document.body.appendChild(sc);
var hd=document.querySelector('.nav');
function hh(){if(hd)root.style.setProperty('--nav-h',hd.offsetHeight+'px')}
function set(o){
 open=!!o;hh();clearTimeout(tm);
 root.classList.toggle('menu-open',open&&window.innerWidth<720);
 b.setAttribute('aria-expanded',open?'true':'false');b.setAttribute('aria-label',open?'Close menu':'Open menu');
 if(open){m.hidden=false;void m.offsetWidth;m.classList.add('is-open');sc.classList.add('on')}
 else{m.classList.remove('is-open');sc.classList.remove('on');
  if(red&&red.matches)m.hidden=true;else tm=setTimeout(function(){if(!open)m.hidden=true},280)}
}
b.addEventListener('click',function(e){e.stopPropagation();set(!open)});
sc.addEventListener('click',function(){set(false)});
window.addEventListener('resize',function(){if(open){hh();root.classList.toggle('menu-open',window.innerWidth<720)}});
hh();
document.addEventListener('click',function(e){if(open&&!m.contains(e.target)&&!b.contains(e.target))set(false)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&open){set(false);b.focus()}});
m.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('a'))set(false)});
/* header gets a soft shadow once the page is scrolled */
if(hd){var tick=false,sy=function(){tick=false;hd.classList.toggle('scrolled',window.scrollY>6)};window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(sy)}},{passive:true});sy()}
})();
/* cv-slash: press / to jump to search */
document.addEventListener('keydown',function(e){if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey)return;var t=e.target,n=t&&t.tagName;if(n==='INPUT'||n==='TEXTAREA'||n==='SELECT'||(t&&t.isContentEditable))return;e.preventDefault();var i=document.querySelector('input[type=search],input[name=q],#q');if(i){i.focus()}else{location.href='/search.html'}});

/* v96: back-to-top button */
(function(){try{var b=document.createElement('button');b.type='button';b.className='cv-top';b.setAttribute('aria-label','Back to top');b.textContent='\u2191';
b.onclick=function(){window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};document.body.appendChild(b);
var t=false,f=function(){t=false;b.classList.toggle('on',window.scrollY>700)};window.addEventListener('scroll',function(){if(!t){t=true;requestAnimationFrame(f)}},{passive:true});f()}catch(e){}})();

/* v111: bottom tab bar on phones (CSS shows it below 720px only). Home, Markets, News, Facts, Learn. */
(function(){try{
if(document.querySelector('.tabbar'))return;
var s=location.pathname.replace(/\.html$/,'').split('/')[1]||'';if(s==='index')s='';
var LEARN={guides:1,course:1,quizzes:1,glossary:1,g:1};
var T=[['home','/','Home','<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
['markets','/markets.html','Markets','<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>'],
['news','/news.html','News','<path d="M5 4h11a1 1 0 0 1 1 1v14H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M7.5 8h6M7.5 12h6M7.5 16h3"/>'],
['facts','/facts.html','Facts','<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>'],
['learn','/guides.html','Learn','<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H12v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H12v15h6.5a1.5 1.5 0 0 1 1.5 1.5z"/>']];
var cur=s===''?'home':LEARN[s]?'learn':(s==='markets'||s==='news'||s==='facts')?s:'';
var n=document.createElement('nav');n.className='tabbar';n.setAttribute('aria-label','Quick navigation');
n.innerHTML=T.map(function(t){return '<a href="'+t[1]+'"'+(t[0]===cur?' aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+t[3]+'</svg><span>'+t[2]+'</span></a>'}).join('');
document.body.appendChild(n);document.documentElement.classList.add('has-tabbar');
/* v133: sliding indicator. Pages are full reloads, so the previous tab is remembered and the bar slides from it to the new one on load. */
var idx=['home','markets','news','facts','learn'].indexOf(cur),prev=-1,html=document.documentElement;
try{var ps=sessionStorage.getItem('cv:tb');if(ps!==null&&ps!=='')prev=+ps}catch(e){}
var ind=document.createElement('i');ind.className='tb-ind';ind.setAttribute('aria-hidden','true');n.insertBefore(ind,n.firstChild);
function place(i,g){ind.className='tb-ind'+(i>-1?' tb-i'+i:' tb-off')+(g?' tb-go':'')}
ind.addEventListener('animationend',function(){ind.classList.remove('tb-go')});
var reduce=false;try{reduce=matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){}
if(!reduce&&prev>-1&&idx>-1&&prev!==idx){ind.classList.add('tb-noanim');place(prev);void ind.offsetWidth;ind.classList.remove('tb-noanim');requestAnimationFrame(function(){requestAnimationFrame(function(){place(idx,1)})})}else place(idx);
try{sessionStorage.setItem('cv:tb',String(idx))}catch(e){}
n.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a');if(!a)return;var i=[].indexOf.call(n.querySelectorAll('a'),a);if(i>-1){place(i,1);try{if(!reduce&&navigator.vibrate)navigator.vibrate(8)}catch(e){}try{sessionStorage.setItem('cv:tb',String(i))}catch(e){}}});
/* hide on scroll down, back on scroll up (always back near the top, at the very bottom, or when a tab has focus) */
var ly=window.scrollY,tk=false,hid=false;
function setHid(v){if(v===hid)return;hid=v;html.classList.toggle('tb-hidden',v)}
function upd(){tk=false;var y=window.scrollY,dy=y-ly,max=html.scrollHeight-window.innerHeight;
if(y<80||y>max-40)setHid(false);else if(dy>10&&y>160&&!n.contains(document.activeElement))setHid(true);else if(dy<-6)setHid(false);
if(Math.abs(dy)>6)ly=y}
window.addEventListener('scroll',function(){if(!tk){tk=true;requestAnimationFrame(upd)}},{passive:true});
n.addEventListener('focusin',function(){setHid(false)});
window.addEventListener('pageshow',function(ev){if(ev.persisted){setHid(false);place(idx)}});
}catch(e){}})();

/* v143: desktop dropdowns ("Learn", "Stay safe"). The CSS only shows .dnav from 900px up; phones keep the hamburger.
   Without JS the panels still open on hover and keyboard focus (.dnav:not(.js)). With JS they follow .open:
   hover on a mouse, click or Enter/Space on touch and keyboard, Esc to close, arrow keys inside a panel. */
(function(){try{
var nav=document.querySelector('.dnav');if(!nav)return;
var dds=[].slice.call(nav.querySelectorAll('.dd'));if(!dds.length)return;
nav.classList.add('js');
var canHover=window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches,timers=new WeakMap();
function btn(d){return d.querySelector('.dd-b')}
function links(d){return [].slice.call(d.querySelectorAll('.dd-p a'))}
function set(d,o){clearTimeout(timers.get(d));d.classList.toggle('open',o);btn(d).setAttribute('aria-expanded',o?'true':'false')}
function closeAll(except){dds.forEach(function(d){if(d!==except)set(d,false)})}
dds.forEach(function(d){
 var b=btn(d);
 b.addEventListener('click',function(e){e.stopPropagation();var o=!d.classList.contains('open');closeAll(d);set(d,o)});
 b.addEventListener('keydown',function(e){
  if(e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();closeAll(d);set(d,true);var l=links(d)[0];if(l)l.focus()}
 });
 d.addEventListener('keydown',function(e){
  var l=links(d),i=l.indexOf(document.activeElement);
  if(e.key==='Escape'&&d.classList.contains('open')){set(d,false);b.focus();e.stopPropagation()}
  else if(i>-1&&e.key==='ArrowDown'){e.preventDefault();l[(i+1)%l.length].focus()}
  else if(i>-1&&e.key==='ArrowUp'){e.preventDefault();if(i===0)b.focus();else l[i-1].focus()}
  else if(i>-1&&e.key==='Home'){e.preventDefault();l[0].focus()}
  else if(i>-1&&e.key==='End'){e.preventDefault();l[l.length-1].focus()}
 });
 d.addEventListener('focusout',function(e){if(!d.contains(e.relatedTarget))set(d,false)});
 if(canHover){
  d.addEventListener('mouseenter',function(){clearTimeout(timers.get(d));closeAll(d);set(d,true)});
  d.addEventListener('mouseleave',function(){timers.set(d,setTimeout(function(){set(d,false)},180))});
 }
});
document.addEventListener('click',function(e){if(!nav.contains(e.target))closeAll()});
window.addEventListener('resize',function(){if(window.innerWidth<900)closeAll()});
}catch(e){}})();
