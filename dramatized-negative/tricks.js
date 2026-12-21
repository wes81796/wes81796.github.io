// Miniature stage business in the margins of The Dramatized Negative.
;(() => {
  const css = getComputedStyle(document.body)
  const ink = css.getPropertyValue('--ink').trim()
  const accent = css.getPropertyValue('--accent').trim()
  const paper = css.getPropertyValue('--bg').trim()
  const {sin, cos, PI} = Math
  function ease(t,a,b){
    const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
    return u*u*(3-2*u)
  }
  const hold = (t,a,b,c,d) => ease(t,a,b)-ease(t,c,d)
  function word(el,str,offset=0,length=str.length){
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
    const range=new Range()
    while(walker.nextNode()){
      const node=walker.currentNode, i=node.data.indexOf(str)
      if(i<0)continue
      range.setStart(node,i+offset); range.setEnd(node,i+offset+length)
      return range.getBoundingClientRect()
    }
  }
  function scene(el,aim,duration,frame,paint,cleanup=()=>{}){
    if(aim.x<4 || aim.x>innerWidth-4 || aim.y<4 || aim.y>innerHeight-4)return null
    return {el,aim,duration,frame,cleanup,paint(ctx,t){
      ctx.save();ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=1.75
      ctx.strokeStyle=ctx.fillStyle=accent
      paint(ctx,t)
      ctx.restore()
    }}
  }
  function line(ctx,x,y,a,b){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
  }
  function dot(ctx,x,y,r,fill=accent){
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()
  }

  window.lemniTricks = [
    {
      name:'A dramatic pause',
      mass:0.18,
      description:'He multiplies a tiny divider in the study date into a restless ellipsis and gathers it up again.',
      start(){
        const el=document.querySelector('.eyebrow')
        const b=word(el,'·')
        if(!b)return null
        const aim={x:(b.left+b.right)/2,y:(b.top+b.bottom)/2}
        function bead(t,i){
          const out=hold(t,.07+i*.055,.24+i*.055,.65+i*.045,.84+i*.045)
          const hop=sin(PI*ease(t,.31+i*.09,.53+i*.09))
          return {x:aim.x+(i-1)*16*out,y:aim.y-21*out-14*hop,out,hop}
        }
        return scene(el,aim,3.2,t=>{
          const sweep=2*ease(t,.34,.64)
          const i=Math.min(1,Math.floor(sweep)),f=sweep-i
          const p=bead(t,i),q=bead(t,i+1)
          const hop=p.hop+(q.hop-p.hop)*f
          const x=p.x+(q.x-p.x)*f,y=p.y+(q.y-p.y)*f
          return {x,y:y+9*hop,reach:.86,pulse:hop*.5,look:{x,y}}
        },(ctx,t)=>{
          for(let i=0;i<3;i++){
            const p=bead(t,i)
            dot(ctx,p.x,p.y,p.out*(3.3+p.hop),i===1?accent:ink)
          }
        })
      }
    },
    {
      name:'House lights',
      mass:0.52,
      description:'He swings a little spotlight over the opening word, overshoots and dims it before anyone notices.',
      start(){
        const el=document.querySelector('h1')
        const b=word(el,'The')
        if(!b)return null
        const size=parseFloat(getComputedStyle(el).fontSize)
        const sharedLine = Math.abs(word(el,'Dramatized').top-b.top)<2
        const aim={x:b.right+Math.min(60,size*.57),y:sharedLine?b.top-11:b.top+size*.33}
        const focus=t=>({x:b.right-(b.width*.56)*hold(t,.12,.46,.66,.93)
          -size*.18*sin(PI*ease(t,.28,.55)),y:b.top+size*.63})
        const power=t=>hold(t,.13,.27,.68,.87)
        return scene(el,aim,3.7,t=>{
          const p=focus(t)
          return {x:aim.x,y:aim.y+10*sin(PI*ease(t,.1,.47)),look:p,
            reach:.87,pulse:sin(PI*ease(t,.41,.6))}
        },(ctx,t)=>{
          const p=focus(t), light=power(t), k=hold(t,.04,.15,.82,.95)
          if(!k)return
          const y=aim.y+10*sin(PI*ease(t,.1,.47)),r=size*.41
          ctx.fillStyle=accent
          ctx.globalAlpha=light*.09
          ctx.beginPath();ctx.moveTo(aim.x,y);ctx.lineTo(p.x,p.y-r)
          ctx.lineTo(p.x,p.y+r);ctx.closePath();ctx.fill()
          dot(ctx,p.x,p.y,r)
          ctx.globalAlpha=light*.65
          ctx.setLineDash([2,4]);ctx.lineWidth=1
          ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*PI);ctx.stroke();ctx.setLineDash([])
          ctx.globalAlpha=1
          ctx.translate(aim.x,y)
          ctx.rotate(Math.atan2(p.y-y,p.x-aim.x));ctx.scale(k,k)
          ctx.fillStyle=paper;ctx.strokeStyle=ink;ctx.lineWidth=1.6
          ctx.beginPath();ctx.moveTo(-6,-4);ctx.lineTo(11,-8)
          ctx.lineTo(11,8);ctx.lineTo(-6,4);ctx.closePath();ctx.fill();ctx.stroke()
          dot(ctx,-5,0,3.1)
          ctx.strokeStyle=accent;line(ctx,8,-7,8,7)
        })
      }
    },
    {
      name:'Swinging the dot',
      mass:0.31,
      description:'He swings the dot of the i in Dramatized like a pendulum and seats it on the stem again.',
      start(){
        const el=document.querySelector('h1'), b=word(el,'Dramatized',6,1)
        if(!b)return null
        // Locate the dot in the current typeface, using the same text baseline as Lemni.
        const style=getComputedStyle(el)
        const pen=document.createElement('canvas').getContext('2d')
        pen.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
        const m=pen.measureText('i'), em=parseFloat(style.fontSize),r=em*.062
        const aim={x:b.left+(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2,
          y:(b.top+b.bottom+m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2-m.actualBoundingBoxAscent+r}
        const length=em*.39
        function swing(t){
          const u=ease(t,.1,.88)
          const theta=sin(PI*4*u)*.99*(1-u*.73)
          return {x:aim.x+sin(theta)*length,y:aim.y+(cos(theta)-1)*length}
        }
        return scene(el,aim,3.3,t=>{
          const p=swing(t)
          return {...p,look:p,reach:.96-.52*hold(t,.22,.36,.67,.79),
            pulse:sin(PI*ease(t,.3,.52))}
        },(ctx,t)=>{
          const k=hold(t,.04,.13,.86,.95)
          if(!k)return
          const p=swing(t)
          ctx.globalAlpha=k
          dot(ctx,aim.x,aim.y,r+2.8,paper)
          const y=aim.y-length
          ctx.strokeStyle=ink;ctx.lineWidth=1.1
          line(ctx,aim.x,y,p.x,p.y)
          dot(ctx,aim.x,y,2.4)
          dot(ctx,p.x,p.y,r,ink)
        })
      }
    },
    {
      name:'A change of sign',
      mass:0.4,
      description:'He adds a stroke to the minus beside Negative, checks the title and pulls the extra stroke off.',
      start(){
        const el=document.querySelector('h1'), b=word(el,'Negative')
        if(!b)return null
        const aim={x:b.right+Math.min(40,(innerWidth-b.right)*.5),y:b.top+b.height*.57}
        const r=Math.max(8,Math.min(17,innerWidth-aim.x-5))
        const bar=t=>hold(t,.21,.36,.61,.75)
        return scene(el,aim,3.4,t=>{
          const check=hold(t,.37,.47,.54,.66)
          return {x:aim.x+r*(1-bar(t)),y:aim.y-r*bar(t),
            reach:.93-.4*check,pulse:check,
            look:{x:aim.x-(aim.x-b.left)*check,y:aim.y}}
        },(ctx,t)=>{
          const k=hold(t,.05,.17,.79,.93)
          ctx.lineWidth=3.2;ctx.strokeStyle=ink
          if(k>0)line(ctx,aim.x-k*r,aim.y,aim.x+k*r,aim.y)
          const s=bar(t)
          ctx.strokeStyle=accent
          if(s>0)line(ctx,aim.x,aim.y-r,aim.x,aim.y+(2*s-1)*r)
        })
      }
    },
    {
      name:'A paper clip',
      mass:0.74,
      description:'He curls the underline beneath Data & code into a paper clip, tests its spring and straightens it.',
      side:[-1,1],
      start(){
        const el=document.querySelector('.portfolio-nav a[href="#sources"]')
        const b=word(el,'Data & code')
        if(!b)return null
        const aim={x:b.left+1,y:b.bottom+1}
        const base=el.style.textDecorationColor
        const curl=t=>hold(t,.08,.37,.64,.93)
        const spring=t=>sin(ease(t,.36,.65)*4*PI)*3
        function loop(ctx,t){
          const k=curl(t),dy=spring(t)
          const x=b.right-b.width*(1-k),y=aim.y
          // Keep the right end fastened to the text as the left end folds over.
          ctx.beginPath();ctx.moveTo(b.right,y);ctx.lineTo(x-41*k,y)
          ctx.bezierCurveTo(x-57*k,y,x-57*k,y+23*k,x-41*k,y+23*k)
          ctx.lineTo(x-19*k,y+23*k)
          ctx.bezierCurveTo(x-8*k,y+23*k,x-8*k,y+7*k,x-19*k,y+7*k)
          ctx.lineTo(x-40*k,y+7*k)
          ctx.bezierCurveTo(x-47*k,y+7*k,x-47*k,y+16*k,x-40*k,y+16*k)
          ctx.lineTo(x-24*k,y+16*k+dy);ctx.stroke()
        }
        return scene(el,aim,3.5,t=>{
          const k=curl(t)
          el.style.textDecorationColor=k?'transparent':base
          return {x:b.left+(b.width-24)*k,y:aim.y+16*k+spring(t),
            forceX:.63*k,forceY:spring(t)*.19,reach:.94,pulse:Math.abs(spring(t))*.23}
        },(ctx,t)=>{
          if(!curl(t))return
          ctx.strokeStyle=ink;ctx.lineWidth=1.4
          loop(ctx,t)
        },()=>{
          el.style.textDecorationColor=base
          if(!el.getAttribute('style'))el.removeAttribute('style')
        })
      }
    }
  ]
})()
