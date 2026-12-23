// A crank press. The connecting rod stays the same length throughout the
// stroke. Ram height is the lower intersection of that rod and the slide.
function buildPress(K,root){
  const {C,group,box,poly,cyl,bolt,tube,torus,gear,wheel,ball}=K
  const TAU=Math.PI*2
  const fly=group(root,0,3.58,1.04,true)
  // Carry the connecting rod on the outboard ends of both journals.
  // At top dead centre it passes across the face of the flywheel nut.
  const link=group(root,0,0,1.625,true)
  const ram=group(root,0,0,0,true)
  const gearZ=.665,pinionX=-1.274,pinionY=2.896
  const pinion=group(root,pinionX,pinionY,gearZ,true)
  const meshAngle=Math.atan2(pinionY-3.58,pinionX)
  const pinionPhase=(47*meshAngle+14*Math.PI)/15
  // Deep cast C-frame and broad stepped plinth.
  box(root,0,-1.835,-1.72,3.22,.23,.81,C.navy,.05)
  box(root,0,-1.665,-1.72,2.78,.16,.748,C.gold,.036)
  poly(root,[[-1.27,-1.61],[1.27,-1.61],[.97,-.49],[.97,3.59],[.82,4.05],[.58,4.32],[-.58,4.32],[-.91,3.92],[-.97,3.59],[-.97,-.49]],-1.72,.68,C.blue,.05)
  for(const side of [-1,1]){
    const g=group(root,side*.905,0,0)
    box(g,0,1.39,-1.72,.22,4.43,.84,C.navy,.045)
    box(g,0,1.14,-1.278,.094,3.58,.044,C.brass)
    bolt(g,side*.42,-1.72,-1.74,.087,'y')
    tube(root,[[side*1.1,-1.37,-1.76],[side*1.17,.3,-1.76],[side*1.17,2.7,-1.76],[side*1.08,3.22,-1.69],[side*.79,3.44,-1.32],[side*.58,3.44,.36]],.063,C.gold)
    for(const y of [-.45,1.42,2.54])cyl(root,side*1.17,y,-1.76,.093,.12,C.navy,'y',18)
  }
  box(root,0,3.39,-.68,1.65,1.19,2.37,C.navy,.095)
  box(root,0,3.39,-.78,1.76,.75,1.26,C.ivory,.052)
  box(root,0,4.025,-.77,1.65,.14,1.68,C.gold,.04)
  box(root,0,2.72,-.51,1.43,.92,1.65,C.blue,.087)
  // Countershaft, rear gear train, bearing housings.
  // Both gears run in the gap between the crown and the flywheel.
  cyl(root,0,3.58,.372,.49,.332,C.gold)
  cyl(root,0,3.58,.738,.289,.665,C.steel)
  const rear=group(root,0,3.58,gearZ,true)
  gear(rear,0,0,0,.99,.23,32,C.gold)
  gear(pinion,0,0,0,.473,.23,15,C.brass)
  box(root,-1.026,pinionY,.291,.838,.367,.338,C.blue,.056)
  cyl(root,pinionX,pinionY,.483,.179,.102,C.gold)
  cyl(root,pinionX,pinionY,.646,.095,.357,C.navy)
  cyl(root,pinionX,pinionY,.822,.115,.068,C.red)
  bolt(root,pinionX,pinionY,.856,.068)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    cyl(pinion,.295*Math.sin(a),.295*Math.cos(a),.119,.071,.013,C.ink,'z',14,false)
  }
  // The large oxblood flywheel and its eccentrically mounted weight.
  wheel(fly,0,0,0,1.313,.356,7,C.red)
  torus(fly,0,0,.181,1.241,.027,C.brass)
  torus(fly,0,0,.174,1.095,.018,C.rose)
  torus(fly,0,0,-.181,1.241,.027,C.gold)
  for(let i=0;i<7;i++){
    const spoke=group(fly);spoke.rotation.z=i*TAU/7
    bolt(spoke,1.165,0,.181,.053,'z',C.brass)
    box(spoke,.665,0,.128,.63,.034,.021,C.rose,0,false)
  }
  cyl(fly,0,0,.197,.32,.145,C.brass)
  cyl(fly,0,0,.269,.235,.074,C.navy)
  bolt(fly,0,0,.308,.129)
  poly(fly,[[-.18,0],[-.154,-.655],[.154,-.655],[.18,0]],.192,.126,C.gold,.028)
  // A small mechanical oiler on the crown.
  cyl(root,-.53,4.19,-.81,.121,.29,C.navy,'y')
  cyl(root,-.53,4.41,-.81,.204,.308,C.brass,'y')
  for(const y of [4.27,4.56])cyl(root,-.53,y,-.81,.236,.066,C.gold,'y')
  ball(root,-.53,4.605,-.81,.069,C.red)
  const L=rodLength,r=stampRadius
  // Connecting rod, wrist pin and fork.
  poly(link,[[-.128,0],[-.078,-.44],[-.078,-1.54],[-.136,-L],[.136,-L],[.078,-1.54],[.078,-.44],[.128,0]],0,.166,C.ivory,.03)
  box(link,0,-1,.085,.052,1.55,.02,C.gold,0,false)
  for(const y of [0,-L]){
    cyl(link,0,y,0,.226,.203,C.navy)
    cyl(link,0,y,.117,.169,.07,C.brass)
    bolt(link,0,y,.155,.084,'z',C.red)
  }
  cyl(fly,0,-r,.393,.18,.343,C.steel)
  // The crank carries the yoke. The floating die beneath it stops at
  // the blank while the last part of the stroke loads the two springs.
  const baseX=root.position.x
  const foot=group(root,0,0,0,true)
  const springs=[]
  for(const s of [-1,1]){
    const x=s*.735
    cyl(root,x,2.667,0,.161,.776,C.navy,'y')
    for(const y of [2.326,2.578])cyl(root,x,y,0,.19,.12,C.brass,'y')
    cyl(ram,x,1.49,0,.092,1.71,C.steel,'y')
    cyl(ram,x,.732,0,.182,.138,C.red,'y')
    cyl(foot,x,.549,0,.071,.467,C.navy,'y')
    cyl(foot,x,.367,0,.162,.073,C.gold,'y')
    const coil=group(foot,x,.392,0,true)
    const path=[]
    for(let i=0;i<=52;i++){
      const a=i*Math.PI/8
      path.push([.136*Math.cos(a),i/52*.4,.136*Math.sin(a)])
    }
    tube(coil,path,.025,C.brass)
    springs.push(coil)
  }
  box(ram,0,.752,0,1.54,.157,.29,C.blue,.029)
  cyl(root,0,2.933,0,.516,1.144,C.navy,'y')
  cyl(root,0,2.43,0,.561,.201,C.brass,'y')
  cyl(ram,0,1.36,0,.347,1.647,C.steel,'y')
  cyl(ram,0,.774,0,.415,.243,C.gold,'y')
  // Drop the narrow part of the yoke under the rim. The journal only
  // rises to the pin centre once it has cleared the front of the wheel.
  cyl(ram,0,.746,.766,.101,1.532,C.navy)
  box(ram,0,.746,.755,.36,.224,1.44,C.blue,.042)
  cyl(ram,0,.805,1.466,.192,.19,C.gold)
  cyl(foot,0,.417,0,.52,.41,C.red,'y')
  cyl(foot,0,.244,0,.901,.19,C.red,'y',48)
  cyl(foot,0,.15,0,.914,.057,C.brass,'y',48)
  cyl(foot,0,.077,0,.767,.104,C.navy,'y',48)
  cyl(foot,0,.018,0,.565,.036,C.ink,'y',48)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    bolt(foot,.758*Math.cos(a),.343,.758*Math.sin(a),.052,'y')
  }
  const digits=buildDieWheels(K,foot)
  const valves=buildPressValves(K,root)
  const feed=buildPressFeed(K,root)
  return (stroke=pressStroke(),depth)=>{
    const {phase,pinX,pinY,rodY,slide,die,shake,turns}=stroke
    root.position.x=baseX+shake
    root.rotation.z=shake*.116
    fly.rotation.z=rear.rotation.z=phase
    pinion.rotation.z=-(phase+turns*TAU)*32/15+pinionPhase
    link.position.x=pinX;link.position.y=pinY;link.rotation.z=Math.atan2(-pinX,rodY)
    ram.position.y=slide-.805
    foot.position.y=die
    for(const coil of springs)coil.scale.y=(ram.position.y+.677-die-.392)/.4
    digits(stroke)
    valves(stroke)
    feed(stroke,depth)
  }
}

