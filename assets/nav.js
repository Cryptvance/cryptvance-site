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
