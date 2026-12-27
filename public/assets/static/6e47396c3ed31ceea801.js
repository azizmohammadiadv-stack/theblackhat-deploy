// Detective Office only. Shared homepage scripts stay frozen by HOME DESIGN LOCK.
const header=document.querySelector('.header'),menu=document.querySelector('#menu-toggle');
function closeMenu(focus=false){header.classList.remove('menu-open');menu.setAttribute('aria-expanded','false');if(focus)menu.focus()}
menu.addEventListener('click',()=>{const open=header.classList.toggle('menu-open');menu.setAttribute('aria-expanded',String(open))});
document.querySelectorAll('#navigation a').forEach(a=>a.addEventListener('click',()=>closeMenu()));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('menu-open'))closeMenu(true)});
matchMedia('(min-width:801px)').addEventListener('change',()=>closeMenu());

const reduced=matchMedia('(prefers-reduced-motion: reduce)'),motionButton=document.querySelector('#motion-toggle');let paused=false;
function motionState(){document.body.classList.toggle('motion-off',paused||reduced.matches);motionButton.setAttribute('aria-pressed',String(paused||reduced.matches));motionButton.textContent=reduced.matches?'کاهش حرکت سیستم فعال است':paused?'فعال کردن حرکت‌ها':'توقف حرکت‌ها';motionButton.disabled=reduced.matches}
motionButton.addEventListener('click',()=>{paused=!paused;motionState()});reduced.addEventListener('change',motionState);motionState();

const compact=matchMedia('(max-width:800px)'),groups=[...document.querySelectorAll('.case-group')];
function drawerState(){groups.forEach(g=>g.querySelector('button').setAttribute('aria-expanded',String(!compact.matches||g.classList.contains('is-open'))))}
document.body.classList.add('disclosures-ready');
groups.forEach(g=>g.querySelector('button').addEventListener('click',()=>{const opening=!g.classList.contains('is-open');groups.forEach(other=>other.classList.remove('is-open'));g.classList.toggle('is-open',opening);drawerState()}));
function openLinkedCase(){const id=location.hash.slice(1),target=document.getElementById(id);if(!target?.classList.contains('office-case'))return;const group=target.closest('.case-group');groups.forEach(g=>g.classList.toggle('is-open',g===group));drawerState();requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}))}
compact.addEventListener('change',drawerState);drawerState();openLinkedCase();addEventListener('hashchange',openLinkedCase);

const email=document.querySelector('#email-link');
document.querySelectorAll('[data-topic]').forEach(a=>a.addEventListener('click',()=>{if(email)email.href=''+encodeURIComponent('THE BLACK HAT | '+a.dataset.topic)}));

// V4: one contextual question after ~30%, placed between sections, never over a CTA.
const socrates=document.querySelector('#socrates');let questionShown=false;
document.querySelector('#close-socrates').addEventListener('click',()=>{socrates.hidden=true});
function maybeSocrates(){
 if(questionShown||document.activeElement?.closest('#contact'))return;
 const total=document.documentElement.scrollHeight-innerHeight;if(total<=0||scrollY/total<.3)return;
 const safe=[...document.querySelectorAll('main>.section')].find(el=>{const r=el.getBoundingClientRect();return el.id!=='contact'&&r.bottom>140&&r.bottom<innerHeight-60});
 if(!safe)return;questionShown=true;safe.querySelector('.wrap').append(socrates);socrates.hidden=false;
}
addEventListener('scroll',maybeSocrates,{passive:true});
