const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const ink='#24384a',rust='#a04124',paper='#f6f4ec'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let target,phase=0,turn=0,frame,lastTime,elapsed=0,visible=false
const nodes=Array.from({length:44*14},(_,i)=>({u:i%44*Math.PI/22,v:Math.floor(i/44)*Math.PI/7,x:0,y:0}))
let poke=null
canvas.addEventListener('lemni-touch',({detail})=>{
 if(!detail){poke=null;return}
 const box=canvas.getBoundingClientRect()
 const x=560*(detail.from.x-box.left)/box.width-280
 const y=300*(detail.from.y-box.top)/box.height-150
 if(!poke||poke.again!==detail.again){
  const distance=n=>Math.hypot(n.x-x,n.y-y)
  const node=nodes.reduce((a,b)=>distance(a)<distance(b)?a:b)
  poke={node,again:detail.again}
 }
 const n=poke.node
 poke.amount=detail.amount
 const length=Math.max(1,Math.hypot(n.x-x,n.y-y))
 poke.x=(n.x-x)/length;poke.y=(n.y-y)/length
 detail.contact={x:box.left+(280+n.x)*box.width/560,y:box.top+(150+n.y)*box.height/300}
})
function draw(){
 ctx.setTransform(2,0,0,2,560,300)
 ctx.clearRect(-280,-150,560,300)
 function line(x,y,a,b,color=ink,w=.6){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
 }
 ctx.globalAlpha=.32
 ctx.setLineDash([3,4]);line(-264,0,264,0);line(0,-134,0,134);ctx.setLineDash([])
 for(let i=-250;i<=250;i+=10)line(i,-2,i,i%50?2:6)
 for(let i=-130;i<=130;i+=10)line(-2,i,i%50?2:6,i)
 // Counter-moving waves keep the outline quieter than the individual nodes.
 const time=elapsed
 const t=turn*.09+.23*Math.sin(time*.29)
 const drift=time*.027+.04*Math.sin(time*.43)
 const twist=turn+time*.095+.11*Math.sin(time*.61)
 for(const n of nodes){
  const u=n.u+drift
  const v=n.v+u*2+twist+.23*Math.sin(3*u-time*.53)
  const swell=1+.085*Math.sin(3*u-time*.71)+.037*Math.sin(time*.94+u)
  const radius=145+49*swell*Math.cos(v)
  const x=radius*Math.cos(u),z=radius*Math.sin(u)
  const y=z*.39+42*swell*Math.sin(v)+40*Math.sin(2*u+t+.4)
  const a=x*1.09+y*.2,b=y*.8-x*.18
  n.front=(z+200)/400
  const d=target?Math.hypot(a-target.x,b-target.y):Infinity
  const pull=d<110?.73*(1-d/110)**2:0
  n.x=a+(a-(target?.x||0))*pull*3
  n.y=b+(b-(target?.y||0))*pull*3
  n.hot=d<52
 }
 if(poke?.amount){
  const {x,y}=poke.node
  for(const n of nodes){
   const d=Math.hypot(n.x-x,n.y-y)
   const f=poke.amount*Math.exp(-d*d/2100)
   n.x+=poke.x*f*22;n.y+=poke.y*f*22
   n.hot ||= Math.abs(f)>.3
  }
 }
 nodes.forEach((n,i)=>{
  const next=nodes[i%44===43?i-43:i+1],across=nodes[(i+44)%nodes.length]
  const opacity=.16+.61*n.front,color=n.hot?rust:ink
  ctx.globalAlpha=opacity
  line(n.x,n.y,next.x,next.y,color,.78)
  // A travelling patch exchanges cross-links with the next column.
  const wave=Math.cos(3*n.u+n.v-time*.62)
  const mix=Math.max(0,Math.min(1,(wave-.65)/.32))
  if(mix<1){
   ctx.globalAlpha=opacity*(1-mix)
   line(n.x,n.y,across.x,across.y,color,.78)
  }
  if(mix>0){
   const diagonal=nodes[(i+44+(i%44===43?-43:1))%nodes.length]
   ctx.globalAlpha=opacity*mix
   line(n.x,n.y,diagonal.x,diagonal.y,color,.78)
  }
 })
 nodes.forEach((n,i)=>{
  const red=i%53===5||n.hot
  ctx.globalAlpha=red?1:.28+.67*n.front
  ctx.beginPath();ctx.arc(n.x,n.y,red?3.3:1.2,0,Math.PI*2);ctx.fillStyle=red?rust:ink;ctx.fill()
  if(red){ctx.strokeStyle=paper;ctx.lineWidth=.85;ctx.stroke()}
 })
 ctx.globalAlpha=1
}
function animate(now){
 const delta=now-lastTime
 if(delta>=32 || Math.abs(phase-turn)>.001){
  const dt=Math.min(delta,80)/1000
  elapsed+=dt
  lastTime=now
  turn+=(phase-turn)*(1-Math.exp(-5.4*dt))
  draw()
 }
 frame=requestAnimationFrame(animate)
}
function syncMotion(){
 cancelAnimationFrame(frame)
 if(reduced.matches){turn=phase;draw();return}
 if(!visible||document.hidden)return
 lastTime=performance.now()
 frame=requestAnimationFrame(animate)
}
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting
 syncMotion()
}).observe(canvas)
document.addEventListener('visibilitychange',syncMotion)
reduced.addEventListener('change',syncMotion)
function stir(){
 phase+=Math.PI/2
 if(reduced.matches){turn=phase;draw()}
}
canvas.onpointermove=e=>{
 const r=canvas.getBoundingClientRect()
 target={x:(e.clientX-r.left)*560/r.width-280,y:(e.clientY-r.top)*300/r.height-150}
 draw()
}
canvas.onpointerleave=()=>{target=null;draw()}
canvas.onclick=stir
canvas.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();stir()}}
draw()
document.querySelectorAll('.pair button').forEach(b=>b.onclick=()=>b.classList.toggle('marked'))

