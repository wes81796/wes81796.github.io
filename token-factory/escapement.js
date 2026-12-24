// An escapement holds back the queue while a single blank runs to the
// press. Coordinates measure the faces in contact, not a guessed center.
const blankDock=15.4, meterX=19.69, stopFace=20.38-.033, takeUp=20.9
const rowPitch=n=>Math.min(1.13,1.405/(n-.5))
const blankSpan=(g,t)=>byteGauge(g)*(g.special?1:t.end-t.start)
const registerBias=.061

// The carriage runs on rails outside the paper. Keep the blade beyond the
// wrists until they release the last piece. Its x coordinate is the pushing
// face, y is the bottom edge. Each stroke has a real pause on the deck.
const bladeRest=16.51, bladeClearance=.695, rear=.635
function sweepStroke(job,ms,receiving){
  const {arm,stamps,bed}=job
  const first=stamps[0]
  const start=receiving?first.start:arm.sweepAt??arm.loaded
  const from=(receiving?bed.blank:blankDock)-rear
  const to=(receiving?meterX:bed.blank)-rear
  // The last loading pocket and first receiving pocket already line up.
  // A fractional rounding remainder must never trigger an empty stroke.
  if(Math.abs(to-from)<1e-6)return {active:false,travel:0}
  const inlet=first.work-first.receive
  const drive=receiving?inlet+42:start+759
  const stop=receiving?inlet+first.receive*.278:arm.end-789
  const finish=receiving?stop+750:arm.end
  const ease=(a,b)=>pressEase(a,b,ms)
  const travel=ease(drive,stop)
  const approach=ease(start,drive-408)
  const lift=ease(drive-396,drive-104)-ease(stop+64,stop+359)
  const back=ease(stop+371,finish)
  return {active:ms>=start&&ms<finish,travel,
    x:bladeRest+(from-bladeRest)*approach+(to-from)*travel+(bladeRest-to)*back,
    y:bladeClearance*(1-lift)}
}
function sweepPose(batch,ms){
  if(batch)for(const job of batch.jobs){
    const stroke=sweepStroke(job,ms,ms>=job.stamps[0].start)
    if(stroke.active)return stroke
  }
  return {x:bladeRest,y:bladeClearance}
}

// The ratchet takes one blank only after the overhead blade has lifted.
// Its small feed dog rises behind that piece, then the stop opens.
function meterCycle(step,ms){
  const p=1+(ms-step.work)/step.receive
  const cam=(a,b)=>pressEase(a,b,p)
  const gate=cam(.56,.65)-cam(.946,1.024)
  const drive=cam(.658,.998)
  const seat=stopFace-step.span*.5
  const lead=seat+(plant.die-seat)*drive
  return {p,gate,drive,lead,seat,belt:Math.max(0,lead-takeUp),
    arm:cam(.35,.538)-cam(.65,.835),tick:cam(.63,.79),push:cam(.463,.56)}
}
function rackPose(job,ms){
  const {bed,stamps}=job
  const index=sweepStroke(job,ms,false).travel
  const advance=sweepStroke(job,ms,true).travel
  const n=stamps.length
  const ordinal=stamps.findIndex(t=>ms<t.end)
  const row=ordinal<0?n-1:ordinal
  const current=stamps[row],cam=meterCycle(current,ms)
  const pitch=rowPitch(n)
  const x=blankDock+(bed.blank-blankDock)*index+(meterX-bed.blank)*advance
  const center=(n-1)/2
  // Index the column sideways only when its rear face is clear of the bar.
  const edge=i=>(i-center)*pitch+registerBias
  const arrived=job.slot&&!row
  const shift=(row?edge(row-1):0)+(row?pitch:edge(0))*pressEase(arrived?.342:.125,.409,cam.p)
  const load=pressEase(arrived?.307:.015,arrived?.342:.125,cam.p)
  return {row,x,shift,load,cam,live:ms>=current.work-current.receive&&ms<current.work}
}
function meteredBlank(rack,i,node){
  const {x,shift,cam,row}=rack
  const z=node.row.z+shift
  const resting=x-rear+node.width*.5
  if(i!==row)return {x:resting,z,height:0}
  const cx=resting+(cam.seat-resting)*cam.push+(cam.lead-cam.seat)
  return {x:cx,z,height:pressEase(.411,.462,cam.p)*(1-pressEase(takeUp,takeUp+.156,cx))}
}

