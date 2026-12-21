const T=THREE, $=s=>document.querySelector(s), reduced=matchMedia('(prefers-reduced-motion: reduce)')
function viewport(canvas,size){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2000)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 function render(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const sizeNow=renderer.getSize(new T.Vector2())
  if(sizeNow.x!==w||sizeNow.y!==h)renderer.setSize(w,h,false)
  camera.left=-size*w/h/2;camera.right=-camera.left
  camera.top=size/2;camera.bottom=-size/2
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  if(canvas.id==='terrain')canvas.dispatchEvent(new Event('lemni-terrain',{bubbles:true}))
 }
 canvas.addEventListener('lemni-sample',()=>renderer.render(scene,camera))
 new ResizeObserver(render).observe(canvas)
 return {scene,camera,render}
}
;(()=>{
 const canvas=$('#machine'),{scene,camera,render}=viewport(canvas,342)
 camera.position.set(0,0,600)
 const base=new T.Group()
 base.rotation.set(-.46,-.62,.24)
 scene.add(base,new T.HemisphereLight(0xfffbee,0x8393a2,.77))
 const light=new T.DirectionalLight(0xfff5dc,.83)
 light.position.set(-4,7,5);scene.add(light)
 // Compensate for the two lights on the forward-facing painted metal.
 const accent=new T.Color(getComputedStyle(document.body).getPropertyValue('--accent').trim()).multiplyScalar(.7)
 const steel=0xa3afae,navy=0x32485a
 const parts=[],wheels=[]
 function hardware(geo,color,outline=true){
  const m=new T.Mesh(geo,new T.MeshPhongMaterial({color,shininess:38,specular:0x434341}))
  if(outline)m.add(new T.LineSegments(new T.EdgesGeometry(geo,26),new T.LineBasicMaterial({color:0x192c39,transparent:true,opacity:.72})))
  return m
 }
 function piece(parent,geo,color,z,travel,outline=false){
  const m=hardware(geo,color,outline)
  m.position.z=z;parent.add(m);parts.push({m,z,travel});return m
 }
 function disk(g,r,h,color,z,travel,sides=48){
  return piece(g,new T.CylinderGeometry(r,r,h,sides).rotateX(Math.PI/2),color,z,travel,true)
 }
 const profile=[[-.5,-5],[-.32,-5],[-.16,4.5],[.16,4.5],[.32,-5]]
 function extrude(shape){
  return new T.ExtrudeGeometry(shape,{depth:13,bevelThickness:.8,bevelSize:.65,bevelSegments:1,curveSegments:12}).translate(0,0,-6.5)
 }
 function rim(count,gap=false){
  const r=count*2.6,shape=new T.Shape()
  for(let j=0;j<count;j++)for(const [f,d] of profile){
   if(gap&&j>=3&&j<10&&d>0)continue
   const a=(j+f)*2*Math.PI/count
   shape[j===0&&f===-.5?'moveTo':'lineTo']((r+d)*Math.cos(a),(r+d)*Math.sin(a))
  }
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3,hole=new T.Path()
   hole.absarc(r*.56*Math.cos(a),r*.56*Math.sin(a),r*.205,0,2*Math.PI,true)
   shape.holes.push(hole)
  }
  return extrude(shape)
 }
 function gear(x,count,color,speed,offset){
  const r=count*2.6,g=new T.Group()
  g.position.x=x;g.rotation.z=offset;base.add(g)
  wheels.push({g,speed,offset,count,rim:piece(g,rim(count),color,0,0,true)})
  wheels.at(-1).shaft=disk(g,8,118,steel,0,0)
  for(const sign of [-1,1]){
   disk(g,r*.28,9,navy,12*sign,18*sign)
   disk(g,r*.23,4,accent,19*sign,24*sign)
   const nut=disk(g,12,8,steel,sign*48,sign*68,6)
   const washer=disk(g,9,3,navy,sign*54,sign*75)
   const cap=disk(g,5,5,accent,sign*57,sign*80,6)
   if(sign===1)wheels.at(-1).fastener=[nut,washer,cap]
  }
  const helix=[]
  for(let i=0;i<=160;i++)helix.push(new T.Vector3(11*Math.cos(i*.19635),11*Math.sin(i*.19635),i*.13-10))
  piece(g,new T.TubeGeometry(new T.CatmullRomCurve3(helix),160,1.65,7,false),color===navy?accent:navy,32,45)
 }
 gear(0,34,accent,1,0)
 gear(-143,21,navy,-34/21,Math.PI/21)
 gear(148.2,23,navy,-34/23,0)
 // Register the incoming marks on the real pitch circles, even if the
 // visitor has already taken the gear train apart.
 canvas.addEventListener('proof-points',({detail:{samples,count}})=>{
  render()
  const r=canvas.getBoundingClientRect()
  for(let i=0;i<count;i++){
   const wheel=wheels[[1,0,2][Math.floor(i*3/count)]]
   const a=(i*3/count%1)*Math.PI*2,radius=wheel.count*2.6
   const v=new T.Vector3(radius*Math.cos(a),radius*Math.sin(a),0)
   wheel.g.localToWorld(v).project(camera)
   samples.push({x:r.left+(1+v.x)*r.width/2,y:r.top+(1-v.y)*r.height/2})
  }
 })
 let hover=0,pinned=false,open=reduced.matches?0:.86,angle=0,last=0,visible=false,frame
 // Roll the outer wheels onto their axles before tightening the washers.
 const centers=wheels.map(({g})=>g.position.x)
 let assemblyStart=null,assemblyPace=1
 document.addEventListener('reassemble',({detail:{pace}})=>{
  if(reduced.matches||pinned||repair)return
  assemblyPace=pace
  assemblyStart=performance.now()+285*pace
  wake()
 })
 const {fastener,shaft}=wheels[1],nut=fastener[0],grip=new T.Vector3()
 const seated=fastener.map(m=>m.position.z)
 let repair=false
 function turnNut(offset,rotation){
  // Show the exposed length of the sliding bolt, keeping its far end seated.
  shaft.scale.z=1+offset/118
  shaft.position.z=offset/2
  fastener.forEach((m,i)=>{
   m.position.z=seated[i]+offset
   m.rotation.z=rotation
  })
 }
 // Temporarily split the left wheel into a blank and seven matching teeth.
 // The normal assembly keeps its original one-piece mesh.
 let kit=null
 function toothKit(wheel){
  const pitch=2*Math.PI/wheel.count,r=wheel.count*2.6
  const group=new T.Group(),shape=new T.Shape()
  group.add(hardware(rim(wheel.count,true),navy))
  for(const [f,d] of profile.slice(1)){
   shape[f===-.32?'moveTo':'lineTo']((r+d)*Math.cos(f*pitch),(r+d)*Math.sin(f*pitch))
  }
  const tooth=hardware(extrude(shape),navy)
  const teeth=Array.from({length:7},(_,i)=>{
   const m=tooth.clone()
   m.rotation.z=(3+i)*pitch
   group.add(m)
   return m
  })
  wheel.g.add(group)
  return {group,teeth,r}
 }
 function fitTeeth(seam){
  const wheel=wheels[1]
  const {group,teeth,r}=kit??=toothKit(wheel)
  group.visible=seam<7
  wheel.rim.visible=!group.visible
  const i=Math.min(6,Math.floor(seam)),phase=seam-i
  const reach=i===0?0:.43
  const ease=v=>v*v*(3-2*v)
  const seat=ease(Math.max(0,phase-reach)/(1-reach))
  teeth.forEach((m,j)=>{
   const lift=32*(j<i?0:j>i?1:1-seat)
   m.position.set(lift*Math.cos(m.rotation.z),lift*Math.sin(m.rotation.z),0)
  })
  // Reach from the last seating point to the loose tooth, then press it in.
  const a=teeth[i].rotation.z,b=teeth[Math.max(0,i-1)].rotation.z
  const t=reach?ease(Math.min(1,phase/reach)):1
  const edge=r+4.5
  grip.set(edge*Math.cos(b)*(1-t)+edge*Math.cos(a)*t,
           edge*Math.sin(b)*(1-t)+edge*Math.sin(a)*t,7.3)
  grip.addScaledVector(teeth[i].position,t)
  return wheel.g
 }
 canvas.addEventListener('lemni-build',({detail})=>{
  if(!detail){
   if(repair){
    if(kit)kit.group.visible=false
    wheels[1].rim.visible=true
    turnNut(0,0);repair=false;wake()
   }
   return
  }
  const r=canvas.getBoundingClientRect()
  if(!repair){
   repair=true
   open=0
   for(const {m,z} of parts)m.position.z=z
  }
  let part
  if(detail.variant===1){
   part=fitTeeth(detail.seam)
  }else{
   // Carry the front pieces with the nut as it comes down the shaft.
   const remaining=7-detail.seam
   turnNut(remaining*11,remaining*Math.PI*2)
   grip.set(0,11,4)
   part=nut
  }
  // Render and project the same pose in Lemni's frame. This also
  // initializes the camera if he arrives before the first resize callback.
  render()
  const v=grip.applyMatrix4(part.matrixWorld).project(camera)
  detail.contact={x:r.left+(1+v.x)*r.width/2,y:r.top+(1-v.y)*r.height/2}
 })
 const settleAt=performance.now()+260
 let tap=0
 canvas.addEventListener('lemni-touch',({detail})=>{
  tap=detail?.amount||0
  if(!detail)return
  const r=canvas.getBoundingClientRect()
  const left=detail.from.x<r.left+r.width/2
  const g=wheels[left?1:2].g
  const v=new T.Vector3(left?-55:60,0,8).applyMatrix4(base.matrixWorld.clone().setPosition(g.getWorldPosition(new T.Vector3()))).project(camera)
  detail.contact={x:r.left+(1+v.x)*r.width/2,y:r.top+(1-v.y)*r.height/2}
 })
 function animate(now){
  frame=0
  if(!visible||document.hidden)return
  const dt=Math.min(.05,(now-last)/1000);last=now
  const joining=assemblyStart!==null&&!reduced.matches&&!repair&&!pinned
  const assemblyTime=joining?(now-assemblyStart)/assemblyPace:Infinity
  const goal=repair?0:pinned?1:hover||(!reduced.matches&&(now<settleAt||assemblyTime<300) ? .86 : 0)
  open=reduced.matches?goal:open+(goal-open)*(1-Math.exp(-6*dt))
  if(!reduced.matches&&!kit?.group.visible)angle+=dt*.115
  for(const [i,{g,speed,offset}] of wheels.entries()){
   const t=joining?Math.max(0,Math.min(1,(assemblyTime-55*i)/410)):1
   const distance=1-t*t*(3-2*t)
   g.position.x=centers[i]*(1+.38*distance)
   g.position.y=(i===1?-26:i===2?26:0)*distance
   g.rotation.z=(angle+.12*tap-.39*distance)*speed+offset
  }
  if(assemblyTime>525)assemblyStart=null
  for(const {m,z,travel} of parts){
   if(repair&&!kit?.group.visible&&(m===shaft||fastener.includes(m)))continue
   m.position.z=z+travel*open
  }
  if(!repair)render()
  if(!reduced.matches)wake()
 }
 function wake(){if(!frame)frame=requestAnimationFrame(animate)}
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(canvas)
 document.addEventListener('visibilitychange',wake)
 reduced.addEventListener('change',wake)
 canvas.onpointermove=e=>{
  if(e.pointerType==='touch')return
  hover=.45+.55*Math.sin(Math.PI*e.offsetX/canvas.clientWidth);wake()
 }
 canvas.onpointerleave=()=>{hover=0;wake()}
 canvas.onclick=()=>{pinned=!pinned;hover=0;canvas.setAttribute('aria-pressed',pinned);wake()}
 canvas.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();canvas.click()}}
})()
