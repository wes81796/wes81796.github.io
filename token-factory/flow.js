// Explore runs the four machines independently. Schedule by available
// space, not by how long the camera or the guide card stays at a station.
// Use a continuous clock across strips so a seek and a throttled
// animation frame both reconstruct the same mechanical pose.
function freeLine(guide){
  const {groups,tokens}=guide
  const flight=1450, intake=1180, insert=1620, push=2200, retract=317
  const landing=1537, reload=810, fall=745
  const nextToKnife=g=>Math.round(375+261*g.paperWidth)
  function schedule(previous){
    // As the last card enters the drums the infeed is free to take
    // another roll, even if several earlier groups are still downstream.
    const start=previous?.handoff??0,turn=previous?previous.turn+1:0
    const jobs=[],stamps=[],lanes=[[],[],[],[]]
    let paperLength=0,drumLength=0
    for(const [i,source] of guide.jobs.entries()){
      const {g}=source
      const prev=jobs.at(-1)||previous?.jobs.at(-1),last=prev?.stamps.at(-1)
      // Release the next card as its predecessor enters the rollers. It
      // lands on a clear tread. It can ride to the stop even on a busy line.
      const cut={...source.cut}
      const advance=nextToKnife(g)
      cut.lead=cut.cutting?(i?305:reload+120):advance-110+(i?0:reload)
      cut.drop=cut.lead+(cut.cutting?Math.round(cut.cutting*.52):110)
      cut.action=cut.drop+fall
      cut.start=cut.work=i?prev.roll.work-368-cut.drop:start
      cut.partAt=cut.work+(cut.cutting?cut.lead+cut.cutting*.5:cut.drop)
      cut.feedEnd=cut.cutting?cut.work+cut.lead-100:cut.partAt
      cut.feedAt=cut.feedEnd-advance
      if(i&&!cut.cutting)cut.feedAt=cut.work
      if(!i&&cut.cutting){cut.feedAt=start;cut.feedEnd=start+1}
      if(i)cut.start=Math.min(cut.start,cut.feedAt)
      cut.ready=cut.work+cut.action
      cut.distance=bedSlot(0).paper-g.paperCenter
      cut.release=Math.round(122*cut.distance)
      cut.end=cut.ready+cut.release
      cut.drive=paperLength
      paperLength+=cut.distance+paperPitch

      // The flipper can start a new pile while the arms are still busy.
      // Only the belt advance must wait for the last pickup at its far end.
      const roll={...source.roll,receive:intake,release:flight}
      roll.start=Math.max(cut.end,prev?prev.roll.ready+retract:0,(prev?.roll.end??0)-intake)
      roll.work=roll.start+intake
      roll.ready=roll.work+roll.action
      roll.move=Math.max(roll.ready,prev?.arm.clear??0)
      roll.end=roll.move+flight
      roll.drive=drumLength
      drumLength+=3.55+byteTravel(g,g.work.pieces)

      const arm={...source.arm,receive:flight}
      arm.work=Math.max(roll.end,prev?.arm.loaded??0)
      arm.start=Math.max(arm.work-flight,prev?.arm.loaded??0)
      arm.clear=arm.work+g.work.strokes*g.work.reach
      // The jig can work while a column waits on the dock. Only the
      // move off the jig needs clearance from the returning push bar.
      arm.ready=Math.max(arm.work+arm.action,prev?.arm.end??0)
      arm.loaded=arm.ready+arm.unload
      // The dock and the metering comb are distinct. The next group can
      // load the dock while the previous blanks are still being stamped.
      arm.sweepAt=Math.max(arm.loaded,(last?.work??0)-759)
      arm.end=arm.sweepAt+push
      arm.release=arm.end-arm.ready
      const coins=[]
      for(const original of source.stamps){
        const s={...original,receive:insert}
        s.start=Math.max(arm.end,(stamps.at(-1)||last)?.end??0)
        s.work=s.start+insert
        s.ready=s.work+s.action
        s.end=s.ready+s.release
        stamps.push(s);coins.push(s)
      }
      const job={number:i,g,slot:0,origin:g.paperCenter,bed:bedSlot(0),cut,roll,arm,stamps:coins}
      jobs.push(job)
      const carrier={id:i,jobs:[job],stamps:coins}
      // Carriers remain on their own lane until the next actual pickup.
      // An arm can be picking again while the overhead pusher returns.
      for(const [station,steps] of [[0,[cut]],[1,[roll]],[2,[arm]],[3,coins]]){
        const start=steps[0].start
        const end=[cut.ready,roll.ready+retract,arm.loaded,coins.at(-1).end][station]
        lanes[station].push({station,start,ready:end,end,steps,carrier})
      }
    }

    const handoff=jobs.at(-1).roll.work
    const end=stamps.at(-1).end+landing
    return {jobs,stamps,lanes,paperLength,drumLength,turn,start,end,handoff,
      duration:end-start,period:handoff-start}
  }

  const first=schedule(),passes=[first]
  let fromTray=false
  const {jobs,stamps,paperLength,drumLength}=first
  const byteLength=pickupX-landingX
  const stock=groups[0].stock
  // At most five groups can be between the drums and the impression:
  // flipper, pickup, jig, loading dock, and press. Long prompts never
  // need a second set of meshes. Short loops reuse a bounded pool.
  const copies=jobs.map(()=>Math.ceil(5/groups.length))
  function next(){
    const pass=schedule(passes.at(-1))
    passes.push(pass)
    while(passes.length>2&&passes[0].end+630<pass.start)passes.shift()
    return pass
  }
  function restart(atTray=false){
    fromTray=atTray
    passes.splice(0,passes.length,first)
  }
  function newest(ready){
    for(let i=passes.length-1;i>0;i--)if(ready(passes[i]))return passes[i]
    return passes[0]
  }
  function sampleLane(ms,station){
    const {lanes,turn}=passes.find(p=>ms<p.lanes[station].at(-1).end)||passes.at(-1)
    const lane=lanes[station]
    const stage=lane.find(s=>ms<s.end)||lane.at(-1)
    const f=guide.frameForStage(ms,stage,stage.carrier)
    f.turn=turn
    f.busy=ms>=stage.start&&ms<stage.end
    f.holding=station===2&&f.time>=f.step.action&&ms<f.step.ready
    if(!f.busy)f.cut=f.roller=f.arms=f.press=null
    return f
  }
  function frameAt(elapsed){
    const pass=passes.at(-1)
    const {turn:lap,jobs}=pass
    const ms=pass.start+elapsed
    const lanesNow=pass.lanes.map((_,i)=>sampleLane(ms,i))
    const [knife,drum,wrists,die]=lanesNow
    const current=[die,wrists,drum,knife].find(f=>f.busy&&!f.holding)||
      [knife,drum,wrists,die].find(f=>f.ms<f.stage.start)||die
    const power=lanesNow.map(f=>pressEase(f.stage.start-95,f.stage.start+135,f.ms)-
      pressEase(f.stage.end,f.stage.end+320,f.ms))
    const c=knife.step
    const separated=knife.j.number+Number(ms>=c.partAt)
    const next=jobs[separated]?.cut
    let spool=next?payPaper(next,pressEase(next.feedAt,next.feedEnd,ms)):payPaper(jobs.at(-1).cut,1)
    if((lap||fromTray)&&elapsed<reload){
      spool=payPaper(stock,elapsed/reload)
      spool.remaining*=pressEase(0,205,elapsed)
    }
    const mark=knife.busy&&c.cutting?pressEase(c.work+c.lead-300,c.work+c.lead-50,ms):0

    // Reconstruct the two physical treads independently from the pieces
    // on them. Cumulative travel keeps the slats aligned across the seam.
    const carry=[]
    let sweep,paper=0,bytes=0,paperGate=0,byteGate=0,waiting=0,loose=0
    const t=ms
    for(const {turn:k,jobs:strip} of passes){
      for(const j of strip){
        const {cut,roll,arm,stamps:coins,number}=j
        if(t<cut.partAt)break
        const ease=(a,b)=>pressEase(a,b,t)
        if(k===lap){
          paper=cut.drive+cut.distance*ease(cut.ready,cut.end)+Math.min(paperPitch,4.01*ease(roll.start,roll.work))
          if(t>=cut.ready&&t<roll.work)loose++
        }
        paperGate=Math.max(paperGate,ease(roll.start-212,roll.start+180)-ease(roll.work,roll.work+330))
        const transfer=byteLength*ease(roll.move,roll.end)
        if(t>=roll.move)bytes=(k*jobs.length+number)*byteLength+transfer
        byteGate=Math.max(byteGate,ease(roll.move+90,roll.move+542)-ease(roll.end,roll.end+310))
        if(t>=roll.ready&&t<arm.work)waiting++
        if(t<roll.work||t>=coins.at(-1).work+641)continue
        if(t>=arm.sweepAt&&t<arm.end)sweep=sweepStroke(j,t,false)
        carry.push({j,ms:t,copy:k%copies[number],transfer})
      }
    }
    const r=drum.j.roll
    const paid=byteTravel(drum.j.g,Math.floor(drum.byteTime),drum.roll)
    const apron=Math.max(0,4.01*pressEase(r.start,r.work,drum.ms)-.46)
    const feed=(drum.turn*drumLength+r.drive+apron+paid)/1.45
    const cam=meterCycle(die.step,die.ms)
    const offset=die.turn*tokens.length
    const turn=offset+die.step.t.index
    const belt=3.3*turn+cam.belt+2.2*pressEase(die.step.ready,die.step.end,die.ms)
    const previous=die.ms>=die.step.end?die.step.t:die.previous||(die.turn?tokens.at(-1):null)
    const strike=pressStroke(die.press,previous,die.age,!!die.press&&(tokens[0].id+die.index)%5===0)
    strike.turns=turn+Number(die.ms>=die.step.end)
    const buffers=[
      {distance:lap*paperLength+paper,gate:paperGate,count:loose,power:Math.max(power[0],power[1],loose)},
      {distance:bytes,gate:byteGate,count:waiting,power:Math.max(power[1],power[2],waiting)},
      {distance:0,drive:turn+cam.tick,gate:cam.gate,count:Number(!!sweep),power:Math.max(power[2],power[3])}
    ]
    for(const b of buffers)if(b.drive===undefined)b.drive=b.distance/1.45
    // A fresh blank can already be under the die as the last coin of
    // the previous strip drops. Empty just the well between impressions.
    const minted=newest(p=>ms>=p.stamps[0].work+641)
    // Explore from the final guided card starts with a full tray. Lower
    // it on the same cam as subsequent repeats while the paper unrolls.
    const leavingTour=fromTray&&ms<reload
    const coinTime=leavingTour?first.end:ms
    const drain=leavingTour?pressEase(0,630,ms):minted.turn<lap?pressEase(minted.end,minted.end+630,ms):0
    return {...current,ms,lanes:lanesNow,carry,jobs,stamps:minted.stamps,coinTime,drain,
      cut:knife.cut,slice:knife.slice,separated,mark,spool,travel:{paper,bytes},
      roller:drum.roller,byteTime:drum.byteTime,roll:drum.roll,feed,
      strike,power,buffers,belt,sweep,stampOffset:offset}
  }
  function timeAt(i,station){return [jobs[i].cut,jobs[i].roll,jobs[i].arm,jobs[i].stamps[0]][station].work}
  return {jobs,stamps,copies,frameAt,timeAt,next,restart,get pass(){return passes.at(-1)},
    get duration(){return this.pass.duration},get period(){return this.pass.period},
    cutTime:(g,i)=>firstTime(g,0)+(i<0?-44:.515*940),
    byteAt:(g,i)=>firstTime(g,1)+(i+.36)*g.work.beat,
    joinAt:(g,i)=>firstTime(g,2)+g.work.bind-g.work.pick+(i+.458)*1090,
    coinAt:i=>stamps[i].end+270}
  function firstTime(g,station){
    const j=jobs[g.tokens[0].group]
    return timeAt(j.number,station)+(station===0?j.cut.lead:0)
  }
}
