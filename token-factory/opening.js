// The composer becomes the paper. A short conveyor locks underneath,
// and the spindle winds the trailing end
// first, rides the twin rails and unwinds from right to left. The
// lower belt only ever carries cut cards to the right.
function buildOpening(K,root,feed,groups){
  const {C,group,box,cyl,bolt,smooth,clamp}=K
  const mix=(a,b,t)=>a+(b-a)*t
  const pi=Math.PI
  const pitch=.55,drumRadius=2*pitch/pi
  const slats=12,length=slats*pitch
  const start=cutBed.tail,docked=start+length,gap=cutBed.left-docked
  const left=start-.31,mid=left+length/2
  const stock=groups[0].stock
  const rails=[],wheels=[],plates=[],guides=[]
  for(const side of [-1,1]){
    const rail=group(root,0,0,0,true)
    box(rail,.5,-.287,0,1,.548,.128,C.navy)
    box(rail,.5,-.25,side*.066,1,.263,.026,C.blue,0,false)
    box(rail,.5,-.092,side*.067,1,.028,.03,C.brass,0,false)
    rails.push({side,rail})
  }
  for(let i=1;i<slats/2;i++){
    const unit=group(root,0,0,0,true)
    cyl(unit,0,0,0,drumRadius-.075,2.28,C.blue,'z',28)
    for(const sign of [-1,1]){
      cyl(unit,0,0,sign*1.26,.177,.15,C.navy,'z',16)
      cyl(unit,0,0,sign*1.342,.128,.039,C.gold,'z',16)
      bolt(unit,0,0,sign*1.365,.067,'z',C.brass)
    }
    wheels.push(unit)
  }
  // Separate steel slats unfold below the lifted sheet, then move
  // as one continuous top run once the paper lands.
  for(let i=0;i<slats+4;i++){
    const flap=group(root,0,0,0,true)
    box(flap,0,-.036,-1.143,.527,.072,2.286,C.slate,0,false)
    box(flap,0,-.046,-.012,.517,.085,.045,C.navy,0,false)
    for(const z of [-.092,-2.194])cyl(flap,0,.001,z,.046,.011,C.ink,'y',10,false)
    plates.push(flap)
  }
  // The moving nose of the composer becomes the second axle. Both
  // shafts carry quarter-turn seams and brass hubs like the long belts.
  function endRoller(){
    const axle=group(root,0,0,0,true)
    cyl(axle,0,0,0,drumRadius-.009,2.28,C.slate,'z',48)
    cyl(axle,0,0,0,.152,2.596,C.ink)
    for(let k=0;k<4;k++){
      const seam=group(axle)
      seam.rotation.z=k*pi/2
      box(seam,0,drumRadius-.009,0,.024,.007,2.28,C.navy,0,false)
      for(const z of [-1.05,1.05])cyl(seam,0,drumRadius-.007,z,.042,.008,C.ink,'y',10,false)
    }
    for(const sign of [-1,1]){
      const hub=group(axle,0,0,1.266*sign)
      if(sign<0)hub.rotation.y=pi
      cyl(hub,0,0,.036,.34,.092,C.gold)
      cyl(hub,0,0,.108,.255,.053,C.red)
      bolt(hub,0,0,.134,.119,'z',C.ivory)
      for(let k=0;k<4;k++){
        const a=k*pi/2
        cyl(hub,.205*Math.cos(a),.205*Math.sin(a),.14,.034,.021,C.navy,'z',8,false)
      }
    }
    return axle
  }
  const tail=endRoller(),bearing=endRoller()
  // The lower run unfolds beneath the deck. Its seams move in the
  // opposite direction at the same pitch as the upper plates.
  const lower=group(root,0,0,0,true)
  box(lower,.5,.036,0,1,.072,2.276,C.slate,0,false)
  const joints=plates.map(()=>{
    const joint=group(root,0,0,0,true)
    box(joint,0,0,0,.021,.073,2.28,C.navy,0,false)
    return joint
  })
  // Only the two wheels on each side of the carriage need support here.
  // The centre is open air, including a clear drop past the shear.
  const coupler=group(root,docked,0,0,true)
  coupler.userData.station=0
  for(const sign of [-1,1]){
    const run=group(coupler,0,0,sign*.946)
    // A scarf cut at the drum clears its rounded nose.
    K.poly(run,[[.042,0],[gap,0],[gap,-.136],[.298,-.136],[.195,-.042],[.105,-.01],[.042,-.002]],0,.205,C.steel,0,false)
    box(run,(gap+.326)*.5,-.102,0,gap-.326,.122,.21,C.blue,.01)
    box(run,(gap+.348)*.5,-.076,sign*.112,gap-.348,.036,.028,C.gold,.004,false)
    const end=group(run,gap-.104,-.106,0)
    box(end,0,-.011,0,.209,.174,.275,C.navy,.014)
    bolt(end,0,0,sign*.138,.049)
    const lug=group(run,.56,-.21,0)
    box(lug,0,0,0,.383,.116,.305,C.brass,.015)
    box(lug,-.061,-.051,sign*.207,.505,.244,.269,C.navy,.024)
    bolt(lug,0,-.043,sign*.35,.074)
  }
  // Tie only the span before the drop zone. Nothing crosses the path of
  // a falling group or the returning slats underneath.
  const pier=group(root,docked+gap*.433,0,0,true)
  box(pier,0,-.247,0,.319,.203,2.256,C.navy,.019)
  for(const sign of [-1,1]){
    const side=group(pier,0,0,sign*.944)
    box(side,0,-.094,0,.45,.128,.312,C.brass,.014)
    box(side,0,-1.634,0,.237,2.681,.298,C.blue,.013)
    box(side,0,-1.639,.15,.111,2.496,.026,C.navy,.005)
    box(side,0,-3.067,0,.747,.195,.583,C.navy,.021)
    for(const y of [-.42,-2.883])box(side,0,y,0,.327,.124,.385,C.gold,.014)
    bolt(side,0,-.257,sign*.192,.064)
  }
  const cap=group(root,0,0,0,true)
  cyl(cap,0,0,-.054,.317,.103,C.gold,'z',48)
  cyl(cap,0,0,0,.275,.067,C.red,'z',48)
  box(cap,0,0,.04,.023,.254,.011,C.paper,0,false)
  for(const sign of [-1,1]){
    const stroke=box(cap,sign*.055,.076,.041,.024,.168,.012,C.paper,0,false)
    stroke.rotation.z=sign*pi/4
  }
  // Feet are anchored to the floor. Only the telescoping inner stanchions
  // lengthen as the upper mounts and deck lift clear of the lower conveyor.
  for(const xx of [start+.62,(start+docked)/2,docked-.64]){
    const foot=group(root,xx,0,0,true)
    const shaft=group(foot,0,.982,0,true)
    const mount=group(root,xx,-.61,0,true)
    for(const sign of [-1,1]){
      const z=sign*.87
      box(foot,0,.65,z,.365,1.103,.407,C.navy,.026)
      box(foot,0,1.136,z,.42,.116,.456,C.gold,.017)
      box(foot,0,.215,z,.55,.146,.51,C.gold,.02)
      box(foot,0,.093,z,.804,.186,.625,C.navy,.034)
      bolt(foot,0,.727,z+.205,.079)
      box(shaft,0,.5,z,.263,1,.292,C.steel)
      box(mount,0,-.232,sign*1.02,.688,.212,.61,C.blue,.028)
      box(mount,0,-.052,sign*1.219,.48,.266,.116,C.navy,.015)
    }
    guides.push({xx,foot,shaft,mount})
  }
  const input=document.getElementById('prompt')
  const button=document.getElementById('send')
  const field=document.getElementById('composer')
  const ctx=document.createElement('canvas').getContext('2d')
  const text=input.value
  ctx.font='italic 103px Georgia'
  const width=clamp(1.43+ctx.measureText(text).width*.0058,2.76,length-1.24)
  let base
  // Match the visible ink to the actual textarea, including its scroll
  // window. The texture opens to the full paragraph as the paper lifts.
  function measure(){
    const f=field.getBoundingClientRect(),r=input.getBoundingClientRect(),b=button.getBoundingClientRect()
    const font=getComputedStyle(input)
    const unit=f.width/length,cy=f.top+f.height*.5
    ctx.font=[font.fontStyle,font.fontWeight,font.fontSize,font.fontFamily].join(' ')
    const rows=[],lineHeight=parseFloat(font.lineHeight)
    for(const para of text.split('\n')){
      const chars=Array.from(para.replaceAll('\t','    '))
      let line=''
      for(const ch of chars){
        if(line&&ch!==' '&&ctx.measureText(line+ch).width>r.width){
          const space=line.lastIndexOf(' ')+1
          const cut=space||line.length
          rows.push(line.slice(0,cut))
          line=line.slice(cut)
        }
        line+=ch
      }
      rows.push(line)
    }
    const pad=3,span=Math.min(r.width,Math.max(1,...rows.map(s=>ctx.measureText(s).width)))+2*pad
    const full=rows.length*lineHeight,shown=Math.min(full,r.height)
    const canvas=ink.material.map.image
    const density=Math.min(3,2048/Math.max(span,full))
    canvas.width=Math.ceil(span*density);canvas.height=Math.ceil(full*density)
    const pen=canvas.getContext('2d')
    pen.scale(canvas.width/span,canvas.height/full)
    pen.font=ctx.font;pen.fillStyle=font.color
    pen.textBaseline='middle'
    rows.forEach((s,i)=>pen.fillText(s,pad,(i+.5)*lineHeight+1))
    ink.material.map.needsUpdate=true
    base={unit,cx:f.left+f.width*.5,cy,depth:f.height/unit,
      start:left+(r.left-f.left-pad+span*.5)/unit,span:span/unit,
      z:(r.top+shown/2-cy)/unit,height:shown/unit,full,shown,
      top:clamp(input.scrollTop,0,full-shown),
      printWidth:Math.min(width-.27,Math.max(.29,span/full*.92)),
      hub:left+(b.left-f.left+b.width/2)/unit,hubZ:(b.top+b.height/2-cy)/unit,diam:b.width/unit}
  }
  // The loading end is cantilevered off the raised bed, above the
  // lower run. A brass shoe continues the way beneath each carriage wheel.
  const socket=group(feed,cutBed.right,cutBed.y,0,true)
  socket.userData.station=0
  const overhang=cutBed.spindle-cutBed.right+.72
  for(const [x,w] of [[.052,.104],[(overhang+.402)/2,overhang-.402]]){
    box(socket,x,-.114,0,w,.123,1.584,C.navy,.005)
    box(socket,x,-.026,0,w-.008,.052,1.58,C.slate,.003)
  }
  for(const side of [-1,1]){
    const z=side*.94
    box(socket,overhang/2,-.11,side*.946,overhang,.152,.309,C.navy,.009)
    box(socket,overhang/2,-.017,z,overhang,.034,.254,C.steel,0,false)
    box(socket,overhang/2,-.113,side*1.11,overhang,.053,.031,C.brass,0,false)
    const stop=group(socket,overhang-.116,0,z)
    box(stop,0,.064,0,.188,.322,.257,C.red,.021)
    bolt(stop,0,.102,side*.137,.061)
    box(stop,-.113,.116,0,.048,.118,.205,C.brass,.008)
    const brace=group(socket,0,0,side*1.014)
    K.poly(brace,[[-.18,-.179],[overhang-.16,-.179],[.25,-.472],[-.18,-.472]],0,.144,C.blue,.012)
    bolt(brace,.067,-.298,.077,.073)
  }
  // A recessed feed drum in the table continues the pull after the
  // spindle runs out. Its outside journals are clear of the carriage.
  const nip=group(socket,.253,-.129,0,true)
  cyl(nip,0,0,0,.127,1.39,C.red,'z',48)
  for(let i=0;i<10;i++){
    const grip=group(nip)
    grip.rotation.z=i*pi/5
    box(grip,0,.126,0,.026,.005,1.354,C.gold,0,false)
  }
  for(const sign of [-1,1]){
    cyl(nip,0,0,sign*.953,.044,.516,C.ink)
    cyl(nip,0,0,sign*1.169,.083,.059,C.brass)
    bolt(nip,0,0,sign*1.209,.049)
  }
  const spindle=buildSpindle(K,root,stock,width)
  const tape=group(root,0,0,0,true)
  box(tape,0,.085,0,1,.158,1.094,C.ivory,.013)
  for(const side of [-1,1])box(tape,0,.045,side*.548,.996,.024,.009,C.gold,0,false)
  // In the straight-on handoff the unlit face matches the original
  // input. As the sheet tilts its actual edge and shadows take over.
  const surface=new K.T.Mesh(new K.T.PlaneGeometry(1,1),
    new K.T.MeshBasicMaterial({color:0xfffcf4,transparent:true,depthWrite:false}))
  surface.rotation.x=-pi*.5
  surface.renderOrder=1
  root.add(surface)
  const ink=K.print(root,text,0,.169,0,1,1,C.ink,'y','italic 96px Georgia',()=>{})
  function wind(t,x,travel){
    const lift=smooth(.285,.727,t),align=smooth(.349,1.19,t)
    const span=mix(length,width,align)
    const inkSpan=mix(base.span,base.printWidth,align)
    const center=mid+travel,inkCenter=mix(base.start,mid,align)+travel
    const rise=.568*lift*(1-smooth(.926,1.405,t))
    const tall=mix(.15,1,lift)
    // The axle doesn't crop the sheet until the wind actually begins.
    const paper=t<1.48?span:clamp(x-center+span/2,0,span)
    tape.visible=paper>.001&&t<3.31
    tape.position.set(center+(paper-span)/2,rise,0)
    tape.scale.set(Math.max(.001,paper),tall,mix(base.depth/1.094,1,align))
    surface.visible=t<.78
    surface.material.opacity=1-smooth(.28,.78,t)
    surface.position.set(center,rise+.166*tall,0)
    surface.scale.set(span-.016,tape.scale.z*1.094-.014,1)
    const keep=t<1.48?1:clamp((x-inkCenter)/inkSpan+.5)
    ink.visible=keep>.0001&&t<3.31
    ink.position.set(inkCenter+(keep-1)*inkSpan/2,rise+.17*tall,base.z*(1-align))
    ink.scale.set(inkSpan*keep,mix(base.height,.91,align),1)
    const top=1-base.top*(1-align)/base.full
    const low=(1-(base.top+base.shown)/base.full)*(1-align)
    const uv=ink.geometry.attributes.uv
    if(t<1.22||uv.getX(1)!==keep||uv.getY(0)!==top){
      uv.setXY(0,0,top);uv.setXY(1,keep,top)
      uv.setXY(2,0,low);uv.setXY(3,keep,low);uv.needsUpdate=true
    }
  }
  // The shortest sheets have less travel. Leave a beat to read a full
  // line before the first cut. Seeking uses the same encoder as playback.
  const startFeed=5.26
  const ready=startFeed+mix(1.69,2.48,clamp(stock.width/6.46)),duration=ready+1.08
  const parked=mid-width*.28
  let lastTravel
  function dispense(spool){
    spindle(cutBed.spindle,spool.remaining,1,.22*width+docked-parked)
    nip.rotation.z=Math.min(spool.travel,stock.total+cutBed.spindle-cutBed.right-.253)/.127
    lastTravel=spool.travel
  }
  function draw(t,mobile){
    const open=smooth(.342,.882,t)
    const extend=smooth(.418,1.026,t)
    const level=cutBed.y*smooth(.467,1.50,t)
    const take=smooth(1.48,3.31,t),carry=smooth(3.55,5.06,t)
    const approach=1-smooth(1.27,1.48,t)
    const travel=.22*width*take
    const x=mix(mid+width*(.5-.78*take)+.598*approach,cutBed.spindle,carry)
    const drive=travel+Math.min(docked-parked,(cutBed.spindle-parked)*carry)
    const payout=clamp((t-startFeed)/(ready-startFeed))
    const spool=t>=startFeed?payPaper(stock,payout):null
    wind(t,x,travel)
    if(spool)dispense(spool)
    else{
      // Nothing winds or unwinds in transit. The full amount is already
      // on the core when the belt starts carrying it to the other end.
      spindle(x,take*stock.total,smooth(1.081,1.317,t),drive)
    }
    socket.visible=t>.38
    const end=mix(left+length-.31,docked,extend)
    const depth=mix(base.depth,2.286,open)
    root.position.y=level
    root.visible=t>=.207
    feed.visible=t>=.207
    for(const {side,rail} of rails){
      const deploy=smooth(.409,.883,t)
      rail.visible=deploy>.001
      rail.position.set(start,0,side*(depth/2+.05))
      rail.scale.set(end-start,.038+.962*deploy,.28+.72*deploy)
    }
    wheels.forEach((unit,i)=>{
      const x=start+1.10*(i+1)
      const show=smooth(.682+i*.042,1.015+i*.033,t)*smooth(.7,1.04,end-x)
      unit.visible=show>.005
      unit.position.set(x,-.352-(1-show)*.54,0)
      unit.rotation.z=(1-show)*pi*.88-drive/drumRadius
      unit.scale.set(show,show,depth/2.286)
    })
    plates.forEach((flap,i)=>{
      const x=start+pitch*(i-1)+drive%pitch
      const delay=.023*Math.min(i,slats)
      const swing=smooth(.371+delay,.712+delay,t)
      const lo=Math.max(start,x-pitch/2),hi=Math.min(end,x+pitch/2)
      flap.visible=hi>lo&&swing>0
      const width=Math.max(.001,(hi-lo)/pitch)
      const unfolding=.056+.944*swing
      flap.position.set((lo+hi)/2,-.039*(1-swing),depth/2)
      flap.rotation.x=-(1-swing)*1.028
      flap.scale.set(width,1,depth/2.286*unfolding)
    })
    const seat=smooth(.342,.997,t)
    const buttonScale=mix(base.diam/.55,1,seat)
    // The Send button stays on the hub after the paper has passed through.
    for(const axle of [tail,bearing]){
      axle.position.set(axle===tail?start:end,-drumRadius-(1-seat)*.43,0)
      axle.visible=seat>.025
      axle.rotation.z=-drive/drumRadius
      axle.scale.set(seat,seat,depth/2.286)
    }
    const underside=-2*drumRadius-(1-seat)*.32
    lower.visible=seat>.025
    lower.position.set(start,underside,0)
    lower.scale.set(end-start,seat,depth/2.286)
    joints.forEach((joint,i)=>{
      const x=start+pitch*(i-.5)-drive%pitch
      joint.visible=x>start&&x<end&&lower.visible
      joint.position.set(x,underside+.036*seat,0)
      joint.scale.set(1,seat,depth/2.286)
    })
    // The bridge comes out from under the cutting bed. Let it lock before
    // the leading edge of the widest sheet reaches the end roller.
    const lock=smooth(1.434,2.128,t)
    coupler.visible=lock>0
    coupler.scale.x=Math.max(.001,lock)
    coupler.position.x=docked+gap*(1-lock)
    const brace=smooth(1.886,2.24,t)
    pier.visible=brace>0
    pier.scale.y=brace
    const swing=smooth(.359,.766,t)
    const release=.26*smooth(.253,.434,t)*(1-smooth(.688,.837,t))
    cap.position.set(mix(base.hub,end,seat),
      mix(.178,-drumRadius,smooth(.731,.997,t))+.618*Math.sin(pi*seat)+release,
      mix(base.hubZ,1.539,swing)+.12*Math.sin(pi*swing))
    cap.rotation.set(-pi*.5*(1-seat),0,-pi*.5*seat-drive/drumRadius,'XYZ')
    cap.scale.setScalar(buttonScale)
    guides.forEach(({xx,foot,shaft,mount},i)=>{
      const locked=smooth(.692+i*.067,1.045+i*.091,t)*smooth(.292,.609,end-xx)
      foot.visible=mount.visible=locked>.001
      foot.position.y=-1.949-level
      foot.scale.set(locked,1,locked)
      shaft.scale.y=.138+level
      mount.scale.set(locked,1,locked)
    })

    // Keep the lens with the spindle through the wind-up, follow the
    // carriage across the table, then open the shot for the entire line.
    const orient=smooth(.284,1.029,t)
    const zoom=smooth(.303,1.234,t)
    const reveal=smooth(ready+.21,duration,t)
    const winding=smooth(1.42,3.39,t)
    const close=smooth(1.72,3.49,t)*(1-smooth(3.67,5.6,t))
    const feedMove=smooth(startFeed-.34,ready,t)
    const aim=mix(mid,parked,winding)
    const landing=cutBed.spindle-2.32
    const follow=mix(aim,landing,carry)+1.29*Math.sin(pi*carry)
    const aimX=mix(follow,cutBed.x-.29,feedMove)
    const angle=mix(mix(mobile?-.16:.237,.395,close),mobile?-.04:.131,feedMove)
    const tilt=mix(mix(.75,.443,close),.772,feedMove)
    const breadth=mix(mix(mobile?8.57:9.87,mobile?5.18:7.35,close),mobile?9.83:11.58,
      smooth(4.02,5.97,t))+1.8*Math.sin(pi*carry)**2
    const bridgeLift=1.67*(1-smooth(4.71,5.53,t))
    return {spool,bridgeLift,
      x:aimX,y:level+.55*winding+.17*carry-.28*feedMove,
      a:orient*angle,e:mix(pi*.5-.00001,tilt,orient),unit:base.unit,closeWidth:breadth,
      sourceX:base.cx,sourceY:base.cy,orient,zoom,reveal}
  }
  function settle(){draw(duration,false)}
  function advance(frame){
    if(frame.batch&&(frame.drain!==undefined||frame.spool.travel!==lastTravel))dispense(frame.spool)
  }
  return {draw,measure,ready,duration,left,settle,advance}
}
