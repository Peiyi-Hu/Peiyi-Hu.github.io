(()=>{
 'use strict';
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 if(preference.matches||!('IntersectionObserver' in window))return;
 const selectors=['.final-film-heading .eyebrow','.final-film-heading h2','.case-intro > .eyebrow','.case-intro > h1','.case-intro > .case-theme','.case-overview > p','.case-overview dl > div','.chapter-heading > *','.editorial-header > *','.concept-dateline','.concept-visual > p','.concept-copy > p','.concept-themes > span','.act-meta','.story-act > h3','.act-details > div'];
 const nodes=[...document.querySelectorAll(selectors.join(','))];
 const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('is-pending');observer.unobserve(entry.target);}});
 },{threshold:.12,rootMargin:'0px 0px -20px 0px'});
 const groupCounts=new WeakMap();
 nodes.forEach(node=>{
  const group=node.closest('.chapter-heading,.case-intro,.concept-copy,.concept-themes,.story-act,.editorial-header')||node.parentElement;
  const count=groupCounts.get(group)||0;groupCounts.set(group,count+1);
  node.style.setProperty('--reveal-delay',`${Math.min(count,4)*85}ms`);
  node.classList.add('text-reveal','is-pending');observer.observe(node);
 });
 const showAll=()=>{observer.disconnect();nodes.forEach(node=>node.classList.remove('is-pending'));};
 preference.addEventListener('change',event=>{if(event.matches)showAll();});
 // Anchor destinations and keyboard navigation never leave focused text hidden.
 document.addEventListener('focusin',event=>{event.target.closest('.text-reveal')?.classList.remove('is-pending');});
 window.addEventListener('beforeprint',showAll);
})();
