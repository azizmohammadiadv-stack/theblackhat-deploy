// Existing content and event logic retained. Added state is page-local only.
(()=>{
 'use strict';const body=document.body;if(!body.dataset.g2)return;
 const media=matchMedia('(prefers-reduced-motion:reduce)'),running=new Set(),logs=[];
 const log=()=>{};
 const reduced=()=>media.matches||body.classList.contains('motion-off')||body.dataset.gReduced==='true';
 const animate=(node,id,duration=200)=>{if(!node||reduced())return;const a=node.animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration,easing:'ease-out'});running.add(a);a.onfinish=a.oncancel=()=>running.delete(a);log('response',{id,duration})};
 function sync(){if(reduced()){running.forEach(a=>a.cancel());running.clear()}const pause=document.querySelector('.g2-motion-pause');if(pause){pause.hidden=false;pause.disabled=media.matches;pause.setAttribute('aria-pressed',String(reduced()));pause.textContent=reduced()?'▶':'Ⅱ';pause.setAttribute('aria-label',reduced()?'فعال کردن حرکت‌ها':'توقف حرکت‌ها')}body.dataset.g2Reduced=String(reduced())}
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['class','data-g-reduced']});media.addEventListener('change',sync);sync();
 const footerToggle=document.querySelector('#motion-toggle'),pause=document.querySelector('.g2-motion-pause');
 pause?.addEventListener('click',()=>footerToggle?.click());
 // Let the existing motion module finish synchronising its reduced flag first.
 footerToggle?.addEventListener('click',()=>queueMicrotask(()=>{sync();if(!reduced()&&body.dataset.gSample==='M01')window.BHSteamResume?.();log('global-motion',{off:reduced()})}));
 // M05: a single card responds; drawings never move and copy never disappears.
 const cards=[...document.querySelectorAll('.team-grid>.role-card')];
 const activate=card=>cards.forEach(c=>c.dataset.g2Active=String(c===card));
 cards.forEach((card,i)=>{if(card.tagName!=='A')card.tabIndex=0;card.addEventListener('pointerenter',()=>activate(card));card.addEventListener('focusin',()=>{activate(card);log('role-focus',{index:i})});card.addEventListener('click',()=>activate(card))});
 // M08: retain original shuffle/no-repeat bank and add only the brief response.
 document.querySelector('#next-prompt')?.addEventListener('click',()=>{animate(document.querySelector('#creative-prompt'),'M08',200);log('creative-prompt',{text:document.querySelector('#creative-prompt').textContent})});
 // M17: no changes to private selection order, reply text, reset or storage.
 document.querySelectorAll('[data-sin]').forEach((choice,i)=>choice.addEventListener('change',()=>{animate(document.querySelector('#latest-reply'),'M17',180);const team=document.querySelector('#all-characters-slot');if(team&&!team.hidden)animate(team,'M17-team',200);log('confession-choice',{index:i,selected:choice.checked,count:document.querySelectorAll('[data-sin]:checked').length})}));
 document.querySelector('#reset-confession')?.addEventListener('click',()=>log('confession-reset'));
 // M19: existing one-frame story selection, no simultaneous images.
 document.querySelectorAll('button[data-story]').forEach(b=>b.addEventListener('click',()=>{const image=document.querySelector('#story-image');animate(document.querySelector('#story-text'),'M19',200);if(image?.complete)animate(image,'M19-image',200);else image?.addEventListener('load',()=>animate(image,'M19-image',200),{once:true});log('story',{index:b.dataset.story})}));
 // M21: backward/forward reading of actually seen prompts; original shuffle remains.
 const prompt=document.querySelector('#writers-prompt'),next=document.querySelector('#next-writers-prompt');
 if(prompt&&next){
  let history=[prompt.textContent],at=0,replay=false;
  const controls=document.createElement('div');controls.className='g2-controls';
  const previous=document.createElement('button');previous.type='button';previous.textContent='قبلی';previous.disabled=true;
  const status=document.createElement('span');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  next.before(controls);controls.append(previous,next,status);
  const state=()=>{previous.disabled=at===0;status.textContent=(at+1)+' / '+history.length;void 0};
  const show=()=>{replay=true;prompt.textContent=history[at];state();animate(prompt,'M21',400);log('notebook-page',{at,count:history.length});queueMicrotask(()=>replay=false)};
  previous.addEventListener('click',()=>{if(at){at--;show()}});
  next.addEventListener('click',e=>{if(at<history.length-1){e.stopImmediatePropagation();e.preventDefault();at++;show()}},{capture:true});
  new MutationObserver(()=>{if(replay)return;const value=prompt.textContent;if(value!==history[at]){history.push(value);at=history.length-1;state();animate(prompt,'M21',400);log('notebook-page',{at,count:history.length})}}).observe(prompt,{childList:true,subtree:true,characterData:true});
  controls.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();(document.documentElement.dir==='ltr'?next:previous).click()}if(e.key==='ArrowLeft'){e.preventDefault();(document.documentElement.dir==='ltr'?previous:next).click()}});state();
 }
 // M22/M27: choose existing HTML terms/pieces, never cut the approved PNGs.
 function choiceGrid(selector,id){const grid=document.querySelector(selector);if(!grid)return;const rows=[...grid.children];rows.forEach((row,i)=>{const h=row.querySelector('h3');if(!h)return;const b=document.createElement('button');b.type='button';b.className='g2-choice-heading';b.textContent=h.textContent;b.setAttribute('aria-pressed','false');h.replaceChildren(b);b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';if(id==='M27')rows.forEach(r=>{r.dataset.g2Active='false';r.querySelector('button').setAttribute('aria-pressed','false')});b.setAttribute('aria-pressed',String(on));row.dataset.g2Active=String(on);animate(row.querySelector('p'),id,180);log('term-selection',{id,index:i,selected:on})})})}
 choiceGrid('.ingredients','M22');choiceGrid('#puzzle .puzzle-grid','M27');
 if(location.pathname.endsWith('/workshop-cooking-words.html')){
  const p=[...document.querySelectorAll('#syllabus p')].find(p=>p.textContent.startsWith(window.BHLocale?.ingredientPrefix()||'مواد اولیهٔ استعاری:'));
  if(p){const original=window.BHLocale?.ingredientSource()||p.textContent,terms=window.BHLocale?.ingredientTerms()||['لوبیا','سبزیجات','پیاز','ادویه','لیموعمانی','گوشت','دستور پخت'];let cursor=0;p.replaceChildren();terms.forEach((term,i)=>{const at=original.indexOf(term,cursor);p.append(document.createTextNode(original.slice(cursor,at)));const b=document.createElement('button');b.type='button';b.className='g2-inline-ingredient';b.textContent=term;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));animate(b,'M22',180);log('term-selection',{id:'M22',index:i,selected:on})});p.append(b);cursor=at+term.length});p.append(document.createTextNode(original.slice(cursor)))}
 }
 // M25: existing drawers/filter stay authoritative. Native disclosures remain native.
 document.querySelectorAll('.e-drawer').forEach(d=>d.addEventListener('toggle',()=>{d.querySelector('summary')?.setAttribute('aria-expanded',String(d.open));if(d.open)animate(d.querySelector('.e-case-grid'),'M25',260);log('drawer',{id:d.id,open:d.open})}));
 document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>log('evidence-filter',{filter:b.dataset.filter})));
 // M29: flat door unchanged. Only the already approved contact action responds.
 document.querySelectorAll('.contact-page #start a.button,.contact-page .r-contact-channel').forEach(a=>{a.classList.add('g2-contact-cta');a.addEventListener('focus',()=>log('contact-focus',{href:a.getAttribute('href')}))});
 // Writers-only repair: the legacy question was inserted inside the visible
 // section, displacing closing by its own height. Keep the exact existing
 // question/portrait, but mount below view before revealing it in normal flow.
 if(body.classList.contains('writers-page')&&body.dataset.socrates){
  const key='bh08g-socrates-dismissed';let dismissed=false;try{dismissed=sessionStorage.getItem(key)==='1'}catch{}
  let placed=false,shown=false,observer=null;
  const q=document.createElement('aside');q.className='phase-socrates g2-socrates-awaiting';q.setAttribute('aria-label','یک سؤال از سقراط');q.setAttribute('aria-hidden','true');
  const portrait=document.createElement('img');portrait.className='locked-socrates';portrait.src='/assets/media/516bad3b4bc1d9a5f1b5.png';portrait.alt='سقراط کلاه‌مشکی';portrait.width=185;portrait.height=270;
  const label=document.createElement('small');label.textContent='سقراط می‌پرسد';
  const text=document.createElement('p');text.textContent=body.dataset.socrates;
  const close=document.createElement('button');close.type='button';close.textContent='فعلاً همین سؤال کافیه — بستن';q.append(portrait,label,text,close);
  const dismiss=()=>{dismissed=true;q.remove();observer?.disconnect();try{sessionStorage.setItem(key,'1')}catch{};log('writers-socrates-dismiss')};
  close.addEventListener('click',dismiss);q.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss()}});
  const maybe=()=>{if(placed||dismissed||document.hidden)return;const distance=document.documentElement.scrollHeight-innerHeight;if(distance<=0||scrollY/distance<.3||document.activeElement?.closest('input,textarea,select,button,#contact'))return;
   const safe=[...document.querySelectorAll('main>.section')].find(s=>!['start','contact','closing','ideas'].includes(s.id)&&s.getBoundingClientRect().bottom>innerHeight+36);if(!safe)return;
   safe.querySelector('.wrap').append(q);placed=true;log('writers-socrates-mounted',{parent:safe.id,below_viewport:true});observer=new IntersectionObserver(entries=>{if(!shown&&entries[0].isIntersecting){shown=true;q.classList.remove('g2-socrates-awaiting');q.removeAttribute('aria-hidden');animate(q,'M09-writers',450);log('writers-socrates-shown',{parent:safe.id});observer.disconnect()}},{threshold:.15});observer.observe(q)};
  addEventListener('scroll',maybe,{passive:true});addEventListener('focusout',maybe);addEventListener('pagehide',()=>observer?.disconnect(),{once:true});
 }
 log('ready',{scope:'08G.2',new_source_images:0});
})();