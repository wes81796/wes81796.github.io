// Small marginalia for the opening scene of the drive home.
;(() => {
  const pick = selector => document.querySelector(selector)
  const color = name => getComputedStyle(document.body).getPropertyValue('--' + name).trim()
  const ease = (t,a,b) => {
    const u = Math.max(0,Math.min(1,(t-a)/(b-a)))
    return u*u*(3-2*u)
  }
  const beat = (t,a,b) => t<=a || t>=b ? 0 : Math.sin(Math.PI*ease(t,a,b))
  const visible = b => b.width && b.top > 5 && b.bottom < innerHeight-6
  function bounds(el,word) {
    const r = new Range(), node = el.firstChild
    const i = node.data.indexOf(word)
    r.setStart(node,i)
    r.setEnd(node,i+word.length)
    return r.getBoundingClientRect()
  }
  function glyph(el,ch) {
    const b = bounds(el,ch), s = getComputedStyle(el)
    const pen = document.createElement('canvas').getContext('2d')
    pen.font = [s.fontStyle,s.fontWeight,s.fontSize,s.fontFamily].join(' ')
    const m = pen.measureText(ch)
    const x = b.left+(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2
    const y = b.top + m.fontBoundingBoxAscent + (m.actualBoundingBoxDescent-m.actualBoundingBoxAscent)/2
    return {x,y,r:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/2,font:pen.font}
  }
  function circle(ctx,p,r,fill) {
    ctx.beginPath()
    ctx.arc(p.x,p.y,r,0,2*Math.PI)
    if (fill) ctx.fill()
    else ctx.stroke()
  }

  window.lemniTricks = [
    {
      name:'Taking the wheel',
      mass:0.82,
      description:'He turns the o in Who into a steering wheel and makes a nervous correction.',
      side:[-.9,1.45],
      start() {
        const el = pick('.article-head h1')
        if (!visible(bounds(el,'o'))) return null
        const {x,y,r} = glyph(el,'o'), ink = color('accent-light')
        const aim = {x,y:y-r}
        const turn = t => -1.17*ease(t,.13,.34) + 2.3*ease(t,.4,.59) -
          1.54*ease(t,.62,.75) + .41*ease(t,.78,.9)
        return {el,aim,duration:3.4,
          frame(t) {
            const a = turn(t)
            return {x:x + r*Math.sin(a),y:y - r*Math.cos(a),reach:.94,
              forceX:.63*Math.sin(a),pulse:beat(t,.35,.48)+beat(t,.61,.73),look:{x:x+43*Math.sin(a),y:y-r-3}}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.globalAlpha = ease(t,.03,.13)-ease(t,.86,.98)
            ctx.strokeStyle = ctx.fillStyle = ink
            ctx.translate(x,y)
            ctx.rotate(turn(t))
            ctx.lineCap = 'round'
            ctx.lineWidth = 1.6
            ctx.beginPath()
            for (const a of [0,Math.PI/2,Math.PI]) {
              ctx.moveTo(0,0)
              ctx.lineTo(.81*r*Math.cos(a),.81*r*Math.sin(a))
            }
            ctx.stroke()
            circle(ctx,{x:0,y:0},r*.21,true)
            ctx.lineWidth = 2.4
            ctx.beginPath()
            ctx.arc(0,0,r,-1.81,-1.33)
            ctx.stroke()
            ctx.restore()
          },
          cleanup() {}
        }
      }
    },
    {
      name:'Missed turn',
      mass:0.34,
      description:'He takes the dot in the byline for a drive, overshoots a turn and backs up.',
      side:[-1,.7],
      start() {
        const el = pick('.byline [data-sort]')
        if (!el || !visible(el.getBoundingClientRect()) || el.firstChild?.data!=='·') return null
        const {x,y} = glyph(el,'·'), aim = {x,y}
        const slate = color('slate'), ink = color('accent-light'), route = color('on-slate-muted')
        const point = t => {
          const along = 96*ease(t,.26,.51)-37*ease(t,.55,.66)-59*ease(t,.74,.91)
          const toward = ease(t,.11,.28)-ease(t,.87,.97)
          const down = ease(t,.64,.74)-ease(t,.76,.86)
          return {x:x+along,y:y+27*toward+17*down}
        }
        return {el,aim,duration:3.85,
          frame(t) {
            const missed = beat(t,.49,.62)
            return {...point(t),reach:.9-.39*missed,pulse:missed,
              look:t>.44 && t<.7 ? {x:x+59,y:y+44} : point(t)}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.globalAlpha = ease(t,.04,.12)-ease(t,.95,1)
            ctx.fillStyle = slate
            circle(ctx,aim,2.9,true)
            ctx.lineWidth = 1
            ctx.setLineDash([2,4])
            ctx.strokeStyle = route
            ctx.beginPath()
            ctx.moveTo(x,y+6)
            ctx.lineTo(x,y+27)
            ctx.lineTo(x+106,y+27)
            ctx.moveTo(x+59,y+27)
            ctx.lineTo(x+59,y+44)
            ctx.stroke()
            ctx.setLineDash([])
            ctx.strokeStyle = ink
            circle(ctx,{x:x+59,y:y+44},4,false)
            ctx.fillStyle = ink
            circle(ctx,point(t),3.65,true)
            ctx.restore()
          },
          cleanup() {}
        }
      }
    },
    {
      name:'Roll call',
      mass:0.3,
      description:'He coaxes a little crowd of I’s out of I (plural) and folds them back into one.',
      side:[1,-1],
      start() {
        const el = pick('.kicker-line cite')
        const b = bounds(el,'I')
        if (!visible(b) || b.top < 40) return null
        const {x,y,font} = glyph(el,'I'), aim = {x,y:y-6}
        const ink = color('accent-light')
        const seat = (t,i) => {
          const u = ease(t,.08+i*.095,.31+i*.095) - ease(t,.79-i*.04,.96-i*.04)
          const dx = (i-1.5)*17, dy = 35-6*Math.abs(i-1.5)
          return {x:x+dx*u,y:y-dy*u-6*Math.sin(Math.PI*u),u}
        }
        return {el,aim,duration:3.6,
          frame(t) {
            const open = ease(t,.09,.26)-ease(t,.68,.94)
            const sweep = ease(t,.24,.59)
            return {x:x+51*(sweep-.5)*open,y:aim.y-34*open,reach:.83,
              pulse:beat(t,.67,.86),look:seat(t,Math.round(3*sweep))}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.fillStyle = ink
            ctx.strokeStyle = ink
            ctx.font = font
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.lineWidth = .9
            for (let i=0;i<4;i++) {
              const p = seat(t,i)
              ctx.globalAlpha = .55*ease(p.u,.65,.95)
              ctx.beginPath()
              ctx.moveTo(x,y-9)
              ctx.lineTo(p.x,p.y+8)
              ctx.stroke()
              ctx.globalAlpha = ease(p.u,.1,.5)
              ctx.fillText('I',p.x,p.y)
            }
            ctx.restore()
          },
          cleanup() {}
        }
      }
    },
    {
      name:'Red light',
      mass:0.65,
      description:'He pulls a traffic signal out of the page edge and taps impatiently until it lets him go.',
      start() {
        const el = pick('.article-top')
        const x = Math.min(innerWidth*.79,pick('.article-head').getBoundingClientRect().right-25)
        const y = el.getBoundingClientRect().bottom
        if (y < 32 || y+40 > innerHeight) return null
        const aim = {x,y}, ink = color('slate'), paper = color('bg'), stop = color('accent')
        const drop = t => ease(t,.08,.26)-ease(t,.8,.94)
        const taps = t => beat(t,.35,.42)+beat(t,.47,.54)+beat(t,.58,.65)
        return {el,aim,duration:3.65,
          frame(t) {
            const height = 32*drop(t), knock = taps(t)
            return {x:x+10*knock,y:y+height-5*knock,reach:.91-.31*knock,
              pulse:knock*.76,look:{x,y:y+height-(t<.63 ? 25 : t<.71 ? 15 : 5)}}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.beginPath()
            ctx.rect(x-12,y,24,36)
            ctx.clip()
            ctx.translate(x,y+32*drop(t))
            ctx.rotate(-.08*taps(t))
            ctx.fillStyle = ink
            ctx.beginPath()
            ctx.roundRect(-8,-39,16,39,5)
            ctx.fill()
            const light = t<.63 ? 0 : t<.71 ? 1 : 2
            for (let i=0;i<3;i++) {
              ctx.globalAlpha = i===light ? 1 : .22
              ctx.fillStyle = i===0 ? stop : paper
              ctx.strokeStyle = paper
              circle(ctx,{x:0,y:-25+10*i},3.2,true)
              if (i===light) circle(ctx,{x:0,y:-25+10*i},3.35,false)
            }
            ctx.restore()
          },
          cleanup() {}
        }
      }
    },
    {
      name:'Déjà vu',
      mass:0.24,
      description:'He circles “before” in the first sentence, hesitates, and does it all over again.',
      side:[1,-1],
      start() {
        const el = pick('.lede')
        const b = bounds(el,'before')
        if (!visible(b)) return null
        const x = b.left+b.width/2, y = b.top+b.height/2, ink = color('accent')
        const rx = b.width/2+4, ry = b.height/2+2
        const aim = {x,y:y+ry}
        const loop = (ctx,t,i) => {
          const start = Math.PI/2, end = start + 2*Math.PI*ease(t,.07+i*.45,.39+i*.45)
          if (ctx) {
            ctx.beginPath()
            ctx.ellipse(x,y+i,rx+i*2,ry,-.04+i*.09,start,end)
            ctx.stroke()
          }
          return {x:x+rx*Math.cos(end),y:y+ry*Math.sin(end)}
        }
        return {el,aim,duration:3.5,
          frame(t) {
            const pause = beat(t,.39,.52)
            return {...loop(null,t,t<.45 ? 0 : 1),reach:.9-.59*pause,pulse:pause,
              look:pause ? {x,y} : undefined}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.strokeStyle = ink
            ctx.lineWidth = 1.3
            ctx.lineCap = 'round'
            for (let i=0;i<2;i++) {
              ctx.globalAlpha = .77*(1-ease(t,.4+i*.45,.54+i*.45))
              loop(ctx,t,i)
            }
            ctx.restore()
          },
          cleanup() {}
        }
      }
    }
  ]
})()