// Four independent type wheels on the face of the die. Each curved
// window exposes one digit from a strip of ten numbers and a blank.
function buildDieWheels(K,foot){
  const {T,C,box,group,bolt,smooth}=K
  const casework=group(foot,0,.402,1.023)
  for(const s of [-1,1]){
    box(foot,s*.45,.349,.802,.116,.15,.396,C.navy,.013)
    box(casework,s*.574,0,0,.12,.399,.326,C.blue,.023)
    bolt(casework,s*.577,0,.166,.042)
  }
  box(casework,0,0,0,1.099,.418,.294,C.gold,.033)
  box(casework,0,0,.128,1.031,.357,.075,C.ink,.016)
  for(const y of [-.179,.179])box(casework,0,y,.156,.979,.031,.048,C.brass,.007)
  const strip=document.createElement('canvas')
  strip.width=128;strip.height=11*164
  const ctx=strip.getContext('2d')
  ctx.font='bold 145px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle'
  for(let i=0;i<11;i++){
    const y=i*164
    ctx.fillStyle='#f9ecd0';ctx.fillRect(0,y,128,164)
    ctx.fillStyle='#293747'
    if(i<10)ctx.fillText(String(i),64,y+88)
    ctx.fillStyle='#aa8557';ctx.fillRect(0,y,128,6)
  }
  const curve=new T.PlaneGeometry(.222,.291,1,16)
  const vertices=curve.attributes.position
  for(let j=0;j<vertices.count;j++){
    const a=vertices.getY(j)/.448
    vertices.setZ(j,.448*(Math.cos(a)-1))
    vertices.setY(j,.448*Math.sin(a))
  }
  const wheels=[]
  for(let i=0;i<4;i++){
    const tape=new T.CanvasTexture(strip)
    tape.wrapT=T.RepeatWrapping;tape.repeat.y=1/11
    tape.anisotropy=4
    const reel=new T.Mesh(curve,new T.MeshBasicMaterial({map:tape}))
    reel.position.set((i-1.5)*.246,0,.199)
    casework.add(reel)
    wheels.push(tape)
  }
  const digit=(number,i)=>{
    const place=10**(3-i)
    return number==null||place>1&&number<place?10:Math.floor(number/place)%10
  }
  return ({age,id,prior})=>{
    wheels.forEach((tape,i)=>{
      const before=digit(prior,i),after=digit(id,i)
      const step=(after-before+11)%11
      const p=smooth(18+i*18,275+i*25,age)
      const click=step ? .064*Math.sin(Math.PI*smooth(275+i*25,345+i*25,age)):0
      tape.offset.y=(10-before-step*p-click)/11
    })
  }
}

