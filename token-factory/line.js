function buildConveyor(K,root){
  const {C,group,box,poly,cyl,bolt,print,travel}=K
  const pitch=.55,turn=2*pitch,r=turn/Math.PI,h=.036
  const spindles=[]
  function shaft(parent,x){
    const wheel=group(parent,x,-r,0,true)
    spindles.push(wheel)
    cyl(wheel,0,0,0,r-2*h,2.29,C.navy)
    cyl(wheel,0,0,0,.134,2.56,C.ink)
    for(const s of [-1,1]){
      const hub=group(wheel,0,0,1.268*s)
      if(s<0)hub.rotation.y=Math.PI
      cyl(hub,0,0,.036,.34,.092,C.gold)
      cyl(hub,0,0,.108,.255,.053,C.red)
      bolt(hub,0,0,.134,.119,'z',C.ivory)
      for(let j=0;j<4;j++){
        const a=Math.PI*j/2
        cyl(hub,.205*Math.cos(a),.205*Math.sin(a),.14,.034,.021,C.navy,'z',8,false)
      }
    }
  }
  function supports(belt,lo,hi,feet){
    const mid=(lo+hi)/2,length=hi-lo
    const first=feet[0],last=feet[feet.length-1]
    for(const s of [-1,1]){
      box(belt,mid,-r,1.199*s,length,.558,.098,C.navy)
      box(belt,mid,-r,1.25*s,length-.4,.288,.033,C.blue,0,false)
      for(let j=Math.floor(lo/turn)+1;j*turn<hi-.25;j++){
        const x=j*turn
        cyl(belt,x,-r,1.274*s,.158,.051,C.ink,'z',18,false)
        cyl(belt,x,-r,1.31*s,.102,.03,C.brass,'z',12,false)
        cyl(belt,x,-r,1.33*s,.042,.026,C.navy,'z',8,false)
      }
      box(belt,(first+last)/2,-1.385,.85*s,last-first,.143,.143,C.blue)
      for(const x of feet){
        const z=.85*s
        box(belt,x,-1.807,z,.818,.255,.615,C.navy,.039)
        box(belt,x,-1.67,z,.64,.109,.55,C.brass,.02)
        poly(belt,[[x-.24,-1.65],[x+.24,-1.65],[x+.18,-1.021],[x+.49,-.803],
                   [x-.49,-.803],[x-.18,-1.021]],z,.38,C.blue)
        bolt(belt,x,-1.378,z+.19,.085)
        box(belt,x,-.794,.932*s,1.063,.134,.68,C.ink,.026)
        box(belt,x,-.666,1.206*s,.81,.197,.111,C.navy,.015)
      }
    }
  }
  // A rigid .527-wide plate would catch the edge of the table on the
  // turn. Five hinged leaves keep even its corners inside the .36 gap.
  const leaf=.527/5,tip=leaf/2,heel=tip*(1-2*h/r)
  function tread(parent,x,pinned){
    const piece=poly(parent,[[-tip,0],[-heel,-2*h],[heel,-2*h],[tip,0]],0,2.286,C.slate,0,false)
    piece.position.x=x
    if(pinned)for(const z of [-1.051,1.051])cyl(parent,x,0,z,.046,.008,C.ink,'y',8,false)
  }
  function conveyor(lo,hi,feet){
    const belt=group(root),count=Math.round((hi-lo)/pitch)
    supports(belt,lo,hi,feet)
    shaft(belt,lo);shaft(belt,hi)
    const hubs=spindles.splice(0)
    // The two straight runs each bake into one moving mesh. At every
    // pitch boundary a full plate trades places with one at each end.
    const top=group(belt,lo,0,0,true),back=group(belt,hi,-2*r,0,true)
    back.rotation.z=-Math.PI
    for(const run of [top,back]){
      for(let j=1;j<count;j++)for(let k=-2;k<=2;k++)tread(run,j*pitch+k*leaf,k===0)
    }
    const links=[]
    for(const x of [hi,lo]){
      const end=group(belt,x,-r,0)
      if(x===lo)end.rotation.z=-Math.PI
      for(let j=0;j<=2;j++)for(let k=-2;k<=2;k++){
        const hinge=group(end,0,0,0,true)
        tread(hinge,0,k===0)
        links.push({hinge,offset:j*pitch+k*leaf})
      }
    }
    return (dx,shock=0)=>{
      for(const wheel of hubs)wheel.rotation.z=-dx/r
      top.position.y=shock*.19
      const phase=dx-pitch*Math.round(dx/pitch)
      top.position.x=lo+phase
      back.position.x=hi-phase
      for(const {hinge,offset} of links){
        const d=offset+phase,u=Math.min(turn,Math.max(0,d)),a=u/r
        hinge.position.set(r*Math.sin(a)+(d-u)*Math.cos(a),r*Math.cos(a),0)
        hinge.rotation.z=-a
      }
    }
  }
  // The receiving belt starts directly below the outboard end of the
  // upper bed. Keep its phase continuous through the first staging belt.
  const incoming=conveyor(plant.knife-6.05,plant.knife+.55,
    [plant.knife-5.35,plant.knife-2.70,plant.knife-.2])
  const indexStock=buildCutBed(K,root)
  const printing=conveyor(1.10,3.85,[1.5,3.4])
  const outgoing=conveyor(20.9,26.4,[21.45,25.3])
  for(const [x,w] of [[plant.knife+.99,.18],[.623,.226],[20.50,.06]]){
    box(root,x,-.06,0,w,.12,2.29,C.steel)
  }
  const beds=buildBuffers(K,root)
  const sweep=buildEscapement(K,root)
  // The pickup conveyor and setting bench share a frame, but the
  // tabletop starts beyond the turning slats. Leave the throat open.
  const table=group(root,12.65,0,0)
  const edge=byteRun.bench-table.position.x, width=1.84-edge, center=edge+width/2
  box(table,center,-.269,0,width,.26,3.5,C.blue,.035)
  box(table,center,-.07,0,width,.14,3.5,0xe4bf80,.016)
  box(table,edge-.114,-.406,0,.30,.07,3.24,C.ink,.012)
  for(const s of [-1,1]){
    // The fixed ruler belongs to the gold bed. End the blue side rail
    // at the drum so the two decks read separately, even from the front.
    const rule=print(table,'',center,0,1.628*s,width-.12,.153,C.navy,'y','bench rule',(ctx,w,h)=>{
      ctx.scale(w/(width-.12),h/.153)
      ctx.translate((width-.12)*.5,0)
      ctx.fillRect(-.688,.114,1.376,.012)
      for(let i=-5;i<=5;i++){
        const major=i%5===0,w=major?.025:.015,height=major?.097:.049
        ctx.fillRect(i*.1375-w/2,.117-height,w,height)
      }
      ctx.lineWidth=.019
      for(const x of [-.767,.767]){
        ctx.beginPath();ctx.arc(x,.076,.046,0,2*Math.PI);ctx.stroke()
        ctx.fillRect(x-.011,.065,.022,.022)
      }
    })
    rule.material.polygonOffsetUnits=-2
    if(s<0)rule.rotation.z=Math.PI
    box(table,0,-.526,1.506*s,3.38,.296,.331,C.navy,.032)
    box(table,0,-.542,1.672*s,2.06,.112,.027,C.blue,.011,false)
    box(table,-.991,-.343,s*1.623,1.65,.118,.229,C.navy,.013)
    for(let k=0;k<3;k++){
      box(table,-1.55+.48*k,-.002,s*1.64,.25,.004,.037,C.brass,0,false)
    }
    for(const x of [-1.265,1.265]){
      const z=1.25*s
      const leg=group(table,x,0,z)
      box(leg,0,-1.807,0,.779,.255,.641,C.navy,.038)
      box(leg,0,-1.654,0,.611,.112,.521,C.gold,.021)
      poly(leg,[[-.24,-1.602],[.24,-1.602],[.179,-.94],[.378,-.644],
                [-.378,-.644],[-.179,-.94]],0,.442,C.blue,.023)
      box(leg,0,-.496,0,.839,.269,.634,C.blue,.032)
      bolt(table,x,-.526,1.672*s,.081)
    }
  }
  for(const x of [-1.265,1.265])box(table,x,-1.394,0,.18,.172,2.5,C.navy,.025)

  // Empty collection well. Only coins struck during this run fill it.
  const tray=group(root,trayX,-1.95,0)
  cyl(tray,0,.07,0,1.049,.14,C.navy,'y',44)
  // A real bore for the stack. A descending coin clears the lip
  // before the next one sits in the same opening.
  K.collar(tray,0,.19,0,.926,.747,.10,C.gold).rotation.x=-Math.PI/2
  K.collar(tray,0,.303,0,.88,.747,.126,C.blue).rotation.x=-Math.PI/2
  const seat=group(tray,0,.3545,0,true)
  cyl(seat,0,-.008,0,.737,.016,C.navy,'y',48)
  K.torus(seat,0,-.002,0,.562,.011,C.ink,'y')
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3+.42
    cyl(tray,Math.cos(a)*.803,.698,Math.sin(a)*.803,.053,.851,C.navy,'y',10)
  }
  buildFrames(K,root)
  return (frame,sunk=0)=>{
    seat.position.y=.3545-.197*(sunk-Math.floor(sunk))
    indexStock(frame.spool?.travel||0)
    incoming(frame.buffers?.[0].distance??0)
    printing((frame.feed||0)*1.45)
    outgoing(frame.belt||0,frame.strike?.shake)
    beds(frame.buffers)
    if(frame.lanes){
      const {batch,ms}=frame.lanes[3]
      sweep({batch,ms,sweep:frame.sweep,stampOffset:frame.stampOffset})
    }else sweep(frame)
  }
}


