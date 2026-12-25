// All user text is written as text nodes, including the vocabulary labels.
function validatePrompt(){
  const field=document.getElementById('prompt')
  const value=field.value
  field.style.height='auto'
  field.style.height=field.scrollHeight+'px'
  // Even 128 copies of the longest possible vocabulary entry cannot fit
  // a very large paste. Avoid a costly scan on each edit in that case.
  const count=value.length>4096?Infinity:DreamBPE.encode(value).tokens.length
  const over=count>128
  document.getElementById('send').disabled=!count||over
  document.getElementById('count').textContent=(Number.isFinite(count)?count:'128+')+' / 128 tokens'
  document.getElementById('notice').textContent=over?'Shorten your prompt to fit Tiny Dreamer’s 128-token context.':'Tiny Dreamer’s tokenizer runs in your browser.'
  field.setAttribute('aria-invalid',String(over))
  return count>0&&!over
}
// Ask the question only when the actual tokenizer produced this split.
function isThreeCoinExample(run){
  return run.text==='tiny tiny' && run.groups.length===2 && run.groups[1].merges.length>0 && run.tokens.length===3 &&
    run.tokens[0].word==='t' && run.tokens[1].word==='iny' && run.tokens[2].word==='␣tiny'
}
function printRun(run,inspect,showStage,follow){
  const $=id=>document.getElementById(id)
  const element=(parent,tag,name,text)=>{
    const el=document.createElement(tag)
    el.className=name
    if(text!==undefined)el.textContent=text
    parent.appendChild(el)
    return el
  }
  function button(parent,name,text,action,description){
    const el=element(parent,'button',name,text)
    el.type='button'
    el.title=description
    el.setAttribute('aria-label',description)
    if(showStage)el.onclick=action
    else el.disabled=true
    return el
  }
  const quantity=(n,noun)=>n+' '+noun+(n===1?'':'s')
  const {groups,tokens,glyph}=run
  const example=isThreeCoinExample(run)
  $('coin-question').hidden=$('coin-answer').hidden=$('answer-title').hidden=!example
  $('token-definition').hidden=$('definition-title').hidden=example
  const byteCount=groups.reduce((n,g)=>n+(g.special?0:g.bytes.length),0)
  $('totals').textContent=[quantity(groups.length,'group'),quantity(byteCount,'byte'),quantity(tokens.length,'token')].join(' · ')
  $('total').textContent=String(tokens.length).padStart(2,'0')
  $('decoded').textContent=run.decoded
  // Give the reader a key only for marks that occur in this run.
  const symbols=$('symbols')
  symbols.replaceChildren()
  const key=(mark,meaning)=>{
    if(symbols.childNodes.length)symbols.append(' ')
    element(symbols,'b','',mark)
    symbols.append(' '+meaning)
  }
  if(run.text.includes(' '))key('␣','is a space.')
  if(run.text.includes('\n'))key('↵','is a line break.')
  if(run.text.includes('\t'))key('⇥','is a tab.')
  if(groups.some(g=>!g.special&&g.bytes.some(b=>b>=128)))key('0x','marks a byte fragment of a character.')
  symbols.hidden=!symbols.childNodes.length
  const coin=(parent,t,scroll)=>{
    const label='Inspect '+t.word+', token '+t.id
    const b=button(parent,'coin-label',undefined,()=>{
      inspect(t.index)
      if(scroll)$('stage').scrollIntoView({block:'center',behavior:'instant'})
    },label)
    b.dataset.id=t.id
    element(b,'bdi',t.word.startsWith('0x')?'hex':'',t.word)
    element(b,'small','',String(t.id))
    return b
  }
  const sentence=tokens.map(t=>coin($('sequence'),t,false))
  $('sequence').scrollLeft=0
  for(const g of groups){
    const row=element($('entries'),'div','entry-row')
    function cell(label){
      const field=element(row,'div','cell')
      element(field,'span','overline',label)
      return element(field,'div','cell-items')
    }
    const group=cell('Text groups'),bytes=cell('UTF-8 bytes'),joins=cell('Joins in order'),ids=cell('Token IDs')
    button(group,'fragment',g.word,()=>showStage(0,g,-1),'Show '+g.word+' at the first blade')
    if(follow)button(group,'follow-link','Follow →',()=>follow(g.tokens[0].group,true),'Follow '+g.word+' from the cutter')
    if(g.nextWord){
      const step=button(group,'cut',undefined,()=>showStage(0,g,0),'Cut between '+g.word+' and '+g.nextWord)
      const [left,right]=bladeSample(g,7)
      element(step,'bdi','',left)
      element(step,'span','edge','')
      element(step,'bdi','',right)
    }
    if(g.special)element(bytes,'span','aside','Special token')
    else g.bytes.forEach((b,i)=>{
      const binary=b.toString(2).padStart(8,'0')
      const key=button(bytes,'byte',undefined,()=>showStage(1,g,i),glyph([b])+', byte '+b+', '+binary)
      element(key,'bdi','',glyph([b]))
      element(key,'small','',binary)
    })
    if(!g.merges.length)element(joins,'span','aside',g.special?'Reserved ID':g.bytes.length===1?'One byte, no joins':'No matching pair')
    g.merges.forEach(({start,mid,end,rank},i)=>{
      const a=glyph(g.bytes.slice(start,mid)),b=glyph(g.bytes.slice(mid,end)),c=glyph(g.bytes.slice(start,end))
      const step=button(joins,'join',undefined,()=>showStage(2,g,i),'Join '+a+' and '+b+' into '+c+' · rule '+(rank+1))
      element(step,'small','',String(i+1).padStart(2,'0'))
      element(step,'bdi','',a)
      element(step,'span','','+')
      element(step,'bdi','',b)
      element(step,'span','','→')
      element(step,'bdi','',c)
    })
    for(const token of g.tokens)coin(ids,token,true)
  }
  return sentence
}
function describeStage(run,frame,focus,inspect,index){
  const note=document.getElementById('live-note')
  const {cut,roller,press,arms,join,byteTime}=frame
  let text=''
  if(inspect){
    const token=run.tokens[index]
    text=token.word+'   →   ID '+token.id
  }else if(focus===0&&cut){
    text=cut.nextWord?cut.word+' │ '+cut.nextWord:cut.word+'   ·   End of strip'
  }
  else if(focus===1&&roller){
    if(roller.special)text='Reserved token   ·   ID 0'
    else{
      const b=roller.bytes[Math.floor(byteTime)]
      text=run.glyph([b])+'   ·   '+b+'   ·   '+b.toString(2).padStart(8,'0')
    }
  }else if(focus===2&&arms){
    const step=Math.floor(join)
    const pair=arms.merges[step]
    if(frame.picking){
      const {pickFrom:i,pickTo:k}=frame
      const range=i===k?String(i+1):(i+1)+'–'+(k+1)
      const piece=arms.special?arms.word:arms.bytes.slice(i,k+1).map(b=>run.glyph([b])).join('   ')
      text='Aligning '+range+' / '+arms.work.pieces+'   ·   '+piece
    }
    else if(frame.initial&&pair){
      const {start,mid,end}=pair,part=(a,b)=>run.glyph(arms.bytes.slice(a,b))
      text=(step+1)+' / '+arms.merges.length+'   ·   '+part(start,mid)+' + '+part(mid,end)+' → '+part(start,end)
    }else text=(frame.holding?'Ready for the press':'On to the press')+'   ·   '+frame.delivery.word
  }else if(focus===3&&press)text=press.word+'   →   ID '+press.id
  if(note.textContent!==text)note.textContent=text
  if(note.hidden===!!text)note.hidden=!text
}
