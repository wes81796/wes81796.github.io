// Three independent transfer beds. The score supplies absolute gate travel,
// number of shaft turns and occupancy, including on a backwards seek.
function buildBuffers(K,root){
  const {T,C,box,cyl,group,poly,bolt,print,gear,clamp}=K
  const beds=[
    {left:plant.knife+1.08,right:.51,half:1.47,gate:.40,stops:[-8.5,-6,-3.5,-1],enamel:C.blue},
    {left:4.21,right:10.81,half:1.75,gate:10.69,stops:[3,2,1,0].map(k=>bedSlot(k).bytes),enamel:0xb5c9ca},
    {left:14.49,right:20.47,half:1.75,gate:20.38,stops:[15.40,16.83,18.26,19.69],enamel:0xe6c891}
  ]
  const drives=beds.map(({left,right,half,gate,stops,enamel},i)=>{
    const mid=(left+right)/2,len=right-left
    const bed=group(root,mid,0,0,true)
    bed.userData.station=i
    // The casting on the push table is solid. The two conveyors need an
    // open channel with a keeper on either side of the returning slats.
    let belt
    if(i===2){
      for(const [y,h,color,b] of [[-.133,.244,C.blue,.031],[0,.134,enamel,.012]]){
        const x=len*.5-b,z=half-b,c=.082
        const m=poly(bed,[[-x,-z+c],[-x+c,-z],[x-c,-z],[x,-z+c],
                          [x,z-c],[x-c,z],[-x+c,z],[-x,z-c]],0,h,color,b)
        m.rotation.x=-Math.PI/2
        m.position.y=y-h/2
      }
    }else{
      const head=(i?byteRun.start:left+.18)-mid,tail=(i?byteRun.end:right-.18)-mid
      belt=buildStagingBelt(K,bed,head,tail,half-.242,i)
      for(const side of [-1,1]){
        box(bed,(head+tail)/2,-.164,side*(half-.11),tail-head,.324,.214,C.blue,.012)
      }
      // The paper slips span two short transfer lips. The bytes fly
      // onto their own belt and leave it in the wrists, so both of
      // those drums are exposed and the flipper has room to rise.
      if(!i)for(const s of [-1,1]){
        const x=s*len/2
        poly(bed,[[x,0],[x-s*.092,0],[x-s*.092,-.009],[x,-.105]],0,2.29,C.steel)
      }
    }
    // Pocket markers sit on the stationary edge of each belt.
    if(belt)for(const x of stops)for(const s of [-1,1]){
      box(bed,x-mid,-.036,s*(half-.213),.174,.077,.05,C.brass,.004,false)
      box(bed,x-mid,.003,s*(half-.213),.041,.008,.05,C.red,0,false)
    }
    // A set of printer's register marks for each pocket. No walls or
    // protruding pins to meet the paper as it moves across the table.
    if(!belt){
      const marks=print(bed,'',0,0,0,len,2*half,C.navy,'y','register '+i,(ctx,w,h)=>{
        ctx.translate(w/2,h/2)
        ctx.scale(w/len,h/(2*half))
        ctx.lineWidth=.022
        ctx.globalAlpha=.62
        const dx=.643,dz=1.46
        for(const stop of stops){
          const row=0
          const x=stop-mid
          ctx.beginPath()
          for(const a of [-1,1])for(const b of [-1,1]){
            ctx.moveTo(x+a*(dx-.171),row+b*dz)
            ctx.lineTo(x+a*dx,row+b*dz)
            ctx.lineTo(x+a*dx,row+b*(dz-.171))
          }
          ctx.moveTo(x-.079,row);ctx.lineTo(x+.079,row)
          ctx.moveTo(x,row-.079);ctx.lineTo(x,row+.079)
          ctx.stroke()
        }
        ctx.lineWidth=.013
        ctx.setLineDash([.063,.054])
        for(let j=1;j<stops.length;j++){
          const x=(stops[j-1]+stops[j])*.5-mid
          ctx.beginPath();ctx.moveTo(x,-1.41);ctx.lineTo(x,1.41);ctx.stroke()
        }
      })
      marks.material.polygonOffsetUnits=-2
    }

    // The inlaid moving strips share an engraved repeating pattern. Its
    // phase is mechanically coupled to the witness stripes on the shaft.
    const run=len-(belt?.94:.72)
    let tread
    for(const side of [-1,1]){
      const strip=print(bed,'',-.06,belt?-.002:0,side*(half-.119),run,.111,C.navy,'y','drive strip '+i,(ctx,w,h)=>{
        ctx.fillRect(0,0,w,h)
        ctx.fillStyle='#dab76f'
        ctx.fillRect(0,h*.15,w,h*.70)
        ctx.fillStyle='#354758'
        for(let k=0;k<6;k++){
          const x=(k+.5)*w/6
          ctx.beginPath()
          ctx.moveTo(x-w*.032,h*.175);ctx.lineTo(x+w*.018,h*.5)
          ctx.lineTo(x-w*.032,h*.825);ctx.lineTo(x-w*.009,h*.825)
          ctx.lineTo(x+w*.041,h*.5);ctx.lineTo(x-w*.009,h*.175)
          ctx.fill()
        }
      })
      strip.material.polygonOffsetUnits=-2
      tread=strip.material.map
      box(bed,0,-.45,side*(half-.126),len-.14,.335,.252,C.navy,.031)
      box(bed,0,-.477,side*(half+.009),len-.44,.174,.029,C.blue,.011,false)
      box(bed,0,-1.394,side*(half-.485),len-1.42,.127,.158,C.blue,.014)
      for(const s of [-1,1]){
        const x=s*(len*.5-.71),z=side*(half-.485)
        box(bed,x,-1.807,z,.78,.255,.65,C.navy,.037)
        box(bed,x,-1.654,z,.618,.112,.541,C.gold,.02)
        poly(bed,[[x-.226,-1.60],[x+.226,-1.60],[x+.17,-.987],[x+.365,-.769],
                  [x-.365,-.769],[x-.17,-.987]],z,.42,C.blue,.024)
        box(bed,x,-.694,z,.833,.215,.652,C.navy,.031)
        bolt(bed,x,-1.374,z+.21,.078)
        cyl(bed,s*(len*.5-.215),-.364,side*(half+.014),.057,.034,C.brass,'z',8,false)
      }
    }
    tread.wrapS=T.RepeatWrapping
    tread.repeat.x=run/1.45

    // Front drive. Brass sleeves and a worm stripe turn with the cog.
    const drive=group(bed,0,-.48,half+.119,true)
    const bearing=len*.5-.66
    cyl(drive,0,0,0,.078,bearing*2,C.steel,'x',14)
    for(const s of [-1,1]){
      const x=s*bearing
      box(bed,x,-.48,half+.078,.246,.344,.307,C.blue,.025)
      for(const t of [-1,1])cyl(bed,x+t*.15,-.48,half+.119,.118,.052,C.gold,'x',14)
      for(let k=0;k<3;k++){
        const a=s*(bearing-.32-k*.108)
        cyl(drive,a,0,0,.106,.087,k===1?C.navy:C.gold,'x',16,false)
        box(drive,a,.11,0,.079,.015,.049,C.ivory,0,false)
      }
    }
    const cog=group(bed,-bearing,-.48,half+.304,true)
    gear(cog,0,0,0,.284,.093,14,C.red)
    cyl(cog,0,0,.056,.179,.041,C.brass)
    bolt(cog,0,0,.08,.08,'z',C.navy)
    box(cog,.137,0,.084,.064,.045,.015,C.red,0,false)
    // Each occupied pocket exposes one brass flag in a row of four.
    box(bed,0,-.228,half+.061,1.33,.227,.155,C.navy,.022)
    const flags=[]
    for(let k=0;k<4;k++){
      const x=(k-1.5)*.292
      box(bed,x,-.217,half+.146,.217,.127,.022,C.ink,0,false)
      const flag=group(bed,x,-.217,half+.165,true)
      box(flag,0,0,0,.184,.099,.023,C.brass,0,false)
      box(flag,0,.034,.014,.156,.015,.008,C.ivory,0,false)
      flags.push(flag)
    }

    // Two opposed rams support the stop on its ends, outside the lanes.
    // Only the thin blade spans the work. Both piston rods telescope
    // into the open-ended cylinders below the table when the stop closes.
    // Set the paper gate outside the turning end cap. The other two
    // rams are already clear of the rollers.
    const gx=gate-mid,span=half+(i===0?.28:.038),pin=gx-.132
    const crossbar=group(bed,gx,0,0,true)
    box(crossbar,0,.104,0,.054,.186,span*2,C.red,.014)
    box(crossbar,0,.209,0,.057,.033,span*2,C.brass,.008)
    for(let k=-3;k<=3;k++){
      box(crossbar,-.029,.104,k*.433,.008,.136,.102,C.ivory,0,false).rotation.x=-.398
      box(crossbar,.029,.104,k*.433,.008,.136,.102,C.ivory,0,false).rotation.x=.398
    }
    for(const side of [-1,1]){
      const z=side*span
      if(i===0)box(bed,pin,-.52,side*(half+.131),.25,.162,.328,C.navy,.014)
      box(bed,pin,-.49,z,.359,.765,.239,C.blue,.03)
      cyl(bed,pin,-.367,z,.133,.934,C.navy,'y',18)
      for(const y of [-.772,-.112,.069])cyl(bed,pin,y,z,.154,.081,C.gold,'y',18)
      cyl(bed,pin,.111,z,.097,.015,C.ink,'y',16,false)
      cyl(crossbar,-.132,-.128,z,.071,.697,C.steel,'y',14)
      box(crossbar,-.103,.194,z,.295,.137,.251,C.red,.025)
      bolt(crossbar,-.132,.263,z,.06,'y')
    }
    // An enamel indicator on the gate collar lifts as power arrives.
    const lamp=group(bed,pin,-.469,span+.151,true)
    cyl(bed,pin,-.469,span+.135,.14,.06,C.ink,'z',20)
    cyl(lamp,0,0,.023,.109,.041,C.red,'z',16)
    const glow=group(lamp,0,0,.055,true)
    cyl(glow,0,0,0,.103,.015,C.brass,'z',16,false)
    cyl(glow,-.029,.026,.011,.045,.011,C.ivory,'z',12,false)

    return ({gate=0,drive:turns=0,distance=0,count=0,power=0}={})=>{
      if(belt)belt(distance)
      const t=clamp(gate)
      // The byte gate only needs to clear one loose layer. Stay
      // below the left forearm as it reaches the nearest corner.
      crossbar.position.y=(i===1?.32:.58)*t
      cog.rotation.z=-Math.PI*2*turns
      drive.rotation.x=Math.PI*2*turns
      tread.offset.x=belt?-distance/1.45:-turns/6
      flags.forEach((flag,n)=>{flag.visible=n<count})
      glow.visible=power>.01
      glow.scale.setScalar(Math.max(.01,clamp(power)))
    }
  })
  return states=>drives.forEach((update,i)=>update(states?.[i]))
}
