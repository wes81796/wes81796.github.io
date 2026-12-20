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
 }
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
 const brass=0xb06032,steel=0xa3afae,navy=0x32485a
 const parts=[],wheels=[]
 function piece(parent,geo,color,z,travel,outline=false){
  const m=new T.Mesh(geo,new T.MeshPhongMaterial({color,shininess:38,specular:0x434341}))
  if(outline)m.add(new T.LineSegments(new T.EdgesGeometry(geo,26),new T.LineBasicMaterial({color:0x192c39,transparent:true,opacity:.72})))
  m.position.z=z;parent.add(m);parts.push({m,z,travel});return m
 }
 function disk(g,r,h,color,z,travel,sides=48){
  return piece(g,new T.CylinderGeometry(r,r,h,sides).rotateX(Math.PI/2),color,z,travel,true)
 }
 function gear(x,count,color,speed,offset){
  const r=count*2.6,g=new T.Group()
  g.position.x=x;base.add(g);wheels.push({g,speed,offset})
  const shape=new T.Shape()
  for(let j=0;j<count;j++)for(const [f,d] of [[-.5,-5],[-.32,-5],[-.16,4.5],[.16,4.5],[.32,-5]]){
   const a=(j+f)*2*Math.PI/count
   shape[j===0&&f===-.5?'moveTo':'lineTo']((r+d)*Math.cos(a),(r+d)*Math.sin(a))
  }
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3,hole=new T.Path()
   hole.absarc(r*.56*Math.cos(a),r*.56*Math.sin(a),r*.205,0,2*Math.PI,true)
   shape.holes.push(hole)
  }
  const geo=new T.ExtrudeGeometry(shape,{depth:13,bevelThickness:.8,bevelSize:.65,bevelSegments:1,curveSegments:12}).translate(0,0,-6.5)
  piece(g,geo,color,0,0,true)
  disk(g,8,118,steel,0,0)
  for(const sign of [-1,1]){
   disk(g,r*.28,9,navy,12*sign,18*sign)
   disk(g,r*.23,4,brass,19*sign,24*sign)
   disk(g,12,8,steel,sign*48,sign*68,6)
   disk(g,9,3,navy,sign*54,sign*75)
   disk(g,5,5,brass,sign*57,sign*80,6)
  }
  const helix=[]
  for(let i=0;i<=160;i++)helix.push(new T.Vector3(11*Math.cos(i*.19635),11*Math.sin(i*.19635),i*.13-10))
  piece(g,new T.TubeGeometry(new T.CatmullRomCurve3(helix),160,1.65,7,false),color===navy?brass:navy,32,45)
 }
 gear(0,34,brass,1,0)
 gear(-143,21,navy,-34/21,Math.PI/21)
 gear(148.2,23,navy,-34/23,0)
 let hover=0,pinned=false,open=0,angle=0,last=0,visible=false,frame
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
  const goal=pinned?1:hover
  open=reduced.matches?goal:open+(goal-open)*(1-Math.exp(-6*dt))
  if(!reduced.matches)angle+=dt*.115
  for(const {g,speed,offset} of wheels)g.rotation.z=(angle+.12*tap)*speed+offset
  for(const {m,z,travel} of parts)m.position.z=z+travel*open
  render()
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