function buildPressFeed(K,root){
  const {C,group,box,cyl,bolt,smooth}=K
  const guides=[]
  for(const s of [-1,1]){
    const z=s*1.371
    const slide=group(root,0,0,z)
    slide.rotation.y=s===1?0:Math.PI
    box(slide,0,-.217,0,1.136,.584,.229,C.blue,.047)
    box(slide,0,.052,0,1.221,.192,.315,C.navy,.027)
    box(slide,0,-.241,.119,.634,.125,.029,C.gold,.014)
    for(const x of [-.425,.425])bolt(slide,x,-.259,.117,.061)
    const rail=group(slide,0,.079,0,true)
    for(const x of [-.286,.286]){
      cyl(slide,x,.079,-.147,.076,.185,C.gold)
      cyl(rail,x,0,-.5,.047,1,C.steel)
    }
    const pad=group(slide,0,.084,0,true)
    box(pad,0,0,0,.968,.152,.121,C.brass,.021)
    box(pad,0,0,-.064,.886,.093,.027,C.navy,.01)
    box(pad,0,.078,0,.525,.009,.044,C.red,0,false)
    guides.push({rail,pad})
  }
  // A separate finger reaches across the belt only after the die
  // clears. The sliding block follows the rim until the coin is free.
  const block=group(root,0,0,0,true)
  box(root,-.704,-.193,-1.34,1.18,.259,.18,C.navy,.023)
  // Bridge over the rear guide. Its brass pad passes beneath this
  // rail on the centering stroke, then retracts before the finger enters.
  const railZ=-.966
  box(root,-1.282,-.009,-1.345,.162,.536,.178,C.blue,.02)
  box(root,-1.282,.238,-1.157,.148,.13,.435,C.blue,.019)
  cyl(root,-1.282,.238,railZ,.086,.124,C.brass,'x')
  cyl(root,-.716,.238,railZ,.043,1.197,C.steel,'x')
  const stem=group(block,0,.09,railZ,true)
  cyl(block,0,.238,railZ,.076,.158,C.blue,'x')
  box(block,0,.135,railZ,.107,.184,.087,C.gold,.014)
  cyl(stem,0,0,.5,.043,1,C.steel)
  const tip=group(block,0,.09,0,true)
  box(tip,0,0,0,.147,.154,.312,C.red,.018)
  box(tip,.077,0,0,.028,.136,.269,C.brass,.006)
  return ({guide,age,push},depth=.8)=>{
    for(const {rail,pad} of guides){
      const distance=guideStroke(depth,guide)
      rail.scale.z=distance
      pad.position.z=-distance
    }
    const reach=smooth(1137,1370,age)-smooth(1762,1937,age)
    tip.position.z=-.776*(1-reach)
    stem.scale.z=tip.position.z-railZ
    block.position.x=-1.133+.3275*smooth(1365,1480,age)+push-(.3275+ejectTravel)*smooth(1938,2042,age)
  }
}

