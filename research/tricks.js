// The moving relief owns its projection. Ask it for the nearest visible
// vertex so a visitor's rotation or choice of patch stays intact.
;(()=>{
 const {PI,sin,cos}=Math
 const ease=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
 }
 const bump=(t,a,b,c)=>ease(t,a,b)-ease(t,b,c)
 const visible=p=>p.x>=8&&p.x<=innerWidth-8&&p.y>=8&&p.y<=innerHeight-8
 function palette(){
  const css=getComputedStyle(document.body)
  const color=k=>css.getPropertyValue('--'+k).trim()
  return {ink:color('ink'),paper:color('paper'),accent:color('accent')}
 }
 function relief(make){
  const el=document.querySelector('header .engraving canvas')
  if(!el)return null
  const r=el.getBoundingClientRect()
  if(!r.width||r.top<0||r.bottom>innerHeight)return null
  const at=(x,y)=>({x:r.left+r.width*x,y:r.top+r.height*y})
  let active=false
  const contact=(from,amount=0)=>{
   const detail={from,amount}
   active=true
   el.dispatchEvent(new CustomEvent('lemni-touch',{detail}))
   return detail.contact||from
  }
  const trick=make({el,at,contact,s:r.width/560,...palette()})
  if(!visible(trick.aim))return null
  return {el,...trick,cleanup(){
   if(active)el.dispatchEvent(new CustomEvent('lemni-touch',{detail:null}))
   active=false
  }}
 }
 window.lemniTricks=[
  {
   name:'A loose thread',
   mass:0.91,
   description:'He pulls a ridge of the weight map toward him, lets go and watches it twang back into place.',
   start:()=>relief(({at,contact})=>{
    const aim=at(.235,.475),from=at(.025,.69)
    let picked=false
    return {aim,duration:2.9,
     frame(t){
      // Pick a ridge just in from the edge, leaving the outermost
      // vertex free so the moving coil does not hide the whole pluck.
      if(!picked){contact(at(.375,.295));picked=true}
      const release=Math.max(0,t-.54)
      const pull=1.47*ease(t,.21,.54)*cos(release*37)*Math.exp(-release*9)
      const node=contact(from,.42*bump(t,.06,.16,.27)-pull)
      const flinch=bump(t,.52,.6,.83)
      return {x:node.x-7-25*flinch,y:node.y-13*flinch,look:node,
       forceX:-.83*pull+.54*flinch,forceY:.48*pull-.47*flinch,reach:1-.68*flinch,pulse:flinch}
     }
    }
   })
  },
  {
   name:'A closer look',
   mass:0.64,
   description:'He scans two ridges with a magnifying glass, then doubles back to inspect one dot.',
   side:[-1,.4],
   start:()=>relief(({el,at,s,ink,paper,accent})=>{
    const r=el.getBoundingClientRect(),radius=44*s
    const aim=at(.19,.55)
    let center,zoom
    return {aim,duration:4.1,
     frame(t){
      const scan=ease(t,.15,.49),back=ease(t,.57,.75)
      center=at(.305+.212*scan-.134*back,.455-.07*scan+.16*back+.035*sin(14*t))
      zoom=1+.77*ease(t,0,.19)+1.1*bump(t,.65,.79,.96)
      return {x:center.x-1.42*radius,y:center.y+1.4*radius,
       look:center,pulse:.7*bump(t,.53,.59,.75),reach:1}
     },
     paint(ctx,t){
      const {x,y}=center
      const half=radius/zoom
      ctx.save()
      ctx.globalAlpha=ease(t,0,.1)-ease(t,.9,1)
      ctx.translate(x,y);ctx.lineCap='round'
      const circle=()=>{ctx.beginPath();ctx.arc(0,0,radius,0,PI*2)}
      // Sample the live canvas at its backing-store resolution.
      ctx.save();circle();ctx.clip();ctx.fillStyle=paper;ctx.fill()
      ctx.drawImage(el,(x-r.left-half)*el.width/r.width,(y-r.top-half)*el.height/r.height,
       2*half*el.width/r.width,2*half*el.height/r.height,-radius,-radius,2*radius,2*radius)
      ctx.restore()
      ctx.strokeStyle=ink;ctx.lineWidth=3*s;circle();ctx.stroke()
      ctx.rotate(.25*PI)
      ctx.lineWidth=8*s;ctx.beginPath();ctx.moveTo(0,radius);ctx.lineTo(0,radius*2);ctx.stroke()
      ctx.strokeStyle=accent;ctx.lineWidth=4*s
      ctx.beginPath();ctx.moveTo(0,radius*1.28);ctx.lineTo(0,radius*1.96);ctx.stroke()
      ctx.restore()
     }
    }
   })
  },
  {
   name:'A wandering thought',
   mass:0.27,
   description:'He sends the three dots after “if” bouncing in sequence and scoops the last one back onto the line.',
   side:[-.7,1],
   start(){
    const el=document.querySelector('header p i')
    const text=el?.firstChild
    if(text?.nodeType!==3||!text.data.endsWith('…'))return null
    const range=document.createRange()
    range.setStart(text,text.length-1);range.setEnd(text,text.length)
    const r=range.getBoundingClientRect(),cs=getComputedStyle(el)
    const unit=r.width/3,color=cs.color
    if(unit<3||r.right+unit*2>innerWidth||r.bottom+unit*2>innerHeight)return null
    const aim={x:r.left+unit*.5,y:r.bottom-unit*.7}
    if(!visible(aim))return null
    // Keep the original text node intact and replace only its final glyph
    // visually. The hidden glyph still reserves its exact width.
    const prefix=document.createTextNode(text.data.slice(0,-1))
    const dots=document.createElement('span')
    dots.style.color='transparent';dots.textContent='…'
    let points
    return {el,aim,duration:3.8,
     frame(t){
      if(text.parentNode===el)text.replaceWith(prefix,dots)
      const tumble=ease(t,.39,.56)-ease(t,.7,.89)
      points=[0,1,2].map(i=>{
       const u=Math.max(0,Math.min(1,(t-.09-.105*i)/.22))
       const arc=4*u*(1-u)
       return {x:aim.x+unit*(i+(i===2?4.8*tumble:0)),
        y:aim.y+unit*(-1.59*arc+(i===2?-2.46*tumble:0))}
      })
      const catchUp=ease(t,.49,.65)
      const next=points[2]
      return {x:aim.x+2*unit*ease(t,.11,.36)+(next.x-aim.x-2*unit)*catchUp,
       y:aim.y+unit*.82+(next.y-aim.y)*catchUp,look:next,
       reach:1-.46*bump(t,.32,.46,.64),pulse:.9*bump(t,.39,.51,.66)}
     },
     paint(ctx,t){
      ctx.save();ctx.fillStyle=color
      for(const p of points){
       ctx.beginPath();ctx.arc(p.x,p.y,unit*(.17+.14*bump(t,.04,.45,.95)),0,PI*2);ctx.fill()
      }
      ctx.restore()
     },
     cleanup(){
      if(dots.parentNode===el){prefix.remove();dots.replaceWith(text)}
     }
    }
   }
  },
  {
   name:'Field stamp',
   mass:0.96,
   description:'He stamps the figure number crooked, notices the tilt and presses it straight.',
   side:[-.6,1],
   start(){
    const el=document.querySelector('header figcaption em')
    if(!el)return null
    const r=el.getBoundingClientRect()
    const x=r.left+r.width/2,y=r.top+r.height/2
    // On the narrow plate the weight legend is just above the stamp.
    const below=document.querySelector('header canvas').clientWidth<455
    const side=below?1:-1
    const aim={x,y:y+side*22}
    if(!visible(aim)||r.bottom>innerHeight-(below?48:15))return null
    const {accent,ink,paper}=palette()
    const original=el.getAttribute('style')
    let lift,angle
    return {el,aim,duration:3.45,
     frame(t){
      const hit=ease(t,.2,.265),fix=ease(t,.68,.75)
      lift=(below?13:29)*(bump(t,.02,.16,.265)+bump(t,.28,.41,.75)+bump(t,.76,.9,1))
      angle=.24*(ease(t,.04,.18)-ease(t,.56,.68))
      el.style.opacity=String(1-ease(t,.04,.16)+hit)
      el.style.rotate=.24*(hit-fix)+'rad'
      return {x:x-side*(lift+24)*sin(angle),y:y+side*(lift+24),look:{x,y},
       forceY:side*(lift/45-bump(t,.17,.253,.315)-.77*bump(t,.64,.735,.815)),reach:1,pulse:.74*bump(t,.21,.27,.4)+.66*bump(t,.69,.76,.85)}
     },
     paint(ctx,t){
      const w=r.width+12
      ctx.save();ctx.translate(x,y)
      ctx.globalAlpha=ease(t,0,.1)-ease(t,.89,1)
      ctx.lineWidth=1.25;ctx.strokeStyle=accent
      if(t>.256){
       ctx.save();ctx.rotate(.24*(1-ease(t,.68,.75)))
       ctx.strokeRect(-w/2,-r.height/2-2,w,r.height+4);ctx.restore()
      }
      ctx.rotate(angle);ctx.scale(1,-side);ctx.translate(0,-lift-r.height/2-2)
      if(below)ctx.scale(1,.8)
      ctx.strokeStyle=ink;ctx.fillStyle=paper
      ctx.beginPath();ctx.roundRect(-w/2,-7,w,7,1.5);ctx.fill();ctx.stroke()
      ctx.beginPath();ctx.moveTo(-6,-7)
      ctx.bezierCurveTo(-2,-13,-12,-14,-9,-20)
      ctx.bezierCurveTo(-6,-26,6,-26,9,-20)
      ctx.bezierCurveTo(12,-14,2,-13,6,-7)
      ctx.closePath();ctx.fillStyle=accent;ctx.fill();ctx.stroke()
      ctx.restore()
     },
     cleanup(){
      if(original==null){if(el.hasAttribute('style'))el.removeAttribute('style')}
      else el.setAttribute('style',original)
     }
    }
   }
  },
  {
   name:'Summit survey',
   mass:0.76,
   description:'He plants a pennant on a peak, rescues it from a gust and rolls it back up.',
   start:()=>relief(({at,contact,s,ink,accent,paper})=>{
    const aim=at(.68,.24),length=59*s
    let base,tip,tilt,cloth
    return {aim,duration:3.8,
     frame(t){
      base=contact(aim)
      const gust=bump(t,.4,.54,.74)
      tilt=.28*(1-ease(t,.06,.24))+.91*gust-.15*bump(t,.74,.8,.87)
      const h=length*(ease(t,.01,.2)-ease(t,.83,.98))
      tip={x:base.x+h*sin(tilt),y:base.y-h*cos(tilt)}
      cloth=ease(t,.18,.32)-ease(t,.74,.86)
      const catchUp=ease(t,.46,.6)
      return {x:tip.x+.38*length*gust*(1-catchUp),y:tip.y,
       forceX:.72*gust,reach:1-.64*bump(t,.24,.41,.58),pulse:gust,look:tip}
     },
     paint(ctx,t){
      ctx.save();ctx.globalAlpha=ease(t,0,.09)-ease(t,.87,1)
      ctx.lineCap='round';ctx.lineWidth=1.8*s;ctx.strokeStyle=ink
      ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(tip.x,tip.y);ctx.stroke()
      ctx.translate(tip.x,tip.y);ctx.rotate(tilt)
      const w=cloth*36*s,f=sin(35*t)*4*s
      ctx.beginPath();ctx.moveTo(0,2*s)
      ctx.quadraticCurveTo(w*.5,-f,w,11*s+f);ctx.quadraticCurveTo(w*.5,13*s-f,0,21*s)
      ctx.closePath();ctx.fillStyle=accent;ctx.fill()
      ctx.beginPath();ctx.arc(0,0,2.6*s,0,2*PI);ctx.fillStyle=paper;ctx.fill();ctx.stroke()
      ctx.restore()
     }
    }
   })
  }
 ]
})()
