// The pads meet the printed surface at .085 + .084, with .001 for ink.
const gripDatum=.170+.406, wristClearance=.524
// Two geared shoulders drive the jaws. The workpiece sets the two wrist
// positions, and a two-link solution keeps the castings rigid at every speed.
function buildMerger(K, stand) {
  const {C, group, box, cyl, torus, beam, tube, bolt, gear, poly, smooth} = K
  const {sin, cos, PI, atan2, hypot, sqrt, exp} = Math
  const sx = .445, sy = 2.05, upperLength = 1.04, lowerLength = 1.28
  const upperZ = -.265, lowerZ = .045
  const arms = []

  // A sprung brass roller sits flush in a notch at the end of the
  // infeed. Its two plungers stay inside the notch for the entire stroke.
  const barX=-8.951
  const bar=group(stand,barX,-.09,0,true)
  const pistons=group(stand,barX,-.31,0,true)
  cyl(bar,0,0,0,.087,2.14,C.brass)
  for(const s of [-1,1]){
    cyl(bar,0,0,s*1.016,.091,.088,C.red)
    cyl(bar,0,0,s*1.077,.052,.034,C.ink)
    cyl(pistons,.019,.5,s*.975,.046,1,C.steel,'y',12)
    box(stand,barX+.074,-.35,s*.975,.192,.117,.17,C.navy,.015)
  }

  // A travelling carriage on the back column lets the same two wrists
  // reach both the loose letters and the outgoing belt.
  // From back to front: upright, fixed crossbeam, ways, then the slide.
  // The head can retract to the rearmost row without swallowing the slide.
  // Shallow web above the foot leaves a channel for the screen trolley
  // passing behind the press, even with the mobile boom folded forward.
  const post=group(stand,-.225,0,-2.955)
  box(post,0,-1.85,.09,1.66,.19,.81,C.navy,.04)
  box(post,0,-1.70,.09,1.29,.13,.64,C.slate,.03)
  poly(post,[[-.57,-1.65],[.57,-1.65],[.38,-1.16],[.34,1.25],
             [.57,1.7],[.57,2.19],[-.57,2.19],[-.57,1.7],[-.34,1.25],[-.38,-1.16]],
       0,.174,C.blue,.024)
  box(post,0,-.02,-.08,.32,2.66,.023,C.navy,.008)
  for(const s of [-1,1]){
    bolt(post,s*.717,-1.75,0,.072,'y')
    tube(post,[[s*.405,-1.49,.086],[s*.474,-.91,.062],[s*.474,1.35,.062],[s*.474,1.71,.05]],.042,C.gold)
  }
  box(stand,.035,1.98,-2.73,4.27,.55,.306,C.blue,.032)
  for(const y of [1.81,2.15])cyl(stand,.035,y,-2.463,.062,4.27,C.steel,'x')
  for(const s of [-1,1]){
    const x=.035+s*2.1
    box(stand,x,1.98,-2.579,.167,.66,.59,C.navy,.021)
    bolt(stand,x,1.98,-2.284,.061,'z',C.brass)
  }
  const carriage=group(stand,0,0,0,true)
  box(carriage,0,1.98,-2.266,1.168,.59,.246,C.navy,.035)
  const rails=group(carriage,0,1.98,-2.09,true)
  for(const x of [-.398,.398]){
    for(const y of [1.81,2.15])cyl(carriage,x,y,-2.463,.098,.302,C.gold,'x',16)
    cyl(carriage,x,1.98,-2.09,.14,.133,C.brass)
    cyl(rails,x,0,.5,.098,1,C.steel)
  }
  const root=group(stand,0,0,0,true)
  box(root,0,1.99,-.544,1.45,.49,.16,C.blue,.043)
  box(root,0,1.74,-.54,1.32,.08,.16,C.gold,.016)
  box(root,0,2.23,-.54,1.21,.053,.16,C.ivory,.01)

  // A small Bourdon dial gives the squeeze a visible pressure reading.
  const dial = group(root,0,2.608,-.085)
  box(root,0,2.37,-.505,.31,.514,.177,C.navy,.024)
  cyl(root,0,2.566,-.431,.145,.13,C.gold)
  cyl(dial,0,0,-.177,.324,.48,C.navy)
  cyl(dial,0,0,.092,.392,.16,C.gold,'z',48)
  cyl(dial,0,0,.181,.349,.03,C.paper,'z',48)
  torus(dial,0,0,.188,.36,.021,C.brass)
  for(let i=0;i<=16;i++){
    const a=(i-8)*PI/18
    const major=i%4===0
    const tick=box(dial,sin(a)*.283,cos(a)*.283,.201,
                   major?.021:.011,major?.076:.042,.009,i>=13?C.red:C.ink,0,false)
    tick.rotation.z=-a
  }
  box(dial,0,-.216,.204,.144,.016,.011,C.ink,0,false)
  const pointer = group(dial,0,-.035,.225,true)
  poly(pointer,[[-.021,-.099],[.021,-.099],[.026,.017],[0,.292],[-.026,.017]],
       0,.018,C.red)
  cyl(dial,0,-.035,.246,.053,.048,C.navy,'z',16)
  cyl(dial,0,-.035,.278,.023,.026,C.brass,'z',12,false)

  for (const s of [-1,1]){
    const x=s*sx, a=upperLength, b=lowerLength
    // The crosshead tracks the rear shoulder. Each shoulder can slide
    // forward on its own quill to pick a tile deeper into the scatter.
    const slide=group(root,0,0,0,true)
    const quill=group(root,x,sy,-.484,true)
    cyl(quill,0,0,.5,.111,1,C.steel)
    cyl(quill,0,0,.25,.143,.5,C.navy)
    cyl(root,x,sy,-.474,.189,.081,C.brass)
    const arm = group(slide,x,sy,upperZ,true)
    const rod = group(slide,0,0,lowerZ,true)
    const jaw = group(slide,0,0,0,true)
    const shoe=group(jaw,-s*.13,0,0,true)
    arms.push({s,arm,rod,jaw,shoe,slide,quill})

    // Cast upper link, inlaid rib, and toothed shoulder sector.
    cyl(slide,x,sy,-.471,.225,.13,C.gold)
    poly(arm,[[0,-.19],[.23,-.145],[a-.22,-.12],[a,-.155],
              [a,.155],[a-.22,.12],[.23,.145],[0,.19]],0,.235,C.blue,.024)
    box(arm,.548,0,.133,.60,.112,.044,C.ivory,.014)
    box(arm,.55,0,.16,.40,.022,.018,C.gold,0,false)
    cyl(arm,0,0,0,.242,.285,C.navy)
    gear(arm,0,0,.172,.265,.077,16,C.brass)
    cyl(arm,0,0,.222,.171,.062,C.navy)
    cyl(arm,0,0,.274,.125,.058,C.red)
    bolt(arm,0,0,.31,.063,'z',C.brass)

    // Stepped, fluted forearm. The short outer stay runs beside the ram.
    cyl(arm,a,0,.083,.196,.474,C.navy)
    cyl(arm,a,0,-.174,.155,.073,C.brass)
    cyl(rod,0,0,0,.223,.30,C.blue)
    cyl(rod,0,0,.169,.168,.068,C.brass)
    cyl(rod,0,0,.21,.112,.061,C.navy)
    bolt(rod,0,0,.247,.068,'z',C.ivory)
    cyl(rod,b*.51,0,0,.081,b*.83,C.steel,'x',16)
    cyl(rod,.47,0,0,.134,.55,C.ivory,'x',20)
    for(const offset of [.226,.68]){
      cyl(rod,offset,0,0,.158,.074,C.gold,'x',20)
    }
    box(rod,.45,0,.136,.299,.035,.012,C.blue,0,false)
    beam(rod,[0,s*.169,0],[b,s*.117,0],.028,C.gold)
    cyl(rod,b-.201,0,0,.108,.128,C.navy,'x',16)

    // Offset the two wrists outboard. A small contact pad grips the
    // upper face so even an interior pair can be joined in place.
    cyl(rod,b,0,0,.148,.302,C.navy)
    cyl(jaw,0,0,.045,.105,.43,C.gold)
    cyl(jaw,0,0,.265,.115,.039,C.red)
    bolt(jaw,0,0,.291,.058)
    box(jaw,0,-.113,0,.167,.239,.258,C.blue,.025)
    box(jaw,-s*.052,-.213,0,.255,.092,.244,C.navy,.014)
    // Swivel about the pad itself so turning the shoe cannot drag the
    // piece sideways. An off-centre brass pin shows the shoe's angle.
    // The closest pair of pads can be only .17 apart on an 11-byte
    // token. Keep the swivel and the inside edge within that gap.
    cyl(jaw,-s*.13,-.267,0,.065,.058,C.brass,'y',18)
    box(shoe,s*.028,-.31,0,.153,.089,.199,C.red,.013)
    box(shoe,0,-.365,0,.094,.038,.109,C.brass,.006)
    box(shoe,0,-.395,0,.074,.022,.07,C.ink,.004)
    bolt(shoe,s*.028,-.307,.10,.027,'z',C.brass)
  }

  return function animateMerger({grip,wrists,height=wristClearance,hand=0,press=0,phase=0,bar:lift=0}){
    bar.position.y=-.09+lift
    pistons.scale.y=.22+lift
    const headX=Math.max(1.04,Math.min(3.45,(grip[0]+grip[1])*.5))
    root.position.set(headX-2.2,0,grip[2])
    carriage.position.x=headX-2.2
    rails.scale.z=1.55+grip[2]
    const elapsed=Math.max(0,phase-.615)
    pointer.rotation.z=1.04-2.16*press-.31*sin(58*elapsed)*exp(-14*elapsed)*(1-smooth(.8,.99,phase))
    // Each wrist follows the measured outer half of its own piece.
    for(const {s,arm,rod,jaw,shoe,slide,quill} of arms){
      const side=s===-1?0:1,wrist=wrists?.[side]
      const offset=wrist?wrist.z-grip[2]:0
      slide.position.z=offset
      quill.visible=offset>.035
      quill.scale.z=Math.max(.035,offset)
      shoe.rotation.y=wrist?.turn??0
      const wy=gripDatum+(wrist?wrist.height:hand&&s!==hand?wristClearance:height)
      const wx=grip[side]-headX+s*.13
      const dx=s*wx-sx,dy=wy-sy,reach=hypot(dx,dy)
      const along=(upperLength**2-lowerLength**2+reach**2)/(2*reach)
      const perpendicular=sqrt(Math.max(0,upperLength**2-along**2))
      const ex=(dx*along-dy*perpendicular)/reach
      const ey=(dy*along+dx*perpendicular)/reach
      arm.rotation.z=atan2(ey,s*ex)
      rod.position.set(s*(sx+ex),sy+ey,lowerZ)
      rod.rotation.z=atan2(dy-ey,s*(dx-ex))
      jaw.position.set(wx,wy,0)
    }
    return root.position
  }
}
