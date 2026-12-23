/* The draughtsman's kit. Dimensions are in belt units. +x is the paper feed,
   +y is up, +z faces the operator. All parts are modeled at actual depth. */
function inkKit(T,scale={value:.01}) {
  const C={ink:0x20303b,navy:0x304657,blue:0x567487,slate:0x91a5ad,steel:0xc8d1ce,
    ivory:0xeee6d4,paper:0xfff9eb,red:0xa1374b,rose:0xcf5862,gold:0xc48d4c,brass:0xedd197}
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi))
  const smooth=(a,b,v)=>{const q=clamp((v-a)/(b-a));return q*q*(3-2*q)}
  const travel=p=>smooth(.5,1,p)
  const dummy=new T.MeshBasicMaterial()
  const TAU=2*Math.PI
  const group=(parent,x=0,y=0,z=0,animated=false)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g)
    g.userData.animate=animated
    return g
  }
  function part(parent,geo,x,y,z,c,edges=true){
    const m=new T.Mesh(geo,dummy)
    m.userData={enamel:c,edges}
    m.position.set(x,y,z); parent.add(m);return m
  }
  function poly(parent,xy,z,d,c,b=0,edges=true) {
    const s=new T.Shape(xy.map(p=>new T.Vector2(...p)))
    s.closePath()
    const geom=new T.ExtrudeGeometry(s,{depth:d-2*b,steps:1,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:8})
    geom.translate(0,0,b-d/2)
    return part(parent,geom,0,0,z,c,edges)
  }
  function box(parent,x,y,z,w,h,d,c,b=0,edges=true){
    if(!b)return part(parent,new T.BoxGeometry(w,h,d),x,y,z,c,edges)
    const a=w/2-b,k=h/2-b
    const m=poly(parent,[[-a,-k],[a,-k],[a,k],[-a,k]],z,d,c,b,edges)
    m.position.set(x,y,z);return m
  }
  function cyl(p,x,y,z,r,len,c,axis='z',sides=32,edges=true){
    const geo=new T.CylinderGeometry(r,r,len,sides)
    if(axis==='x')geo.rotateZ(-Math.PI*.5)
    if(axis==='z')geo.rotateX(Math.PI*.5)
    return part(p,geo,x,y,z,c,edges)
  }
  function torus(p,x,y,z,r,t,c,axis='z'){
    const geo=new T.TorusGeometry(r,t,6,Math.max(20,Math.min(56,Math.ceil(42*r))))
    if(axis==='x')geo.rotateY(Math.PI*.5)
    if(axis==='y')geo.rotateX(-Math.PI*.5)
    return part(p,geo,x,y,z,c,false)
  }
  function ball(p,x,y,z,r,c){return part(p,new T.SphereGeometry(r,16,10),x,y,z,c,false)}
  function beam(p,from,to,r,c,edges=true) {
    const a=new T.Vector3(...from),b=new T.Vector3(...to)
    const rod=cyl(p,...a.clone().lerp(b,.5).toArray(),r,a.distanceTo(b),c,'y',12,edges)
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
    return rod
  }
  function tube(p,points,r,c){
    const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)))
    return part(p,new T.TubeGeometry(curve,Math.min(64,points.length*5),r,8,false),0,0,0,c,false)
  }
  function gear(p,x,y,z,r,d,n,c){
    const xy=[],h=Math.min(.19,1.35/n)
    for(let i=0;i<n;i++)for(const [u,s] of [[-.36,1-h],[-.21,1],[.21,1],[.36,1-h]]){
      const a=(i+u)*TAU/n;xy.push([Math.cos(a)*r*s,Math.sin(a)*r*s])
    }
    const mesh=poly(p,xy,z,d,c,0,true);mesh.position.set(x,y,z);return mesh
  }
  function collar(p,x,y,z,r,inner,d,c){
    const face=new T.Shape()
    face.absarc(0,0,r,0,TAU,false)
    const hole=new T.Path()
    hole.absarc(0,0,inner,0,TAU,true)
    face.holes.push(hole)
    const geo=new T.ExtrudeGeometry(face,{depth:d,bevelEnabled:false,curveSegments:32})
    geo.translate(0,0,-d/2)
    return part(p,geo,x,y,z,c)
  }
  function wheel(p,x,y,z,r,d,n,c){
    const w=group(p,x,y,z)
    collar(w,0,0,0,r,r*.805,d,c)
    for(let i=0;i<n;i++){
      const arm=group(w)
      arm.rotation.z=i*TAU/n
      poly(arm,[[.1*r,-.086*r],[.7*r,-.045*r],[.825*r,-.096*r],[.825*r,.096*r],[.7*r,.045*r],[.1*r,.086*r]],0,d*.69,c)
    }
    cyl(w,0,0,0,r*.245,d*1.26,c)
    return w
  }
  function bolt(p,x,y,z,r=.064,axis='z',color=C.brass){
    const point=new T.Vector3(x,y,z); point[axis]+=.15*r
    cyl(p,...point.toArray(),r*1.32,r*.3,C.ink,axis,12,false)
    point[axis]+=.47*r
    return cyl(p,...point.toArray(),r,r*.65,color,axis,6,false)
  }
  // Keep type on the parts themselves. A transparent ink layer lays directly
  // over enamel, so markings stay in registration even when the camera turns.
  const decals=new Map()
  function print(p,text,x,y,z,w,h,color=C.ink,face='z',font='bold 76px Georgia',draw=null){
    const key=[text,w/h,color,font].join(':')
    if(!decals.has(key)){
      const page=document.createElement('canvas')
      page.width=Math.ceil(Math.min(1024,Math.max(128,128*w/h)));page.height=128
      const ctx=page.getContext('2d')
      ctx.fillStyle=ctx.strokeStyle='#'+color.toString(16).padStart(6,'0')
      if(draw)draw(ctx,page.width,page.height)
      else{
        ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle'
        ctx.fillText(text,page.width/2,66,page.width*.96)
      }
      const map=new T.CanvasTexture(page);map.anisotropy=4
      decals.set(key,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
    }
    const m=new T.Mesh(new T.PlaneGeometry(w,h),decals.get(key))
    p.add(m);m.position.set(x,y,z)
    if(face==='y')m.rotation.x=-Math.PI*.5
    if(face==='x')m.rotation.y=Math.PI*.5
    m.renderOrder=2;return m
  }
  // Draw outlines with an expanded, back-facing shell. Smooth the shell across
  // hard edges without rounding the flat faces of the original metalwork.
  const metal=new T.ShaderMaterial({
    vertexColors:true,
    vertexShader:`
      varying vec3 pigment, n;
      void main(){
        n=normalMatrix*normal; pigment=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 pigment,n;
      void main(){
        vec3 N=normalize(n);
        float key=dot(N,normalize(vec3(-.48,.88,.48)));
        float tone=.60+.36*smoothstep(-.51,.91,key)+.045*smoothstep(.62,.68,key);
        vec3 col=mix(vec3(.072,.122,.165),pigment,tone);
        float glint=pow(max(0.,dot(N,normalize(vec3(-.32,.60,.74)))),28.);
        col+=vec3(.12,.107,.082)*glint;
        // Fine diagonal ruling in the turned-away faces, like an etched plate.
        float hatch=1.-smoothstep(.0,.19,abs(fract((gl_FragCoord.x+gl_FragCoord.y*.76)/6.0)-.5));
        col=mix(col,vec3(.09,.14,.17),hatch*.31*(1.-smoothstep(-.38,.15,key)));
        gl_FragColor=vec4(col,1.);
      }`
  })
  const outline=new T.ShaderMaterial({side:T.BackSide,uniforms:{stroke:scale},polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:1,
    vertexShader:`
      attribute vec3 shell;
      uniform float stroke;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        vec3 outdir=normalMatrix*shell;
        pos.xy+=outdir.xy*stroke/max(1.,length(outdir));
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:'void main(){gl_FragColor=vec4(.105,.152,.185,1.);}'})
  const lines=new T.LineBasicMaterial({color:0x22313d,transparent:true,opacity:.88})
  // Bake parts into local batches at each joint, preserving a small draw list.
  function bake(root){
    root.updateMatrixWorld(true)
    const batches=new Map()
    root.traverse(obj=>{
      if(obj.material!==dummy)return
      let joint=obj.parent
      while(joint!==root&&!joint.userData.animate)joint=joint.parent
      if(!batches.has(joint))batches.set(joint,[])
      batches.get(joint).push(obj)
    })
    for(const [joint,items] of batches){
      const inv=joint.matrixWorld.clone().invert()
      const pos=[],normal=[],colors=[],dir=[],edge=[]
      for(const obj of items){
        const model=inv.clone().multiply(obj.matrixWorld)
        const geo=obj.geometry.applyMatrix4(model)
        const v=geo.attributes.position.array, nm=geo.attributes.normal.array
        const col=new T.Color(obj.userData.enamel)
        const keys=[],sums=new Map(),active=obj.userData.edges
        if(active){
          const ed=new T.EdgesGeometry(geo,52)
          for(const f of ed.attributes.position.array)edge.push(f)
          ed.dispose()
          for(let j=0;j<v.length;j+=3){
            const k=(v[j]*1000|0)+':'+(v[j+1]*1000|0)+':'+(v[j+2]*1000|0)
            keys.push(k)
            if(!sums.has(k))sums.set(k,new T.Vector3())
            const a=sums.get(k)
            a.x+=nm[j];a.y+=nm[j+1];a.z+=nm[j+2]
          }
          for(const a of sums.values())a.normalize()
        }
        const ids=geo.index?.array
        for(let j=0;j<(ids?ids.length:v.length/3);j++){
          const i=3*(ids?ids[j]:j)
          pos.push(v[i],v[i+1],v[i+2]);normal.push(nm[i],nm[i+1],nm[i+2]);colors.push(col.r,col.g,col.b)
          if(active){
            const q=sums.get(keys[i/3]);dir.push(q.x,q.y,q.z)
          }else dir.push(0,0,0)
        }
        obj.parent.remove(obj);geo.dispose()
      }
      const geo=new T.BufferGeometry()
      for(const [key,arr] of [['position',pos],['normal',normal],['color',colors],['shell',dir]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
      const surf=new T.Mesh(geo,metal)
      joint.add(surf);surf.userData.surface=true
      if(edge.length){
        joint.add(new T.Mesh(geo,outline))
        const frame=new T.BufferGeometry()
        frame.setAttribute('position',new T.Float32BufferAttribute(edge,3))
        joint.add(new T.LineSegments(frame,lines))
      }
    }
  }
  return {T,C,metal,group,box,cyl,torus,ball,beam,gear,poly,tube,bolt,collar,wheel,clamp,smooth,travel,print,bake,scale}
}
