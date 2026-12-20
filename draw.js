const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),sky=document.querySelector('#sky');
const {PI,sin,cos,hypot}=Math,tau=PI*2,quiet=matchMedia('(prefers-reduced-motion: reduce)');
let mode=0,frame;
const size=2/3; // Scale Lemni in page coordinates without scaling the page or pointer.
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
const plate=document.querySelector('.plate'),call=document.querySelector('#call');
const graph=plate.querySelector('.space'),hint=document.querySelector('#hint');
let returning=false,phaseOffset=0,playing=false;
// A short, self-contained glance. Cursor motion never starts a visit.
let cursor=null,peekAt=Infinity,peek=0,peekRing=null,peekAim=null;
function restEyes(){
 peek=0;peekRing=peekAim=null;peekAt=clock+6+Math.random()*5
}
function glance(dt){
 const age=clock-peekAt;
 if(age>=2.15){restEyes();peekAt=clock+15+Math.random()*14}
 if(age>=0&&age<2.15&&!peekAim){
  peekAim=cursor||{x:opening.x-240,y:opening.y+(Math.random()-.5)*340};
  peekRing=body.reduce((best,p)=>p.z>best.z?p:best,body[0])
 }
 const lean=peekAim?ease(age/.65)*ease((2.15-age)/.82):0;
 peek=peekRing?ease((age-.26)/.36)*ease((1.74-age)/.38):0;
 const x=peekAim?peekAim.x-opening.x:0,y=peekAim?peekAim.y-opening.y:0;
 const d=Math.max(90,hypot(x,y)),amount=lean*.28;
 gaze.x+=(x/d*amount-gaze.x)*(1-Math.exp(-dt*8));
 gaze.y+=(y/d*amount-gaze.y)*(1-Math.exp(-dt*8))
}
function controls(){
 const text=playing?'Call Lemni home':'Invite Lemni out to play';
 call.setAttribute('aria-label',text);
 graph.setAttribute('aria-label',text);
 hint.hidden=!playing;
 graph.disabled=call.disabled=!opened||returning||paused;
}
function homeward(){
 if(!opened||paused)return;
 clearTimeout(delay);curiousAt=0;
 pointer=hovered=null;playing=false;
 visit(null,opening,false);returning=true;controls();
}
function atHome(){
 const away=opened&&dist(pos,opening)>extent*.88;
 plate.classList.toggle('away',away);
 if(returning&&!path.length){
  returning=false;pos=opening;release();pet.reset();restEyes();controls()
 }
}
function beginScene(){
 phaseOffset=Math.random()*tau;returning=playing=false;pointer=hovered=null;curiousAt=0;
 mode=0;clearTimeout(delay);restEyes();controls()
}
graph.onclick=call.onclick=()=>{
 if(!opened||paused||returning)return;
 if(playing){homeward();return}
 restEyes();playing=true;idle=clock;hovered=null;pointer=null;visitCount=0;
 controls();attentive=1;pulse=.8;
 const area=box(plate.getBoundingClientRect());
 const end=pageW<=760?{x:opening.x,y:area.b+54}:{x:area.x-32,y:opening.y+60};
 visit(null,end,false)
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&playing)homeward()});
function chooseOpening(){
 const r=box(document.querySelector('.space').getBoundingClientRect());
 return {x:(r.x+r.r)/2,y:(r.y+r.b)/2}
}
function release(){
 guide=null;trail.length=0;winding=0;
 target=null;path=[];previous={...pos,at:0};travel=0;starts=clock;watching=false
}
function visit(el,point,auto){
 if(!opened||paused||(!playing&&point!==opening))return;
 returning=false;watching=auto;investigate=point;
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
 const options=[...document.querySelectorAll('.entrylink, .preview, h1, footer a')].filter(el=>visible(el)&&el!==target&&el!==hovered);
 const nearby=options.filter(el=>{
  const b=box(el.getBoundingClientRect());
  return dist(pos,{x:b.x+40,y:b.y+20})>165
 });
 const choices=nearby.length?nearby:options;
 if(visitCount%3===0){visit(null,opening,true);return}
 if(choices.length){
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
  opened=true;release();restEyes();idle=clock-1.8;nextVisit=clock+2.2;
  controls()
 }
 if(!playing){
  if(returning)advance(dt);
  else {
   pet.step(dt*.14);idle=clock;pos=opening;
   interest*=Math.exp(-dt*7);glance(dt);pulse*=Math.exp(-dt*5)
  }
  return
 }
 if(clock-idle>22){homeward();return}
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
 extent=size*Math.min(pageW*.16,175,Math.max(70,freeSpaceHeight()*.46));
 ratio=Math.min(devicePixelRatio*1.35,2,3000/pageW);
 canvas.width=Math.round(pageW*ratio);canvas.height=Math.round(pageH*ratio);
 canvas.style.width=pageW+'px';canvas.style.height=pageH+'px';
  body.length=0;turn=interest=0;
 outline=inkMap(pageW,pageH,seed);
 if(restart||!opened){
  pet.reset();curiousAt=0;wake=clock;opened=paused;birth=paused?1:0;pos=paused?opening:seedPoint;visitCount=0;idle=clock;
 }else pos=opening;
 release();colors();
 if(restart)beginScene();else restEyes();
 seed.style.opacity=opened?'0':'1';controls();atHome();render()
}
function free({x,y}){
 return Math.max(0,outline.distance(x,y)-5)
}
// A low-cost route favors wider passages between the actual lines of text.
// Check the entire segment, including diagonal shortcuts past letter corners.
const trail=[];
function clearSegment(a,b){
 const steps=Math.ceil(dist(a,b)/3);
 for(let i=1;i<=steps;i++){
  const t=i/steps;
  if(outline.distance(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)<8)return false
 }
 return true
}
function route(el,point){
 target=el;
 let aim=point;
 if(el){
  const b=box((el.querySelector('strong')||el).getBoundingClientRect());
  aim={x:b.x+Math.min(58,(b.r-b.x)/2),y:(b.y+b.b)/2}
 }
 const step=pageW<600?6:11,cols=Math.floor(document.documentElement.clientWidth/step),rows=Math.floor(document.body.offsetHeight/step);
 const grid=Array.from({length:cols*rows},(_,i)=>{
  const n={x:(i%cols+.5)*step,y:(Math.floor(i/cols)+.5)*step,i,cost:Infinity};
  n.room=free(n);return n
 });
 const start=grid.reduce((a,b)=>dist(a,pos)<dist(b,pos)?a:b);
 start.cost=0;
 const queue=[{node:start,cost:0}];let best=start,score=Infinity;
 function enqueue(node){
  const item={node,cost:node.cost};
  let i=queue.length;
  while(i>0){
   const parent=(i-1)>>1;
   if(queue[parent].cost<=item.cost)break;
   queue[i]=queue[parent];i=parent
  }
  queue[i]=item
 }
 function nearest(){
  const first=queue[0].node,last=queue.pop();
  if(queue.length){
   let i=0;
   while(2*i+1<queue.length){
    let child=2*i+1;
    if(queue[child+1]?.cost<queue[child].cost)child++;
    if(queue[child].cost>=last.cost)break;
    queue[i]=queue[child];i=child
   }
   queue[i]=last
  }
  return first
 }
 while(queue.length){
  const n=nearest();if(n.done)continue;n.done=true;
  const delta=dist(n,aim);
  const rank=el?delta-1.76*Math.min(n.room,66*size)+n.cost*.012+(n.room<26*size?150:0):delta+Math.max(0,26*size-n.room)*2;
  if(rank<score){best=n;score=rank}
  if(!el&&delta<11&&n.room>18)break;
  for(const j of [-cols,0,cols])for(const k of [-1,0,1]){
   const v=grid[n.i+j+k];if(!v||v.done||Math.abs(v.x-n.x)>step)continue;
   if(v.room<4||!clearSegment(n,v))continue;
   const fee=1+Math.pow(15/v.room,2);
   const cost=n.cost+dist(n,v)*fee;
   if(cost<v.cost){v.cost=cost;v.prev=n;enqueue(v)}
  }
 }
 path=[];
 for(let n=best;n&&n!==start;n=n.prev)path.unshift(n);

 // Round bends only when both new segments fit.
 for(let i=1;i<path.length-1;i++){
  const a=path[i-1],b=path[i],c=path[i+1];
  const mid={x:(a.x+2*b.x+c.x)/4,y:(a.y+2*b.y+c.y)/4};
  if(clearSegment(a,mid)&&clearSegment(mid,c))path[i]=mid
 }
 if(point===opening&&clearSegment(best,opening))path.push({...opening});
 previous={...pos};travel=0;
 for(const n of path){travel+=dist(previous,n);n.at=travel;previous=n}
 previous={...pos,at:0};starts=clock;
 // Reverse the search so every trailing point has a way out of a corner.
 for(const v of grid){v.done=false;v.cost=Infinity;v.prev=null}
 best.cost=0;queue.length=0;enqueue(best);
 while(queue.length){
  const n=nearest();if(n.done)continue;n.done=true;
  for(const j of [-cols,0,cols])for(const k of [-1,0,1]){
   const v=grid[n.i+j+k];if(!v||v.done||v.room<4||Math.abs(v.x-n.x)>step||!clearSegment(n,v))continue;
   const cost=n.cost+dist(n,v)*(1+Math.pow(21*size/v.room,2));
   if(cost<v.cost){v.cost=cost;v.prev=n;enqueue(v)}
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
 for(let i=0;i<6&&node.prev&&clearSegment(p,node.prev);i++)node=node.prev;
 const factor=clamp(dist(p,pos)/135,1,2.5);
 return {x:goal.x+(p.x+(node.x-p.x)*factor-goal.x)*weight,y:goal.y+(p.y+(node.y-p.y)*factor-goal.y)*weight}
}
function advance(dt){
 const duration=Math.max(travel/(pageW<600?420:700),pace*(watching?.96+Math.min(1.7,travel/500):.43+Math.min(1.15,travel/705)));
 const u=clamp((clock-starts-anticipation)/duration,0,1);
 const at=travel*u*u*(3-2*u);
 while(path.length&&path[0].at<=at)previous=path.shift();
 if(path.length){
  const next=path[0],mix=(at-previous.at)/(next.at-previous.at);
  pos={x:previous.x+(next.x-previous.x)*mix,y:previous.y+(next.y-previous.y)*mix}
 }else pos=previous;
 if(!trail.length||dist(trail[0],pos)>2){
  trail.unshift({x:pos.x,y:pos.y});if(trail.length>160)trail.pop()
 }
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
 const clock=pet.time+phaseOffset;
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
// The two sides of the knot follow the same trail, with a small
// sinusoidal offset on each side that contracts as the gap narrows.
const spine=[];
let winding=0;
function followTrail(dt){
 winding+=((path.length?1:0)-winding)*(1-Math.exp(-dt*(path.length?6:3.6)));
 if(winding<.01||trail.length<2)return;
 let j=1,at=0;
 for(let k=0;k<=N/2;k++){
  const length=extent*k*4/N*winding;
  while(j<trail.length-1&&at+dist(trail[j-1],trail[j])<length){
   at+=dist(trail[j-1],trail[j]);j++
  }
  const a=trail[j-1],b=trail[j],d=dist(a,b)||1,t=clamp((length-at)/d,0,1);
  const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
  const room=outline.distance(x,y);
  const wave=Math.min(room*.32,base*.78)*sin(phase*3-8*k/N);
  spine[k]={x,y,nx:(b.y-a.y)/d,ny:(a.x-b.x)/d,wave,room}
 }
}
// Sample the closed spine every fourth ring. Spread contacts along the
// intervening rings so a single collision cannot put a kink in the tube.
const stride=4, count=N/stride;
const sx=new Float64Array(count),sy=new Float64Array(count),sz=new Float64Array(count);
function separate(){
 sx.fill(0);sy.fill(0);sz.fill(0);
 const gap=1.42*base,limit=gap*gap;
 for(let i=0;i<count;i++){
  const p=body[i*stride];
  for(let j=i+5;j<count&&j-i<=count-5;j++){
   const q=body[j*stride],x=p.x-q.x,y=p.y-q.y,z=p.z-q.z;
   const d2=x*x+y*y+z*z;
   if(d2>=limit)continue;
   const d=Math.max(.01,Math.sqrt(d2));
   // Prefer to pass over/under rather than shove either strand into type.
   const weight=(gap-d)*.17/d;
   const dx=x*weight*.40,dy=y*weight*.40,dz=z*weight*2.15;
   sx[i]+=dx;sx[j]-=dx;sy[i]+=dy;sy[j]-=dy;sz[i]+=dz;sz[j]-=dz
  }
 }
 for(let i=0;i<count;i++){
  const gain=Math.min(1,base*.09/(Math.sqrt(sx[i]**2+sy[i]**2+sz[i]**2)||1));
  sx[i]*=gain;sy[i]*=gain;sz[i]*=gain
 }
 for(let i=0;i<N;i++){
  const p=body[i],a=Math.floor(i/stride),b=(a+1)%count,u=i%stride/stride;
  p.x+=sx[a]*(1-u)+sx[b]*u;
  p.y+=sy[a]*(1-u)+sy[b]*u;
  p.z+=sz[a]*(1-u)+sz[b]*u
 }
}
function bend(p,q,r,width){
 // Circumradius of a local arc. A tube thicker than its bend folds inward.
 const ax=q.x-p.x,ay=q.y-p.y,az=q.z-p.z;
 const bx=p.x-r.x,by=p.y-r.y,bz=p.z-r.z;
 const a=Math.sqrt(ax*ax+ay*ay+az*az),b=Math.sqrt(bx*bx+by*by+bz*bz);
 const sine=Math.sqrt(Math.max(0,.5-.5*(ax*bx+ay*by+az*bz)/(a*b||1)));
 const usable=(a+b)/Math.max(.01,4*sine);
 return width*(.70+.30*ease((usable/width-.55)/.95))
}
function simulate(dt){
 pose();
 if(!body.length)for(const p of rest)body.push({x:pos.x+p.x,y:pos.y+p.y,z:p.z,vx:0,vy:0});
 if(!dt)return;
 followTrail(dt);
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
 const orbit=size*interest*Math.min(1,free(pos)/(43*size));
 const nose={x:pos.x+orbit*(67*sin(phase)+20*gaze.x),y:pos.y+orbit*(26*cos(phase)+10*gaze.y)};
 pet.noseOffset(nose);

 for(let i=0;i<5;i++)push(nose,26*size);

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
  const hx=nose.x+size*(along*cos(angle)-width*sin(angle));
  const hy=nose.y+size*(along*sin(angle)+width*cos(angle));
  const ax=pos.x+q.x*bow+size*(gaze.x*(21+42*attentive)+turn*(26*wave-110*cos(angle))+loosen*(driftX*.58+110*cos(angle)+side*205+65*cos(back)));
  const ay=pos.y+q.y*bow+size*(gaze.y*(19+38*attentive)+turn*(26*cos(clock*1.61-8*f)-70*sin(angle))+loosen*(driftY*.65+70*sin(angle)-clearance*39));
  const goal={x:ax+(hx-ax)*front,y:ay+(hy-ay)*front};
  const guided=steer(p,goal);
  let wx=guided.x,wy=guided.y;
  const lane=spine[Math.abs(j)];
  let squeeze=0;
  if(winding>.01&&lane&&trail.length>1){
   squeeze=winding*(.58+.42*(1-ease((lane.room-20)/extent)));
   const spread=lane.wave+Math.min(lane.room*.25,base*.85)*sin(tau*j/N);
   wx+=(lane.x+lane.nx*spread-wx)*squeeze;
   wy+=(lane.y+lane.ny*spread-wy)*squeeze
  }
  // Catch up on longer trips without making the resting knot stiffer.
  const lag=ease((dist(p,pos)-extent*1.08)/(extent*1.32));
  const spring=.083*squeeze+(1-turn)*.035+turn*(.0025+.005*loosen+.003*pull+.145*front**5+(.004+.012*ease((pageW-375)/650))*lag);
  p.oldX=p.x;p.oldY=p.y;
  const damping=(.82-.075*front)**dt60;
  const step=Math.min(23,Math.max(2,free(p)*.55));
  p.x+=clamp(p.vx*damping+(wx-p.x)*spring*dt60,-step,step)*dt60;
  p.y+=clamp(p.vy*damping+(wy-p.y)*spring*dt60,-step,step)*dt60;
  p.z+=(q.z*(1-front)+front*base*1.45-p.z)*(1-Math.exp(-dt*6))
 }
 // Limit local strain, leaving slack for broad bends and reversals.
 for(let pass=0;pass<9;pass++){
  if(pass%3===0)separate();
  for(let k=0;k<N;k++){
   const i=pass%2?k:N-1-k,p=body[i],q=body[cycle(i+1)];
   const x=q.x-p.x,y=q.y-p.y,d=Math.sqrt(x*x+y*y);
   const limit=base*(.173+.025*turn);
   if(d>limit){
    const f=(d-limit)*.5/d;
    p.x+=x*f;p.y+=y*f;q.x-=x*f;q.y-=y*f
   }
   const r=body[cycle(i-1)],smooth=.025+.105*turn;
   p.z+=(r.z+q.z-2*p.z)*.17;
   p.x+=(r.x+q.x-2*p.x)*smooth;p.y+=(r.y+q.y-2*p.y)*smooth;
   if(pass%3===2){

    push(p,Math.min(26,base*.55)*(1-.43*winding));
    const padding=Math.min(10,base*.38);
    p.x=clamp(p.x,padding,pageW-padding);
    p.y=clamp(p.y,padding,pageH-padding)
   }
  }
 }
 for(let idx=0;idx<N;idx++){
  const p=body[idx];
  // Do not let a spring correction fling a ring through a thin stroke.
  const lane=spine[Math.min(idx,N-idx)];
  if(winding>.04&&lane&&trail.length>1){
   const dx=p.x-lane.x,dy=p.y-lane.y,d=hypot(dx,dy);
   const room=Math.max(2,lane.room-8);
   if(d>room){
    const correction=(1-room/d)*ease(winding/.45);
    p.x-=dx*correction;p.y-=dy*correction
   }
  }
  const delta=hypot(p.x-p.oldX,p.y-p.oldY);
  const safe=Math.max(0,outline.distance(p.oldX,p.oldY)-6);
  if(delta>safe&&winding<.45&&outline.distance(p.x,p.y)<7){
   p.x=p.oldX+(p.x-p.oldX)*safe/delta;
   p.y=p.oldY+(p.y-p.oldY)*safe/delta
  }
  const friction=.91+.07*ease(free(p)/26);
  p.vx=clamp((p.x-p.oldX)/dt60,-24,24)*friction;
  p.vy=clamp((p.y-p.oldY)/dt60,-24,24)*friction
 }
}
// A pupil can only occupy an exposed ring. Paint it at that ring's depth,
// so a passing coil covers the pupil just as it covers the opening.
const pupils=[];
let lastLook=0,lookAt=null,third=null;
function updateEyes(rings){
 const dt=Math.min(.05,clock-lastLook);lastLook=clock;
 const visible=opened?ease((turn-.25)/.54):0;
 if(!visible){pupils.length=0;third=null;return}
 const min=clamp(base*.10,1.05,5);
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
 // Let a third opening earn its pupil. Follow the same bend as it moves,
 // and close it a little before the two neighboring openings crowd it.
 const clearPair=pupils.length===2&&pupils.every(e=>e.open>.65);
 const roomy=({r,clearance},hold)=>!r.eye&&clearance>=min*(hold?.69:.84)
  &&r.ry>=min*(hold?1:1.11)
  &&pupils.every(e=>dist(e.p,r.p)>base*(hold?1.28:1.60));
 if(third){
  const slot=candidates.find(c=>roomy(c,true)&&dist(c.r.p,third.p)<Math.max(13,base*.8));
  if(slot){
   third.p=slot.r.p;third.gap=slot.clearance;slot.r.eye=third;
   const wide=playing&&clearPair&&turn>.55&&pupils.every(e=>dist(e.p,third.p)>base*1.42);
   third.open=clamp(third.open+dt*(wide?5:-6.5),0,1);
  }else third.open-=dt*9;
  if(third.open<=0)third=null
 }
 if(!third&&playing&&clearPair&&turn>.68){
  const slot=candidates.find(c=>roomy(c,false));
  if(slot)third={p:slot.r.p,open:.01,gap:slot.clearance,x:0,y:0}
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
 atHome();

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
 ctx.fillStyle=paper;ctx.strokeStyle=ink;ctx.lineWidth=.87;
 const rings=[];
 for(let i=0;i<N;i++){
  const p=body[i],q=body[cycle(i+3)],r=body[cycle(i-3)],t=tau*i/N;
  const l=q.x-r.x,m=q.y-r.y,n=q.z-r.z;
  const head=Math.exp(-(Math.min(i,N-i)**2)/220)*turn;
  const nominal=base*(1+.062*turn*sin(phase*3.6-13*Math.min(i,N-i)*2/N))*(opened?1:.17+.83*ease(birth*1.45))*(.62+.112*cos(5*t-pet.time*1.7)+.06*cos(3*t+pet.time)+.24*head);
  const desired=opened?bend(p,body[cycle(i+6)],body[cycle(i-6)],nominal):nominal;
  const width=p.width=opened?(p.width??desired)*.74+desired*.26:desired;
  const rx=Math.max(.01,Math.min(width,free(p))),ry=Math.min(rx,Math.max(
   rx*clamp(Math.abs(n)/(hypot(l,m,n)||1),.09+.15*turn,.99),
   .68*Math.max(dist(p,body[cycle(i-1)]),dist(p,body[cycle(i+1)]))
  ));
  rings.push({p,rx,ry,angle:Math.atan2(m,l)+PI/2})
 }
 rings.sort((a,b)=>a.p.z-b.p.z);updateEyes(rings);
 if(peek>0&&!playing&&!returning){
  // Let the same foreground coil open and close without jumping between strands.
  const r=rings.find(r=>r.p===peekRing);
  if(r){
   const dx=peekAim.x-r.p.x,dy=peekAim.y-r.p.y,len=Math.max(60,hypot(dx,dy));
   r.ry+=peek*Math.max(0,r.rx*.42-r.ry);
   const reach=r.ry*.36;
   r.eye={x:dx/len*reach,y:dy/len*reach,radius:Math.min(3.9,r.ry*.48)*peek,blink:peek}
  }
 }
 for(const {p,rx,ry,angle,eye} of rings){
  ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,angle,0,tau);ctx.fill();ctx.stroke();pupil(eye,p)
 }
 ctx.globalAlpha=1;

}
function loop(now){
 if(paused)return;
 const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;think(dt);if(opened){const steps=Math.ceil(dt*90);for(let i=0;i<steps;i++)simulate(dt/steps);}render();frame=requestAnimationFrame(loop)
}
function playback(restart=false){
 cancelAnimationFrame(frame);motion.setAttribute('aria-pressed',paused);motion.textContent=paused?'Resume motion':'Pause motion';
 if(restart||!pos)measure(true);controls();
 if(!paused){last=performance.now();if(!restart)idle=clock;frame=requestAnimationFrame(loop)}
}
motion.onclick=()=>{paused=!paused;playback()};
quiet.onchange=()=>{paused=quiet.matches;playback(true)};
document.addEventListener('pointermove',e=>{
 if(!playing&&!paused&&e.pointerType!=='touch')cursor={x:e.pageX,y:e.pageY};
 if(!playing||paused||e.pointerType==='touch'||e.target.closest('footer button,#call'))return;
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
 el.onpointerenter=e=>{if(playing&&e.pointerType!=='touch'&&clock-wake>.2){hovered=el;notice();invite(el,115)}};
 el.onpointerleave=()=>leave(el);
 el.onfocus=()=>{if(playing&&el.matches(':focus-visible')){hovered=el;notice();invite(el,60)}};
 el.onblur=()=>leave(el)
}
document.addEventListener('pointerdown',e=>{
 if(!playing||paused||!opened||e.target.closest('a,button'))return;
 const tap={x:e.pageX,y:e.pageY};
 if(body.some(p=>dist(p,tap)<base*.85)&&!pet.shy)pet.pat();
 pointer=tap;notice();attentive=1;
 if(e.pointerType==='touch'&&!pet.shy)visit(null,tap,false)
});
document.documentElement.onpointerleave=()=>{cursor=null;pointer=null;if(hovered)leave(hovered)};
sky.onclick=()=>{sky.setAttribute('aria-pressed',document.body.classList.toggle('night'));colors();render()};
document.fonts.ready.then(()=>{outline=inkMap(pageW,pageH,seed)});
window.addEventListener('resize',()=>{if(pageW!==document.documentElement.clientWidth||pageH!==document.body.offsetHeight){const prior=wake;measure();wake=prior}});
window.addEventListener('scroll',()=>{if(playing&&!paused&&clock-wake>.4){idle=clock-2;nextVisit=clock+1.6}},{passive:true});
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
