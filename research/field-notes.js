// One first look per study. Keep the chart and quotes live throughout.
// All positions come from the rendered figure, including wrapped phrases.
;(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const ease='cubic-bezier(.22,.65,.27,1)'
 const figures=new Map()
 let observer,started=false
 const events=new AbortController()
 const listen={capture:true,signal:events.signal}
 function stop(){
  observer?.disconnect()
  events.abort()
  for(const end of figures.values())end()
 }
 function finish(figure){
  figures.get(figure)?.()
 }
 function takeOver(event){
  const figure=event.target.closest?.('article>figure')
  if(figure)finish(figure)
 }

 function begin(figure,delay){
  observer?.unobserve(figure)
  const animations=[],cleanup=[]
  const end=()=>{
   figures.delete(figure)
   for(const a of animations)a.cancel()
   for(const fn of cleanup)fn()
   delete figure.dataset.observing
   if(!figures.size)stop()
  }
  figures.set(figure,end)
  figure.dataset.observing=''
  const animate=(el,keys,at,ms,easing=ease,fill='backwards')=>{
   if(el)animations.push(el.animate(keys,{duration:ms,delay:delay+at,easing,fill}))
  }
  const fade=(el,at,len=215)=>animate(el,[{opacity:0},{opacity:1}],at,len)
   function measurements(plot){
    const lines=[...plot.querySelectorAll('polyline')]
    const points=document.createElementNS(plot.namespaceURI,'g')
    points.setAttribute('aria-hidden','true')
    points.setAttribute('pointer-events','none')
    plot.insertBefore(points,lines[0])
    cleanup.push(()=>points.remove())
    // The existing endpoints become the two pen tips. Parameterize by
    // training step so that both series visit the same checkpoint together.
    const start=268,time=918
    for(const line of lines){
     const tip=line.nextElementSibling.nextElementSibling
     const values=Array.from(line.points)
     const first=values[0],last=values.at(-1)
     const total=line.getTotalLength()
     let length=0
     const stroke=[],path=[]
     for(const [i,p] of values.entries()){
      const prev=values[i-1]
      if(prev)length+=Math.hypot(p.x-prev.x,p.y-prev.y)
      const offset=(p.x-first.x)/(last.x-first.x)
      stroke.push({offset,strokeDasharray:total+'px '+total+'px',strokeDashoffset:Math.max(0,total-length)+'px'})
      path.push({offset,transform:'translate('+(p.x-last.x)+'px,'+(p.y-last.y)+'px)'})
      // Each measurement appears a moment before the trace reaches it.
      const mark=document.createElementNS(plot.namespaceURI,'circle')
      mark.setAttribute('cx',p.x)
      mark.setAttribute('cy',p.y)
      mark.setAttribute('fill',line.getAttribute('stroke'))
      mark.setAttribute('r',2.05)
      points.append(mark)
      animate(mark,[{opacity:0},{opacity:.89,offset:.34},{opacity:.86,offset:.71},{opacity:0}],
       start+time*offset-171,228,'linear','both')
     }
     animate(line,stroke,start,time,'linear')
     animate(tip,path,start,time,'linear')
     fade(tip,start-60,112)
     for(const text of [tip.nextElementSibling,tip.nextElementSibling.nextElementSibling])fade(text,start+time-38,183)
     const guide=line.nextElementSibling
     animate(guide,[{opacity:0},{opacity:.34}],start+time-44,177)
    }
    fade(figure.querySelector('output'),start+time,216)
    // Inspecting a chart regenerates its SVG. Release it before that happens.
    const inspect=()=>finish(figure)
    for(const type of ['pointermove','pointerleave','blur']){
     plot.addEventListener(type,inspect,true)
     cleanup.push(()=>plot.removeEventListener(type,inspect,true))
    }
    return 1035
   }

  function compare(pair){
   for(const [i,button] of [...pair.children].entries()){
    const phrase=button.querySelector('span'),bounds=button.getBoundingClientRect()
    const pieces=[...phrase.getClientRects()].filter(b=>b.width>0)
    const width=pieces.reduce((sum,b)=>sum+b.width,0)
    const old=phrase.style.borderBottomColor
    phrase.style.borderBottomColor='transparent'
    cleanup.push(()=>phrase.style.borderBottomColor=old)
    let at=320+i*307
    for(const b of pieces){
     const line=document.createElement('b')
     line.setAttribute('aria-hidden','true')
     line.className='reading-mark'
     Object.assign(line.style,{left:(b.left-bounds.left)+'px',top:(b.bottom-bounds.top-1)+'px',width:b.width+'px'})
     button.append(line)
     cleanup.push(()=>line.remove())
     const ms=345*b.width/width
     animate(line,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],at,ms)
     at+=ms
    }
    animate(button,[{opacity:0,filter:'blur(1.5px)'},{opacity:1,filter:'none'}],i*140,365)
   }
   return 829
  }

  function proposal(svg){
   const [direct,staged]=svg.querySelectorAll('path')
   const [from,via,to]=svg.querySelectorAll('text')
   // Reveal each existing dashed curve without converting a proposed
   // route into a solid measurement. Pause the lower branch at eight bits.
   const cut=x=>'inset(-50% '+(100-x/520*100)+'% -50% -5%)'
   fade(from,20)
   animate(direct,[{clipPath:cut(48)},{clipPath:cut(460)}],151,644,'ease-in-out')
   animate(staged,[{clipPath:cut(48)},{clipPath:cut(245),offset:.36},
    {clipPath:cut(258),offset:.56},{clipPath:cut(460)}],158,817,'linear')
   fade(via,413)
   fade(to,690)
   return 922
  }
  try{
   const plot=figure.querySelector('#plot')
   const pair=figure.querySelector('.pair')
   const route=figure.querySelector('.route')
   const at=plot?measurements(plot):pair?compare(pair):proposal(route)
   fade(figure,0,delay?275:192)
   const caption=figure.querySelector('figcaption')
   if(caption)fade(caption,at,243)
   Promise.allSettled(animations.map(a=>a.finished)).then(()=>{
    if(figures.get(figure)===end)end()
   })
  }catch(error){
   end()
   console.warn('Keeping the finished study visible',error)
  }
 }

 // Each figure owns its own lifetime, independent of the header. A scroll
 // can end the page turn and still bring the next study into view.
 function watch(lead=0){
  if(started||reduce.matches||!window.IntersectionObserver||location.hash)return
  try{if(sessionStorage.getItem('wes.lemni.paused')==='1')return}catch{}
  started=true
  const all=[...document.querySelectorAll('main>article>figure')]
  for(const figure of all)figures.set(figure,()=>{
   observer?.unobserve(figure)
   figures.delete(figure)
   delete figure.dataset.awaiting
   if(!figures.size)stop()
  })
  observer=new IntersectionObserver(entries=>{
   for(const {target,intersectionRatio,boundingClientRect} of entries){
    if(!target.hasAttribute('data-awaiting')||intersectionRatio<.12)continue
    delete target.dataset.awaiting
    if(document.hidden||boundingClientRect.top<innerHeight*.13)finish(target)
    else begin(target,0)
   }
  },{threshold:.12})
  for(const figure of all){
   const b=figure.getBoundingClientRect()
   if(b.bottom<=0||figure.contains(document.activeElement))finish(figure)
   else if(b.top<innerHeight-b.height*.12)begin(figure,lead)
   else{
    figure.dataset.awaiting=''
    observer.observe(figure)
   }
  }
  for(const type of ['pointerdown','click','focusin','keydown'])document.addEventListener(type,takeOver,listen)
  for(const type of ['pagehide','pageswap','hashchange','beforeprint'])window.addEventListener(type,stop,listen)
  reduce.addEventListener('change',stop,listen)
 }
 document.addEventListener('research-notes',()=>watch(725),{once:true})
 // Standalone visits have no moving paper to wait for. History returns
 // always show the finished notebook at the browser's restored position.
 window.addEventListener('pageshow',e=>{
  if(e.persisted||performance.getEntriesByType('navigation')[0]?.type==='back_forward')return
  requestAnimationFrame(()=>{
   if(document.documentElement.hasAttribute('data-research-build'))return
   watch(document.documentElement.hasAttribute('data-rebuild')?850:270)
  })
 },{once:true})
})()
