(()=>{
const viewer=document.querySelector('#dock-image-viewer');
document.querySelectorAll('.image-open').forEach(button=>button.addEventListener('click',()=>{
 const image=button.querySelector('img');viewer.querySelector('img').src=image.src;viewer.querySelector('img').alt=image.alt;
 viewer.querySelector('p').textContent=button.closest('figure').querySelector('figcaption').textContent;viewer.showModal();document.body.classList.add('modal-open');
}));
viewer.querySelector('button').addEventListener('click',()=>viewer.close());viewer.addEventListener('close',()=>document.body.classList.remove('modal-open'));
viewer.addEventListener('click',event=>{if(event.target===viewer){const r=viewer.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)viewer.close();}});
const preference=matchMedia('(prefers-reduced-motion: reduce)');if(preference.matches||!('IntersectionObserver' in window))return;
const nodes=[...document.querySelectorAll('[data-reveal],.chapter-heading>*,.dock-content h3,.dock-content p,.dock-content li,.dock-content dt,.dock-content dd,.dock-content blockquote')];
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('is-pending');observer.unobserve(entry.target);}}),{threshold:.12});
nodes.forEach((node,index)=>{node.classList.add('dock-reveal','is-pending');node.classList.add(node.matches('h1,h2,h3')?'dock-reveal-heading':'dock-reveal-text');node.style.setProperty('--reveal-delay',(index%4)*80+'ms');observer.observe(node);});
const showAll=()=>{observer.disconnect();nodes.forEach(n=>n.classList.remove('is-pending'));};preference.addEventListener('change',event=>{if(event.matches)showAll();});window.addEventListener('beforeprint',showAll);
})();