const mod=(n,k)=>((n%k)+k)%k

const stackX=plant.knife-3.95,trayX=plant.tray
// A narrow, solid feed bed sits above the receiving belt. The first
// group projects off its left lip and falls clear of both rail runners.
function buildCutBed(K,root){
  const {C,group,box,bolt,cyl}=K
  const bed=group(root,cutBed.x,cutBed.y,0,true)
  bed.userData.station=0
  const span=cutBed.right-cutBed.left
  // Feed rollers sit flush in the deck. The leading end is still driven
  // even when the last few groups have completely left the spindle.
  const radius=.084,rollers=[]
  box(bed,0,-.182,0,span,.022,1.601,C.navy,.005)
  let cursor=-span/2+.174
  const gap=.098
  function panel(end){
    const center=(end+cursor)/2, width=end-cursor
    box(bed,center,-.101,0,width,.142,1.597,C.navy,.004,false)
    box(bed,center,-.016,0,width,.032,1.591,C.slate,.004,false)
  }
  for(let i=0;i<8;i++){
    const x=-span/2+.363+i*(span-.56)/7
    panel(x-gap)
    const drum=group(bed,x,-radius,0,true)
    drum.userData.station=0
    cyl(drum,0,0,0,radius,1.541,C.blue,'z',20,false)
    for(const side of [-1,1]){
      cyl(drum,0,0,.747*side,radius+.001,.051,C.brass,'z',20,false)
      cyl(drum,0,0,.798*side,.032,.067,C.navy,'z',8,false)
    }
    for(let n=0;n<4;n++){
      const rib=group(drum)
      rib.rotation.z=n*Math.PI/2
      box(rib,0,radius-.003,0,.012,.006,1.436,C.steel,0,false)
    }
    rollers.push({drum,at:cutBed.spindle-cutBed.x-x})
    cursor=x+gap
  }
  panel(span/2)
  box(bed,-span/2+.087,-.105,0,.174,.134,1.589,C.navy,.005)
  // A brass anvil directly underneath the cutting edge.
  box(bed,-span/2+.087,-.019,0,.174,.039,1.589,C.gold,.005)
  for(const side of [-1,1]){
    const rail=group(bed,0,0,side*.946)
    box(rail,0,-.11,0,span,.152,.309,C.navy,.009)
    box(rail,0,-.017,0,span,.034,.254,C.steel,0,false)
    box(rail,0,-.113,side*.164,span,.053,.031,C.brass,0,false)
    for(const end of [-1,1]){
      const x=end*(span/2-.256)
      box(rail,x,-.239,side*.245,.246,.174,.8,C.navy,.018)
      box(rail,x,-.882,side*.545,.164,1.47,.158,C.blue,.011)
      box(rail,x,-1.482,side*.436,.311,.377,.356,C.navy,.018)
      for(const y of [-.32,-1.291])box(rail,x,y,side*.545,.203,.057,.209,C.brass,.007)
      for(const h of [-.22,-1.49]){
        const hub=group(rail,x,h,side*(h===-.22?.649:.61))
        if(side<0)hub.rotation.y=Math.PI
        bolt(hub,0,0,0,.066)
      }
    }
    box(rail,-span/2+.069,-.099,side*.179,.138,.192,.037,C.red,.008)
    for(let j=1;j<span*4;j++){
      box(rail,-span/2+j*.25,-.095,side*.182,.019,j%4?.045:.105,.009,C.navy,0,false)
    }
  }
  return travel=>{
    for(const {drum,at} of rollers)drum.rotation.z=Math.max(0,travel-at)/radius
  }
}

