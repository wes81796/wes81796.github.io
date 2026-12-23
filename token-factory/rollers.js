// Twin engraved printing drums, a gear train and eight sprung bit indicators.
function buildRollers(K,root){
  const {C,group,box,cyl,torus,gear,beam,bolt,poly,print,travel,smooth}=K
  const tau=2*Math.PI
  const drums=[],lights=[]
  const axle=.895,idler=axle-.298,rest=2.19
  // Eight indication shutters lift from the rear gallery.
  box(root,0,-1.84,-1.6,3.35,.22,.71,C.navy,.039)
  for(const s of [-1,1]){
    box(root,1.27*s,.08,-1.59,.323,3.67,.433,C.blue,.055)
    for(const y of [-1.58,.34,1.59])box(root,1.27*s,y,-1.59,.431,.119,.537,C.gold,.018)
    bolt(root,1.27*s,1.73,-1.358,.071)
  }
  box(root,0,1.918,-1.59,3.052,.362,.535,C.navy,.043)
  box(root,0,2.087,-1.59,3.23,.095,.65,C.brass,.024)
  for(let i=0;i<8;i++){
    // Leave the activation lamp clear at the left end of the gallery.
    const x=(i-3.5)*.344+.091
    const item=group(root,x,rest,-1.57,true)
    const stem=group(root,x,2.129,-1.57,true)
    cyl(stem,0,.5,0,.057,1,C.steel,'y',12,false)
    box(item,0,.111,0,.294,.321,.237,C.ivory,.027)
    box(item,0,.286,0,.314,.059,.25,C.red,.01)
    cyl(item,0,.102,.133,.087,.029,C.navy,'z',16,false)
    lights.push({item,stem})
  }
  // A smaller shear rides two brass ways just beyond the printing drum.
  // Its back hinge swings like a paper trimmer. The slide adjusts once
  // per group, so each cut is directly above the edge of the kicker.
  const bed=group(root)
  const pivotY=.397, pivotZ=-1.123
  box(bed,1.609,-.326,-1.347,.586,.141,.289,C.navy,.024)
  box(bed,1.617,.082,-1.372,.264,.725,.155,C.blue,.022)
  box(bed,1.617,.045,-1.279,.182,.056,.032,C.brass,.009)
  bolt(bed,1.617,.28,-1.303,.052)
  for(const x of [1.613,2.214]){
    box(bed,x,.511,-1.383,.104,.447,.248,C.navy,.022)
    box(bed,x,.742,-1.383,.114,.052,.252,C.gold,.01)
    for(const h of [.393,.618])bolt(bed,x,h,-1.259,.032)
  }
  for(const h of [.393,.618])cyl(bed,1.914,h,-1.383,.048,.619,C.brass,'x',16)
  const shuttle=group(bed,1.851,0,0,true)
  box(shuttle,0,.51,-1.383,.169,.388,.196,C.blue,.025)
  for(const h of [.393,.618]){
    cyl(shuttle,0,h,-1.383,.077,.191,C.gold,'x',16)
    for(const s of [-1,1])cyl(shuttle,s*.098,h,-1.383,.061,.026,C.brass,'x',16)
  }
  box(shuttle,0,pivotY,-1.229,.169,.19,.232,C.navy,.025)
  const shear=group(shuttle,0,pivotY,pivotZ,true)
  cyl(shear,0,0,0,.137,.197,C.red,'x')
  cyl(shear,.107,0,0,.118,.04,C.gold,'x')
  bolt(shear,.127,0,0,.064,'x',C.brass)
  // Steel bevel below the heavy rib, with a brass nose at the far end.
  // The heel clears first on the return. The stock is stationary until
  // the full cutting edge is above the tile.
  const profile=group(shear)
  profile.rotation.y=-Math.PI*.5
  poly(profile,[[-.036,.075],[1.943,.075],[2.036,-.045],[1.91,-.142],[.252,-.142],[-.036,-.049]],0,.095,C.red,.012)
  box(shear,0,.088,.945,.117,.041,1.942,C.rose,.011)
  for(const side of [-1,1]){
    const cheek=group(shear)
    if(side<0)cheek.rotation.z=Math.PI
    box(cheek,.056,.013*side,.92,.013,.027,1.263,C.brass,0,false)
    for(const z of [.217,.691,1.149,1.611,1.885])bolt(cheek,.048,-.082*side,z,.029,'x')
  }
  cyl(shear,0,.047,1.969,.08,.163,C.brass,'x',16)
  bolt(shear,.082,.047,1.969,.04,'x',C.red)
  const razor=group(profile,0,0,0,true)
  poly(razor,[[.177,-.115],[1.918,-.115],[1.881,-.384],[.253,-.384]],-.007,.010,C.steel)
  for(const face of [-.013,-.001]){
    poly(razor,[[.241,-.334],[1.888,-.334],[1.881,-.384],[.253,-.384]],face,.002,C.paper,0,false)
    for(const z of [.36,.53,1.317]){
      poly(razor,[[z,-.321],[z+.061,-.321],[z+.258,-.15],[z+.197,-.15]],face,.002,C.paper,0,false)
    }
  }
  // The raised bit marks are on the actual pieces. Continuous dark
  // stock and fine gold selvedges tie them together until severed.
  const stock=group(bed,0,0,0,true)
  box(stock,.5,.158,0,1,.003,.957,C.navy,0,false)
  for(const s of [-1,1])box(stock,.5,.16,s*.406,1,.004,.031,C.brass,0,false)
  const radius=.7
  for(const s of [-1,1]){
    const x=.755*s
    // A narrow yoke carrying each axle, seated just outside the apron.
    for(const t of [-1,1]){
      box(root,x,-.48,t*1.302,.791,.143,.254,C.navy,.02)
      poly(root,[[x-.276,-.446],[x+.276,-.446],[x+.214,.92],[x-.214,.92]],t*1.304,.198,C.blue,.019)
      box(root,x,.035,t*1.304,.533,.087,.265,C.gold,.014)
      bolt(root,x,-.232,t*1.304+.1,.087)
      cyl(root,x,axle,t*1.305,.277,.262,C.gold)
    }
    const drum=group(root,x,axle,0,true)
    drums.push(drum)
    cyl(drum,0,0,0,radius,2.302,s===1?C.gold:C.steel,'z',48)
    for(const z of [-1.107,1.107]){
      cyl(drum,0,0,z,.731,.103,C.navy)
      torus(drum,0,0,z,.717,.021,C.brass)
    }
    for(let i=0;i<8;i++){
      const row=group(drum)
      row.rotation.z=i*tau/8
      if(s===-1){
        // Engraved registration bars.
        box(row,0,.695,0,.032,.014,2.093,C.blue,0,false)
        for(let j=0;j<7;j++)box(row,.122,.685,j*.246-.74,.143,.017,.057,C.blue,0,false).rotation.z=-.17
      }else{
        // Registration grooves only. The eight shutters and the
        // impressions on the strip carry the prompt's real bit values.
        box(row,0,.697,0,.026,.012,2.052,C.brass,0,false)
        for(const sign of [-1,1])for(let j=0;j<4;j++){
          const tick=box(row,.093,.691,sign*(.134+j*.256),.129,.015,.053,C.navy,0,false)
          tick.rotation.y=sign*.424
        }
      }
    }
    cyl(drum,0,0,0,.134,3.74,C.steel)
    // The drums advance in the same direction, each with its own idler.
    gear(drum,0,0,1.569,.595,.186,23,s===1?C.red:C.navy)
    cyl(drum,0,0,1.67,.473,.036,s===1?C.rose:C.blue)
    cyl(drum,0,0,1.697,.37,.029,C.ivory)
    for(let k=0;k<6;k++){
      const a=tau*k/6
      cyl(drum,.286*Math.cos(a),.286*Math.sin(a),1.718,.066,.016,C.ink,'z',16,false)
    }
    cyl(drum,0,0,1.742,.203,.132,C.gold)
    bolt(drum,0,0,1.807,.117,'z',C.navy)
  }
  const middle=group(root,0,idler,1.57,true)
  gear(middle,0,0,0,.232,.151,9,C.brass)
  box(root,0,idler,1.395,1.558,.17,.114,C.navy,.022)
  cyl(root,0,idler,1.482,.096,.323,C.steel)
  bolt(middle,0,0,.086,.074)
  // At either line of centres one tooth faces a gap. The two opposed
  // meshes share the same idler, so phase both from the axle angle.
  const contact=Math.atan2(idler-axle,.755)
  const middlePhase=(23+9)*contact/9
  const drivenPhase=-2*(23+9)*contact/23
  return (phase,cycle,bits,pulse=phase,feed=0,frame,rig)=>{
    const strip=rig?.ribbon
    stock.visible=!!strip&&strip.hi>strip.lo
    if(stock.visible){
      stock.position.x=strip.lo-plant.drum
      stock.scale.set(strip.hi-strip.lo,1,strip.depth)
    }
    // Rack across during the intake, then ease back to park once the
    // group leaves. All phases can be replayed in either direction.
    const g=frame?.station===1?frame.j.g:null
    const w=g&&!g.special?byteGauge(g):.5
    const at=frame?.time??0
    const slide=g&&g.work.pieces>1?smooth(-830,-86,at)*(1-smooth(frame.step.action,frame.step.action+317,at)):0
    shuttle.position.x=slide?1.851+slide*(byteEdge(w)-w-plant.drum-1.851):1.851
    const stroke=strip?.cut?pulse:0
    const down=smooth(.144,.364,stroke)-smooth(.409,.548,stroke)
    const recoil=smooth(.482,.561,stroke)-smooth(.561,.656,stroke)
    shear.rotation.x=-.969*(1-down)-.062*recoil
    razor.scale.z=Math.min(1,w*7)

    const t=cycle+travel(phase)
    const angle=(2.2*t+1.45*feed)/radius
    drums[0].rotation.z=angle
    drums[1].rotation.z=angle+drivenPhase
    middle.rotation.z=-23/9*angle+middlePhase
    lights.forEach(({item,stem},i)=>{
      const on=bits>>(7-i)&1
      const start=i*.006
      const rise=bits==null?0:(.111+on*.299)*(smooth(0,.145+start,pulse)-smooth(.82+start,.995,pulse))
      item.position.y=rest+rise
      stem.scale.y=item.position.y-stem.position.y-.042
    })
  }
}
