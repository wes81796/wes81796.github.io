// The wheel clamps the strip. The knife touches heel-first, then rocks flat.
// Its two rams, the pressure dial and the rule's pointer share the same stroke.
function buildCutter(K,root) {
  const {C,group,box,cyl,poly,bolt,smooth}=K;
  const pi=Math.PI;
  const cast=C.navy, trim=C.brass;
  // A single fixed shear. The post telescopes vertically once to admit
  // the loaded spindle. The paper alone indexes from cut to cut.
  const axis=cutBed.left-plant.knife,datum=cutBed.y-.224
  const post=group(root,axis,datum,-1.85)
  const slide=group(root,axis,datum,0,true)
  box(post,0,-1.82-datum,0,1.22,.26,.94,cast,.044)
  box(post,0,-1.62-datum,0,.88,.15,.796,C.gold,.023)
  poly(post,[[-.419,-1.56-datum],[.419,-1.56-datum],[.282,-.84-datum],
    [.282,1.29],[-.282,1.29],[-.282,-.84-datum]],0,.58,cast,.03)
  box(post,0,-.46,.297,.31,3.18,.037,C.blue,.012)
  for(const h of [-1.98,-.07,1.14])bolt(post,0,h,.319,.065)
  for(const h of [-1.62,-.31,1.26])box(post,0,h,0,.624,.106,.659,C.gold,.016)
  const neck=group(slide,0,0,-1.85)
  cyl(neck,0,.74,0,.195,3.575,C.steel,'y')
  box(neck,0,2.354,0,.514,1.34,.53,cast,.039)
  box(neck,0,2.255,.272,.262,.94,.038,C.blue,.008)
  for(const h of [1.712,2.597])box(neck,0,h,0,.571,.086,.582,trim,.008)
  // Counterweight, signal and pressure gauge on the back upright.
  box(neck,.14,2.944,0,1.82,.422,.572,cast,.034)
  box(neck,-.472,3.183,0,.426,.113,.502,trim,.015)
  for(const x of [-.622,-.367])bolt(neck,x,2.958,.292,.065)
  const dial=group(neck,.794,2.972,.286)
  dial.scale.set(.9,.9,1);
  cyl(dial,0,0,.08,.471,.27,cast);
  cyl(dial,0,0,.222,.427,.039,trim);
  cyl(dial,0,0,.251,.379,.04,C.paper);
  for(let n=-6;n<=6;n++){
    const tick=group(dial);tick.rotation.z=n*pi/9;
    box(tick,0,n%3?.317:.29,.276,n%3?.012:.025,n%3?.05:.104,.009,n<-3?C.red:cast,0,false);
  }
  const needle=group(dial,0,0,.299,true);
  poly(needle,[[-.029,-.083],[.029,-.083],[.008,.268],[-.008,.268]],0,.014,C.red,0,false);
  cyl(dial,0,0,.317,.052,.046,cast,'z',20);
  cyl(dial,0,0,.349,.027,.019,trim,'z',16,false);

  // The arm and blade stay centered over the anvil.
  box(slide,0,2.953,-.701,.409,.318,1.686,C.red,.045);
  box(slide,0,3.122,-.68,.266,.04,1.524,C.rose,.012);
  for(const z of [-1.091,-.38])box(slide,0,3.018,z,.443,.294,.092,trim,.012);
  cyl(slide,0,2.93,0,.32,.366,C.red,'y');
  cyl(slide,0,2.771,0,.37,.083,C.gold,'y');
  bolt(slide,0,3.128,0,.095,'y',trim);
  // Paired rams carry the rocking blade below the slide.
  const yoke=group(slide,0,0,0,true);
  box(yoke,0,2.595,0,.365,.248,1.886,cast,.027);
  for(const x of [-.183,.183])box(yoke,x,2.595,0,.018,.059,1.47,C.slate,.004,false);
  const pins=[-.73,.73];
  const rods=pins.map(z=>{
    cyl(yoke,0,2.533,z,.167,.449,C.red,'y');
    for(const h of [2.31,2.741])cyl(yoke,0,h,z,.18,.064,trim,'y');
    // Recess the rear plug under the crossarm.
    if(z<0)cyl(yoke,0,2.78,z,.085,.014,cast,'y',6);
    else bolt(yoke,0,2.775,z,.085,'y',cast);
    const rod=group(yoke,0,0,z,true);
    cyl(rod,0,.5,0,.083,1,C.steel,'y',20);
    return rod;
  });
  const knife=group(yoke,0,0,0,true);
  // The blade's broad plane spans the belt. Local x in this profile is z.
  const side=group(knife);
  side.rotation.y=-pi/2;
  poly(side,[[-1,-.899],[1,-.899],[1,-.162],[.918,-.084],[-.918,-.084],[-1,-.162]],0,.103,C.steel);
  poly(side,[[-1,-.901],[1,-.901],[1,-.755],[-1,-.755]],0,.115,C.paper);
  // Glints across the burnished blade, bounded by the cutting bevel.
  for(const z of [-.056,.056]){
    for(const [x,w] of [[-.84,.066],[-.701,.215],[.287,.095],[.463,.041]]){
      poly(side,[[x,-.736],[x+w,-.736],[x+w+.326,-.171],[x+.326,-.171]],z,.006,C.paper,0,false);
    }
  }
  box(knife,0,0,0,.249,.296,2.073,C.red,.027);
  box(knife,0,.149,0,.188,.041,1.997,C.rose,.01);
  for(const z of [-.73,-.247,.247,.73]){
    cyl(knife,0,0,z,.091,.312,C.gold,'x',20);
    cyl(knife,0,0,z,.061,.353,trim,'x',6);
  }
  bolt(knife,0,0,1.037,.073);
  // A fork and two telescoping plungers carry a small hold-down wheel.
  // It seats before the heel touches, then releases for the next feed.
  const roller=group(yoke,.363,0,-.284,true);
  cyl(roller,0,0,0,.172,.347,cast,'z',32);
  for(const z of [-.124,0,.124])cyl(roller,0,0,z,.173,.035,C.blue,'z',32,false);
  cyl(roller,0,0,0,.09,.484,C.gold);
  const plungers=[-1,1].map(sign=>{
    const z=.217*sign-.284;
    box(yoke,.275,2.57,z,.253,.157,.117,cast,.018);
    cyl(yoke,.363,2.345,z,.086,.508,C.red,'y');
    for(const h of [2.117,2.573])cyl(yoke,.363,h,z,.105,.067,trim,'y');
    box(roller,0,.144,z+.284,.127,.313,.071,C.blue,.011);
    cyl(roller,0,0,z+.284,.101,.094,C.blue);
    cyl(roller,0,0,sign*.267,.073,.031,trim);
    const arm=group(yoke,.363,0,z,true);
    cyl(arm,0,.5,0,.038,1,C.steel,'y',14);
    return arm;
  });
  bolt(roller,0,0,.284,.038);
  return function cut(frame){
    slide.position.y=datum+(frame.bridgeLift||0);
    const p=frame.cut?.seams?.length===0?0:frame.slice||0;
    const pressure=smooth(.048,.252,p)-smooth(.738,.914,p);
    roller.position.y=.224+.164+.173+.372*(1-pressure);
    for(const arm of plungers){
      arm.position.y=roller.position.y+.28;
      arm.scale.y=2.15-arm.position.y;
    }
    const pull=smooth(.09,.26,p)-smooth(.26,.36,p)
    const down=smooth(.29,.455,p)-smooth(.554,.746,p)
    const rock=smooth(.419,.5,p)-smooth(.576,.724,p)
    const recoil=smooth(.69,.77,p)-smooth(.77,.94,p)
    const load=smooth(.433,.497,p)-smooth(.536,.65,p)
    const angle=-.161*(1-rock)
    // The heel touches first, then the bevel rocks flat against the card.
    const h=.224+.011+.901*Math.cos(angle)-Math.sin(angle)
      +.552*(1-down)+.081*pull+.054*recoil
    knife.rotation.x=angle
    knife.position.y=h
    rods.forEach((rod,i)=>{
      const y=h-pins[i]*Math.sin(angle)
      rod.position.y=y
      rod.scale.y=2.402-y
    })
    needle.rotation.z=1.664-1.337*down-2.04*load
      +.278*(smooth(.512,.557,p)-smooth(.557,.601,p))+.168*recoil
  }
}
