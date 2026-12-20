const chart=document.querySelector('.timeline'),band=chart.querySelector('.band');
const lines=[...chart.querySelectorAll('line')],marker=chart.querySelector('#moment');
const initial=[[176,64],[59,132],[31,17]];
const points=[{el:marker,y:24}];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let lengths,now,play=false,frame,last,drag,near;
lines.forEach((line,i)=>{
 for(let j=0;j<2;j++){
  const el=document.createElementNS(chart.namespaceURI,'circle');
  const y=Number(line.getAttribute('y1'));
  for(const [key,value] of Object.entries({r:3.2,cy:y,class:'end',role:'slider',tabindex:0,
    'aria-label':'Interval '+(i+1)+(j?' end':' start')}))el.setAttribute(key,value);
  chart.append(el);points.push({el,i,j,y});
 }
});
function rhythm(i,j){
 return 1+(j?-.29:.24)*Math.sin((now-300)*Math.PI/100*(i+1))
}
function render(){
 marker.setAttribute('transform','translate('+now+' 0)');
 let left=0,right=600;
 for(const p of points){
  const {el,i,j}=p;
  p.min=p===points[0]?200:j?now+14:1;
  p.max=p===points[0]?400:j?599:now-14;
  p.x=now;
  if(p!==points[0]){
   p.x=clamp(now+(j?1:-1)*lengths[i][j]*rhythm(i,j),p.min,p.max);
   lines[i].setAttribute(j?'x2':'x1',p.x);
   el.setAttribute('cx',p.x);
   if(j)right=Math.min(right,p.x);else left=Math.max(left,p.x)
  }
  for(const [key,value] of Object.entries({min:p.min,max:p.max,now:p.x}))
   el.setAttribute('aria-value'+key,Math.round(value));
 }
 band.setAttribute('x',left);band.setAttribute('width',right-left);
 chart.classList.toggle('active',!!(play||drag||near||chart.querySelector(':focus-visible')))
}
function stop(){play=false;cancelAnimationFrame(frame)}
function reset(){stop();now=300;lengths=initial.map(a=>a.slice());render()}
function tick(t){
 now=Math.min(400,now+(t-last)/55);last=t;
 if(now>=400)stop();else frame=requestAnimationFrame(tick);
 render()
}
function toggle(){
 if(play)stop();
 else{if(now>=400)now=200;play=true;last=performance.now();frame=requestAnimationFrame(tick)}
 render()
}
function move(p,x){
 stop();x=clamp(x,p.min,p.max);
 if(p===points[0])now=x;
 else lengths[p.i][p.j]=Math.abs(x-now)/rhythm(p.i,p.j);
 render()
}
function local(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(chart.getScreenCTM().inverse())}
function closest(e){
 const {x,y}=local(e);
 let best=points[0],d=Math.hypot(x-now,y-24);
 for(const p of points.slice(1)){
  const distance=Math.hypot(p.x-x,p.y-y);
  if(distance<d&&distance<36){best=p;d=distance}
 }
 return best
}
function highlight(p){
 near?.el.classList.remove('near');near=p;near?.el.classList.add('near');render()
}
chart.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 const p=closest(e);
 drag={p,id:e.pointerId,start:e.clientX,offset:p.x-local(e).x,wasPlaying:play,moved:false};
 stop();chart.setPointerCapture(e.pointerId);highlight(p)
};
chart.onpointermove=e=>{
 if(!drag){if(e.pointerType==='mouse')highlight(closest(e));return}
 if(drag.id!==e.pointerId)return;
 if(Math.abs(e.clientX-drag.start)>3)drag.moved=true;
 if(drag.moved)move(drag.p,local(e).x+drag.offset)
};
chart.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 const {moved,wasPlaying,p}=drag;drag=null;
 if(!moved&&!wasPlaying&&p===points[0])toggle();
 highlight(null)
};
chart.onpointercancel=()=>{drag=null;highlight(null)};
chart.onpointerleave=()=>{if(!drag)highlight(null)};
chart.ondblclick=reset;
chart.onfocusin=render;
chart.onfocusout=()=>requestAnimationFrame(render);
chart.onkeydown=e=>{
 const p=points.find(p=>p.el===e.target);if(!p)return;
 const step=e.shiftKey?12:3;
 const x={ArrowLeft:p.x-step,ArrowUp:p.x+step,ArrowRight:p.x+step,ArrowDown:p.x-step,Home:p.min,End:p.max}[e.key];
 if(x!==undefined)move(p,x);
 else if(e.key==='Escape')reset();
 else if(e.key===' '||e.key==='Enter')toggle();
 else return;
 e.preventDefault()
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render()}});
reset()

// Borrow an endpoint for one beat. Never change the reader's interval settings.
let borrowed
function returnPoint(){
 if(!borrowed)return
 const {el,i,j,x}=borrowed
 el.setAttribute('cx',x)
 lines[i].setAttribute(j?'x2':'x1',x)
 borrowed=null
}
chart.addEventListener('lemni-touch',({detail})=>{
 returnPoint()
 if(!detail||play||drag||near||chart.matches(':focus-within,:hover'))return
 const p=points[detail.variant===1?4:1]
 const x=clamp(p.x+(p.j?1:-1)*detail.amount*24,p.min,p.max)
 const screen=new DOMPoint(x,p.y).matrixTransform(chart.getScreenCTM())
 detail.contact={x:screen.x,y:screen.y}
 if(detail.amount){
  borrowed=p
  p.el.setAttribute('cx',x)
  lines[p.i].setAttribute(p.j?'x2':'x1',x)
 }
})
chart.addEventListener('pointerdown',returnPoint,true)

// The second entrance sets seven real scale marks, leaving the intervals alone.
const ticks=[...chart.querySelectorAll('g:first-of-type > path')].slice(9,16)
let settingTicks=false
function restoreTicks(){
 if(!settingTicks)return
 for(const tick of ticks){
  for(const key of ['visibility','transform','stroke','stroke-width'])tick.removeAttribute(key)
 }
 settingTicks=false
}
chart.addEventListener('lemni-build',({detail})=>{
 if(!detail||play||drag||near||chart.matches(':focus-within,:hover'))return restoreTicks()
 const matrix=chart.getScreenCTM()
 if(!matrix)return restoreTicks()
 settingTicks=true
 const {seam,beat,hold,fade}=detail
 // The marks at x=90…150 share the ten-unit spacing of the ruler.
 const x=80+10*seam, lift=16*beat
 const contact=new DOMPoint(x,17-lift-12*hold).matrixTransform(matrix)
 detail.contact={x:contact.x,y:contact.y}
 for(const [i,tick] of ticks.entries()){
  if(seam<=i){
   tick.setAttribute('visibility','hidden')
   continue
  }
  const moving=seam<i+1
  const weight=fade*(1+clamp(i+2-seam,0,1))
  const dx=moving?x-(90+i*10):0,dy=moving?-lift:0
  tick.removeAttribute('visibility')
  tick.setAttribute('stroke','var(--mark)')
  tick.setAttribute('stroke-width',1+weight)
  tick.setAttribute('transform',`translate(${dx} ${24+dy}) scale(1 ${1+.4*weight}) translate(0 -24)`)
 }
})
chart.addEventListener('pointerdown',restoreTicks,true)
chart.addEventListener('focusin',restoreTicks,true)
