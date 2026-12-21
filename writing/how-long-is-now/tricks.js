// All movement is visual. Slider values and the reader's playback state stay untouched.
;(() => {
  const ease = (t,a,b) => {
    const u = Math.max(0,Math.min(1,(t-a)/(b-a)))
    return u*u*(3-2*u)
  }
  const bump = (t,a,b) => t<=a || t>=b ? 0 : Math.sin(Math.PI*ease(t,a,b))
  const accent = () => getComputedStyle(document.body).getPropertyValue('--accent').trim()
  function restore(nodes,attr) {
    const originals = nodes.map(el => el.getAttribute(attr))
    return () => nodes.forEach((el,i) => {
      if (originals[i] != null) el.setAttribute(attr,originals[i])
      else if (el.hasAttribute(attr)) el.removeAttribute(attr)
    })
  }

  // Give keyboard, pointer and playback immediate priority over the little visitor.
  function timeline(make) {
    const el = document.querySelector('.timeline')
    const rect = el.getBoundingClientRect(), matrix = el.getScreenCTM()
    const busy = () => el.matches(':hover,:focus-within,.active')
    if (!matrix || !rect.width || rect.top < 0 || rect.bottom > innerHeight || busy()) return null
    const point = (x,y) => ({x:matrix.a*x+matrix.e, y:matrix.d*y+matrix.f})
    const job = make(el,point,accent())
    let stopped = false
    return {...job,el,
      frame(t) {
        if (!stopped && busy()) {
          stopped = true
          job.cleanup()
        }
        return stopped ? {...job.aim,reach:0} : job.frame(t)
      },
      paint(ctx,t) { if (!stopped) job.paint?.(ctx,t) },
      cleanup() { if (!stopped) job.cleanup() }
    }
  }

  window.lemniTricks = [
    {
      name:'Borrowed time',
      mass:0.84,
      description:'He pulls the first interval into the past, lets it snap back, then tries a longer stretch.',
      side:[-1,-.2],
      start:() => timeline((el,point,ink) => {
        const line = el.querySelector('line')
        const aim = point(line.x1.baseVal.value,line.y1.baseVal.value)
        const tug = t => (ease(t,.09,.26)-ease(t,.31,.39))
          + 1.85*(ease(t,.47,.7)-ease(t,.76,.86))
        let end = aim
        return {aim,duration:3.45,
          frame(t) {
            const detail = {variant:0,amount:tug(t)}
            el.dispatchEvent(new CustomEvent('lemni-touch',{detail}))
            end = detail.contact || aim
            const jump = bump(t,.31,.46)+bump(t,.76,.94)
            return {...end,forceX:-.56*tug(t)+.66*jump,reach:.95-.44*jump,look:aim,pulse:jump}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.globalAlpha = ease(t,.07,.19)-ease(t,.86,.97)
            ctx.strokeStyle = ctx.fillStyle = ink
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.moveTo(aim.x,aim.y-6)
            ctx.lineTo(aim.x,aim.y+6)
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(end.x,end.y,3.2,0,2*Math.PI)
            ctx.fill()
            ctx.restore()
          },
          cleanup() { el.dispatchEvent(new CustomEvent('lemni-touch',{detail:null})) }
        }
      })
    },
    {
      name:'Falling seconds',
      mass:0.32,
      description:'He tips nine tick marks over like dominoes and catches the wave on its way back.',
      side:[-.6,-1],
      start:() => timeline((el,point) => {
        const ticks = [...el.querySelectorAll('g:first-of-type > path')].slice(45,54)
        const aim = point(450,29), last = point(530,29)
        return {aim,duration:3.05,
          frame(t) {
            const tall = ease(t,.06,.18)-ease(t,.8,.93)
            ticks.forEach((tick,i) => {
              const lean = ease(t,.15+i*.035,.25+i*.035) - ease(t,.74-i*.031,.84-i*.031)
              const x = 450+10*i, stretch = 1+tall*(i%5 ? 2.45 : .95)
              tick.setAttribute('transform','translate('+x+' 24) rotate('+(-61*lean)+') scale('+
                (1+tall)+ ' '+stretch+') translate('+(-x)+' -24)')
            })
            const tip = ease(t,.15,.25)-ease(t,.74,.84)
            return {...point(450+12*tip,29+7*tall-6*tip),reach:.92-.58*(ease(t,.25,.34)-ease(t,.66,.75)),
              pulse:bump(t,.15,.3)+bump(t,.72,.88),
              look:{x:aim.x+(last.x-aim.x)*(ease(t,.15,.51)-ease(t,.51,.82)),y:aim.y}}
          },
          cleanup:restore(ticks,'transform')
        }
      })
    },
    {
      name:'One size fits all',
      mass:0.67,
      description:'He lines up the three lengths of now, but they slip back out of sync one by one.',
      side:[1,0],
      start:() => timeline((el,point,ink) => {
        const lines = [...el.querySelectorAll('line')]
        const intervals = lines.map(line => ({
          left:line.x1.baseVal.value, right:line.x2.baseVal.value, y:line.y1.baseVal.value
        }))
        const center = el.querySelector('#moment').transform.baseVal.getItem(0).matrix.e
        const half = 74, x = center+half, aim = point(x,9)
        const join = (t,i) => ease(t,.08+i*.115,.29+i*.115)-ease(t,.76-i*.075,.95-i*.075)
        return {aim,duration:3.55,
          frame(t) {
            lines.forEach((line,i) => {
              const r = intervals[i], k = join(t,i)
              const dx = (center-half-r.left)*k
              const scale = 1 + (2*half/(r.right-r.left)-1)*k
              line.style.transformBox = 'fill-box'
              line.style.transformOrigin = 'left center'
              line.style.transform = 'translateX('+dx+'px) scaleX('+scale+')'
            })
            const scan = ease(t,.1,.48)-ease(t,.61,.91)
            return {...point(x,9+41*scan),reach:.9,
              look:point(center-half,9+41*scan),pulse:bump(t,.61,.79)}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.strokeStyle = ink
            ctx.lineWidth = 1.3
            ctx.setLineDash([2,3])
            ctx.globalAlpha = ease(t,.05,.25)-ease(t,.8,.97)
            for (const xx of [center-half,x]) {
              const a = point(xx,3), b = point(xx,55)
              ctx.beginPath()
              ctx.moveTo(a.x,a.y)
              ctx.lineTo(b.x,b.y)
              ctx.stroke()
            }
            ctx.restore()
          },
          cleanup:restore(lines,'style')
        }
      })
    },
    {
      name:'Off the clock',
      mass:0.53,
      description:'He swings the present marker like a metronome, then catches it on the beat.',
      side:[-1,0],
      start:() => timeline((el,point,ink) => {
        const marker = el.querySelector('#moment'), hand = marker.querySelector('path')
        const x = marker.transform.baseVal.getItem(0).matrix.e
        const aim = point(x,0)
        const angle = t => .99*(ease(t,.11,.28)-ease(t,.79,.89)) *
          Math.cos(Math.max(0,t-.3)*8*Math.PI)
        const tip = t => point(x+24*Math.sin(angle(t)),24-24*Math.cos(angle(t)))
        return {aim,duration:3.6,
          frame(t) {
            hand.setAttribute('transform','rotate('+(angle(t)*180/Math.PI)+' 0 24)')
            const wait = ease(t,.3,.37)-ease(t,.74,.8)
            const p = tip(t)
            return {x:p.x + (aim.x + 23 - p.x)*wait, y:p.y-7*wait,look:p,
              reach:.93-.66*wait,pulse:bump(t,.27,.38)+bump(t,.79,.93)}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.globalAlpha = .42*(ease(t,.1,.29)-ease(t,.79,.91))
            ctx.lineWidth = 1
            ctx.strokeStyle = ink
            ctx.beginPath()
            for (let i=-4;i<=4;i++) {
              const a = i*.25, r = i%2 ? 30 : 33
              const p = point(x+27*Math.sin(a),24-27*Math.cos(a))
              const q = point(x+r*Math.sin(a),24-r*Math.cos(a))
              ctx.moveTo(p.x,p.y)
              ctx.lineTo(q.x,q.y)
            }
            ctx.stroke()
            ctx.restore()
          },
          cleanup:restore([hand],'transform')
        }
      })
    },
    {
      name:'A literal measure',
      mass:0.46,
      description:'He measures the word “now” and reluctantly extends the ruler to include the question mark.',
      start() {
        const el = document.querySelector('h1 i')
        const b = el.getBoundingClientRect()
        if (!b.width || b.top < 8 || b.bottom > innerHeight-24) return null
        const r = new Range()
        r.setStart(el.firstChild,0)
        r.setEnd(el.firstChild,el.firstChild.length-1)
        const word = r.getBoundingClientRect().width
        const aim = {x:b.left+b.width*.5, y:b.bottom+3}
        const ink = accent()
        const end = t => b.left + word*ease(t,.08,.44) + (b.width-word)*ease(t,.6,.77)
        return {el,aim,duration:3.45,
          frame(t) {
            const check = bump(t,.45,.61)
            return {x:end(t),y:aim.y-6*check,reach:.91-.38*check,
              look:{x:b.right-7,y:aim.y-b.height*.4},pulse:check}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.globalAlpha = ease(t,.07,.19)-ease(t,.84,.98)
            ctx.lineWidth = 1.2
            ctx.strokeStyle = ink
            const right = end(t)
            ctx.beginPath()
            ctx.moveTo(b.left,aim.y)
            ctx.lineTo(right,aim.y)
            for (let x=b.left, i=0;x<right;x+=6,i++) {
              ctx.moveTo(x,aim.y)
              ctx.lineTo(x,aim.y+(i%5 ? 4 : 8))
            }
            ctx.moveTo(right,aim.y-3)
            ctx.lineTo(right,aim.y+9)
            ctx.stroke()
            ctx.restore()
          },
          cleanup() {}
        }
      }
    }
  ]
})()
