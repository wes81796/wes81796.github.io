;(()=>{
 'use strict'
 const $=q=>document.querySelector(q)
 const {nights,results,series}=window.DREAM_DATA
 const {initial,grid,nights:matrices}=window.NIGHT_WEIGHTS
 const {PI,cos,sin}=Math
 const limit=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
 const smooth=v=>{const u=limit(v);return u*u*(3-2*u)}
 const mix=(a,b,t)=>a+(b-a)*t
 const integer=v=>Math.round(v).toLocaleString('en-US')
 const body=document.body,art=$('#landscape'),ctx=art.getContext('2d')
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 const still=$('#still'),slide=$('#night'),nest=$('#night-nest'),caption=$('#caption')
 const mobile=matchMedia('(max-width:760px)')
 const pauseKey='wes.lemni.paused'
 const $meta=$('meta[name=theme-color]')
 let paused=quiet.matches
 try{paused||=sessionStorage.getItem(pauseKey)==='1'}catch{}
 let night=false,shade=0,nightIndex=0,nightAge=0,manual=false
 let visible=true,last=0,raf=0,time=0,drag=null,offset=0,turn=0,tilt=0,view=0
 let ink,paper,rose,dim,skyColor
 let h=496
 const W=620
 function color(a,b,t){
  const rgb=a.map((v,i)=>Math.round(mix(v,b[i],t)))
  return '#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('')
 }
 // The dusk transition is timed so the page can't be left at half contrast.
 function palette(t){
  const swap=smooth((t-.45)/.1)
  paper=color([248,246,239],[24,35,50],t)
  ink=color([36,50,60],[246,239,223],swap)
  rose=color([139,48,71],[247,170,187],swap)
  dim=color([105,116,125],[155,173,193],swap)
  skyColor=color([178,97,105],[250,225,182],t)
  body.style.setProperty('--ink',ink)
  body.style.setProperty('--bg',paper)
  body.style.setProperty('--accent',rose)
  body.style.setProperty('--pupil',t>.5?'#ffdfdc':'#471328')
  $meta.content=paper
 }
 function formatNight(){
  const n=nights[nightIndex]
  slide.value=n.night
  slide.setAttribute('aria-valuetext','Night '+n.night+', '+integer(n.step)+' awake steps, '+n.updates+' dream updates')
  $('#number').textContent='Night '+String(n.night).padStart(2,'0')
  $('#timing').textContent=integer(n.step)+' awake · '+n.updates+' dream steps'
  $('#fragment').textContent='“'+n.fragment+'”'
  if(!paused&&night)$('#fragment').animate([{opacity:.15,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:680,easing:'ease-out'})
  $('.marks').querySelectorAll('i').forEach((el,i)=>{el.className=i===nightIndex?'now':i<nightIndex?'past':''})
  caption.textContent=night?'Attention weights, night '+n.night+'.':'Attention weights, awake.'
 }
 for(const n of nights)$('.marks').append(document.createElement('i'))
 function choose(i){
  nightIndex=i;nightAge=0;formatNight()
  if(paused)draw()
 }
 slide.oninput=()=>{manual=true;choose(+slide.value-1)}
 slide.onpointerdown=()=>{manual=true}
 // Monitoring the viewport also handles direct links, resizing and back navigation.
 function scene(){
  const r=$('#nights').getBoundingClientRect()
  const edge=night?20:0
  const active=scrollY>40&&r.top<innerHeight*(mobile.matches?.69:.59)+edge&&r.bottom>innerHeight*(mobile.matches?.44:.36)-edge
  if(active===night)return
  night=active;nightAge=0
  body.classList.toggle('asleep',night)
  if(night)nest.hidden=false
  if(paused||quiet.matches){shade=Number(night);palette(shade)}
  formatNight()
  nest.dispatchEvent(new CustomEvent('nightfall',{detail:{night,paused}}))
  if(!night)nest.hidden=true
  draw();start()
 }
 function controls(){
  body.classList.toggle('stopped',paused)
  still.setAttribute('aria-pressed',paused)
  still.setAttribute('aria-label',(paused?'Resume':'Pause')+' animation and night playback')
  still.firstElementChild.textContent=paused?'▷':'Ⅱ'
  if(paused){shade=Number(night);palette(shade);cancelAnimationFrame(raf);raf=0}
  nest.dispatchEvent(new CustomEvent('dream-motion',{detail:paused}))
  draw();start()
 }
 still.onclick=()=>{
  paused=!paused;manual=false
  try{if(paused)sessionStorage.setItem(pauseKey,'1');else sessionStorage.removeItem(pauseKey)}catch{}
  controls()
 }
 quiet.onchange=()=>{paused=quiet.matches;controls()}
 addEventListener('scroll',scene,{passive:true})
 addEventListener('pageshow',scene)
 // Scope smooth scrolling to the chapter link, leaving focus and scroll restoration native.
 $('.next').addEventListener('click',e=>{
  if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||paused||quiet.matches)return
  e.preventDefault()
  if(location.hash!=='#nights')history.pushState(null,'','#nights')
  $('#nights').focus({preventScroll:true})
  $('#nights').scrollIntoView({behavior:'smooth'})
 })
 // Bicubic interpolation through all 576 measured tile means. The same vertical
 // units and projection are used for the original and all ten checkpoint pairs.
 const divisions=6,N=(grid-1)*divisions+1
 function cubic(a,b,c,d,t){
  const slope=(l,r)=>l*r<=0?0:2*l*r/(l+r)
  return mix(b,c,smooth(t))+t*(1-t)*((1-t)*slope(b-a,c-b)-t*slope(c-b,d-c))
 }
 function stretch(line){
  const out=[]
  for(let j=0;j<grid-1;j++){
   const a=line[Math.max(0,j-1)],b=line[j],c=line[j+1],d=line[Math.min(grid-1,j+2)]
   for(let i=0;i<divisions;i++)out.push(cubic(a,b,c,d,i/divisions))
  }
  out.push(line[grid-1]);return out
 }
 function surface(samples){
  const dense=new Float32Array(N*N)
  const rows=Array.from({length:grid},(_,i)=>stretch(samples.slice(i*grid,(i+1)*grid)))
  for(let x=0;x<N;x++)stretch(rows.map(row=>row[x])).forEach((v,y)=>{dense[y*N+x]=v})
  return dense
 }
 const day=surface(initial)
 const stored=matrices.map(n=>({start:surface(n.before),end:surface(n.after)}))
 // Fit the camera to the same envelope for all ten nights. Changing a
 // checkpoint must never make the landscape itself appear to grow.
 const troughs=initial.map((_,i)=>Math.min(...matrices.map(m=>Math.min(m.before[i],m.after[i]))))
 const xs=new Float32Array(N*N),ys=new Float32Array(N*N)
 const skyPoints=Array.from({length:92},(_,i)=>[.06+.88*((i*.61803398875)%1),.06+.47*((i*.3169873)%1),i])
 function line(x,y,a,b,stroke,alpha=1,width=1){
  ctx.globalAlpha=alpha;ctx.strokeStyle=stroke;ctx.lineWidth=width
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 function dot(x,y,r,fill,alpha=1){
  ctx.globalAlpha=alpha;ctx.fillStyle=fill
  ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()
 }
 function horizon(t){
  const cx=451-7*t,cy=h*(.205-.029*t),radius=h*.085
  // An engraved sun moves behind the rim of the moon.
  for(const [u,v,i] of skyPoints){
   const x=u*W,y=v*h
   if(Math.hypot(x-cx,y-cy)<radius+10)continue
   const size=i%11===0?2.6:i%4===0?1.6:.93
   const glow=.18+.66*t*(.69+.31*sin(time*.83+i))
   if(i%11===0){
    const q=size*(1+t)
    line(x-q,y,x+q,y,skyColor,glow,1.1);line(x,y-q*1.4,x,y+q*1.4,skyColor,glow,1.15)
   }else dot(x,y,size,ink,glow*.85)
  }
  ctx.save()
  ctx.beginPath();ctx.arc(cx,cy,radius+10,0,2*PI)
  ctx.lineWidth=.9;ctx.strokeStyle=skyColor;ctx.globalAlpha=.57
  ctx.setLineDash([1.5,4]);ctx.stroke();ctx.restore()
  dot(cx,cy,radius,night&&t>.45?skyColor:rose)
  ctx.save()
  ctx.beginPath();ctx.arc(cx,cy,radius,0,2*PI);ctx.clip()
  for(let i=-6;i<=11;i++){
   const y=cy+radius*i/11
   line(cx-radius,y,cx+radius,y,paper,.7*(1-t),.55+1.86*(i+6)/17)
  }
  if(t>0)dot(cx+radius*(2.12-1.68*t),cy-radius*.28,radius*.96,paper)
  ctx.restore()
  for(const sign of [-1,1])for(const y of [10,h-16]){
   const x=310+sign*299
   line(x,y,x-sign*12,y,dim,.56);line(x,y,x,y+(y<20?12:-12),dim,.56)
  }
  const mid=h*(.61-.064*t)
  line(12,mid,608,mid,dim,.24)
  for(let i=0;i<=38;i++){
   const x=12+i*596/38,l=i%4===0?4:1.6
   line(x,mid-l,x,mid+l,dim,.4)
  }
 }
 function terrain(t){
  const {start,end}=stored[nightIndex]
  const replay=paused?1:smooth(nightAge/4.6)
  const yaw=-.31+.132*sin(time*.32)+turn,c=cos(yaw),s=sin(yaw)
  const lift=.183+.01*sin(time*.51)+tilt
  const breadth=267/(Math.abs(c)+Math.abs(s))
  const pitch=h*lift/(Math.abs(c)+Math.abs(s))
  // Leave space on the caption rule at night. Only the origin moves.
  const level=h*(.614-.036*t)
  // At steep viewing angles a valley can swing into the sleeping corner.
  // Ease the entire projection back just enough to keep that corner clear.
  let inset=0
  if(t>0)for(let i=0;i<troughs.length;i++){
   const u=i%grid*2/(grid-1)-1,v=Math.floor(i/grid)*2/(grid-1)-1
   const x=310+(u*c+v*s)*breadth
   const y=level+(v*c-u*s)*pitch-troughs[i]*h*14.4
   const limitY=h-(mobile.matches?84:78)
   if(x<153&&y>limitY)inset=Math.max(inset,Math.min((153-x)/(560-x),(y-limitY)/(y-h*.5)))
  }
  ctx.save()
  ctx.translate(560*inset*t,h*.5*inset*t)
  ctx.scale(1-inset*t,1-inset*t)
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
   const u=x*2/(N-1)-1,v=y*2/(N-1)-1
   const value=mix(day[i],mix(start[i],end[i],replay),t)
   xs[i]=310+(u*c+v*s)*breadth
   ys[i]=level+(v*c-u*s)*pitch-value*h*14.4
  }
  // Paint the far patches first. Smooth contours between sample rows give
  // the relief its engraved grain without flattening opposite-signed weights.
  const dir=s<0?1:-1,origin=dir>0?0:N-1
  const edge=(start,stride,move=false)=>{
   if(move)ctx.moveTo(xs[start],ys[start])
   for(let i=1;i<=divisions;i++){
    const at=start+i*stride;ctx.lineTo(xs[at],ys[at])
   }
  }
  const step=N*divisions
  ctx.lineJoin='round';ctx.lineCap='round'
  ctx.fillStyle=paper;ctx.strokeStyle=ink
  const small=art.clientWidth<445
  for(let y=0;y<grid-1;y++)for(let x=0;x<grid-1;x++){
   const k=y*step+origin+x*dir*divisions
   const far=k+dir*divisions,near=k+step
   ctx.beginPath();edge(k,dir,true);edge(far,N);edge(near+dir*divisions,-dir);edge(near,-N);ctx.closePath()
   ctx.globalAlpha=1;ctx.fill()
   ctx.lineWidth=small?1.24:.94;ctx.globalAlpha=.72;ctx.stroke()
   ctx.beginPath()
   for(let j=1;j<divisions;j+=small?2:1)edge(k+j*N,dir,true)
   ctx.lineWidth=small?1:.72;ctx.globalAlpha=small?.48:.47;ctx.stroke()
  }
  // Project a ray through closer rows before putting a dot on a measured peak.
  for(let row=0;row<grid;row++)for(let col=0;col<grid;col++){
   const i=(row*N+col)*divisions,weight=mix(day[i],mix(start[i],end[i],replay),t)
   if(weight<.0058)continue
   let hidden=false
   for(let j=1;j<2*N;j++){
    const u=col*divisions-j*s,v=row*divisions+j*c
    if(u<0||u>=N-1||v>=N-1)break
    const a=Math.floor(u),b=Math.floor(v),k=b*N+a
    const y=mix(mix(ys[k],ys[k+1],u-a),mix(ys[k+N],ys[k+N+1],u-a),v-b)
    if(y<ys[i]-1){hidden=true;break}
   }
   if(hidden)continue
   const r=(small?2.9:2.35)+weight*80+t*.45*cos(time*2+i)
   dot(xs[i],ys[i],r+.75,paper);dot(xs[i],ys[i],r,rose)
  }
  ctx.restore()
  ctx.globalAlpha=1
 }
 function draw(){
  const width=art.width
  ctx.setTransform(width/W,0,0,art.height/h,0,0)
  ctx.clearRect(0,0,W,h)
  horizon(shade);terrain(shade)
 }
 function tick(now){
  raf=0
  if(paused||document.hidden||(!visible&&shade===Number(night)))return
  if(now-last<31){raf=requestAnimationFrame(tick);return}
  const dt=Math.min(.12,(now-last)/1000)
  last=now
  if(shade!==Number(night)){
   shade=limit(shade+(night?1:-1)*dt*.87);palette(shade)
  }
  if(night){
   nightAge+=dt
   if(!manual&&nightAge>=8.4)choose((nightIndex+1)%10)
  }
  time+=dt*(1-.79*shade)
  turn+=(offset-turn)*(1-Math.exp(-dt*9))
  tilt+=(view-tilt)*(1-Math.exp(-dt*9))
  if(visible)draw()
  raf=requestAnimationFrame(tick)
 }
 function start(){
  if(raf||paused||document.hidden||(!visible&&shade===Number(night)))return
  last=performance.now();raf=requestAnimationFrame(tick)
 }
 art.onpointerdown=e=>{
  if(!e.isPrimary)return
  drag={x:e.clientX,y:e.clientY,angle:offset,pitch:view}
  art.setPointerCapture(e.pointerId)
 }
 art.onpointermove=e=>{
  if(!drag||!e.isPrimary)return
  offset=limit(drag.angle+(e.clientX-drag.x)/art.clientWidth*1.5,-.63,1.15)
  view=limit(drag.pitch+(e.clientY-drag.y)/art.clientHeight*.28,-.063,.085)
  if(paused){turn=offset;tilt=view;draw()}
 }
 art.onpointercancel=art.onlostpointercapture=art.onpointerup=()=>{drag=null}
 art.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return
  e.preventDefault()
  if(e.key==='Home'){offset=view=0}
  else{
   offset=limit(offset+(e.key==='ArrowLeft'?-.09:e.key==='ArrowRight'?.09:0),-.63,1.15)
   view=limit(view+(e.key==='ArrowUp'?-.02:e.key==='ArrowDown'?.02:0),-.063,.085)
  }
  if(paused){turn=offset;tilt=view;draw()}
 }
 new ResizeObserver(()=>{
  const scale=Math.min(devicePixelRatio*1.35,2.5)
  const r=art.getBoundingClientRect()
  if(!r.width||!r.height)return
  h=W*r.height/r.width
  art.width=Math.round(r.width*scale);art.height=Math.round(r.height*scale)
  scene();draw()
 }).observe(art)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)draw();start()}).observe(art)
 document.addEventListener('visibilitychange',start)
 // Match each seed separately before aggregating. The scale of the two bars
 // is common to every comparison and seed (the right edge is 50% forgotten).
 let comparison='matched'
 function compare(){
  const run=$('#run').value
  const subset=results.filter(r=>r.comparison===comparison&&(run==='all'||r.seed===+run))
  const scores=['lane','dream'].map(arm=>{
   const rows=subset.filter(r=>r.arm===arm)
   const avg=key=>rows.reduce((s,r)=>s+r[key],0)/rows.length
   return {story:avg('story'),howto:avg('howto'),forgotten:avg('forgotten'),total:avg('total')}
  })
  document.querySelectorAll('#bars .row').forEach((el,i)=>{
   const f=scores[i].forgotten
   el.querySelector('span').textContent=f.toFixed(2)+'%'
   el.querySelector('i').style.width=(2*f)+'%'
  })
  const [a,b]=scores
  $('#relative').textContent=((1-b.forgotten/a.forgotten)*100).toFixed(1)+'% less forgetting.'
  $('#cost').textContent=comparison==='matched'?
   'Reaching the same training loss took '+((b.total/a.total-1)*100).toFixed(1)+'% more updates with nights ('+integer(b.total)+' versus '+integer(a.total)+').':
   'Both models saw the same 5,120 batches of instructions. The model with nights had 152 extra updates on generated stories.'
  $('#losses').innerHTML=['story','howto'].map((k,i)=>'<tr><th scope="row">'+(i?'How-to':'Story')+'</th>'+scores.map(v=>'<td>'+v[k].toFixed(3)+'</td>').join('')+'</tr>').join('')
 }
 for(const btn of document.querySelectorAll('[data-match]'))btn.onclick=()=>{
  comparison=btn.dataset.match
  for(const b of document.querySelectorAll('[data-match]'))b.setAttribute('aria-pressed',b===btn)
  compare()
 }
 $('#run').onchange=compare
 // A pair of observations can have the same x coordinate. Keep the
 // before/after segments vertical to show exactly where replay happened.
 const historyPlot=$('#course'),pick=$('#compare-night')
 const x=s=>53+s/5120*529,y=f=>205-f*3.82
 const lines={lane:[],dream:[]}
 let plot=''
 for(const v of [0,10,20,30,40,50]){
  plot+='<path d="M53 '+y(v)+'H582" stroke="var(--rule)" stroke-dasharray="3 5"/><text x="42" y="'+(y(v)+5)+'" text-anchor="end">'+v+'%</text>'
 }
 for(const s of [0,1280,2560,3840,5120])plot+='<text x="'+x(s)+'" y="235" text-anchor="middle">'+integer(s)+'</text>'
 for(const r of series){
  lines.lane.push([x(r.step),y(r.lane)])
  lines.dream.push([x(r.step),y(r.dream)])
  const n=nights.find(n=>n.step===r.step)
  if(n)lines.dream.push([x(n.step),y(n.after)])
 }
 plot+='<path d="M'+lines.lane.join('L')+'" stroke="currentColor" stroke-width="2" stroke-dasharray="5 4"/>'
 plot+='<path d="M'+lines.dream.join('L')+'" stroke="var(--accent)" stroke-width="2.3"/>'
 for(const n of nights)plot+='<circle cx="'+x(n.step)+'" cy="'+y(n.after)+'" r="3.7" fill="var(--accent)"/>'
 historyPlot.innerHTML=plot+'<g class="replay" stroke="currentColor" stroke-width="2"><path stroke-width="1.4" stroke-dasharray="2 4" d="M0 10V205"/><circle fill="var(--bg)" r="5"/><circle fill="var(--accent)" r="5"/></g>'
 function inspectNight(){
  const n=nights[pick.value-1],target=historyPlot.querySelector('g')
  target.setAttribute('transform','translate('+x(n.step)+',0)')
  const [before,after]=target.querySelectorAll('circle')
  before.setAttribute('cy',y(n.before));after.setAttribute('cy',y(n.after))
  const text='Night '+n.night+' · '+integer(n.step)+' awake steps · '+n.before.toFixed(2)+'% → '+n.after.toFixed(2)+'%'
  $('#drop').textContent=text;pick.setAttribute('aria-valuetext',text)
 }
 pick.oninput=inspectNight
 $('#method').addEventListener('toggle',()=>{if($('#method').open){pick.value=nightIndex+1;inspectNight()}})
 palette(0);formatNight();compare();inspectNight();scene();controls()
})()
