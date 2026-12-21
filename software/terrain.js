;(()=>{
const canvas=$('#terrain'),{scene,camera,render}=viewport(canvas,80)
let W=128,D=96,area=W*D,ox=96,oz=800,full=false,atlas
const {sin,cos,abs,min,max,floor,PI}=Math
// Only palette indices for the selected two bands, in Y, Z, X order.
const data=atob(regionData),cells=new Uint8Array(area*(106+25))
let offset=0
for(let i=0;i<data.length;i+=4){
 const count=data.charCodeAt(i)*256+data.charCodeAt(i+1)
 cells.fill(data.charCodeAt(i+3),offset,offset+count);offset+=count
}
if(offset!==cells.length)throw Error('Incomplete map section')
let deep=false,blocks,base,cut,H,zoom=1,panX=0,panY=0,pan=false
const index=(x,y,z)=>x+W*z+y*area
const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const mesh=new T.Mesh(new T.BufferGeometry(),material),cap=new T.Mesh(new T.BufferGeometry(),material)
scene.add(mesh,cap)
const ranges=[],top=[]
const dirs=[[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]
function geometry(){
 const pos=[],colors=[],indices=[]
 function face(x,y,z,k,id,shade){
  const [dx,dy,dz]=dirs[k],X=x-W/2+(dx>0),Y=y+dy,Z=z-D/2+(dz>0)
  const v=pos.length/3,u=dx?0:1,w=dx?1:0
  pos.push(X,Y,Z,X+u,Y,Z+w,X+u,Y+1-dy,Z+w+dy,X,Y+1-dy,Z+dy)
  indices.push(v,v+1,v+2,v,v+2,v+3)
  const c=regionColors[id]
  for(let j=0;j<4;j++)colors.push(min(1,(c>>16)*shade/255),min(1,((c>>8)&255)*shade/255),min(1,(c&255)*shade/255))
 }
 function apply(obj){
  obj.geometry.dispose()
  const g=obj.geometry=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
 }
 return {face,apply,indices}
}
function buildAtlas(){
 const g=atlasGeometry()
 top.length=area;top.fill(-1)
 for(let y=H-1;y>=0;y--)for(let j=0;j<area;j++){
  if(top[j]===-1&&blocks[j+y*area])top[j]=y
 }
 for(let y=0;y<H;y++){
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
   const col=x+z*W,i=col+y*area,id=blocks[i]
   if(!id)continue
   if(!blocks[i+area])g.face(x,y,z,0,id,deep?1.32:(y<top[col]-2?.78:1)+.07*Math.sign(y-top[col-W]||0))
   if(!blocks[i+1]||x===W-1)side(x===W-1?-1:col+1,1,.78)
   if(!blocks[i-1]||!x)side(x===0?-1:col-1,2,.69)
   if(!blocks[i+W]||z===D-1)side(col+W,3,.86)
   if(!blocks[i-W]||!z)side(col-W,4,.74)
   function side(n,k,light){
    if(!(top[n]>=0)&&y<top[col]-6)return
    g.face(x,y,z,k,id,light)
   }
  }
  ranges[y]=g.count
 }
 g.apply(mesh)
}
function cutAtlas(){
 mesh.geometry.instanceCount=ranges[cut-1]
 const g=atlasGeometry(),y=cut-1
 if(cut<H)for(let z=0;z<D;z++)for(let x=0;x<W;x++){
  const i=index(x,y,z)
  if(blocks[i]&&blocks[i+area])g.face(x,y,z,0,blocks[i],deep?.65:.96)
 }
 g.apply(cap)
}
// Walk the ray through the voxel grid instead of testing every triangle.
function hitAtlas(){
 const {origin:o,direction:d}=ray.ray
 const origin=[o.x+W/2,o.y,o.z+D/2],dir=[d.x,d.y,d.z],bounds=[W,cut,D]
 let start=0,end=2000
 for(let i=0;i<3;i++){
  if(abs(dir[i])<1e-10){
   if(origin[i]<0||origin[i]>=bounds[i])return
   continue
  }
  const a=-origin[i]/dir[i],b=(bounds[i]-origin[i])/dir[i]
  start=max(start,min(a,b));end=min(end,max(a,b))
 }
 if(start>=end)return
 const cell=origin.map((a,i)=>floor(a+(start+.00001)*dir[i]))
 const step=dir.map(Math.sign),delta=dir.map(v=>abs(v)<1e-10?Infinity:abs(1/v))
 const next=dir.map((v,i)=>delta[i]===Infinity?Infinity:(cell[i]+(v>0)-origin[i])/v)
 while(start<end){
  const [x,y,z]=cell
  if(x<0||x>=W||z<0||z>=D||y<0||y>=cut)break
  if(blocks[index(x,y,z)])return {point:ray.ray.at(start,new T.Vector3())}
  const axis=next[0]<next[1]?(next[0]<next[2]?0:2):(next[1]<next[2]?1:2)
  start=next[axis];next[axis]+=delta[axis];cell[axis]+=step[axis]
 }
}

function build(){
 if(full)return buildAtlas()
 const g=geometry()
 for(let i=0;i<area;i++){
  let y=H-1
  while(y>0&&!blocks[i+y*area])y--
  top[i]=y
 }
 for(let y=0;y<H;y++){
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
   const i=index(x,y,z),id=blocks[i]
   if(!id)continue
   for(let k=0;k<5;k++){
    const [dx,dy,dz]=dirs[k],a=x+dx,b=y+dy,d=z+dz
    if(a<0||a>=W||d<0||d>=D){
     if(y<top[x+z*W]-6 && !deep)continue
    }else if(b<H&&blocks[index(a,b,d)])continue
    const prev=top[x+z*W]
    const shade=deep&&!k?1.38:k?[0,.78,.68,.86,.74][k]:(y<prev-2?.78:1)+.07*Math.sign(y-top[x+(z-1)*W]||0)
    g.face(x,y,z,k,id,shade)
   }
  }
  ranges[y]=g.indices.length
 }
 g.apply(mesh)
}
function rebuild(){
 if(full)return cutAtlas()
 mesh.geometry.setDrawRange(0,ranges[cut-1])
 const g=geometry(),y=cut-1
 if(cut<H)for(let z=0;z<D;z++)for(let x=0;x<W;x++){
  const i=index(x,y,z)
  if(blocks[i]&&blocks[i+area])g.face(x,y,z,0,blocks[i],deep?.65:.96)
 }
 g.apply(cap)
}

// Trace the real cross-section on a temporary drafting plane. Each texel
// covers one block, so the climb needs no new voxel geometry per frame.
let finishRise
canvas.addEventListener('assemble-terrain',({detail})=>{
 finishRise?.()
 if(!detail||reduced.matches||full||deep||cut!==H||wide()||document.hidden)return
 const pixels=new Uint8Array(area*4),sheet=new T.DataTexture(pixels,W,D)
 sheet.flipY=true
 const plane=new T.Mesh(new T.PlaneGeometry(W,D),new T.MeshBasicMaterial({map:sheet,alphaTest:.5}))
 plane.rotation.x=-PI/2
 const style=getComputedStyle(document.body)
 const color=name=>new T.Color(style.getPropertyValue('--'+name).trim())
 const paper=color('bg'),ink=color('ink'),red=color('accent')
 const swatches=[paper.clone().lerp(ink,.13),paper.clone().lerp(ink,.31),red].map(c=>c.toArray().map(n=>Math.round(255*n)))
 const events=new AbortController(),stop={capture:true,signal:events.signal}
 const count=mesh.geometry.drawRange.count
 let tick,lastY=-1,lastEdge=-1
 finishRise=()=>{
  cancelAnimationFrame(tick)
  events.abort()
  scene.remove(plane)
  sheet.dispose();plane.material.dispose();plane.geometry.dispose()
  mesh.geometry.setDrawRange(0,count)
  finishRise=null
  render()
 }
 // Restore the unmodified mesh before a first hit test, even on a fast tap.
 for(const type of ['pointerdown','keydown','click','input','change','pagehide'])window.addEventListener(type,finishRise,stop)
 window.addEventListener('wheel',e=>{
  if(!detail.compact||e.shiftKey)finishRise?.()
 },{...stop,passive:true})
 reduced.addEventListener('change',finishRise,stop)
 function rise(now){
  const t=detail.compact?1050+(now-detail.start)*1.65:now-detail.start
  if(t>=2300){finishRise();return}
  tick=requestAnimationFrame(rise)
  if(t<1050)return
  // The near corner enters last, once the rising section clears the
  // lower edge of the inline viewport on wide screens.
  const sweep=min(1,(t-1050)/670)
  const edge=floor((W+D+2)*(1-(1-sweep)**1.45))
  const lift=max(0,(t-1300)/1000)
  const y=floor((H-1)*lift**1.32)
  if(y===lastY&&edge===lastEdge)return
  lastY=y;lastEdge=edge
  for(let z=0,i=0;z<D;z++)for(let x=0;x<W;x++,i++){
   const j=i+y*area,k=i*4
   if(x+z>edge||!blocks[j]||!blocks[j+area]){pixels[k+3]=0;continue}
   const rgb=swatches[x+z>=edge-2?2:x%12===0||z%12===0?1:0]
   pixels[k]=rgb[0];pixels[k+1]=rgb[1];pixels[k+2]=rgb[2];pixels[k+3]=255
  }
  sheet.needsUpdate=true
  plane.position.y=y+1;plane.visible=true
  mesh.geometry.setDrawRange(0,ranges[y])
  render()
 }
 plane.visible=false
 scene.add(plane)
 mesh.geometry.setDrawRange(0,0)
 render()
 rise(performance.now())
})
const controls=[...document.querySelectorAll('.modes button')],pins=new Map(),ray=new T.Raycaster()
let yaw=.72,tilt=.90,drag,frame,point={x:64,z:48}
const cursor=new T.Mesh(new T.RingGeometry(1.1,1.5,24),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,depthTest:false}))
cursor.rotation.x=-PI/2;cursor.renderOrder=3;cursor.visible=false;scene.add(cursor)
function surface(x,z){
 let y=cut
 while(y>0&&!blocks[index(x,y-1,z)])y--
 return y
}
function locate(x,z){
 point={x,z}
 const y=surface(x,z)
 cursor.position.set(x+.5-W/2,y+.1,z+.5-D/2)
 cursor.visible=true
 $('#coords').textContent='X '+(x+ox)+'  Y '+(y+base-1)+'  Z '+(z+oz)
 status();render()
}
function pinKey(x,z){return [x+ox,z+oz,deep].join(',')}
function positionPins(){
 for(const p of pins.values()){
  const u=p.userData
  u.x=u.wx-ox;u.z=u.wz-oz
  u.outside=u.x<0||u.x>=W||u.z<0||u.z>=D
  p.position.set(u.x+.5-W/2,u.wy-base,u.z+.5-D/2)
 }
}
function pin(){
 const {x,z}=point,key=pinKey(x,z)
 if(!surface(x,z))return
 if(pins.has(key))drop(key)
 else createPin(key,x,z,cursor.position,$('#coords').textContent)
}
function createPin(key,x,z,pos,coords){
 const p=new T.Group(),paint=red.clone()
 p.position.copy(pos)
 p.userData={deep,x,z,wx:x+ox,wz:z+oz,wy:pos.y+base,coords,color:'#bf3118',name:'Waypoint '+(pins.size+1)}
 p.add(new T.Mesh(stem,paint),new T.Mesh(dot,paint),new T.Mesh(core,white))
 const marker=document.createElement('button')
 marker.className='mapPin';marker.onclick=()=>editor(key)
 $('.map').append(marker);p.userData.marker=marker
 pins.set(key,p);scene.add(p);counts();refreshOverlays()
}
const red=new T.MeshBasicMaterial({color:0xbf3118}),white=new T.MeshBasicMaterial({color:0xfff8da})
const stem=new T.CylinderGeometry(.33,.16,6,8).translate(0,3,0)
const dot=new T.SphereGeometry(1.85,16,12).translate(0,6,0)
const core=new T.SphereGeometry(.93,12,8).translate(0,7.5,0)
function counts(){
 $('#clear').disabled=!pins.size
 $('#clear').textContent=pins.size+' waypoint'+(pins.size===1?'':'s')+(pins.size?' ×':'')
}
$('#clear').onclick=()=>{for(const k of pins.keys())drop(k)}
function view(){
 const aspect=canvas.clientWidth/canvas.clientHeight
 const width=W*abs(cos(yaw))+D*abs(sin(yaw))
 const depth=D*abs(cos(yaw))+W*abs(sin(yaw))
 const span=max(depth*cos(tilt)+cut*sin(tilt)*.65,width/aspect)*1.09
 const fit=full||deep?1:1+min(.22,max(0,aspect-1.04)*.66)*sin(tilt)
 camera.zoom=80*zoom*fit/span
 const focus=cut*.46
 camera.position.set(950*sin(tilt)*sin(yaw),focus+950*cos(tilt),950*sin(tilt)*cos(yaw))
 camera.up.set(-sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt))
 camera.lookAt(0,focus,0)
 camera.translateX(panX);camera.translateY(panY)
 $('.north').style.setProperty('--angle',yaw+'rad')
 render();status()
}
function scale(factor){
 zoom=max(.75,min(full?42:8,zoom*factor));view()
}
$('#plus').onclick=()=>scale(1.3)
$('#minus').onclick=()=>scale(1/1.3)
$('#hand').onclick=()=>{pan=!pan;$('#hand').setAttribute('aria-pressed',pan)}
canvas.onwheel=e=>{
 if(!$('figure').classList.contains('wide')&&!e.shiftKey)return
 e.preventDefault()
 const old=camera.zoom
 scale(Math.exp((wide()&&$('#invert').checked?1:-1)*e.deltaY*.002))
 if(wide()){
  const delta=80*(1/old-1/camera.zoom)/canvas.clientHeight
  panX+=(e.offsetX-canvas.clientWidth/2)*delta
  panY-=(e.offsetY-canvas.clientHeight/2)*delta
  view()
 }
}
function setScope(big){
 full=big;W=big?560:128;D=big?592:96;area=W*D
 ox=big?-128:96;oz=big?544:800
 for(const obj of [mesh,cap]){obj.material=big?atlasMaterial:material;obj.frustumCulled=!big}
 point={x:160-ox,z:848-oz}
 layer()
}
let inlineState
async function expand(){
 const wide=$('figure').classList.toggle('wide')
 $('#expand').textContent=wide?'Close ×':'World map ⤢'
 $('#expand').setAttribute('aria-expanded',wide)
 for(const el of document.querySelectorAll('nav,header,#relief,#pilot,footer'))el.inert=wide
 dismiss()
 if(wide){
  inlineState={yaw,tilt,zoom,panX,panY,flat,deep,level:$('#height').value}
  $('#hint').textContent='Loading terrain…' 
  try{atlas=await loadAtlas()}catch(error){
   $('#hint').textContent='Full map unavailable'
   console.error(error);return
  }
  if(!$('figure').classList.contains('wide'))return
 }
 cancelAnimationFrame(frame)
 if(!wide)$('#area').selectedIndex=inlineState.deep?1:0
 setScope(wide)
 if(!wide){
  ;({yaw,tilt,zoom,panX,panY,flat}=inlineState)
  $('#height').value=inlineState.level
  slice();mode(flat?0:1)
 }
 $('#coords').textContent='X —  Y —  Z —'
 sync();refreshOverlays();view()
 canvas.setAttribute('aria-label',wide?'World map. Drag to pan, middle-drag to orbit. Right-click for options.':'Terrain demo. Drag to rotate or pan. Enter places a waypoint.')
 if(wide)canvas.focus({preventScroll:true})
 else {
  if(location.hash==='#world-map')location.hash='bearings'
  $('#expand').focus({preventScroll:true})
 }
}
$('#expand').onclick=expand
document.addEventListener('keydown',e=>{if(!wide())return
 if(e.key==='Escape'){if(pane.hidden&&popup.hidden)expand();else dismiss()}
 if(e.target.tagName==='INPUT')return
 if(e.key==='m'||e.key==='M')expand()})
