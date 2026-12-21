// Small diversions for a free Lemni. All apparatus uses the plate's 560 × 310 units.
;(()=>{
 const {sin,cos,PI}=Math
 const ease=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
 }
 const bump=(t,a,b,c)=>ease(t,a,b)-ease(t,b,c)
 const visible=p=>p.x>=8&&p.x<=innerWidth-8&&p.y>=8&&p.y<=innerHeight-8
 const palette=()=>{
  const css=getComputedStyle(document.body)
  const color=k=>css.getPropertyValue('--'+k).trim()
  return {ink:color('ink'),accent:color('accent'),paper:color('paper')}
 }
 function keepStyles(...els){
  const originals=els.map(el=>el.getAttribute('style'))
  return ()=>els.forEach((el,i)=>{
   if(originals[i]==null){if(el.hasAttribute('style'))el.removeAttribute('style')}
   else el.setAttribute('style',originals[i])
  })
 }
 function plate(make){
  const el=document.querySelector('#machine')
  if(!el)return null
  const r=el.getBoundingClientRect(),s=r.width/560
  if(!s||r.top<0||r.bottom>innerHeight)return null
  const at=(x,y)=>({x:r.left+x*s,y:r.top+y*s})
  const trick=make(el,at,palette())
  if(!trick||!visible(trick.aim))return null
  const paint=trick.paint
  if(paint)trick.paint=(ctx,t)=>{
   ctx.save()
   ctx.translate(r.left,r.top);ctx.scale(s,s)
   ctx.lineCap=ctx.lineJoin='round'
   paint(ctx,t)
   ctx.restore()
  }
  return {el,...trick}
 }
 window.lemniTricks=[
  {
   name:'Back drive',
   description:'He cranks the right wheel backwards, lets it spin away and tries to catch it.',
   start:()=>plate((el,at)=>{
    const aim=at(424,61)
    const ratio=34/23
    let active=false
    return {aim,duration:3,
     frame(t){
      const spring=Math.max(0,t-.51)
      const turn=.25*bump(t,.08,.21,.28)+1.04*(ease(t,.23,.51)-ease(t,.51,.67))
         -.24*bump(t,.64,.7,.82)+.12*bump(t,.76,.84,.94)
      const detail={from:aim,amount:-turn/(ratio*.12)}
      active=true
      el.dispatchEvent(new CustomEvent('lemni-touch',{detail}))
      // Track the same tooth as it moves in the wheel's inclined plane.
      const contact=detail.contact||aim
      const angle=turn-.115*ratio*(Math.min(t,.51)-.08)*3
      const x=60*(cos(angle)-1),y=60*sin(angle)
      const s=el.clientHeight/342
      const tooth={x:contact.x+(.791*x-.193*y)*s,y:contact.y-(.464*x+.809*y)*s}
      const recoil=sin(spring*27)*Math.exp(-spring*9)
      return {...tooth,y:tooth.y-18*recoil,look:tooth,reach:1-.46*bump(t,.51,.62,.76),
       pulse:bump(t,.46,.57,.75)}
     },
     cleanup(){if(active)el.dispatchEvent(new CustomEvent('lemni-touch',{detail:null}));active=false}
    }
   })
  },
  {
   name:'Dropped corner',
   mass:0.78,
   description:'He knocks a drafting corner down to the centerline, catches it on the bounce and squares it up.',
   side:[1,0],
   start:()=>plate((el,at,{ink,accent})=>{
    const corners=el.parentElement.querySelector('svg path:last-child')
    const d=corners?.getAttribute('d')
    if(!d?.startsWith('M40 63V45H58'))return null
    const aim=at(40,45)
    let x,y,angle,active
    return {aim,duration:3.5,
     frame(t){
      if(!active){corners.setAttribute('d',d.slice('M40 63V45H58'.length));active=true}
      const fall=Math.max(0,Math.min(1,(t-.11)/.26))
      const lift=ease(t,.53,.85)
      const bounce=bump(t,.37,.43,.51)
      x=40+25*sin(PI*lift)+12*fall*(1-lift)
      y=45+(110*fall*fall-25*bounce)*(1-lift)
      angle=.18*bump(t,.01,.1,.16)+1.62*fall-.65*bounce-1.62*lift-.23*bump(t,.83,.89,.95)
      const corner=at(x,y)
      const follow=ease(t,.25,.49)
      return {...at(x,45+(y-45)*follow),look:corner,forceY:.85*bounce-.66*sin(PI*lift),reach:1-.54*bump(t,.12,.27,.46),
       pulse:bump(t,.12,.23,.39)+.5*bump(t,.82,.88,.98)}
     },
     paint(ctx,t){
      ctx.translate(x,y);ctx.rotate(angle)
      const show=ease(t,0,.1)-ease(t,.9,1)
      ctx.lineWidth=.8+2.5*show;ctx.globalAlpha=.35+.65*show
      ctx.strokeStyle=show>.2?accent:ink
      ctx.beginPath();ctx.moveTo(0,18);ctx.lineTo(0,0);ctx.lineTo(18,0);ctx.stroke()
     },
     cleanup(){if(active)corners.setAttribute('d',d)}
    }
   })
  },
  {
   name:'Work–play balance',
   mass:1,
   description:'He puts his weight on “play,” bounces “work” up twice and nudges the seesaw level.',
   start(){
    const [work,play]=document.querySelectorAll('header p i')
    if(!work||!play)return null
    const a=work.getBoundingClientRect(),b=play.getBoundingClientRect()
    const {accent,ink,paper}=palette()
    const left=a.left+a.width/2,right=b.left+b.width/2
    const cx=(left+right)/2,cy=(a.bottom+b.bottom)/2+6
    const arm=right-cx,dy=Math.min(15,b.height*.5)
    if(Math.abs(arm)<10||a.top<dy||b.bottom+dy+14>innerHeight)return null
    // Leave a little bare beam beyond the type. When the line wraps,
    // the end under “play” is on the other side of the fulcrum.
    const room=arm>0?innerWidth-right:right
    const end=1+Math.max(0,Math.min(b.width*.5+(room>150?42:13),room-15,Math.abs(arm)*1.05))/Math.abs(arm)
    const slope=(b.bottom-a.bottom)*.5
    const aim={x:cx+end*arm,y:cy+end*slope}
    if(!visible(aim))return null
    let tilt=0,speed=0
    const duration=3.35
    return {el:play,aim,duration,balanced:true,side:room>150?[Math.sign(arm),-.16]:[.28*Math.sign(arm),-1],
     frame(t,dt,contact){
      const sec=t*duration
      // Two presses. The foot of the coil takes up the slack before
      // the lever can move. Its free return lifts the opposite end.
      const effort=ease(sec,.29,.55)-ease(sec,.74,.97)
          +.82*(ease(sec,1.48,1.72)-ease(sec,1.83,2.02))
      const pressure=effort*ease(contact,.54,.97)
      const torque=.70*dy*Math.max(0,(pressure-.19)/.81)
      const friction=3.5+10*ease(sec,2.24,2.72)
      const n=Math.max(1,Math.ceil(dt*120)),step=dt/n
      for(let i=0;i<n;i++){
       speed+=(57*(torque-tilt)-friction*speed)*step
       tilt+=speed*step
      }
      work.style.position=play.style.position='relative'
      work.style.top=-tilt+'px';play.style.top=tilt+'px'
      const rise=Math.max(0,-speed/(dy*5))
      const glance=ease(tilt/dy,-.12,.54)
      return {x:aim.x,y:aim.y+end*tilt,reach:1,pulse:.42*pressure+.28*rise,
       pressure,rebound:rise,travel:tilt/dy,
       edge:arm>0?b.right:b.left,side:Math.sign(arm),top:b.top+tilt,bottom:b.bottom+tilt,
       look:{x:aim.x+(left-aim.x)*glance,y:aim.y+(a.top-tilt-aim.y)*glance}}
     },
     paint(ctx,t){
      ctx.save();ctx.translate(cx,cy)
      ctx.globalAlpha=ease(t,0,.085)-ease(t,.91,1)
      ctx.fillStyle=paper;ctx.strokeStyle=ink;ctx.lineWidth=1.25
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(6,9);ctx.lineTo(-6,9);ctx.closePath();ctx.fill();ctx.stroke()
      ctx.strokeStyle=accent;ctx.lineWidth=1.8;ctx.lineCap='round'
      const tip=slope+tilt
      const other=1+Math.min((a.width*.5+6)/Math.abs(arm),.5)
      ctx.beginPath();ctx.moveTo(-arm*other,-tip*other);ctx.lineTo(arm*end,tip*end);ctx.stroke()
      ctx.restore()
     },
     cleanup:keepStyles(work,play)
    }
   }
  },
  {
   name:'One drop too many',
   description:'He oils the meshing teeth, watches a second drop escape and catches it with the spout.',
   start:()=>plate((el,at,{ink,accent,paper})=>{
    const aim=at(273,21)
    let angle,x,y,drip,catchUp
    return {aim,duration:3.55,
     frame(t){
      const tip=ease(t,.12,.32)-ease(t,.78,.91)
      drip=Math.max(0,Math.min(1,(t-.32)/.19))
      catchUp=bump(t,.66,.735,.83)
      x=292+3*tip+8*catchUp;y=21+21*catchUp
      angle=.9*tip+.22*catchUp
      return {...at(x-19*cos(angle),y-19*sin(angle)),reach:1,
       look:at(344,drip===1&&t<.56?112:75),pulse:bump(t,.57,.68,.83)}
     },
     paint(ctx,t){
      ctx.globalAlpha=ease(t,0,.11)-ease(t,.88,1)
      const sx=x+1.2*(47*cos(angle)+15*sin(angle)),sy=y+1.2*(47*sin(angle)-15*cos(angle))
      const drop=(px,py,r)=>{
       if(r<=0)return
       ctx.beginPath();ctx.moveTo(px,py-r*2)
       ctx.bezierCurveTo(px+r*3,py+r,px-r*3,py+r,px,py-r*2)
       ctx.fillStyle=accent;ctx.fill()
      }
      if(t<.53)drop(sx,sy+7+(92-sy)*drip*drip,5.5*(ease(t,.2,.33)-ease(t,.49,.53)))
      if(t>.53&&t<.74){
       const fall=Math.max(0,(t-.6)/.135)
       drop(344,58+27*fall*fall,4.5*(ease(t,.53,.59)-ease(t,.71,.74)))
      }
      ctx.translate(x,y);ctx.rotate(angle);ctx.scale(-1.2,1.2)
      ctx.lineWidth=2;ctx.strokeStyle=ink;ctx.fillStyle=paper
      ctx.beginPath();ctx.ellipse(13,0,11,10,0,0,2*PI);ctx.fill();ctx.stroke()
      ctx.beginPath();ctx.moveTo(-13,6);ctx.lineTo(-47,-15);ctx.lineTo(-14,-3);ctx.fill();ctx.stroke()
      ctx.beginPath();ctx.roundRect(-17,-11,31,24,5);ctx.fill();ctx.stroke()
      ctx.fillStyle=accent;ctx.fillRect(-15,2,27,5)
      ctx.beginPath();ctx.moveTo(-9,-12);ctx.lineTo(-9,-17);ctx.lineTo(1,-17);ctx.stroke()
     },
     cleanup(){}
    }
   })
  },
  {
   name:'Bubble level',
   mass:0.94,
   description:'He lays a spirit level across the machine, tilts it too far and eases the bubble back between the marks.',
   start:()=>plate((el,at,{ink,accent,paper})=>{
    const aim=at(202,42)
    const angle=t=>.071*bump(t,.1,.25,.45)-.055*bump(t,.45,.55,.69)+.026*bump(t,.69,.76,.85)
    let tilt=0,velocity=0,bubble=0,drift=0
    return {aim,duration:3.65,
     frame(t,dt,contact){
      // He has to tip the plate before its bubble can drift.
      const n=Math.max(1,Math.ceil(dt*120)),step=dt/n
      for(let j=0;j<n;j++){
       velocity+=((angle(t)*ease(contact,.34,.9)-tilt)*255-21*velocity)*step
       tilt+=velocity*step
       drift+=((-470*tilt-bubble)*148-12*drift)*step
       bubble+=drift*step
      }
      el.style.rotate=tilt+'rad'
      return {...at(280-78*cos(tilt)+113*sin(tilt),155-113*cos(tilt)-78*sin(tilt)),
       look:at(280+bubble,42),forceY:-tilt*11,reach:1,pulse:.72*bump(t,.42,.56,.71)}
     },
     paint(ctx,t){
      ctx.globalAlpha=ease(t,0,.1)-ease(t,.87,1)
      ctx.translate(280,155);ctx.rotate(tilt);ctx.translate(0,-113)
      ctx.lineWidth=1.8;ctx.strokeStyle=ink;ctx.fillStyle=paper
      ctx.beginPath();ctx.roundRect(-80,-12,160,24,4);ctx.fill();ctx.stroke()
      ctx.beginPath();ctx.roundRect(-47,-8,94,16,8);ctx.stroke()
      for(const x of [-10,10])ctx.strokeRect(x,-7,0,14)
      ctx.fillStyle=accent;ctx.beginPath();ctx.arc(bubble,0,6.2,0,PI*2);ctx.fill()
     },
     cleanup:keepStyles(el)
    }
   })
  }
 ]
})()
