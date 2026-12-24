// On the journey from Home, carry the strip and the minted coin beyond
// the short native snapshot. The real input stays in its final hit area.
window.buildFactory=function(_word,rules,feature){
  const $=s=>document.querySelector(s)
  const root=document.documentElement
  const motion=[],extra=[]
  const clean=()=>{
    motion.forEach(a=>a.cancel())
    extra.forEach(el=>el.remove())
    delete root.dataset.pressReady
  }
  const ease='cubic-bezier(.24,.76,.2,1)'
  const travel='cubic-bezier(.48,0,.21,1)'
  function play(el,frames,delay,duration,easing=ease){
    if(!el)return
    motion.push(el.animate(frames,{delay,duration,easing,fill:'both'}))
  }
  function arrive(el,start,ms=350){
    play(el,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],start,ms)
  }
  function temporary(box){
    const part=document.createElement('div')
    part.inert=true
    part.setAttribute('aria-hidden','true')
    Object.assign(part.style,{position:'fixed',left:box.left+'px',top:box.top+'px',
      width:box.width+'px',height:box.height+'px',pointerEvents:'none',zIndex:2})
    extra.push(part)
    document.body.append(part)
    return part
  }
  try{
    const sheet=$('#composer'),send=$('#send')
    const form=sheet.getBoundingClientRect(),button=send.getBoundingClientRect()
    const {art,items={}}=feature||{}
    const unit=art?.w/546||0
    const tx=form.left+form.width*.5,ty=form.top+form.height*.5
    const sx=art?.x+180*unit,sy=art?.y+112.5*unit
    const width=156*unit,height=33*unit
    const move=(x,y)=>'translate('+x+'px,'+y+'px)'
    const rule=(from,y,lag,i=0,count=1)=>{
      if(!from)return
      const width=(form.width-36)/count,left=form.left+18+i*width
      const ink=temporary({left,top:y,width,height:1})
      Object.assign(ink.style,{backgroundColor:from.color,transformOrigin:'left center'})
      play(ink,[
        {transform:move(from.x-left,from.y-y)+' scaleX('+from.width/width+')',opacity:1},
        {transform:'none',opacity:.8,offset:.72},
        {transform:'none',opacity:0}
      ],lag,940,travel)
    }
    rule(rules?.nav?.[0],form.top,15)
    rules?.upper.forEach((edge,i,edges)=>rule(edge,form.bottom,65+i*18,i,edges.length))
    if(items['factory-name']){
      const name=items['factory-name'],from=name.getBoundingClientRect()
      const title=$('#factory-title').getBoundingClientRect()
      name.style.transformOrigin='0 50%'
      const type=new Range()
      type.selectNodeContents(name)
      const ratio=title.width/Math.max(1,type.getBoundingClientRect().width)
      const end=move(title.left-from.left,title.top-from.top+(title.height-from.height)/2)+' scale('+ratio+')'
      play(name,[{transform:'none',opacity:1},{transform:end,opacity:1,offset:.83},
       {transform:end,opacity:0}],35,800,travel)
    }
    arrive($('.back'),280)
    play($('.folio .overline'),[{opacity:0},{opacity:1}],713,182)

    // Extract the straight part of the strip where the writing sits.
    // The blank under it opens to the exact dimensions of the prompt.
    if(items.slip&&unit){
      const slip=items.slip,paper=temporary(form),css=getComputedStyle(sheet)
      Object.assign(paper.style,{background:css.backgroundColor,border:css.border,
        borderRadius:css.borderRadius,boxShadow:css.boxShadow,zIndex:3})
      const x=sx-tx,y=sy-ty,float=Math.min(42,window.innerHeight*.048)
      const bend=move(x*.7,y*.7-float)+' rotate(-4deg)'
      slip.style.transformOrigin='32.97% 53.57%'
      play(slip,[
        {transform:'none',clipPath:'inset(0)',opacity:1},
        {transform:move(-x*.3,-y*.3-float)+' rotate(-4deg)',clipPath:'inset(44% 50% 36% 18%)',opacity:1,offset:.74},
        {transform:move(-x*.3,-y*.3-float)+' rotate(-4deg)',clipPath:'inset(44% 50% 36% 18%)',opacity:0}
      ],107,480,travel)
      const start=' scale('+width/form.width+','+height/form.height+')'
      play(paper,[
        {transform:bend+start,opacity:0},
        {transform:bend+start,opacity:1,offset:.11},
        {transform:'translateY(-2px) scale(1.008,1.04)',opacity:1,offset:.78},
        {transform:'none',opacity:1,offset:.91},
        {transform:'none',opacity:0}
      ],352,665,'cubic-bezier(.39,.04,.3,1)')
    }
    play(sheet,[{opacity:0},{opacity:1}],items.slip?766:405,175)
    // Send is the last strike of the press. Turn the coin edge-on as
    // the button takes its place, keeping their centers on the same axle.
    if(items.coin&&unit){
      feature.layer.style.zIndex=4
      const coin=items.coin
      const x=button.left+button.width*.5-(art.x+468*unit)
      const y=button.top+button.height*.5-(art.y+92*unit)
      const size=button.width/(68*unit)
      coin.style.transformOrigin='85.714% 43.81%'
      play(coin,[
        {transform:'none',opacity:1,easing:'cubic-bezier(.48,0,.77,.92)'},
        {transform:move(x*.52,y*.52-Math.min(83,innerHeight*.105))+' rotate(145deg) scale(1.07)',opacity:1,offset:.43,easing:'cubic-bezier(.17,.1,.29,1)'},
        {transform:move(x,y)+' rotate(360deg) scale('+size+')',opacity:1,offset:.835,easing:'ease-in'},
        {transform:move(x,y)+' rotate(360deg) scale('+size*.025+','+size+')',opacity:0}
      ],277,773,'linear')
    }
    play(send,[{transform:'scaleX(.02)',opacity:0},{transform:'scale(1.06)',offset:.75},
      {transform:'none',opacity:getComputedStyle(send).opacity}],items.coin?1014:700,243)
    play($('#send svg'),[{transform:'rotate(90deg)'},{transform:'none'}],958,340)
    // Two impressions of type, followed by the live field and its example.
    for(const [i,line] of [...document.querySelectorAll('#sheet h2 :is(span,i)')].entries()){
      play(line,[{opacity:0,transform:'translateY(18px) rotateX(-66deg)',clipPath:'inset(-10% 100% -15% -5%)'},
        {opacity:1,offset:.33},{opacity:1,transform:'none',clipPath:'inset(-10% -5% -15% -5%)'}],
      600+204*i,605,ease)
    }
    arrive($('#prompt'),1030,370)
    arrive($('#example'),1180)
    arrive($('#notice'),1300)
    root.dataset.pressReady=''
    return {clean,finished:Promise.allSettled(motion.map(a=>a.finished))}
  }catch(error){
    clean()
    root.dataset.pressReady=''
    console.warn('Showing the prompt directly',error)
    return {clean,finished:Promise.resolve()}
  }
}
