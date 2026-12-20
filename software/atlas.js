const atlasColors=[0, 6578009, 4343368, 6316128, 14473683, 3761329, 8543810, 14010764, 3230892, 7293482, 9277598, 3618780, 8087102, 5783852, 5658198, 3220254, 11250603, 11655134, 7182640, 12961068, 11835530, 14417920, 16761937, 1381653, 6291712, 9474192, 14474460, 27136, 5795116, 8996383, 14142786, 12217644, 7188501, 8662060, 13659534, 8684676, 1207411, 8008487, 4276545, 7157401, 6878970, 3308152, 7625812, 2900377, 7180417];
// Map data is loaded on demand. The two files contain only color indices.
let atlasPromise
function loadAtlas(){
 if(!atlasPromise)atlasPromise=Promise.all(['surface','depth'].map(async key=>{
  await new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.onload=resolve;script.onerror=reject
   script.src=key+'.js';document.head.append(script)
  })
  const packed=Uint8Array.from(atob(window[key+'Data']),ch=>ch.charCodeAt(0))
  const data=new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))
  const cells=new Uint8Array(await new Response(data).arrayBuffer())
  if(cells.length!==560*592*(key==='surface'?113:112))throw Error('Incomplete atlas')
  return cells
 }))
 return atlasPromise
}
// Each exposed block face uses one instance with a grid location and color.
function atlasGeometry(){
 let count=0,capacity=32768,xyz=new Uint16Array(capacity*4),rgb=new Uint8Array(capacity*3)
 function face(x,y,z,k,id,shade){
  if(count===capacity){
   capacity*=2
   const a=new Uint16Array(capacity*4),b=new Uint8Array(capacity*3)
   a.set(xyz);b.set(rgb);xyz=a;rgb=b
  }
  const i=count*4,j=count*3,c=atlasColors[id]
  xyz[i]=x;xyz[i+1]=y;xyz[i+2]=z;xyz[i+3]=k
  rgb[j]=Math.min(255,(c>>16)*shade)
  rgb[j+1]=Math.min(255,((c>>8)&255)*shade)
  rgb[j+2]=Math.min(255,(c&255)*shade)
  count++
 }
 function apply(obj){
  obj.geometry.dispose()
  const g=obj.geometry=new THREE.InstancedBufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('cell',new THREE.InstancedBufferAttribute(xyz.subarray(0,4*count),4))
  g.setAttribute('paint',new THREE.InstancedBufferAttribute(rgb.subarray(0,3*count),3,true))
  g.instanceCount=count
 }
 return {face,apply,get count(){return count}}
}
const atlasMaterial=new THREE.ShaderMaterial({
 side:THREE.DoubleSide,
 vertexShader:`
 attribute vec4 cell;
 attribute vec3 paint;
 varying vec3 tint;
 void main(){
  vec3 p=cell.xyz-vec3(280.,0.,296.);
  if(cell.w<.5)p+=vec3(position.x,1.,position.y);
  else if(cell.w<2.5)p+=vec3(cell.w<1.5?1.:0.,position.y,position.x);
  else p+=vec3(position.x,position.y,cell.w<3.5?1.:0.);
  tint=paint;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:'varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}'
})
