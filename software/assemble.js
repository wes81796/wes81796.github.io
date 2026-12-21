// The incoming workbench. Measurements are taken once, in viewport pixels.
// The live canvas owns its projection. The ink on this sheet stops where
// the collapsed board starts, so the same rule appears to fold into a tray.
;(()=>{
 const duration=2940
 const $=s=>document.querySelector(s)
 const glide='cubic-bezier(.22,.69,.19,1)'
 const fit='cubic-bezier(.48,.015,.17,1)'
 // A narrow screen can't fit all the components during the page turn.
 // Seat only the unseen parts once on approach. Nothing waits for a scroll
 // to become usable, and direct links and history entries stay untouched.
 function belowFold(el){
  const b=el.getBoundingClientRect()
  return b.top+b.height*.16>innerHeight
 }
 function firstView(terrain,floor){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  if(reduced.matches||!('IntersectionObserver' in window))return
  const pending=[terrain,floor].filter(belowFold)
  if(!pending.length)return
  const events=new AbortController(),opts={signal:events.signal}
  const retire=()=>{observer.disconnect();events.abort()}
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    const node=entry.target
    if(!entry.isIntersecting||entry.intersectionRatio<.16||!pending.includes(node))continue
    forget(node)
    if(entry.boundingClientRect.top<innerHeight*.2||document.hidden||reduced.matches||$('.wide,dialog[open]'))continue
    if(node===terrain){
     terrain.dispatchEvent(new CustomEvent('assemble-terrain',{detail:{start:performance.now(),compact:true}}))
    }else seatTables(floor)
   }
  },{threshold:.16})
  function forget(node){
   observer.unobserve(node)
   const i=pending.indexOf(node)
   if(i!==-1)pending.splice(i,1)
   if(!pending.length)retire()
  }
  for(const node of pending){
   const region=node.closest('figure,.preview-floor')
   for(const type of ['pointerdown','focusin','click'])region.addEventListener(type,()=>forget(node),opts)
   observer.observe(node)
  }
  reduced.addEventListener('change',retire,opts)
  for(const type of ['pageswap','pagehide','hashchange'])window.addEventListener(type,retire,opts)
 }
 function seatTables(floor){
  const opening=[]
  const events=new AbortController(),opts={capture:true,signal:events.signal}
  const stop=()=>{events.abort();for(const a of opening)a.cancel()}
  for(const el of floor.querySelectorAll('.desk,.bardots b')){
   const delay=el.classList.contains('desk')?parseFloat(el.style.top)*3+parseFloat(el.style.left)*1.6:40
   opening.push(el.animate([{opacity:0,translate:'0 -7px'},{opacity:1,translate:'0 1px',offset:.8},
    {opacity:1,translate:'none'}],{delay,duration:215,easing:glide,fill:'backwards'}))
  }
  for(const type of ['pointerdown','keydown','pagehide','pageswap'])window.addEventListener(type,stop,opts)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',stop,opts)
  Promise.allSettled(opening.map(a=>a.finished)).then(stop)
 }
 function build(word,rules){
  const board=$('#machine'),root=document.documentElement
  const title=$('main h1'),nav=$('body>nav'),first=$('#bearings')
  const work=board.getBoundingClientRect(),head=title.getBoundingClientRect()
  const band=nav.getBoundingClientRect(),project=first.getBoundingClientRect()
  const sheet=$('.type-proof'),letters=sheet?[...sheet.children]:[]
  const animations=[],borders=[],parts=[]
  const travel=(el,frames,delay,duration,easing=glide,fill='backwards')=>{
   animations.push(el.animate(frames,{fill,easing,duration,delay}))
  }
  const fade=(el,delay,duration=270)=>travel(el,[{opacity:0},{opacity:1}],delay,duration)
  const show=(el,delay,duration=410)=>travel(el,[
   {opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}
  ],delay,duration)
  function hideEdge(el,side){
   const prop='border'+side+'Color',old=el.style[prop]
   el.style[prop]='transparent'
   borders.push(()=>{el.style[prop]=old})
  }
  const send=detail=>{
   board.dispatchEvent(new CustomEvent('assemble-board',{detail}))
   if(!detail||!belowFold(terrain))
    terrain.dispatchEvent(new CustomEvent('assemble-terrain',{detail}))
  }
  function clean(){
   for(const a of animations)a.cancel()
   for(const reset of borders)reset()
   for(const el of parts)el.remove()
   send(null)
   delete root.dataset.boardReady
  }
  function part(kind){
   const el=document.createElement('span')
   el.className=kind;el.setAttribute('aria-hidden','true')
   parts.push(el);document.body.append(el)
   return el
  }
  function rail(from,to,delay,time,persist=false){
   const line=part('bench-rail')
   line.style.width=to.width+'px'
   line.style.left=to.x+'px';line.style.top=to.y+'px'
   const orig=from||{x:to.x,y:to.y,width:0}
   const shift=(x,y,w)=>'translate('+x+'px,'+y+'px) scaleX('+w+')'
   const start=shift(orig.x-to.x,orig.y-to.y,orig.width/to.width)
   const color=to.color||'var(--rule)'
   line.style.color=color
   travel(line,[{transform:start,color:orig.color||color},{transform:'none',color}],delay,time,fit)
   if(!persist)travel(line,[{opacity:1},{opacity:0}],delay+time+65,225,'ease-in','both')
  }
  // The construction sheet is in viewport coordinates, as are the incoming
  // rules. The drawing is purely visual. Only the real controls receive input.
  const stacked=matchMedia('(max-width:760px)').matches
  const terrain=$('#terrain'),map=$('.map'),pilot=$('#pilot')
  const rect=el=>el.getBoundingClientRect()
  const range=document.createRange()
  function measureText(el){
   range.selectNodeContents(el)
   return range.getBoundingClientRect()
  }
  const steel='var(--draft-ink)',red='var(--accent)'
  const guides=document.createElementNS('http://www.w3.org/2000/svg','svg')
  guides.setAttribute('class','bench-guides')
  guides.setAttribute('aria-hidden','true')
  parts.push(guides)
  function path(d,ink=steel,width=.85){
   const el=document.createElementNS(guides.namespaceURI,'path')
   el.setAttribute('d',d)
   el.setAttribute('stroke',ink)
   el.setAttribute('stroke-width',width)
   guides.append(el)
   return el
  }
  function stroke(d,at,run,off,alpha=.4,color=steel){
   const pin=path(d,color)
   pin.setAttribute('pathLength',1)
   pin.setAttribute('stroke-dasharray','1 1')
   const key=(offset,n,easing)=>({offset,strokeDashoffset:String(n),opacity:n===0?alpha:0,easing})
   const life=off+320-at
   travel(pin,[key(0,1,fit),key(run/life,0,'linear'),key((off-at)/life,0,fit),key(1,-1,'linear')],at,life,'linear','both')
  }
  function latch(x,y,at,off){
   const mark=path('M'+(x-6)+' '+y+'h12 M'+x+' '+(y-6)+'v12',red,1.15)
   mark.style.transformOrigin=x+'px '+y+'px'
   travel(mark,[{opacity:0,transform:'rotate(-45deg) scale(.45)'},{opacity:.94,transform:'rotate(0deg) scale(1.25)',offset:.14},
    {opacity:.94,transform:'none',offset:.27},{opacity:.94,transform:'none',offset:.85},
    {opacity:0,transform:'scale(.3)'}],at,off-at,'linear','both')
  }
  function ticks(d,at,off,strength=.42){
   const marks=path(d,steel,1)
   travel(marks,[{opacity:0},{opacity:strength,offset:.22},{opacity:strength,offset:.85},{opacity:0}],at,off-at,'linear','both')
  }
  function register(){
   const left=band.left,right=band.right,top=band.bottom-1
   const gutter=(head.right+work.left)/2
   const gap=stacked?9:14,join=project.top,end=Math.min(innerHeight+2,project.bottom)
   // Calibration marks stay outside the text. No continuous edge to
   // confuse with the rules that remain after the drawing is finished.
   for(const side of [-1,1]){
    const x=side<0?left-gap:right+gap
    const delay=side<0?124:219,off=duration-(side<0?420:350)
    latch(x,top,delay+53,off)
    if(join<innerHeight)latch(x,join,800+side*34,off+125)
    const n=Math.floor((end-top)/10)
    for(let j=0;j<8;j++){
     let d=''
     for(let k=Math.floor(j*n/8)+1;k<=Math.floor((j+1)*n/8);k++){
      const y=top+10*k
      if(k<2||Math.abs(y-join)<21)continue
      const length=k%5===0?9:k%5===3?5:3
      d+='M'+x+' '+(Math.floor(y)+.5)+'h'+side*length
     }
     if(d)ticks(d,delay+110+j*80,off+j*50,.85)
    }
   }
   // Center marks point to the join rather than fencing off the columns.
   if(!stacked&&join<innerHeight+112){
    for(const sign of [-1,1]){
     for(let i=0;i<3;i++){
      const d='M'+(Math.floor(gutter)+.5)+' '+(join+sign*(16+i*31))
      ticks(d+'v'+sign*15+'m0 '+sign*5+'v'+sign*2,425+(2-i)*90,2110+i*80,.83)
     }
    }
    latch(gutter,join,692,2350)
   }
   // On phones the space above the title belongs to the moving spring.
   // Measure the illustration between its two upper brackets instead.
   const t=stacked?{left:work.x+work.width/14,right:work.right-work.width/14,width:work.width*6/7}:measureText(title)
   const y=stacked?work.top+work.height*45/310-15:Math.max(top+17,head.top-19)
   const mid=(t.left+t.right)*.5
   stroke('M'+t.left+' '+y+'H'+(mid-27),242,340,1200,.94,steel)
   stroke('M'+t.right+' '+y+'H'+(mid+27),242,340,1200,.94,steel)
   for(const [x,dir] of [[t.left,1],[t.right,-1]]){
    stroke('M'+x+' '+(y-5)+'v'+(stacked?24:head.height*.95+head.top-y),235,320,1100,.61)
    const tip=path('M'+(x+dir*5)+' '+(y-2.5)+'l'+(-dir*5)+' 2.5  '+(dir*5)+' 2.5',steel,1.2)
    travel(tip,[{opacity:0},{opacity:.88,offset:.22},{opacity:.88,offset:.8},{opacity:0}],410,930,'linear','both')
   }
   const dimension=part('bench-size')
   dimension.textContent=Math.round(t.width)+' px'
   Object.assign(dimension.style,{left:mid+'px',top:y+'px'})
   travel(dimension,[{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.78},{opacity:0}],410,955,'linear','both')
   // The alignment brackets are etched from the four registration points.
   const corner=$('.assembly path')
   travel(corner,[{strokeDasharray:'37 37',strokeDashoffset:37},{strokeDasharray:'37 37',strokeDashoffset:0}],470,550,fit)
   const ax=work.x+work.width*40/560,bx=work.right-work.width*40/560
   const ay=work.y+work.height*45/310,by=work.bottom-work.height*45/310
   for(const [x,y,dir] of [[ax,ay,1],[bx,by,-1]]){
    stroke('M'+(x-12*dir)+' '+y+'h'+dir*(.17*(bx-ax)+24),385,428,1420,.72)
    stroke('M'+x+' '+(y-12*dir)+'v'+dir*(by-ay+24),385,548,1660,.25)
    latch(x,y,476,1350)
   }
  }
  // Let type meet the guide with a small amount of mechanical overtravel.
  // Keep paragraph text and selection intact even when a line wraps.
  function stamp(el,at,dx=0){
   travel(el,[{opacity:0,transform:'translate('+dx+'px,-12px)',easing:fit},
    {opacity:1,transform:'translateY(1.6px)',offset:.73,easing:'ease-out'},
    {opacity:1,transform:'none'}],at,348,'linear')
  }
  function caption(el,at){
   const line=parseFloat(getComputedStyle(el).lineHeight)
   const edge=Math.max(1,Math.round(rect(el).height/line))
   const k=[]
   for(let i=0;i<=edge;i++){
    const left=100*(edge-i)/edge
    k.push({clipPath:'inset(0 -5px '+left+'% -5px)',easing:fit})
   }
   travel(el,k,at,Math.min(530,edge*126+85),'linear')
  }
  function article(section,at){
   const panel=section.firstElementChild
   const name=panel.querySelector('h2'),b=rect(name),t=measureText(name)
   const y=b.top+b.height*.87
   if(y<innerHeight+20){
    const x=b.left,extent=Math.min(b.right,t.right+29)
    stroke('M'+(x-8)+' '+y+'H'+extent,at-160,360,at+573,.82,steel)
    latch(extent,y,at+111,at+730)
   }
   stamp(panel.querySelector('small'),at-154,9)
   stamp(name,at,-12)
   stamp(panel.querySelector('.lead'),at+165,8)
   const paras=panel.querySelectorAll('p:not(.lead)')
   for(const [i,p] of paras.entries())caption(p,at+390+i*205)
   const link=panel.querySelector('a')
   fade(link,at+403,184)
   const arrow=link.querySelector('span')
   if(arrow)stamp(arrow,at+540,-8)
  }
  function bearings(){
   const demo=first.querySelector('figure')
   const rows=demo.querySelectorAll(':scope>.row'),b=rect(map)
   const top=rect(rows[0])
   for(const [i,row] of rows.entries()){
    const r=rect(row)
    for(const side of ['Top','Bottom']){
     hideEdge(row,side)
     const y=side==='Top'?r.top:r.bottom-1
     rail(null,{x:r.x,y,width:r.width},645+115*i+(side==='Top'?0:80),457,true)
    }
   }
   if(top.top<innerHeight){
    latch(top.x,top.top,696,1645)
    latch(top.right,top.top,942,1810)
   }
   // Only the ruled paper unrolls. Neither the canvas nor the buttons
   // get a transform or a clip, preserving the demo's original hit boxes.
   const paper=part('bench-grid')
   const bg=getComputedStyle(map)
   map.prepend(paper)
   Object.assign(paper.style,{
    backgroundImage:bg.backgroundImage,backgroundSize:bg.backgroundSize})
   const original=map.style.backgroundImage
   borders.push(()=>{map.style.backgroundImage=original})
   map.style.backgroundImage='none'
   travel(paper,[{clipPath:'inset(0 100% 100% 0)'},{clipPath:'inset(0)'}],788,542,fit)
   const keys=demo.querySelectorAll('.row button,#coords,.row input,.row label,.tools button,figcaption>*')
   for(const [i,el] of [...keys].entries()){
    fade(el,721+Math.min(i,7)*55,174)
   }
   fade(map.querySelector('.tools'),855,190)
   travel(map.querySelector('.north'),[{opacity:0,transform:'translateY(12px) rotate(-84deg)'},{opacity:1,transform:'rotate(6deg)',offset:.8},{opacity:1,transform:'none'}],1020,510,glide)
   // Dock each toolbar along the rules once the grid is registered.
   if(b.top<innerHeight){
    const tool=rect(map.querySelector('.tools'))
    stroke('M'+tool.right+' '+(b.top-3)+'v'+(tool.height+30),861,305,1350,.81)
    stroke('M'+(b.left-4)+' '+tool.bottom+'h'+(tool.width+34),963,248,1400,.81)
   }
  }
  function service(at){
   const floor=$('#mini')
   fade(floor,at-160,235)
   const plan=floor.querySelector('.plan')
   if(!plan)return
   travel(plan,[{boxShadow:'inset 0 0 0 0 transparent'},{boxShadow:getComputedStyle(plan).boxShadow}],at-35,330)
   for(const el of plan.querySelectorAll('.desk')){
    const delay=at+parseFloat(el.style.top)*3+parseFloat(el.style.left)*1.55
    // Match the table order to the floor plan, starting at the bar.
    fade(el,delay,164)
   }
   for(const [i,b] of [...plan.querySelectorAll('.bardots b')].entries())fade(b,at+50+i*36,145)
   for(const [i,n] of [...floor.querySelectorAll('.spfoot span')].entries())fade(n,at+275+i*45,160)
   fade($('#pilot .spcaption'),at+210,220)
  }
  function assembleLetters(){
   if(!letters.length){fade(title,80);return}
   const glyphs=letters.map(el=>el.getBoundingClientRect())
   const same=word?.glyphs?.map(g=>g.char).join('')===title.textContent.trim()
   const first=glyphs[0],last=glyphs.at(-1)
   const x=first.left,w=last.right-x,y=head.top+head.height*.78
   const origin=word||{x:x+w*.5,y:y+36}
   const bar=part('bench-datum')
   Object.assign(bar.style,{left:x+'px',top:y+'px',width:w+'px'})
   travel(bar,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],120,475,fit)
   travel(bar,[{opacity:1},{opacity:0,transform:'translateY(4px)'}],850,265,glide,'forwards')
   // The type slips along the guide, then rotates upright from its baseline.
   for(const [i,el] of letters.entries()){
    const r=glyphs[i],from=same?word.glyphs[i]:origin
    const ratio=same?word.home?word.width/w:from.height/r.height:.22
    const dx=from.x-r.left-r.width*.5,dy=from.y-r.top-r.height*.5
    const move=(x,y,s,angle)=>'translate('+x+'px,'+y+'px) perspective(480px) rotateX('+angle+'deg) scale('+s+')'
    travel(el,[
     {transform:move(dx,dy,ratio,0),color:word?.color||'var(--ink)',opacity:same?1:0,easing:'cubic-bezier(.47,.02,.62,.68)'},
     {offset:.48,transform:move(dx*.28,dy*.22+8,.78,48),opacity:1,easing:glide},
     {offset:.83,transform:move(0,1.6,1,-4),color:'var(--ink)'},
     {transform:'none',color:'var(--ink)'}
    ],i*Math.min(18,2600/Math.max(1,Math.abs(origin.y-y))),680,'linear')
   }
  }
  try{
   const upper=rules?.upper||[],lower=rules?.lower||[]
   const left=work.x+work.width*.2,width=work.width*.6,y=work.top+work.height*173/310
   // A pair of oxblood sockets marks the two ends of the new crease.
   const crease=upper[rules?.home&&upper.length>1?1:0]
   rail(crease,{x:left,y,width,color:'var(--ink)'},0,445)
   for(const end of [left,left+width]){
    const pin=part('bench-pin')
    pin.style.left=end+'px';pin.style.top=y+'px'
    travel(pin,[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1.3)',offset:.38},
     {opacity:1,transform:'scale(1)',offset:.61},{opacity:0,transform:'scale(.55)'}],294,429,glide,'both')
   }
   const free=upper.filter(r=>r!==crease)
   const sources=free.length?free:lower.slice(0,2)
   hideEdge(nav,'Bottom')
   rail(rules?.nav?.[0],{x:band.left,y:band.bottom-1,width:band.width},0,475,true)
   if(project.top<innerHeight){
    hideEdge(first,'Top')
    const pieces=Math.max(1,sources.length)
    for(let i=0;i<pieces;i++)rail(sources[i],{x:project.left+i*project.width/pieces,
     y:project.top,width:project.width/pieces},70+i*42,795,true)
   }
   register()
   fade(nav,108,315)
   assembleLetters()
   caption($('main h1+p'),stacked?1020:815)
   const legend=$('.engraving .legend')
   for(const [i,el] of [...legend.children].entries())show(el,1440+i*138,374)
   article(first,993)
   bearings()
   const lowerBand=rect(pilot)
   if(lowerBand.top<innerHeight){
    hideEdge(pilot,'Top')
    rail(null,{x:lowerBand.x,y:lowerBand.top,width:lowerBand.width},1110,635,true)
   }
   article(pilot,1440)
   if(!belowFold($('#mini')))service(1460)
   fade($('body>footer'),2010,330)
   document.body.append(guides)
   send({start:performance.now()})
   root.dataset.boardReady=''
   const finished=Promise.allSettled(animations.map(a=>a.finished)).then(results=>{
    if(results.every(r=>r.status==='fulfilled'))firstView(terrain,$('#mini'))
   })
   return {clean,finished}
  }catch(error){clean();throw error}
 }
 build.duration=duration
 window.buildWorkbench=build
})()
