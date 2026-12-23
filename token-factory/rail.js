// A traveling display for the guided tour. Distances use the same units as
// the belt. Only the printing is HTML, mapped to the glass by the camera.
function buildRailDisplay(K,parent){
  const {T,C,box,poly,cyl,torus,bolt,group,tube,smooth,clamp}=K
  const V=T.Vector3, pi=Math.PI, mix=(a,b,u)=>a+(b-a)*u
  const root=group(parent,0,0,0,true)
  const rig=group(root,0,0,0,true)
  const page=document.body
  const railY=.53,railZ=-4.187,from=cutBed.left-7.87,to=28.85
  const rail=group(root,(from+to)*.5,railY,railZ)
  const length=to-from
  // Two polished ways on a slotted beam. The carriage rolls on the top
  // way and the lower pair of rollers keeps it captive on the return.
  box(rail,0,0,0,length,.44,.32,C.navy,.024)
  box(rail,0,0,.17,length,.165,.035,C.ink)
  for(const s of [-1,1]){
    cyl(rail,0,s*.227,.093,.061,length,C.steel,'x',14)
    box(rail,0,s*.15,.179,length,.037,.043,C.brass,0,false)
    const stop=group(rail,s*(length/2-.055),0,0)
    box(stop,0,0,0,.16,.73,.54,C.blue,.025)
    box(stop,-s*.122,0,.084,.104,.56,.3,C.red,.018)
    for(const h of [-.225,.225])bolt(stop,0,h,.27,.042)
  }
  const ticks=Math.floor(length*5)-2
  for(let i=-ticks;i<=ticks;i++){
    const major=i%5===0
    box(rail,i*.1,.057-(major?.027:0),.192,major?.016:.01,major?.11:.055,.01,major?C.brass:C.slate,0,false)
  }
  for(let i=0;i<=10;i++){
    const x=from+.7+i*(length-1.4)/10
    const post=group(root,x,0,railZ-.22)
    box(post,0,-1.81,0,1,.27,.9,C.navy,.036)
    box(post,0,-1.63,0,.67,.12,.57,C.gold,.019)
    box(post,0,(railY-1.67)*.5,0,.357,railY+1.67,.36,C.blue,.028)
    box(post,0,-.58,.186,.14,1.71,.032,C.navy,.009)
    for(const s of [-1,1]){
      box(post,s*.21,railY-.63,0,.144,1.03,.24,C.navy,.017).rotation.z=-s*.48
      bolt(post,s*.36,-1.67,.3,.054,'y')
    }
    box(post,0,railY-.34,.037,1.06,.17,.47,C.blue,.024)
    for(const h of [-1.27,-.2])bolt(post,0,h,.219,.055)
  }
  const car=group(rig,0,railY,railZ,true),wheels=[]
  box(car,0,0,.28,1.16,.554,.164,C.navy,.036)
  box(car,0,.02,.374,.906,.31,.07,C.blue,.023)
  for(const s of [-1,1]){
    box(car,s*.409,.016,.396,.119,.77,.089,C.red,.017)
    for(const sign of [-1,1]){
      const bearing=group(car,s*.409,sign*.462,.266,true)
      cyl(bearing,0,0,0,.174,.35,C.ink)
      cyl(bearing,0,0,.194,.154,.068,C.gold)
      cyl(bearing,0,0,.24,.115,.045,C.brass)
      bolt(bearing,0,0,.269,.067,'z',C.navy)
      box(bearing,0,0,.328,.087,.019,.01,C.steel,0,false)
      wheels.push([bearing,sign])
    }
  }
  box(car,0,.095,.441,.568,.575,.22,C.blue,.037)
  const boss=(obj,r,red=false)=>{
    cyl(obj,0,0,0,r,.37,C.navy,'z',32)
    cyl(obj,0,0,.198,r*.91,.086,red?C.red:C.gold)
    torus(obj,0,0,.255,r*.725,r*.067,red?C.brass:C.navy)
    cyl(obj,0,0,.259,r*.53,.072,C.ink)
    bolt(obj,0,0,.303,r*.345)
    for(let i=0;i<4;i++){
      const a=(i+.5)*pi/2
      cyl(obj,r*.71*Math.cos(a),r*.71*Math.sin(a),.26,r*.068,.045,C.steel,'z',8,false)
    }
  }
  const base=group(car,0,.22,.614,true)
  boss(base,.321,true)
  const riser=group(car,0,.22,.614,true)
  for(const sign of [-1,1])cyl(riser,sign*.119,.5,0,.067,1,C.steel,'y',12)
  box(riser,0,.5,-.08,.32,1,.092,C.navy)
  box(riser,0,.5,.016,.046,1,.029,C.gold,0,false)

  // Each link has a fixed cast body and a piston with a sliding piston rod.
  // Local Y follows the line between pin centers.
  function link(lower){
    const arm=group(rig,0,0,0,true),piston=group(arm,0,0,0,true)
    const paint=lower?C.blue:C.navy
    poly(arm,[[-.185,0],[.185,0],[.157,.76],[.122,1.02],[-.122,1.02],[-.157,.76]],0,.254,paint,.018)
    box(arm,0,.578,.134,.14,.643,.036,lower?C.navy:C.blue,.013)
    box(arm,0,.566,.16,.053,.425,.025,C.brass,.007,false)
    for(const h of [.302,.853])bolt(arm,0,h,.155,.037)
    box(arm,0,1.004,0,.365,.145,.321,C.gold,.018)
    box(arm,0,1.083,0,.31,.057,.285,C.navy,.01)
    for(const sign of [-1,1]){
      cyl(piston,sign*.071,.5,0,.057,1,C.steel,'y',14)
      cyl(arm,sign*.236,.515,0,.042,.74,C.gold,'y',12)
    }
    const cuff=group(arm,0,0,0,true)
    box(cuff,0,-.155,0,.299,.302,.288,paint,.019)
    box(cuff,0,-.289,0,.309,.084,.292,C.red,.013)
    // The red service loop and the pair of fairleads ride the fixed casting.
    tube(arm,[[-.141,.197,-.118],[-.283,.353,-.118],[-.333,.538,-.103],
      [-.324,.747,-.09],[-.261,.944,-.06],[-.135,1,-.043]],.033,C.red)
    const axis=new V(0,1,0),direction=new V()
    // Swing from the cast's local Y axis, then roll the service loop
    // explicitly. A camera-facing cross product flips the link when
    // the sleeve points straight at the viewer during retraction.
    return (start,end,roll)=>{
      direction.subVectors(end,start)
      const size=direction.length()
      arm.position.copy(start)
      arm.quaternion.setFromUnitVectors(axis,direction.normalize())
      arm.rotateY(roll)
      cuff.position.y=size
      piston.position.y=1.047
      piston.scale.y=Math.max(.01,size-1.139)
    }
  }
  const upper=link(true),lower=link(false)
  const elbow=group(rig,0,0,0,true),wrist=group(rig,0,0,0,true)
  boss(elbow,.302,true);boss(wrist,.218)

  // The display hangs from the wrist on its right edge. The paper-colored
  // phosphor is a real face in the depth buffer, bounded by two brass lips.
  const panel=group(rig,0,0,0,true)
  const W=4.6,H=4.12,glassW=W-.405,glassH=H-.494,glassY=.031
  function shell(w,h,z,d,cut,c,y=0){
    const a=w/2,b=h/2
    const outline=[[-a+cut,b],[a-cut,b],[a,b-cut],[a,-b+cut],[a-cut,-b],[-a+cut,-b],[-a,-b+cut],[-a,b-cut]]
    const plate=poly(panel,outline,z,d,c,.016)
    plate.position.y=y
    return plate
  }
  shell(W-.28,H-.32,-.258,.26,.178,C.navy)
  shell(W-.095,H-.08,-.119,.165,.14,C.gold)
  shell(W,H,.015,.218,.14,C.navy)
  shell(W-.18,H-.19,.125,.062,.106,C.blue)
  shell(W-.277,H-.323,.162,.044,.077,C.brass,glassY)
  shell(glassW+.046,glassH+.039,.185,.035,.061,C.ink,glassY)
  const faceZ=.208
  const glass=new T.Mesh(new T.PlaneGeometry(glassW,glassH),new T.MeshBasicMaterial({color:0xfff9ea}))
  glass.position.set(0,glassY,faceZ)
  panel.add(glass)
  const sleeping=group(panel,0,0,0,true)
  K.print(sleeping,'TD',0,.257,.219,2.03,1.21,C.red,'z','italic 100px Georgia')
  K.print(sleeping,'T O K E N I Z E R',0,-.64,.219,2.45,.25,C.ink,'z','bold 92px Menlo')
  for(const side of [-1,1]){
    for(const h of [-1,1]){
      const x=side*(W/2-.108),y=h*(H/2-.194)
      cyl(panel,x,y,.165,.072,.084,C.ink,'z',16,false)
      cyl(panel,x,y,.213,.051,.022,C.brass,'z',16,false)
      box(panel,x,y,.231,.081,.014,.011,C.ink,0,false).rotation.z=side*h*.63
    }
    for(let n=0;n<3;n++)box(panel,side*(W/2+.013),-.6+n*.213,-.076,.076,.133,.196,C.gold,.012)
    box(panel,side*1.22,-H*.5-.016,-.037,.465,.122,.217,C.ink,.017)
    box(panel,side*1.22,-H*.5-.05,-.021,.334,.11,.24,C.red,.012)
  }
  // A ribbed speaker, a run light and two knurled brass thumbwheels.
  for(let k=-6;k<=6;k++)box(panel,k*.089,-1.925,.165,.037,.095,.025,C.ink,.006,false)
  for(const x of [1.49,1.839]){
    cyl(panel,x,-1.924,.167,.115,.08,C.ink)
    cyl(panel,x,-1.924,.244,.087,.118,C.gold)
    cyl(panel,x,-1.924,.31,.073,.026,C.brass)
    box(panel,x,-1.924,.326,.028,.116,.01,C.red,0,false).rotation.z=x>1.7?-.493:.34
  }
  cyl(panel,-1.832,-1.92,.178,.089,.058,C.ink)
  cyl(panel,-1.832,-1.92,.218,.066,.03,C.red)
  cyl(panel,-1.845,-1.901,.235,.021,.007,C.rose,'z',12,false)
  // A brass index on the lower lip slides between four detents.
  box(panel,-1.247,-1.923,.18,.836,.069,.017,C.ink,0,false)
  for(let i=0;i<4;i++)cyl(panel,-1.571+i*.218,-1.923,.198,.033,.012,C.slate,'z',12,false)
  const index=group(panel,-1.571,-1.923,.218,true)
  box(index,0,0,0,.133,.129,.05,C.brass,.013)
  box(index,0,0,.028,.024,.089,.01,C.red,0,false)
  // The cuff swings past the brass lip on retraction. Seat the pin
  // outboard of the lip and extend the bracket to support it.
  const pinOffset=.338
  box(panel,W/2+(pinOffset-.137)/2,0,-.109,pinOffset+.22,.374,.307,C.blue,.038)
  box(panel,W/2+pinOffset-.098,0,-.103,.103,.406,.326,C.brass,.01)
  for(let i=0;i<7;i++)box(panel,-.72+i*.24,.36,-.396,.10,1.075,.035,C.ink,.014,false)
  // world-space anchor points for the printable area of the screen
  const bezel=group(panel,-glassW/2,glassY+glassH/2,faceZ)
  const hitch=group(panel,W*.5+pinOffset,0,-.098)
  const A=new V(),B=new V(),E=new V(),AB=new V(),bend=new V()
  const side=new V(),up=new V(),front=new V(),delta=new V()
  const screenPoint=new V(),rim=new V(),pin=new V()
  const desk={x:.224,y:.474},phone={x:.438,y:.256}
  // Push in on the moving monitor without moving its wrist or changing
  // the station the camera is following. This also works between stops.
  function inspect(camera,mobile,amount){
    const {x,y}=mobile?phone:desk
    const width=camera.right-camera.left,height=camera.top-camera.bottom
    const close=mobile?.16:mix(.31,.49,1-smooth(435,680,layout.h))
    const scale=1/(1+close*amount)
    camera.left+=width*(x-mix(x,mobile?.5:.325,amount)*scale)
    camera.top-=height*(y-mix(y,mobile?.313:.49,amount)*scale)
    camera.right=camera.left+width*scale
    camera.bottom=camera.top-height*scale
  }
  const layout={}
  function size(w,h,mobile){
    if(layout.w===w&&layout.h===h&&layout.mobile===mobile)return
    // The four stations share the same piece of glass. Lay out the type
    // once per viewport. Zoom and foreshortening only affect projection.
    const width=mobile?Math.min(.765*w,.425*h):Math.min(.368*w,.618*h)
    const height=mobile?Math.min(.324*h,width*.84):Math.min(width*.938,h*.599)
    const sw=mobile?365:448,sh=sw*(height*glassH/H)/(width*glassW/W)
    Object.assign(layout,{w,h,mobile,width:width/w,height:height/w,sw,sh})
    page.style.setProperty('--fw',sw+'px')
    page.style.setProperty('--fh',sh+'px')
  }
  const route=[
    // X limits, crown height, front and optional rear extent of each keep-out volume.
    // The gaps between uprights still have a moving gate or paper in them.
    [cutBed.tail,cutBed.left,1.5,1.3,-1.3],
    [cutBed.left-1.03,cutBed.right+1.15,4.36,1.24,-2.17],[cutBed.right,cutBed.spindle+1.13,3.37,1.25,-1.26],[cutBed.spindle+1.13,.65,1.45,1.94],
    [.54,3.87,2.97,1.87],[3.86,10.9,1.45,1.94],
    [10.8,15.84,3.25,2.1,-3.10],[14.45,20.55,1.45,1.94],
    [20.18,23.83,5.06,1.93],[23.75,28.8,1.15,1.31]
  ]
  // Start rising before the leading edge reaches a casting. Run the
  // same envelope in reverse when following an earlier word or seeking.
  function approach(lo,hi,first,last){
    return smooth(first-1.95,first-.16,hi)*(1-smooth(last+.16,last+1.95,lo))
  }
  const axes=[new V(),new V(),new V()]
  function clearPanel(){
    // Lift along the orthographic sightline, which leaves the type in
    // register. At low angles we pass in front of the housing; from
    // overhead the monitor rises above it. Check the whole tilted bezel.
    const scale=panel.scale
    const X=axes[0].set(1,0,0).applyQuaternion(panel.quaternion).multiplyScalar((W/2+.24)*scale.x)
    const Y=axes[1].set(0,1,0).applyQuaternion(panel.quaternion).multiplyScalar((H/2+.15)*scale.y)
    const Z=axes[2].set(0,0,.425).applyQuaternion(panel.quaternion)
    const p=panel.position
    const span=Math.abs(X.x)+Math.abs(Y.x)+Math.abs(Z.x)
    const floor=p.y-Math.abs(X.y)-Math.abs(Y.y)-Math.abs(Z.y)
    const rear=p.z-Math.abs(X.z)-Math.abs(Y.z)-Math.abs(Z.z)
    const support=v=>v.y*front.y+v.z*front.z
    const face=support(p)-Math.abs(support(X))-Math.abs(support(Y))-Math.abs(support(Z))
    const slope=front.y**2+front.z**2
    let advance=0
    for(const [lo,hi,h,z] of route){
      const d=Math.min((h+.46-floor)/front.y,(z+.46-rear)/front.z,
        ((h+.46)*front.y+(z+.46)*front.z-face)/slope)
      if(d<=0)continue
      const tip=p.x+front.x*d
      advance=Math.max(advance,d*approach(Math.min(tip,p.x)-span,Math.max(tip,p.x)+span,lo,hi))
    }
    p.addScaledVector(front,advance)
  }
  function aim(v,mobile,travel){
    const {w,h,width,height}=layout
    const breadth=layout.breadth=Math.max(6.87,7.19*w/h)/v.zoom
    const {x,y}=mobile?phone:desk
    const {a,e,pan}=v,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e)
    const press=smooth(21.8,24.7,pan)
    const z=mobile?-2.64:-.52+1.45*smooth(plant.knife+.01,plant.knife+5.2,pan)
    const px=(x-.5-v.dx-(mobile?.006:.012)*travel)*breadth
    const py=(.5+v.dy-y+.014*Math.abs(travel)+.009*press)*breadth*h/w
    const wx=(px+sa*z)/ca
    const wy=(py+se*(sa*wx+ca*z))/ce
    screenPoint.set(pan+wx,v.up+wy,z)
    side.set(ca,0,-sa)
    up.set(-sa*se,ce,-ca*se)
    front.set(sa*ce,se,ca*ce)
    panel.scale.set(width*breadth/W,height*breadth/H,1)
  }
  function draw(view,portrait,clock,opening,still,drift,hit,travel=0,shot=null,park=0,bridgeLift=0){
    // Leave the winder's silhouette clear during the opening close-up.
    // The display rolls back to its stop as the camera overtakes it.
    rig.position.x=(portrait?3.36:9.44)*park
    const station=shot?.station??0
    rig.userData.station=station
    const clicked=still||!station?1:smooth(0,275,shot.since)
    index.position.x=-1.571+.218*(station-1+clicked)
    aim(view,portrait,travel)
    const {a,e,pan}=view
    const intro=opening?0:still?1:smooth(0,1240,clock)
    const latch=opening||still?0:Math.sin((clock-880)*.0095)*smooth(880,1120,clock)*(1-smooth(1050,2080,clock))
    const u=intro+.042*latch
    const lift=still?0:Math.sin(u*pi)
    const start=portrait?plant.knife-.88:from+.88
    const {breadth,w,h}=layout
    const offset=portrait
      ? ((.338-view.dx)*breadth+Math.sin(a)*(railZ+base.position.z))/Math.cos(a)
      : -1.41-.77*(1-smooth(plant.knife+.05,plant.knife+2.38,pan))
    // Stay to the left of the merger slide in the guided view. The screen
    // carriage can wait at this rail stop while the two hands move past.
    const atKnife=portrait?0:1-smooth(cutBed.x+1.48,cutBed.right+1.41,pan)
    const beside=portrait?0:smooth(9.84,12.78,pan)*(1-smooth(14.4,17.03,pan))
    const atRolls=portrait?0:smooth(-1.8,2.62,pan)*(1-smooth(3.48,6.92,pan))
    const atPress=portrait?0:smooth(17.54,21.19,pan)*(1-smooth(22.60,26.28,pan))
    // Stop just short of each machine while it works. The carriage
    // leaves only as the screen starts its trip to the next station.
    let along=pan+offset+(portrait?.09:.23)*travel
    // Wait to the left of both standards until the screen lifts away.
    along-=Math.max(0,along-cutBed.left+2.15)*atKnife
    along-=Math.max(0,along-.07)*atRolls*(1-smooth(.72,.99,-travel))
    along-=Math.max(0,along-10.58)*beside
    along-=Math.max(0,along-18.42)*atPress
    const end=clamp(along,from+.865,to-.865)
    // Lift first, run the carriage home, then fold beside the input post.
    // A late retract must clear the press even as the camera pulls back.
    const shift=smooth(.15,.84,drift),fold=smooth(.68,1,drift)
    const carry=smooth(0,.22,drift)*(1-smooth(.73,1,drift))
    const x=mix(mix(start,end,u)+latch*.062,portrait?from+6.76:from+4.00,shift)
    const tip=still?0:1-smooth(158,1245,clock)
    const yaw=a+(portrait?-.072:.158)-tip*1.133+.028*latch-.126*travel
    const pitch=e-.078-tip*.397+.01*latch+.04*travel
    const twist=-.023+.017*latch+.15*lift-.009*hit+.034*travel
    panel.rotation.set(-pitch,yaw,twist,'YXZ')
    panel.position.copy(screenPoint)
    if(portrait){
      panel.position.x-=3.41*(1-u)
      panel.position.y-=1.88*(1-u)-.35*lift
      panel.position.z-=1.06*(1-u)
    }else{
      panel.position.x-=3.92*(1-u)
      panel.position.y+=.12*(1-u)+.59*lift
      panel.position.z-=(panel.scale.x*W*.5+1.83)*(1-u)
    }
    panel.position.y+=bridgeLift-.042*hit
    clearPanel()
    if(drift){
      const turn=smooth(.11,.86,drift)
      panel.position.x=mix(panel.position.x,portrait?from+2.75:from+.74,shift)
      panel.position.z=mix(panel.position.z,-3.46,turn)
      panel.scale.set(mix(panel.scale.x,1,turn),mix(panel.scale.y,.98,turn),1)
      panel.rotation.set(mix(-pitch,-.4,turn),mix(yaw,portrait?-.68:-.32,turn),mix(twist,0,turn),'YXZ')
      // The tray shot opens up the lens. Clear the raised cutter even
      // with the wide monitor before tucking the display onto the rail.
      const height=Math.max(6.15+2.7*smooth(-5,19,pan),
        4.82+panel.scale.y*H*.5*Math.cos(panel.rotation.x)+.44*Math.abs(Math.sin(panel.rotation.x)))
      panel.position.y=mix(panel.position.y,Math.max(height,panel.position.y),carry)
      panel.position.y=mix(panel.position.y,3.3,fold)
    }
    panel.updateMatrix()
    A.set(x,.75,railZ+.614)
    B.copy(hitch.position).applyMatrix4(panel.matrix)
    // The wrist rides a real pivot on the housing. The two sleeves
    // telescope to meet their respective pins, including in portrait.
    AB.subVectors(B,A)
    const span=AB.length()
    AB.normalize()
    bend.copy(portrait?side:up)
    bend.addScaledVector(AB,-bend.dot(AB)).normalize()
    const arch=portrait?Math.min(.53,.11*span):Math.min(1.72,Math.sqrt(Math.max(1,2.45**2-(span*.5)**2)))
    E.lerpVectors(A,B,.5).addScaledVector(bend,arch)
    E.addScaledVector(front,.125)
    const over=smooth(cutBed.x+.81,cutBed.x+1.57,pan)*u
    delta.copy(E);delta.x-=pan;delta.y-=view.up
    const ex=.5+view.dx+delta.dot(side)/breadth
    const ey=.5+view.dy-delta.dot(up)*w/(breadth*h)
    const tuck=Math.max(beside,.83*atRolls,.35*atPress)
    const safeX=portrait?clamp(ex,.89,.922):clamp(ex,.477-.046*tuck,.528-.082*tuck)
    E.addScaledVector(side,(safeX-ex)*breadth*(portrait?u:over))
    if(!portrait){
      // Hold a distinct bend in projection, even at the low press angle.
      const lift=Math.max(0,1.06-delta.subVectors(E,B).dot(up))
      E.addScaledVector(up,Math.min(lift,(ey-.166)*breadth*h/w)*over)
    }

    // As the shoulder lifts out of the cutter, swing the elbow
    // behind the upright so the two pins stay visibly separate.
    if(!portrait){
      const pass=smooth(plant.knife,plant.knife+.24,pan)*(1-smooth(plant.knife+.4,plant.knife+.99,pan))*(1-shift)
      A.x+=.86*pass
      E.z-=.93*pass
    }
    car.position.x=A.x
    for(const [roller,sign] of wheels)roller.rotation.z=sign*(A.x+rig.position.x-start)/.174
    // Include both links in the sweep. The tall press starts lifting
    // the shoulder even while the display is over the last table.
    const left=Math.min(A.x,B.x,E.x)-.41,right=Math.max(A.x,B.x,E.x)+.41
    let crown=.75
    for(const [lo,hi,height] of route){
      const overlap=approach(left,right,lo,hi)
      crown=Math.max(crown,mix(.75,height+.49,overlap))
    }
    const above=portrait?0:over*(1-smooth(.72,.85,drift))
    // Fold the elbow back toward the carriage before the return run.
    // Lower it last so the two cast sleeves never cross in the dock.
    const cradle=smooth(.015,.24,drift)
    // Hold a single safe height on the fast return instead of bobbing
    // at each intermediate machine as the carriage passes it.
    crown=mix(crown,4.91+.64*smooth(17,20,pan),cradle)
    A.y=mix(A.y,crown,above)
    if(portrait){
      // On a phone keep the elbow tucked behind the machines. Lead
      // the opening hinge to the right to make room for the glass.
      E.x+=1.9*(1-u)+.05
      E.z=clamp(E.z,-3.62,-3.48)
      E.y=Math.max(E.y,(crown-.12)*(1-fold))
      delta.copy(E);delta.x-=pan;delta.y-=view.up
      E.x-=Math.max(0,.5+view.dx+delta.dot(side)/breadth-.926)*breadth/side.x
      // The phone sightline is almost parallel to the forearm on the
      // way past the flywheel. Lower the elbow behind the press first.
      const gap=delta.subVectors(B,E).dot(up)
      const cross=approach(Math.min(B.x,E.x)-.44,Math.max(B.x,E.x)+.44,20.22,23.82)
      const bySlide=approach(Math.min(B.x,E.x)-.44,Math.max(B.x,E.x)+.44,10.83,15.57)
      const floor=Math.max(2.42,Math.max(3.47*bySlide,5.43*cross)*(1-fold))
      E.y=Math.max(floor,E.y-Math.max(0,1.12-gap)*u/up.y)
    }else{
      const aimHeight=crown+.265
      E.addScaledVector(front,above*Math.max(0,aimHeight-E.y)/front.y)
      // Keep the wrist in front of the elbow even when the camera
      // closes in on one coin. Moving along the view ray keeps the
      // lettering still, with room for the lower sleeve to collapse.
      const depth=E.z-B.z+1.68
      if(depth>0){
        const amount=above*(1-cradle)*depth/front.z
        B.addScaledVector(front,amount)
        panel.position.addScaledVector(front,amount)
        panel.updateMatrix()
      }
    }
    // Keep the shoulder in frame when the upper link can pass behind
    // the machinery. Intersect its run with the rear of each casting,
    // and start lifting before it reaches the back edge.
    if(!portrait&&above>0){
      const maxY=view.up+((.5+view.dy-.137)*breadth*h/w+Math.sin(a)*(A.x-pan)*Math.sin(e)
        +Math.cos(a)*A.z*Math.sin(e))/Math.cos(e)
      let need=.75
      for(const [lo,hi,height,,rear=-2.17] of route){
        const at=clamp((rear-.47-A.z)/Math.max(.001,E.z-A.z))
        const ax=mix(A.x,E.x,at)
        const influence=approach(Math.min(ax,E.x)-.41,Math.max(ax,E.x)+.41,lo,hi)
        // Solve for the lowest safe height at the shoulder given
        // the elbow's altitude where the bar crosses the back plane.
        const lift=height+.48-(E.y-height-.48)*at/Math.max(.01,1-at)
        need=Math.max(need,mix(.75,lift,influence))
      }
      // Don't let a foreshortened link disappear into the two bosses.
      // Extend the riser only where there is headroom in the camera.
      const gap=delta.subVectors(A,E).dot(up)
      const reach=Math.hypot(A.z-E.z,A.x-E.x)
      const limit=E.y-Math.sqrt(Math.max(0,1.75**2-reach**2))
      const high=Math.min(maxY,limit,A.y+Math.max(0,1.15-gap)/up.y)
      const rise=smooth(plant.knife+.24,plant.knife+1.04,pan)*u
      const low=Math.min(A.y,Math.max(maxY,need))
      A.y=mix(mix(low,Math.max(low,high),rise),A.y,cradle)
    }
    if(cradle){
      const reach=portrait?.43+.9*(1-u)*(1-shift):1.84
      const high=Math.max(A.y+2.27,B.y-1.97+.36*(1-over))
      E.x=mix(E.x,x+mix(reach,portrait?.07:1.09,fold),cradle)
      E.y=mix(E.y,mix(high,portrait?2.48:2.37,smooth(.78,1,drift)),cradle)
      E.z=mix(E.z,-3.46,cradle)
    }
    // The long upper rail extends past the moving head. Keep the
    // elbow on its outside until the turn is high enough to clear it.
    if(!portrait){
      E.x+=(.96*(1-u)+.59*lift)*(1-cradle)
      const begin=cutBed.left-1.03,finish=cutBed.right+1.15
      const span=approach(Math.min(E.x,B.x)-.41,Math.max(E.x,B.x)+.41,begin,finish)
      E.y+=span*Math.max(0,4.92-E.y)
      E.z-=span*Math.max(0,E.z+2.81)
      const gap=Math.hypot(E.x-A.x,E.z-A.z)
      A.y-=(1-smooth(-6,-3,pan))*Math.max(0,A.y-Math.max(.75,E.y-Math.sqrt(Math.max(0,1.76**2-gap**2))))
    }
    E.y+=.62*bridgeLift
    // A long seek can move the raised wrist sideways into the next
    // station's silhouette. Recheck the tilted case at its new depth.
    if(!drift){
      clearPanel()
      panel.updateMatrix()
      B.copy(hitch.position).applyMatrix4(panel.matrix)
    }
    // Leave a span of exposed rod between the fixed housing and cuff.
    // On small screens the elbow can tuck behind the panel on the
    // return trip. Open the hinge along the sightline in that case.
    const close=E.distanceTo(B)
    if(close<1.72){
      delta.subVectors(B,E)
      const depth=delta.dot(front)
      const move=Math.sqrt(depth*depth+1.72**2-close**2)-depth
      B.addScaledVector(front,move)
      panel.position.addScaledVector(front,move)
      panel.updateMatrix()
    }
    base.position.y=A.y-railY
    riser.scale.y=Math.max(.001,A.y-.75)
    riser.visible=A.y>.751
    const spread=u*(1-cradle)
    upper(A,E,portrait?0:2.49*smooth(plant.knife,plant.knife+2.2,pan)*spread)
    // Roll the hose to the outside of the folding elbow on the
    // desktop return. The upright phone fold clears it on the inside.
    lower(E,B,mix(portrait?.5:1.63,portrait?.32:2.31,spread))
    elbow.position.copy(E);wrist.position.copy(B)
    elbow.rotation.set(-e*.8,a*.72,0,'YXZ')
    wrist.quaternion.copy(panel.quaternion)
    base.rotation.set(-e*.48,a*.52,0,'YXZ')
    sleeping.visible=opening||drift>.68
    panel.updateMatrixWorld(true)
  }
  // Under the orthographic camera the three projected corners define the
  // exact affine transform of the fourth, including yaw, pitch and recoil.
  function project(camera,w,h){
    const {sw,sh}=layout
    const point=(out,x,y)=>{
      out.set(x,y,0).applyMatrix4(bezel.matrixWorld).project(camera)
      out.x=(1+out.x)*w*.5
      out.y=(1-out.y)*h*.5
    }
    point(rim,0,0);point(pin,glassW,0)
    const a=(pin.x-rim.x)/sw,b=(pin.y-rim.y)/sw
    point(pin,0,-glassH)
    const c=(pin.x-rim.x)/sh,d=(pin.y-rim.y)/sh
    page.style.setProperty('--face','matrix('+[a,b,c,d,rim.x,rim.y].join(',')+')')
  }
  return {size,draw,project,inspect}
}
