(()=>{
const viewer=document.querySelector('#rhapsody-viewer');
document.addEventListener('click',event=>{
 const button=event.target.closest('.image-open');if(!button)return;
 const img=button.querySelector('img');viewer.querySelector('img').src=button.dataset.fullSrc||img.currentSrc||img.src;viewer.querySelector('img').alt=img.alt;
 viewer.querySelector('p').textContent=button.closest('figure').querySelector('figcaption')?.textContent||img.alt;
 viewer.classList.toggle('sheet-mode',button.dataset.sheet==='true');viewer.showModal();viewer.scrollTop=0;document.body.classList.add('modal-open');
});
viewer.querySelector('button').addEventListener('click',()=>viewer.close());viewer.addEventListener('close',()=>document.body.classList.remove('modal-open'));
viewer.addEventListener('click',event=>{if(event.target!==viewer)return;const r=viewer.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)viewer.close();});
document.querySelectorAll('video').forEach(video=>video.addEventListener('play',()=>{document.querySelectorAll('video').forEach(other=>{if(other!==video)other.pause();});}));
document.querySelectorAll('[data-tabs]').forEach(group=>{
 const tabs=[...group.querySelectorAll('[role="tab"]')];
 const activate=tab=>{tabs.forEach(t=>{const selected=t===tab;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;const panel=document.getElementById(t.getAttribute('aria-controls'));panel.hidden=!selected;if(!selected)panel.querySelectorAll('video').forEach(v=>v.pause());});};
 tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>activate(tab));tab.addEventListener('keydown',event=>{let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;if(next===undefined)return;event.preventDefault();activate(tabs[next]);tabs[next].focus();});});
});
const preference=matchMedia('(prefers-reduced-motion: reduce)');if(preference.matches||!('IntersectionObserver'in window))return;
const targets=[...document.querySelectorAll('[data-reveal],.chapter-heading>*,.copy>*,.inscription-note>*')];
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('pending');observer.unobserve(entry.target);}}),{threshold:.12});
targets.forEach((node,index)=>{node.classList.add('reveal','pending');node.style.setProperty('--delay',(index%4)*75+'ms');observer.observe(node);});
const showAll=()=>{observer.disconnect();targets.forEach(n=>n.classList.remove('pending'));};preference.addEventListener('change',event=>{if(event.matches)showAll();});window.addEventListener('beforeprint',showAll);
})();
