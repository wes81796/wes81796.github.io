// Shared Three.js viewport used by the unmodified Bearings demo.
const T=THREE, $=s=>document.querySelector(s), reduced=matchMedia('(prefers-reduced-motion: reduce)')
function viewport(canvas,size){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2000)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 function render(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const sizeNow=renderer.getSize(new T.Vector2())
  if(sizeNow.x!==w||sizeNow.y!==h)renderer.setSize(w,h,false)
  camera.left=-size*w/h/2;camera.right=-camera.left
  camera.top=size/2;camera.bottom=-size/2
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  if(canvas.id==='terrain')canvas.dispatchEvent(new Event('lemni-terrain',{bubbles:true}))
 }
 canvas.addEventListener('lemni-sample',()=>renderer.render(scene,camera))
 new ResizeObserver(render).observe(canvas)
 return {scene,camera,render}
}

// A single worktop, seen in parallel projection. The two detachable controls
// and the registration lines stay in place while the drawing changes.
;(()=>{
 const canvas=$('#machine'),ctx=canvas.getContext('2d')
 const {cos,sin,PI,min,max,exp}=Math,tau=2*PI
 const names=['Contour map','Floor plan','Step sequencer']
 const dark=matchMedia('(prefers-color-scheme: dark)')
 const clamp=x=>min(1,max(0,x))
 const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)}
 const stage=(x,a=0,b=1)=>smooth((x-a)/(b-a))
 const lerp=(a,b,t)=>a+(b-a)*t
 const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(lerp(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)).toString(16).padStart(2,'0')).join('')
 let paper,ink,accent,lite,muted,tint,shadow,pale,red
 function palette(){
  const css=getComputedStyle(document.body)
  const color=name=>css.getPropertyValue('--'+name).trim()
  paper=color('bg');ink=color('ink');accent=color('accent')
  lite=mix(paper,ink,.21);muted=mix(paper,ink,.6);tint=mix(paper,ink,.07)
  shadow=mix(paper,ink,.36);pale=mix(paper,ink,.026);red=mix(paper,accent,.34)
 }
 const cursor={x:0,y:0,inside:0}
 let page=0,prior=0,start=performance.now()+90,frame,last=0,visible=true
 let dx=0,dy=0,focus=0,slide=0,top=22,theta,ax,ay,bx,by
 let first=true,pressed=false,autoTimer,tools
 // Only the incoming sheet uses this clock. Tool changes still pivot around
 // the completed tray and a direct visit keeps its short introduction.
 let building=null,age=Infinity
 let phase=0
 function plane(){
  const s=stage(age,475,1130)
  theta=(.63+dx*.105)*s
  const height=(.625+dy*.043)*stage(age,450,975)
  ax=1.2*cos(theta);ay=height*sin(theta)
  bx=-1.2*sin(theta);by=height*cos(theta)
 }
 function at(x,y,z=0){
  return [280+ax*(x-140)+bx*(y-95),173+ay*(x-140)+by*(y-95)-z]
 }
 function path(points,fill,stroke=ink,w=1,dashes=[]){
  ctx.beginPath()
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i]
   if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)
  }
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  if(stroke&&w){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.setLineDash(dashes);ctx.stroke()}
 }
 function line(a,b,c=ink,w=1,d=[]){path([a,b],null,c,w,d)}
 function dot([x,y],r,fill=ink,stroke,w=1){
  ctx.beginPath();ctx.arc(x,y,r,0,tau)
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.setLineDash([]);ctx.stroke()}
 }
 function mark(p,r=3,c=muted){
  const [x,y]=p;line([x-r,y],[x+r,y],c,.9);line([x,y-r],[x,y+r],c,.9)
 }
 function rect(x,y,z,w,d){
  return [at(x,y,z),at(x+w,y,z),at(x+w,y+d,z),at(x,y+d,z)]
 }
 function box(x,y,z,w,d,h,fill=paper,edge=ink,weight=1.1){
  const f=rect(x,y,z+h,w,d),b=rect(x,y,z,w,d)
  if(h>.2){
   path([b[2],b[3],f[3],f[2]],fill===accent?accent:lite,edge,weight)
   path([b[1],b[2],f[2],f[1]],fill===accent?ink:shadow,edge,weight)
  }
  path(f,fill,edge,weight)
 }
 function ellipse(x,y,z,r,fill,stroke=ink,w=1,from=0,to=tau){
  const pts=Array.from({length:41},(_,j)=>{const u=lerp(from,to,j/40);return at(x+r*cos(u),y+r*sin(u),z)})
  path(pts,fill,stroke,w)
 }
 function cyl(x,y,z,r,h,fill=paper){
  const p=at(x,y,z)
  ctx.save()
  ctx.fillStyle=fill===accent?accent:lite
  ctx.fillRect(p[0]-1.2*r,p[1]-h,2.4*r,h)
  ellipse(x,y,z,r,fill===accent?accent:lite,null,0,-theta,PI-theta)
  ellipse(x,y,z,r,null,ink,1,-theta,PI-theta)
  for(const s of [-1,1])line([p[0]+s*1.2*r,p[1]-h],[p[0]+s*1.2*r,p[1]])
  ellipse(x,y,z+h,r,fill,ink,1.15)
  ctx.restore()
 }
 function inset(f,x,y,z){
  ctx.save();const p=at(x,y,z)
  ctx.transform(ax,ay,bx,by,...p)
  f()
  ctx.restore()
 }
 function guides(){
  const r=rect(-7,-7,0,294,204)
  for(let i=0;i<4;i++){
   const a=r[i],b=r[(i+1)%4]
   const dd=i%2?28:38
   const x=(b[0]-a[0])/dd,y=(b[1]-a[1])/dd
   line([a[0]-3*x,a[1]-3*y],[b[0]+3*x,b[1]+3*y],muted,.75,[7,4,1,4])
   mark(a,3);mark([a[0]+3*x,a[1]+3*y],2)
   const high=at(i===0||i===3?-7:287,i<2?-7:197,top+17)
   high[1]=max(7,high[1])
   line(a,high,shadow,.82,[3,4])
   mark(high,3,muted)
  }
 }
 function tray(){
  const unfold=stage(age,425,725),bed=stage(age,540,860)
  const middle=stage(age,655,1040),surface=stage(age,780,1200)
  ctx.save()
  ctx.globalAlpha=unfold;guides()
  if(!bed){ctx.restore();return}
  ctx.globalAlpha=bed
  const dz=top*.48*middle
  // Two registration sheets below the active surface.
  const r=rect(0,0,-6,280,190)
  ctx.save()
  ctx.beginPath();r.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.clip()
  for(let j=-35;j<450;j+=4)line([j,301],[j+210,90],shadow,.73)
  ctx.restore()
  box(0,0,0,280,190,4*bed,tint)
  if(middle){
   ctx.save();ctx.globalAlpha=middle
   ctx.translate(-32*(1-middle),-21*(1-middle))
   box(0,0,dz,280,190,3.6,paper)
   ctx.restore()
  }
  if(!surface){ctx.restore();return}
  ctx.globalAlpha=surface
  ctx.translate(26*(1-surface),-36*(1-surface))
  const topEdge=at(280,190,top)
  line(topEdge,[topEdge[0],topEdge[1]+top],muted,.8,[2,3])
  box(0,0,top-3,280,190,3,pale,ink,1.4)
  // A common window edge and three cut-outs.
  path(rect(0,0,top,280,17),tint,ink,1)
  for(let i=0;i<3;i++)ellipse(10+10*i,8.5,top,2.5,i?paper:accent,i?ink:accent,.86)
  for(let i=0;i<3;i++)line(at(257,5+3*i,top),at(271,5+3*i,top),ink,1.2)
  for(let i=0;i<=22*stage(age,935,1370);i++){
   const x=8+i*12,y=i%5?181:177
   line(at(x,y,top),at(x,185,top),muted,.87)
  }
  for(let i=0;i<12*stage(age,890,1240);i++)line(at(7,29+12*i,top),at(i%5?10:14,29+12*i,top),muted,.87)
  const wave=stage(age,914,1450)*34
  for(let i=0;i<=20;i++)for(let j=0;j<=12;j++){
   if(i+j<wave)dot(at(20+12*i,26+12*j,top),.8*min(1,wave-i-j),lite)
  }
  ctx.restore()
 }
 function map(k){
  // Successive contours are cut from a pair of asymmetric hills.
  function hill(x,y,w,d,n,scale,rotation){
   const flank=(r,z)=>{
    const pts=[]
    for(let j=0;j<=100;j++){
     const a=j*tau/100
     const l=r*(1+.16*cos(3*a+rotation+r)+.085*sin(4*a+r)+.045*cos(8*a-2*r))
     pts.push(at(x+w*(l*cos(a)-.18*r),y+d*(l*sin(a)+.1*r),z))
    }
    return pts
   }
   for(let i=0;i<n;i++){
    const u=i/n,v=stage(k,.07+u*.36,.58+u*.42)
    if(!v)continue
    const z=top+(i+1)*scale*v*(1+.23*focus+.37*slide)
    const radius=(1-.87*u)*(.35+.65*v)
    const low=flank(radius,z-scale*v),high=flank(radius,z)
    path(low,lite,muted,.85)
    for(let j=0;j<low.length;j+=2)line(low[j],high[j],muted,.72)
    path(high,mix(paper,ink,.035+.07*(1-u)),ink,i%3?.86:1.38)
   }
  }
  hill(199,78,57,40,7,3.2,1.2)
  hill(102,104,75,59,12,4.7,.1)
  const z=top+56.4*(1+.23*focus+.37*slide)
  // The same projected pin is the physical contact for the spring.
  // Direct visits and tool changes keep their original independent timing.
  const pulling=building&&canvas.hasAttribute('data-hoist')
  const reveal=pulling?stage(age,1690,2110):stage(k,.78,1)
  if(reveal||pulling){
   const seat=pulling?top+56.4*stage(k,.38,.96)*(1+.23*focus+.37*slide):z
   const base=at(102,104,seat),p=at(102,104,seat+42*reveal)
   if(pulling)canvas.dispatchEvent(new CustomEvent('flag-eyelet',{detail:p}))
   if(pulling&&age<1210)return
   dot(base,2.5,accent)
   line(base,p,accent,1.9)
   const [x,y]=p,flag=(dx+1.7)*2
   ctx.save()
   if(pulling){
    const cloth=stage(age,1910,2160)
    ctx.translate(x,y);ctx.scale(cloth,cloth);ctx.translate(-x,-y)
   }
   path([p,[x+10,y-2],[x+20,y+1],[x+30,y-flag],[x+23,y+7],[x+30,y+13-flag],[x+20,y+15],[x+10,y+12],[x,y+14]],accent,accent,.8)
   ctx.restore()
   dot(p,2,paper,accent,1.35)
  }
  if(k>.92){
   const m=at(225,142,top)
   line(at(212,162,top),at(245,110,top),accent,1.3,[4,3])
   ellipse(225,142,top,9,paper,accent,1.4)
   dot(m,3,accent)
  }
 }
 function floor(k){
  const z=top,h=37*stage(k,0,.54)*(1+.09*focus)
  if(h>.1){
   box(14,24,z,252,5,h,paper)
   box(14,29,z,5,136,h,tint)
   box(19,32,z,78,17,19*stage(k,.14,.63),accent)
   box(220,30,z,6,23,h*.86)
   for(let i=0;i<3;i++){
    const x=152+i*20
    line(at(x,30,z+8*h/37),at(x,30,z+h*.82),ink,1.5)
   }
   for(let i=0;i<3;i++)cyl(35+i*24,59,z,6,12*stage(k,.15,.62))
  }
  function table(x,y,j){
   const t=stage(k,.14+j*.046,.61+j*.065)
   if(t===0)return
   const size=15*t,H=17*t,selected=j===2
   for(const s of [-1,1]){
    box(x-6,y+s*22-4,z,12,8,8*t,tint)
    box(x-6,y+s*26-1,z,12,2,14*t,selected?accent:paper)
    box(x+s*22-4,y-6,z,8,12,8*t,tint)
    box(x+s*26-1,y-6,z,2,12,14*t,selected?accent:paper)
   }
   cyl(x,y,z,4*t,H,tint)
   cyl(x,y,z+H,size,3*t,selected?accent:paper)
   if(t>.72)inset(()=>{
    ctx.font='bold 13px Menlo,monospace';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle=selected?paper:ink
    ctx.fillText(String(j+1),0,0)
   },x,y,z+H+3)
  }
  table(127,63,0);table(193,63,1);table(59,130,2);table(127,130,3);table(193,130,4)
  const v=stage(k,.44,.98)
  if(v){
   for(let i=0;i<3;i++)box(235,63+i*32,z,20,24,17*v,i===1?accent:paper)
   box(260,103,z,5,60,24*v)
   box(18,164,z,67,5,14*v)
   box(123,164,z,142,5,14*v)
   ellipse(85,164,z,32,null,muted,.9,-PI/2,0)
   line(at(85,164,z),at(85,132,z),ink,2)
  }
 }
 function sequence(k){
  const z=top,lit=1+Math.floor(clamp(.5+dx*.5)*13.99)
  const v=stage(k,0,.5)
  if(v){
   box(25,28,z,230,46,4*v,ink)
   const waveform=[]
   for(let i=0;i<=180;i++){
    const t=i/180
    const q=sin(9*t+phase)*sin(34*t+.9)+.25*sin(124*t)+.17*sin(9*t)
    waveform.push(at(30+220*t,51+14*q*v,z+5))
   }
   path(waveform,null,paper,1.25)
   line(at(30,51,z+5),at(250,51,z+5),lite,.8,[2,3])
   let x=33+15.2*lit
   line(at(x,29,z+5),at(x,72,z+5),red,1.4)
  }
  for(let j=0;j<5;j++){
   for(let i=0;i<15;i++){
    const p=stage(k,.1+.028*i+.026*j,.48+.028*i+.025*j)
    if(!p)continue
    const hit=(i+3*j)%5===1||(j===3&&i%4===1)||(j===4&&i%2===0)
    const shade=hit?accent:i===lit?ink:j===4?lite:paper
    box(23+i*15.8,86+j*17.2,z,12.7,13.6,(6+(hit?6:0))*p,shade,ink,.9)
   }
  }
 }
 function controls(k){
  // Two tool windows share a hinge with the surface below them.
  const pull=focus*9+slide*22
  function panel(origin,w,h,dir,draw){
   const t=dir>0?stage(age,955,1450):stage(age,1170,1630)
   if(!t)return
   const [x,y]=origin
   ctx.save();ctx.translate(x,y)
   if(t<1){
    ctx.globalAlpha=stage(t,0,.23)
    const pivot=dir>0?w:0
    ctx.translate(pivot,10);ctx.scale(t+.11*sin(PI*t),1);ctx.translate(-pivot,-10)
   }
   ctx.transform(.95,.28*dir,0,1,0,0)
   const corners=[[0,0],[w,0],[w,h],[0,h]]
   path(corners.map(([a,b])=>[a+4*dir,b+3]),shadow,ink,1.1)
   path(corners,paper,ink,1.35)
   path([[0,0],[w,0],[w,10],[0,10]],tint,ink,.96)
   for(let i=0;i<3;i++)dot([6+i*5,5],1.23,i?muted:accent)
   line([w-12,5],[w-5,5],ink,1.2)
   draw()
   ctx.restore()
  }
  const left=[47-13*slide+dx*4,190+pull*.35+dy*4]
  const right=[409+slide*16-dx*4,67-pull*.68+dy*3]
  function tether(a,b,c,begin){
   const t=stage(age,begin,begin+300)
   if(!t)return
   const along=(p,q,u)=>p.map((v,i)=>lerp(v,q[i],clamp(u)))
   const points=t<.5?[a,along(a,b,t*2)]:[a,b,along(b,c,t*2-1)]
   path(points,null,muted,.93,[3,3]);dot(a,2.6*min(1,t*4),paper,accent,1.6)
   if(t<1)dot(points.at(-1),2,accent)
  }
  const dialPoint=at(227,47,top)
  tether(dialPoint,[dialPoint[0],right[1]+19],[right[0]+4,right[1]+17],975)
  const basePoint=at(24,156,top)
  tether(basePoint,[basePoint[0]-27,basePoint[1]+17],[left[0]+37,left[1]+17],825)
  panel(left,88,68,1,()=>{
   for(let i=0;i<3;i++){
    const y=24+16*i
    line([10,y],[78,y],ink,1.06)
    const amount=[[.72,.29,.5],[.21,.55,.82],[.32,.79,.24]][tools][i]
    const x=10+68*clamp(.5+(amount-.5)*k+(i%2?dy:dx)*.16)
    for(let j=0;j<=8;j++)line([10+8.5*j,y-3],[10+8.5*j,y-5],muted,.8)
    dot([x,y],4.3,i===0?accent:paper,i===0?accent:ink,1.45)
   }
  })
  panel(right,82,79,-1,()=>{
   ctx.translate(41,45)
   const a=phase+.57*dx
   for(let i=0;i<32;i++){
    const s=i*PI/16,r=i%4?24:20
    line([r*cos(s),r*sin(s)],[27*cos(s),27*sin(s)],ink,i%4?.75:1.25)
   }
   dot([0,0],17,pale,ink,1.15)
   ctx.rotate(a)
   if(tools===0){
    path([[-5,0],[0,-20],[5,0]],accent,accent,1)
    path([[-5,0],[0,20],[5,0]],tint,ink,1)
   }else{
    line([0,3],[0,-16],accent,2.3)
    if(tools===1)line([0,0],[10,0],ink,1.7)
   }
   dot([0,0],2.8,paper,ink,1.2)
  })
 }
 function caption(){
  $('#tool').textContent=names[tools]
  document.querySelectorAll('.steps b').forEach((b,i)=>b.classList.toggle('active',i===tools))
 }
 function draw(now){
  frame=0
  if(!visible||document.hidden)return
  const dt=min(.05,(now-last)/1000)
  last=now
  const follow=reduced.matches?1:1-exp(-dt*8.5)
  dx+=((reduced.matches?0:cursor.x)-dx)*follow
  dy+=((reduced.matches?0:cursor.y)-dy)*follow
  focus+=((reduced.matches?0:cursor.inside)-focus)*follow
  age=building&&!reduced.matches?max(0,now-building.start):Infinity
  const progress=reduced.matches?1:building?clamp((age-920)/1250):clamp((now-start)/(first?1200:1510))
  const swap=first?progress:stage(progress,.16,.79)
  const current=first||progress>=.44?page:prior
  if(current!==tools){tools=current;caption()}
  const k=first?stage(progress,.15,1):progress<.44?1-stage(progress,0,.44):stage(progress,.44,1)
  slide=first?1-stage(progress,0,.68):sin(PI*swap)
  phase=lerp(prior*Math.PI*.5,page*Math.PI*.5,swap)+.66+slide*1.5
  top=(22+6*focus+17*slide)*stage(age,600,1080)
  plane()
  const scale=canvas.width/560
  ctx.setTransform(scale,0,0,scale,0,0)
  ctx.clearRect(0,0,560,311)
  ctx.lineJoin=ctx.lineCap='round'
  tray()
  ;[map,floor,sequence][tools](k)
  controls(k)
  const moving=Math.abs(dx-cursor.x)+Math.abs(dy-cursor.y)+Math.abs(focus-cursor.inside)>.005
  if(progress<1||moving&&!reduced.matches)wake()
 }
 function wake(){
  if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw)
 }
 function resize(){
  const width=Math.ceil(canvas.clientWidth*max(2,min(3,devicePixelRatio)))
  if(canvas.width!==width){
   canvas.width=width;canvas.height=Math.round(width*310/560)
  }
  wake()
 }
 function change(dir=1){
  clearTimeout(autoTimer)
  const now=performance.now()
  prior=tools??page
  page=(prior+dir+3)%3
  first=false;start=now;pressed=true
  wake()
 }
 function schedule(){
  clearTimeout(autoTimer)
  if(pressed||reduced.matches||!visible||document.hidden||cursor.inside)return
  // A single quiet rebuild hints at the hidden interaction, then rests.
  autoTimer=setTimeout(()=>change(),9400)
 }
 canvas.addEventListener('click',()=>change())
 canvas.addEventListener('keydown',e=>{
  if(e.repeat||![' ','Enter','ArrowRight','ArrowLeft'].includes(e.key))return
  e.preventDefault();change(e.key==='ArrowLeft'?-1:1)
 })
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||reduced.matches)return
  const r=canvas.getBoundingClientRect()
  cursor.x=2*(e.clientX-r.left)/r.width-1
  cursor.y=2*(e.clientY-r.top)/r.height-1
  cursor.inside=1;clearTimeout(autoTimer);wake()
 })
 canvas.addEventListener('pointerleave',()=>{
  cursor.x=cursor.y=cursor.inside=0;schedule();wake()
 })
 canvas.addEventListener('proof-points',({detail:{samples,count}})=>{
  const b=canvas.getBoundingClientRect()
  for(let i=0;i<count;i++){
   const [x,y]=at(8+264*i/(count-1),183,top)
   samples.push({x:b.left+b.width*x/560,y:b.top+b.height*y/310})
  }
 })
 document.addEventListener('reassemble',()=>{
  if(!pressed&&!reduced.matches){start=performance.now()+350;wake()}
 })
 canvas.addEventListener('assemble-board',({detail})=>{
  building=detail
  if(!detail&&first)start=performance.now()-1300
  if(frame)cancelAnimationFrame(frame)
  draw(performance.now())
 })
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule();wake()}).observe(canvas)
 new ResizeObserver(resize).observe(canvas)
 document.addEventListener('visibilitychange',()=>{schedule();wake()})
 for(const pref of [dark,reduced])pref.addEventListener('change',()=>{palette();schedule();wake()})
 new MutationObserver(()=>{palette();wake()}).observe(document.body,{attributes:true,attributeFilter:['class']})
 // The dropped drafting corner, seesaw and level still fit this plate.
 window.lemniTricks=window.lemniTricks.filter(t=>!['Back drive','One drop too many'].includes(t.name))
 palette();resize();plane()
})()
