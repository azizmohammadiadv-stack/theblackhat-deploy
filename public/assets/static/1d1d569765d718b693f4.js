/* Local bilingual adapter. Approved interaction state stays in the same DOM.
   No game choices, form values, or responses are stored or transmitted. */
(()=>{'use strict';
 const data=window.BH_COPY,root=document.documentElement;if(!data)return;
 const faToEn=new Map(Object.entries(data.strings)),enToFa=new Map();
 for(const [fa,en] of faToEn)if(!enToFa.has(en))enToFa.set(en,fa);
 const normalize=s=>s.replace(/\s+/g,' ').trim(),arabic=/[\u0600-\u06ff]/;
 const textMemory=new WeakMap(),attrMemory=new WeakMap();let busy=false;
 let lang=root.lang==='en'?'en':'fa';
 const digits=s=>s.replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
 function enText(fa){
  if(faToEn.has(fa))return faToEn.get(fa);
  for(const [prefix,en] of faToEn)if(prefix.endsWith(':')&&fa.startsWith(prefix+' '))return en+' '+enText(fa.slice(prefix.length).trim());
  const arrow=fa.match(/^(.*?)\s*([←→↙↘↗])$/);if(arrow&&faToEn.has(arrow[1].trim()))return faToEn.get(arrow[1].trim())+' '+({'←':'→','→':'←','↙':'↘','↘':'↙','↗':'↗'}[arrow[2]]);
  let m;if((m=fa.match(/^(.*?)\s*·\s*([0-9۰-۹]+)\s*پرونده$/)))return enText(m[1].trim())+' · '+digits(m[2])+' cases';
  if((m=fa.match(/^([0-9۰-۹]+)\s*پرونده$/)))return digits(m[1])+' cases';
  if((m=fa.match(/^(.*?)\s*:\s*(.+)$/))&&faToEn.has(m[1])&&faToEn.has(m[2]))return faToEn.get(m[1])+': '+faToEn.get(m[2]);
  if((m=fa.match(/^(.*?)\s+کلاه‌مشکی$/))&&faToEn.has(m[1]))return faToEn.get(m[1])+' — Black Hat';
  if(/^[۰-۹\s،٬٫٪\/–—.\d]+$/.test(fa))return digits(fa).replace(/،/g,',').replace(/٬/g,',').replace(/٫/g,'.').replace(/٪/g,'%');
  return fa;
 }
 function pair(value,id,memory){
  const clean=normalize(value),unit=data.units[id];
  if(memory&&value===memory.last)return memory.fa;
  if(unit&&(clean===unit.fa||clean===unit.en))return unit.fa;
  if(faToEn.has(clean))return clean;
  if(enToFa.has(clean))return enToFa.get(clean);
  return clean;
 }
 function text(node){
  const parent=node.parentElement;if(!parent||parent.closest('script,style,[data-scope-internal],[data-no-locale],.e-language'))return;
  const old=textMemory.get(node),raw=node.nodeValue,clean=normalize(raw);if(!clean)return;
  if(["3","5"].includes(parent.dataset.copyId)&&parent.closest("header")){const label=(lang==="en"?"Rooms":"اتاق‌ها")+(parent.dataset.copyId==="3"?" ☰":"");if(node.nodeValue!==label)node.nodeValue=label;return;}
  const service=parent.closest('#service-think-tank h3'),fa=service?data.units['9'].fa:pair(raw,parent.dataset.copyId,old),en=service?'Black Hat Think Tank':enText(fa);
  // Preserve separators and trailing space around inline links and emphasized text.
  const output=(raw.match(/^\s*/)?.[0]||'')+(lang==='en'?en:fa)+(raw.match(/\s*$/)?.[0]||'');
  textMemory.set(node,{fa,last:output});if(output!==raw)node.nodeValue=output;
 }
 const attributes=['alt','title','aria-label','placeholder','content','data-socrates'];
 function attrs(el){
  if(el.closest('[data-scope-internal],script,style')||el.matches('.e-language'))return;
  let memory=attrMemory.get(el);if(!memory){memory={};attrMemory.set(el,memory)}
  for(const key of attributes){
   if(!el.hasAttribute(key)||(key==='content'&&!(el.tagName==='META'&&el.name==='description')))continue;
   const raw=el.getAttribute(key),fa=pair(raw,el.getAttribute('data-copy-attr-'+key),memory[key]);
   const output=lang==='en'?enText(fa):fa;memory[key]={fa,last:output};if(output!==raw)el.setAttribute(key,output);
  }
  if(el.matches('[data-locale-direction]'))el.dir=lang==='en'?'ltr':'rtl';
  if(el.matches('a[href]'))routeLink(el);
 }
 function pageName(){let p=location.pathname.replace(/^\/en\//,'/').replace(/^\//,'');return data.routes.includes(p)?p:(root.dataset.localeRoute||'index.html')}
 function routeLink(a){
  const raw=a.getAttribute('href');if(!raw)return;
  if(raw.startsWith('mailto:')){
   const [mail,query]=raw.split('?');if(!query)return;
   const q=new URLSearchParams(query),subject=q.get('subject');if(!subject)return;
   let fa=pair(subject,null,attrMemory.get(a)?.subject),output=lang==='en'?enText(fa):fa;
   // Source subject prefixes compose with the existing topic, not new claims.
   if(lang==='en'&&arabic.test(output)){
    output=output.replace(/^درخواست پروژه خلاقانه\s*[-–—:]?\s*/,'Creative project: ').replace(/^گفت‌وگو درباره\s*[-–—:]?\s*/,'Let’s discuss: ').replace(/^درخواست کارگاه\s*[-–—:]?\s*/,'Workshop enquiry: ');
    for(const [f,e] of [...faToEn].sort((a,b)=>b[0].length-a[0].length))if(output.includes(f))output=output.split(f).join(e);
   }
   q.set('subject',output);const next=mail+'?'+q.toString();if(next!==raw)a.setAttribute('href',next);
   const mem=attrMemory.get(a)||{};mem.subject={fa,last:output};attrMemory.set(a,mem);return;
  }
  if(/^(?:[a-z]+:|\/\/)/i.test(raw))return;
  let url;try{url=new URL(raw,document.baseURI)}catch{return}
  if(url.origin!==location.origin)return;
  let filename=url.pathname.replace(/^\/en\//,'/').replace(/^\//,'');
  if(raw.startsWith('#'))filename=pageName();
  if(!data.routes.includes(filename))return;
  const next=(lang==='en'?'/en/':'/')+(filename==='index.html'?'':filename)+url.search+url.hash;if(raw!==next)a.setAttribute('href',next);
 }
 function walk(node){
  if(node.nodeType===3){text(node);return}
  if(node.nodeType!==1&&node.nodeType!==9)return;
  if(node.nodeType===1){if(node.matches('script,style,[data-scope-internal]'))return;attrs(node)}
  for(const child of [...node.childNodes])walk(child);
 }
 const bankSources=new WeakMap();
 function localizeBank(bank){
  if(!bankSources.has(bank))bankSources.set(bank,bank.map(s=>enToFa.get(s)||s));
  const source=bankSources.get(bank);source.forEach((s,i)=>bank[i]=lang==='en'?enText(s):s);
 }
 function approved09cHeader(){
  const wordmark=document.querySelector('.header .wordmark');if(!wordmark)return;
  if(!document.getElementById('phase09c-header-css')){const css=document.createElement('link');css.id='phase09c-header-css';css.rel='stylesheet';css.href='/assets/static/phase09c-header.css';document.head.append(css)}
  if(!wordmark.hasAttribute('data-09c-logo')){const image=document.createElement('img');image.className='home-brand-logo';image.src='/assets/media/phase09c/identity/THE_BLACK_HAT_Logo_07.png';image.alt='THE BLACK HAT';image.width=2172;image.height=724;image.decoding='async';wordmark.replaceChildren(image);wordmark.setAttribute('data-09c-logo','true');wordmark.setAttribute('data-no-locale','true');wordmark.setAttribute('aria-label','THE BLACK HAT')}
  const home=lang==='en'?'/en/':'/';if(wordmark.getAttribute('href')!==home)wordmark.setAttribute('href',home);
 }
 function controls(){
  approved09cHeader();
  document.querySelectorAll('.e-language').forEach(a=>{const label=lang==='en'?'فارسی':'EN',href=(lang==='en'?'/':'/en/')+(pageName()==='index.html'?'':pageName())+location.search+location.hash,aria=lang==='en'?'Switch language to Persian':'تغییر زبان به انگلیسی';if(a.textContent!==label)a.textContent=label;if(a.getAttribute('href')!==href)a.setAttribute('href',href);a.hreflang=lang==='en'?'fa':'en';if(a.getAttribute('aria-label')!==aria)a.setAttribute('aria-label',aria)});
  // The added label belongs to the translation, not to the witness’s quotation.
  document.querySelectorAll('[data-en-only]').forEach(x=>x.hidden=lang!=='en');
  document.querySelectorAll('.e-carousel-controls button').forEach(b=>{const prev=b===b.parentElement.firstElementChild,label=lang==='en'?(prev?'←':'→'):(prev?'→':'←');if(b.textContent!==label)b.textContent=label});
 }
 function setLanguage(next,updateURL){
  lang=next;root.lang=next;root.dir=next==='en'?'ltr':'rtl';
  document.querySelectorAll('link[rel=canonical]').forEach(e=>e.href='https://theblackhat.ir'+(next==='en'?'/en/':'/')+(pageName()==='index.html'?'':pageName()));document.querySelectorAll('meta[property="og:url"]').forEach(e=>e.content='https://theblackhat.ir'+(next==='en'?'/en/':'/')+(pageName()==='index.html'?'':pageName()));document.querySelectorAll('meta[property="og:locale"]').forEach(e=>e.content=next==='en'?'en_US':'fa_IR');if(updateURL){const path=(next==='en'?'/en/':'/')+(pageName()==='index.html'?'':pageName())+location.search+location.hash;window.history.pushState(null,'',path)}
  if(window.BLACK_HAT?.prompts)localizeBank(window.BLACK_HAT.prompts);
  busy=true;walk(document.documentElement);controls();busy=false;document.dispatchEvent(new CustomEvent('bh:locale',{detail:{lang}}));
 }
 // Capture prevents the historical navigation-only demo toggle from running.
 document.addEventListener('click',e=>{const a=e.target.closest?.('a.e-language');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();setLanguage(lang==='en'?'fa':'en',true)},true);
 addEventListener('popstate',()=>setLanguage(location.pathname.startsWith('/en/')?'en':'fa',false));
 const observer=new MutationObserver(records=>{if(busy)return;busy=true;for(const r of records){if(r.type==='characterData')text(r.target);else if(r.type==='attributes')attrs(r.target);else for(const n of r.addedNodes)walk(n)}controls();busy=false});
 observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes.concat(['href'])});
 window.BHLocale={get lang(){return lang},translate:enText,localizeBank,ingredientSource:()=>data.units['1143'].fa,ingredientTerms:()=>['لوبیا','سبزیجات','پیاز','ادویه','لیموعمانی','گوشت','دستور پخت'],ingredientPrefix:()=>lang==='en'?'Ingredients, metaphorically:':'مواد اولیهٔ استعاری:',setLanguage};
 document.addEventListener('DOMContentLoaded',()=>setLanguage(lang,false),{once:true});
})();