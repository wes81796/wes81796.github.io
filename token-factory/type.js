// The boundary is the trailing edge of a text group. Keep both sides
// of that edge visible even when a group is wider than the display.
function bladeSample(g,limit){
  if(!g.nextWord)return [g.word]
  const left=Array.from(g.word),right=Array.from(g.nextWord)
  return [left.length>limit?'…'+left.slice(1-limit).join(''):g.word,
    right.length>limit?right.slice(0,limit-1).join('')+'…':g.nextWord]
}

// A typographic score for the machine. The captions always use the original
// bytes and vocabulary entries. No user text is interpreted as markup.
function factoryStory(smooth){
  const $=id=>document.getElementById(id)
  const page=$('story'),sample=$('specimen')
  const line1=$('line-one'),line2=$('line-two'),copy=$('follow-copy')
  const names=['Group cutter','Byte rollers','Merging arms','Token press']
  const compact=(s,n=19)=>Array.from(s).length>n?Array.from(s).slice(0,n-1).join('')+'…':s
  const pieces=g=>g.tokens.slice(0,8).map(t=>compact(t.word,11)).join('  /  ')+(g.tokens.length>8?' …':'')
  const add=(parent,tag,text,cls='')=>{
    const node=document.createElement(tag)
    if(cls)node.className=cls
    if(text!==undefined)node.textContent=text
    parent.appendChild(node)
    return node
  }
  let current=null,key='',specKey='',parts=[],lift=0,large=1
  function bladeHeading(g){
    if(g.special)return ['End of','text.','Tiny Dreamer recognizes this entire marker as a single token.','What is it?']
    if(!g.nextWord)return [g.start?'Last group.':'One group.','No cut.',
      g.start?'This piece ends at the edge of the paper. It can go straight to the rollers.':
      'The whole strip fits in one group. It can still become several tokens.','Why no cut?']
    let note='The blade separates groups of text. Only pieces in the same group can join later.'
    if(/^\s+$/u.test(g.text))note='Spaces and line breaks can form a group of their own.'
    else if(/^␣[^␣↵⇥]/u.test(g.nextWord))note='The space (␣) goes with the next group, so the blade cuts just before it.'
    else if(/^[.,?!;:]/u.test(g.nextWord))note='The punctuation starts a new group. Several marks can travel together.'
    else if(/^'(re|s|t|ve|m|ll|d)$/u.test(g.nextWord))note='Tiny Dreamer keeps this ending together, including the apostrophe.'
    else if(/^[␣↵⇥]/u.test(g.nextWord))note='Spaces and line breaks count too. Here they start a new group.'
    else if(g.bytes[0]===32&&g.bytes.length>1)note='The space (␣) belongs to the group on the left. It stays there after the cut.'
    return [g.start?'Next cut.':'First cut.', '', note,'Why here?']
  }
  function headings(o,g,phase,token){
    if(o.summary){
      const {jobs,stamps}=o.batch
      const qty=(n,noun)=>String(n)+' '+noun+(n===1?'':'s')
      const tiles=jobs.reduce((sum,j)=>sum+j.g.work.pieces,0)
      const special=jobs.some(j=>j.g.special)
      if(o.station===0&&jobs.length===1&&jobs[0].g.special)
        return ['One marker.','One token.','Tiny Dreamer already has a number for this marker. It will stay in one piece.','What is it?']
      if(o.station===0)return [qty(jobs.length,'group'),'on the belt.',
        special?'Each reserved marker keeps its own ID. Other groups go through the byte rollers.':
        'Each group can become one token or several. Next, the rollers turn the text into bytes.','Why groups?']
      if(o.station===1)return [qty(tiles,'tile'),'in '+qty(jobs.length,'group')+'.',
        special?'Each reserved marker travels on its own tile. The other tiles each carry one byte.':
        tiles===1?'This group fits on a single byte tile. There’s nothing for the arms to join.':
        'The arms will put the tiles back in order and look for pairs within each group.',special?'Why a marker?':'How many tiles?']
      return [qty(stamps.length,'token'),'to stamp.',
        stamps.length===1?'One piece remains. The press will stamp its number on a coin.':
        'Each piece gets a coin. If the same piece appears twice, it gets the same number.','What’s a token?']
    }
    if(o.station===0)return bladeHeading(g)
    if(o.station===1)return g.special?
      ['One marker.','One tile.','This marker already has an ID, so it skips the byte cutter.','What is it?']:
      ['One byte.','Eight bits.',g.work.pieces===1?'This group fits in one byte. The eight digits on the tile show its value.':
      'The rollers write the text as bytes. Each set of eight zeros and ones gets its own tile.','What’s a byte?']
    if(o.station===2){
      if(g.special)return ['One marker.','No joins.','The marker keeps its own number all the way to the press.','Why skip it?']
      if(g.work.pieces===1)return ['One tile.','One token.','This byte has no neighbor in its group. It becomes a token on its own.','Why just one?']
      if(phase==='align')return ['Back in','order.','The arms put the bytes back in order. The gaps stay open until a pair matches a rule.','Why in order?']
      if(!g.merges.length)return ['No match.','No joins.','None of these pairs match a rule. Each tile becomes its own token.','Why no joins?']
      if(phase==='join')return ['Joining','neighbors.','The arms check a list of pairs in order and join the first match in this group.','Why this pair?']
      return [g.tokens.length===1?'One token':g.tokens.length+' tokens','from this group.',
        g.tokens.length===1?'The whole group now fits on one coin.':'No more pairs match. Each remaining piece gets its own coin.','Why stop?']
    }
    if(o.done&&o.batch.stamps.length===1&&o.batch.id===0)return ['One token,','one number.','Your whole prompt fits on one coin. Tap the coin to see your text and its ID.','What’s a token?']
    if(o.done)return ['Your prompt','in numbers.','Each coin is one token. Tap the stack to match the numbers to your text.','What’s a token?']
    if(g.special)return ['Token ID','', 'Tiny Dreamer reserves this number for the end of a text.','What is it?']
    return ['Token ID','', token.bytes.length===1&&token.bytes[0]===32?
      'Even a space can be a token with its own number.':
      token.word.startsWith('0x')?'This coin holds only part of a character. Other coins carry the rest.':
      'The press stamps the number Tiny Dreamer uses for this piece of text.','Why a number?']
  }
  function fit(){
    if(page.hidden||!current)return
    for(const el of [line1,line2]){
      const s=Math.min(1,page.clientWidth*.875/Math.max(1,el.offsetWidth))
      el.style.transform='scale('+s+')'
    }
    const plate=sample.firstElementChild
    if(plate){
      const available=page.clientWidth*.848-$('learn').offsetWidth
      if(plate.dataset.batch){
        plate.textContent=plate.dataset.batch
        if(plate.offsetWidth>available*1.27)
          plate.textContent=['→ Rollers','→ Arms','→ Press'][current.station]
      }
      plate.style.transformOrigin='left center'
      const space=parts.length&&current.station===0?(parts.length-1)*parseFloat(getComputedStyle(sample).fontSize)*.5:0
      const width=plate.offsetWidth+space+7
      const scale=Math.min(1,available/width)
      plate.style.transform='scale('+scale+')'
      lift=line2.offsetTop+line2.offsetHeight*.5-sample.offsetTop-sample.offsetHeight*.5
      large=Math.min(.87*page.clientWidth/width,parseFloat(getComputedStyle(line2).fontSize)/parseFloat(getComputedStyle(sample).fontSize))/scale
    }
  }
  function showTitle(node,s){
    node.replaceChildren()
    s.split(' ').forEach((item,i)=>add(node,'span',(i?' ':'')+item))
  }
  function sampleFor(run,g,o,f){
    let code=o.sketch,words=[]
    const t=run.tokens[o.token]
    if(o.summary){
      code='bed'+o.station
      words=[(o.station===2?o.batch.stamps.map(s=>s.t.word):o.batch.jobs.map(j=>j.g.word)).join(' · ')]
    }else if(code==='blade'){
      words=bladeSample(g,9)
    }else if(code==='roll'){
      if(g.special){code='align';words=[g.word]}
      else{
        const b=g.bytes[Math.floor(f.byteTime)]
        words=[run.glyph([b]),b.toString(2).padStart(8,'0')]
      }
    }else if(code==='align'){
      const b=f.pickTo??0
      words=g.special?[g.word]:g.bytes.slice(Math.max(0,b-3),b+1).map(v=>run.glyph([v]))
    }else if(code==='join'){
      const op=f.initial&&g.merges[Math.floor(f.join)]
      if(op){
        const {start,mid,end}=op
        words=[run.glyph(g.bytes.slice(start,mid)),run.glyph(g.bytes.slice(mid,end)),run.glyph(g.bytes.slice(start,end))]
      }else words=[compact(pieces(g),22)]
    }else if(o.done){
      code='end'
      const ts=run.tokens
      words=[ts.length>4?ts[0].id+' · … · '+ts.at(-1).id:ts.map(t=>t.id).join(' · ')]
    }else words=[t.word,t.id]
    const stamp=JSON.stringify([code,...words])
    if(specKey===stamp)return false
    specKey=stamp
    sample.replaceChildren()
    parts=[]
    if(o.summary){
      // Use the handoff as a cue when the whole batch would be too
      // small to read on the glass. The pieces remain visible below it.
      const plate=add(sample,'span',words[0],'id-list')
      plate.dataset.batch=words[0]
    }else if(o.sketch==='blade'){
      const box=add(sample,'span',undefined,'pieces')
      parts=words.map(s=>add(box,'bdi',compact(s,15)))
    }else if(code==='roll'){
      const box=add(sample,'span',undefined,'digits')
      add(box,'strong',words[0]);add(box,'em','→')
      const bits=add(box,'em')
      parts=[...words[1]].map(v=>add(bits,'b',v,v==='1'?'one':''))
    }else if(code==='end'){
      add(sample,'span',words[0],'id-list')
    }else if(code==='align'||code==='join'){
      const box=add(sample,'span',undefined,'pairing')
      words.forEach((s,i)=>{
        if(i&&code==='join')add(box,'em',i===1?'+':'→')
        parts.push(add(box,i===2&&code==='join'?'i':'bdi',compact(s,16)))
      })
    }else{
      const box=add(sample,'span',undefined,'engraving')
      parts.push(add(box,'i',compact(words[0],16)))
    }
    return true
  }
  function pose(el,u,dx,dy,rotation=0){
    el.style.opacity=u
    el.style.transform='translate('+dx+'em,'+dy+'em) rotate('+rotation+'deg)'
  }
  function update(run,o,f,ms,still){
    const g=run.groups[o.group]
    current=o
    const token=run.tokens[o.token]
    const phase=o.station!==2||o.summary?'':o.sketch==='align'?'align':f.join<g.merges.length?'join':'ready'
    const next=[o.group,o.station,o.done,o.summary,phase,o.station===3?o.token:''].join('-')
    let changed=key!==next
    if(changed){
      key=next
      const [a,b,desc,question]=headings(o,g,phase,token)
      showTitle(line1,a);showTitle(line2,b)
      copy.textContent=desc
      $('question').textContent=question
      const tag=run.batches.length>1?'   ·   batch '+(o.batch.id+1)+'/'+run.batches.length:''
      $('chapter').textContent=o.done?'The collection tray':'0'+(o.station+1)+'  /  '+names[o.station]+tag
      page.dataset.scene=String(o.station)
    }
    const press=o.station===3&&!o.done
    if(press&&line2.textContent!==String(token.id)){
      line2.replaceChildren()
      for(const digit of String(token.id))add(line2,'span',digit)
      changed=true
    }
    if(sampleFor(run,g,o,f)||changed)fit()
    const blade=o.station===0&&!o.summary
    // Use the same clock as the cutter, including a hold on either side
    // of the impact. Reversing the playhead rejoins the strip.
    // The screen arrives ahead of the roll. Show the next pair as the
    // strip unwinds, keeping the moment of separation locked to the blade.
    const loading=blade&&o.batch.id>0&&o.slot===0
    const t=still?2000:loading?o.since+120:blade?(o.launch?o.age-795:o.age*2+410):160+1.58*o.showTime
    const enter=(time,span=400)=>smooth(time,time+span,t)
    // The two sides of the cut occupy the second line. Keep them there
    // as the blade passes, so the headline never becomes a half-sentence.
    const act=blade&&!line2.textContent
    const fall=act?0:1
    const exit=still||o.done?0:1-smooth(0,215,o.left)
    const hit=still||!blade||!g.nextWord?0:smooth(.43,.48,f.slice)-smooth(.49,.63,f.slice)
    page.style.opacity=1-exit
    pose($('follow-note'),enter(0,290),-.75*(1-enter(0,290))-exit*1.9,0)
    for(const [k,node] of [line1,line2].entries()){
      Array.from(node.children).forEach((piece,i)=>{
        if(k&&press){
          // Numbers settle one wheel at a time, then the die strikes.
          const age=still?2000:o.age
          const roll=smooth(i*46,310+i*46,age)
          const knock=smooth(538,655,age)-smooth(665,826,age)
          pose(piece,(.16+.84*roll)*enter(160,290),-exit*.6,(roll-1)*.27+.065*knock)
        }else{
          const u=enter((k?235:55)+i*68)
          pose(piece,u,((k?.12:-.17)*(1-u)-exit*(k?.81:.56)),(k&&act?-.33:.35)*(1-u)+hit*(k?.018:0),-2*(1-u))
        }
      })
    }
    const text=enter(act?420:380,310)
    const mark=enter(act?270:630,410)
    pose(copy,text,-.52*(1-text)-exit*2,0)
    sample.style.opacity=mark
    sample.style.transformOrigin='left center'
    sample.style.transform='translateY('+(lift*(1-fall))+'px) translateY('+(.24*(1-mark)+hit*.06)+'em) scale('+(1+(large-1)*(1-fall))+')'
    pose($('learn'),enter(730,340),0,0)
    if(o.summary)return
    if(blade){
      const nextGroup=parts[1]
      if(!nextGroup)return
      const u=still?Number(f.slice>=.452):smooth(.452,.81,f.slice)
      nextGroup.classList.toggle('split',u>0)
      nextGroup.style.marginLeft=.5*u+'em'
      nextGroup.style.setProperty('--blade',String(u))
      nextGroup.style.transform='translateY('+(-.13*Math.sin(Math.PI*u))+'em) rotate('+(4*Math.sin(Math.PI*u))+'deg)'
    }else if(o.sketch==='roll'&&!g.special){
      parts.forEach((el,i)=>{
        const u=still||!f.roller?1:smooth(.025*i,.28+.025*i,f.byteTime%1)
        pose(el,.5+.5*u,0,.4*(1-u))
      })
    }else if(o.sketch==='join'&&parts.length===3){
      const u=still?1:smooth(.09,.58,f.join%1)
      pose(parts[0],1,.11*(u-1),0);pose(parts[1],1,.11*(1-u),0);pose(parts[2],u,0,.24*(1-u))
    }else if(o.sketch==='press'){
      const u=still?0:smooth(530,682,f.age)-smooth(685,847,f.age)
      pose(parts[0],1,0,u*.13)
    }
  }
  return {update,fit,reset(){key=specKey='';current=null},get current(){return current}}
}

// Always explain the item on screen, including a paused intermediate merge.
// Summary cards describe their own belt load, not a later group.
function explainMachine(run,station,g,token,done,byte=0,shot=null,frame=null){
  const $=id=>document.getElementById(id)
  const writer=$('explanation')
  writer.replaceChildren()
  const write=(s,example=false)=>{
    const el=document.createElement(example?'bdi':'p')
    if(example)el.className='example'
    el.textContent=s
    writer.appendChild(el)
  }
  const trim=(s,n=24)=>Array.from(s).length>n?Array.from(s).slice(0,n-1).join('')+'…':s
  const text=trim(g.word,13)
  const qty=(n,unit)=>n+' '+unit+(n===1?'':'s')
  const ids=ts=>ts.length>4?ts[0].id+' · … · '+ts.at(-1).id:ts.map(t=>t.id).join(' · ')
  const split=a=>a.tokens.slice(0,3).map(t=>trim(t.word,9)).join(' / ')+(a.tokens.length>3?' …':'')
  const summary=shot?.summary,groupList=summary?shot.batch.jobs.map(j=>j.g):[g]
  const title=s=>{$('lesson-title').textContent=s}
  $('lesson-chapter').textContent=done?'The collection tray':['01  /  Group cutter','02  /  Byte rollers','03  /  Merging arms','04  /  Token press'][station]
  if(done||summary&&station===2){
    const ts=done?run.tokens:shot.batch.stamps.map(s=>s.t)
    title('What’s a token?')
    write('A token is a piece of text. It can be a word, a space, a few letters or even part of one character.')
    write(ts.length===1?trim(ts[0].word,12)+'  →  '+ts[0].id:qty(ts.length,'token')+'  →  '+ids(ts),true)
    write(ts.length===1?'The number on the coin is the ID of this piece in Tiny Dreamer’s vocabulary.':'Each number identifies a piece in Tiny Dreamer’s vocabulary. Read them in order to get the text back.')
  }else if(summary&&station===0){
    if(g.special&&groupList.length===1){
      title('An end marker')
      write('Tiny Dreamer recognizes this whole marker before it groups the rest of the text.')
      write(text+'  →  0',true)
      write('The number 0 is reserved for the end of a text.')
      return
    }
    title('Why make groups?')
    write('Tiny Dreamer groups the text first. The arms can join pieces within a group. They can’t join pieces from different groups.')
    write(groupList.slice(0,3).map(x=>trim(x.word,10)).join(' │ ')+(groupList.length>3?' …':''),true)
    write(groupList.some(x=>x.word.includes('␣'))?'A space (␣) often stays with the word that follows it.':'A group can still become several tokens. That depends on which pairs can join.')
  }else if(summary&&station===1){
    const marker=groupList.find(x=>x.special)
    if(marker){
      title('Why a marker?')
      write('Tiny Dreamer recognizes its end marker before grouping the text. It already has ID 0.')
      write(marker.word+' → 0',true)
      write('The factory carries it on one tile and skips the byte cutter.')
    }else{
      const bytes=groupList.reduce((n,x)=>n+x.bytes.length,0)
      const ex=groupList.find(x=>x.bytes.length!==Array.from(x.text).length)||groupList[0]
      title('How many tiles?')
      write('Each byte gets a tile. Spaces count too, and a single character can take several bytes.')
      write(trim(ex.word,16)+'  →  '+qty(ex.bytes.length,'byte'),true)
      write(groupList.length===1?'Each tile stays in its original group.':'This batch has '+qty(bytes,'byte')+' across '+qty(groupList.length,'group')+'.')
    }
  }else if(g.special){
    title('An end marker')
    write('Tiny Dreamer recognizes this entire marker before it splits up the other text.')
    write(text+'  →  0',true)
    write('The marker keeps ID 0. It skips the byte cutter and the merging rules.')
  }else if(station===0){
    title(g.nextWord?'Why cut here?':'Why no cut?')
    if(!g.nextWord){
      write(g.start?'This is the last group. The paper ends here, so there’s nothing left to cut off.':'Tiny Dreamer treats this entire strip as one group. The blade can stay up.')
      write(text,true)
      write('The rollers still turn this group into bytes. A single group can give us more than one token.')
    }else{
      write('Tiny Dreamer groups letters, numbers, punctuation and spaces. The blade marks where one group ends.')
      write(bladeSample(g,12).join(' │ '),true)
      write(/^'(re|s|t|ve|m|ll|d)$/u.test(g.nextWord)?'Here the apostrophe and the letters after it travel together. They can’t join the group on the left.':
        g.word.includes('␣')||g.nextWord.includes('␣')?'The space (␣) counts as part of a group. That can change which pieces join later.':'The arms can only join pieces from the same group.')
    }
  }else if(station===1){
    title('What’s a byte?')
    byte=Math.min(g.bytes.length-1,Math.max(0,byte))
    const b=g.bytes[byte],binary=b.toString(2).padStart(8,'0')
    write('A byte is eight bits. Imagine eight switches, each off (0) or on (1). Together they can show 256 different values.')
    write(run.glyph([b])+'  →  '+b+'  →  '+binary,true)
    let cursor=0
    for(const ch of g.text){
      const n=new TextEncoder().encode(ch).length
      if(byte<cursor+n){
        const name=ch===' '?'a space':ch==='\n'?'a line break':ch==='\t'?'a tab':'“'+run.glyph(g.bytes.slice(cursor,cursor+n))+'”'
        write(n===1?'Tiny Dreamer uses a text format called UTF‑8. Here, '+name+' fits in one byte.':
          'In UTF‑8, '+name+' takes '+n+' bytes. This tile shows byte '+(byte-cursor+1)+' of '+n+'.')
        break
      }
      cursor+=n
    }
  }else if(station===2){
    const here=frame?.j?.g===g&&frame.station===2
    const op=here?g.merges[Math.floor(frame.join)]:g.merges[0]
    if(g.bytes.length===1){
      title('Why just one?')
      write('This group contains only one byte. There is no second tile in the group to join it to.')
      write(text+'  →  ID '+g.tokens[0].id,true)
      write('The vocabulary includes a token for every possible single byte.')
    }else if(here&&(frame.picking||!frame.initial)){
      title('Why in order?')
      write('The arms can carry two tiles at once. They put each byte back in its original place.')
      write(text+'  →  '+qty(g.bytes.length,'byte'),true)
      write('Carrying two tiles together doesn’t join them. Only neighboring pieces that match a rule can join.')
    }else if(op){
      title('Why this pair?')
      const part=(a,b)=>trim(run.glyph(g.bytes.slice(a,b)),11)
      write('Tiny Dreamer’s tokenizer learned a list of pairs during training. It checks the list in order and joins the first match.')
      write(part(op.start,op.mid)+' + '+part(op.mid,op.end)+'  →  '+part(op.start,op.end),true)
      write('A new piece can join a neighbor too. Once no pairs match, each piece is a token.')
    }else{
      title(g.merges.length?'Why stop?':'Why no joins?')
      write(g.tokens.length===1?'The whole group has joined into one piece.':'No rule matches any of the neighboring pieces left in this group.')
      write(g.tokens.length===1?text+'  →  ID '+g.tokens[0].id:split(g),true)
      write(g.tokens.length===1?'The press stamps its token ID onto one coin.':'Each remaining piece gets its own coin.')
    }
  }else{
    title('Why a number?')
    write('Tiny Dreamer uses a number to look up each piece in its vocabulary. The same piece always gets the same ID.')
    write(trim(token.word)+'  →  '+token.id,true)
    const repeats=run.tokens.filter(t=>t.id===token.id).length
    write(repeats>1?'This ID appears '+(repeats===2?'twice':repeats+' times')+' in your prompt. Each copy gets its own coin.':
      token.word==='␣'?'This space is a token on its own. Putting it back keeps the spacing in your text.':
      token.word.startsWith('␣')?'The space (␣) is part of this token. Without it, the text can split differently.':
      token.word.startsWith('0x')?'Here 0x marks a fragment of a character. It takes more than one token to read the whole character.':
      'Think of it as a catalog number. A higher number doesn’t mean a more important token.')
  }
}
