// Home → Research. Preserve the printed title and Figure 1 across documents.
;(()=>{
 const duration=2630
 const $=selector=>document.querySelector(selector)
 const glide='cubic-bezier(.19,.68,.21,1)'
 const slide='cubic-bezier(.53,.01,.2,1)'
 const clamp=x=>Math.max(0,Math.min(1,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const mix=(a,b,t)=>a+(b-a)*t

 function flight(canvas,source){
  const b=canvas.getBoundingClientRect(),unit=b.width/560
  const cx=b.left+b.width/2,cy=b.top+b.height/2
  const from=source||{x:cx,y:cy,w:b.width*.78,h:b.height*.84}
  const layer=document.createElement('canvas')
  layer.className='flying-grid'
  layer.setAttribute('aria-hidden','true')
  const left=Math.floor(Math.min(b.left,from.x-from.w/2)-32)
  const top=Math.floor(Math.min(b.top,from.y-from.h/2)-b.height*.38)
  const width=Math.ceil(Math.max(b.right,from.x+from.w/2)-left+32)
  const height=Math.ceil(Math.max(b.bottom,from.y+from.h/2)-top+b.height*.32)
  const ratio=Math.min(2.5,Math.max(1.5,devicePixelRatio))
  Object.assign(layer.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
  layer.width=Math.round(width*ratio);layer.height=Math.round(height*ratio)
  const ctx=layer.getContext('2d')
  ctx.setTransform(layer.width/width,0,0,layer.height/height,-left*layer.width/width,-top*layer.height/height)
  document.body.append(layer)
  const flat=[]
  const dot=(x,y,r)=>{
   ctx.moveTo(x+r,y)
   ctx.arc(x,y,r,0,Math.PI*2)
  }
  // The paper tilts in 3D, briefly showing depth via parallax, dot radii
  // and spacing. The last frame uses the relief's orthographic camera.
  function paint(ms,n,yaw,pitch,scale){
   const drift=smooth((ms-55)/995),turn=smooth((ms-188)/988)
   const lift=Math.sin(Math.PI*drift)
   const angle=yaw*smooth((ms-275)/903)
   const sine=Math.sin(angle),cosine=Math.cos(angle)
   const tilt=(Math.PI/2-pitch)*turn
   const perspective=Math.sin(Math.PI*turn)*.34
   const centerX=mix(from.x,cx,drift),centerY=mix(from.y,cy,drift)-lift*b.height*.105
   const spread=smooth((ms-83)/655)
   const side=unit*350*scale
   const offset=i=>side*(i/(n-1)-.5)
   const bright=smooth(ms/310)
   const r=mix(.89,1.32*unit,drift)+lift*(b.width<400?.32:.57)
   const project=(x,y)=>{
    const a=x*cosine-y*sine,v=x*sine+y*cosine
    const z=v*Math.sin(tilt),size=1/(1-z*perspective/side)
    return {x:centerX+a*size,y:centerY+v*Math.cos(tilt)*size,r:r*size}
   }
   ctx.clearRect(left,top,width,height)
   ctx.fillStyle='#213747'

   // Each center on the page belongs to exactly one measured patch.
   // Reuse that vertex for the filaments to prevent a second impression.
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=mix(((i+.5)/n-.5)*from.w,offset(i),spread)
    const y=mix(((j+.5)/n-.5)*from.h,offset(j),spread)
    flat[j*n+i]=project(x,y)
   }
   // Each filament grows from an actual vertex. The two families of
   // lines meet at the nodes before the measured heights are applied.
   if(ms>766){
    ctx.lineWidth=Math.max(.45,unit*.83)
    ctx.globalAlpha=.76
    ctx.strokeStyle='#203545'
    ctx.beginPath()
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const k=j*n+i,p=flat[k]
     function connect(q,start){
      const t=smooth((ms-start)/186)
      if(!t)return
      ctx.moveTo(p.x,p.y);ctx.lineTo(mix(p.x,q.x,t),mix(p.y,q.y,t))
     }
     if(i<n-1)connect(flat[k+1],766+8*i+5*j)
     if(j<n-1)connect(flat[k+n],880+6*i+5*j)
    }
    ctx.stroke()
   }
   ctx.globalAlpha=mix(source ? .18 : 0,1,bright)
   ctx.beginPath()
   for(const p of flat)dot(p.x,p.y,p.r)
   ctx.fill()
   ctx.globalAlpha=1
  }
  return {paint,remove:()=>layer.remove()}
 }

 function build(word,rules){
  const root=document.documentElement,canvas=$('.engraving canvas')
  const title=$('h1'),nav=$('body>nav')
  const sheet=$('.type-proof'),letters=sheet?[...sheet.children]:[]
  const animations=[],undo=[]
  const move=(el,frames,delay,duration,easing=glide)=>{
   if(el)animations.push(el.animate(frames,{delay,duration,fill:'backwards',easing}))
  }
  const fade=(el,at,len=285)=>move(el,[{opacity:0},{opacity:1}],at,len)
  const focus=(el,at,len=330)=>move(el,[
   {opacity:0,transform:'translateY(4px)',filter:'blur(1.25px)'},
   {opacity:1,transform:'none',filter:'none'}],at,len)
  function rule(el,side,sources,at){
   const rect=el.getBoundingClientRect()
   const p='border'+side+'Color',old=el.style[p],color=getComputedStyle(el)[p]
   const y=side==='Top'?rect.top:rect.bottom-1
   if(y>innerHeight)return
   el.style[p]='transparent'
   undo.push(()=>el.style[p]=old)
   if(!sources?.length)sources=[{x:rect.left,y,width:0}]
   const w=rect.width/sources.length
   for(const [i,source] of sources.entries()){
    const line=document.createElement('span'),x=rect.left+i*w
    line.setAttribute('aria-hidden','true')
    line.className='carried-rule'
    line.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;background:'+color
    document.body.append(line)
    undo.push(()=>line.remove())
    move(line,[{transform:'translate('+(source.x-x)+'px,'+(source.y-y)+'px) scaleX('+source.width/w+')',
     background:source.color||color},{transform:'none',background:color}],at+22*i,655,slide)
   }
  }
  function heading(){
   if(!letters.length){fade(title,48);return}
   const boxes=letters.map(el=>el.getBoundingClientRect())
   const width=boxes.at(-1).right-boxes[0].left
   const same=word?.glyphs?.map(g=>g.char).join('')===title.textContent.trim()
   for(const [i,el] of letters.entries()){
    const r=boxes[i],p=same?word.glyphs[i]:null
    const dx=p?p.x-r.left-r.width/2:0,dy=p?p.y-r.top-r.height/2:16
    const ratio=same?word.width/width:.94
    // Preserve the kerning of the complete word throughout the flight.
    move(el,[{transform:'translate('+dx+'px,'+dy+'px) scale('+ratio+')',opacity:same?1:0,color:word?.color||'var(--ink)'},
     {transform:'none',opacity:1,color:'var(--ink)'}],0,672,slide)
   }
  }
  function clean(){
   for(const a of animations)a.cancel()
   for(const fn of undo.splice(0))fn()
   delete root.dataset.sampling
  }
  try{
   heading()
   rule(nav,'Bottom',rules?.nav,0)
   fade(nav,85,310)
   focus($('header h1+p'),490,425)
   fade($('header h1+p i'),748,345)
   const articles=[...document.querySelectorAll('main>article')]
   // In the single-column layout, a second rule would slice through the
   // first study on the way up from Software. Carry Research's own rule.
   rule(articles[0],'Top',rules?.stacked?rules.upper.slice(0,1):rules?.upper,35)
   for(const [i,article] of articles.entries()){
    const at=395+i*155
    const copy=article.firstElementChild
    fade(copy.querySelector('small'),at-105)
    focus(copy.querySelector('h2'),at,355)
    for(const link of copy.querySelectorAll('a'))fade(link,at,225)
    focus(copy.querySelector('h2+p,.chapter p'),at+150)
    const replay=article.querySelector('.replay')
    if(replay){
     fade(replay.querySelector('a'),at+185,225)
     focus(replay.querySelector('p'),at+330)
     focus(replay.querySelector('blockquote'),at+520,445)
    }
    fade(copy.querySelector('p+p'),at+365,445)
   }
   fade($('footer'),985)
   fade($('.legend em'),1460,305)
   focus($('.legend span'),1660,450)
   const dots=flight(canvas,rules?.dots)
   const start=performance.now()
   undo.push(()=>{
    dots.remove()
    canvas.dispatchEvent(new CustomEvent('lay-grid',{detail:null}))
   })
   canvas.dispatchEvent(new CustomEvent('lay-grid',{detail:{...dots,start}}))
   document.dispatchEvent(new Event('research-notes'))
   root.dataset.sampling=''
   // Individual reveals finish before the figure takes its final look.
   let timer
   const finished=new Promise(resolve=>{
    timer=setTimeout(resolve,duration)
    undo.push(()=>{clearTimeout(timer);resolve()})
   })
   return {clean,finished}
  }catch(error){clean();throw error}
 }
 build.duration=duration
 window.buildResearch=build
})()
