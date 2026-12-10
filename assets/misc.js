(function(){
[].forEach.call(document.querySelectorAll('[data-copy]'),function(b){b.addEventListener('click',function(){
var t=b.getAttribute('data-copy'),old=b.textContent;try{window.umami&&window.umami.track('tip_copy',{coin:t.indexOf('bc1')===0?'btc':'sol'})}catch(e){}
function ok(){b.textContent='Copied';setTimeout(function(){b.textContent=old},1800)}
function fb(){var a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){}a.remove()}
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,fb)}else{fb()}})});
[].forEach.call(document.querySelectorAll('[data-wallet]'),function(a){a.addEventListener('click',function(){try{window.umami&&window.umami.track('tip_wallet',{coin:a.getAttribute('data-wallet')})}catch(e){}})});
})();
[].forEach.call(document.querySelectorAll("[data-reload]"),function(b){b.addEventListener("click",function(){location.reload()})});