// Each spring tooth sits against the back of its own token. Split
// characters and long groups use the actual depth of their rows.
function buildFeedDog(K,parent,node){
  const {group,C,box,cyl}=K
  const tooth=group(parent,0,0,0,true)
  tooth.userData.station=3
  const span=Math.min(.698,node.row.depth*.93)
  const height=.23
  box(tooth,-.068,.002,0,.133,.398,span,C.navy,.009)
  box(tooth,-.066,.165,0,.132,.137,span,C.red,.009)
  // The body stays inside the slot on this side of the bridge plate.
  // Only the brass nose reaches over the curved end of the belt.
  const nose=group(tooth,-.03,0,0,true)
  box(nose,.5,.078,0,1,.071,span*.86,C.brass,.004,false)
  if(span>.13){
    for(const s of [-1,1])cyl(tooth,-.069,height,s*span*.318,.038,.025,C.brass,'y',10,false)
    box(tooth,-.069,height+.008,0,.075,.012,.023,C.ink,0,false)
  }
  return (x,z,lift=0)=>{
    tooth.visible=lift>.001
    if(!tooth.visible)return
    const face=Math.min(takeUp,x)-node.width*.5
    const heel=Math.min(20.441,face)
    tooth.position.set(heel,.005-(1-lift)*.266,z)
    nose.scale.x=.03+(face-heel)*pressEase(.855,1,lift)
  }
}

// The index comb bears on the outside edges of the waiting column.
function buildCrossFeed(K,parent,n,depth){
  const {C,box,group,cyl}=K
  const rail=group(parent,0,0,0,true)
  rail.userData.station=3
  const ends=[-1,1].map(s=>{
    const jaw=group(rail,0,0,0,true)
    box(jaw,0,-.06,s*.038,.475,.354,.073,C.blue,.009)
    box(jaw,0,.109,s*.036,.488,.058,.072,C.gold,.007)
    box(jaw,0,.073,s*.004,.434,.053,.011,C.brass,0,false)
    for(const k of [-1,1])cyl(jaw,.172*k,.139,s*.034,.022,.008,C.ink,'y',10,false)
    return jaw
  })
  const pitch=rowPitch(n),b=(n-1)*pitch*.5
  return rack=>{
    rail.visible=!!rack?.live
    if(!rail.visible)return
    const {load,shift,row,cam,x}=rack
    // A new row gets its own upstroke before the comb indexes.
    const raised=load*(1-pressEase(.409,.461,cam.p))
    rail.position.set(x,0,shift)
    ends[0].position.set(0,-.16*(1-raised),-b-depth/2)
    ends[1].position.set(0,-.16*(1-raised),b-row*pitch+depth/2)
    rail.visible=raised>.001
  }
}

