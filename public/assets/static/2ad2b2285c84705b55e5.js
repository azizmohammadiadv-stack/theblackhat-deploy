// Kitchen-only behavior. No scripts or source of locked pages are modified.
document.body.classList.add('js');
const header=document.querySelector('.header'),menu=document.querySelector('#menu-toggle');
function closeMenu(focus=false){header.classList.remove('menu-open');menu.setAttribute('aria-expanded','false');if(focus)menu.focus()}
menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',String(header.classList.toggle('menu-open'))));
document.querySelectorAll('#navigation a').forEach(a=>a.addEventListener('click',()=>closeMenu()));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('menu-open'))closeMenu(true)});
matchMedia('(min-width:801px)').addEventListener('change',()=>closeMenu());
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),motion=document.querySelector('#motion-toggle');let paused=false;
function updateMotion(){motion.disabled=reduced.matches;motion.setAttribute('aria-pressed',String(paused||reduced.matches));motion.textContent=reduced.matches?'کاهش حرکت سیستم فعال است':paused?'فعال کردن حرکت‌ها':'توقف حرکت‌ها';document.body.classList.toggle('motion-off',paused||reduced.matches)}
motion.addEventListener('click',()=>{paused=!paused;updateMotion()});reduced.addEventListener('change',updateMotion);updateMotion();
const groups=[...document.querySelectorAll('.k-case-group')];
groups.forEach(g=>g.addEventListener('toggle',()=>{if(g.open)groups.forEach(other=>{if(other!==g)other.open=false})}));
function openLinkedCase(){const target=document.getElementById(location.hash.slice(1));const group=target?.closest('.k-case-group');if(group){group.open=true;requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))}}
addEventListener('hashchange',openLinkedCase);openLinkedCase();
const topic=document.querySelector('#k-topic'),email=document.querySelector('#email-link');
function updateEmail(){if(email)email.href=''+encodeURIComponent('THE BLACK HAT | '+topic.value)}
document.querySelectorAll('[data-topic]').forEach(a=>a.addEventListener('click',()=>{topic.value=a.dataset.topic;updateEmail()}));topic.addEventListener('change',updateEmail);updateEmail();
