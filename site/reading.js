(()=>{'use strict';const menu=document.querySelector('.contents-menu');if(!menu)return;const media=matchMedia('(min-width:1201px)'),trigger=menu.querySelector('summary'),links=[...menu.querySelectorAll('a')],sections=links.map(a=>document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);let queued=false;
function layout(){menu.open=media.matches;trigger.tabIndex=media.matches?-1:0;update();}
function update(){queued=false;let current=sections[0];for(const section of sections){if(section.getBoundingClientRect().top<=100)current=section;else break;}if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-4)current=sections.at(-1);for(const a of links){if(current&&a.hash==='#'+current.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}}
function queue(){if(!queued){queued=true;requestAnimationFrame(update);}}
menu.addEventListener('click',e=>{const link=e.target.closest('a');if(link&&!media.matches){menu.open=false;const target=document.getElementById(decodeURIComponent(link.hash.slice(1)));if(target){target.tabIndex=-1;target.focus({preventScroll:true});}}});
menu.addEventListener('keydown',e=>{if(e.key==='Escape'&&!media.matches&&menu.open){menu.open=false;trigger.focus();}});
menu.addEventListener('toggle',()=>{if(media.matches&&!menu.open)menu.open=true;});
window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',queue,{passive:true});window.addEventListener('hashchange',queue);window.addEventListener('pageshow',layout);media.addEventListener('change',layout);layout();})();
// Reading tools. The buttons are in the page; site.css shows them only once theme.js has run, so without scripts none shows.
// Wrap switches the output block after it between scrolling and wrapped lines (the text is unchanged). Expand all opens or
// closes every collapsed output block. Copy link copies the canonical URL, or, when the clipboard is unavailable or refused, says so in the
// status line and shows the URL as selectable text. For printing every output block opens, then each returns to how the reader left it.
(()=>{'use strict';const blocks=[...document.querySelectorAll('details.more')],all=document.querySelector('.expand-all'),copy=document.querySelector('.copy-link'),canonical=document.querySelector('link[rel=canonical]');
for(const button of document.querySelectorAll('.wrap-toggle'))button.addEventListener('click',()=>{const on=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(on));button.nextElementSibling.classList.toggle('wrapped',on);});
function label(){all.textContent=blocks.every(d=>d.open)?'Collapse all':'Expand all';}
if(all&&blocks.length){all.addEventListener('click',()=>{const open=!blocks.every(d=>d.open);for(const d of blocks)d.open=open;label();});for(const d of blocks)d.addEventListener('toggle',label);}
if(copy&&canonical){const status=document.querySelector('.tool-status'),url=document.querySelector('.tool-url');copy.addEventListener('click',async()=>{status.textContent='';try{await navigator.clipboard.writeText(canonical.href);status.textContent='Link copied';}catch{status.textContent='Could not copy the link. The address is shown to copy by hand.';url.textContent=canonical.href;url.hidden=false;getSelection().selectAllChildren(url);}});}
let saved=null;addEventListener('beforeprint',()=>{saved=blocks.map(d=>d.open);for(const d of blocks)d.open=true;});addEventListener('afterprint',()=>{if(saved)blocks.forEach((d,i)=>{d.open=saved[i];});saved=null;});})();
