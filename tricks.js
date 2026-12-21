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
   description:'He knocks the apostrophe out of the greeting, dives after it and carries it back into “I’m.”',
   start(){
    const el=document.querySelector('[data-loose=apostrophe]'),b=el.getBoundingClientRect()
    if(!visible(b)||innerHeight-b.bottom<112)return null
    return {el,kind:'apostrophe',aim:{x:b.left+b.width/2,y:b.top+b.height*.24}}
   }
  },
  {
   name:'Due north',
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
   description:'He lifts a graph corner to uncover a tiny ↻ button. Press it while it’s visible and the grid spins.',
   side:[1,.25],
   start(){
    const el=graph.querySelector('.ticks'),b=graph.getBoundingClientRect()
    if(!visible(b))return null
    const origin=plate.getBoundingClientRect(),aim={x:b.left,y:b.top}
    const original=el.getAttribute('d')
    const surface=graph.querySelector('svg')
    let button,pressed=null,now=0
    function reveal(){
     button=document.createElement('button')
     button.type='button';button.dataset.lemniSecret=''
     button.setAttribute('aria-label','Spin the graph')
     button.style.left=(b.left-origin.left+3)+'px'
     button.style.top=(b.top-origin.top+3)+'px'
     button.onclick=()=>{
      if(pressed===null&&now<.8){pressed=now;button.setAttribute('aria-pressed','true')}
     }
     plate.append(button)
    }
    return {el,aim,duration:6.6,
     frame(t){
      now=t
      const lift=ease(t,.06,.19)-ease(t,.86,.97)
      const dx=lift*55*440/b.width,dy=lift*55*310/b.height
      el.setAttribute('d','M0 '+dy+'L'+dx+' 0 M'+dx+' 0V'+dy+'H0 '+original.slice(original.indexOf('M431')))
      if(t>.13&&t<.81&&!button)reveal()
      if(button){
       const amount=ease(t,.13,.2)-ease(t,.78,.84)
       button.style.transform='scale('+amount+')'
       if(t>=.84){button.remove();button=null}
      }
      const spin=pressed===null?0:ease(t,pressed,pressed+.18)
      if(pressed!==null){
       const k=sin(PI*spin)
       surface.style.transform='rotate('+(360*spin)+'deg) scale('+(1-k*.43)+')'
      }
      return {x:aim.x+55*lift,y:aim.y+55*lift,reach:.99-.64*(ease(t,.19,.26)-ease(t,.78,.86)),
       look:{x:aim.x+24,y:aim.y+24},pulse:Math.max(0,sin(PI*spin))}
     },
     cleanup(){
      el.setAttribute('d',original);surface.style.removeProperty('transform');button?.remove()
     }
    }
   }
  }
 ]
})()
