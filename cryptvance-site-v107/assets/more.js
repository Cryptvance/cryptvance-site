(function(){
var C=window.CV;if(!C)return;
var $=C.$,P={},p=document.body.dataset.p;

P.contact=function(){
var f=$('ct-f'),s=$('ct-s'),b=$('ct-b'),q=new URLSearchParams(location.search);
if(q.get('topic')==='scam')$('ct-t').value='Scam report';
if(q.get('sent'))s.textContent='Thanks, we got your message.';
f.addEventListener('submit',function(e){e.preventDefault();
if(!$('ct-m').value.trim()){s.textContent='Please write a message.';return}
if(f.elements['bot-field']&&f.elements['bot-field'].value){f.reset();s.textContent='Thanks, we got your message.';return}
b.disabled=true;s.textContent='Sending…';
fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(f)).toString()}).then(function(r){if(!r.ok)throw new Error('x');f.reset();s.textContent='Thanks, we got your message. If you left an email we may reply.';b.disabled=false}).catch(function(){s.textContent='Could not send. Try again, or message @Cryptvance on X.';b.disabled=false})})};

if(P[p])P[p]();
})();
