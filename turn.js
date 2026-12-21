// All navigation stays native. During a page turn the browser carries a few
// named pieces across documents, including Back / Forward from the cache.
;(() => {
 const root = document.documentElement
 const sections = ['/research/', '/software/', '/writing/']
 const page = url => new URL(url).pathname.replace(/index\.html$/, '')
 const intros = new Set(['print-title', 'set-ink', 'write-line', 'rule-in'])
 const letters = 24, rows = 15, pins = 15
 // One clock for the flight, stagger, and mechanical work inside each illustration.
 const pace = 1.65

 function visible(rect) {
  return rect.width && rect.height && rect.bottom > 0 && rect.top < innerHeight &&
    rect.right > 0 && rect.left < innerWidth
 }

 // Borrow the section name or article title from the link the reader followed.
 function heading(other) {
  const links = document.querySelectorAll('.entrylink, .preview, .essays h3 a')
  for (const link of links) {
   if (page(link.href) !== other) continue
   const label = link.querySelector('strong span,h2') || link
   if (visible(label.getBoundingClientRect())) return label
  }
  return document.body.classList.contains('front') ? null : document.querySelector('h1')
 }

 // The original line stays intact, including kerning, links, and italic runs.
 // Only the temporary, inaccessible snapshot copies move independently.
 function typeset(title, layer) {
  if (!title || !visible(title.getBoundingClientRect())) return false
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT)
  const range = new Range()
  let n = 0
  while (walker.nextNode()) {
   const text = walker.currentNode
   if (text.parentElement.closest('#seed')) continue
   const css = getComputedStyle(text.parentElement)
   for (const match of text.data.matchAll(/\S/gu)) {
    if (n === letters) return false
    range.setStart(text, match.index)
    range.setEnd(text, match.index + match[0].length)
    const b = range.getBoundingClientRect()
    if (!visible(b)) continue
    const glyph = document.createElement('span')
    glyph.textContent = match[0]
    Object.assign(glyph.style, {
     viewTransitionName: 'sort-' + n++, position:'absolute', whiteSpace:'pre',
     left:b.left+'px', top:b.top+'px', width:b.width+'px', height:b.height+'px',
     fontFamily:css.fontFamily, fontWeight:css.fontWeight, fontStyle:css.fontStyle,
     fontSize:css.fontSize, lineHeight:b.height+'px', color:css.color,
     textTransform:css.textTransform, letterSpacing:css.letterSpacing
    })
    layer.append(glyph)
   }
  }
  return n > 0
 }

 // A handful of points migrate from the old drawing into the new one.
 // The two live renderers supply their own projected coordinates.
 function register(art, layer) {
  const r = art.getBoundingClientRect(), samples = []
  const canvas = art.matches('canvas') ? art : art.querySelector('canvas')
  canvas?.dispatchEvent(new CustomEvent('proof-points',{detail:{samples,count:pins}}))
  const path = art.querySelector('.trace, .band + g + path')
  const matrix = path?.getScreenCTM()
  if (art.matches('.definition')) {
   const range = new Range()
   range.selectNodeContents(art.querySelector('p'))
   const lines = [...range.getClientRects()].filter(line => line.width > r.width*.15)
   for (const line of lines) {
    const n = Math.round(pins/lines.length)
    for (let j=0;j<n;j++) samples.push({x:line.left+line.width*(j+.5)/n,y:line.bottom})
   }
  }
  for (let i = 0; i < pins; i++) {
   const u = i / (pins-1)
   const p = samples[i] || (matrix && path.getPointAtLength(path.getTotalLength()*i/pins).matrixTransform(matrix))
    || {x:r.left+r.width*(.06+.88*u),y:r.top+r.height*(art.matches('.definition') ? .77 : .5)}
   const pin = document.createElement('span')
   pin.style.cssText = 'position:absolute;border-radius:50%;background:var(--accent);width:5px;height:5px'
   pin.style.viewTransitionName = 'pin-' + i
   pin.style.left = p.x - 2.5 + 'px'
   pin.style.top = p.y - 2.5 + 'px'
   layer.append(pin)
  }
 }

 // A border normally gets flattened into its link's outgoing snapshot.
 // Lift the visible rules out first, using the actual scrolled positions.
 function writingRules(entering,clear) {
  const key='wes.writing.rules'
  try {
   if(entering){
    const saved=sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    const rules=JSON.parse(saved)
    if(rules && Date.now()-rules.at<10000 && rules.stacked===matchMedia('(max-width:760px)').matches)
     return rules
    return
   }
   const lift=[]
   const take=(selector,side='Top')=>Array.from(document.querySelectorAll(selector),el=>{
    const b=el.getBoundingClientRect(),style=getComputedStyle(el)
    const border='border'+side
    const height=parseFloat(style[border+'Width'])
    const y=side==='Top'?b.top:b.bottom-height
    if(!height||y<0||y>=innerHeight||!visible(b))return
    const prop=border+'Color'
    lift.push([el,prop,el.style[prop]])
    return {x:b.left,y,width:b.width,color:style[prop]}
   }).filter(Boolean)
   const rules={at:Date.now(),stacked:matchMedia('(max-width:760px)').matches,
    upper:take('.entrylink'),lower:take('.preview'),nav:take('body>nav','Bottom'),foot:take('body>footer')}
   sessionStorage.setItem(key,JSON.stringify(rules))
   for(const [el,prop,old] of lift){
    el.style[prop]='transparent'
    clear.push(()=>{el.style[prop]=old})
   }
  } catch { /* The regular print sequence works without tab storage. */ }
 }

 function pieces(other, anchored, clear, press) {
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  layer.className = 'type-proof'
  layer.style.cssText = 'position:fixed;inset:0;z-index:7;pointer-events:none'
  const title = heading(other)
  const reserved = new Set()
  function assign(el,name) {
   if (!el || !visible(el.getBoundingClientRect())) return
   const original = el.style.viewTransitionName
   el.style.viewTransitionName = name
   reserved.add(el)
   clear.push(() => { el.style.viewTransitionName = original })
  }
  const printing = press && other==='/'
  const liftTitle = press && !printing ? !!title : typeset(title,layer)
  if (liftTitle) {
   const original = title.style.opacity
   title.style.opacity = '0'
   reserved.add(title)
   clear.push(() => { title.style.opacity = original })
  } else layer.replaceChildren()

  if (anchored) assign(document.querySelector('body>nav'), 'masthead')
  if (printing) {
   // Keep the moving title and spring together on one live layer. Some
   // compositors hide individually captured letters behind the paper.
   for (const glyph of layer.children) {
    glyph.style.viewTransitionName='none'
    glyph.style.color='var(--ink)'
   }
   layer.style.zIndex='4'
   document.body.append(layer)
   clear.push(() => layer.remove())
   return
  }
  const art = document.querySelector('.space,.engraving canvas#machine,.notebook .engraving canvas,.definition,.timeline,.sky,.intro .tree,#portrait')
  if (art && visible(art.getBoundingClientRect())) {
   assign(art,'plate')
   if (!press) register(art,layer)
  }
  // Transfer the actual blocks. Matching positions become each other's
  // foundations, surplus lines on either side are folded away or drawn in.
  const candidates = document.querySelectorAll(
   'h1,.intro p,.entrylink,.preview small,.preview h2,.preview p,main>header p,'+
   '.plate figcaption,.legend,.assembly>svg,.plateau figcaption,.title p,.notes p,'+
   '.spread h2,.spread h3,article>div>small,article>div>h2,article>div>p,article>figure,'+
   '.spread article>p,.spread aside>p,.byline,.deck,.eyebrow,.preface p,.prose>p,'+
   '.plateau+.preface,.related,.page .toc,section>h2,footer'
  )
  let i = 0
  for (const el of candidates) {
   if (i === rows) break
   if ([...reserved].some(item => item.contains(el) || el.contains(item))) continue
   if (!visible(el.getBoundingClientRect())) continue
   assign(el,'line-'+i++)
  }
  document.body.append(layer)
  clear.push(() => layer.remove())
 }

 // Set only the per-piece offsets here. Each trajectory is animated by
 // the compositor, with no scroll handlers or per-frame layout writes.
 function timing(sameWord, returningHome, carryingRules) {
  const css = ['::view-transition-group(*){--run:' + Math.round(670*pace) + 'ms;--pace:' + pace + '}']
  function group(name, vars) {
   css.push('::view-transition-group('+name+'){'+vars+'}')
  }
  // Between the index and its section use the larger, sharper impression
  // all the way through the flight. There is no change of type in this case.
  const faces = sameWord
   ? returningHome ? '--out:hold-rule;--in:hide-point;' : '--out:hide-point;--in:hold-rule;'
   : '--out:reverse-type;--in:set-type;'
  const k = Math.min(1,innerWidth/750+.12)
  for (let i=0; i<letters; i++) {
   // All letters travel the same fraction of the distance. Stagger just
   // their turn, so a long diagonal flight cannot overtake the next letter.
   group('sort-'+i, '--piece:fly-letter;--wait:36ms;'+faces+
    '--beat:'+Math.round(105*(1-Math.exp(-i/6)))+'ms;--dx:'+Math.round((Math.min(i,9)*6-10)*k)+'px;'+
    '--dy:'+Math.round((Math.sin(i*1.38-.8)*40-10)*k)+'px;'+
    '--tilt:'+Math.round(Math.sin(i*2.1+.4)*14)+'deg;z-index:4')
  }
  for (let i=0; i<rows; i++) {
   group('line-'+i, (carryingRules?'':'--piece:fold-line;')+'--out:gather;--in:unfold;'+
    '--wait:'+(14+7*i)+'ms;--dx:'+(i%2 ? 1 : -1)*(13+i%4*8)+'px;--tilt:'+(i%2 ? 2 : -2)+'deg')
  }
  for (let i=0;i<pins;i++) {
   group('pin-'+i, '--piece:pass-point;--out:hide-point;--in:hold-rule;'+
    '--wait:'+((i*7)%103)+'ms;--dx:'+Math.round(Math.cos(i*1.6)*24)+'px;'+
    '--dy:'+Math.round(Math.sin(i*.91)*42-31)+'px;z-index:3')
  }
  const sheet = document.createElement('style')
  sheet.textContent = css.join('\n')
  document.head.append(sheet)
  return sheet
 }

 // Finish the local details on the real destination, under its live snapshot.
 function assemble() {
  document.dispatchEvent(new CustomEvent('reassemble',{detail:{pace}}))
  const definition=document.querySelector('.definition p')
  if (definition) {
   const range = new Range()
   const box = definition.getBoundingClientRect()
   const node = definition.lastChild
   if (node.nodeType !== Node.TEXT_NODE) return
   const ends = []
   for (const word of node.data.matchAll(/\S+/g)) {
    range.setStart(node,word.index)
    range.setEnd(node,word.index+word[0].length)
    const rect = range.getBoundingClientRect()
    if (rect.top>box.top+box.height*.48) break
    ends.push({clipPath:'inset(-10% '+Math.max(0,box.right-rect.right-1)+'px 0 0)'})
   }
   // On a narrow measure reveal both lines together, with the numeral first.
   if (ends.length>1 && ends.length===node.data.trim().split(/\s+/).length) {
    definition.animate(ends,{delay:445*pace,duration:285*pace,easing:'steps('+ends.length+',end)',fill:'backwards'})
   } else {
    definition.animate([{clipPath:'inset(-10% 100% 0 0)'},{clipPath:'inset(-10% 0 0 0)'}],
     {delay:445*pace,duration:285*pace,easing:'ease-out',fill:'backwards'})
   }
  }
  document.querySelectorAll('.timeline line').forEach((line,i)=>{
   line.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
    {delay:(375+58*i)*pace,duration:310*pace,fill:'backwards',easing:'cubic-bezier(.19,.83,.31,1)'})
  })
 }

 let cleanup
 function exchange(event, entering) {
  cleanup?.()
  const turn = event.viewTransition
  let quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
  try { quiet ||= sessionStorage.getItem('wes.lemni.paused') === '1' } catch {}
  if (!turn && !quiet) return
  if (entering) {
   for (const animation of document.getAnimations()) {
    if (intros.has(animation.animationName)) animation.finish()
   }
  }
  if (!turn) return
  if (quiet) {
   turn.ready.catch(() => {})
   turn.skipTransition()
   return
  }
  const activation = entering ? window.navigation?.activation : event.activation
  const other = entering ? activation?.from : activation?.entry
  const url = other?.url && new URL(other.url)
  if (!url || url.origin !== location.origin || location.hash || url.hash) return
  const here = page(location.href), there = page(url)
  if (here === there) return
  const press = entering ? here==='/writing/' && there==='/' && !!window.printWriting
                         : here==='/' && there==='/writing/'
  const clear = []
  const restore = () => {
   while (clear.length) clear.pop()()
   if (cleanup === restore) cleanup = null
  }
  cleanup = restore
  // The browser can retire the old sheet while the new type is still
  // printing. Wait for both, unless the reader interrupts deliberately.
  let printing
  turn.finished.then(()=>printing?.finished).then(restore,restore)
  try {
   const detail={turn,clear}
   if (press) {
    detail.rules=writingRules(entering,clear)
    document.dispatchEvent(new CustomEvent(entering?'writing-arrival':'writing-departure',{detail}))
   }
   const anchored = sections.includes(here) && sections.includes(there) && scrollY < 2
   if (anchored) {
    root.dataset.tabs = ''
    clear.push(() => { delete root.dataset.tabs })
   }
   if (entering) {
    const sameWord = here==='/' && sections.includes(there) || there==='/' && sections.includes(here)
    const sheet = timing(sameWord,here==='/',detail.rules)
    if (press) {
     root.dataset.press=''
     clear.push(()=>{delete root.dataset.press})
    }
    root.dataset.rebuild = ''
    clear.push(() => { sheet.remove();delete root.dataset.rebuild })
    turn.ready.then(() => {
     if (cleanup !== restore) return
     if (press) {
      printing=window.printWriting(detail.word,detail.rules)
      if (printing) clear.push(printing.clean)
     }
     else assemble()
     // Let the reader interrupt an entrance to grab a graph or start scrolling.
     const width=innerWidth, height=innerHeight, top=scrollY
     const interrupt = event => {
      // Restoring the viewport on a phone can fire both events even
      // when the page hasn't actually moved or changed dimensions.
      if(event.type==='resize'&&width===innerWidth&&height===innerHeight)return
      if(event.type==='scroll'&&top===scrollY)return
      turn.skipTransition()
      if (printing) restore()
     }
     const inputs = ['pointerdown','wheel','keydown']
     if(press) inputs.push('scroll','resize')
     for (const type of inputs) {
      addEventListener(type,interrupt,{passive:true})
      clear.push(() => removeEventListener(type,interrupt))
     }
    }, () => {})
   }
   pieces(there,anchored,clear,press)
  } catch (error) {
   restore()
   console.warn('Using the regular page turn',error)
  }
 }
 addEventListener('pageswap', event => exchange(event, false))
 addEventListener('pagereveal', event => exchange(event, true))
})()
