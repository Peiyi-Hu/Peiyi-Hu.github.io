(()=>{
 'use strict';
 const hero=document.querySelector('.case-intro');
 if(!hero||!window.Matter)return;
 const {Engine,Composite,Bodies,Body,Constraint,Query,Sleeping}=Matter;
 const stage=document.createElement('div');stage.className='block-playground';
 stage.innerHTML='<canvas class="block-canvas" aria-label="Interactive red, yellow and blue building blocks. Drag blocks to build, or sweep quickly to knock them over."></canvas><div class="block-controls"><span class="block-instruction">Drag to build. Sweep faster to topple.</span><button type="button" class="blocks-reset">Reset blocks</button><button type="button" class="blocks-hide">Hide blocks</button></div>';
 const show=document.createElement('button');show.type='button';show.className='blocks-show';show.textContent='Play with blocks';show.hidden=true;
 document.body.append(stage,show);
 const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx){stage.remove();show.remove();return;}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const engine=Engine.create({enableSleeping:true,positionIterations:10,velocityIterations:8,constraintIterations:4});
 engine.gravity.y=1;engine.gravity.scale=.001;
 const colors=['#e7422d','#f5ca24','#2857bb'];
 let blocks=[],width=0,height=0,ground=0,unit=40,drag=null,pointerId=null,previous=null,frame=0,lastTime=0,accumulator=0,visible=true,hovered=null,suppressClick=false,moviePlaying=false;
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 function add(x,y,w,h,color,shape='rectangle'){
  const options={density:.002,friction:.72,frictionStatic:1.2,frictionAir:.012,restitution:.08,sleepThreshold:100};
  let body;
  if(shape==='triangle')body=Bodies.fromVertices(x,y,[[{x:0,y:-h/2},{x:w/2,y:h/2},{x:-w/2,y:h/2}]],options);
  else if(shape==='quarter'){
   const vertices=[{x:0,y:0}];
   for(let i=0;i<=24;i++){const a=-Math.PI/2+i*Math.PI/48;vertices.push({x:w*Math.cos(a),y:h*Math.sin(a)});}
   body=Bodies.fromVertices(x,y,[vertices],options);
  }else body=Bodies.rectangle(x,y,w,h,options);
  body.plugin={color,w,h,shape};blocks.push(body);Composite.add(engine.world,body);return body;
 }
 function reset(){
  release();Composite.clear(engine.world,false);Engine.clear(engine);blocks=[];previous=null;
  ground=height-8;unit=clamp(Math.min(width/22,height/18),20,36);
  Composite.add(engine.world,[Bodies.rectangle(width/2,ground+35,width+160,70,{isStatic:true,friction:1}),Bodies.rectangle(-35,height/2,70,height*3,{isStatic:true}),Bodies.rectangle(width+35,height/2,70,height*3,{isStatic:true})]);
  const u=unit,cx=width*.57;let level=ground;
  for(let i=-2;i<=2;i++)add(cx+i*u,level-u/2,u-1,u,colors[(i+5)%3]);level-=u;
  [-1.45,1.45].forEach((x,i)=>add(cx+x*u,level-u*.65,u,u*1.3,colors[i]));level-=1.3*u;
  add(cx,level-u*.27,4.15*u,u*.54,colors[2]);level-=.54*u;
  [-.95,.95].forEach((x,i)=>add(cx+x*u,level-u*.65,u,u*1.3,colors[(i+1)%3]));level-=1.3*u;
  add(cx,level-u*.25,3.2*u,u*.5,colors[0]);level-=.5*u;
  [-.58,.58].forEach((x,i)=>add(cx+x*u,level-u*.5,u*.95,u,colors[(i+1)%3]));level-=u;
  add(cx,level-u*.22,2.5*u,u*.44,colors[1]);
  add(cx,level-u*1.05,2.25*u,u*1.25,colors[0],'triangle');
  add(width*.15,ground-u*.5,u,u,colors[0]);add(width*.27,ground-u*.32,u*1.25,u*.64,colors[2]);add(width*.88,ground-u*.65,u*.8,u*1.3,colors[1]);
  const quarter=add(width*.36,ground-u*.65,u*1.6,u*1.6,colors[1],'quarter');
  Body.translate(quarter,{x:0,y:ground-quarter.bounds.max.y});
  const triangle=add(width*.77,ground-u*.5,u*1.7,u*1.4,colors[2],'triangle');
  Body.translate(triangle,{x:0,y:ground-triangle.bounds.max.y});
  const secondQuarter=add(width*.08,ground-u*.6,u*1.3,u*1.3,colors[0],'quarter');
  Body.translate(secondQuarter,{x:0,y:ground-secondQuarter.bounds.max.y});
  // Settle joints before the first painted frame; nothing is anchored in place.
  for(let i=0;i<80;i++)Engine.update(engine,1000/120);
  draw();
 }
 function resize(){
  if(stage.hidden)return;
  const rect=stage.getBoundingClientRect(),w=Math.round(rect.width),h=Math.round(rect.height);
  if(!w||!h||(w===width&&h===height))return;
  width=w;height=h;const dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);reset();
 }
 function position(e){const rect=canvas.getBoundingClientRect();return{x:e.clientX-rect.left,y:e.clientY-rect.top};}
 function release(){
  if(drag){Composite.remove(engine.world,drag);drag=null;}
  if(pointerId!==null&&canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);
  pointerId=null;canvas.classList.remove('is-dragging');
 }
 window.addEventListener('pointerdown',e=>{
  suppressClick=false;
  if(!visible||stage.hidden||moviePlaying)return;
  if(e.target.closest?.('.block-controls,.blocks-show,dialog'))return;
  if(e.button!==0||pointerId!==null)return;
  const p=position(e),body=Query.point(blocks,p).at(-1);
  if(!body)return;
  suppressClick=true;e.preventDefault();e.stopPropagation();Sleeping.set(body,false);pointerId=e.pointerId;canvas.setPointerCapture(pointerId);canvas.classList.add('is-dragging');
  drag=Constraint.create({pointA:p,bodyB:body,pointB:{x:p.x-body.position.x,y:p.y-body.position.y},stiffness:.13,damping:.14,length:0});Composite.add(engine.world,drag);previous=null;
 },true);
 window.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopPropagation();}},true);
 function segmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/l,0,1):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
 window.addEventListener('pointermove',e=>{
  if(!visible||stage.hidden||moviePlaying){previous=null;return;}
  if(e.target.closest?.('.block-controls,.blocks-show,dialog')){previous=null;return;}
  const p=position(e),now=e.timeStamp;
  if(drag){drag.pointA={x:clamp(p.x,6,width-6),y:clamp(p.y,6,ground-5)};e.preventDefault();return;}
  hovered=Query.point(blocks,p).at(-1)||null;
  if(previous&&now-previous.time<120&&e.pointerType!=='touch'){
   const dt=clamp(now-previous.time,5,50),dx=p.x-previous.x,dy=p.y-previous.y,distance=Math.hypot(dx,dy),speed=distance/dt*1000;
   if(speed>80&&distance>1){
    const strength=clamp(speed/1000,0,2.5),vx=dx/distance,vy=dy/distance;
    for(const body of blocks){
     const radius=Math.hypot(body.plugin.w,body.plugin.h)/2+unit*1.3;
     const dist=segmentDistance(body.position,previous,p);
     if(dist>radius)continue;
     const proximity=1-dist/radius,magnitude=body.mass*.009*Math.pow(strength,1.8)*proximity*(dt/16.667);
     Sleeping.set(body,false);
     Body.applyForce(body,{x:clamp(p.x,body.bounds.min.x,body.bounds.max.x),y:clamp(p.y,body.bounds.min.y,body.bounds.max.y)},{x:vx*magnitude,y:vy*magnitude*.55});
    }
   }
  }
  previous={...p,time:now};
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,()=>{release();previous=null;});
 window.addEventListener('pointerout',e=>{if(!e.relatedTarget&&!drag){previous=null;hovered=null;}});
 window.addEventListener('blur',release);
 window.addEventListener('keydown',e=>{if(e.key==='Escape')release();});
 function draw(){
  ctx.clearRect(0,0,width,height);
  for(const body of blocks){
   ctx.fillStyle=body.plugin.color;ctx.beginPath();
   body.vertices.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));
   ctx.closePath();ctx.fill();
  }
 }
 function animate(time){
  frame=requestAnimationFrame(animate);
  if(!visible||moviePlaying||document.hidden){lastTime=0;accumulator=0;return;}
  const delta=lastTime?Math.min(time-lastTime,50):16.667;lastTime=time;accumulator+=delta;
  let steps=0;while(accumulator>=1000/120&&steps<6){Engine.update(engine,1000/120);accumulator-=1000/120;steps++;}
  draw();
 }
 stage.querySelector('.blocks-reset').addEventListener('click',reset);
 stage.querySelector('.blocks-hide').addEventListener('click',()=>{release();visible=false;stage.hidden=true;show.hidden=false;show.focus();});
 show.addEventListener('click',()=>{visible=true;stage.hidden=false;show.hidden=true;resize();stage.querySelector('.blocks-reset').focus();});
 new ResizeObserver(resize).observe(stage);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
 const finalFilm=document.querySelector('#final-film-video');
 if(finalFilm){
  const playback=()=>{moviePlaying=!finalFilm.paused&&!finalFilm.ended;document.body.classList.toggle('watching-final-film',moviePlaying);if(moviePlaying){release();previous=null;}};
  for(const type of ['play','pause','ended'])finalFilm.addEventListener(type,playback);
 }
 resize();
 if(reduced.matches){visible=false;stage.hidden=true;show.hidden=false;}
 frame=requestAnimationFrame(animate);
 window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);release();});
})();
