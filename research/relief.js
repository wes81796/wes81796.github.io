// Fig. 1 — the first attention output projection, permanent pruning, seed 42.
;(() => {
 const canvas=document.querySelector('.engraving canvas')
 const ctx=canvas.getContext('2d')
 const readout=document.getElementById('matrix-readout')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const {width,values,step}=researchWeights
 const paper='#f8f6ef', ink='#213747', rust=getComputedStyle(document.body).getPropertyValue('--accent').trim()
 // Pearl ink is a brief reflection on the moving fold. Use the same
 // paper on either side of the wave, regardless of the sign of a weight.
 const pearl=Array.from({length:65},(_,i)=>{
  const t=i/64
  return i?'rgb('+[248-44*t,246-24*t,239-9*t].map(Math.round).join(',')+')':paper
 })
 const group=12, subdivisions=5
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
 const smooth=t=>t*t*(3-2*t)
 const index=(r,c,n)=>r*n+c

 // Only the overview is pooled. Zooming uses the actual signed float in each cell.
 function grid(patch){
  const stride=patch?1:group, size=patch?group:width/group
  const nodes=[]
  let peak=0
  for(let i=0;i<size*size;i++){
   const row=(patch?.row||0)+Math.floor(i/size)*stride, col=(patch?.col||0)+i%size*stride
   let total=0,zeros=0
   for(let y=row;y<row+stride;y++)for(let x=col;x<col+stride;x++){
    const weight=values[index(y,x,width)]
    total+=weight
    if(weight===0)zeros++
   }
   const value=total/(stride*stride)
   peak=Math.max(peak,Math.abs(value))
   nodes.push({row,col,value,zeros,i,x:0,y:0})
  }
  return {patch,size,nodes,scale:66/peak}
 }
 const overview=grid(null)
 let field=overview, selected=null, mouse=null, drag=null, transition=null
 let yaw=-.56, pitch=.342, desiredYaw=yaw, desiredPitch=pitch, elapsed=0
 let frame=0, last=0, onScreen=false, holdUntil=0
 let stitch=null,poke=null,small=false
 // A traveling fold raises each strip to its measured height. Once it
 // settles, the ordinary rotation and picking use the unmodified mesh.
 let raiseAt=null,raisePace=1,arrival=null
 canvas.addEventListener('lay-grid',({detail})=>{
  arrival?.remove()
  arrival=detail
  raiseAt=null
  elapsed=Math.max(elapsed,.86)
  if(arrival){
   selected=mouse=null
   holdUntil=arrival.start+1780
  }else canvas.parentElement.style.removeProperty('--graph-paper')
  draw()
 })
 document.addEventListener('reassemble',({detail:{pace}})=>{
  raisePace=pace
  if(!reduced.matches&&!field.patch&&!selected&&!stitch)raiseAt=performance.now()+295*pace
 })
 new ResizeObserver(([entry])=>{small=entry.contentRect.width<455;draw()}).observe(canvas)

 function local(point,box){
  return {x:(point.x-box.left)*560/box.width-280,y:(point.y-box.top)*300/box.height-150}
 }
 function screen(point,box){
  return {x:box.left+(point.x+280)*box.width/560,y:box.top+(point.y+150)*box.height/300}
 }
 // Hand the transition the projected front edge of the actual grid.
 canvas.addEventListener('proof-points',({detail:{samples,count}})=>{
  draw()
  const box=canvas.getBoundingClientRect(),n=field.size
  for(let i=0;i<count;i++){
   const row=Math.round(i*(n-1)/(count-1))
   samples.push(screen(field.nodes[row*n+n-1],box))
  }
 })
 function nearest(p){
  let closest=null,min=Infinity
  for(const n of field.nodes){
   if(n.hidden)continue
   const distance=(p.x-n.x)**2+(p.y-n.y)**2
   if(distance<min){min=distance;closest=n}
  }
  return closest
 }

 // Work back from row 7 to the corner. These are the measured vertices
 // along the front edge, so the stitches become part of the actual surface.
 canvas.addEventListener('lemni-build',({detail})=>{
  if(!detail){stitch=null;draw();return}
  if(!stitch){
   stitch={seam:0,fade:1}
   // Establish the full projection before reading the first contact point.
   elapsed=Math.max(elapsed,.86)
   draw()
  }
  const box=canvas.getBoundingClientRect()
  const {seam,beat,hold,fade}=detail
  const placed=Math.floor(seam),f=seam-placed
  const last=field.nodes[(7-placed)*field.size]
  const next=field.nodes[Math.max(0,6-placed)*field.size]
  const lift=beat+hold
  stitch.seam=seam
  stitch.fade=fade
  stitch.x=last.x+(next.x-last.x)*f-17-14*lift
  stitch.y=last.y+(next.y-last.y)*f-5-12*lift
  detail.contact=screen(stitch,box)
 })
 canvas.addEventListener('lemni-touch',({detail})=>{
  if(!detail){poke=null;return}
  const box=canvas.getBoundingClientRect(),p=local(detail.from,box)
  if(!poke||poke.again!==detail.again)poke={node:nearest(p),again:detail.again}
  const n=poke.node,d=Math.max(1,Math.hypot(p.x-n.x,p.y-n.y))
  poke.dx=(n.x-p.x)*detail.amount*19/d
  poke.dy=(n.y-p.y)*detail.amount*19/d
  detail.contact=screen(n,box)
 })

 // Monotone cubic interpolation keeps the wire between two measured values.
 function curve(a,b,c,d,t){
  const slope=(l,r)=>l*r<=0?0:2*l*r/(l+r)
  const u=1-t
  return b+(c-b)*smooth(t)+t*u*(u*slope(b-a,c-b)-t*slope(c-b,d-c))
 }
 function section(list,jump,n,k,out){
  for(let i=0;i<n-1;i++){
   const a=list[k+Math.max(0,i-1)*jump],b=list[k+i*jump]
   const c=list[k+(i+1)*jump],d=list[k+Math.min(n-1,i+2)*jump]
   for(let j=0;j<subdivisions;j++)out.push(curve(a,b,c,d,j/subdivisions))
  }
  out.push(list[k+(n-1)*jump])
 }
 function relief(g){
  const n=g.size, count=(n-1)*subdivisions+1
  const values=g.nodes.map(node=>node.value*g.scale),rows=[],samples=[]
  for(let y=0;y<n;y++)section(values,1,n,y*n,rows)
  for(let x=0;x<count;x++)section(rows,count,n,x,samples)
  // Dense grid is column-major. The points at exact multiples are measured nodes.
  g.surface=samples.map((height,i)=>({
   u:350*(Math.floor(i/count)/(count-1)-.5),v:350*((i%count)/(count-1)-.5),height,x:0,y:0
  }))
  g.count=count
 }
 relief(overview)

 function line(a,b){
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
 }
 function circle(n,r,fill,border,w=.8){
  ctx.beginPath();ctx.arc(n.x,n.y,r,0,Math.PI*2)
  ctx.fillStyle=fill;ctx.fill()
  if(border){ctx.lineWidth=w;ctx.strokeStyle=border;ctx.stroke()}
 }
 function note(text,x,y,align='left',color=ink){
  ctx.textAlign=align;ctx.font=(small?16:12)+'px Menlo,monospace'
  ctx.strokeStyle=paper;ctx.lineWidth=4;ctx.strokeText(text,x,y)
  ctx.fillStyle=color;ctx.fillText(text,x,y)
 }
 function draw(now=performance.now()){
  const cos=Math.cos(yaw),sin=Math.sin(yaw),rise=Math.sin(pitch),elevation=Math.cos(pitch)
  let open=1
  if(transition){
   const t=clamp((now-transition.start)/510,0,1)
   if(t>=.4&&field!==transition.next){
    field=transition.next;selected=transition.cursor;stitch=poke=null
    announce()
   }
   open=t<.4?1-smooth(t/.4):smooth((t-.4)/.6)
   if(t===1)transition=null
  }
  const {size:n,patch,surface,count,nodes}=field
  if(raiseAt!==null&&(now>raiseAt+600*raisePace||mouse||stitch||drag||transition||reduced.matches))raiseAt=null
  const intro=reduced.matches||stitch||mouse?1:smooth(Math.min(1,elapsed/.86))
  const lift=open*intro
  const scale=Math.min(1,139/(175*(Math.abs(cos)+Math.abs(sin))*rise+65*elevation))
  const proj=(a,b,h=0)=>({x:(a*cos-b*sin)*scale,y:((a*sin+b*cos)*rise-h*elevation)*scale})
  ctx.setTransform(2,0,0,2,560,300)
  ctx.clearRect(-280,-150,560,300)
  ctx.lineJoin='round';ctx.lineCap='round'
  // The travelling dots and this surface share a projection for the
  // handoff. Hold the plane level until all the cross threads meet.
  const ms=arrival?now-arrival.start:Infinity
  if(arrival&&ms<1270){
   arrival.paint(Math.max(0,ms),n,yaw,pitch,scale)
   return
  }
  if(arrival){
   if(!arrival.landed){arrival.remove();arrival.landed=true}
   canvas.parentElement.style.setProperty('--graph-paper',smooth(clamp((ms-1270)/755,0,1)))
  }
  const ripple=!reduced.matches&&((arrival&&ms<2325)||raiseAt!==null)
  const etched=smooth(clamp((ms-1270)/600,0,1))
  // Zero plane, projecting the two matrix indices.
  ctx.lineWidth=.65;ctx.strokeStyle=ink;ctx.globalAlpha=.35*etched
  ctx.setLineDash([2.6,4])
  for(const sign of [-1,1]){
   line(proj(sign*175,-195),proj(sign*175,195))
   line(proj(-195,sign*175),proj(195,sign*175))
  }
  ctx.setLineDash([])
  for(let i=0;i<n;i++){
   const t=350*(i/(n-1)-.5)
   line(proj(t,cos<0?-181:181),proj(t,cos<0?-187:187))
   line(proj(sin<0?-181:181,t),proj(sin<0?-187:187,t))
  }
  const coils=[]
  canvas.dispatchEvent(new CustomEvent('lemni-near',{detail:coils}))
  const box=coils.length&&canvas.getBoundingClientRect()
  const strand=coils.map(p=>local(p,box))
  for(const s of surface){
   s.x=(s.u*cos-s.v*sin)*scale
   // The far corner rises first. Positive and negative means keep their
   // sign and only the displacement changes, never the underlying values.
   const depth=arrival?(s.u*sin+s.v*cos)/(175*(Math.abs(sin)+Math.abs(cos))):0
   const rowLift=arrival?smooth(clamp((ms-1280-255*(depth+1))/535,0,1))*open:
    raiseAt===null?lift:smooth(clamp(((now-raiseAt)/raisePace-(s.u+175)*.6)/380,0,1))*open
   // Shade only the changing part of the lift, not the resting relief.
   if(ripple)s.sheen=4*rowLift*(1-rowLift)
   s.raised=s.height*rowLift
   s.y=((s.u*sin+s.v*cos)*rise-s.raised*elevation)*scale
   if(poke){
    const k=1200/Math.max(1200,((s.x-poke.node.x)**2+(s.y-poke.node.y)**2)*1.7)
    s.x+=poke.dx*k*k;s.y+=poke.dy*k*k
   }
   if(strand.length){
    let near=1225,dx=0,dy=0
    for(const p of strand){
     const x=s.x-p.x,y=s.y-p.y,d=x*x+y*y
     if(d<near){near=d;dx=x;dy=y}
    }
    if(near<1225){
     const r=Math.sqrt(near), amount=11*(1-r/35)**2/Math.max(6,r)
     s.x+=dx*amount;s.y+=dy*amount
    }
   }
  }
  // Follow each vertex toward the camera through the sampled surface.
  // A higher intervening ridge covers both the dot and its pointer target.
  const dh=350*rise/((count-1)*elevation)
  for(const node of nodes){
   const u=(node.i%n)*subdivisions,v=Math.floor(node.i/n)*subdivisions
   const s=surface[u*count+v]
   node.x=s.x;node.y=s.y;node.hidden=false
   if(lift===0)continue
   for(let k=1;k<count*1.42;k++){
    const x=u+sin*k,y=v+cos*k
    if(x<0||x>=count-1||y<0||y>=count-1)break
    const a=Math.floor(x),b=Math.floor(y),at=a*count+b,fx=x-a,fy=y-b
    const h0=surface[at].raised*(1-fy)+surface[at+1].raised*fy
    const h1=surface[at+count].raised*(1-fy)+surface[at+count+1].raised*fy
    if(h0*(1-fx)+h1*fx-s.raised>k*dh+1.5){node.hidden=true;break}
   }
  }
  // Paint far cells first. One family of close-set rulings gives the mesh its grain.
  const missing=stitch?7-Math.floor(stitch.seam):0
  const m=subdivisions, dx=sin<0?-count:count, dy=cos<0?-1:1
  const corner=(dx<0?count*(count-1):0)+(dy<0?count-1:0)
  const cross=(start,step,move=true)=>{
   if(move){const p=surface[start];ctx.moveTo(p.x,p.y)}
   for(let k=1;k<=m;k++){const p=surface[start+k*step];ctx.lineTo(p.x,p.y)}
  }
  ctx.globalAlpha=1
  for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){
   if(missing&&x===(dx<0?n-2:0)&&(dy<0?n-2-y:y)<missing)continue
   const at=corner+m*(x*dx+y*dy),across=at+m*dx,down=at+m*dy
   ctx.beginPath()
   cross(at,dx);cross(across,dy,false);cross(down+m*dx,-dx,false);cross(down,-dy,false)
   ctx.closePath()
   const sheen=ripple?(surface[at].sheen+surface[across].sheen+
    surface[down].sheen+surface[down+m*dx].sheen)*.25:0
   ctx.fillStyle=pearl[Math.round(64*sheen)]
   ctx.fill()
   ctx.strokeStyle='rgba(32,53,69,.56)';ctx.lineWidth=.83;ctx.stroke()
   ctx.beginPath()
   for(let j=1;j<m;j++)cross(at+j*dy,dx)
   ctx.globalAlpha=etched
   ctx.strokeStyle='rgba(32,53,69,.48)';ctx.lineWidth=.66;ctx.stroke()
   ctx.globalAlpha=1
  }
  for(const node of nodes){
   if(node.hidden||node.i%n===0&&node.i/n<missing)continue
   const strong=Math.abs(node.value*field.scale)>43
   const empty=node.value===0
   if(etched<1&&(strong||empty)){
    circle(node,1.32,ink)
    ctx.globalAlpha=etched
   }
   circle(node,strong?1.32+1.53*etched:empty?1.95:1.32,empty?paper:strong?rust:ink,empty?ink:strong?paper:null)
   ctx.globalAlpha=1
  }
  if(stitch&&stitch.fade){
   ctx.globalAlpha=stitch.fade
   ctx.lineWidth=1.6;ctx.strokeStyle=rust
   const last=nodes[missing*n]
   ctx.beginPath()
   for(let j=7*m;j>=missing*m;j--){
    const p=surface[j]
    if(j===7*m)ctx.moveTo(p.x,p.y)
    else ctx.lineTo(p.x,p.y)
   }
   if(stitch.x!=null){
    ctx.quadraticCurveTo((last.x+stitch.x)/2,(last.y+stitch.y)/2+6,stitch.x,stitch.y)
   }
   ctx.stroke()
   for(let row=0;row<7;row++){
    const node=nodes[row*n]
    if(row<missing){
     // Empty sockets only. Each dot and its strip of mesh arrive together.
     circle(node,3.15,paper,'rgba(33,55,71,.47)',.9)
    }else{
     const fresh=1-clamp(stitch.seam-(7-row),0,1)
     circle(node,3.95+fresh*1.6,rust,paper,1.1)
    }
   }
   ctx.globalAlpha=1
  }
  if(poke)circle(poke.node,3.5,rust,paper)
  const focus=transition||drag?.moved?null:selected
  if(focus){
   const r=focus.x<0?1:-1,align=r===1?'right':'left'
   const a=proj(350*(focus.i%n/(n-1)-.5),350*(Math.floor(focus.i/n)/(n-1)-.5))
   ctx.lineWidth=1;ctx.strokeStyle=rust;ctx.setLineDash([2,3]);line(a,focus);ctx.setLineDash([])
   circle(focus,5.4,paper,rust,1.4);circle(focus,2.7,rust)
   note(label(focus),r*268,-122,align)
   note(describe(focus),r*268,-101,align,rust)
   if(!patch)note(focus.zeros+' of 144 zero',-r*268,132,r>0?'left':'right')
  }else{
   ctx.globalAlpha=.78*smooth(clamp((ms-1610)/446,0,1))
   const side=small?1:-1,align=small?'right':'left'
   note(patch?label(patch,true):width+' × '+width,side*266,-125,align)
   note(patch?'individual weights':'12 × 12 means',side*266,-104,align,rust)
   note('pruned · step '+step.toLocaleString('en-US'),-side*266,134,small?'left':'right')
  }
  ctx.globalAlpha=1
 }
 function label(node,area=!field.patch){
  const coord=v=>area?(v+1)+'–'+(v+group):String(v+1)
  return 'r '+coord(node.row)+'   c '+coord(node.col)
 }
 function describe(node){
  const v=node.value
  return (field.patch?'w ':'mean ')+(v===0?'0':(v>0?'+':'−')+Math.abs(v).toFixed(5))
 }
 function announce(){
  canvas.setAttribute('aria-pressed',String(!!field.patch))
  readout.textContent=selected?label(selected)+', '+describe(selected):field.patch?'Individual weights, '+label(field.patch,true):'Overview, patch means'
 }
 function change(touch=false){
  if(transition)return
  const next=field.patch?overview:grid(selected||overview.nodes[119])
  if(!next.surface)relief(next)
  const cursor=mouse||touch?null:field.patch||next.nodes[65]
  transition={next,cursor,start:performance.now()-(reduced.matches?520:0)}
  holdUntil=performance.now()+1400
  draw()
 }
 function animate(now){
  const delta=now-last
  if(delta>=31||drag||transition||stitch||arrival){
   const dt=Math.min(delta,65)/1000
   last=now;elapsed+=dt
   if(!mouse&&!selected&&!drag&&now>holdUntil&&!stitch&&!poke){
    desiredYaw+=dt*.083
   }
   const f=1-Math.exp(-dt*13)
   yaw+=(desiredYaw-yaw)*f;pitch+=(desiredPitch-pitch)*f
   draw(now)
  }
  frame=requestAnimationFrame(animate)
 }
 function sync(){
  cancelAnimationFrame(frame)
  if(!onScreen||document.hidden)return
  last=performance.now()
  if(reduced.matches){
   if(transition)transition.start-=520
   yaw=desiredYaw;pitch=desiredPitch;draw()
  }else frame=requestAnimationFrame(animate)
 }
 new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;sync()}).observe(canvas)
 document.addEventListener('visibilitychange',sync)
 reduced.addEventListener('change',sync)
 function inspect(e){
  if(transition||arrival)return
  elapsed=Math.max(elapsed,.86)
  mouse=local(e,canvas.getBoundingClientRect())
  const n=nearest(mouse)
  selected=Math.hypot(n.x-mouse.x,n.y-mouse.y)<36?n:null
  draw()
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||transition)return
  if(arrival)canvas.dispatchEvent(new CustomEvent('lay-grid',{detail:null}))
  inspect(e)
  drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false,start:performance.now()}
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return
  if(!drag){inspect(e);return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<5)return
  drag.moved=true
  desiredYaw=drag.yaw+dx*4/canvas.clientWidth
  desiredPitch=clamp(drag.pitch-dy*2/canvas.clientHeight,.12,1.35)
  if(reduced.matches){yaw=desiredYaw;pitch=desiredPitch;draw()}
 })
 canvas.addEventListener('pointerup',e=>{
  if(!drag||!e.isPrimary)return
  const {moved,start}=drag,touch=e.pointerType==='touch';drag=null
  // A held fingertip reads a value without also opening or dismissing a patch.
  if(!moved&&(!touch||performance.now()-start<380)&&(selected||field.patch))change(touch)
  if(touch||moved)clear()
 })
 function clear(){mouse=selected=drag=null;holdUntil=performance.now()+500;draw()}
 canvas.addEventListener('pointercancel',clear)
 canvas.addEventListener('pointerleave',()=>{if(!drag)clear()})
 canvas.addEventListener('blur',clear)
 canvas.addEventListener('keydown',e=>{
  const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-field.size,ArrowDown:field.size}[e.key]
  if(d){
   e.preventDefault()
   if(transition)return
   selected=field.nodes[clamp((selected?.i??0)+d,0,field.nodes.length-1)]
   mouse=null;announce();draw()
  }else if(e.key==='Enter'||e.key===' '||e.key==='Escape'&&field.patch){
   e.preventDefault();if(!e.repeat)change()
  }
 })
 canvas.addEventListener('click',e=>{if(e.detail===0)change()})
 draw()
})()
