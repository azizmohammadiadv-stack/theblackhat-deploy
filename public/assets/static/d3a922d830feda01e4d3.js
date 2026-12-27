// Isolated Phase03 behavior. No analytics, cookies or persistence.
document.body.classList.add('js');
const roomHeader=document.querySelector('.header'),roomMenu=document.querySelector('#menu-toggle');
function closeRoomMenu(focus=false){roomHeader.classList.remove('menu-open');roomMenu.setAttribute('aria-expanded','false');if(focus)roomMenu.focus()}
roomMenu.addEventListener('click',()=>roomMenu.setAttribute('aria-expanded',String(roomHeader.classList.toggle('menu-open'))));
document.querySelectorAll('#navigation a').forEach(a=>a.addEventListener('click',()=>closeRoomMenu()));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&roomHeader.classList.contains('menu-open'))closeRoomMenu(true)});
matchMedia('(min-width:801px)').addEventListener('change',()=>closeRoomMenu());
const roomReduced=matchMedia('(prefers-reduced-motion:reduce)'),roomMotion=document.querySelector('#motion-toggle');let roomPaused=false;
function setRoomMotion(){document.body.classList.toggle('motion-off',roomPaused||roomReduced.matches);roomMotion.disabled=roomReduced.matches;roomMotion.setAttribute('aria-pressed',String(roomPaused||roomReduced.matches));roomMotion.textContent=roomReduced.matches?'کاهش حرکت سیستم فعال است':roomPaused?'فعال کردن حرکت‌ها':'توقف حرکت‌ها'}
roomMotion.addEventListener('click',()=>{roomPaused=!roomPaused;setRoomMotion()});roomReduced.addEventListener('change',setRoomMotion);setRoomMotion();
const roomTopic=document.querySelector('#room-topic'),roomEmail=document.querySelector('#email-link');
if(roomTopic&&roomEmail){const update=()=>roomEmail.href=''+encodeURIComponent('THE BLACK HAT | '+roomTopic.value);document.querySelectorAll('[data-topic]').forEach(a=>a.addEventListener('click',()=>{roomTopic.value=a.dataset.topic;update()}));roomTopic.addEventListener('change',update);update()}