const runs=Object.values(records)
function mean(rows){return rows[0].map((_,i)=>rows.reduce((sum,row)=>sum+row[i],0)/rows.length)}
const curves=['plain','permanent'].map(key=>runs[0][key].map((_,i)=>mean(runs.map(r=>r[key][i]))))
const matched=mean(runs.map(r=>r.crossing))
const controls=document.querySelectorAll('.switch button'),plot=document.querySelector('#plot')
const X=s=>43+(s-5120)*386/10880,Y=v=>184-(v-2.2)*234
let equalLoss=false
// Match within each seed before averaging, as in the study.
function plainAtFit(index){
 return mean(runs.map(({plain,permanent})=>{
  const fit=permanent[index][1]
  const end=plain.findIndex(row=>row[1]<=fit)
  const a=plain[end-1],b=plain[end]
  const ratio=(fit-a[1])/(b[1]-a[1])
  return a.map((v,j)=>v+ratio*(b[j]-v))
 }))
}
function chart(index=curves[1].length-1){
 // At the first checkpoint the matching plain run is outside the displayed range.
 const min=equalLoss?1:0
 index=Math.max(min,index)
 const plain=equalLoss?(index===curves[1].length-1?matched:plainAtFit(index)):curves[0][index]
 const pair=[plain,curves[1][index]]
 const step=pair[1][0]
 plot.setAttribute('aria-valuemin',curves[1][min][0])
 let html=''
 const text=(x,y,str,c=ink,anchor='start')=>html+='<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="'+anchor+'">'+str+'</text>'
 const line=(x,y,a,b)=>html+='<path stroke="'+ink+'" opacity=".34" stroke-dasharray="2 3" d="M'+x+' '+y+' L'+a+' '+b+'"/>'
 for(let v of [2.2,2.4,2.6,2.8]){line(43,Y(v),429,Y(v));text(5,Y(v)+4,v)}
 for(let s of [5120,8000,12000,16000])text(X(s),204,s.toLocaleString('en-US'),ink,'middle')
 const close=Math.abs(Y(pair[0][2])-Y(pair[1][2]))<28
 curves.forEach((curve,i)=>{
  const color=i?rust:ink,[s,,v]=pair[i],x=X(s),y=Y(v)
  html+='<polyline fill="none" stroke-width="2" stroke="'+color+'" points="'+curve.map(([s,,v])=>X(s)+','+Y(v)).join(' ')+'"/>'
  line(x,y,x,184)
  html+='<circle cx="'+x+'" cy="'+y+'" r="5" stroke="'+paper+'" fill="'+color+'"/>'
  const labelY=close?107+i*42:y
  text(444,labelY-3,i?'Pruned':'Plain',color)
  text(444,labelY+12,v.toFixed(3),color)
 })
 plot.innerHTML=html
 plot.setAttribute('aria-valuenow',step)
 const steps=(equalLoss?'≈'+Math.round(plain[0]).toLocaleString('en-US')+' vs. ':'')+step.toLocaleString('en-US')
 const result=steps+' steps · '+(plain[2]<pair[1][2]?'Plain':'Pruned')+' has lower test loss.'
 plot.setAttribute('aria-valuetext',result)
 document.querySelector('output').textContent=result
}
controls.forEach((b,i)=>b.onclick=()=>{
 equalLoss=!!i
 controls.forEach(c=>c.setAttribute('aria-pressed',c===b))
 chart()
})
function inspect(e){
 const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse()).x
 chart(curves[0].reduce((best,p,i)=>Math.abs(X(p[0])-x)<Math.abs(X(curves[0][best][0])-x)?i:best,0))
}
plot.onpointerdown=plot.onpointermove=inspect
plot.onpointerleave=plot.onblur=()=>chart()
plot.onkeydown=e=>{
 const i=curves[0].findIndex(p=>p[0]===Number(plot.getAttribute('aria-valuenow')))
 const j={Home:0,End:curves[0].length-1,ArrowLeft:i-1,ArrowRight:i+1}[e.key]
 if(j!=null){e.preventDefault();chart(Math.max(0,Math.min(curves[0].length-1,j)))}
}
chart()
