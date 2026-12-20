const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),sky=document.querySelector('#sky');
const {PI,sin,cos,hypot}=Math,tau=PI*2,quiet=matchMedia('(prefers-reduced-motion: reduce)');
let mode=0,frame;
const curves=[
 t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-sin(3*t)],
 t=>[2.35*cos(t),1.65*sin(2*t),1.1*sin(t)],
 t=>[2.1*cos(t),2.1*sin(t),1.25*cos(4*t)],
 t=>[2*cos(3*t),2*sin(2*t),1.3*sin(4*t+.6)]
];
const motion=document.querySelector('#motion'),links=[...document.links,sky];
let pageW,pageH;let paused=quiet.matches,birth=0,extent,pos,target,path=[],outline,ink,paper,ratio;
let interest=0;let gaze={x:0,y:0},pointer=null,clock=0,pulse=0,last=0,starts=0,travel=0,previous,delay;
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y),clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const pet=instincts();
let anticipation=0,pace=1;
function box(rect){
 const x=rect.left+scrollX,y=rect.top+scrollY;
 return {x,y,r:x+rect.width,b:y+rect.height}
}
// Each destination is either a measured text element or a clear patch of paper.
let seedPoint,opening,opened=false,wake=0,idle=0,nextVisit=0,hovered=null,watching=false;
let investigate=null,visitCount=0,attentive=0,curiousAt=0;
const seed=document.querySelector('#seed');
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
function chooseOpening(){
 const r=box(document.querySelector('.space').getBoundingClientRect());
 return {x:r.x+(r.r-r.x)*(.43+.14*Math.random()),y:r.y+(r.b-r.y)*(.42+.16*Math.random())}
}
function release(){
 guide=null;dives=false;
 target=null;path=[];previous={...pos,at:0};travel=0;starts=clock;watching=false
}
function visit(el,point,auto){
 if(!opened||paused)return;
 watching=auto;investigate=point;
 route(el,point);
 anticipation=pet.shy?0:auto?.27:.23-.17*pet.trust;
 pace=pet.shy?.57:auto?1.03:1.1-.36*pet.trust;
 nextVisit=clock+(auto?4.3+Math.random()*2.4:3.3)
}
function explore(){
 visitCount++;
 const visible=el=>{
  const b=el.getBoundingClientRect();
  return b.width&&b.top>8&&b.bottom<innerHeight-12
 };
 const options=[...document.querySelectorAll('.entrylink, .intro a, nav a:not(.brand), h1, footer a')].filter(el=>visible(el)&&el!==target&&el!==hovered);
 const nearby=options.filter(el=>{
  const b=box(el.getBoundingClientRect());
  return dist(pos,{x:b.x+40,y:b.y+20})>165
 });
 const choices=nearby.length?nearby:options;
 if(visitCount%3&&choices.length){
  const link=choices[Math.floor(Math.random()*choices.length)];
  visit(link,null,true)
 }else{
  let point,score=-Infinity;
  for(let i=0;i<85;i++){
   const p={x:pageW*(.07+.86*Math.random()),y:scrollY+Math.random()*Math.min(innerHeight,pageH)};
   const value=Math.min(145,free(p))+.12*Math.min(dist(p,pos),560)+Math.random()*28;
   if(value>score){point=p;score=value}
  }
  visit(null,point,true)
 }
}
function notice(){
 if(!opened||paused)return;
 const still=clock-idle;
 if(pet.shy){idle=clock;return}
 if(still>1.1||watching){
  pulse=1;attentive=1;
  if(watching){
   release();
   curiousAt=clock+.22
  }
  if(hovered)invite(hovered,100)
 }
 idle=clock;
}
function think(dt){
 attentive*=Math.exp(-dt*2.5);
 if(!opened){
  const age=clock-wake;
  if(age<1.38){
   const beat=ease((age-.68)/.65);
   seed.style.transform='translateY('+(-beat*4)+'px) scale('+(1+beat*(.33+.13*sin(17*age)))+')';
   return
  }
  const a=ease((age-1.38)/1.64);
  seed.style.opacity='0';
  const dx=opening.x-seedPoint.x,dy=opening.y-seedPoint.y;
  pos={x:seedPoint.x+dx*a,y:seedPoint.y-4+(dy+4)*a-34*sin(PI*a)};
  birth=a;
  if(pageW<=760){
   const edge=pageW-10;
   pos.x=seedPoint.x+(edge-seedPoint.x)*ease(a/.24)+(opening.x-edge)*ease((a-.70)/.30);
   pos.y=seedPoint.y-4+(dy+4)*ease((a-.16)/.62);
   birth=.045*ease(a/.18)+.955*ease((a-.69)/.31)
  }
  if(a<1)return;
  opened=true;release();idle=clock-1.8;nextVisit=clock+2.2;
  if(hovered)invite(hovered,120)
 }
 pet.step(dt);
 if(curiousAt&&clock>=curiousAt&&!pet.shy){
  curiousAt=0;
  if(pointer&&!hovered&&!target&&dist(pointer,pos)>140){
   const d=dist(pointer,pos),fraction=Math.min(.32+.52*pet.trust,(155+265*pet.trust)/d);
   visit(null,{x:pos.x+(pointer.x-pos.x)*fraction,y:pos.y+(pointer.y-pos.y)*fraction},false)
  }
 }
 if(clock-idle>3.35&&clock>=nextVisit&&!pet.still){
  explore();
  if(clock-idle>12&&visitCount%3===0)nextVisit+=2
 }
 advance(dt)
}
function freeSpaceHeight(){return document.querySelector('.space').getBoundingClientRect().height}
function measure(restart=false){
 pageW=document.documentElement.clientWidth;pageH=document.body.offsetHeight;
 seed.style.transform='none';
 const dot=box(seed.getBoundingClientRect());
 seedPoint={x:(dot.x+dot.r)/2,y:(dot.y+dot.b)/2,r:(dot.r-dot.x)/2};
 opening=chooseOpening();
 extent=Math.min(pageW*.16,175,Math.max(70,freeSpaceHeight()*.46));
 ratio=Math.min(devicePixelRatio*1.35,2,3000/pageW);
 canvas.width=Math.round(pageW*ratio);canvas.height=Math.round(pageH*ratio);
 canvas.style.width=pageW+'px';canvas.style.height=pageH+'px';
  body.length=0;turn=interest=depth=pressure=until=cooldown=0;
 outline=inkMap(pageW,pageH,seed);
 if(restart||!opened){
  pet.reset();curiousAt=0;wake=clock;opened=paused;birth=paused?1:0;pos=paused?opening:seedPoint;visitCount=0;idle=clock;
 }else pos=opening;
 seed.style.opacity=opened?'0':'1';release();colors();render()
}
function free({x,y}){
 return Math.max(0,outline.distance(x,y)-5)
}
// A low-cost route favors wider passages between the actual lines of text.
// Prefer the surface. A short crossing under ink can beat a tight passage
// or a long detour, but never use the page boundary as a shortcut.
let depth=0,dives=false,until=0,pressure=0,cooldown=0;
function route(el,point){
 target=el;
 let aim=point;
 if(el){
  const b=box((el.querySelector('strong')||el).getBoundingClientRect());
  aim={x:b.x+Math.min(58,(b.r-b.x)/2),y:(b.y+b.b)/2}
 }
 const step=pageW<600?9:14,cols=Math.floor(document.documentElement.clientWidth/step),rows=Math.floor(document.body.offsetHeight/step);
 const grid=Array.from({length:cols*rows},(_,i)=>{
  const n={x:(i%cols+.5)*step,y:(Math.floor(i/cols)+.5)*step,i,cost:Infinity};
  n.room=free(n);return n
 });
 const start=grid.reduce((a,b)=>dist(a,pos)<dist(b,pos)?a:b);
 start.cost=0;
 const queue=[start];let best=start,score=Infinity;
 while(queue.length){
  queue.sort((a,b)=>b.cost-a.cost);
  const n=queue.pop();if(n.done)continue;n.done=true;
  const delta=dist(n,aim);
  const rank=el?delta-1.76*Math.min(n.room,66)+n.cost*.012+(n.room<26?150:0):delta+Math.max(0,26-n.room)*2;
  if(rank<score){best=n;score=rank}
  if(!el&&delta<11&&n.room>18)break;
  for(const j of [-cols,0,cols])for(const k of [-1,0,1]){
   const v=grid[n.i+j+k];if(!v||v.done||Math.abs(v.x-n.x)>step)continue;
   const edge=Math.min(v.x,v.y,pageW-v.x,pageH-v.y);
   const detour=1+Math.pow(28/Math.max(.1,v.room),2);
   const tunnel=clock<cooldown?10:1.68;
   const fee=edge<step?detour:Math.min(detour,tunnel+.55*ease((14-v.room)/14));
   const cost=n.cost+dist(n,v)*fee;
   if(cost<v.cost){v.cost=cost;v.prev=n;queue.push(v)}
  }
 }
 path=[];
 for(let n=best;n&&n!==start;n=n.prev)path.unshift(n);

 dives=path.some(n=>n.room<Math.min(16,extent*.12));
 // Round grid corners while keeping bends away from text.
 for(let i=1;i<path.length-1;i++)for(const key of ['x','y'])path[i][key]=(path[i-1][key]+2*path[i][key]+path[i+1][key])/4;
 previous={...pos};travel=0;
 for(const n of path){travel+=dist(previous,n);n.at=travel;previous=n}
 previous={...pos,at:0};starts=clock;
 // Reverse the search so every trailing point has a way out of a corner.
 for(const v of grid){v.done=false;v.cost=Infinity;v.prev=null}
 best.cost=0;queue.length=0;queue.push(best);
 while(queue.length){
  queue.sort((a,b)=>b.cost-a.cost);
  const n=queue.pop();if(n.done)continue;n.done=true;
  for(const j of [-cols,0,cols])for(const k of [-1,0,1]){
   const v=grid[n.i+j+k];if(!v||v.done||v.room<3||Math.abs(v.x-n.x)>step)continue;
   const cost=n.cost+dist(n,v)*(1+Math.pow(21/v.room,2));
   if(cost<v.cost){v.cost=cost;v.prev=n;queue.push(v)}
  }
 }
 guide={grid,cols,step}
}
let guide=null;
function steer(p,goal){
 if(!guide||dist(p,pos)<base*2)return goal;
 const {grid,cols,step}=guide;
 const ix=Math.floor(p.x/step),iy=Math.floor(p.y/step);
 let node=grid[iy*cols+ix];
 if(!node?.prev){
  let score=Infinity;
  for(const j of [-cols,0,cols])for(const k of [-1,0,1]){
   const v=grid[(iy*cols+ix)+j+k];
   if(v?.prev&&dist(v,p)<step*2&&v.cost<score){score=v.cost;node=v}
  }
 }
 if(!node?.prev)return goal;
 // A trailing loop keeps its own pose until a word blocks its pull.
 let blocked=0;
 for(let i=1;i<=5;i++){
  const f=i*.19;
  const room=outline.distance(p.x+(pos.x-p.x)*f,p.y+(pos.y-p.y)*f);
  blocked=Math.max(blocked,1-ease((room-8)/24))
 }
 const contact=1-ease((free(p)-16)/36);
 const weight=Math.max(contact*.86,blocked)*ease((dist(p,pos)-base*2)/90);
 if(weight<.01)return goal;
 for(let i=0;i<6&&node.prev;i++)node=node.prev;
 const factor=clamp(dist(p,pos)/135,1,2.5);
 return {x:goal.x+(p.x+(node.x-p.x)*factor-goal.x)*weight,y:goal.y+(p.y+(node.y-p.y)*factor-goal.y)*weight}
}
function advance(dt){
 const duration=pace*(watching?.96+Math.min(1.7,travel/540):.43+Math.min(1.15,travel/790));
 const u=clamp((clock-starts-anticipation)/duration,0,1);
 const at=travel*u*u*u*(10+u*(-15+6*u));
 while(path.length&&path[0].at<=at)previous=path.shift();
 if(path.length){
  const next=path[0],mix=(at-previous.at)/(next.at-previous.at);
  pos={x:previous.x+(next.x-previous.x)*mix,y:previous.y+(next.y-previous.y)*mix}
 }else pos=previous;
 const arrived=target ? clamp((u-.64)/.36,0,1) : pet.curious;
 interest+=(arrived-interest)*(1-Math.exp(-dt*9));




 let focus=watching?investigate:pointer;
 if(target&&(watching||!pointer||!target.matches(':hover'))){
  const r=box(target.getBoundingClientRect());focus={x:(r.x+r.r)/2,y:(r.y+r.b)/2}
 }
 if(target?.classList.contains('entrylink')){
  const title=box(target.querySelector('strong').getBoundingClientRect());
  focus={x:title.x+50+clamp((focus.x-title.x-50)*.3,-30,60),y:title.y+16}
 }
 lookAt=focus;
 const dx=focus?focus.x-pos.x:0,dy=focus?focus.y-pos.y:0,len=Math.max(55,hypot(dx,dy));
 gaze.x+=(dx/len-gaze.x)*(1-Math.exp(-dt*6));
 gaze.y+=(dy/len-gaze.y)*(1-Math.exp(-dt*6));
 pulse*=Math.exp(-dt*3)
}
function colors(){const css=getComputedStyle(document.body);ink=css.getPropertyValue('--accent');paper=css.getPropertyValue('--bg')}
// A closed strand of spring-linked rings. Its leading bend seeks the link,
// while the rest of the spine is pulled along by the neighboring rings.
const N=244,body=[],rest=[];
let yaw=0,heading=0,phase=0,turn=0,base=1;
const cycle=i=>(i+N)%N;
function pose(){
 const clock=pet.time;
 const a=.18+.29*gaze.y+.2*sin(clock*.69),b=-.32+.46*gaze.x+.23*sin(clock*.52),c=-.32+.18*sin(clock*.57)+pulse*.12;
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 const blend=(.11+.29*pet.morph)*(1-cos(clock*.59));
 for(let i=0;i<N;i++){
  const t=tau*i/N+3.7;
  const p=curves[mode](t),q=curves[(mode+1)%4](t);
  const [u,v,z]=p.map((x,j)=>x+(q[j]-x)*blend);
  const m=v*cos(a)-z*sin(a),n=v*sin(a)+z*cos(a),k=u*cos(b)+n*sin(b);
  const x=k*cos(c)-m*sin(c)+.18*sin(3*t-clock*1.6);
  const y=m*cos(c)+k*sin(c)+.19*sin(2*t+clock*1.24);
  rest[i]={x,y,z:n*cos(b)-u*sin(b)};
  x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
 }
 base=extent*(1-.34*pet.sleep)*(1.93+.04*sin(clock*1.6))/Math.max(x1-x0+1.35,y1-y0+1.35);
 for(const p of rest){
  p.x=(p.x-(x0+x1)/2)*base;p.y=(p.y-(y0+y1)/2)*base;p.z*=base
 }
}
// Use a broad gradient for steering, and a shorter one at contact.
// Limit the correction so opposing surfaces cannot throw a coil across a word.
function push(p,margin){
 const d=outline.distance,room=d(p.x,p.y);
 if(room>margin+6)return;
 const span=Math.min(10,2+room*.44);
 let nx=d(p.x+span,p.y)-d(p.x-span,p.y);
 let ny=d(p.x,p.y+span)-d(p.x,p.y-span);
 let length=Math.sqrt(nx*nx+ny*ny);
 if(length<.12&&p.oldX!==undefined){
  nx=p.oldX-p.x;ny=p.oldY-p.y;length=Math.sqrt(nx*nx+ny*ny)
 }
 if(length<.01)return;
 const force=Math.min(4.5,(margin+6-room)**2/(margin+12)*.52)/length;
 p.x=clamp(p.x+nx*force,4,pageW-4);p.y=clamp(p.y+ny*force,4,pageH-4)
}
function submerge(dt){
 // Look ahead along the route. Keep the back of the loop submerged
 // until it clears the tight spot, including after a change of direction.
 const near=dives&&path.some(n=>n.room<18&&dist(pos,n)<135);
 let caught=0,inside=0;
 for(const p of body){
  const d=free(p);
  if(d<10)inside++;
  if(d<26&&dist(p,pos)>extent*1.35&&hypot(p.vx,p.vy)<1.6)caught++
 }
 pressure=clamp(pressure+dt*(caught>6?1:-2),0,.4);
 if(near){until=clock+.56;cooldown=clock+2.6}
 if(pressure>.34&&clock>cooldown){
  until=clock+.95;cooldown=clock+3;pressure=0
 }
 if(!path.length)dives=false;
 const below=clock<until;
 depth+=((below?1:0)-depth)*(1-Math.exp(-dt*(below?14:inside>4?2.3:6)));
}
function simulate(dt){
 pose();
 if(!body.length)for(const p of rest)body.push({x:pos.x+p.x,y:pos.y+p.y,z:p.z,vx:0,vy:0});
 if(!dt)return;
 submerge(dt);
 const run=target||path.length||pet.shy;
 turn+=((run?1:pet.curious*.9)-turn)*(1-Math.exp(-dt*(run?5:2.6)));
 const dx=pos.x-body[0].x,dy=pos.y-body[0].y;
 if(interest<.04&&Math.hypot(dx,dy)>15)heading=Math.atan2(dy,dx);
 phase+=dt*((watching?.91:1.4)+pulse)*(1-.9*pet.sleep);
 const wanted=heading+Math.atan2(sin(Math.atan2(gaze.y,gaze.x)-heading),cos(Math.atan2(gaze.y,gaze.x)-heading))*interest;
 yaw+=Math.atan2(sin(wanted-yaw),cos(wanted-yaw))*(1-Math.exp(-dt*5));
 const angle=yaw;
 // Leave the rear loop in the larger opening while the tip investigates.
 const back=Math.atan2(pageH*.48-pos.y,pageW*.5-pos.x);
 const side=clamp((pageW*.52-pos.x)/270,-1,1);
 const clearance=clamp((pos.y-pageH*.5)/165,-1,1);
 const orbit=interest*Math.min(1,free(pos)/43);
 const nose={x:pos.x+orbit*(67*sin(phase)+20*gaze.x),y:pos.y+orbit*(26*cos(phase)+10*gaze.y)};
 pet.noseOffset(nose);
 const rawX=nose.x,rawY=nose.y;
 for(let i=0;i<5;i++)push(nose,26);
 nose.x+=(rawX-nose.x)*depth;nose.y+=(rawY-nose.y)*depth;
 const dt60=dt*60;
 for(let i=0;i<N;i++){
  const p=body[i],q=rest[i],j=i>N/2?i-N:i,f=Math.abs(j)/N*2;
  const front=Math.exp(-f*f*28)*turn;
  const pull=turn*(1-.84*f**.44);
  const wave=sin(pet.time*(pet.shy?3:2.1)-10*f);
  const curl=phase*.72;
  const width=52*sin(j*.096)+18*sin(j*.062)*cos(curl),along=-Math.abs(j)*2.9;
  const driftX=84*sin(tau*i/N+curl),driftY=64*cos(tau*i/N+curl);
  const loosen=interest*(1-front);
  const bow=1+.18*loosen;
  const hx=nose.x+along*cos(angle)-width*sin(angle);
  const hy=nose.y+along*sin(angle)+width*cos(angle);
  const ax=pos.x+q.x*bow+gaze.x*(21+42*attentive)+turn*(26*wave-110*cos(angle))+loosen*(driftX*.58+110*cos(angle)+side*205+65*cos(back));
  const ay=pos.y+q.y*bow+gaze.y*(19+38*attentive)+turn*(26*cos(clock*1.61-8*f)-70*sin(angle))+loosen*(driftY*.65+70*sin(angle)-clearance*39);
  const goal={x:ax+(hx-ax)*front,y:ay+(hy-ay)*front};
  const guided=steer(p,goal);
  const wx=guided.x+(goal.x-guided.x)*depth,wy=guided.y+(goal.y-guided.y)*depth;
  const spring=(1-turn)*.035+turn*(.0025+.005*loosen+.003*pull+.145*front**5);
  p.oldX=p.x;p.oldY=p.y;
  const damping=(.82-.075*front)**dt60;
  const step=Math.min(23,Math.max(2+20*depth,free(p)*.55));
  p.x+=clamp(p.vx*damping+(wx-p.x)*spring*dt60,-step,step)*dt60;
  p.y+=clamp(p.vy*damping+(wy-p.y)*spring*dt60,-step,step)*dt60;
  p.z+=(q.z*(1-front)+front*base*1.45-p.z)*(1-Math.exp(-dt*6))
 }
 // Limit local strain, leaving slack for broad bends and reversals.
 for(let pass=0;pass<9;pass++){
  for(let k=0;k<N;k++){
   const i=pass%2?k:N-1-k,p=body[i],q=body[cycle(i+1)];
   const x=q.x-p.x,y=q.y-p.y,d=Math.sqrt(x*x+y*y);
   const limit=base*(.176+.043*turn);
   if(d>limit){
    const f=(d-limit)*.5/d;
    p.x+=x*f;p.y+=y*f;q.x-=x*f;q.y-=y*f
   }
   const r=body[cycle(i-1)],smooth=.105*turn;
   p.x+=(r.x+q.x-2*p.x)*smooth;p.y+=(r.y+q.y-2*p.y)*smooth;
   if(pass%3===2){
    const px=p.x,py=p.y;
    push(p,Math.min(26,base*.55));
    const padding=Math.min(25,base*.52);
    p.x=clamp(p.x+(px-p.x)*depth,padding,pageW-padding);
    p.y=clamp(p.y+(py-p.y)*depth,padding,pageH-padding)
   }
  }
 }
 for(const p of body){
  const friction=.94+.06*ease(free(p)/26);
  p.vx=clamp((p.x-p.oldX)/dt60,-24,24)*friction;
  p.vy=clamp((p.y-p.oldY)/dt60,-24,24)*friction
 }
}
// A pupil can only occupy an exposed ring. Paint it at that ring's depth,
// so a passing coil covers the pupil just as it covers the opening.
const pupils=[];
let lastLook=0,lookAt=null;
function updateEyes(rings){
 const dt=Math.min(.05,clock-lastLook);lastLook=clock;
 const visible=opened?ease((turn-.25)/.54):0;
 if(!visible){pupils.length=0;return}
 const min=clamp(base*.10,2.2,5);
 const candidates=[];
 for(let i=rings.length-1;i>=0;i--){
  const r=rings[i];
  if(r.ry<min||r.rx<min*1.32||r.ry/r.rx<.16)continue;
  let clearance=r.ry;
  for(let j=i+1;j<rings.length&&clearance>min*.62;j++){
   const s=rings[j],x=r.p.x-s.p.x,y=r.p.y-s.p.y;
   if(x*x+y*y>(s.rx+r.ry)**2)continue;
   const c=cos(s.angle),v=sin(s.angle);
   const d=Math.hypot((x*c+y*v)/s.rx,(y*c-x*v)/s.ry);
   clearance=Math.min(clearance,(d-1)*s.ry)
  }
  if(clearance<min*.62)continue;
  const score=Math.min(clearance,r.ry)*.6+r.rx*.23+Math.min(r.ry,25)*.32+i*.035;
  candidates.push({r,score,clearance})
 }
 candidates.sort((a,b)=>b.score-a.score);
 for(const eye of pupils){
  const pick=candidates.find(({r})=>dist(r.p,eye.p)<Math.max(28,base*.88)&&!r.eye);
  if(pick){
   eye.p=pick.r.p;eye.gap=pick.clearance;pick.r.eye=eye;
   eye.open=Math.min(1,eye.open+dt*5)
  }else eye.open-=dt*8
 }
 for(let i=pupils.length-1;i>=0;i--)if(pupils[i].open<=0)pupils.splice(i,1);
 for(const {r,clearance} of candidates){
  if(pupils.length===2)break;
  if(r.eye||clearance<min*.86||pupils.some(e=>dist(e.p,r.p)<base*1.6))continue;
  r.eye={p:r.p,open:.02,gap:clearance,x:0,y:0};pupils.push(r.eye)
 }
 for(const {eye,p,rx,ry,angle} of rings){
  if(!eye)continue;
  const aim=(!watching&&pointer)||lookAt;
  const dx=aim?aim.x-p.x:gaze.x*90,dy=aim?aim.y-p.y:gaze.y*90;
  const length=Math.max(32,hypot(dx,dy));
  const c=cos(angle),s=sin(angle);
  const u=(dx*c+dy*s)/length*.36*rx,v=(dy*c-dx*s)/length*.26*ry;
  const follow=1-Math.exp(-dt*13);
  eye.x+=(u*c-v*s-eye.x)*follow;eye.y+=(u*s+v*c-eye.y)*follow;
  const blink=pet.blink;
  eye.radius=Math.min(ry*.53,eye.gap*.72,base*.216)*visible*ease(eye.open);
  eye.blink=blink
 }
}
function pupil(eye,p){
 if(!eye||eye.radius<.15)return;
 ctx.save();ctx.clip();ctx.fillStyle=document.body.classList.contains('night')?'#ffc3a4':'#55200e';
 ctx.beginPath();ctx.ellipse(p.x+eye.x,p.y+eye.y,eye.radius,eye.radius*eye.blink,0,0,tau);ctx.fill();ctx.restore()
}
function render(){

 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,pageW,pageH);
 if(!opened){
  if(!birth)return;
  pose();body.length=0;
  const spread=ease(birth*1.35);
  for(const q of rest)body.push({x:pos.x+spread*q.x,y:pos.y+spread*q.y,z:q.z,vx:0,vy:0});
  if(birth<.16){
   ctx.beginPath();ctx.fillStyle=ink;ctx.arc(pos.x,pos.y,seedPoint.r*1.3+birth*32,0,tau);ctx.fill();
   ctx.globalAlpha=ease(birth/.16);
  }
 }
 if(!body.length)simulate(0);
 ctx.fillStyle=paper;ctx.strokeStyle=ink;ctx.lineWidth=1.07;
 const rings=[];
 for(let i=0;i<N;i++){
  const p=body[i],q=body[cycle(i+3)],r=body[cycle(i-3)],t=tau*i/N;
  const l=q.x-r.x,m=q.y-r.y,n=q.z-r.z;
  const head=Math.exp(-(Math.min(i,N-i)**2)/220)*turn;
  const width=base*(1+.062*turn*sin(phase*3.6-13*Math.min(i,N-i)*2/N))*(opened?1:.17+.83*ease(birth*1.45))*(.62+.112*cos(5*t-pet.time*1.7)+.06*cos(3*t+pet.time)+.24*head);
  const surface=Math.min(width,free(p));
  const rx=Math.max(.01,surface+depth*(width*.93-surface)),ry=rx*clamp(Math.abs(n)/(hypot(l,m,n)||1),.09+.15*turn,.99);
  rings.push({p,rx,ry,angle:Math.atan2(m,l)+PI/2})
 }
 rings.sort((a,b)=>a.p.z-b.p.z);updateEyes(rings);
 for(const {p,rx,ry,angle,eye} of rings){
  ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,angle,0,tau);ctx.fill();ctx.stroke();pupil(eye,p)
 }
 ctx.globalAlpha=1;
 if(depth>.001){
  ctx.save();ctx.globalCompositeOperation='destination-out';
  ctx.drawImage(outline.halo,0,0,pageW,pageH);
  ctx.globalAlpha=.24*depth;ctx.fillRect(0,0,pageW,pageH);
  ctx.restore()
 }
}
function loop(now){
 if(paused)return;
 const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;think(dt);if(opened){const steps=Math.ceil(dt*75);for(let i=0;i<steps;i++)simulate(dt/steps);}render();frame=requestAnimationFrame(loop)
}
function playback(restart=false){
 cancelAnimationFrame(frame);motion.setAttribute('aria-pressed',paused);motion.textContent=paused?'Resume motion':'Pause motion';
 if(restart||!pos)measure(true);
 if(!paused){last=performance.now();idle=clock;frame=requestAnimationFrame(loop)}
}
motion.onclick=()=>{paused=!paused;playback()};
quiet.onchange=()=>{paused=quiet.matches;playback(true)};
document.addEventListener('pointermove',e=>{
 if(paused||e.pointerType==='touch')return;
 const next={x:e.pageX,y:e.pageY};
 pet.gesture(next,e.timeStamp);
 if(pointer)pulse=Math.min(1,pulse+dist(next,pointer)*.0016);
 pointer=next;notice()
});
function invite(el,wait){
 clearTimeout(delay);delay=setTimeout(()=>{if(hovered===el&&target!==el&&!pet.shy)visit(el,null,false)},wait)
}
function leave(el){
 if(hovered!==el)return;
 hovered=null;clearTimeout(delay);
 if(!watching&&target===el)delay=setTimeout(()=>{if(!hovered&&!watching&&!pet.shy)driftClear()},290)
}
for(const el of links){
 el.onpointerenter=e=>{if(e.pointerType!=='touch'){hovered=el;notice();invite(el,115)}};
 el.onpointerleave=()=>leave(el);
 el.onfocus=()=>{if(el.matches(':focus-visible')){hovered=el;notice();invite(el,60)}};
 el.onblur=()=>leave(el)
}
document.addEventListener('pointerdown',e=>{
 if(paused||!opened||e.target.closest('a,button'))return;
 const tap={x:e.pageX,y:e.pageY};
 if(body.some(p=>dist(p,tap)<base*.85)&&!pet.shy)pet.pat();
 pointer=tap;notice();attentive=1;
 if(e.pointerType==='touch'&&!pet.shy)visit(null,tap,false)
});
document.documentElement.onpointerleave=()=>{pointer=null;if(hovered)leave(hovered)};
document.querySelector('#shape').onclick=()=>{
 mode=(mode+1)%4;pulse=1;
 if(paused){body.length=0;render()}
};
document.querySelector('#replay').onclick=()=>{scrollTo(0,0);paused=false;hovered=null;clearTimeout(delay);playback(true)};
sky.onclick=()=>{sky.setAttribute('aria-pressed',document.body.classList.toggle('night'));colors();render()};
document.fonts.ready.then(()=>{outline=inkMap(pageW,pageH,seed)});
window.addEventListener('resize',()=>{if(pageW!==document.documentElement.clientWidth||pageH!==document.body.offsetHeight){const prior=wake;measure();wake=prior}});
window.addEventListener('scroll',()=>{if(opened&&!paused){idle=clock-2;nextVisit=clock+1.6}},{passive:true});
playback(true)

// Uncurl in an adjacent opening, instead of expanding on the last word.
function driftClear(){
 if(paused||!opened)return;
 let best=pos,score=free(pos);
 for(let i=0;i<24;i++)for(const r of [60,120,180,240,300]){
  const n={x:pos.x+r*cos(i*tau/24),y:pos.y+r*sin(i*tau/24)};
  if(n.x<0||n.y<0||n.x>pageW||n.y>pageH)continue;
  const value=Math.min(extent,free(n))-.19*r;
  if(value>score){best=n;score=value}
 }
 if(best===pos)release();else visit(null,best,false)
}