function mode(i){
 flat=!i;sync()
 controls.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
}
function change(i){
 cancelAnimationFrame(frame)
 mode(i)
 const start=performance.now(),a=yaw,b=tilt
 function step(now){
  const t=reduced.matches?1:min(1,(now-start)/680),p=t*t*(3-2*t)
  yaw=a+((i?.65:0)-a)*p;tilt=b+((i?.92:0)-b)*p
  view()
  if(t<1)frame=requestAnimationFrame(step)
 }
 frame=requestAnimationFrame(step)
}
controls.forEach((b,i)=>b.onclick=()=>change(i))
function slice(){
 cut=Number($('#height').value)-base+1;$('#level').textContent=cut+base-1
 rebuild()
 chunkGrid();sync();refreshOverlays()
 if(cursor.visible)locate(point.x,point.z)
 view()
}
$('#height').oninput=slice
function layer(){
 deep=$('#area').selectedIndex===1
 if(full){
  base=deep?-64:48;blocks=atlas[deep?1:0];H=blocks.length/area
 }else{
 base=deep?-64:55;H=deep?25:106;blocks=deep?cells.subarray(106*area):cells.subarray(0,106*area)
 }
 Object.assign($('#height'),{min:base,max:base+H-1,value:deep?-55:160})
 cursor.visible=false;zoom=deep?(full?8:1.86):1;panX=deep?(full?14:6):0;panY=deep?(full?2:10):0
 positionPins();build();slice()
}
$('#area').onchange=()=>{layer();change(deep?0:1)}
$('#reset').onclick=()=>{
 $('#clear').click();$('#area').selectedIndex=0;$('#coords').textContent='X —  Y —  Z —'
 if(pan)$('#hand').click()
 layer();change(1)
}
function pickPoint(e){
 const r=canvas.getBoundingClientRect()
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
 const hit=full?hitAtlas():ray.intersectObjects([mesh,cap])[0]
 if(!hit){cursor.visible=false;$('#coords').textContent='X —  Y —  Z —';status();render();return false}
 const v=hit.point.addScaledVector(ray.ray.direction,.001)
 locate(max(0,min(W-1,floor(v.x+W/2))),max(0,min(D-1,floor(v.z+D/2))))
 return true
}
const touches=new Map()
let pinch
const distance=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
 if(e.pointerType==='touch'){
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  canvas.setPointerCapture(e.pointerId)
  if(touches.size===2){drag=null;pinch=distance();return}
 }
 if(drag||e.button!==0&&!(wide()&&e.button===1))return
 if(wide()){
  if(!popup.hidden||!pane.hidden){dismiss();return}
  if(e.button===1)e.preventDefault()
 }
 cancelAnimationFrame(frame)
 canvas.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw,b:tilt,middle:e.button===1,move:wide()?flat||(e.button===0&&!e.shiftKey&&!$("#orbit").checked):pan||e.shiftKey||tilt===0,px:panX,py:panY}
}
canvas.onpointermove=e=>{
 if(finishRise)return
 if(touches.has(e.pointerId)){
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(touches.size===2){
   const d=distance()
   if(pinch&&d)scale(d/pinch)
   pinch=d;return
  }
 }
 if(!drag){
  if(wide()&&!popup.hidden)return
  pending=e
  if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{hoverFrame=0;if(!drag&&pending)pickPoint(pending)})
  return
 }
 if(drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>4)drag.moved=true
 if(!drag.moved)return
 cursor.visible=false
 if(drag.move){
  const r=80/camera.zoom/canvas.clientHeight
  const limit=full?430:90;panX=max(-limit,min(limit,drag.px-dx*r));panY=max(-limit,min(limit,drag.py+dy*r));view();return
 }
 yaw=drag.a-dx*(wide()?PI/450:.01);tilt=min(1.39,max(.01,drag.b?drag.b+dy*(wide()?PI/450:.008):Math.hypot(dx,dy)*.009));mode(1);view()
}
canvas.onpointerup=e=>{
 touches.delete(e.pointerId)
 if(drag?.id!==e.pointerId)return
 if(!drag.moved&&!drag.middle){
  if(!wide()&&pickPoint(e))pin()
  else if(wide()&&e.pointerType==='touch')context(e)
 }
 drag=null
}
canvas.onpointercancel=e=>{touches.delete(e.pointerId);drag=null}
canvas.onpointerleave=()=>{pending=null;cursor.visible=false;$('#coords').textContent='X —  Y —  Z —';status();render()}
canvas.onkeydown=e=>{
 if(e.key==='+'||e.key==='=')scale(1.3)
 if(e.key==='-')scale(1/1.3)
 const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
 if(delta){e.preventDefault();locate(max(0,min(W-1,point.x+delta[0])),max(0,min(D-1,point.z+delta[1])))}
 if(e.key==='Enter'){locate(point.x,point.z);pin()}
}
// Full world-map controls share the inline camera, slice and session markers.
const wide=()=>$('figure').classList.contains('wide')
const pane=$('.pane'),popup=$('.popup'),tabs=[...document.querySelectorAll('[data-panel]')]
const titles={places:'Waypoints',layers:'Overlays',prefs:'Settings',edit:'Waypoint',altitude:'Height'}
let selected,gridLines,hoverFrame,pending,flat=false
function dismiss(){
 pane.hidden=popup.hidden=true
 for(const t of tabs)t.setAttribute('aria-expanded','false')
}
function openPanel(id){
 dismiss()
 pane.hidden=false
 $('.panehead strong').textContent=titles[id]
 for(const name in titles)$('#'+name).hidden=name!==id
 for(const t of tabs)t.setAttribute('aria-expanded',t.dataset.panel===id)
 if(id==='places')listPlaces()
}
for(const t of tabs)t.onclick=()=>t.getAttribute('aria-expanded')==='true'?dismiss():openPanel(t.dataset.panel)
$('#dismiss').onclick=dismiss
$('#exit').onclick=expand
function pressed(id,on){$(id).setAttribute('aria-pressed',on)}
function sync(){
 const val=cut===H?(flat?'Surface':'No Cut'):'Y '+(base+cut-1)
 $('#alt output').textContent=val
 $('#yval').textContent=base+cut-1
 $('#uncut').textContent=flat?'Surface':'No Cut'
 Object.assign($('#limit'),{min:base,max:base+H-1,value:cut+base-1})
 pressed('#ground',!deep);pressed('#below',deep)
 pressed('#flat',flat);pressed('#model',!flat)
 $('#left').disabled=$('#right').disabled=flat
}
function focusOn(pos){
 view()
 const v=pos.clone().project(camera)
 panX+=v.x*camera.right/camera.zoom;panY+=v.y*camera.top/camera.zoom
 view()
}
function showPoint(p){
 if(deep!==p.userData.deep){$('#area').selectedIndex=p.userData.deep?1:0;layer()}
 if(cut<p.position.y-.2){$('#height').value=base+H-1;slice()}
 dismiss();focusOn(p.position)
}
function listPlaces(){
 const list=$('#list')
 list.replaceChildren()
 if(!pins.size)list.textContent='No waypoints yet'
 for(const [key,p] of pins){
  const row=document.createElement('div'),go=document.createElement('button'),edit=document.createElement('button')
  row.className='place';go.textContent='◆ '+p.userData.name;go.style.color=p.userData.color
  go.onclick=()=>showPoint(p)
  edit.textContent='Edit';edit.onclick=()=>editor(key)
  row.append(go,edit);list.append(row)
 }
}
function editor(key){
 const p=pins.get(key)
 if(p)selected={key,x:p.userData.x,z:p.userData.z,pos:p.position.clone(),deep:p.userData.deep,coords:p.userData.coords}
 openPanel('edit')
 $('#remove').hidden=!p
 $('#placeName').value=p?.userData.name||'Waypoint '+(pins.size+1)
 $('#tint').value=p?.userData.color||'#efb45d'
 $('#position').textContent=selected.coords
 $('#placeName').select()
}
function drop(key){
 const p=pins.get(key)
 p.userData.marker.remove();scene.remove(p);p.children[0].material.dispose();pins.delete(key);counts();render()
}
$('#remove').onclick=()=>{drop(selected.key);openPanel('places')}
$('#edit').onsubmit=e=>{
 e.preventDefault()
 const {key,x,z,pos,coords}=selected
 if(!pins.has(key))createPin(key,x,z,pos,coords)
 const p=pins.get(key)
 p.userData.name=$('#placeName').value.trim()||'Waypoint'
 p.userData.color=$('#tint').value
 p.children[0].material.color.set(p.userData.color)
 dismiss();counts();refreshOverlays()
}
function context(e){
 dismiss()
 if(!pickPoint(e))return
 const {x,z}=point,key=pinKey(x,z)
 if(!surface(x,z))return
 selected={x,z,key,deep,pos:cursor.position.clone(),coords:$('#coords').textContent}
 $('#spot').textContent=selected.coords
 $('#add').textContent=pins.has(key)?'Edit waypoint':'Add waypoint here'
 popup.hidden=false
 popup.style.left=max(4,min(innerWidth-popup.offsetWidth-6,e.clientX))+'px'
 popup.style.top=max(4,min(innerHeight-popup.offsetHeight-6,e.clientY))+'px'
}
canvas.oncontextmenu=e=>{if(wide()){e.preventDefault();context(e)}}
$('#here').onclick=()=>{focusOn(selected.pos);dismiss()}
$('#add').onclick=()=>editor(selected.key)
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(selected.coords);dismiss()}
 catch{const r=document.createRange();r.selectNodeContents($('#spot'));getSelection().removeAllRanges();getSelection().addRange(r)}
}
function refreshOverlays(){
 if(gridLines)gridLines.visible=wide()&&$('#grid').checked
 for(const p of pins.values()){
  p.visible=!p.userData.outside&&!wide()&&p.userData.deep===deep&&p.position.y<=cut+.2
  p.userData.marker.hidden=true
 }
 $('.north').hidden=wide()&&!$('#compass').checked
 $('#readout').hidden=!$('#showpos').checked
 $('.map').classList.toggle('cloudy',wide()&&$('#clouds').checked)
 render();status()
}
function chunkGrid(){
 if(gridLines){scene.remove(gridLines);gridLines.geometry.dispose();gridLines.material.dispose()}
 const coords=[]
 for(let j=0;j<=D;j+=16)for(let x=0;x<W;x++){
  const y=surface(x,min(j,D-1))+.16;if(y<1)continue
  coords.push(x-W/2,y,j-D/2,x+1-W/2,y,j-D/2)
 }
 for(let i=0;i<=W;i+=16)for(let z=0;z<D;z++){
  const y=surface(min(i,W-1),z)+.16;if(y<1)continue
  coords.push(i-W/2,y,z-D/2,i-W/2,y,z+1-D/2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 gridLines=new T.LineSegments(g,new T.LineBasicMaterial({color:0xffdd85,transparent:true,opacity:.65,depthTest:false}))
 gridLines.renderOrder=2;scene.add(gridLines)
}
for(const id of ['markers','grid','clouds','compass','showpos'])$('#'+id).onchange=refreshOverlays
$('#limit').oninput=()=>{$('#height').value=$('#limit').value;slice()}
$('#uncut').onclick=()=>{$('#height').value=base+H-1;slice()}
$('#ground').onclick=()=>{$('#area').selectedIndex=0;layer()}
$('#below').onclick=()=>{$('#area').selectedIndex=1;layer()}
$('#flat').onclick=()=>change(0)
$('#model').onclick=()=>change(1)
$('#left').onclick=()=>{yaw-=PI/8;view()}
$('#right').onclick=()=>{yaw+=PI/8;view()}
$('#center').onclick=()=>{panX=panY=0;zoom=1;view()}
$('#restore').onclick=()=>{$('#area').selectedIndex=0;layer();change(1);dismiss()}
function status(){
 if(!wide())return
 const w=canvas.clientWidth,h=canvas.clientHeight
 const dx=sin(yaw),dy=-cos(yaw)*cos(tilt)
 const radius=min((w/2-20)/max(.0001,abs(dx)),(h/2-20)/max(.0001,abs(dy)))
 $('.north').style.setProperty('--nx',w/2+dx*radius+'px')
 $('.north').style.setProperty('--ny',h/2+dy*radius+'px')
 for(const p of pins.values()){
  const {marker,name,color}=p.userData,v=p.position.clone().project(camera)
  marker.hidden=!$('#markers').checked||p.userData.deep!==deep||p.position.y>cut+.2||abs(v.x)>.98||abs(v.y)>.98
  if(marker.hidden)continue
  marker.style.left=(1+v.x)*50+'%';marker.style.top=(1-v.y)*50+'%'
  marker.style.color=color;marker.setAttribute('aria-label',name);marker.title=name
 }
 $('#readout').textContent=$('#coords').textContent
 $('#hint').textContent=matchMedia('(pointer:coarse)').matches?'Tap for options':'Right-click for options'
 const density=canvas.clientHeight*camera.zoom/80
 $('#magnification').textContent='Zoom '+(density<1?(1/density).toFixed(1)+' blocks/px':density.toFixed(1)+' px/block')
}
// A low resolution field of cloud banks fills the unmapped perimeter.
const sky=document.createElement('canvas')
sky.width=256;sky.height=144;sky.className='bank';$('.map').prepend(sky)
const brush=sky.getContext('2d')
for(let y=0;y<144;y++)for(let x=0;x<256;x++){
 const noise=sin(x*.05+y*.03)+cos(y*.155+sin(x*.07)*2)+.6*sin(x*.15-y*.24)+.27*cos(y*.7+x*.28)
 const l=floor(3+noise*1.35)*3
 brush.fillStyle='rgb('+(12+l)+','+(19+l*1.4)+','+(28+l*1.7)+')';brush.fillRect(x,y,1,1)
}

new ResizeObserver(view).observe(canvas)
layer();mode(1)
function directMap(){if(location.hash==='#world-map'&&!wide())expand()}
window.addEventListener('hashchange',directMap)
directMap()
})()
