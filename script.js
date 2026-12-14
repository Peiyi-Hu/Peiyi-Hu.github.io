const grid=document.querySelector('#projects');
const gridButton=document.querySelector('#grid-view');
const listButton=document.querySelector('#list-view');
function setLayout(isList){grid.classList.toggle('is-list',isList);gridButton.classList.toggle('active',!isList);listButton.classList.toggle('active',isList);gridButton.setAttribute('aria-pressed',String(!isList));listButton.setAttribute('aria-pressed',String(isList));}
gridButton.addEventListener('click',()=>setLayout(false));listButton.addEventListener('click',()=>setLayout(true));
