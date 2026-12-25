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
    if(g.special)return ['End of','text.','All those letters and symbols tell Tiny Dreamer one thing. The text ends here.','What is it?']
    if(!g.nextWord)return [g.start?'Last group.':'One group.','No cut.',
      g.start?'The paper ends here. How many coins will this last piece make?':
      'One piece of paper can still give us several coins.','Why no cut?']
    let note='Once I make this cut, the pieces on either side can never be part of the same token.'
    if(/^\s+$/u.test(g.text))note='I marked the spaces and line breaks so you could see how much is on a blank piece of paper.'
    else if(/^␣\p{L}+$/u.test(g.nextWord)){
      const word=g.nextWord.slice(1)
      const subject=g.text===word&&word.length<=12?'the second “'+word+'”':/^[A-Za-z]{1,12}$/.test(word)?'“'+word+'”':'the next word'
      note=g.start?'Watch where the blade comes down. The space (␣) goes with the word that follows it.':
        'If I asked you to circle '+subject+', would you include the space?'
    }else if(/^[.,?!;:]/u.test(g.nextWord))note='We rarely leave a space before punctuation. The blade still makes a cut here.'
    else if(/^'(re|s|t|ve|m|ll|d)$/u.test(g.nextWord))note='See how the apostrophe goes with the letters that follow it?'
    else if(/^[␣↵⇥]/u.test(g.nextWord))note='Even the parts of the sentence you leave blank have to go somewhere.'
    else if(g.bytes[0]===32&&g.bytes.length>1)note='Notice what’s still attached to this piece of paper. The space (␣) came with it.'
    return [g.start?'Next cut.':'First cut.', '', note,'Why here?']
  }
  function headings(o,g,phase,token,threeCoins=false){
    if(o.summary){
      const {jobs,stamps}=o.batch
      const qty=(n,noun)=>String(n)+' '+noun+(n===1?'':'s')
      const tiles=jobs.reduce((sum,j)=>sum+j.g.work.pieces,0)
      const special=jobs.some(j=>j.g.special)
      if(o.station===0&&jobs.length===1&&jobs[0].g.special)
        return ['One marker.','One token.','Tiny Dreamer already has a number for this marker. It will stay in one piece.','What is it?']
      if(o.station===0)return [qty(jobs.length,'group'),'on the belt.',
        special?'Each reserved marker keeps its own ID. Other groups go through the byte rollers.':
        threeCoins?'The space went with the second “tiny”.':'Each group makes at least one coin.','Why groups?']
      if(o.station===1)return [qty(tiles,'tile'),'in '+qty(jobs.length,'group')+'.',
        special?'Each reserved marker travels on its own tile. The other tiles each carry one byte.':
        threeCoins?'Four letters each. Why does the second “tiny” have five tiles?':
        tiles===1?'This tile gets a coin of its own.':'One tile for each byte, spaces included.',special?'Why a marker?':'How many tiles?']
      return [qty(stamps.length,'token'),'to stamp.',
        threeCoins?'Two coins for the first “tiny”. One for the second.':
        stamps.length===1?'It all fits on one coin.':'One coin for each piece left on the table.','What’s a token?']
    }
    if(o.station===0)return bladeHeading(g)
    if(o.station===1)return g.special?
      ['One marker.','One tile.','This marker already has an ID, so it skips the byte cutter.','What is it?']:
      ['One byte.','Eight bits.',g.work.pieces===1?'This piece of paper only needs one tile. Each of those eight digits is a bit.':
      'Each tile carries one byte. How many tiles do you think it takes to write a single letter?','What’s a byte?']
    if(o.station===2){
      if(g.special)return ['One marker.','No joins.','The marker keeps its own number all the way to the press.','Why skip it?']
      if(g.work.pieces===1)return ['One tile.','One token.','There’s only one tile in this group. What would the arms join it to?','Why just one?']
      if(phase==='align')return ['Back in','order.','Watch the gaps. I can put two tiles next to each other without joining them.','Why in order?']
      if(!g.merges.length)return ['No match.','No joins.','None of the pairs sitting side by side are on the list. Each tile gets its own coin.','Why no joins?']
      if(phase==='join')return ['Joining','neighbors.','The arms join the pair of neighbors that ranks highest on Tiny Dreamer’s list. Then they check again.','Why this pair?']
      return [g.tokens.length===1?'One token':g.tokens.length+' tokens','from this group.',
        g.tokens.length===1?'We took this piece of paper apart and put the whole thing back together.':'We’ve run out of pairs we can join. Each piece left on the table gets a coin.','Why stop?']
    }
    if(o.done&&threeCoins)return ['It’s the','space.','“tiny” took two coins. “␣tiny” fit on one. Tap the stack to see how.','Why the space?']
    if(o.done&&o.batch.stamps.length===1&&o.batch.id===0)return ['One token,','one number.','Your whole prompt fits on one coin. Tap the coin to see your text and its ID.','What’s a token?']
    if(o.done)return ['Your prompt','in numbers.','Tap the stack. See if the words came apart where you thought they would.','What’s a token?']
    if(g.special)return ['Token ID','', 'Tiny Dreamer reserves this number for the end of a text.','What is it?']
    if(threeCoins)return ['Token ID','',[
      'I got as far as “t”. Tiny Dreamer has no rule for joining it to “iny”.',
      'That leaves “iny” on a coin of its own.',
      'This time the “t” came with a space. Now the arms can make one more join.'
    ][token.index],'Why a number?']
    return ['Token ID','', token.bytes.length===1&&token.bytes[0]===32?
      'This coin is for a space. Leave it out and you change what you wrote.':
      token.word.startsWith('0x')?'This coin holds only part of a character. Other coins carry the rest.':
      'I could run this token through the press a hundred times. I’d get the same number every time.','Why a number?']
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
  function armResult(g){
    if(g.bytes.length===1)return g.word+' · one tile'
    if(!g.merges.length)return compact(g.word,8)+' · no match'
    return compact(pieces(g),17)
  }
  // Explore follows the selected lane, not the token under another machine.
  // Between pieces keep the printed example and its explanation together.
  function introduce(run,station){
    const normal=run.groups.find(g=>!g.special)||run.groups[0]
    const g=station===0?run.groups[0]:station===2?run.groups.find(g=>g.merges.length)||normal:normal
    current={station,since:2800}
    key=specKey=''
    parts=[]
    page.dataset.scene=String(station)
    page.style.opacity=0
    $('chapter').textContent='0'+(station+1)+'  /  '+names[station]
    sample.replaceChildren()
    add(sample,'bdi','','pairing')
    for(const el of [$('follow-note'),copy,sample,$('learn')])pose(el,1,0,0)
    reflect(run,null,g)
  }
  function visitHeading(station,g,phase,token){
    if(g.special)return ['One special','marker.','Tiny Dreamer already has a number for this whole marker. It skips the cuts and joins.','What is it?']
    if(station===0&&g.nextWord)return ['Where to','cut?',bladeHeading(g)[2],'Why here?']
    if(station===1)return ['One tile,','one byte.','The e in cafe fits on one tile. Put an accent on it, as in café, and now it takes two.','What’s a byte?']
    if(station===2&&phase==='join')return ['Which','pair?','The arms join the neighboring pair highest on Tiny Dreamer’s list. Then they check again.','Why this pair?']
    if(station===3)return ['One token,','one ID.','Give me the same piece a hundred times and I’ll stamp the same number every time.','Why a number?']
    return headings({station},g,phase,token)
  }
  function reflect(run,f,g=f.j.g){
    if(f&&!f.busy)return
    const {station}=current
    const token=station===3&&f?f.step.t:g.tokens[0]
    const byte=f?Math.floor(f.byteTime):0
    const aligning=station===2&&f&&(!f.initial||f.picking)
    const op=station===2&&!aligning&&g.merges[f?Math.floor(f.join):0]
    const phase=aligning?'align':op?'join':'ready'
    current.visit={g,token,frame:f,byte}
    const next=g.first+'-'+phase
    let changed=key!==next
    if(changed){
      key=next
      const [a,b,desc,question]=visitHeading(station,g,phase,token)
      const note=$('follow-note')
      current.sketch=['blade','roll',op?'join':'align','press'][station]
      note.dataset.sketch=current.sketch
      for(const el of note.querySelectorAll('g'))el.classList.toggle('show',el.dataset.sketch===current.sketch)
      showTitle(line1,a);showTitle(line2,b)
      copy.textContent=desc
      $('question').textContent=question
    }
    let example
    if(g.special)example=g.word+'  →  0'
    else if(station===0)example=bladeSample(g,8).join(' │ ')
    else if(station===1){
      const b=g.bytes[byte]
      example=run.glyph([b])+'  →  '+b
    }else if(station===2){
      const read=(a,b)=>compact(run.glyph(g.bytes.slice(a,b)),7)
      example=op?read(op.start,op.mid)+' + '+read(op.mid,op.end)+' → '+read(op.start,op.end):
        aligning&&g.bytes.length>1?g.bytes.slice(f.pickFrom,f.pickTo+1).map(b=>run.glyph([b])).join('   '):armResult(g)
    }else example=compact(token.word,9)+'  →  '+token.id
    if(example!==sample.textContent){
      sample.firstElementChild.textContent=example
      changed=true
    }
    if(changed)fit()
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
      const [a,b,desc,question]=headings(o,g,phase,token,isThreeCoinExample(run))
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
    const t=still?2000:loading?o.since+120:blade?o.age*2+410:160+1.58*o.showTime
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
  return {introduce,reflect,update,fit,reset(){key=specKey='';current=null},get current(){return current}}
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
  const ids=ts=>ts.length>5?ts[0].id+' · … · '+ts.at(-1).id:ts.map(t=>t.id).join(' · ')
  const split=a=>a.tokens.slice(0,3).map(t=>trim(t.word,9)).join(' / ')+(a.tokens.length>3?' …':'')
  const summary=shot?.summary,groupList=summary?shot.batch.jobs.map(j=>j.g):[g]
  const title=s=>{$('lesson-title').textContent=s}
  $('lesson-chapter').textContent=done?'The collection tray':['01  /  Group cutter','02  /  Byte rollers','03  /  Merging arms','04  /  Token press'][station]
  if(done&&isThreeCoinExample(run)){
    const {bytes,merges}=run.groups[1]
    const {start,mid,end}=merges.at(-1)
    const piece=(a,b)=>run.glyph(bytes.slice(a,b))
    title('Why the space?')
    write('I can’t join “t” and “iny”. That pair isn’t on Tiny Dreamer’s list. But look what happens when the “t” brings the space (␣) along.')
    write(piece(start,mid)+' + '+piece(mid,end)+'  →  '+piece(start,end),true)
    write('That’s one more join for the arms and one fewer coin for the press.')
  }else if(done||summary&&station===2){
    const ts=done?run.tokens:shot.batch.stamps.map(s=>s.t)
    title('What’s a token?')
    write('One coin, one token. It might be a word, a space or even part of a letter.')
    write(ts.length===1?trim(ts[0].word,12)+'  →  '+ts[0].id:qty(ts.length,'token')+'  →  '+ids(ts),true)
    write(done?'Rub the text off the coins. With the numbers in order and Tiny Dreamer’s vocabulary, I can still tell you what you typed.':
      'The press will stamp each piece with its number in Tiny Dreamer’s vocabulary.')
  }else if(summary&&station===0){
    if(g.special&&groupList.length===1){
      title('An end marker')
      write('Tiny Dreamer recognizes this whole marker before it groups the rest of the text.')
      write(text+'  →  0',true)
      write('The number 0 is reserved for the end of a text.')
      return
    }
    title('Why make groups?')
    write('I can tell you the fewest coins we’ll get just by watching the blade.')
    write(groupList.slice(0,3).map(x=>trim(x.word,10)).join(' │ ')+(groupList.length>3?' …':''),true)
    write('Each piece of paper gives us at least one coin. It might give us several. No coin can contain parts of two different groups.')
  }else if(summary&&station===1){
    const marker=groupList.find(x=>x.special)
    if(marker){
      title('Why a marker?')
      write('Tiny Dreamer recognizes its end marker before grouping the text. It already has ID 0.')
      write(marker.word+' → 0',true)
      write('The factory carries it on one tile and skips the byte cutter.')
    }else{
      const bytes=groupList.reduce((n,x)=>n+x.bytes.length,0)
      const ex=groupList.find(x=>x.bytes.length!==Array.from(x.text).length)||groupList.find(x=>x.text.startsWith(' ')&&x.text.length>1)||groupList[0]
      title('How many tiles?')
      if(/^ [A-Za-z]{1,12}$/.test(ex.text)){
        const word=ex.text.slice(1)
        write('How did I get '+qty(ex.bytes.length,'tile')+' out of the '+qty(word.length,'letter')+' in “'+word+'”? Remember the space?')
      }else write('I’m counting bytes here. Every space takes a tile of its own, and one letter can take several.')
      write(trim(ex.word,16)+'  →  '+qty(ex.bytes.length,'byte'),true)
      write(groupList.length===1?'All of those tiles came from one piece of paper.':'All told, we got '+qty(bytes,'tile')+' out of '+qty(groupList.length,'group')+'.')
    }
  }else if(g.special){
    title('An end marker')
    write('Tiny Dreamer recognizes this entire marker before it splits up the other text.')
    write(text+'  →  0',true)
    write('The marker keeps ID 0. It skips the byte cutter and the merging rules.')
  }else if(station===0){
    title(g.nextWord?'Why cut here?':'Why no cut?')
    if(!g.nextWord){
      write(g.start?'This is the last group. I don’t need to make a cut where the paper already ends.':'Everything you typed fits in one group. There’s nowhere for the blade to make a cut.')
      write(text,true)
      write('We still have to take it apart at the rollers. Even a single group can give us several tokens.')
    }else{
      write(/^␣\p{L}/u.test(g.nextWord)?'I put the blade just before the space (␣). Tiny Dreamer includes it in the same group as the word that follows it.':
        /^'(re|s|t|ve|m|ll|d)$/u.test(g.nextWord)?'Notice where the apostrophe ended up. Tiny Dreamer groups it with the letters that come after it.':
        'Tiny Dreamer divides what you typed into groups of letters, numbers, punctuation and spaces. I put the blade where those groups meet.')
      write(bladeSample(g,12).join(' │ '),true)
      write('Once I make that cut, the arms can’t join anything across it. No token can span both groups.')
    }
  }else if(station===1){
    title('What’s a byte?')
    byte=Math.min(g.bytes.length-1,Math.max(0,byte))
    const b=g.bytes[byte],binary=b.toString(2).padStart(8,'0')
    write('Imagine I gave you eight light switches. Each switch is one bit, off (0) or on (1). Eight bits make a byte. That gives you 256 combinations.')
    write(run.glyph([b])+'  →  '+b+'  →  '+binary,true)
    let cursor=0
    for(const ch of g.text){
      const n=new TextEncoder().encode(ch).length
      if(byte<cursor+n){
        const examples='In UTF‑8, a plain English letter takes one byte, é takes two and 😄 takes four.'
        write(examples+(n>1?' This is byte '+(byte-cursor+1)+' of '+n+' for “'+ch+'”.':''))
        break
      }
      cursor+=n
    }
  }else if(station===2){
    const here=frame?.j?.g===g&&frame.station===2
    const op=here?g.merges[Math.floor(frame.join)]:g.merges[0]
    if(g.bytes.length===1){
      title('Why just one?')
      write('I only got one tile out of this group. Even if the next group has a tile that would fit, the arms can’t reach across the cut.')
      write(text+'  →  ID '+g.tokens[0].id,true)
      write('Every possible byte already has a number in Tiny Dreamer’s vocabulary. This one can go straight to the press.')
    }else if(here&&(frame.picking||!frame.initial)){
      title('Why in order?')
      write('Both hands can pick up a tile at the same time. All they’re doing here is putting the bytes back in order.')
      write(text+'  →  '+qty(g.bytes.length,'byte'),true)
      write('If I change the order, I change which pieces are neighbors. Only neighbors can join.')
    }else if(op){
      title('Why this pair?')
      const part=(a,b)=>trim(run.glyph(g.bytes.slice(a,b)),11)
      write('I gave the arms the list of pairs Tiny Dreamer’s tokenizer learned. Of the pairs sitting side by side, this one ranks highest.')
      write(part(op.start,op.mid)+' + '+part(op.mid,op.end)+'  →  '+part(op.start,op.end),true)
      write('Now we have a new piece. So we check again. Once we run out of matches, each piece left is a token.')
    }else{
      title(g.merges.length?'Why stop?':'Why no joins?')
      write(g.tokens.length>1?'Look at the pieces sitting next to each other. None of those pairs are on the list.':
        run.groups.length===1?'We’ve put all the pieces back together. There’s nothing left to join this one to.':
        'Where would I get another piece to join to this one? I’d have to reach across one of the cuts we made at the beginning.')
      write(g.tokens.length===1?text+'  →  ID '+g.tokens[0].id:split(g),true)
      write(g.tokens.length===1?'One piece, one token. The press will stamp that number on a coin.':'This is where we stop. Each piece gets its own coin.')
    }
  }else{
    title('Why a number?')
    write('I put the text on the coin for you and me. Tiny Dreamer only gets the number. That’s the row it looks up in its embedding table.')
    write(trim(token.word)+'  →  '+token.id,true)
    // Re-tokenize the piece on its own. Removing the space can turn one
    // token into several, even when all the letters stay the same.
    if(token.bytes[0]===32&&token.bytes.length>1){
      const bare=DreamBPE.decode([token.id]).slice(1)
      const parts=DreamBPE.encode(bare).tokens
      const label=t=>'“'+run.glyph(t.bytes)+'” ('+t.id+')'
      if(parts.length===1)write('Take away the space (␣) and “'+bare+'” gets a different number, '+parts[0].id+'.')
      else if(parts.length===2)write('Remember that space? If I take it out, “'+bare+'” gives me two coins. One for '+label(parts[0])+' and one for '+label(parts[1])+'.')
      else write('Take away the space (␣) and “'+bare+'” takes '+parts.length+' coins. Their numbers are '+parts.map(t=>t.id).join(', ')+'.')
    }else{
      const repeats=run.tokens.filter(t=>t.id===token.id).length
      write(token.bytes.length===1&&token.bytes[0]===32?'You probably didn’t give the space a second thought when you typed it. It got a coin all to itself.':
        token.word.startsWith('0x')?'This coin holds only part of a character. It takes more than one coin to put it back together.':
        repeats>1?'You used this token '+(repeats===2?'twice':repeats+' times')+'. Each copy points to the same row.':
        'If I give you this number and a copy of Tiny Dreamer’s vocabulary, you can find the same piece of text I started with.')
    }
  }
}
