// New destinations only; no storage or transmission.
document.querySelectorAll('button[data-story]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-story]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));const text=document.querySelector('#story-text');text.textContent=button.textContent;text.classList.remove('p4-motion-change');requestAnimationFrame(()=>text.classList.add('p4-motion-change'))}));

// Phase08B: preserve existing controls/text, change only the selected scene.
const storyScenes=['first-home','together-again','companion'];
document.querySelectorAll('button[data-story]').forEach((button,index)=>button.addEventListener('click',()=>{const image=document.querySelector('#story-image');if(image){image.src=["/assets/media/3045d5a9413f4944ca6e.png", "/assets/media/2d996fe2ca58034eece1.png", "/assets/media/1a8159841b3aa17aaf09.png"][index];image.alt=button.textContent.trim();}}));
