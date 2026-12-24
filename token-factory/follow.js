// The camera waits at a machine while it works through a whole batch.
// Each transfer has two distinct beats: read the filled bed, follow the gate.
function followLine(run,smooth){
  const camera=([pan,up,a,e,zoom])=>({pan,up,a,e,zoom})
  const blend=(a,b,u)=>u<=0?a:u>=1?b:a.map((v,i)=>v+(b[i]-v)*u)
  // The full line of paper stays legible from spindle to fixed shear.
  const blade=[cutBed.x-.25,cutBed.y+.19,.411,.702,.769]
  const roll=[3.44,.83,.49,.626,1.038],arms=[12.94,.93,.314,.648,1.105]
  const pair=[13.44,.81,.284,.725,1.263],die=[plant.die,1.72,.305,.337,.873]
  const handoff=[14.37,.916,.423,.633,1.093]
  const ejected=[22.72,1.4,.264,.399,.92],stamped=[23.1,.78,.23,.58,1.119],face=[plant.stand,.72,.11,.477,1.76]
  const tray=[plant.tray,-.46,.266,.81,1.26]
  const beds=[[-4.98,.42,.306,.805,.658],[7.56,.49,.232,.84,.866],[17.63,.49,.247,.82,.94]]
  // Stay with the two belts, then pull back for the entire sweep.
  const rollerIn=[.29,.68,.387,.661,.865]
  const beltIn=[5.46,.5,.359,.741,.913],beltOut=[10.33,.48,.327,.705,.91]
  const rackIn=i=>[17.18-.5*i,.49,.357,.693,.925+.036*i]
  const gate=[19.78,.57,.344,.691,1.005]
  const stops=[blade,roll,arms,die]
  function at(start,ms,f,still,watchBar=false){
    const {station,stage,batch,step,j,byteTime,picking}=f
    const {g,slot}=j
    const reach=(a,b)=>smooth(a,b,ms)
    const first=stage.steps[0],last=stage.steps.at(-1)
    const final=batch===run.batches.at(-1)
    const done=station===3&&ms>=last.end+420&&final
    const summary=station<3&&ms>=stage.ready
    let view=stops[station]
    let sketch=['blade','roll',picking||ms<step.work||g.work.pieces===1?'align':'join','press'][station]
    if(station===0){
      if(batch.id&&first.work>stage.start){
        // The stock has already advanced while the receiving belt was full.
        const t=(ms-stage.start)/(first.work-stage.start)
        const lift=smooth(0,.24,t)*(1-smooth(.63,1,t))
        view=blend(tray,blade,smooth(0,1,t))
        view[1]+=2.36*lift
        view[4]*=1-.154*lift
      }
      const close=reach(first.work+430,first.work+1560)
      view=blend(view,[blade[0]-.07,cutBed.y+.155,.439,.579,.799],close)
    }else{
      const inlet=step.work-step.receive
      if(station===1){
        const previous=step===first?beds[0]:beltIn
        view=blend(previous,rollerIn,reach(step.start,inlet+step.receive*.074))
        view=blend(view,roll,reach(inlet+step.receive*.245,step.work+224))
        view=blend(view,beltIn,reach(step.ready-319,step.ready+step.release*.54))
      }
      if(station===2){
        // The tour may have followed earlier coins to the collection
        // tray while these bytes were arriving on the belt.
        const previous=step===first?(batch.id&&start===null&&run.batches[batch.id-1].end>=stage.start?tray:beds[1]):rackIn(slot-1)
        view=blend(previous,beltOut,reach(step.start,inlet+step.receive*.103))
        view=blend(view,arms,reach(inlet+step.receive*.157,step.work-step.receive*.14))
        if(g.merges.length){
          const join=step.work+g.work.bind-g.work.pick
          view=blend(view,pair,reach(join-610,join+325)*(1-reach(step.ready-230,step.ready+800)))
        }
        // Follow the wrists to the end of their reach. Keep the raised bar
        // in the shot as they let go, then widen for the long push.
        view=blend(view,handoff,reach(step.ready-140,step.ready+891))
        view=blend(view,rackIn(slot),reach(step.loaded-303,step.loaded+431))
      }
      if(station===3){
        const previous=step===first?beds[2]:ejected
        const sweep=step===j.stamps[0]&&slot
        const approach=sweep?[19.32-slot*.736,.54,.341,.698,.918]:gate
        view=blend(previous,approach,reach(step.start,sweep?inlet-427:inlet+step.receive*.312))
        if(sweep)view=blend(view,gate,reach(inlet+step.receive*.091,inlet+step.receive*.414))
        view=blend(view,die,reach(inlet+step.receive*.543,step.work+210))
        if(step===last){
          view=blend(view,stamped,reach(last.ready-820,last.ready+485))
          view=blend(view,face,reach(last.ready+246,last.end+30))
          view=blend(view,tray,reach(last.end+350,last.end+1540))
        }else view=blend(view,ejected,reach(step.ready-475,step.end))
        if(ms>=step.ready)sketch='coin'
      }
    }
    if(station<3){
      // Match the longer final index of a partly filled belt.
      const start=station===2?last.end-80:last.ready
      const finish=last.end+(station===2?670:batch.jobs.length<4?60:440)
      view=blend(view,beds[station],reach(start,finish))
    }
    if(still)view=summary?beds[station]:done?tray:station===3&&ms>=step.ready?face:stops[station]
    const since=ms-stage.start
    const left=(station<3&&!summary?stage.ready:stage.viewEnd)-ms
    const line=g.word+'   ·   '+(station===0?(g.special?'Reserved marker':'Group '+(j.number+1)):station===1?
      (g.special?'Reserved marker':run.glyph([g.bytes[Math.floor(byteTime)]])+'   ·   byte '+(Math.floor(byteTime)+1)):
      station===2?(!f.initial||picking?'Putting bytes in order':f.join<g.merges.length?'Joining pieces':'Ready for the press'):run.tokens[f.index].id)
    return {station,sketch,group:j.number,token:f.index,line,view:camera(view),since,left,done,summary,
      slot,batch,age:ms-step.work,showTime:summary?ms-stage.ready:done?ms-last.end-420:since}
  }
  // A visitor can still pick a single group from the menu. Fast-forward
  // the other cards in that batch, retaining the gate and summary beats.
  function advance(start,ms,delta){
    if(start!==null){
      const batch=run.batches[run.jobs[start].batchId]
      // A selected group can already be on a full belt while a prior
      // group is still being worked. Use the same catch-up pace as when
      // passing other pieces. Never step across the next stage boundary.
      const waiting=batch.stages.find(s=>ms>=s.viewEnd&&ms<s.waveEnd)
      if(waiting)return Math.min(waiting.waveEnd,ms+delta*4)
      const stage=batch.stages.find(s=>ms>=s.start&&ms<s.ready)
      if(stage){
        const i=stage.steps.findIndex(x=>ms<x.end)
        const step=stage.steps[i]
        const group=step.t?.group??batch.jobs[i].number
        if(group!==start&&ms>=stage.steps[0].work)return Math.min(step.end,ms+delta*4)
      }
    }
    return Math.min(run.duration,ms+delta)
  }
  return {at,advance,firstView:camera(blade),stationView:i=>camera(stops[i])}
}
