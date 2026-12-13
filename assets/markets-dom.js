var CV=window.CV,$=CV.$,usd=CV.usd,pct=CV.pct,el=CV.el,cc=CV.cc,rows=CV.rows,API=CV.API;
function dm(){var R=$('dm-r');if(R&&!R.firstChild)CV.skel(R,'lines');
CV.G(API+'global',55000,function(d){return d.data}).then(function(r){var d=r.data,b=d.market_cap_percentage.btc,e=d.market_cap_percentage.eth,o=Math.max(0,100-b-e),B=$('dm-b'),L=$('dm-l');B.textContent='';L.textContent='';
[['Bitcoin',b,'#f7931a'],['Ethereum',e,'#8c9bd6'],['Everything else',o,'#2de2c4']].forEach(function(a){var s=el('i');s.style.width=a[1]+'%';s.style.background=a[2];B.appendChild(s);var x=el('span');x.appendChild(document.createTextNode(a[0]+' '));x.appendChild(el('b',0,a[1].toFixed(1)+'%'));L.appendChild(x)});
var c=d.market_cap_change_percentage_24h_usd;rows('dm-r',[['Total crypto market value',usd(d.total_market_cap.usd/1e9)+'B'],['Change in 24h',pct(c,1),cc(c)]])}).catch(function(){CV.fail($('dm-r'),{what:'market dominance',retry:function(){CV.skel($('dm-r'),'lines');dm()}})})}
dm();
