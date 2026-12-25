// Writing and its essays. Keep the real, selectable type in its natural line breaks.
// All times run from the moment the browser has both pages ready.
;(() => {
 const duration=3000
 // A shared order across both columns. Keep the titles on their own
 // clock so wrapping an excerpt never delays the next link.
 const script={
  essays:{start:635,label:340,title:900,stagger:275},
  book:{start:1150,label:415,title:1480},
  excerpts:2020,
  bookCopy:2510
 }
 function linesOf(el, glyphs) {
  const lines = [], range = new Range()
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
   const text = walker.currentNode
   // The number belongs to Lemni's repair. Leave its space in the line.
   if (text.parentElement.closest('.definition b')?.style.opacity==='0') continue
   for (const m of text.data.matchAll(glyphs ? /\S/gu : /\S+/gu)) {
    range.setStart(text, m.index)
    range.setEnd(text, m.index + m[0].length)
    const box = range.getBoundingClientRect()
    if (!box.width || !box.height) continue
    let line = lines.at(-1)
    if (!line || box.top > line.middle) {
     line = {top:box.top, bottom:box.bottom, middle:box.top+box.height/2, marks:[]}
     lines.push(line)
    }
    const previous = line.marks.at(-1)
    const space = previous && box.left-previous.right > 2
    line.marks.push({right:box.right, left:box.left, space, pause:/[.,!?;:…]$/u.test(m[0])})
    line.top = Math.min(line.top, box.top)
    line.bottom = Math.max(line.bottom, box.bottom)
   }
  }
  return lines
 }

 window.printWriting = (word,rules) => {
  const definition = document.querySelector('.definition')
  const spread = document.querySelector('.spread')
  const prose = document.querySelector('.prose')
  if ((!spread&&!prose) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const animations = [], drops = [], restoreBorders = [], reading = []
  const animate = (el,frames,delay,duration,easing='linear') => {
   animations.push(el.animate(frames,{delay,duration,easing,fill:'backwards'}))
  }

  function inkDrop(motion,delay,duration) {
   const drop = document.createElement('div')
   drop.setAttribute('aria-hidden','true')
   drop.style.cssText = 'position:fixed;left:-18px;top:-3px;width:21px;height:6px;' +
    'pointer-events:none;opacity:0;z-index:4;transform-origin:18px center;' +
    'background:radial-gradient(circle at 18px 3px,var(--accent) 2.45px,transparent 3px),' +
    'linear-gradient(90deg,transparent,var(--accent)) left center/18px 1px no-repeat'
   document.body.append(drop)
   drops.push(drop)
   animate(drop,motion,delay,duration)
  }

  // The polygon exposes all preceding lines and just the typeset part of
  // the current one. The nib lifts during the carriage return.
  function print(el,lines,start,duration,withInk=false) {
   const b=el.getBoundingClientRect(), cuts=[], motion=[]
   const follow=withInk||el.matches('p,h3')
   // A mask keeps the entire essay link tappable while its type arrives.
   const liveLink=el.matches('a')||!!el.querySelector('a')
   let t=0
   for (const [i,line] of lines.entries()) {
    const y = line.bottom - (line.bottom-line.top)*.17
    const top = i ? (lines[i-1].bottom+line.top)/2-b.top : -5
    const bottom = i+1===lines.length ? b.height+5 : (line.bottom+lines[i+1].top)/2-b.top
    const clip = (x,offset) => {
     const r=b.width+6
     const frame={offset,easing:'steps(1,end)'}
     if (liveLink) {
      // Two opaque rectangles cover the preceding rows and the current one.
      cuts.push({...frame,maskImage:'linear-gradient(black,black),linear-gradient(black,black)',
       maskRepeat:'no-repeat',maskSize:'100% '+Math.max(0,top)+'px,'+Math.max(0,x)+'px '+bottom+'px'})
     } else cuts.push({...frame,clipPath:'polygon(-6px -5px,'+r+'px -5px,'+r+'px '+top+'px,'+
       x+'px '+top+'px,'+x+'px '+bottom+'px,-6px '+bottom+'px)'})
    }
    const dot = (x,dy,opacity,offset) => {
     if (withInk) motion.push({offset,opacity,transform:'translate('+x+'px,'+(y+dy)+'px)'})
    }
    const x0=line.marks[0].left
    const begin=t
    clip(-6,t)
    dot(x0,-4,0,t)
    dot(x0,0,.95,t+.4)
    for (const [j,mark] of line.marks.entries()) {
     const edge=mark.right-b.left
     // Vary the advance with the measure. Word boundaries get a little air.
     t+=.55+(mark.right-mark.left)/(withInk?20:55)+(mark.space ? .38 : 0)
     const end=j===line.marks.length-1
     clip(end?b.width+6:edge+.3,t)
     dot(mark.right+2,Math.sin(j*2.6)*1.2,.96,t)
     if (mark.pause || end || (withInk && line.marks[j+1]?.space)) {
      t+=mark.pause?2.25:end?1:.35
      clip(end?b.width+6:edge+.3,t)
      dot(mark.right+2,0,.86,t)
     }
    }
    if(follow&&y>0&&y<innerHeight)reading.push({start,duration,x0,x1:line.marks.at(-1).right,y,begin,end:t,ink:withInk,title:el.matches('h3')})
    t+=withInk ? 1.6 : .3
    clip(b.width+6,t)
    dot(line.marks.at(-1).right+5,-3,0,t)
    // Keep the previous row complete when the next polygon starts.
    if (i+1<lines.length) {
     t+=withInk?2:.65
     clip(b.width+6,t)
    }
   }
   for(const row of reading)if(row.at==null){
    row.at=start+duration*row.begin/t
    row.until=start+duration*row.end/t
   }
   for (const frame of [...cuts,...motion]) frame.offset/=t
   animate(el,cuts,start,duration)
   if (withInk) inkDrop(motion,start,duration)
  }

  // Keep one-pixel strokes separate from the clipped type. The destination
  // borders keep their space and take over when the temporary ink is lifted.
  function carry(sources,el,side,delay,land,stroke) {
   if (!sources.length || !el) return
   const b=el.getBoundingClientRect(), prop='border'+side+'Color'
   // CurrentColor can still be tweening from black on the first WebKit
   // frame. Match the final paper ink, including on high-density screens.
   const style=getComputedStyle(el), old=el.style[prop]
   const color=stroke?.color||(side==='Top'&&el.matches('h2')?style.getPropertyValue('--ink').trim():style[prop])
   const snap=px=>Math.round(px*devicePixelRatio)/devicePixelRatio
   const y=snap(stroke?.y??(side==='Top'?b.top:b.bottom-1))
   if(!stroke){
    el.style[prop]='transparent'
    restoreBorders.push(()=>{el.style[prop]=old})
   }
   for(const [i,from] of sources.entries()){
    const x=snap(b.left+b.width*i/sources.length)
    const width=snap(b.left+b.width*(i+1)/sources.length)-x
    const rule=document.createElement('div')
    rule.setAttribute('aria-hidden','true')
    rule.className='carried-rule'
    Object.assign(rule.style,{left:x+'px',top:y+'px',width:width+'px',backgroundColor:color})
    document.body.append(rule)
    drops.push(rule)
    const start='translate('+(snap(from.x)-x)+'px,'+(snap(from.y)-y)+'px) scaleX('+
     (snap(from.x+from.width)-snap(from.x))/width+')'
    animate(rule,[{transform:start,backgroundColor:from.color},{transform:'none',backgroundColor:color}],
     delay,land-delay,'cubic-bezier(.4,.02,.18,1)')
    if(stroke)animations.push(rule.animate([{opacity:1},{opacity:0}],{delay:land,duration:180,fill:'forwards'}))
   }
  }

  function bindRules(){
   const essays=spread.querySelector('.essays h2'),book=spread.querySelector('aside h2')
   const next=spread.querySelector('article+article')
   const upper=rules.upper.slice(),lower=rules.lower
   const nav=rules.nav
   let divider=rules.foot
   if(!rules.home){
    carry(nav,document.querySelector('body>nav'),'Bottom',0,575)
    carry(upper.slice(0,1),essays,'Top',90,script.essays.start)
    carry(upper.slice(1),book,'Top',175,script.book.start)
    carry(lower,essays,'Bottom',155,script.essays.start+210)
    carry(divider,next,'Top',190,script.essays.title+script.essays.stagger-65)
    return
   }
   carry(nav,document.querySelector('body>nav'),'Bottom',0,575)
   if(rules.stacked){
    carry(upper.slice(0,1),essays,'Top',90,script.essays.start)
    carry(upper.slice(1,2),essays,'Bottom',155,script.essays.start+210)
    if(upper.length>2)divider=upper.slice(2)
    carry(rules.foot,book,'Top',215,script.book.start)
   }else{
    for(const [i,side] of ['Top','Bottom'].entries()){
     const source=upper[i]
     if(!source)continue
     const half=source.width/2
     carry([{...source,width:half}],essays,side,105+135*i,script.essays.start+135*i)
     carry([{...source,x:source.x+half,width:half}],book,side,175+135*i,script.book.start+135*i)
    }
    if(upper.length>2)divider=upper.slice(2)
   }
   carry(divider,next,'Top',190,script.essays.title+script.essays.stagger-65)
  }

  function heading(h,{start,label:labelTime}) {
   const b=h.getBoundingClientRect()
   if (b.top>=innerHeight) return
   // Draw the upper rule first, pull the name through, then set the lower rule.
   const r=b.width+4, y=b.height+2
   const rule=(upper,x,lower)=>({clipPath:'polygon(-2px -2px,'+upper+'px -2px,'+upper+
    'px 2px,'+x+'px 2px,'+x+'px '+(y-4)+'px,'+lower+'px '+(y-4)+'px,'+lower+'px '+y+'px,-2px '+y+'px)'})
   const letters=linesOf(h,true)[0].marks
   const label=letters.map(({right}) => ({...rule(r,right-b.left+.5,-2),easing:'steps(1,end)'}))
   const holds={...rule(r,-2,-2),easing:'steps(1,end)',offset:.36}
   animate(h,[rule(-2,-2,-2),holds,...label,{...rule(r,r,-2),offset:.74},rule(r,r,r)],start,labelTime)
  }

  function setType(el,at,time,ink=false) {
   if(!el)return false
   const b=el.getBoundingClientRect()
   if(!b.width || b.top>=innerHeight || b.bottom<=0)return false
   if(el.matches('.ideas,article>a')){
    animate(el,[{opacity:0},{opacity:1}],at,time,'ease-out')
   }else{
    const lines=linesOf(el,ink||el.matches('small,h3'))
    if(lines.length)print(el,lines,at,time,ink)
   }
   return true
  }

  function titlesFirst(){
   const articles=[...spread.querySelectorAll('.essays article')]
   const book=spread.querySelector('aside')
   heading(spread.querySelector('.essays h2'),script.essays)
   heading(book.querySelector('h2'),script.book)
   let lastTitle=script.essays.title
   articles.forEach((article,i)=>{
    const at=script.essays.title+i*script.essays.stagger
    if(i && !article.style.borderTopColor){
     animate(article,[{borderTopColor:'transparent'},{borderTopColor:'var(--rule)'}],at-195,130)
    }
    setType(article.querySelector('small'),at-100,135)
    if(setType(article.querySelector('h3'),at,335))lastTitle=at+335
   })
   if(setType(book.querySelector('h3'),script.book.title,305))lastTitle=script.book.title+305

   // Phones can begin the excerpts sooner when the book is below the fold.
   const start=Math.min(script.excerpts,lastTitle+235)
   setType(definition,lastTitle-50,540,true)
   articles.forEach((article,i)=>{
    const at=start+i*80
    setType(article.querySelector('p'),at,465)
    setType(article.querySelector(':scope > a'),at+425,125)
   })
   setType(book.querySelector(':scope > p'),script.bookCopy,220)
   setType(book.querySelector('.ideas'),duration-145,120)
  }

  function printEssay(){
   const timeline=document.querySelector('.timeline')
   const cover=document.querySelector('.article-top')
   const strokes=rules?[...rules.upper,...rules.lower,...rules.foot]:[]
   if(timeline){
    if(rules)carry(rules.nav,document.querySelector('body>nav'),'Bottom',0,575)
    const axis=timeline.querySelector(':scope > path')
    carry(strokes,timeline,'Top',120,980,{y:axis.getBoundingClientRect().top,color:'var(--rule)'})
    setType(document.querySelector('article header small'),505,215)
    animate(axis,[{opacity:0},{opacity:.4}],840,180)
    const ticks=timeline.querySelector('g')
    animate(ticks,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],825,420)
    timeline.querySelectorAll('line').forEach((line,i)=>{
     animate(line,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],950+75*i,370,'cubic-bezier(.19,.83,.31,1)')
    })
    animate(timeline.querySelector('#moment'),[{opacity:0},{opacity:1}],1140,200)
   }else if(cover){
    // The rule becomes the lower edge of the slate frontispiece.
    carry([...(rules?.nav||[]),...strokes],cover,'Bottom',85,875,
     {color:'var(--accent-light)',y:cover.getBoundingClientRect().bottom-1})
    animate(cover,[{backgroundColor:'var(--bg)'},{backgroundColor:'var(--slate)'}],0,460,'ease-out')
    setType(document.querySelector('.kicker-line'),570,430)
   }
   setType(document.querySelector('.byline'),840,360,true)
   // Spend the remaining time on the visible opening, never on the
   // whole scroll. Leave a small overlap between consecutive paragraphs.
   const paragraphs=[...prose.children].filter(el=>el.getBoundingClientRect().top<innerHeight)
   const start=timeline?1370:1190
   const weights=paragraphs.map(el=>Math.sqrt(Math.max(30,el.textContent.length)))
   const total=weights.reduce((a,b)=>a+b,0)
   let at=start
   paragraphs.forEach((el,i)=>{
    const time=(duration-start-65)*weights[i]/total
    if(el.matches('p,h2'))setType(el,at,time+60)
    else animate(el,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],at,time,'ease-out')
    at+=time
   })
  }

  const clean = () => {
   for (const animation of animations) animation.cancel()
   for (const drop of drops) drop.remove()
   for (const restore of restoreBorders) restore()
  }
  try {
   if(rules&&spread)bindRules()
   animate(document.querySelector('nav'),[{opacity:0},{opacity:1}],285,315,'ease-out')
   const sorts=[...document.querySelectorAll('.type-proof>span')].filter(s=>s.textContent)
   if (sorts.length) {
    const first=sorts[0].getBoundingClientRect(),last=sorts.at(-1).getBoundingClientRect()
    const title=document.querySelector('h1').getBoundingClientRect()
    const from=word||{x:title.left+title.width*.5,y:title.bottom,width:title.width*.65}
    const matched=word?.glyphs?.map(g=>g.char).join('')===sorts.map(s=>s.textContent).join('')
    const measure=Math.max(1,last.right-first.left)
    const center=(last.right+first.left)/2
    const pivot=(sorts.length-1)*.5
    // Start at the actual link on the previous sheet. Toss the individual
    // sorts at different angles, then line them back up on the baseline.
    for (const [i,glyph] of sorts.entries()) {
     const box=glyph.getBoundingClientRect(), x=box.left+box.width/2
     const origin=matched&&!word.home?word.glyphs[i]:null
     const scale=origin?origin.height/box.height:word?.home?from.width/measure:.22
     const dx=(origin?.x??(from.x+(x-center)*scale))-x,dy=(origin?.y??from.y)-(box.top+box.height/2)
     const move=(x,y,s,r)=>'translate('+x+'px,'+y+'px) scale('+s+') rotate('+r+'deg)'
     animate(glyph,[
      {transform:move(dx,dy,scale,0),color:word?.color||glyph.style.color,opacity:matched?1:0,easing:'cubic-bezier(.41,0,.74,.61)'},
      {offset:.39,opacity:1,transform:move(dx*.49+(i-pivot)*4,dy*.49+Math.sin(i*1.4-.7)*32-17,
        scale*.5+.5,Math.sin(i*2.1+.4)*14),easing:'cubic-bezier(.14,.64,.35,1)'},
      {offset:.79,transform:move(0,3,1,-1)},
      {offset:.91,transform:move(0,-1,1,0)},
      {transform:move(0,0,1,0)}
     ],32,795+i*Math.min(11,98/sorts.length))
    }
   }
   if(spread)titlesFirst()
   else printEssay()
   // Watch the ink, including the carriage return on the actual wrapped lines.
   // A title takes precedence while the two columns overlap.
   reading.sort((a,b)=>Number(b.title)-Number(a.title)||Number(b.ink)-Number(a.ink)||a.at-b.at)
   document.dispatchEvent(new CustomEvent('type-position',{detail:time=>{
    const row=reading.find(r=>time>=r.at&&time<r.until+12)
    if(!row)return null
    const t=Math.min(1,(time-row.at)/Math.max(1,row.until-row.at))
    return {x:row.x0+(row.x1-row.x0)*t,y:row.y}
   }}))
   const footer=document.querySelector('body > footer')
   if (footer) animate(footer,[{opacity:0},{opacity:1}],duration-200,165)
   return {clean,finished:Promise.allSettled(animations.map(a=>a.finished))}
  } catch (err) {
   clean()
   throw err
  }
 }
 window.printWriting.duration=duration

 // Keep open definitions with this history entry, so a trip into the essay
 // and back preserves the reader's place without affecting a fresh visit.
 const ideas=[...document.querySelectorAll('#book .ideas details')]
 const passage=idea=>idea.querySelector('a').hash
 for(const idea of ideas){
  if(history.state?.bookIdeas?.includes(passage(idea)))idea.open=true
  idea.addEventListener('toggle',()=>{
   const bookIdeas=ideas.filter(item=>item.open).map(passage)
   try{history.replaceState({...history.state,bookIdeas},'')}catch{}
  })
  idea.querySelector('summary').addEventListener('click',()=>{
   requestAnimationFrame(()=>{
    if(!idea.open||idea.getBoundingClientRect().bottom<=innerHeight)return
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
    idea.scrollIntoView({block:'nearest',behavior:quiet?'instant':'smooth'})
   })
  })
 }

 function markPassage(target){
  if(!target?.matches('.prose [id]'))return
  // A passage link may land many screens into the essay. Run the nib
  // along the requested text without clipping the links or moving focus.
  const type=target.querySelector('strong')||target
  const ink='linear-gradient(var(--accent),var(--accent))'
  type.animate([
   {backgroundSize:'0% 1px'},{offset:.7,backgroundSize:'100% 1px'},
   {backgroundSize:'100% 0px'}
  ].map(frame=>({...frame,backgroundImage:ink,backgroundRepeat:'no-repeat',backgroundPosition:'left bottom'})),
   {duration:1050,easing:'ease-out'})
 }
 // Fragment navigation can skip the native transition entirely. Wait
 // for the browser to bring the requested passage onto the sheet.
 addEventListener('pageshow',event=>{
  if(!location.hash||event.persisted||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')return
  try{if(sessionStorage.getItem('wes.lemni.paused')==='1')return}catch{}
  const target=document.getElementById(location.hash.slice(1))
  if(!target?.matches('.prose [id]'))return
  const io=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){
    io.disconnect()
    markPassage(target)
   }
  })
  io.observe(target)
  addEventListener('pagehide',()=>io.disconnect(),{once:true})
 })
})()
