// Figure One and the stray punctuation in the introduction.
;(()=>{
 const graph=document.querySelector('.space')
 const plate=graph.closest('.plate')
 const ease=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
 }
 const {sin,cos,PI,exp}=Math
 const mark=()=>getComputedStyle(plate).getPropertyValue('--accent').trim()
 const visible=b=>b.width&&b.top>=0&&b.bottom<innerHeight
 function dot(ctx,p,r){
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*PI);ctx.fill()
 }
 function star(ctx,x,y,r){
  ctx.beginPath()
  for(let i=0;i<8;i++){
   const radius=i%2?r*.29:r
   ctx.lineTo(x+cos(i*PI/4)*radius,y+sin(i*PI/4)*radius)
  }
  ctx.closePath();ctx.fill()
 }
 window.lemniTricks=[
  {
   name:'Apostrophe down',
   mass:0.26,
   description:'He knocks the apostrophe out of the greeting, dives after it and carries it back into “I’m.”',
   start(){
    const el=document.querySelector('[data-loose=apostrophe]'),b=el.getBoundingClientRect()
    if(!visible(b)||innerHeight-b.bottom<112)return null
    return {el,kind:'apostrophe',aim:{x:b.left+b.width/2,y:b.top+b.height*.24}}
   }
  },
  {
   name:'Due north',
   mass:0.54,
   description:'He folds the axes into a compass, chases its wobbling needle and sets north back at the top.',
   side:[-1,-.5],
   start(){
    const el=graph.querySelector('.axes'),b=graph.getBoundingClientRect()
    if(!visible(b))return null
    const original=el.getAttribute('d'),opacity=el.style.opacity
    const cx=b.left+b.width/2,cy=b.top+b.height/2,r=Math.min(46,b.height*.28)
    const aim={x:cx-r,y:cy}
    let angle,fold
    return {el,aim,duration:4,
     frame(t){
      fold=ease(t,.08,.26)-ease(t,.83,.95)
      const u=Math.max(0,t-.58)
      angle=2*PI*ease(t,.27,.58)+.9*sin(47*u)*exp(-u*10)*(1-ease(t,.76,.85))
      const dx=220*(1-fold)+440*r/b.width*fold,dy=155*(1-fold)+310*r/b.height*fold
      el.setAttribute('d','M'+(220-dx)+' 155h'+2*dx+'M220 '+(155-dy)+'v'+2*dy)
      el.style.opacity=.14+.22*fold
      const k=ease(t,.23,.33)-ease(t,.68,.8)
      const x=cx+sin(angle)*r*.81,y=cy-cos(angle)*r*.81
      return {x:aim.x+(x-aim.x)*k,y:aim.y+(y-aim.y)*k,look:{x,y},
       reach:.96-.65*(ease(t,.35,.44)-ease(t,.6,.69)),pulse:sin(PI*ease(t,.55,.72))}
     },
     paint(ctx,t){
      if(!fold)return
      ctx.translate(cx,cy);ctx.globalAlpha=fold;ctx.lineWidth=1.25;ctx.strokeStyle=ctx.fillStyle=mark()
      ctx.beginPath();ctx.arc(0,0,r,0,2*PI);ctx.stroke()
      for(let i=0;i<24;i++){
       ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(0,4-r+(i%6?0:3));ctx.stroke();ctx.rotate(PI/12)
      }
      ctx.font='bold 11px Georgia';ctx.textAlign='center';ctx.fillText('N',0,-r-4)
      ctx.rotate(angle)
      ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(0,-.83*r);ctx.lineTo(5,0);ctx.fill()
      ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(0,.83*r);ctx.lineTo(5,0);ctx.closePath();ctx.stroke()
     },
     cleanup(){el.setAttribute('d',original);el.style.opacity=opacity}
    }
   }
  },
  {
   name:'Borrowed moon',
   mass:0.69,
   description:'He spins the day–night dial, rolls it along the masthead rule and slips it back without changing the theme.',
   side:[-.55,1],
   start(){
    const el=document.querySelector('#sky'),b=el.getBoundingClientRect()
    if(!visible(b))return null
    const aim={x:b.left+b.width/2,y:b.top+b.height/2}
    const radius=parseFloat(getComputedStyle(el).fontSize)*.41
    const drop=el.parentElement.getBoundingClientRect().bottom-aim.y-radius
    const distance=Math.min(142,innerWidth*.24)
    return {el,aim,duration:3.9,
     frame(t){
      const move=ease(t,.18,.47)-ease(t,.56,.86)
      const x=-distance*move,y=drop*(ease(t,.1,.18)-ease(t,.86,.94))
      // Keep the real theme button in place and clickable while its glyph rolls.
      const glyph=el.querySelector('span')
      glyph.style.transform='translate('+x+'px,'+y+'px) rotate('+(x/radius)+'rad)'
      return {x:aim.x+x,y:aim.y+y,reach:1-.81*(ease(t,.22,.3)-ease(t,.4,.47)),pulse:.8*sin(PI*ease(t,.43,.54))}
     },
     paint(ctx,t){
      ctx.fillStyle=mark()
      const u=ease(t,.19,.31)-ease(t,.7,.84)
      star(ctx,aim.x,aim.y,6*u)
      star(ctx,aim.x-9,aim.y-6,2.5*u)
     },
     cleanup(){el.querySelector('span').style.removeProperty('transform')}
    }
   }
  },
  {
   name:'Catch the orbit',
   mass:0.22,
   description:'He flicks a bead around the dotted infinity sign, tracks its lap and catches it at the crossing.',
   side:[0,-1.5],
   start(){
    const el=graph.querySelector('.trace'),b=graph.getBoundingClientRect()
    if(!visible(b))return null
    const length=el.getTotalLength(),matrix=el.getScreenCTM()
    const at=u=>el.getPointAtLength(length*u).matrixTransform(matrix)
    const aim=at(0),opacity=el.style.opacity
    const along=t=>ease(t,.16,.84)
    return {el,aim,duration:4.2,
     frame(t){
      const u=along(t),p=at(u)
      el.style.opacity=.47+.42*(ease(t,.06,.18)-ease(t,.82,.97))
      return {x:p.x,y:p.y,reach:1-.92*(ease(t,.16,.29)-ease(t,.72,.84)),look:p,
       pulse:sin(PI*ease(t,.12,.23))+.92*sin(PI*ease(t,.77,.88))}
     },
     paint(ctx,t){
      const u=along(t),fade=ease(t,.03,.17)-ease(t,.86,.96)
      ctx.fillStyle=mark()
      for(let i=6;i>=0;i--){
       ctx.globalAlpha=fade*(1-i/7)
       dot(ctx,at(Math.max(0,u-.009*i)),i?2.6:5.3)
      }
     },
     cleanup(){el.style.opacity=opacity}
    }
   }
  },
  {
   name:'Under the corner',
   mass:0.73,
   description:'He folds back the corner of Figure One. Tap the little eye underneath to find his hidden portrait.',
   side:[1,.25],
   start(){
    const el=graph.querySelector('.ticks'),b=graph.getBoundingClientRect()
    if(!visible(b))return null
    const origin=plate.getBoundingClientRect()
    // Leave room for the folded paper when the whole figure is only a few inches wide.
    const inset=Math.max(0,66-b.width*.13)
    const aim={x:b.left+inset,y:b.top+inset*.46}
    const original=el.getAttribute('d'),rest=original.slice(original.indexOf('M431'))
    let link,hover=false,held=false
    function reveal(){
     link=document.createElement('a')
     link.href='lemni/index.html'
     link.dataset.lemniSecret=''
     link.setAttribute('aria-label','About Lemni')
     link.style.left=(b.left-origin.left)+'px'
     link.style.top=(b.top-origin.top)+'px'
     link.innerHTML=`<svg viewBox="0 0 30 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25">
      <path d="M2 12Q15 -3 28 12Q15 27 2 12Z"/>
      <circle cx="15" cy="12" r="5.2"/><circle cx="15" cy="12" r="2.5" stroke="none" fill="currentColor"/>
     </svg>`
     link.onpointerenter=e=>{hover=e.pointerType==='mouse'}
     link.onpointerleave=()=>{hover=held=false}
     link.onpointerdown=()=>{held=true}
     link.onpointercancel=link.onpointerup=()=>{held=false}
     plate.append(link)
    }
    return {el,aim,duration:7.4,
     hold:()=>link&&(hover||held||document.activeElement===link),
     frame(t){
      const lift=ease(t,.05,.17)-ease(t,.87,.98),edge=lift*60
      const dx=edge*440/b.width,dy=edge*310/b.height
      graph.style.setProperty('--fold',edge+'px')
      el.setAttribute('d','M0 '+dy+'L'+dx+' 0V'+dy+'H0 '+rest)
      if(t>.14&&t<.86&&!link)reveal()
      if(link){
       link.style.opacity=ease(t,.14,.2)-ease(t,.81,.86)
       if(t>=.86){link.remove();link=null}
      }
      return {x:b.left+edge,y:b.top+edge,reach:.99-.71*(ease(t,.17,.25)-ease(t,.8,.87)),
       forceX:.72*lift,forceY:.58*lift,look:{x:b.left+19,y:b.top+19},pulse:.5*sin(PI*ease(t,.12,.22))}
     },
     cleanup(){
      el.setAttribute('d',original);graph.style.removeProperty('--fold');link?.remove()
     }
    }
   }
  }
 ]
})()
