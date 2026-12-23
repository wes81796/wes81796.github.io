// A flat run has an integer number of pitches. Each half-turn adds one
// more, so the upper run, the underside and both drums share one phase.
function buildStagingBelt(K,bed,left,right,half,station){
  const {C,group,box,poly,cyl,bolt}=K
  const count=station?16:20
  const pitch=(right-left)/count, r=pitch/Math.PI, depth=.032
  const top=group(bed,left,0,0,true),bottom=group(bed,right,-2*r,0,true)
  bottom.rotation.z=Math.PI
  const hinges=[],drums=[]
  // Only the two slats straddling each bend have to articulate. The
  // seven leaves of a slat share a single pin and one steel leading edge.
  const leaf=(pitch-.021)/7,a=leaf/2,b=a*(1-depth/r)
  function link(parent,x,k){
    const plate=poly(parent,[[-a,0],[-b,-depth],[b,-depth],[a,0]],0,half*2,C.slate,0,false)
    plate.position.x=x
    if(k===-3)box(parent,x-a+.011,0,0,.017,.002,half*2-.02,C.steel,0,false)
    for(const s of [-1,1]){
      if(k===0)cyl(parent,x,0,s*(half-.103),.031,.004,C.ink,'y',10,false)
      box(parent,x,0,s*(half-.023),leaf-.001,.002,.034,C.blue,0,false)
    }
  }
  for(const run of [top,bottom]){
    for(let j=1;j<count;j++)for(let k=-3;k<=3;k++)link(run,j*pitch+k*leaf,k)
  }
  // A recessed wear bed just inside the loop shows through the joints.
  box(bed,(right+left)/2,-r,0,right-left-2*r,2*(r-depth-.006),half*2-.02,C.navy,0,false)
  for(const x of [left,right]){
    const end=group(bed,x,-r,0)
    if(x===left)end.rotation.z=Math.PI
    for(let j=0;j<=1;j++)for(let k=-3;k<=3;k++){
      const pivot=group(end,0,0,0,true)
      link(pivot,0,k)
      hinges.push({pivot,offset:j*pitch+k*leaf})
    }
    const drum=group(bed,x,-r,0,true)
    drums.push(drum)
    cyl(drum,0,0,0,r-depth,half*2,C.navy,'z',32,false)
    cyl(drum,0,0,0,.052,(half+.276)*2,C.ink,'z',16,false)
    for(const s of [-1,1]){
      const z=s*(half+.242)
      cyl(bed,x,-r,z-s*.11,r-.006,.22,C.blue,'z',32,false)
      cyl(bed,x,-r,z+s*.008,r-.02,.03,C.navy)
      const hub=group(drum,0,0,z+s*.027)
      if(s<0)hub.rotation.y=Math.PI
      cyl(hub,0,0,.013,r-.044,.026,C.gold)
      cyl(hub,0,0,.033,r-.077,.021,C.red,'z',24,false)
      bolt(hub,0,0,.044,.041,'z',C.brass)
      box(hub,.079,0,.044,.059,.026,.009,C.ivory,0,false)
    }
  }
  return distance=>{
    const phase=distance-pitch*Math.round(distance/pitch)
    top.position.x=left+phase
    bottom.position.x=right-phase
    for(const drum of drums)drum.rotation.z=-distance/r
    for(const {pivot,offset} of hinges){
      const d=offset+phase,u=Math.min(pitch,Math.max(0,d)),angle=u/r
      const c=Math.cos(angle),s=Math.sin(angle)
      pivot.position.set(r*s+(d-u)*c,r*c,0)
      pivot.rotation.z=-angle
    }
  }
}
