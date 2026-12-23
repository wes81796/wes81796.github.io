// The outside edge is always the beginning of the prompt. Wind the
// written face inwards, then draw the free end off the bottom to the left.
function buildSpindle(K,parent,stock,width){
  const {T,C,group,cyl,box,bolt,torus,poly,smooth}=K
  const pi=Math.PI, tau=2*pi
  const unit=group(parent,0,0,0,true)
  unit.userData.station=0
  const bearings=group(unit,0,0,0,true)
  const core=group(bearings,0,0,0,true)
  const bore=.302
  cyl(core,0,0,0,bore,1.144,C.gold,'z',56)
  for(const z of [-.507,.507])cyl(core,0,0,z,bore+.002,.045,C.brass,'z',48,false)
  for(let i=0;i<6;i++){
    const seam=group(core)
    seam.rotation.z=i*pi/3
    box(seam,0,bore,0,.022,.004,.86,C.navy,0,false)
  }
  cyl(core,0,0,0,.119,1.985,C.navy)
  // Low-profile travel shoes grip the two outside ways. The journals
  // follow the changing diameter, always keeping the paper on the deck.
  const rods=[],casters=[]
  for(const sign of [-1,1]){
    const mount=group(unit,0,0,sign*.93)
    if(sign<0)mount.rotation.y=pi
    poly(mount,[[-.505,.127],[-.394,.057],[.394,.057],[.505,.127],[.417,.264],[-.417,.264]],0,.173,C.navy,.015)
    box(mount,0,.184,.092,.75,.049,.02,C.brass,.006,false)
    for(const x of [-.331,.331]){
      const caster=group(mount,x,.137,.014,true)
      cyl(caster,0,0,0,.136,.172,C.blue)
      cyl(caster,0,0,.112,.109,.066,C.gold)
      bolt(caster,0,0,.152,.054,'z',C.navy)
      casters.push(caster)
    }
    const rod=group(mount,0,.237,0,true)
    box(rod,0,.5,0,.248,1,.12,C.red,.012)
    box(rod,0,.5,.065,.129,1,.025,C.brass,0,false)
    rods.push(rod)
    const eye=group(bearings,0,0,sign*.93)
    if(sign<0)eye.rotation.y=pi
    cyl(eye,0,0,0,.266,.203,C.navy)
    cyl(eye,0,0,.109,.225,.043,C.gold)
    const hub=group(core,0,0,sign*1.07)
    if(sign<0)hub.rotation.y=pi
    cyl(hub,0,0,0,.183,.064,C.red)
    cyl(hub,0,0,.035,.092,.05,C.brass,'z',6)
    box(hub,0,.14,.033,.033,.077,.009,C.ivory,0,false)
    cyl(hub,0,0,.067,.039,.025,C.navy,'z',12,false)
    const liner=group(core,0,0,sign*.59)
    if(sign<0)liner.rotation.y=pi
    cyl(liner,0,0,0,.286,.035,C.navy)
    torus(liner,0,0,.019,.249,.018,C.brass)
    for(let n=0;n<3;n++){
      const hole=group(liner);hole.rotation.z=n*tau/3
      cyl(hole,0,.182,.025,.038,.015,C.steel,'z',14,false)
    }
  }

  // A single continuous spiral ribbon. Surface normals turn with the
  // paper, and the two cut edges show the individual wraps in profile.
  // Long entries use thinner paper, keeping the roll within the bridge.
  const maxRadius=.828
  const pitch=Math.min(.154,(maxRadius**2-bore**2)*pi/Math.max(stock.total,width))
  const gauge=pitch/tau
  const section=[
    // outer face, gold pinstripes, end grain with a fine navy keyline,
    // inner face. The end grain is intentionally warmer than the stock.
    [1,-.547,1,-.491,C.paper],[1,-.491,1,-.468,C.gold],
    [1,-.468,1,.468,C.ivory],[1,.468,1,.491,C.gold],[1,.491,1,.547,C.paper],
    [1,.547,.88,.547,C.ink],[.88,.547,0,.547,C.paper],
    [0,.547,0,-.547,C.ivory],
    [0,-.547,.88,-.547,C.paper],[.88,-.547,1,-.547,C.ink]
  ]
  const count=section.length*2
  const maxTurns=(Math.sqrt(bore*bore+Math.max(stock.total,width)*pitch/pi)-bore)/gauge
  const segments=Math.ceil(maxTurns*11)+1
  const geom=new T.BufferGeometry(), index=[]
  const positions=new T.BufferAttribute(new Float32Array((segments+1)*count*3),3)
  const normals=new T.BufferAttribute(new Float32Array(positions.array.length),3)
  const colors=new T.BufferAttribute(new Float32Array(positions.array.length),3)
  const palette=section.map(row=>new T.Color(row[4]))
  for(let i=0;i<=segments;i++)for(let j=0;j<section.length;j++){
    const v=i*count+2*j, c=palette[j]
    colors.setXYZ(v,c.r,c.g,c.b);colors.setXYZ(v+1,c.r,c.g,c.b)
    if(i)index.push(v-count,v,v+1,v-count,v+1,v+1-count)
  }
  geom.setIndex(index)
  geom.setAttribute('position',positions)
  geom.setAttribute('normal',normals)
  geom.setAttribute('color',colors)
  const coil=new T.Mesh(geom,K.metal)
  // Its origin is the axle. A fixed bound works at every strip length.
  geom.boundingSphere=new T.Sphere(new T.Vector3(),1.11)
  coil.userData.surface=true
  bearings.add(coil)
  let last=-1,theta=0,radius=bore
  function wind(length){
    if(last===length)return
    last=length
    const outer=Math.sqrt(bore*bore+length*pitch/pi)
    theta=(outer-bore)/gauge
    const n=Math.max(1,Math.ceil(theta*11))
    // Blend the illustrated card thickness into the tighter winding
    // at the entry point. The first edge shares the flat card's height.
    radius=outer+.164
    coil.visible=length>.0001
    for(let i=0;i<=n;i++){
      const a=Math.min(theta,i/11),c=Math.cos(a),s=Math.sin(a)
      const thickness=pitch
      const lip=(.164-pitch)*(1-smooth(0,.65,a))
      const inner=outer-a*gauge
      for(let j=0;j<section.length;j++){
        const edge=section[j],v=i*count+2*j
        const dir=Math.sign(edge[3]-edge[1]),side=Math.sign(edge[0]-edge[2])
        for(let k=0;k<2;k++){
          const r=inner+edge[2*k]*(thickness+lip-Math.min(.004,pitch*.025))
          positions.setXYZ(v+k,r*s,-r*c,edge[2*k+1])
          normals.setXYZ(v+k,dir*s,-dir*c,side)
        }
      }
    }
    geom.setDrawRange(0,n*section.length*6)
    positions.needsUpdate=normals.needsUpdate=true
    bearings.position.y=radius
    core.rotation.z=theta
    for(const rod of rods)rod.scale.y=radius-.237
  }
  return function place(x,amount,deploy=1,belt=0){
    unit.visible=deploy>.0001
    if(!unit.visible)return
    unit.scale.setScalar(deploy)
    unit.position.x=x
    wind(amount)
    for(const caster of casters)caster.rotation.z=-(x-belt-cutBed.spindle)/.136
  }
}