function buildPieces(K,feed,run,flow){
  const {C,group,cyl,torus,box,print,smooth,travel,clamp}=K
  const {groups,tokens,glyph}=run
  const shadowInk=new K.T.MeshBasicMaterial({color:C.ink,transparent:true,opacity:.16,depthWrite:false})
  const shadowPlane=new K.T.PlaneGeometry(1,1.14)
  function shade(parent){
    const plane=new K.T.Mesh(shadowPlane,shadowInk)
    plane.rotation.x=-Math.PI/2
    parent.add(plane)
    return plane
  }
  // Stamped metal and bit patterns share buffers across the entire prompt.
  // Only the paper labels and the transforms differ from one use to another.
  const forms=new Map()
  function casting(parent,key,build){
    if(!forms.has(key)){
      const model=new K.T.Group()
      build(model)
      K.bake(model)
      forms.set(key,model)
    }
    const part=forms.get(key).clone()
    parent.add(part)
    return part
  }
  function lettering(g,word,w,h,y){
    const code=word.startsWith('0x')
    return print(g,word,0,y,0,w,h,code?C.red:C.ink,'y',code?'bold 78px Menlo,monospace':'bold italic 103px Georgia')
  }
  // One uninterrupted top surface and one set of labels. A card gets
  // its own body only at contact, with identical edges and type position.
  function paperBody(parent){
    return casting(parent,'web',part=>{
      box(part,0,.085,0,1,.158,1.094,C.ivory,.013)
      for(const side of [-1,1])box(part,0,.045,side*.548,.996,.024,.009,C.gold,0,false)
    })
  }
  function makeTicket(g,i){
    const sheet=group(feed,0,0,0,true)
    const paper=paperBody(sheet),shadow=shade(feed)
    const inkWidth=g.paperWidth-.126
    const label=lettering(sheet,g.word,inkWidth,.703,.169)
    const notch=group(sheet,g.paperWidth/2-.015,.168,0,true)
    for(const side of [-1,1])box(notch,0,0,side*.46,.028,.005,.138,C.red,0,false)
    const seed=i*17.43+g.bytes[0]*.17
    return {sheet,paper,shadow,label,inkWidth,notch,g,dz:.139*Math.sin(seed+.51),yaw:.079*Math.cos(seed+.11)}
  }
  const tickets=groups.map(makeTicket)
  const web=group(feed,0,0,0,true),stock=paperBody(web)
  const guide=group(feed,0,cutBed.y+.168,0,true)
  for(let i=-4;i<=4;i++)box(guide,0,0,i*.112,.021,.004,.059,C.red,0,false)

  function cropInk(item,lo,hi){
    const {label,inkWidth:w}=item
    const a=clamp(lo/w+.5),b=clamp(hi/w+.5)
    label.visible=b>a
    if(!label.visible)return
    label.position.x=(a+b-1)*w*.5
    label.scale.x=b-a
    if(a===item.lo&&b===item.hi)return
    item.lo=a;item.hi=b
    const uv=label.geometry?.attributes.uv
    if(uv){
      for(let i=0;i<4;i++)uv.setX(i,i%2?b:a)
      uv.needsUpdate=true
    }
  }
  function feedPaper(frame){
    const {separated,slice,cut,ms=0,spool}=frame
    const batch=frame.parallel?.batch??frame.batch??run.batches[0]
    const jobs=frame.jobs||run.jobs
    const first=jobs[separated]
    // Read both ends of the exposed stock from its one material axis.
    // Across a cut only the leading piece changes from web to loose card.
    const edge=first&&spool?cutBed.spindle+first.g.along-first.g.paperWidth*.5-spool.travel:cutBed.spindle
    const end=spool?cutBed.spindle+Math.min(0,groups[0].stock.total-spool.travel):edge
    web.visible=!!spool&&end>edge+.00001
    if(web.visible){
      web.position.set((edge+end)/2,cutBed.y,0)
      stock.scale.x=end-edge
    }
    guide.visible=!!cut?.seams.length&&frame.mark>0&&slice<.5
    if(guide.visible){
      guide.position.x=cut.seams[0]
      guide.scale.z=frame.mark
    }
    tickets.forEach((item,i)=>{
      const {g,sheet,paper,shadow}=item
      const half=g.paperWidth*.5
      const task=jobs[i]
      const attached=i>=separated
      shadow.visible=false
      sheet.visible=!!spool&&ms<task.roll.work&&(attached||frame.lanes!==undefined||task.batchId===batch.id)
      if(!sheet.visible)return
      paper.visible=!attached
      if(attached){
        const center=cutBed.spindle+g.along-spool.travel
        const hi=Math.min(half,cutBed.spindle-center)
        sheet.visible=hi>-half
        if(!sheet.visible)return
        sheet.position.set(center,cutBed.y,0)
        sheet.scale.set(1,1,1)
        sheet.rotation.set(0,0,0)
        item.notch.visible=g.seams.length>0&&hi>=half
        cropInk(item,-half,hi)
        return
      }
      // The severed piece tips free. Gravity, two small bounces,
      // then tread motion. The slight yaw persists until the roller grips.
      const t=ms-task.cut.work-task.cut.drop
      const fall=clamp(t/421),free=smooth(195,681,t)
      const hop=Math.sin(Math.PI*clamp((t-421)/159))
      const settle=Math.sin(Math.PI*clamp((t-580)/102))
      const h=cutBed.y*(1-fall*fall)+.089*hop+.023*settle
      const center=paperPosition(task,ms,frame.travel.paper-(task.cut.drive||0))
      const grip=1-smooth(.22,1.45,center)
      const yaw=item.yaw*free*grip
      const x=center-.063*Math.sin(Math.PI*fall)+.046*free*grip
      const left=-half,right=Math.min(half,inlet-x)
      if(right<=left){sheet.visible=false;return}
      sheet.position.set(x,h,item.dz*free*grip)
      sheet.scale.set(1,1,1)
      sheet.rotation.set(.033*hop,yaw,.094*Math.sin(Math.PI*fall)+.052*hop-.013*settle,'YXZ')
      paper.position.x=(left+right)/2
      paper.scale.x=right-left
      item.notch.visible=false
      cropInk(item,left,right)
      shadow.visible=true
      shadow.position.set(x+paper.position.x+.03,.003,sheet.position.z-.025)
      shadow.scale.x=right-left
      shadow.rotation.z=yaw
    })
  }
  const inlet=plant.drum-.41
  function coinBlank(g){
    cyl(g,0,0,0,.706,.125,C.gold,'y',48)
    cyl(g,0,.067,0,.65,.026,C.brass,'y',48)
    torus(g,0,.077,0,.627,.026,C.red,'y')
    torus(g,0,.079,0,.57,.009,C.gold,'y')
    torus(g,0,-.067,0,.63,.022,C.brass,'y')
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18
      box(g,Math.cos(a)*.707,0,Math.sin(a)*.707,.015,.087,.026,C.brass,0,false).rotation.y=-a
    }
  }
  function engrave(coin,word,z,width,height,color,font){
    // Optical centering makes a single digit and a four-digit ID share
    // the same cap height. Long labels fit inside the inner annulus.
    print(coin,word,0,.086,z,width,height,color,'y',font,(ctx,w,h)=>{
      ctx.font=font
      const m=ctx.measureText(word)
      const top=m.actualBoundingBoxAscent,bottom=m.actualBoundingBoxDescent
      const span=m.actualBoundingBoxRight+m.actualBoundingBoxLeft
      const sy=(h-12)/Math.max(top+bottom,color===C.ink?1:65)
      ctx.translate(w/2,h/2)
      ctx.scale(Math.min(sy*1.14,(w-12)/Math.max(1,span)),sy)
      const x=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,y=(top-bottom)/2
      ctx.fillStyle='#fff3c8'
      ctx.fillText(word,x+1.8,y+3)
      ctx.fillStyle=color===C.ink?'#192b3c':'#87283b'
      ctx.fillText(word,x,y)
    })
  }
  const coins=tokens.map(d=>{
    const coin=casting(feed,'coin',coinBlank)
    coin.userData.station=3;coin.userData.coin=d.index
    engrave(coin,String(d.id),-.105,.972,.415,C.ink,'bold 112px Georgia,serif')
    engrave(coin,d.word,.276,.792,.195,C.red,
      d.word.startsWith('0x')?'bold 88px Menlo,monospace':'bold italic 99px Georgia,serif')
    const verso=print(coin,String(d.id),0,-.070,0,.955,.451,C.ink,'y','bold 97px Menlo')
    verso.rotation.x=Math.PI/2
    return coin
  })
  // One moving reflection for the coin leaving the die. Keep it in
  // coin space so rotating the camera cannot drag it across the belt.
  const shine=new K.T.Mesh(new K.T.PlaneGeometry(1.43,1.43),new K.T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{sweep:{value:0}},
    vertexShader:`varying vec2 xy;
      void main(){xy=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 xy;uniform float sweep;
      void main(){
        float d=length(xy),u=xy.x-.52*xy.y-mix(-1.55,1.55,sweep);
        float bright=.32*exp(-19.*u*u)+.48*exp(-460.*u*u);
        float face=mix(.51,1.,smoothstep(.78,.92,d));
        gl_FragColor=vec4(1.,.976,.8,face*bright*(1.-smoothstep(.95,1.,d)));
      }`
  }))
  shine.renderOrder=4
  shine.rotation.x=-Math.PI*.5
  feed.add(shine)
  // After the fifth coin the well depresses as each new one arrives.
  // Rewinding reconstructs the visible stack without minting any duplicates.
  function deliver(coin,j,ms,strike,sunk,stamp){
    const {work,ready,end}=stamp
    const age=ms-work
    const spin=smooth(ready+260,end,ms),turn=smooth(end+420,end+1100,ms)
    const tip=1.07*(spin-turn)
    const rim=.71*Math.abs(Math.sin(tip))+.09*Math.abs(Math.cos(tip))
    const drop=clamp((ms-end-906)/423)
    const spring=.069*Math.sin(Math.PI*clamp((ms-end-1329)/208))
    const seat=-1.5955+.089+(j-sunk)*.197
    const arch=.31*Math.sin(Math.PI*clamp((ms-end-420)/909))
    const exit=age<2050?strike.push:ejectTravel
    const x=plant.die+exit+2.2*smooth(ready,end,ms)+(trayX-plant.stand)*turn
    coin.position.set(x,rim+.137*Math.sin(Math.PI*spin)+arch-(.09-seat)*drop*drop+spring+
      (age<2050?strike.lift:0),0)
    if(age>1270&&age<1720){
      shine.visible=true
      shine.position.copy(coin.position)
      shine.position.y+=.105
      shine.material.uniforms.sweep.value=(age-1270)/450
    }
    coin.rotation.set(tip,2*Math.PI*spin,0,'YXZ')
  }
  // Each row follows the input order across the workbench. Individual
  // bytes never change gauge. Closing a gap removes just the air between
  // two parts. Untouched letters keep their own places in the fixture.
  function blank(row,start,end,byte,children){
    const part=casting(feed,byte===undefined?'joined':'byte'+byte,m=>{
      // The rolled stock stays blue through the flip. A chamfered
      // enamel face and a brass seam distinguish it from the paper,
      // even on edge. Keep the two contact planes at their old heights.
      const blank=group(m)
      blank.rotation.x=-Math.PI*.5
      const octagon=[[-.42,-.49],[.42,-.49],[.49,-.42],[.49,.42],
        [.42,.49],[-.42,.49],[-.49,.42],[-.49,-.42]]
      K.poly(blank,octagon,.029,.1,0x2c5873,.01)
      K.poly(blank,octagon,-.034,.026,C.brass,.007,false)
      K.poly(blank,octagon,-.059,.027,C.navy,.008,false)
      for(const s of [-1,1])box(m,0,.079,s*.408,.807,.003,.024,0x86aec1,0,false)
      if(byte!==undefined)for(let col=0;col<8;col++){
        const on=(byte>>(7-col))&1
        box(m,(3.5-col)*.113,on?-.077:-.075,0,.081,on?.014:.009,on?.68:.42,on?C.brass:C.slate,0,false)
      }
    })
    const width=row.unit*(row.marker?1:end-start)
    const x=row.marker?0:((start+end)/2-row.middle)*row.pitch
    const word=glyph(row.bytes.slice(start,end))
    // Reuse the actual letter impressions after contact. A sequence of
    // partial UTF-8 bytes can resolve into a new glyph at a join.
    const marks=[]
    if(children&&children.map(c=>c.word).join('')===word){
      for(const child of children){
        const offset=(child.start-start)*row.unit+(child.width-width)/2
        for(const mark of child.marks){
          const copy=mark.clone()
          copy.position.x=(offset+mark.position.x*child.width)/width
          copy.scale.x*=child.width/width
          part.add(copy);marks.push(copy)
        }
      }
    }else{
      const code=word.startsWith('0x')
      const label=print(part,word,0,.084,0,.96,.72,code?0xffda91:0xfffae7,'y',
        code?'bold 82px Menlo,monospace':'bold 106px Georgia,serif')
      if(!code&&end===start+1)label.scale.x=Math.min(1.41,.84/width)
      marks.push(label)
    }
    const shadow=shade(feed)
    part.scale.set(width,1,row.depth)
    part.visible=shadow.visible=false
    return {part,shadow,start,end,word,x,width,row,marks}
  }
  const mix=(a,b,t)=>a+(b-a)*t
  const jig=2.545,park=[1.36,2.42,-.46]
  function pose(node,x,z,angle=0,lift=0,yaw=0){
    const {part,shadow,width,row}=node
    part.visible=shadow.visible=true
    const edge=Math.abs(Math.sin(angle))
    const y=.006+.079*Math.abs(Math.cos(angle))+.5*width*edge+.017*edge*edge+lift
    part.position.set(x+11,y,z)
    part.rotation.set(0,yaw,angle,'YXZ')
    shadow.position.set(x+11+.028+.12*lift,.002,z-.023-.065*lift)
    shadow.rotation.z=yaw
    shadow.scale.set(width*(1-.66*edge*edge)+.018,row.depth/1.094,1)
  }
  function seated(node){pose(node,jig+node.x,node.row.z)}
  function landed(node){pose(node,node.drop.x,node.drop.z,0,0,node.drop.yaw)}
  // Settle a random layout once per send. A seek replays the same throws.
  // Project onto each tile's two axes and separate along the shortest
  // overlap. This leaves space for angled corners to interleave.
  function separate(a,b){
    const dx=b.x-a.x,dz=b.z-a.z
    const c=Math.abs(Math.cos(a.yaw-b.yaw)),s=Math.abs(Math.sin(a.yaw-b.yaw))
    let gap=Infinity,ux,uz
    for(const p of [a,b]){
      const q=p===a?b:a
      for(const axis of p.axes){
        const {x,z,r,other}=axis
        const along=dx*x+dz*z
        const overlap=r+c*q[axis.size]+s*q[other]+.037-Math.abs(along)
        if(overlap<=0)return false
        if(overlap>=gap)continue
        gap=overlap
        ux=along<0?-x:x;uz=along<0?-z:z
      }
    }
    const step=(gap+.001)*.5
    a.x-=ux*step;a.z-=uz*step
    b.x+=ux*step;b.z+=uz*step
    return true
  }
  // Keep both the landing and pickup within the flat section, with
  // the same scatter relative to the centre of every belt pocket.
  const pocket=pickupX-11
  // Leave the turning tile's front corner clear. As the kicker lifts,
  // the outer face sweeps beyond the flat end of the ribbon.
  const spread=Math.min(landingX-byteRun.start,byteRun.end-pickupX)-.073
  // Assign loose landing spots once, before any tile leaves the rollers.
  // Two shoes must be able to lift straight up and open sideways without
  // crossing. Neither the future token IDs nor the merge rules pick a pair.
  function placeDrops(leaves,drops){
    const slots=drops.slice().sort((a,b)=>a.x-b.x)
    const n=Math.floor(slots.length/2)
    const left=slots.slice(0,n),right=slots.slice(slots.length-n)
    for(let i=0;i<n;i++){
      const a=left.pop()
      let best=-1,cost=Infinity
      for(let j=0;j<right.length;j++){
        const b=right[j],dx=b.x-a.x,dz=Math.abs(b.z-a.z)
        if(dx<.226||dz>1.58)continue
        if(dx<a.halfX+b.halfX+.012&&dz<a.halfZ+b.halfZ+.012)continue
        const d=dz+.19*Math.abs(dx-.73)
        if(d<cost){cost=d;best=j}
      }
      if(best<0)return false
      const b=right.splice(best,1)[0]
      const one=leaves[2*i],two=leaves[2*i+1]
      const forward=one.x<=two.x
      one.drop=forward?a:b
      two.drop=forward?b:a
    }
    if(slots.length%2)leaves.at(-1).drop=slots[n]
    return true
  }
  function scatter(leaves,rows){
    const random=(lo,hi)=>lo+(hi-lo)*Math.random()
    const side=()=>Math.random()<.5?-1:1
    // Leave the flipper and the setting bed clear. Loose groups have
    // room for a wider spin; crowded ones need a flatter landing.
    for(let attempt=0;attempt<6&&leaves.length<=16;attempt++){
      const drops=leaves.map(node=>{
        const w=node.width/2,d=node.row.depth/2
        const yaw=side()*random(.22,.77)*(1-attempt*.085)
        const c=Math.cos(yaw),s=Math.sin(yaw)
        return {x:pocket+random(-.65,.65),z:random(-1.27,1.27),yaw,w,d,
          axes:[{x:c,z:-s,r:w,size:'w',other:'d'},{x:s,z:c,r:d,size:'d',other:'w'}],
          halfX:c*w+Math.abs(s)*d,halfZ:c*d+Math.abs(s)*w,limit:Math.min(1.294,1.492-c*d-Math.abs(s)*w)}
      })
      for(let pass=0;pass<45;pass++){
        let moved=false
        for(const [i,p] of drops.entries()){
          p.x=clamp(p.x,pocket-spread+p.halfX,pocket+spread-p.halfX)
          p.z=clamp(p.z,-p.limit,p.limit)
          for(let j=0;j<i;j++)if(separate(p,drops[j]))moved=true
        }
        if(moved)continue
        if(placeDrops(leaves,drops))return
        break
      }
    }
    // Crowded prompts use shuffled pockets. Each has a guaranteed
    // clearance budget even for hundreds of narrow UTF-8 fragments.
    const cells=Array.from({length:rows},(_,i)=>i)
    const pitch=2.64/rows
    for(let i=0;i<leaves.length;i+=2){
      const row=cells.splice(Math.floor(Math.random()*cells.length),1)[0]
      const first=leaves[i],second=leaves[i+1]
      const left=second?(first.x<=second.x?-1:1):side()
      for(const node of second?[first,second]:[first]){
        const w=node.width,d=node.row.depth
        const maxTurn=Math.min(.64,(pitch-d)*.73/w,(.698-w)*.88/d)
        const yaw=side()*maxTurn*random(.45,1)
        const dx=Math.min(.243,(.702-w-d*Math.abs(yaw))*.47)
        const dz=(pitch-d-w*Math.abs(yaw))*.4
        node.drop={x:pocket+(node===first?left:-left)*.3675+random(-dx,dx),yaw,
          z:(row-(rows-1)/2)*pitch+random(-dz,dz)}
      }
    }
  }
  function prepare(g){
    const leaves=[],nodes=[]
    const stride=rowPitch(g.tokens.length)
    const count=g.work.pieces, rows=Math.ceil(count/2), unit=byteGauge(g)
    // Read the strip in order. All bytes in a group have the same gauge
    // and the same gap. Only overlong runs wrap to a new line on the jig.
    // Keep a join across a line break together as on a typesetter's galley.
    const lines=[]
    let start=0
    for(let i=1;i<=count;i++){
      if(i-start<12&&i<count)continue
      let end=i
      while(end<count&&g.merges.some(m=>m.start<end&&end<m.end))end--
      lines.push({start,end})
      start=end
      i=end
    }
    const depth=Math.min(.88*stride,.74*2.64/rows,.86,2.45/lines.length)
    const pitch=unit+Math.min(.255,(1.68-unit*Math.min(count,12))/Math.max(1,Math.min(count,12)-1))
    const linePitch=Math.min(1,2.55/lines.length)
    lines.forEach(({start,end},i)=>{
      const row={bytes:g.bytes,marker:g.special,unit,pitch,middle:(start+end)/2,z:(i-(lines.length-1)/2)*linePitch,depth}
      if(g.special)leaves.push(blank(row,0,g.bytes.length))
      else for(let k=start;k<end;k++)leaves.push(blank(row,k,k+1,g.bytes[k]))
    })
    scatter(leaves,rows)
    const picks=[]
    for(let i=0;i<count;i+=2){
      const first=leaves[i],second=leaves[i+1]
      first.pick=picks.length
      if(second)second.pick=picks.length
      // When a row wraps the next position is back on the left.
      // The last unpaired byte rides the nearer pad, its partner raised.
      const left=second?first.x<=second.x:first.drop.x<=pocket
      const pair=left?[first,second]:[second,first]
      const base=(n,place)=>place?jig+n.x:n.drop.x
      const grip=place=>{
        const [a,b]=pair,x=base(first,place)
        const z=n=>place?n.row.z:n.drop.z
        return [a?base(a,place):Math.max(.22,x-.72),
          b?base(b,place):Math.max(1.58,x+.72),z(a||b),z(b||a)]
      }
      const from=grip(false),to=grip(true)
      // Fan out just enough for even the longest corner to turn freely.
      const spread=second?Math.hypot(unit,depth)+.054:0
      picks.push({pair,from,to,spread})
    }
    nodes.push(...leaves)
    const live=leaves.slice()
    const operations=g.merges.map(rule=>{
      const at=live.findIndex(node=>node.start===rule.start)
      const left=live[at],right=live[at+1]
      const result=blank(left.row,rule.start,rule.end,undefined,[left,right])
      const rest=live.filter(node=>node!==left&&node!==right)
      const clear=right.x-left.x-result.width/2
      // Close only the air between the parts. Both shoes and both
      // tiles follow the same displacements until the faces meet.
      const dl=clear*right.width/result.width, dr=-clear*left.width/result.width
      const grip=t=>[jig+left.x+dl*t-left.width*.31,jig+right.x+dr*t+right.width*.31,left.row.z]
      live.splice(at,2,result)
      nodes.push(result)
      return {left,right,result,rest,dl,dr,from:grip(0),to:grip(1)}
    })
    // The press queue is a different fixture. Give it a lane per token
    // only after all of the actual pair operations have completed.
    const queue=live.map((node,i)=>({...node,row:{...node.row,z:((live.length-1)/2-i)*stride}}))
    const dogs=queue.map(node=>buildFeedDog(K,feed,node))
    const cross=buildCrossFeed(K,feed,live.length,depth)
    return {g,nodes,leaves,picks,operations,final:live,queue,dogs,cross}
  }
  const sets=groups.map((g,i)=>Array.from({length:flow?.copies[i]||1},()=>prepare(g)))
  const batches=sets.map(s=>s[0]),allSets=sets.flat()
  // Center the landing scatter inside the empty pocket by the flipper,
  // even when the three downstream pockets are already full.
  const landing=landingX-pickupX
  function launch({leaves,g},{byteTime,roll},rig){
    const slot=Math.floor(byteTime),t=byteTime-slot
    const w=leaves[slot].width
    const head=byteNip+byteTravel(g,slot,roll)-slot*w
    const more=slot+1<leaves.length
    // One unbroken run through the nip. Even in a reverse seek the
    // next byte already adjoins this one before the shear comes down.
    // Move only the cut end forward by the thickness of the bevel.
    const kerf=more?Math.min(.018,w*.128)*smooth(.251,.291,t):0
    if(more){
      const end=head-(kerf?w:0)
      rig.ribbon={lo:Math.max(byteNip,head-w*(leaves.length-slot)),hi:end,
        depth:leaves[slot].row.depth,cut:true}
    }
    for(let i=0;i<leaves.length;i++){
      const node=leaves[i]
      if(i<slot){
        pose(node,node.drop.x+landing,node.drop.z,0,0,node.drop.yaw)
        continue
      }
      if(i>slot){
        const x=head-(i-slot)*w
        if(x<byteNip-.01)break
        pose(node,x-11-w*.5,0,Math.PI)
        continue
      }
      // The brass kicker waits for the toe of the blade to lift.
      const edge=head+kerf
      const kick=clamp((t-.54)/.11)
      const turn=.438*kick*kick,boost=.112*kick*kick
      // The roller lifts and tips the tile together. Solve the contact
      // height from its underside, then let the piston drop out of the arc.
      const reach=edge-flipBar
      const raise=boost+.009*kick+reach*Math.tan(turn)-.087*(1/Math.cos(turn)-1)
      rig.bar=raise*(1-smooth(.65,.774,t))
      const pivotX=edge-.5*w*Math.cos(turn)+.079*Math.sin(turn)
      const a=clamp((t-.65)/.27)
      const hop=clamp((t-.92)/.08),bounce=Math.sin(Math.PI*hop)
      // The throw clears the nearby corners before spreading out.
      // Lose the sideways speed just above the deck, then bounce in place.
      const drift=smooth(0,.956,a)
      const angle=Math.PI-turn-(Math.PI-.438)*(.5*a+.5*drift)-.034*bounce
      const x=mix(pivotX-11,node.drop.x+landing,drift)-.006*bounce
      const z=node.drop.z*drift
      const height=(1-a)*(boost+4*a*(.546+(node.drop.x-pocket)*.166))+.041*bounce
      pose(node,x,z,angle,height,node.drop.yaw*(drift+.02*bounce))
    }
  }
  const interpolate=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
  function transfer({leaves,picks},pickup,rig){
    const index=Math.floor(pickup),p=pickup-index
    const {pair,from,to,spread}=picks[index]
    const previous=index?picks[index-1].to:[park[0],park[1],park[2],park[2]]
    const next=picks[index+1]?.from
    // A common carriage sets the pace. Both shoulders can extend and
    // both pads can swivel, lift and release on their own timing.
    const approach=smooth(index?-.036:0,.196,p)
    const travel=smooth(.416,.763,p)
    const move=interpolate(from,to,travel)
    if(spread){
      // First separate in x at the original yaw, then rotate, then
      // close to the jig pitch. Never re-space a tile on the table.
      const gap=mix(from[1]-from[0],spread,smooth(.403,.51,p))
      const width=mix(gap,to[1]-to[0],smooth(.653,.766,p))
      const centre=(move[0]+move[1])*.5
      move[0]=centre-width*.5
      move[1]=centre+width*.5
      for(let i=2;i<=3;i++)move[i]=mix(from[i],to[i],smooth(.51,.753,p))
    }
    let pos=interpolate(previous,move,approach)
    if(p>.964&&next)pos=interpolate(to,next,smooth(.964,1.196,p))
    rig.grip=[pos[0],pos[1],Math.min(pos[2],pos[3])]
    rig.wrists=[]
    rig.press=0
    for(const node of leaves){
      if(node.pick>index)landed(node)
      else if(node.pick<index)seated(node)
    }
    for(let i=0;i<2;i++){
      const node=pair[i],z=pos[2+i]
      const wrist={z,height:wristClearance,turn:0}
      rig.wrists.push(wrist)
      if(!node)continue
      const lag=spread&&i!==(index%2)?.038:0
      const q=p-lag
      const hold=smooth(.169,.271,q)-smooth(.838,.923,q)
      const lift=(.346+lag)*(smooth(.301,.394,q)-smooth(.758,.829,q))
      const yaw=node.drop.yaw*(1-smooth(.513+lag*.28,.638+lag*.28,p))
      wrist.height=wristClearance*(1-hold)+lift
      wrist.turn=yaw*smooth(.045,.228,q)
      rig.press+=hold*(spread?.148:.24)
      pose(node,move[i],move[2+i],0,lift,yaw)
    }
  }
  function combine(batch,join,rig){
    const {operations,picks}=batch
    const index=Math.floor(join)
    const op=operations[index],phase=join-index
    const {left,right,result,dl,dr,rest}=op
    const squeeze=smooth(.39,.615,phase)
    for(const node of rest)seated(node)
    if(phase<.615){
      pose(left,jig+left.x+dl*squeeze,left.row.z)
      pose(right,jig+right.x+dr*squeeze,right.row.z)
    }else seated(result)
    const grip=interpolate(op.from,op.to,squeeze)
    const early=phase<.25
    const other=early?(operations[index-1]?.to||picks.at(-1).to.slice(0,3)):(operations[index+1]?.from||op.to)
    const transit=early?1-smooth(index?-.18:0,.22,phase):smooth(.82,1.22,phase)
    rig.grip=interpolate(grip,other,transit)
    rig.height=wristClearance*(1-smooth(.223,.355,phase)+smooth(.682,.817,phase))
    rig.press=squeeze-smooth(.66,.774,phase)
    rig.phase=phase
  }
  function discharge({operations,picks,final,queue},index,eject,rig){
    const node=final[index]
    for(let i=index+1;i<final.length;i++)seated(final[i])
    // Lift each remaining piece clear of its neighbours before crossing
    // to the press rack. The rack indexes from the back of each blank.
    // A lone byte rides a single wrist. Only a wide blank needs two.
    const single=n=>n.width<.27||n.end===n.start+1
    const hold=(n,x,z)=>{
      if(single(n))return [x-.64,x,z]
      const span=Math.max(.085,n.width*.293)
      return [x-span,x+span,z]
    }
    const source=n=>hold(n,jig+n.x,n.row.z)
    const dock=n=>hold(n,blankDock-11-rear+n.width*.5,n.row.z)
    const pickup=source(node),end=dock(queue[index])
    const previous=index?dock(queue[index-1]):operations.at(-1)?.to||picks.at(-1).to.slice(0,3)
    const lower=smooth(.153,.246,eject)-smooth(.771,.865,eject)
    const lift=.326*(smooth(.258,.368,eject)-smooth(.658,.759,eject))
    const point=interpolate(pickup,end,smooth(.364,.665,eject))
    rig.grip=interpolate(previous,point,smooth(index?-.124:0,.15,eject))
    if(eject>.876)rig.grip=interpolate(end,final[index+1]?source(final[index+1]):park,
      smooth(.876,final[index+1]?1.15:1,eject))
    rig.height=wristClearance*(1-lower)+lift
    rig.press=.28*lower
    rig.hand=single(node)?1:0
    pose(node,rig.hand?point[1]:(point[0]+point[1])*.5,point[2],0,lift)
  }
  function stageGroup(batch,task,frame,rig,carrier){
    const {roll,arm,stamps}=task
    const ms=carrier?.ms??frame.ms
    if(ms<roll.work)return
    if(ms<roll.ready){launch(batch,frame.lanes?.[1]||frame,rig);return}
    if(ms<arm.work){
      const offset=landing+(carrier?.transfer??frame.travel.bytes)-task.slot*bytePitch
      for(const node of batch.leaves)pose(node,node.drop.x+offset,node.drop.z,0,0,node.drop.yaw)
      return
    }
    const wrists=frame.lanes?.[2]||frame
    if(ms<arm.ready){
      if(wrists.pickup<batch.picks.length)transfer(batch,wrists.pickup,rig)
      else if(wrists.join<batch.operations.length)combine(batch,wrists.join,rig)
      else {
        for(const node of batch.final)seated(node)
        rig.grip=batch.operations.at(-1)?.to||batch.picks.at(-1).to.slice(0,3)
      }
      return
    }
    if(ms<arm.loaded)discharge(batch,wrists.out,wrists.eject,rig)
    const rack=rackPose(task,ms)
    batch.cross(rack)
    for(const [i,node] of batch.queue.entries()){
      if(ms<arm.ready+(i+1)*1350)continue
      const stamp=stamps[i]
      if(ms>=stamp.work+641)continue
      const moved=meteredBlank(rack,i,node)
      let {x,z}=moved
      batch.dogs[i](x,z,moved.height)
      if(ms>=stamp.work){
        rig.depth=node.row.depth
        const room=guideStroke(rig.depth,1)-guideStroke(rig.depth,frame.strike.guide)
        z=ms-stamp.work<355?Math.min(z,room):0
      }
      pose(node,x-11,z)
    }
  }
  return frame=>{
    const rig={grip:park}
    shine.visible=false
    feedPaper(frame)
    if(!frame.batch){
      for(const coin of coins)coin.visible=false
      return rig
    }
    for(const batch of allSets){
      for(const node of batch.nodes)node.part.visible=node.shadow.visible=false
      for(const reset of batch.dogs)reset()
      batch.cross()
    }
    if(frame.carry){
      for(const item of frame.carry)stageGroup(sets[item.j.number][item.copy],item.j,frame,rig,item)
    }else for(const j of frame.batch.jobs)stageGroup(batches[j.number],j,frame,rig)
    if(frame.parallel)for(const j of frame.parallel.batch.jobs)
      stageGroup(batches[j.number],j,frame.parallel,rig)
    // The well depresses as each new coin arrives after the fifth.
    const ms=frame.coinTime??frame.ms
    const stamps=frame.stamps||run.stamps
    let sunk=0
    for(const stamp of stamps)if(ms>=stamp.end+906)sunk+=smooth(stamp.end+906,stamp.end+1329,ms)
    sunk=Math.max(0,sunk-5)
    if(frame.drain){
      const held=Math.min(5,coins.length)
      sunk=coins.length-held+held*frame.drain
    }
    rig.sunk=sunk
    coins.forEach((coin,i)=>{
      const stamp=stamps[i]
      coin.visible=ms>=stamp.work+641&&i>=Math.floor(sunk)
      if(coin.visible)deliver(coin,i,ms,frame.strike,sunk,stamp)
    })
    return rig
  }
}
// Two framed benches give the guide rail and the machinery a common
// footing. The upper bench ends in the real bore of the collection tray.
function buildFrames(K,top,bottom){
  const {C,group,box,bolt,cyl}=K
  const s=group(top,0,0,0,true)
  s.userData.lower=true
  function board(parent,left,right,height,back,front){
    const w=right-left,d=front-back
    const hub=group(parent,(left+right)/2,height,(front+back)/2)
    box(hub,0,-.236,0,w,.348,d,C.navy,.046)
    box(hub,0,-.039,0,w-.024,.078,d-.04,0xd6d4c7,.021)
    box(hub,0,-.154,d/2,w-.09,.047,.015,C.brass,0,false)
    for(const x of [left+.16,right-.16])bolt(hub,x-(left+right)/2,-.271,d/2,.054)
  }
  const left=cutBed.tail-.63
  board(s,left,trayX+1.19,-1.963,-4.93,2.17)
}