function buildEscapement(K,root){
  const {C,group,box,cyl,gear,bolt,print,tube,poly}=K
  const rack=group(root,0,0,0,true)
  rack.userData.station=3
  // Brass guides, a graduated rack and a cross feed just before the stop.
  const track=print(rack,'',17.435,.001,0,5.72,2.91,C.navy,'y','meter slots',(c,w,h)=>{
    for(let j=-4;j<=4;j++){
      const y=(.5+j*.104)*h
      c.fillStyle='rgba(34,54,61,.47)';c.fillRect(0,y-1.8,w,3.6)
      c.fillStyle='rgba(255,244,194,.9)';c.fillRect(0,y,w,1.4)
    }
    for(let j=0;j<2;j++){
      const x=w*(j?.942:.849)
      c.fillStyle='rgba(34,54,61,.65)';c.fillRect(x,0,7,h)
      c.fillStyle='#ead8a4';c.fillRect(x+2,0,3,h)
    }
  })
  track.material.polygonOffsetUnits=-3
  for(const side of [-1,1]){
    const z=side*1.499
    box(rack,17.393,.04,z,5.488,.079,.112,C.navy,.012)
    for(let k=0;k<37;k++)box(rack,14.78+k*.145,.097,z,.073,.063,.1,C.brass,0,false)
    for(const s of [-1,1])bolt(rack,17.393+s*2.663,.081,z,.041,'y')
  }
  // A six-stop ratchet and a sprung pawl, mounted outside the front rail.
  const x=19.438,z=2.141
  box(rack,x,-.052,z-.19,1.21,.48,.297,C.navy,.05)
  box(rack,x-.883,.046,z-.073,.753,.211,.231,C.blue,.03)
  cyl(rack,x,-.039,z-.095,.535,.126,C.blue,'z',40)
  cyl(rack,x,-.039,z-.033,.454,.061,C.brass,'z',40)
  const ratchet=group(rack,x,-.039,z+.06,true)
  const teeth=[]
  for(let i=0;i<6;i++)for(const [offset,r] of [[0,.502],[.094,.342],[.45,.388],[.90,.495]]){
    const a=(i+offset)*Math.PI/3
    teeth.push([r*Math.cos(a),r*Math.sin(a)])
  }
  poly(ratchet,teeth,0,.109,C.red,.009)
  cyl(ratchet,0,0,.078,.277,.067,C.navy)
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    cyl(ratchet,.203*Math.cos(a),.203*Math.sin(a),.121,.038,.028,C.gold,'z',12,false)
  }
  bolt(ratchet,0,0,.117,.112)
  box(ratchet,0,.309,.068,.051,.117,.032,C.ivory,.004,false)
  // Start with the pawl seated on the bevel. It rocks away before
  // the next tooth arrives and settles back after the sixth turn.
  cyl(rack,x-1.018,.099,z+.012,.073,.173,C.navy)
  const pawl=group(rack,x-1.018,.099,z+.121,true)
  poly(pawl,[[-.122,-.062],[.398,-.072],[.446,-.162],[.547,-.04],[.453,.071],[-.117,.088]],0,.102,C.gold,.008)
  bolt(pawl,0,0,.054,.079,'z',C.red)
  const stop=group(rack,20.228,.05,2.012,true)
  box(stop,0,.264,0,.079,.527,.068,C.navy,.008)
  box(stop,0,.506,-.078,.097,.09,.223,C.brass,.011)
  cyl(stop,0,.512,.051,.081,.071,C.red)
  // The red lever stores the spring force until the exit is clear.
  // The front truck passes inside this shaft, including its pinion cap.
  const springZ=1.803
  box(rack,16.872,-.096,1.745,.206,.133,.341,C.navy,.019)
  const plunger=group(rack,18.229,.132,springZ,true)
  box(plunger,0,0,0,.159,.302,.226,C.red,.012)
  cyl(plunger,.119,.087,0,.049,.332,C.steel,'x')
  bolt(plunger,0,.027,.112,.055)
  cyl(rack,17.792,.218,springZ,.032,1.955,C.steel,'x')
  box(rack,16.872,.123,springZ,.153,.326,.254,C.navy,.022)
  const spring=group(rack,16.95,.218,springZ,true)
  const spiral=[]
  for(let i=0;i<=100;i++)spiral.push([i/100,Math.cos(i*.62832)*.084,Math.sin(i*.62832)*.084])
  tube(spring,spiral,.021,C.gold)
  // A travelling bridge. The pinions run along the outside racks, and
  // the steel rods telescope into their sleeves as the blade comes up.
  const truck=group(rack,bladeRest,0,0,true)
  const blade=group(truck,0,bladeClearance,0,true)
  const shadow=print(truck,'',-.076,.002,0,.196,2.82,C.ink,'y','blade shadow',(c,w,h)=>{
    const shade=c.createLinearGradient(0,0,w,0)
    shade.addColorStop(0,'#20303b00');shade.addColorStop(.5,'#20303bb0');shade.addColorStop(1,'#20303b00')
    c.fillStyle=shade;c.fillRect(0,0,w,h)
  })
  shadow.material.polygonOffsetUnits=-4
  const pistons=[],pinions=[]
  for(const side of [-1,1]){
    const trackZ=side*1.499
    const motor=group(truck,-.072,0,trackZ)
    box(motor,0,.205,0,.448,.163,.163,C.navy,.017)
    box(motor,0,.295,0,.338,.048,.165,C.brass,.007)
    const wheel=group(motor,0,.249,side*.007,true)
    pinions.push(wheel)
    gear(wheel,0,0,0,.155,.119,6,C.gold)
    cyl(wheel,0,0,.077*side,.102,.061,C.red)
    cyl(wheel,0,0,.111*side,.054,.017,C.brass,'z',6,false)
    box(wheel,0,.068,.117*side,.024,.051,.012,C.ivory,0,false)
    for(const s of [-1,1])cyl(motor,s*.132,.737,0,.031,.869,C.blue,'y',12)
    box(motor,0,1.167,0,.352,.16,.21,C.navy,.023)
    box(motor,0,1.263,0,.299,.05,.212,C.red,.008)
    cyl(motor,0,1.103,0,.095,.27,C.gold,'y',14)
    cyl(motor,0,.983,0,.112,.068,C.navy,'y',14)
    bolt(motor,0,1.287,0,.057,'y')
    const rod=group(motor,0,0,0,true)
    cyl(rod,0,-.5,0,.056,1,C.steel,'y',14)
    rod.position.y=.974
    pistons.push(rod)
    box(blade,-.072,.207,side*1.429,.143,.102,.275,C.navy,.01)
    cyl(blade,-.072,.259,trackZ,.085,.086,C.gold,'y',14)
    bolt(blade,-.072,.263,side*1.354,.046,'y')
  }
  // A brass lip touches the deck. The stripe and fasteners remain
  // visible even when the camera looks straight down the length of travel.
  box(blade,-.067,.112,0,.127,.208,2.836,C.red,.012)
  box(blade,-.064,.023,0,.128,.046,2.833,C.brass,.004)
  box(blade,-.064,.103,0,.128,.12,2.806,C.red,.004,false)
  box(blade,-.068,.223,0,.134,.05,2.77,C.rose,.007)
  for(let i=-2;i<=2;i++){
    box(blade,-.068,.249,i*.48,.108,.006,.107,C.ivory,0,false).rotation.y=-.42
    box(blade,-.133,.125,i*.48,.009,.114,.081,C.ivory,0,false).rotation.x=.42
  }
  return ({batch,ms,sweep,stampOffset=0})=>{
    const pos=sweep||sweepPose(batch,ms)
    truck.position.x=pos.x
    blade.position.y=pos.y
    const air=pos.y/bladeClearance
    shadow.scale.x=1+1.3*air
    shadow.position.x=-.054+.128*air
    shadow.material.opacity=.67-.47*air
    for(const rod of pistons)rod.scale.y=.702-pos.y
    for(const wheel of pinions)wheel.rotation.z=-(pos.x-bladeRest)*Math.PI*2/(6*.145)
    if(!batch)return
    const {stamps}=batch
    const i=stamps.findIndex(t=>ms<t.end)
    const m=i<0?stamps.length-1:i
    const step=stamps[m],cam=meterCycle(step,ms)
    const start=stamps[0].t.index
    ratchet.rotation.z=-Math.PI/3*(stampOffset+start+m+cam.tick)
    const tap=Math.sin(Math.PI*cam.tick)
    pawl.rotation.z=.048+.42*tap-.065*Math.sin(3*Math.PI*cam.tick)
    stop.position.y=-.436+.58*cam.gate
    const amount=cam.arm
    plunger.position.x=18.229-.546*amount
    spring.scale.x=plunger.position.x-17.023
  }
}
