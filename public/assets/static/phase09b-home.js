/* Homepage-only editorial additions and access to the existing Socrates question. */
(()=>{
 'use strict';
 const paragraphs={
  '11001':{fa:'من محمدمهدی عزیزمحمدی‌ام. البته بیشتر آدم‌ها بهم می‌گن عزیز. کلاه مشکی هم واقعاً دارم. این یکی از معدود چیزهای این سایت است که استعاره نیست!',en:'I’m Mohammadmahdi Azizmohammadi, though most people call me Aziz. And yes, I really do own a black hat. It’s one of the few things on this site that isn’t a metaphor!'},
  '11002':{fa:'مهندسی خوندم، فروش رو تجربه کردم، وارد مارکتینگ شدم، در صنایع مختلف کار کردم، به برند و تجربه مشتری پرداختم، فیلمنامه نوشتم و تدریس کردم. همیشه دلم می‌خواست یه آدم چندبعدی باشم. عمداً خودم رو محدود به یه صنعت نکردم؛ می‌خواستم بفهمم آدم‌ها در جهان‌های مختلف چطور فکر می‌کنن و هر تجربه یه بُعد تازه به ذهنم اضافه کنه.',en:'I studied engineering, tried my hand at sales, moved into marketing, worked across industries, explored brands and customer experience, wrote screenplays, and taught. I’ve always wanted to be multidimensional. I deliberately avoided tying myself to one industry: I wanted to understand how people think in different worlds, and let each experience add another dimension to my own thinking.'},
  '11003':{fa:'من از یه حرفه به حرفه دیگه نرفتم که قبلی رو کنار بذارم؛ رفتم که یه چیز تازه به خودم اضافه کنم.',en:'I didn’t move from one profession to the next to leave the last one behind. I moved to add something new to who I am.'},
  '11004':{fa:'حالا ممکنه راه‌حل یه مسئله کسب‌وکار رو از مهندسی، سینما یا حتی آشپزی قرض بگیرم. یه نخ نامرئی همه این تکه‌ها رو به هم وصل می‌کنه: کنجکاوی درباره آدم‌ها و جهانی که می‌شه ساخت.',en:'So I might borrow the answer to a business problem from engineering, cinema, or even cooking. An invisible thread connects all these pieces: curiosity about people, and the world we could build.'}
 };
 if(window.BH_COPY){for(const [id,pair] of Object.entries(paragraphs)){window.BH_COPY.units[id]=pair;window.BH_COPY.strings[pair.fa]=pair.en;}}
 document.addEventListener('DOMContentLoaded',()=>{
  if(!document.body.classList.contains('phase09b-home'))return;
  // The legacy shared script creates a one-at-a-time carousel. This homepage
  // now exposes all six original linked questions as the approved grid.
  document.querySelectorAll('#mirror .needs>li').forEach(li=>li.removeAttribute('hidden'));
  document.querySelectorAll('#mirror .e-carousel-controls').forEach(controls=>controls.remove());
  const trigger=document.querySelector('#home-socrates-trigger'),question=document.querySelector('#socrates'),close=document.querySelector('#close-socrates');
  trigger?.addEventListener('click',()=>{
   const card=trigger.closest('.role-card');card.after(question);question.hidden=false;trigger.setAttribute('aria-expanded','true');
   const text=question.querySelector('p');text.setAttribute('tabindex','-1');text.focus({preventScroll:true});question.scrollIntoView({block:'nearest',behavior:'auto'});
  });
  close?.addEventListener('click',()=>{trigger?.setAttribute('aria-expanded','false');if(question.contains(document.activeElement))trigger?.focus({preventScroll:true});});
  question?.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close?.click();trigger?.focus({preventScroll:true});}});
 });
})();
