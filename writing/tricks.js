// The dictionary gets a visit from its rather opinionated typesetter.
;(() => {
  const pick = selector => document.querySelector(selector)
  const color = key => getComputedStyle(document.body).getPropertyValue('--' + key).trim()
  const ease = (t, from, to) => {
    const u = Math.max(0, Math.min(1, (t - from) / (to - from)))
    return u * u * (3 - 2 * u)
  }
  const bump = (t, at, span) => t<=at || t>=at+span ? 0 : Math.sin(Math.PI * ease(t, at, at + span))
  const visible = b => b.width && b.top > 6 && b.bottom < innerHeight - 6
  const measure = (el, i) => {
    const r = new Range()
    r.setStart(el.firstChild, i)
    r.setEnd(el.firstChild, i + 1)
    return r.getBoundingClientRect()
  }
  function putBack(el) {
    const original = el.getAttribute('style')
    return () => {
      if (original != null) el.setAttribute('style', original)
      else if (el.hasAttribute('style')) el.removeAttribute('style')
    }
  }

  // Locate the dot in the actual typeface, independent of tracking and font size.
  function dots(el) {
    const pen = document.createElement('canvas').getContext('2d')
    const s = getComputedStyle(el)
    pen.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily
    const m = pen.measureText('i')
    const top = m.fontBoundingBoxAscent - m.actualBoundingBoxAscent
    const r = parseFloat(s.fontSize) * .062
    return [...el.textContent.matchAll(/i/g)].slice(0, 2).map(({index}) => {
      const b = measure(el, index)
      return {x:b.left + m.width / 2, y:b.top + top + r, r}
    })
  }

  window.lemniTricks = [
    {
      name:'Dot exchange',
      mass:0.16,
      description:'He trades the dots over the two i’s in Writing, then checks that both landed.',
      side:[-.45,-1],
      start() {
        const el = pick('main header h1')
        if (!visible(el.getBoundingClientRect())) return null
        const [a,b] = dots(el)
        if (!b) return null
        const ink = color('ink'), paper = color('bg'), mark = color('accent')
        const aim = {x:a.x, y:a.y}
        const position = (t, first) => {
          const u = ease(t, first ? .18 : .29, first ? .65 : .75)
          const k = first ? u : 1 - u
          const hop = bump(t, first ? .65 : .75, .12)
          return {x:a.x + (b.x - a.x) * k,
            y:a.y - (first ? 6.4 : 2.8) * a.r * Math.sin(Math.PI * u) - hop * a.r}
        }
        return {el, aim, duration:3.15,
          frame(t) {
            return {...position(t, true), reach:.94 - .68 * ease(t,.64,.81),
              look:position(t, t < .49 || t > .85), pulse:bump(t,.61,.14)}
          },
          paint(ctx,t) {
            ctx.save()
            const dot = (p,r,c) => {
              ctx.fillStyle = c
              ctx.beginPath()
              ctx.arc(p.x,p.y,r,0,2*Math.PI)
              ctx.fill()
            }
            ctx.globalAlpha = ease(t,.06,.17) - ease(t,.88,.98)
            for (const p of [a,b]) dot(p,a.r*1.43,paper)
            dot(position(t,false),a.r,ink)
            dot(position(t,true),a.r,mark)
            ctx.restore()
          },
          cleanup() {}
        }
      }
    },
    {
      name:'Sound it out',
      mass:0.23,
      description:'He taps out the pronunciation, then goes back to stress the first syllable.',
      side:innerWidth<=760?[2.1,-.12]:[1.2,-1.9],
      start() {
        const el = pick('.definition > span'), node = el.firstChild
        if (!visible(el.getBoundingClientRect()) || !node.data) return null
        const chars = [...node.data]
        const seats = chars.map((_,i) => {
          const b = measure(el,i)
          return {x:b.left + b.width/2, y:b.top}
        })
        const letters = chars.map(char => {
          const letter = document.createElement('span')
          letter.style.cssText = 'all:unset;position:relative'
          letter.textContent = char
          return letter
        })
        // Find space beside the noun before stretching over the syllables.
        const noun = pick('.definition i').getBoundingClientRect()
        const end = seats.length-2, aim = {x:noun.right+(innerWidth<=760?37:4),y:seats[1].y-13}
        return {el,aim,duration:3.2,staff:{y:seats[1].y-17,end:noun.right},
          frame(t) {
            if (node.parentNode === el) el.replaceChildren(...letters)
            const sweep = ease(t,.63,.84)
            const index = 1 + (end-1)*(ease(t,.11,.61)-sweep)
            const i = Math.floor(index), part = index - i
            const accent = bump(t,.80,.17)
            // Tap on the way out, then return to the stress in a single arc.
            const arc = t<.63 ? 8*Math.sin(part*Math.PI)**2 : 15*Math.sin(sweep*Math.PI)
            for (let j=1; j<=end; j++) {
              const lift = bump(t,.09+(j-1)*.085,.24) + (j===1 ? 1.4*accent : 0)
              letters[j].style.top = -9*lift + 'px'
              letters[j].style.color = lift > .21 ? 'var(--accent)' : ''
            }
            return {x:seats[i].x + (seats[i+1].x - seats[i].x)*part,
              y:seats[i].y - 5 - arc - 9*accent,
              pulse:accent,reach:1,forceY:.36*accent-.35*arc/15}
          },
          cleanup() { if (letters[0].parentNode === el) el.replaceChildren(node) }
        }
      }
    },
    {
      name:'Upright noun',
      mass:0.62,
      description:'He tries to straighten the italic noun twice, but it keeps leaning back.',
      side:[1,-.5],
      start() {
        const el = pick('.definition i'), b = el.getBoundingClientRect()
        if (!visible(b)) return null
        const aim = {x:b.right-3,y:b.top + b.height*.26}
        return {el,aim,duration:3.1,
          frame(t) {
            const push = ease(t,.11,.26)-ease(t,.34,.39) + 1.5*(ease(t,.5,.72)-ease(t,.79,.84))
            const spring = bump(t,.385,.09) + 1.3*bump(t,.835,.1) - .35*bump(t,.925,.065)
            const tilt = .26*push - .11*spring
            el.style.display = 'inline-block'
            el.style.transformOrigin = 'left 80%'
            el.style.transform = 'skewX(' + tilt + 'rad)'
            return {x:aim.x - 23*tilt, y:aim.y - 9*spring, pulse:Math.max(0,spring)*.7,forceX:-.52*push+.65*spring,
              reach:.95 - .54*(ease(t,.34,.4)-ease(t,.44,.5)+ease(t,.79,.85))}
          },
          cleanup:putBack(el)
        }
      }
    },
    {
      name:'A second opinion',
      mass:0.45,
      description:'He pulls two more numbered entries out of the definition, then folds them back into 1.',
      side:[1,.4],
      start() {
        const el = pick('.definition b'), b = el.getBoundingClientRect()
        if (!visible(b)) return null
        const style = getComputedStyle(el), font = style.font, ink = style.color
        const aim = {x:b.left+b.width/2,y:b.bottom}
        const paragraph = el.parentElement
        const wrapped = paragraph.getBoundingClientRect().height > 1.5*parseFloat(getComputedStyle(paragraph).lineHeight)
        const margin = wrapped ? Math.min(b.left-2,b.width+4) : 0
        const reveal = (t,i) => ease(t,.15+.23*i,.34+.23*i) - ease(t,.79-.17*i,.95-.17*i)
        return {el,aim,duration:3.35,
          frame(t) {
            const one = reveal(t,0), two = reveal(t,1)
            return {x:aim.x-margin*one, y:aim.y + b.height * (one+two),reach:.95,
              pulse:bump(t,.34,.14)+bump(t,.57,.14)}
          },
          paint(ctx,t) {
            ctx.save()
            ctx.font = font
            ctx.fillStyle = ink
            ctx.textBaseline = 'middle'
            let y = b.top + b.height/2
            for (let i=0; i<2; i++) {
              const open = reveal(t,i)
              y += b.height*open
              ctx.globalAlpha = ease(open,wrapped ? .62 : .28,.85)
              ctx.fillText((i+2)+'.',b.left-margin,y)
            }
            ctx.restore()
          },
          cleanup() {}
        }
      }
    },
    {
      name:'Reading between the lines',
      mass:0.87,
      description:'He plucks the rule under Essays, then damps the vibration with a second tap.',
      side:[-.5,-1],
      start() {
        const el = pick('.essays h2'), b = el.getBoundingClientRect()
        if (!visible(b)) return null
        const aim = {x:b.left+b.width*.47, y:b.bottom-.5}
        const rule = getComputedStyle(el).borderBottomColor, ink = color('accent')
        const pull = t => 19*(ease(t,.13,.34)-ease(t,.39,.43))
        const ring = t => 13*Math.sin(59*(t-.43))*Math.exp(-4.5*(t-.43)) *
          (ease(t,.41,.44)-ease(t,.77,.84))
        return {el,aim,duration:2.95,
          frame(t) {
            el.style.borderBottomColor = 'transparent'
            const recoil = ease(t,.39,.48)-ease(t,.66,.81)
            return {x:aim.x,y:aim.y+pull(t)+13*recoil,forceY:pull(t)/19-.81*recoil,reach:.93-.64*recoil,
              pulse:bump(t,.38,.18),look:{x:aim.x,y:aim.y-ring(t)}}
          },
          paint(ctx,t) {
            ctx.save()
            const pluck = pull(t), wave = ring(t)
            ctx.beginPath()
            ctx.moveTo(b.left,aim.y)
            ctx.quadraticCurveTo((b.left+aim.x)/2,aim.y + pluck/2-wave,
              aim.x,aim.y+pluck-wave)
            ctx.quadraticCurveTo((b.right+aim.x)/2,aim.y + pluck/2-wave,b.right,aim.y)
            ctx.strokeStyle = rule
            ctx.lineWidth = 1
            ctx.stroke()
            ctx.globalAlpha = .7*(ease(t,.1,.3)-ease(t,.78,.88))
            ctx.strokeStyle = ink
            ctx.stroke()
            ctx.restore()
          },
          cleanup:putBack(el)
        }
      }
    }
  ]
})()
