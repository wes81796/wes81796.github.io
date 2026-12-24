// All navigation stays native. During a page turn the browser carries a few
// named pieces across documents, including Back / Forward from the cache.
;(() => {
 const root = document.documentElement
 const sections = ['/research/', '/software/', '/writing/']
 const page = url => new URL(url).pathname.replace(/\/(?:index|token-home)\.html$/, '/')
 const factoryPath='/token-factory/'
 const printed = path => path.startsWith('/writing/')
 let followed
 // Record the actual link, including a keyboard activation. Navigation,
 // history and fragment positioning are still owned by the browser.
 document.addEventListener('click',e=>{
  followed=e.target.closest('a[href]')
 },true)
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

 // Capture only the visible feature, in viewport coordinates. Each engraving
 // part is a self-contained *image*, never markup inserted in another page.
 // Freeze the actual wheel angle if the pointer set the little press running.
 function factoryOrigin(link){
  if(!link||!visible(link.getBoundingClientRect()))return
  const bounds=el=>{
   const {left:x,top:y,width:w,height:h}=el.getBoundingClientRect()
   return {x,y,w,h}
  }
  const art=link.querySelector('.factory-press'),parts={},copy=[]
  if(visible(art.getBoundingClientRect())){
   const ink=getComputedStyle(art),template=art.cloneNode(true)
   template.style.color=ink.color
   for(const prop of ['--steel','--paper','--brass','--accent'])
    template.style.setProperty(prop,ink.getPropertyValue(prop))
   template.querySelectorAll('[data-part]').forEach(el=>el.remove())
   const serializer=new XMLSerializer()
   for(const piece of art.querySelectorAll('[data-part]')){
    const svg=template.cloneNode(true),id=piece.dataset.part
    const node=piece.cloneNode(true)
    for(const el of node.querySelectorAll('[class]')){
     const css=getComputedStyle(piece.querySelector('.'+el.getAttribute('class')))
     el.style.transform=css.transform;el.style.opacity=css.opacity
    }
    svg.append(node)
    parts[id]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(serializer.serializeToString(svg))
   }
  }
  for(const el of link.querySelectorAll('.factory-copy>*')){
   if(!visible(el.getBoundingClientRect()))continue
   const css=getComputedStyle(el)
   copy.push({...bounds(el),id:el.id||'eyebrow',text:el.textContent,font:css.fontWeight+' '+css.fontSize+'/'+css.lineHeight+' '+css.fontFamily,
    color:css.color,spacing:css.letterSpacing,wrap:css.textWrap,em:el.querySelector('i')?.textContent,accent:css.getPropertyValue('--accent')})
  }
  return {art:bounds(art),parts,copy}
 }

 // The feature also leaves Home on the way to the three sections. Use
 // the live build clock here so Research can release early clicks as usual.
 function foldFactory(source,clear,intoPrompt){
  if(!source)return
  const layer=document.createElement('div')
  layer.setAttribute('aria-hidden','true')
  layer.inert=true
  layer.style.cssText='position:fixed;inset:0;z-index:3;overflow:hidden;pointer-events:none'
  const {art,parts,copy}=source,items={}
  function place(el,id,{x,y,w,h}){
   Object.assign(el.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px',margin:'0'})
   layer.append(el)
   items[id]=el
  }
  for(const [id,url] of Object.entries(parts)){
   if(!url.startsWith('data:image/svg+xml;'))continue
   const img=new Image()
   img.decoding='sync'
   img.src=url
   place(img,id,art)
  }
  for(const row of copy){
   const el=document.createElement('div')
   const at=row.em?row.text.indexOf(row.em):-1
   if(at<0)el.textContent=row.text
   else{
    const sample=document.createElement('i')
    sample.textContent=row.em
    Object.assign(sample.style,{color:row.accent,whiteSpace:'nowrap'})
    el.append(row.text.slice(0,at),sample,row.text.slice(at+row.em.length))
   }
   Object.assign(el.style,{font:row.font,letterSpacing:row.spacing,color:row.color,textWrap:row.wrap||'balance'})
   place(el,row.id,row)
  }
  document.body.append(layer)
  clear.push(()=>layer.remove())
  const ease='cubic-bezier(.42,0,.18,1)'
  const run=(id,origin,x,y,rotation,delay,ms=365)=>{
   const el=items[id]
   if(!el)return
   el.style.transformOrigin=origin
   el.animate([{opacity:1,transform:'none'},{opacity:.94,offset:.32},
    {opacity:0,transform:'translate('+x+'px,'+y+'px) rotate('+rotation+'deg) scaleY(.055)'}],
    {duration:ms,delay,easing:ease,fill:'both'})
  }
  const d=Math.min(1,art.w/450)
  run('marks','80% 50%',0,-9,0,0,180)
  run('feed','27% 68%',-32*d,15*d,-3,35)
  run('out','77% 68%',32*d,15*d,3,35)
  run('roll','8% 45%',-35*d,-6*d,-26,80)
  run('press','53% 69%',0,10*d,0,105,405)
  if(!intoPrompt){
   run('slip','27% 55%',62*d,5,0,0)
   run('coin','86% 44%',-46*d,16*d,-18,0)
   run('factory-name','0 50%',20,-14,-2,50)
  }
  for(const [i,id] of ['eyebrow','factory-invite','factory-link'].entries())run(id,'0 45%',i%2?-18:12,6,0,i*38,310)
  return {items,layer,art,copy}
 }

 // A border normally gets flattened into its link's outgoing snapshot.
 // Lift the visible rules out first, using the actual scrolled positions.
 function linkType(other) {
  const link=followed?.isConnected&&page(followed.href)===other ? followed :
   [...document.links].find(a=>page(a.href)===other&&visible(a.getBoundingClientRect()))
  if(!link)return {}
  let label=link.querySelector('strong span,h2')||link
  const heading=link.closest('.essays article')?.querySelector('h3 .essay-name')
  if(heading&&visible(heading.getBoundingClientRect()))label=heading
  const rect=label.getBoundingClientRect()
  if(!visible(rect))return {}
  const glyphs=[],range=document.createRange()
  const walker=document.createTreeWalker(label,NodeFilter.SHOW_TEXT)
  while(walker.nextNode()){
   const node=walker.currentNode
   if(node.parentElement.closest('[data-loose]'))continue
   for(const m of node.data.matchAll(/\S/gu)){
    range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length)
    const b=range.getBoundingClientRect()
    glyphs.push({char:m[0],x:b.left+b.width/2,y:b.top+b.height/2,height:b.height})
   }
  }
  return {label,word:{x:rect.left+rect.width/2,y:rect.top+rect.height/2,width:rect.width,glyphs,
   color:getComputedStyle(label).color,home:label.matches('.entrylink span')}}
 }
 function paperRules(entering,clear,word,destination) {
  const key='wes.paper.rules'
  try {
   if(entering){
    const saved=sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    const rules=JSON.parse(saved)
    if(rules?.destination===destination && Date.now()-rules.at<10000 && rules.stacked===matchMedia('(max-width:760px)').matches)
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
   const home=document.body.classList.contains('front')
   const feature=home&&document.querySelector('.factory-entry')
   const factory=feature&&factoryOrigin(feature)
   const edge=factory?take('.factory-entry'):[]
   // Home now has one stack of full-width project rules. The press
   // feeds the prompt directly, while the section turns use the masthead.
   const mint=home&&destination===factoryPath
   const mast=mint&&edge.length?edge:take('body>nav','Bottom')
   const lines=home?take('.preview'):[]
   if(home&&!mint&&mast.length)lines.unshift(...edge)
   const rules={at:Date.now(),stacked:matchMedia('(max-width:760px)').matches,home,word,destination,factory,
    upper:home?lines:take('main>article,.spread h2,.essays article+article,.related'),
    lower:home?[]:take('.spread h2','Bottom'),
    nav:mast.length?mast:edge,foot:take('body>footer')}
   // Carry the visible dot pattern in screen space, even after a scroll.
   // The same 16 × 16 points are placed at cell centers on both pages.
   const grid=home&&destination==='/research/'&&document.querySelector('.plate .space')
   if(grid){
    const b=grid.getBoundingClientRect()
    if(visible(b)){
     rules.dots={x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height}
    }
   }
   sessionStorage.setItem(key,JSON.stringify(rules))
   if(factory){
    // Hiding the feature during pageswap leaves a hole if the outgoing
    // page gets one last paint. Retain it as a single, named impression.
    const old=feature.style.viewTransitionName
    feature.style.viewTransitionName='departing-factory'
    clear.push(()=>{feature.style.viewTransitionName=old})
   }
   if(rules.dots){
    const old=grid.style.backgroundImage
    grid.style.backgroundImage='none'
    clear.push(()=>{grid.style.backgroundImage=old})
   }
   for(const [el,prop,old] of lift){
    el.style[prop]='transparent'
    clear.push(()=>{el.style[prop]=old})
   }
  } catch { /* The regular print sequence works without tab storage. */ }
 }

 function pieces(other, anchored, clear, press, entering, label) {
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  layer.className = 'type-proof'
  layer.style.cssText = 'position:fixed;inset:0;z-index:7;pointer-events:none'
  const printing=press&&entering
  const title = press ? printing ? document.querySelector('h1') : label : heading(other)
  const reserved = new Set()
  const feature=document.querySelector('.factory-entry')
  const leaving=feature?.style.viewTransitionName==='departing-factory'
  if(leaving)reserved.add(feature)
  function assign(el,name) {
   if (!el || !visible(el.getBoundingClientRect())) return
   const original = el.style.viewTransitionName
   el.style.viewTransitionName = name
   reserved.add(el)
   clear.push(() => { el.style.viewTransitionName = original })
  }
  const liftTitle = press && !printing ? !!title&&!feature?.contains(title)&&!title.matches('a:has([data-loose])') : typeset(title,layer)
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
    if(document.querySelector('.definition'))glyph.style.color='var(--ink)'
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
   'h1,.intro p,.factory-copy>*,.entrylink,.preview small,.preview h2,.preview p,main>header p,'+
   '.plate figcaption,.legend,.assembly>svg,.plateau figcaption,.title p,.notes p,'+
   '.spread h2,.spread h3,article>div>small,article>div>h2,article>div>p,article>figure,'+
   '.notebook .chapter,.notebook .replay,.spread article>p,.spread aside>p,.byline,.deck,.eyebrow,.preface p,.prose>p,'+
   '.plateau+.preface,.related,.page .toc,section>h2,footer'
  )
  let i = 0
  for (const el of candidates) {
   if (i === rows) break
   if ([...reserved].some(item => item.contains(el) || el.contains(item))) continue
   if (!visible(el.getBoundingClientRect())) continue
   assign(el,'line-'+i++)
  }
  const pressArt=document.querySelector('.factory-press')
  if(pressArt&&!leaving)assign(pressArt,'home-mint')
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
  group('home-mint','--out:pack-plate;--in:open-plate;--wait:55ms')
  css.push(':root[data-rebuild]::view-transition-group(departing-factory){--run:65ms;--out:pass-press;z-index:3}',
   '@keyframes pass-press{0%,64%{opacity:1}100%{opacity:0}}')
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
  if (!url || url.origin !== location.origin) return
  const here = page(location.href), there = page(url)
  const destination=entering?here:there
  const press=printed(destination)&&(!entering||!!window.printWriting)
  const bench=destination==='/software/'&&(!entering||!!window.buildWorkbench)
  const research=destination==='/research/'&&(entering?there:here)==='/'&&(!entering||!!window.buildResearch)
  const factory=destination===factoryPath&&(entering?there:here)==='/'&&(!entering||!!window.buildFactory)
  const live=press||bench||research||factory
  if(here===there || activation.navigationType==='traverse'&&(research||printed(here)||printed(there)||[here,there].some(p=>p==='/software/'||p===factoryPath))){
   turn.ready.catch(()=>{})
   turn.skipTransition()
   return
  }
  if(live&&(entering?location.hash:url.hash)){
   // Keep a deep link at its actual paragraph. Only the requested text
   // takes ink, without a competing trip back up to the page heading.
   turn.ready.catch(()=>{})
   turn.skipTransition()
   return
  }
  if(!live&&(location.hash||url.hash))return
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
   const detail={turn,clear,destination}
   if (live) {
    const from=entering?{}:linkType(destination)
    detail.rules=paperRules(entering,clear,from.word,destination)
    detail.word=entering?detail.rules?.word:from.word
    detail.label=from.label
    if(!factory)document.dispatchEvent(new CustomEvent(entering?'paper-arrival':'paper-departure',{detail}))
   }
   const anchored = !live && sections.includes(here) && sections.includes(there) && scrollY < 2
   if (anchored) {
    root.dataset.tabs = ''
    clear.push(() => { delete root.dataset.tabs })
   }
   if (entering) {
    const sameWord = here==='/' && sections.includes(there) || there==='/' && sections.includes(here)
    const sheet = timing(sameWord,here==='/',detail.rules)
    if (live) {
     const build=factory?'factoryBuild':research?'researchBuild':bench?'benchBuild':'press'
     root.dataset[build]=''
     clear.push(()=>{delete root.dataset[build]})
    }
    root.dataset.rebuild = ''
    clear.push(() => { sheet.remove();delete root.dataset.rebuild })
    turn.ready.then(() => {
     if (cleanup !== restore) return
     if (live) {
      const pressParts=foldFactory(detail.rules?.factory,clear,factory)
      const begin=factory?window.buildFactory:research?window.buildResearch:bench?window.buildWorkbench:window.printWriting
      printing=begin(detail.word,detail.rules,pressParts)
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
     if(live) inputs.push('scroll','resize')
     for (const type of inputs) {
      addEventListener(type,interrupt,{passive:true})
      clear.push(() => removeEventListener(type,interrupt))
     }
    }, () => {})
   }
   if(!factory||!entering)pieces(there,anchored,clear,live,entering,detail.label)
  } catch (error) {
   restore()
   console.warn('Using the regular page turn',error)
  }
 }
 addEventListener('pageswap', event => exchange(event, false))
 addEventListener('pagereveal', event => exchange(event, true))
})()
