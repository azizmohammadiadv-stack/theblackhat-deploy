// Limited08G preview: no analytics, requests, image manipulation, or global motion rollout.
(()=>{
 'use strict';
 const body=document.body,id=body.dataset.gSample;if(!id)return;
 const reviewMode=false;
 const reviewBar=document.querySelector('.g-review-bar');if(reviewBar)reviewBar.hidden=!reviewMode;
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const still=document.querySelector('.g-still-toggle'),mode=document.querySelector('.g-mode-status');
 let forcedStill=false;const logs=[];
 const log=()=>{};
 const isEn=()=>document.documentElement.lang==='en';
 const words={still:['نسخهٔ ثابت','Static preview'],back:['بازگشت به نمونهٔ موشن','Return to motion preview'],reduced:['کاهش حرکت فعال است','Reduced motion is active'],active:['نمونهٔ محدود موشن','Limited motion preview'],play:['نمایش بخار','Play steam'],stop:['توقف بخار','Stop steam'],running:['بخار — حداکثر ۶٫۵ ثانیه','Steam — maximum6.5seconds'],idle:['تصویر ثابت','Static image'],lit:['روشن','Lit'],dark:['تاریک','Dark'],on:['چراغ رو روشن کن','Turn the light on'],off:['چراغ رو خاموش کن','Turn the light off'],close:['بستن سؤال','Close question']};
 const text=key=>words[key][isEn()?1:0];
 const disabled=()=>forcedStill||media.matches||body.classList.contains('motion-off');
 let stopSteam=()=>{},refreshSteam=()=>{},setLight=()=>{},refreshLight=()=>{};
 const question=document.querySelector('.g-socrates');
 function localize(){
  if(still)still.textContent=text(forcedStill?'back':'still');
  if(mode)mode.textContent=text(disabled()?'reduced':'active');
  document.querySelectorAll('.g-steam-play').forEach(e=>e.textContent=text('play'));
  document.querySelectorAll('.g-steam-stop').forEach(e=>e.textContent=text('stop'));
  document.querySelectorAll('.g-socrates-close').forEach(e=>e.textContent=text('close'));
  if(question)question.querySelector('.g-socrates-close').textContent=text('close');
  refreshSteam();refreshLight();
 }
 function sync(){body.dataset.gReduced=String(disabled());body.dataset.gStill=String(forcedStill);still?.setAttribute('aria-pressed',String(forcedStill));if(disabled()){stopSteam('reduced-or-stop');setLight(true,false)}localize();log('mode',{reduced:disabled(),system:media.matches,still:forcedStill})}
 if(still){still.hidden=false;still.disabled=false;still.addEventListener('click',()=>{forcedStill=!forcedStill;sync()})}
 media.addEventListener('change',sync);
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.querySelectorAll('.g-component-controls').forEach(e=>{e.hidden=id==='M01'&&!reviewMode;e.querySelectorAll('button').forEach(b=>b.disabled=false)});
 body.dataset.gReady='true';

 if(id==='M01'){
  const group=document.querySelector('.g-steam-group'),fig=group.querySelector('figure'),play=group.querySelector('.g-steam-play')||document.createElement('button'),stop=group.querySelector('.g-steam-stop')||document.createElement('button'),status=group.querySelector('.g-steam-status')||document.createElement('span');
  let running=false,timer=null,autoUsed=false,visible=false;
  refreshSteam=()=>{play.disabled=disabled()||running;stop.disabled=!running;status.textContent=text(running?'running':'idle')};
  stopSteam=reason=>{if(timer)clearTimeout(timer);timer=null;if(running){running=false;group.dataset.gSteam='stopped';log('steam-stop',{reason})}refreshSteam()};
  function start(reason){if(disabled()||!visible||document.hidden){refreshSteam();return}stopSteam('restart');autoUsed=true;running=true;group.dataset.gSteam='running';timer=setTimeout(()=>stopSteam('6500ms-limit'),6500);refreshSteam();log('steam-start',{reason,max_ms:6500})}
  window.BHSteamResume=()=>start('manual');play.addEventListener('click',()=>start('manual'));stop.addEventListener('click',()=>stopSteam('manual'));
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting&&entries[0].intersectionRatio>=.08;group.dataset.gVisible=String(visible);if(!visible)stopSteam('left-viewport');else if(!autoUsed&&!disabled())start('first-entry')},{threshold:[0,.08]});observer.observe(fig);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSteam('document-hidden')});
  addEventListener('pagehide',()=>{stopSteam('pagehide');observer.disconnect()},{once:true});
  refreshSteam();
 }
 if(id==='M31'){
  const stage=document.querySelector('.g-elephant-stage'),button=document.querySelector('.g-light-toggle'),status=document.querySelector('.g-light-status'),choices=[...document.querySelectorAll('.g2-light-choice')];
  const supported=CSS.supports('mask-composite','intersect');let lit=false,windows=[false,false,false];
  const labels={light:['نور ','Light '],reset:['از اول','Reset'],on:['چراغ رو روشن کن','Turn the light on']};
  const word=k=>labels[k][isEn()?1:0];
  refreshLight=()=>{
   const off=disabled()||!supported;
   choices.forEach((b,i)=>{b.textContent=word('light')+(i+1);b.disabled=off||lit;b.setAttribute('aria-pressed',String(windows[i]));stage.dataset['g2Window'+(i+1)]=String(windows[i])});
   button.textContent=word(lit?'reset':'on');button.setAttribute('aria-pressed',String(lit));button.disabled=off||(!lit&&!windows.every(Boolean));
   status.textContent=lit?text('lit'):windows.filter(Boolean).length+' / 3';
   stage.dataset.g2Stage=lit?'full':windows.some(Boolean)?'partial':'dark';
  };
  setLight=(value,record=true)=>{lit=value;stage.dataset.gLight=lit?'lit':'dark';refreshLight();if(record)log('elephant-state',{state:lit?'lit':'dark',windows:[...windows],duration_ms:disabled()?0:800})};
  choices.forEach((b,i)=>b.addEventListener('click',()=>{if(disabled()||lit)return;windows[i]=!windows[i];refreshLight();log('elephant-window',{window:i+1,on:windows[i],active:windows.filter(Boolean).length,duration_ms:450})}));
  button.addEventListener('click',()=>{if(disabled())return;if(lit){windows=[false,false,false];setLight(false)}else if(windows.every(Boolean))setLight(true)});
  setLight(disabled()||!supported,false);getComputedStyle(stage.querySelector('.g-darkness')).opacity;stage.dataset.gReady='true';
  log('elephant-ready',{state:lit?'lit':'dark',S1:'three_independent_CSS_mask_layers_owner_authorized',mask_supported:supported});
 }
 if(id==='M09'&&question){
  const close=question.querySelector('button');const key='bh08g-socrates-dismissed';
  let dismissed=false;try{dismissed=sessionStorage.getItem(key)==='1'}catch{}
  let placed=false,shown=false,previousFocus=null,observer=null;
  question.remove();close.hidden=false;
  function dismiss(){dismissed=true;question.remove();observer?.disconnect();try{sessionStorage.setItem(key,'1')}catch{};if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});log('socrates-dismiss',{session_preference:true})}
  close.addEventListener('click',dismiss);
  question.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss()}});
  document.addEventListener('focusin',e=>{if(!question.contains(e.target)&&e.target!==body)previousFocus=e.target});
  function reveal(){if(shown||dismissed)return;shown=true;question.classList.remove('g-awaiting');question.removeAttribute('aria-hidden');if(!disabled()){question.classList.add('g-entering');setTimeout(()=>question.classList.remove('g-entering'),500)}log('socrates-shown',{parent:question.parentElement.parentElement.id,scroll_fraction:scrollY/(document.documentElement.scrollHeight-innerHeight),reduced:disabled()})}
  function maybe(){
   if(placed||dismissed||document.hidden)return;
   const distance=document.documentElement.scrollHeight-innerHeight;if(distance<=0||scrollY/distance<.3)return;
   if(document.activeElement?.closest('input,textarea,select,button,[contenteditable],#contact')||document.querySelector('.header.menu-open,.header details[open]'))return;
   // A large scroll step can skip the first three slots; the end of witness
   // remains an in-flow fallback before contact, never a floating CTA overlay.
   const safe=['models','partnership','method','witness'].map(x=>document.getElementById(x)).find(s=>s&&s.getBoundingClientRect().bottom>innerHeight+36);
   if(!safe){log('socrates-wait-safe-slot');return}
   question.classList.add('g-awaiting');question.setAttribute('aria-hidden','true');safe.querySelector('.wrap').append(question);placed=true;
   question.dataset.gPlacement=safe.id;
   log('socrates-mounted',{parent:safe.id,below_viewport:true,trigger_fraction:scrollY/distance});
   observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){reveal();observer.disconnect()}},{threshold:.15});observer.observe(question);
  }
  addEventListener('scroll',maybe,{passive:true});addEventListener('focusout',maybe);
  addEventListener('pagehide',()=>observer?.disconnect(),{once:true});
  log('socrates-ready',{question_id:21,master_bank:52,en_bank:'pending',dismissed});
 }
 sync();
})();
