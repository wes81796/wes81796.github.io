// A single clock drives the crank, spring travel, impression, valves and
// ejection. Nothing here depends on having seen the preceding frame.
const stampRadius=.595, rodLength=2, ejectTravel=.58
function guideStroke(depth,closure){
  return .27+closure*(1.371-.078-depth/2-.27)
}
function pressEase(a,b,t){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
function sampleCrank(t){
  const ease=(a,b)=>pressEase(a,b,t)
  const phase=Math.PI*(ease(340,750)+ease(840,1380)-1)
  const pinX=stampRadius*Math.sin(phase)
  const pinY=3.58-stampRadius*Math.cos(phase)
  const rodY=Math.sqrt(rodLength**2-pinX**2)
  const slide=pinY-rodY
  return {phase,pinX,pinY,rodY,slide}
}
const pullHeight=sampleCrank(1060).slide-.94-.193
function pressStroke(token,previous,age,sticks=false){
  const t=token?age:0
  const sat=x=>Math.max(0,Math.min(1,x))
  const ease=(a,b)=>pressEase(a,b,t)
  const crank=sampleCrank(t)
  const {slide}=crank
  // Once the plate lands, the yoke keeps travelling into the springs.
  const die=Math.max(.169,slide-.94)
  const compression=sat((die+.94-slide)/.124)
  const stamped=t>=750||compression>.58
  const after=Math.max(0,t-641)
  const ring=Math.sin(after*.087)*Math.exp(-after/74)
  const load=sat(.31*ease(325,642)+.60*compression+.16*ring+.15*(ease(639,696)-ease(696,757))-.31*ease(875,1100)
    +.065*Math.sin(.048*Math.max(t-993,0))*Math.exp(-Math.max(t-993,0)/96))
  const vent=sat((t-938)/728)
  const shake=.038*ring
  const guide=ease(44,292)-ease(378,552)
  // Occasionally the fresh impression stays on the die for part of the
  // upstroke. Release from that exact height, then bounce once.
  let lift=0,sticky=false
  if(sticks&&t>840&&t<1300){
    if(t<1060){
      lift=Math.max(0,die-.193)
      sticky=lift>0
    }else{
      const peak=pullHeight
      const fall=sat((t-1060)/151)
      lift=(1-fall)*(peak+(peak+.27)*fall)+.051*Math.sin(Math.PI*sat((t-1211)/89))
    }
  }
  const push=ejectTravel*ease(1480,1740)
  return {turns:token?.index??(previous?previous.index+1:0),...crank,
    die,stamped,compression,shake,load,vent,guide,sticky,lift,push,
    age:t,id:(token||previous)?.id,prior:previous?.id}
}

// The roll parks to the right of a single shear. X measures a point on
// the paper, starting at the first character. Increasing payout carries
// that point left until its trailing edge is exactly on the same knife.
const cutBed={left:-14.12,right:-9.58,y:1.22,tail:-24.72,spindle:-8.38}
cutBed.x=(cutBed.left+cutBed.right)*.5
const floorDrop=4.45
function payPaper(stock,u){
  const travel=stock.from+(stock.to-stock.from)*pressEase(0,1,u)
  return {travel,remaining:Math.max(0,stock.total-travel)}
}
const plant={knife:-11,drum:2.2,jaws:13.2,die:22,stand:24.2+ejectTravel,tray:27.56}
// Reserve flat tread for every corner of a loose group at both rollers.
// The gate and the last waiting pocket stay registered at the same x.
const paperPitch=2.5,bytePitch=1.53,landingX=5.28,pickupX=11.71
const byteRun={start:4.54,end:12.46,bench:12.68}
const bedSlot=i=>({paper:plant.knife+(4-i)*paperPitch,bytes:landingX+(3-i)*bytePitch,blank:19.69-1.43*i})

// A connected byte ribbon feeds the small shear. The first stroke
// draws its leader out of the gold drum. Each later stroke advances
// exactly one tile. The flipper is tangent to the strip at x=4.249.
// One gauge for all bytes in a group. Their future tokens have no
// influence on their spacing or width at the rollers or on the bench.
function byteGauge(g){
  return g.special?.92:g.bytes.length===1?.636:Math.max(.105,Math.min(.5,1.26/g.bytes.length))
}
const byteNip=plant.drum+.755, flipBar=4.249
const byteEdge=w=>flipBar+Math.min(.27,.757*w)
function byteTravel(g,whole,u=0){
  const w=byteGauge(g),first=byteEdge(w)-byteNip
  return whole?first+(whole-1+u)*w:first*u
}

// One encoder per conveyor. Every item on the top run inherits exactly
// the same displacement, including while the operator scrubs backwards.
function beltTravel(batch,ms){
  let paper=0,bytes=0
  const jobs=batch.jobs
  for(const job of jobs){
    const {cut,roll,arm,slot}=job
    const last=job===jobs.at(-1)
    paper+=cut.distance*pressEase(cut.ready,cut.end,ms)
    paper+=Math.min(paperPitch,4.01*pressEase(roll.work-roll.receive,roll.work,ms))
    bytes+=bytePitch*(last?3-slot:1)*pressEase(roll.ready,roll.end,ms)
    bytes+=(slot?bytePitch:pickupX-bedSlot(0).bytes)*pressEase(arm.work-arm.receive,arm.work,ms)
  }
  return {paper,bytes}
}
function paperPosition(job,ms,distance){
  // Once the trailing edge reaches the roller apron its drive takes over.
  const {slot,roll}=job
  const apron=4.01*pressEase(roll.work-roll.receive,roll.work,ms)
  return job.origin+distance-slot*paperPitch+Math.max(0,apron-paperPitch)
}

// A batch makes four passes, always in the same order. Schedule the whole
// run once, so a backwards seek restores gates, contents and bearings.
function planRun(text){
  const {groups,tokens}=DreamBPE.encode(text)
  const ids=tokens.map(t=>t.id)
  const decoded=DreamBPE.decode(ids)
  if(decoded!==text)throw new Error('The token sequence did not round-trip')
  const glyph=bytes=>{
    const word=DreamBPE.display(bytes).replaceAll('␠','␣')
    // A split character can span two or more bytes of the same token.
    return bytes.some(b=>b>=128)&&/^[A-F0-9]{2}( [A-F0-9]{2})*$/.test(word)?'0x'+word:word
  }
  // Measure the original groups, independently of the later byte joins.
  // A boundary belongs to the paper, independent of the knife position.
  const measure=document.createElement('canvas').getContext('2d')
  measure.font='bold italic 103px Georgia'
  const firstStroke=940
  let index=0
  groups.forEach((g,i)=>{
    g.first=index
    g.word=glyph(g.bytes)
    g.tokens.forEach(t=>{t.word=glyph(t.bytes);t.index=index++})
    const pieces=g.special?1:g.bytes.length
    // The ledger can highlight a byte's eventual token during inspection.
    // The pickup clock and positions depend only on the incoming pieces.
    const owner=g.special?[g.first]:g.tokens.flatMap(t=>Array(t.end-t.start).fill(t.index))
    const beat=pieces<=3?1030:pieces<=12?915:770
    const pick=pieces*beat+130
    // Sorting is mechanical. Two wrists can fetch the next two bytes
    // together, whether or not a merge will ever join those bytes.
    const strokes=Math.ceil(pieces/2)
    const reach=pieces===1?1030:pieces<=6?1290:pieces<=12?1140:976
    const bind=pick+strokes*reach+90
    const eject=bind+g.merges.length*1090+110
    g.work={pieces,beat,pick,reach,strokes,bind,eject,owner}
    g.paperWidth=Math.min(1.89,.712+measure.measureText(g.word).width*.0044)
    g.nextWord=groups[i+1]?glyph(groups[i+1].bytes):undefined
  })
  const reach=cutBed.spindle-cutBed.left
  const stock={from:0,to:reach+(groups.length>1?groups[0].paperWidth:0),total:0}
  for(const [i,g] of groups.entries()){
    g.stock=stock
    g.along=stock.total+g.paperWidth*.5
    g.paperCenter=cutBed.left-g.paperWidth*.5
    g.seams=i+1<groups.length?[cutBed.left]:[]
    stock.total+=g.paperWidth
  }
  stock.width=Math.min(stock.total,stock.to)
  const batches=[],jobs=[],stamps=[],stages=[],waves=[]
  let duration=0,fed=0,paperDrive=0
  const slots=4
  // Neighbouring stations share a physical buffer. As soon as it clears,
  // run the two non-neighbours together: cut while the arms are working,
  // roll while the press is busy. The camera can attend either operation.
  const queue=(batch,station,steps,tail)=>{
    const stage={batch:batch.id,station,steps,tail}
    batch.stages.push(stage)
    const wave=batch.id*2+station
    ;(waves[wave]??={passes:[]}).passes.push(stage)
  }
  function schedule(stage,start){
    const {batch,station,steps,tail}=stage
    let clock=stage.start=start
    stages.push(stage)
    for(const step of steps){
      // Give the trolley time to return to the next occupied pocket
      // before that pocket lifts. A second blank in the same lane is ready.
      const first=step===steps[0]
      const newColumn=station===3&&step.t.index===jobs[step.t.group].g.first
      const warm=first?[batch?670:0,650,batch?1750:730,1030][station]:[0,485,600,newColumn?660:0][station]
      step.start=clock
      step.work=clock+warm+step.receive
      step.ready=step.work+step.action
      step.end=step.ready+step.release
      if(station===2)step.loaded=step.ready+step.unload
      clock=step.end
    }
    stage.ready=clock
    stage.end=clock+tail
    if(station===3)batches[batch].end=stage.end
    return stage.end
  }
  for(let start=0;start<groups.length;start+=slots){
    const batch={id:batches.length,jobs:[],stages:[],stamps:[]}
    batches.push(batch)
    const items=groups.slice(start,start+slots)
    batch.drive=paperDrive
    const origin=items[0].paperCenter
    for(const [slot,g] of items.entries()){
      const {work,seams}=g
      const cuts=seams.length
      const cutting=cuts*firstStroke
      const lead=!cuts?(jobs.length?880:1640):slot?470:batch.id?780:1550
      const last=slot===items.length-1
      // A fixed drop zone. Account for different overhangs so the cards
      // come to rest exactly one belt pocket apart, at their natural width.
      const distance=last?bedSlot(slot).paper-g.paperCenter:
        paperPitch+items[slot+1].paperCenter-g.paperCenter
      const drop=lead+(cuts?Math.round(firstStroke*.52):110)
      const to=reach+g.along+g.paperWidth*.5
      const cut={receive:0,lead,cutting,drop,distance,
        from:jobs.length?to-g.paperWidth:stock.to,to,total:stock.total,
        action:drop+745,release:Math.round(289+distance*171)}
      paperDrive+=distance+paperPitch
      // The first group reaches the stop farthest from the flipper.
      // Leave enough time to clear the landing area before the next.
      const roll={receive:1430,action:work.pick,release:last?[1450,1100,830,360][slot]:790,fed}
      fed+=byteTravel(g,work.pieces)
      const unload=1350*g.tokens.length
      const arm={receive:slot?880:1040,action:work.eject-work.pick,unload,
        release:unload+[2580,2260,2030,420][slot]}
      const coins=g.tokens.map(t=>{
        const step={t,span:blankSpan(g,t),receive:t===g.tokens[0]&&slot?2820+slot*240:t===g.tokens[0]?1850:1620,action:2050,release:1160}
        stamps.push(step);batch.stamps.push(step)
        return step
      })
      const job={g,slot,origin,batchId:batch.id,number:jobs.length,bed:bedSlot(slot),cut,roll,arm,stamps:coins}
      jobs.push(job);batch.jobs.push(job)
    }
    const pass=(station,key,hold)=>queue(batch,station,batch.jobs.map(j=>j[key]),hold)
    // The shorter captions need less dwell between stations. Keep the
    // actual strokes and the final view of the coins at their usual pace.
    pass(0,'cut',2400)
    pass(1,'roll',2650)
    pass(2,'arm',2450)
    queue(batch,3,batch.stamps,2730)
  }
  for(const wave of waves){
    wave.start=duration
    duration=wave.end=Math.max(...wave.passes.map(stage=>schedule(stage,wave.start)))
    for(const stage of wave.passes){
      // Hold the summary through a small timing difference. A switch to
      // the other end of the factory needs enough time to see it work.
      stage.waveEnd=wave.end
      stage.viewEnd=wave.end-stage.end<1800?wave.end:stage.end
    }
  }
  // Feed the next length as the last piece lands. Even while the
  // downstream buffer is full the next few words remain on the bed.
  for(const [i,j] of jobs.entries()){
    const c=j.cut,prev=jobs[i-1]?.cut
    c.feedAt=prev?prev.work+prev.drop+440:0
    c.feedEnd=prev?c.feedAt+Math.round(340+247*j.g.paperWidth):1
    c.partAt=c.work+(c.cutting?c.lead+firstStroke*.5:c.drop)
    // The last piece has no seam. Leave it supported on the bed until
    // the feed wheels carry it past the anvil and let it go.
    if(!c.cutting){
      c.feedEnd=c.partAt
      c.feedAt=c.feedEnd-Math.round(375+261*j.g.paperWidth)
    }
  }
  const sat=x=>Math.max(0,Math.min(1,x))
  const findJob=g=>jobs[g.tokens[0].group]
  const cutTime=(g,i)=>{
    const {work,lead}=findJob(g).cut
    return work+lead+(i<0?-44:.515*firstStroke)
  }
  const byteAt=(g,i)=>findJob(g).roll.work+(i+.36)*g.work.beat
  const joinAt=(g,i)=>findJob(g).arm.work+g.work.bind-g.work.pick+(i+.458)*1090
  const coinAt=i=>stamps[i].end+270
  // Both clocks use exactly the same part motion. In Explore each
  // operation owns its own carrier instead of a whole guided batch.
  function frameForStage(ms,stage,carrier=null){
    const ease=(a,b)=>pressEase(a,b,ms)
    const batch=carrier||batches[stage.batch],station=stage.station
    const step=stage.steps.find(s=>ms<s.end)||stage.steps.at(-1)
    const j=carrier?carrier.jobs[0]:station===3?jobs[step.t.group]:batch.jobs[stage.steps.indexOf(step)]
    const {g,slot,number}=j
    const time=ms-step.work,age=Math.max(0,time)
    const cutting=station===0?Math.max(0,time-step.lead):0
    const slice=Math.min(g.seams.length,cutting/firstStroke)
    const byteTime=station===1?Math.min(g.work.pieces-1e-6,age/g.work.beat):0
    const roller=station===1&&time>=0&&ms<step.ready?g:null
    const roll=pressEase(.012,.238,byteTime%1)
    const pickup=station===2&&time>=0?age/g.work.reach:Infinity
    const picking=pickup<g.work.strokes
    const pickFrom=picking?2*Math.floor(pickup):0
    const pickTo=picking?Math.min(pickFrom+1,g.work.pieces-1):0
    const join=Math.min(g.merges.length,Math.max(0,(age+g.work.pick-g.work.bind)/1090))
    const out=station===2?Math.min(g.tokens.length-1,Math.max(0,Math.floor((ms-step.ready)/1350))):0
    const eject=sat((ms-step.ready-out*1350)/1350)
    const delivery=g.tokens[out]
    const op=g.merges[Math.floor(join)]
    const index=station===0?g.first:
      station===1?g.work.owner[Math.floor(byteTime)]:
      station===2?(picking?g.work.owner[pickFrom]:op?g.work.owner[op.start]:delivery.index):step.t.index
    const press=station===3&&time>=0?step.t:null
    const previous=tokens[(station===3?step.t.index:batch.jobs[0].g.first)-1]
    const cut=station===0&&time>=0?g:null
    const pose={ms,batch,stage,station,step,j,time,age,index,cut,slice,roller,byteTime,roll,
      initial:station===2&&time>=0,job:station===2?g:null,arms:station===2&&time>=0?g:null,
      picking,pickup,pickFrom,pickTo,join,delivery,out,eject,press,previous}
    if(carrier)return pose
    const strike=pressStroke(press,previous,age,!!press&&(tokens[0].id+index)%5===0)
    const before=station<1?batch.jobs[0].roll.fed:j.roll.fed
    const travel=beltTravel(batch,ms)
    // The drums and the intake belt turn by the exact length swallowed.
    const infeed=station===0?3.55*batch.jobs[0].number:station===1?
      3.55*number+Math.max(0,paperPosition(j,ms,travel.paper)+.54):3.55*(batch.jobs.at(-1).number+1)
    const last=batch.jobs.at(-1)
    const paid=station>1?last.roll.fed+byteTravel(last.g,last.g.work.pieces):
      before+(station===1?byteTravel(g,Math.floor(byteTime),roll):0)
    const feed=(infeed+paid)/1.45
    const current=station===0?j:last
    const c=current.cut
    const separated=current.number+Number(ms>=c.partAt)
    const deliveryCut=jobs[separated]?.cut
    const spool=deliveryCut?payPaper(deliveryCut,ease(deliveryCut.feedAt,deliveryCut.feedEnd)):payPaper(c,1)
    const mark=station===0&&c.cutting?ease(c.work+c.lead-475,c.work+c.lead-64):0
    // The same motion curves power the gate, its drive and the contents.
    // An outgoing gate stays raised until the last piece has passed it.
    const cam=station===3?meterCycle(step,ms):null
    const buffers=batch.stages.slice(0,3).map((s,i)=>{
      const next=batch.stages[i+1]
      const last=next.steps.at(-1)
      const gate=i===2?(cam?.gate??0):ease(next.start+105,next.start+775)-ease(last.work-40,last.work+540)
      const filled=s.steps.filter(x=>ms>=x.end).length
      const cleared=batch.jobs.filter(task=>ms>=[task.roll,task.arm,task.stamps.at(-1)][i].work).length
      let drive=0
      for(const x of s.steps)drive+=ease(x.ready,x.end)
      for(const x of next.steps)drive+=ease(x.work-x.receive,x.work)
      const power=ease(s.start,s.start+800)-ease(last.work+200,last.work+840)
      const distance=i===0?travel.paper+batch.drive:travel.bytes+batch.id*(3*bytePitch+pickupX-landingX)
      return {gate,drive:i===2?drive:distance/1.45,distance,count:filled-cleared,power}
    })
    const power=batch.stages.map((s,i)=>ease(s.start,s.start+(i?920:470))-ease(s.ready,s.ready+900))
    const belt=3.3*(station===3?step.t.index:batch.jobs[0].g.first)+(station===3?
      cam.belt+2.2*ease(step.ready,step.end):0)
    return {...pose,mark,spool,separated,feed,belt,travel,strike,buffers,power}
  }
  function frameAt(ms){
    const wave=waves.find(w=>ms<w.end)||waves.at(-1)
    const [primary,secondary]=wave.passes
    const front=frameForStage(ms,primary)
    if(!secondary)return front
    const back=frameForStage(ms,secondary)
    // Both stages describe the same clock. Only one motor ever owns
    // a belt. Keep the independent poses for a guided or manual closeup.
    const rollers=secondary.station===1
    const combined={...front,parallel:back,
      cut:back.cut,slice:back.slice,mark:back.mark,spool:back.spool,separated:back.separated,
      roller:back.roller,roll:back.roll,feed:back.feed,byteTime:back.byteTime,
      travel:{paper:back.travel.paper,bytes:rollers?back.travel.bytes:front.travel.bytes},
      buffers:[back.buffers[0],(rollers?back:front).buffers[1],front.buffers[2]],
      power:[back.power[0],back.power[1],front.power[2],front.power[3]]}
    return combined
  }
  function forGuide(frame,choice=null){
    const partner=frame.parallel
    if(!partner||frame.embed||frame.block)return frame
    if(choice!==null&&jobs[choice].batchId===partner.batch.id&&frame.ms<partner.stage.viewEnd)return partner
    // Show the next set of bytes if a particularly long group is still
    // at the rollers once every coin in the earlier set has landed.
    if(frame.ms>=frame.stage.viewEnd&&frame.ms<partner.stage.viewEnd)return partner
    return frame
  }
  return {text,groups,tokens,decoded,batches,stages,waves,jobs,stamps,duration,frameAt,frameForStage,forGuide,cutTime,byteAt,joinAt,coinAt,glyph}
}
