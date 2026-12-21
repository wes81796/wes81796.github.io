// The props belong to the page. Only the loose full stop needs to move in the DOM.
;(() => {
  const css = getComputedStyle(document.body)
  const color = key => css.getPropertyValue('--' + key).trim()
  const light = color('accent-light'), accent = color('accent')
  const ink = color('ink'), card = color('card'), blue = color('plain')
  const {sin, cos, PI} = Math
  const phase = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
  const ease = (t, a, b) => {
    const u = phase(t, a, b)
    return u * u * (3 - 2 * u)
  }
  const hold = (t, a, b, c, d) => ease(t,a,b) - ease(t,c,d)
  const dot = (ctx,x,y,r,fill) => {
    ctx.fillStyle = fill
    ctx.beginPath(); ctx.arc(x,y,r,0,PI*2); ctx.fill()
  }
  function scene(el, aim, duration, frame, draw, cleanup = () => {}) {
    if (aim.x < 4 || aim.y < 4 || aim.x > innerWidth-4 || aim.y > innerHeight-4) return null
    return {el, aim, duration, frame, cleanup, paint(ctx,t) {
      if (!draw) return
      ctx.save()
      ctx.lineCap = ctx.lineJoin = 'round'
      draw(ctx,t)
      ctx.restore()
    }}
  }

  window.lemniTricks = [
    {
      name:'A bouncing stop',
      mass:0.21,
      description:'He tosses the period from Tiny Dreamer, misses the first catch and nudges it back into place.',
      side:[-.65,-1],
      start(){
        const el = document.querySelector('.intro h1 span')
        const b = el.getBoundingClientRect(), original = el.getAttribute('style')
        const size = parseFloat(getComputedStyle(el).fontSize)
        const aim = {x:b.left + size*.15, y:b.bottom - size*.28}
        const sign = aim.x < innerWidth-76 ? 1 : -1
        const travel = Math.min(55, innerWidth-16-aim.x)
        function cleanup(){
          el.setAttribute('style',original || '')
          if(original == null)el.removeAttribute('style')
        }
        return scene(el,aim,3.2,t=>{
          const toss = phase(t,.12,.51), bounce = phase(t,.51,.69)
          const returnHome = ease(t,.71,.91)
          const dx = (sign>0 ? travel : -12)*(toss*.72+bounce*.28)*(1-returnHome)
          const dy = -4*toss*(1-toss)*Math.min(58,size*.83)
                   - 4*bounce*(1-bounce)*22 - 10*sin(PI*returnHome)
          el.style.position='relative'; el.style.left=dx+'px'; el.style.top=dy+'px'
          const look = {x:aim.x+dx, y:aim.y+dy}
          const catchUp = ease(t,.38,.56)-ease(t,.63,.72)
          return {x:look.x-12*sign*catchUp, y:aim.y+Math.max(-12,dy)+6*catchUp,
            reach:.95-.52*hold(t,.15,.24,.38,.52), look, pulse:sin(PI*bounce)}
        },null,cleanup)
      }
    },
    {
      name:'Second growth',
      mass:0.33,
      description:'He grows two leaves on a pruned branch and pinches them off. On phones the sprout grows from the opening question mark.',
      side:[0,1.3],
      start(){
        let el = document.querySelector('.tree')
        const tree = !!el.getBoundingClientRect().width
        let aim, angle, length
        if (tree){
          // This cross is the end of the third dashed branch in the actual SVG.
          const p = new DOMPoint(255,112).matrixTransform(el.getScreenCTM())
          aim = {x:p.x,y:p.y}; angle = -.5
          length=Math.min(39,innerWidth-aim.x-12)
        } else {
          // Mobile omits the tree. The closing punctuation grows a branch instead.
          el = document.querySelector('.intro p')
          const word = el.firstChild, i = word.data.indexOf('?')
          if(i<0)return null
          const range = new Range()
          range.setStart(word,i); range.setEnd(word,i+1)
          const b = range.getBoundingClientRect()
          const room = b.right+65<innerWidth
          aim = room ? {x:b.right+2,y:b.bottom-6} : {x:b.right-4,y:b.bottom+1}
          angle = room ? -.24 : Math.PI-.35
          length=room?36:27
        }
        const tip = t => {
          const h = length * hold(t,.13,.45,.75,.92)
          return {x:aim.x+h*cos(angle),y:aim.y+h*sin(angle)}
        }
        const growth=scene(el,aim,3.4,t=>{
          const p = tip(t)
          return {...p,reach:.97,pulse:hold(t,.41,.49,.56,.66),
            look:{x:p.x+9*hold(t,.42,.5,.55,.67),y:p.y-4}}
        },(ctx,t)=>{
          const p = tip(t)
          ctx.strokeStyle=light;ctx.lineWidth=1.7
          ctx.beginPath();ctx.moveTo(aim.x,aim.y)
          ctx.quadraticCurveTo((aim.x+p.x)/2,p.y,p.x,p.y);ctx.stroke()
          for(const side of [-1,1]){
            const cut = phase(t,side<0?.57:.67,side<0?.8:.9)
            const sprout = ease(t,side<0?.22:.31,side<0?.36:.46)
            ctx.save()
            ctx.translate(p.x+cut*9,p.y+cut*cut*23)
            ctx.rotate(angle+side*(.62+cut*1.8))
            ctx.scale(sprout*(1-cut),sprout*(1-cut))
            ctx.fillStyle=light;ctx.strokeStyle=ink;ctx.lineWidth=.85;ctx.beginPath();ctx.moveTo(0,0)
            ctx.quadraticCurveTo(4,-7,13,0);ctx.quadraticCurveTo(6,7,0,0);ctx.fill();ctx.stroke()
            ctx.restore()
          }
        })
        if(growth&&!tree)growth.side=[Math.cos(angle)>0?1.8:-1.8,.5]
        return growth
      }
    },
    {
      name:'Holding equal',
      mass:0.61,
      description:'He tries to hold two strokes level beside the question, catches the slipping one and makes an equals sign.',
      side:[-.6,-1],
      start(){
        const el = document.querySelector('#question')
        const range = new Range(); range.selectNodeContents(el)
        const b = Array.from(range.getClientRects()).at(-1)
        const room = b.right+56 < innerWidth
        const aim = room ? {x:b.right+30,y:(b.top+b.bottom)/2} : {x:b.right-30,y:b.top-11}
        const slip = t => hold(t,.33,.45,.56,.72)
        return scene(el,aim,3.3,t=>{
          const sag = slip(t)
          return {x:aim.x+12,y:aim.y+4+sag*16-9*hold(t,.03,.15,.21,.31),
            forceY:sag-.66*hold(t,.58,.69,.72,.78),pulse:sag,reach:.95,look:{x:aim.x+12,y:aim.y+4+sag*16}}
        },(ctx,t)=>{
          const sag = slip(t)
          ctx.lineWidth=2.7;ctx.strokeStyle=accent
          for(const side of [-1,1]){
            const k = hold(t,side<0?.06:.17,side<0?.2:.31,.81,.95)
            if (!k) continue
            const y = aim.y+side*4
            ctx.beginPath();ctx.moveTo(aim.x+12-24*k,y)
            ctx.lineTo(aim.x+12,y+(side>0?16*sag:0));ctx.stroke()
          }
        })
      }
    },
    {
      name:'Runaway seed',
      mass:0.29,
      description:'Three seeds hop out of the seed selector and he chases the last one back.',
      side:[0,-1],
      start(){
        const el = document.querySelector('#seed'), b=el.getBoundingClientRect()
        const stacked=matchMedia('(max-width:640px)').matches
        const aim = {x:b.right-(stacked?0:12),y:b.top+(stacked?24:4)}
        const dir = b.right+79 < innerWidth ? 1 : -1
        function seed(t,i){
          const start = .1+i*.076
          const u = phase(t,start,start+.32), v = phase(t,.51+i*.095,.68+i*.11)
          const x = aim.x+dir*(21+i*21)*(u-v)
          const y = aim.y-4*(u*(1-u)*(stacked?12+i*4:34+i*6)+v*(1-v)*(stacked?7+i*3:14+i*4))
          return {x,y,u,v}
        }
        return scene(el,aim,3.6,t=>{
          const p = seed(t,2)
          const chase = hold(t,.38,.61,.69,.91)
          return {x:aim.x+dir*69*chase,y:aim.y-8*chase,
            look:{x:p.x,y:p.y},reach:.8,pulse:hold(t,.51,.57,.63,.7)}
        },(ctx,t)=>{
          for(let i=0;i<3;i++){
            const {x,y,u,v} = seed(t,i)
            const k = Math.min(1,u*5,(1-v)*5)
            if(k<=0)continue
            ctx.save();ctx.translate(x,y);ctx.rotate(dir*(u+v)*6)
            ctx.fillStyle=i===2?accent:blue
            ctx.beginPath();ctx.ellipse(0,0,5*k,3.1*k,.6,0,2*PI);ctx.fill()
            ctx.restore()
          }
        })
      }
    },
    {
      name:'Mending the dashes',
      mass:0.39,
      description:'He borrows the three dashes beside PRUNED, folds them into a triangle and reluctantly dismantles it.',
      side:[-.45,-1],
      start(){
        const el = document.querySelector('.legend .pruned'), b=el.getBoundingClientRect()
        const aim = {x:b.left+11.5,y:b.top+b.height/2}
        const fold = t => hold(t,.09,.37,.62,.91)
        return scene(el,aim,3.2,t=>{
          const k=fold(t)
          return {x:aim.x+8*(1-k),y:aim.y-24*k,reach:.95,
            pulse:hold(t,.39,.45,.52,.6)}
        },(ctx,t)=>{
          const k=fold(t)
          if(!k)return
          ctx.fillStyle=card;ctx.fillRect(b.left-1,aim.y-4,26,8)
          ctx.strokeStyle=ink;ctx.lineWidth=2.7;ctx.lineCap='butt'
          const vertices = [[0,-24],[9,-9],[-9,-9],[0,-24]]
          for(let i=0;i<3;i++){
            const x=-11.5+i*8.5
            ctx.beginPath()
            for(let j=0;j<2;j++){
              const p=vertices[i+j]
              const a=aim.x+(x+6*j)*(1-k)+p[0]*k,d=aim.y+p[1]*k
              if(j)ctx.lineTo(a,d);else ctx.moveTo(a,d)
            }
            ctx.stroke()
          }
          if(k>.9)dot(ctx,aim.x,aim.y-15,2*(k-.9)*10,accent)
        })
      }
    }
  ]
})()