// Dial and twin pop-off valves. The needle and the steam are sampled from
// the stroke, so scrubbing back through the release gives the same curl.
function buildPressValves(K,root){
  const {T,C,group,cyl,torus,box,poly,bolt,tube,ball,smooth}=K
  const {sin,cos,PI}=Math
  const dial=group(root,1.565,2.465,.61)
  dial.rotation.set(-.115,.105,0)
  tube(root,[[.83,2.52,-.74],[1.24,2.52,-.74],[1.517,2.47,-.55],
             [1.566,2.46,-.22],[1.566,2.465,.46]],.106,C.gold)
  cyl(root,1.565,2.465,.18,.146,.16,C.navy)
  cyl(dial,0,0,-.118,.337,.456,C.navy)
  cyl(dial,0,0,.054,.437,.184,C.gold,'z',48)
  cyl(dial,0,0,.155,.388,.027,C.paper,'z',48)
  torus(dial,0,0,.165,.397,.025,C.brass)
  for(let i=0;i<=20;i++){
    const theta=(i-10)*PI/15
    const major=i%5===0
    const mark=box(dial,.308*sin(theta),.308*cos(theta),.174,
      major?.029:.013,major?.081:.041,.009,i>=16?C.red:C.ink,0,false)
    mark.rotation.z=-theta
  }
  for(const s of [-1,1])bolt(dial,s*.096,-.212,.174,.023,'z',C.gold)
  const needle=group(dial,0,0,.193,true)
  poly(needle,[[-.032,-.103],[.032,-.103],[.019,.067],[0,.314],[-.019,.067]],0,.018,C.red)
  cyl(dial,0,0,.211,.061,.04,C.navy,'z',24)
  cyl(dial,0,0,.235,.03,.019,C.brass,'z',12,false)

  // Each wisp is one swept pen stroke. The leading edge races out while
  // the trailing edge lifts and thins. No particle history to reset.
  const clock={value:0}
  function wisp(parent,side,echo){
    const path=echo
      ?[[0,0],[.26,.033],[.52,.04],[.705,.096],[.893,.221],
        [1.07,.244],[1.155,.15],[1.105,.06],[1.025,.086]]
      :[[0,0],[.27,.069],[.5,.153],[.637,.301],[.681,.542],
        [.826,.747],[1.05,.774],[1.169,.627],[1.119,.481],
        [.985,.46],[.93,.55],[.998,.61]]
    const curve=new T.CatmullRomCurve3(path.map(([x,y])=>
      new T.Vector3(x*side*(side<0?.91:1),y*(side<0?1.09:1),x*.126)))
    const N=74
    const geo=new T.PlaneGeometry(1,1,N,1)
    const pos=geo.attributes.position
    const dirs=[]
    for(let i=0;i<=N;i++){
      const p=curve.getPointAt(i/N)
      const d=curve.getTangentAt(i/N)
      pos.setXYZ(i,p.x,p.y,p.z)
      pos.setXYZ(i+N+1,p.x,p.y,p.z)
      dirs.push(d.x,d.y,d.z)
    }
    geo.setAttribute('tangent3',new T.Float32BufferAttribute(dirs.concat(dirs),3))
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,transparent:true,depthWrite:false,
      uniforms:{clock,echo:{value:echo?1:0},sideSign:{value:side}},
      vertexShader:`
        attribute vec3 tangent3;
        uniform float clock,echo,sideSign;
        varying vec2 brush;
        varying float opacity;
        void main(){
          float t=clamp((clock-.055*echo-.028*sideSign)/.93,0.,1.);
          float head=1.085*(1.-pow(1.-min(1.,t*1.44),2.2));
          float tail=1.04*smoothstep(.15,1.,t);
          float s=uv.x;
          float cut=smoothstep(tail-.018,tail+.12,s)*(1.-smoothstep(head-.11,head,s));
          float swell=.034+.056*smoothstep(.0,.56,s);
          float radius=swell*(1.-.49*echo)*sqrt(cut)*(1.-smoothstep(.84,1.02,s));
          vec3 p=position;
          p.x+=sideSign*.19*t*t;
          p.y+=.43*t*t+.05*s*sin(8.*t+4.*s);
          vec4 v=modelViewMatrix*vec4(p,1.);
          vec2 d=(modelViewMatrix*vec4(tangent3,0.)).xy;
          vec2 normal=vec2(-d.y,d.x)/max(length(d),.001);
          brush=vec2(s,2.*uv.y-1.);
          v.xy+=normal*radius*brush.y;
          opacity=clock>0. && clock<1. ?
            smoothstep(0.,.067,t)*(1.-smoothstep(.6,1.,t))*smoothstep(0.,.15,cut) : 0.;
          gl_Position=projectionMatrix*v;
        }
      `,
      fragmentShader:`
        varying vec2 brush;
        varying float opacity;
        uniform float sideSign;
        void main(){
          float q=abs(brush.y);
          float line=smoothstep(.61,.87,q);
          float shadow=smoothstep(-.61,.08,-brush.y*sideSign);
          vec3 wash=mix(vec3(1.,.99,.94),vec3(.81,.88,.9),shadow);
          vec3 pigment=mix(wash,vec3(.26,.36,.43),line);
          gl_FragColor=vec4(pigment,opacity*(.82-.15*line));
        }
      `
    })
    const mist=new T.Mesh(geo,mat)
    mist.renderOrder=3
    mist.frustumCulled=false
    parent.add(mist)
  }
  const valves=[]
  for(const s of [-1,1]){
    tube(root,[[s*.88,1.74,-1.61],[s*1.121,1.74,-1.27],
      [s*1.124,1.695,-.39],[s*1.148,1.666,.057]],.079,C.gold)
    const joint=group(root,s*1.15,1.662,.08)
    ball(joint,0,0,0,.133,C.navy)
    bolt(joint,0,0,.11,.062)
    joint.rotation.z=s*.21
    cyl(joint,s*.172,0,0,.097,.222,C.gold,'x',24)
    cyl(joint,s*.167,0,0,.123,.087,C.red,'x',20)
    const cap=group(joint,s*.308,0,0,true)
    cyl(cap,0,0,0,.127,.133,C.brass,'x',24)
    cyl(cap,s*.072,0,0,.087,.017,C.ink,'x',24)
    const jet=group(cap,s*.079,0,0,true)
    jet.rotation.z=-s*.21
    jet.visible=false
    wisp(jet,s,false)
    wisp(jet,s,true)
    valves.push({s,cap,jet})
  }
  return ({load=0,vent=0})=>{
    needle.rotation.z=(.5-load)*PI*4/3
    clock.value=vent
    const pop=smooth(0,.075,vent)-smooth(.24,.41,vent)
    for(let i=0;i<2;i++){
      const v=valves[i]
      v.cap.position.x=v.s*(.308+.065*pop)
      v.jet.visible=vent>0&&vent<1
    }
  }
}
