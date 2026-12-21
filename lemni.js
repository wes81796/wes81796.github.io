;(()=>{
'use strict'
const home=!!document.querySelector('.plate .space')
const portrait=document.querySelector('#portrait')
let posing=0,sitting=!!portrait,seatPortrait
const outKey='wes.lemni.out',pauseKey='wes.lemni.paused'
function saved(key){try{return sessionStorage.getItem(key)==='1'}catch{return false}}
function remember(key,value){try{if(value)sessionStorage.setItem(key,'1');else sessionStorage.removeItem(key)}catch{}}
const tricks=window.lemniTricks||[]
// Only the local review sheet can isolate a trick. Keep its release state private.
const demo=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)
 ?tricks[Number(new URLSearchParams(location.search).get('trick'))-1]:null
let previewOut=!!demo
const following=()=>demo?previewOut:!sitting&&saved(outKey)
function follow(value){
 if(demo)previewOut=value
 else remember(outKey,value)
 document.body.classList.toggle('lemni-loose',!paused&&!demo&&value)
 syncCage()
}
const canvas=portrait?portrait.querySelector('canvas'):home?document.querySelector('canvas'):document.createElement('canvas')
const ctx=canvas.getContext('2d'),sky=document.querySelector('#sky')
let callBack,suspended=false,entering=false,arrival,scrollTimer,scrolling=false,arrivalSide=1
const guestPoint=e=>({x:home?e.pageX:e.clientX,y:home?e.pageY:e.clientY})
if(!home){
 canvas.setAttribute('aria-hidden','true')
 if(!portrait)canvas.style.cssText='position:fixed;inset:0;display:none;max-width:none;pointer-events:none;z-index:5;transition:opacity .2s'
 callBack=document.createElement('button')
 callBack.type='button'
 callBack.id='lemni-call'
 callBack.setAttribute('aria-label','Call Lemni home')
 callBack.textContent='Call home ↙'
 callBack.style.cssText='display:none;position:fixed;right:12px;bottom:max(10px,env(safe-area-inset-bottom));z-index:6;cursor:pointer;border:1px solid color-mix(in srgb,var(--accent) 20%,transparent);border-radius:3px;background:var(--paper,var(--bg,#f7f5ef));color:var(--accent,#8b3047);padding:7px 9px;font:11px Menlo,monospace;letter-spacing:0;text-transform:none'
 callBack.onclick=homeward
}
// Rasterize text at its measured position once per layout. Use a distance
// map so the spine, ring widths and navigation all agree on the same edges.
function paintLetters(pen,h,seed,minY=0){
 const offsetX=home?scrollX:0,offsetY=home?scrollY:0;
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),range=new Range();
 while(walker.nextNode()){
  const node=walker.currentNode,el=node.parentElement;
  if(!el||!node.data.trim()||seed?.contains(node)||el.closest('script,style,svg,dialog,template,[hidden],.type-proof'))continue;
  if(!home){
   const b=el.getBoundingClientRect();
   if(b.bottom<minY||b.top>h||el.closest('button,table,pre,.map,#mini'))continue;
  }
  const style=getComputedStyle(el);
  pen.font=[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ');
  const metrics=pen.measureText('Hg');
  const baseline=(metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2;
  // Use the browser's glyph origins for kerning, line breaks and tracking.
  for(const match of node.data.matchAll(/\S/gu)){
   range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
   const rect=range.getBoundingClientRect();
   if(!rect.width||(!home&&(rect.bottom<minY||rect.top>h)))continue;
   const glyph=style.textTransform==='uppercase'?match[0].toUpperCase():
    style.textTransform==='lowercase'?match[0].toLowerCase():match[0];
   pen.fillText(glyph,rect.left+offsetX,rect.top+offsetY+rect.height/2+baseline);
   if(style.textDecorationLine.includes('underline'))pen.fillRect(rect.left+offsetX,rect.top+offsetY+rect.height/2+baseline+5,rect.width,1.5)
  }
 }
}
function inkMap(w,h,seed){
 const scale=Math.min(1,2000/w,2200/h);
 const mask=document.createElement('canvas');
 const W=mask.width=Math.ceil(w*scale),H=mask.height=Math.ceil(h*scale);
 const pen=mask.getContext('2d',{willReadFrequently:true});
 pen.scale(scale,scale);
 paintLetters(pen,h,seed);
 for(const el of document.querySelectorAll('.entrylink strong,#motion')){
  const b=el.getBoundingClientRect();
  if(!b.width)continue;
  if(el.matches('strong')){
   pen.fillRect(b.right+scrollX-25,b.top+scrollY+8,23,23)
  }else if(el.id==='motion')pen.fillRect(b.left+scrollX,b.top+scrollY+6,16,15);
  else {pen.beginPath();pen.arc(b.left+scrollX+b.width/2,b.top+scrollY+b.height/2,b.width/2,0,2*Math.PI);pen.fill()}
 }
 return distanceField(mask,scale)
}
function distanceField(mask,scale,bordered=true){
 const W=mask.width,H=mask.height,pen=mask.getContext("2d");
 const pixels=pen.getImageData(0,0,W,H).data,field=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x;
  field[i]=pixels[i*4+3]>30?0:bordered===true?Math.min(x,y,W-1-x,H-1-y):bordered?Math.min(y,H-1-y):1e5
 }
 for(const s of [1,-1]){
  for(let y=s>0?1:H-2;y>0&&y<H-1;y+=s)for(let x=s>0?1:W-2;x>0&&x<W-1;x+=s){
   const i=y*W+x,j=i-W*s;
   field[i]=Math.min(field[i],field[i-s]+1,field[j]+1,field[j-1]+Math.SQRT2,field[j+1]+Math.SQRT2)
  }
 }
 function distance(x,y){
  x=Math.max(0,Math.min(W-1.001,x*scale));y=Math.max(0,Math.min(H-1.001,y*scale));
  const i=(y|0)*W+(x|0),a=x%1,b=y%1;
  return ((field[i]*(1-a)+field[i+1]*a)*(1-b)+(field[i+W]*(1-a)+field[i+W+1]*a)*b)/scale
 }
 return {distance,mask}
}
// One scalar stays in the tab. No coordinates, event history or identity are saved.
function instincts(){
 const key='wes.sculpture.trust.1';
 let trust=.16;
 try{
  const saved=Number.parseFloat(sessionStorage.getItem(key));
  if(Number.isFinite(saved))trust=clamp(saved,0,1)
 }catch{}
 let stored=trust;
 function learn(amount){
  trust=clamp(trust+amount,0,1);
  if(Math.abs(stored-trust)<.025)return;
  try{sessionStorage.setItem(key,trust.toFixed(3))}catch{}
  stored=trust
 }
 let bearing=0,lastTouch=-2;
 let speed=0,previousTime=0,runUp=0,lastScare=-10,startledUntil=0,streak=0;
 let lastLead=-10,playUntil=0,playAgain=0,approach=0,drowsy=0,refuge=false;
 let nextBlink=4,blinkAt=-1,shapeTime=0,settling=0,retreat=null;
 const center=()=>body.length?body[0]:pos;
 function gesture(next,stamp){
  if(!opened||!pointer||paused){previousTime=stamp;return}
  const sec=clamp((stamp-previousTime)/1000,.008,.25);
  previousTime=stamp;
  const length=dist(next,pointer);
  if(length<.5)return;
  const velocity=length/sec;
  speed+= (velocity-speed)*(1-Math.exp(-sec*17));
  // Measure only the component moving toward the leading coil. Crossing
  // the screen or the creature moving toward a still hand is harmless.
  const head=center(),gap=dist(next,head),closing=dist(pointer,head)-gap;
  runUp=velocity>820&&closing>length*.52?runUp*Math.exp(-sec*6)+closing:0;
  if(gap<155&&runUp>85&&speed>720&&clock-lastScare>1.6&&!hovered){
   streak=clock-lastScare<6?streak+1:1;
   lastScare=clock;runUp=0;
   ripple();react("jolt")
   learn(streak===1?-.035:-.16);
   startledUntil=clock+.75+.24*Math.min(3,streak)-.25*trust;
   playUntil=0;playAgain=clock+4;blinkAt=clock;approach=0;
   const angle=Math.atan2(head.y-next.y,head.x-next.x);
   let best=-Infinity;
   for(let i=-5;i<=5;i++){
    const dir=angle+i*.32,d=(135+Math.min(streak,3)*34)*(1-.32*trust);
    const point={x:clamp(head.x+cos(dir)*d,36,pageW-36),y:clamp(head.y+sin(dir)*d,36,pageH-36)};
    const score=dist(point,next)*.6+Math.min(90,free(point))-Math.abs(i)*8;
    if(score>best){retreat=point;best=score}
   }
   // Repeated pursuit makes the nearest word a possible hiding place.
   if(streak>=2&&trust<.55){
    let cover=-Infinity;
    for(const el of document.querySelectorAll('h1,.intro p,.entrylink strong')){
     const b=box(el.getBoundingClientRect());
     const edge={x:b.x+Math.min(75,(b.r-b.x)/2),y:b.b+13};
     const score=dist(edge,next)-dist(edge,head)*.75;
     if(edge.y<(home?scrollY:0)+innerHeight&&edge.y>(home?scrollY:0)&&score>cover){cover=score;retreat=edge}
    }
   }
   clearTimeout(delay);curiousAt=0;visit(null,retreat,false);
  }
 }
 function reset(){
  speed=runUp=approach=drowsy=settling=streak=0;
  refuge=false;playUntil=startledUntil=0;retreat=null;
  lastLead=lastScare=-10;nextBlink=clock+3;playAgain=clock+1
 }
 function step(dt,resting=false,tempo=1){
  const still=clock-idle,alarmed=clock<startledUntil;
  if(clock>=nextBlink){blinkAt=clock;nextBlink=clock+2.8+Math.random()*4.7}
  speed*=Math.exp(-dt*5);
  if(still>30&&!refuge&&!playing){
   refuge=true;
   homeward()
  }
  if(still<1)refuge=false;
  // At home or in the masthead he settles immediately. When loose, he
  // gets a little time to explore before drifting into the same quiet pose.
  const asleep=resting||(still>32&&!path.length&&!errand&&!scrolling)
  drowsy+=(Number(asleep)-drowsy)*(1-Math.exp(-dt*(asleep?.87:4.5)))
  const calm=!resting&&still>12&&still<30&&!path.length
  settling+=((calm?.22:0)-settling)*(1-Math.exp(-dt*.85))
  shapeTime+=dt*tempo*(1-.86*drowsy+.27*attentive);
  if(!returning&&pointer&&still<2.1&&!alarmed&&clock-lastScare>1.5&&!watching){
   const gap=dist(center(),pointer);
   const close=1-ease((gap-135)/195);
   const gentle=1-ease((speed-240)/460);
   // A few quiet encounters count more than a large number of events.
   if(close>0)learn(dt*gentle*close*(still<.48?.088:.047));
   if(trust>.57&&clock>playAgain&&!hovered&&gap<163&&still<.45&&speed<460){
    playUntil=clock+2.6;playAgain=clock+8+Math.random()*5
   }
   if(!hovered&&clock>lastLead+.85&&still<.85&&gap>205-100*trust&&gap<430+trust*580&&(!path.length||clock-starts>.85)){
    const step=Math.min(.32+trust*.58,1-(148-103*trust)/gap);
    if(step>.09){
     lastLead=clock;visit(null,{x:pos.x+(pointer.x-pos.x)*step,y:pos.y+(pointer.y-pos.y)*step},false)
    }
   }
  }
  if(pointer){
   const desired=Math.atan2(pos.y-pointer.y,pos.x-pointer.x);
   bearing+=Math.atan2(sin(desired-bearing),cos(desired-bearing))*(1-Math.exp(-dt*5))
  }
  const engaged=!returning&&pointer&&!hovered&&!watching&&!alarmed&&still<2.5&&dist(pos,pointer)<300;
  approach+=((engaged?.45+.55*trust:0)-approach)*(1-Math.exp(-dt*4));
 }
 function noseOffset(nose){
  if(!pointer||approach<.01)return;
  const angle=bearing;
  const play=ease((playUntil-clock)*2)*ease((clock-playUntil+2.6)*2);
  const orbit=angle+play*2.7*sin((clock-playUntil+2.6)*2.5);
  const radius=size*(132-94*trust+play*26);
  const dx=pointer.x+radius*cos(orbit)-nose.x,dy=pointer.y+radius*sin(orbit)-nose.y;
  const amount=approach*Math.min(1,150*size/Math.max(1,hypot(dx,dy)));
  nose.x+=dx*amount;nose.y+=dy*amount
 }
 return {gesture,step,reset,noseOffset,resume(t,d){shapeTime=t;drowsy=d},doze(){drowsy=1;refuge=true},pat(){if(clock-lastTouch>.85){lastTouch=clock;learn(.055)}},
  get trust(){return trust},get sleep(){return drowsy},get time(){return shapeTime},
  get still(){return refuge},get playing(){return clock<playUntil&&approach>.1},
  get shy(){return clock<startledUntil},get curious(){return approach},
  get morph(){return settling},get blink(){return 1-ease(1-Math.abs(clock-blinkAt-.09)/.09)}
 }
}
// Paint visible marks in their SVG coordinate system, leaving the paper clear.
function paintFigure(pen,svg){
 for(const el of svg.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon,text')){
  if(el.closest('defs,marker,clipPath,mask,[hidden]'))continue
  const style=getComputedStyle(el),m=el.getScreenCTM()
  if(!m||style.visibility==='hidden'||style.display==='none'||+style.opacity===0)continue
  const v=name=>el[name].baseVal.value
  const path=new Path2D()
  switch(el.localName){
   case 'rect':
    if(v('width')>=svg.viewBox.baseVal.width&&v('height')>=svg.viewBox.baseVal.height)continue
    path.rect(v('x'),v('y'),v('width'),v('height'));break
   case 'circle':path.arc(v('cx'),v('cy'),v('r'),0,tau);break
   case 'ellipse':path.ellipse(v('cx'),v('cy'),v('rx'),v('ry'),0,0,tau);break
   case 'line':path.moveTo(v('x1'),v('y1'));path.lineTo(v('x2'),v('y2'));break
   case 'polyline':case 'polygon':
    for(const p of el.points)path.lineTo(p.x,p.y)
    if(el.localName==='polygon')path.closePath()
    break
   case 'path':path.addPath(new Path2D(el.getAttribute('d')||''));break
  }
  pen.save()
  pen.transform(m.a,m.b,m.c,m.d,m.e,m.f)
  if(el.localName==='text'){
   pen.font=[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ')
   for(let i=0;i<el.getNumberOfChars();i++){
    const p=el.getStartPositionOfChar(i)
    pen.fillText(el.textContent[i]||'',p.x,p.y)
   }
  }else{
   if(style.fill!=='none'&&+style.fillOpacity>0)pen.fill(path,style.fillRule)
   if(style.stroke!=='none'&&+style.strokeOpacity>0){
    pen.lineWidth=parseFloat(style.strokeWidth)||1
    if(style.strokeDasharray!=='none')pen.setLineDash(style.strokeDasharray.split(/[, ]+/).map(parseFloat))
    pen.stroke(path)
   }
  }
  pen.restore()
 }
}
// Rebuild only the changed diagram, independently of the page's text field.
const figures=new Map()
const network=document.querySelector('.notebook header canvas')
if(network)network.addEventListener('lemni-near',({detail})=>{
 if(!playing||errand||scrolling||suspended||!body.length)return
 // Sample the moving strand so each node can yield to the closest coil.
 for(let i=0;i<body.length;i+=10)detail.push(body[i])
})
function sampleFigure(el,b){
 const scale=el.id==='machine'||el.id==='terrain'?.5:1
 const x=Math.floor(b.left)-72,y=Math.floor(b.top)-72
 const mask=document.createElement('canvas')
 mask.width=Math.ceil((b.width+144)*scale);mask.height=Math.ceil((b.height+144)*scale)
 const pen=mask.getContext('2d',{willReadFrequently:true})
 pen.scale(scale,scale);pen.translate(-x,-y)
 pen.beginPath();pen.rect(b.left,b.top,b.width,b.height);pen.clip()
 if(el instanceof SVGSVGElement)paintFigure(pen,el)
 else{
  // WebGL clears its backing buffer after presentation. Sample the fresh render.
  el.dispatchEvent(new Event('lemni-sample'))
  pen.drawImage(el,b.left,b.top,b.width,b.height)
 }
 const field=distanceField(mask,scale,false)
 return {x,y,right:x+mask.width/scale,bottom:y+mask.height/scale,distance:field.distance}
}
function updateFigures(){
 if(!figures.size||scrolling)return
 for(const [el,f] of figures){
  if(clock<f.next||(!f.dirty&&el.id!=='machine'))continue
  f.next=clock+(el.id==='machine'?.24:.12)
  f.dirty=false
  f.map=sampleFigure(el,el.getBoundingClientRect())
  f.map.y+=outline.offset||0;f.map.bottom+=outline.offset||0
 }
}
function figureField(page,w,h,minY){
 figures.clear()
 for(const el of document.querySelectorAll('svg,#machine,#terrain,#landscape')){
  if(el.closest('dialog:not([open]),#mini,.assembly svg,#portrait')||el.ownerSVGElement)continue
  const b=el.getBoundingClientRect()
  if(!b.width||!b.height||b.bottom<minY||b.top>h||b.left>w||b.right<0)continue
  figures.set(el,{map:sampleFigure(el,b),next:clock+.24,dirty:false})
 }
 if(!figures.size)return page
 return {distance(x,y){
  let room=page.distance(x,y)
  for(const {map} of figures.values()){
   if(x>map.x&&x<map.right&&y>map.y&&y<map.bottom)
    room=Math.min(room,map.distance(x-map.x,y-map.y))
  }
  return room
 }}
}
// A visitor uses viewport coordinates. Keep a clear lane beside text and figures.
function viewportMap(w,h){
 // Leave a strip of paper ahead of each edge. Normal wheel events only
 // change the sampling offset, never rasterize the page on every frame.
 const origin=scrollY,pad=following()?Math.ceil(h*.72):0
 const bottom=Math.max(0,document.documentElement.scrollHeight-h)
 const above=Math.min(pad,Math.max(0,origin)),below=Math.min(pad,Math.max(0,bottom-origin))
 const height=h+above+below,scale=Math.min(1,1650/w,1750/height)
 const mask=document.createElement('canvas')
 mask.width=Math.ceil(w*scale);mask.height=Math.ceil(height*scale)
 const pen=mask.getContext('2d')
 pen.scale(scale,scale);pen.translate(0,above)
 paintLetters(pen,h+below,null,-above)
 for(const el of document.querySelectorAll('img,canvas:not(#lemni-traveler,#machine,#terrain),video,input,select,button,table,pre,#mini')){
  if(el===callBack||el===cage||el===portrait||el.matches('.notebook header canvas,#landscape,#night-nest')||el.closest('dialog:not([open])'))continue
  const b=el.getBoundingClientRect()
  if(b.width&&b.height&&b.bottom>-above&&b.top<h+below)
   pen.fillRect(b.left-2,b.top-2,b.width+4,b.height+4)
 }
 const paper=distanceField(mask,scale,false)
 const field=figureField({distance:(x,y)=>paper.distance(x,y+above)},w,h+below,-above)
 const button=callBack.getBoundingClientRect()
 let offset=0
 return {
  get offset(){return offset},
  track(y){
   offset=y-origin
   return offset>=-above-1&&offset<=below+1
  },
  distance(x,y){
   const margin=entrance?.margin||0
   const fixed=button.width?Math.max(button.left-x,x-button.right,button.top-y,y-button.bottom):Infinity
   // The screen is a window onto the page. A passing edge should clip
   // the drawing without narrowing the rings or pushing the spring.
   const ink=field.distance(x,y+offset)
   const room=scrolling?Math.max(ink,-y,y-h):Math.min(ink,y,h-y)
   return Math.min(room,fixed,x+(arrivalSide<0?margin:0),w-x+(arrivalSide>0?margin:0))
  }
 }
}
function landing(side){
 let best,score=-Infinity
 const edge=side<0?0:pageW
 const preferred=pageH*(.19+Math.random()*.48)
 for(let y=48;y<pageH-32;y+=9)for(let dx=18;dx<Math.min(pageW*.48,extent*1.6);dx+=7){
  const x=edge-side*dx
  const value=Math.min(free({x,y}),extent*.98)-dx*.27-Math.abs(y-preferred)*.075
  if(value>score){score=value;best={x,y}}
 }
 return best||{x:pageW*.5,y:pageH*.5}
}
function guestLayout(start){
 unfolding=null
 lastScroll=scrollY
 pageW=document.documentElement.clientWidth;pageH=innerHeight
 const slim=pageW<1500
 Object.assign(callBack.style,{
  writingMode:slim?'vertical-rl':'horizontal-tb',right:slim?'0':'12px',
  padding:slim?'9px 2px':'7px 9px',minHeight:'0',minWidth:'0',width:slim?'min(5vw,22px)':'auto',height:'auto',
  bottom:slim?'max(24px,env(safe-area-inset-bottom))':'12px',whiteSpace:'nowrap',
  fontSize:slim?'10px':'11px',lineHeight:'1.2'
 })
 extent=Math.min(82,Math.max(39,pageW*.084),pageH*.15)
 ratio=Math.min(devicePixelRatio*1.25,2,3000/pageW)
 if(canvas.width!==Math.round(pageW*ratio))canvas.width=Math.round(pageW*ratio)
 if(canvas.height!==Math.round(pageH*ratio))canvas.height=Math.round(pageH*ratio)
 canvas.style.width=pageW+'px';canvas.style.height=pageH+'px'
 outline=viewportMap(pageW,pageH)
 opening=landing(arrivalSide)
 if(start){
  pos=opening;body.length=0
 }else{
  // Keep the existing springs. Let them move into the nearest gap before
  // the new text mask becomes solid, even after a full-page scroll.
  const map=outline
  let best=pos,score=-Infinity
  for(let y=12;y<pageH;y+=10)for(let x=12;x<pageW;x+=10){
   const room=Math.min(extent*.83,map.distance(x,y))
   const value=room-.14*hypot(x-pos.x,y-pos.y)
   if(value>score){best={x,y};score=value}
  }
  if(free(pos)<extent*.55)pos=best
  const startTime=clock
  outline={distance(x,y){
   const room=map.distance(x,y)
   const t=(clock-startTime)/.55
   if(t>=1)outline=map
   return Math.max(room,extent*.62*(1-ease(t)))
  }}
 }
 release();colors();hovered=null;clearTimeout(delay)
}
// The page opens during the last bit of work, while the loose part is still in hand.
// Keep the old construction scenes available in a local rehearsal only.
const rehearsal=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
 && new URLSearchParams(location.search).get('rehearse')==='build'
let madeEntrance=false,docking=null,unfolding=null
function returnToSlot(underName){
 unfolding=null
 tidy();release();clearTimeout(delay);pointer=hovered=null
 callBack.style.display='none'
 // Once he starts heading home the whole return belongs to this sheet.
 canvas.style.position='absolute'
 canvas.style.top=scrollY+'px'
 const b=(portrait||slot).getBoundingClientRect()
 const goal={x:b.left+b.width/2,y:b.top+b.height/2}
 docking={goal,size:extent,final:portrait?Math.min(b.width*.43,b.height*.44):b.width*.45,start:clock}
 if(underName){
  // Guide the leading coil below the name. The same trail and springs
  // as an ordinary trip carry the other lobe around the bend.
  const start=pos,low=underName.bottom+10
  const bend={x:underName.right+14,y:low}
  bendTo({x:start.x-18,y:start.y+28},{x:bend.x+(start.x-bend.x)*.34,y:low},bend)
  bendTo({x:goal.x+40,y:low},{x:goal.x-15,y:low-2},goal)
 }else visit(null,goal,false)
 pace=1.04;anticipation=.06
}
function dockStep(dt){
 const d=docking
 pet.step(dt);advance(dt)
 if(d.bed){
  const r=nest.getBoundingClientRect()
  d.goal={x:r.left+r.width*.5,y:r.bottom-r.width*.39}
 }
 const near=ease(1-dist(pos,d.goal)/Math.max(110,d.size*2.9))
 // The front turns fit first. Let the rest catch up over the last bend.
 const scale=d.size+(d.final-d.size)*near
 extent+=(scale-extent)*(1-Math.exp(-dt*16))
 if(path.length)return
 if(!d.from){d.from={...pos};d.settle=clock}
 const u=ease((clock-d.settle)/.48)
 pos={x:d.from.x+(d.goal.x-d.from.x)*u,y:d.from.y+(d.goal.y-d.from.y)*u}
 extent+=(d.final-extent)*u
 interest=0;gaze.x*=Math.exp(-dt*7);gaze.y*=Math.exp(-dt*7)
 if(clock-d.settle>(d.bed?.64:.98)){
  if(d.bed){bedtime=clock;napping=true}
  parkInHeader()
  syncMark()
 }
}
// Typeset the final seven marks in place. Keep the actual text selectable,
// including its italics, and restore the original nodes on interruption.
function looseType(el){
 const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),letters=[],undo=[]
 while(walk.nextNode()){
  const node=walk.currentNode
  for(const m of node.data.matchAll(/\S/gu))letters.push({node,i:m.index,char:m[0]})
 }
 const end=letters.slice(-7)
 if(end.length<7)return
 const pieces=[]
 for(const node of new Set(end.map(l=>l.node))){
  const row=document.createElement('span')
  row.style.all='unset'
  let offset=0
  for(const l of end.filter(l=>l.node===node)){
   const span=document.createElement('span')
   span.style.cssText='all:unset;position:relative'
   span.textContent=l.char
   row.append(node.data.slice(offset,l.i),span)
   pieces.push(span)
   offset=l.i+l.char.length
  }
  row.append(node.data.slice(offset))
  node.replaceWith(row)
  undo.push(()=>row.replaceWith(node))
 }
 return {pieces,restore:()=>undo.forEach(f=>f())}
}
function looseNodes(el){
 const pieces=[...el.querySelectorAll('circle')].slice(-7).sort((a,b)=>a.cy.baseVal.value-b.cy.baseVal.value)
 if(pieces.length!==7)return
 const original=pieces.map(p=>p.getAttribute('style'))
 return {pieces,restore:()=>pieces.forEach((p,i)=>original[i]==null?p.removeAttribute('style'):p.setAttribute('style',original[i]))}
}
function setPieces(a,{seam,beat,hold}){
 const {pieces,points}=a.parts,tree=a.kind==='tree'
 const next=Math.min(6,Math.floor(seam)),q=points[next],prev=points[Math.max(0,next-1)]
 const dx=next?prev.x-q.x:-11,dy=next?prev.y-q.y:0
 // Each stitch already eases into its landing.
 const f=1-(seam-next)
 const x=q.x+dx*f,y=q.y+dy*f
 const lift=tree?-11*beat:a.parts.dir*(q.height*.48+9+extent*.115+beat*9+hold*6)
 for(const [i,p] of pieces.entries()){
  const down=ease(seam-i)
  if(tree){
   p.style.opacity=String(clamp((seam-i)*4,0,1))
   const flying=i===next&&down<1
   p.style.transform=flying?'translate('+(x-q.x)/a.parts.scale+'px,'+(y+lift-q.y)/a.parts.scale+'px)':''
   p.style.stroke=seam>i&&seam<i+1.36?'var(--accent-light)':''
   p.style.strokeWidth='2.5'
  }else{
   const offset=(1-down)*(i%2?5:8)+(i===next?beat*3:0)
   p.style.top=(a.parts.dir*offset)+'px'
   p.style.opacity=String(.5+.5*down)
  }
 }
 return {x,y:y+lift-(tree?3:0)}
}
function chooseTake(count){
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
 const n=local?Number(new URLSearchParams(location.search).get('take')):0
 return Number.isInteger(n)&&n>=1&&n<=count?n-1:Math.floor(Math.random()*count)
}
function startWork(){
 const variant=chooseTake(2)
 let el=document.querySelector('.notebook header canvas,#machine,.spread .essays h2,.timeline:has(#moment),body.legacy h1,.dream h1')
 if(!el)return false
 let kind=el===network?'thread':el.id==='machine'?'bolt':el.matches('h2')?'rule':el.matches('.timeline')?'interval':'type'
 let parts
 if(variant&&kind!=='bolt'&&kind!=='interval'){
  const tree=document.querySelector('.intro .tree')
  const nodes=tree?.getBoundingClientRect().width>0
  const target=nodes?tree:document.querySelector('.notebook header h1+p,.definition p,.legacy .byline,.legacy .eyebrow,.legacy .intro p,.dream .title em')
  if(target){
   parts=nodes?looseNodes(target):looseType(target)
   if(parts){
    el=target;kind=nodes?'tree':'letters'
    parts.points=parts.pieces.map(piece=>{
     const b=piece.getBoundingClientRect()
     return {x:b.left+b.width/2,y:b.top+b.height/2,height:b.height}
    })
    if(nodes)parts.scale=tree.getScreenCTM().a
   }
  }
 }
 const b=el.getBoundingClientRect()
 if(!b.width||b.top<0||b.bottom>innerHeight){parts?.restore();return false}
 const right=kind!=='bolt'&&kind!=='thread'
 const fx={rule:.81,thread:.18,bolt:variant?.33:.22,interval:.21,type:.88}[kind]
 const fy={rule:0,thread:.54,bolt:variant?.53:.69,interval:.15,type:.7}[kind]
 const aim=parts?parts.points[3]:{x:b.left+b.width*fx,y:b.top+b.height*fy}
 const place={x:aim.x+(right?1:-1)*extent*.94,y:aim.y-extent*.57}
 if(kind==='letters'){
  place.x=Math.min(pageW-extent,parts.points[6].x+extent*1.55)
  place.y=aim.y+extent*(place.x>aim.x+extent?.96:1.5)
 }
 if(kind==='tree'){place.x=b.right+extent*.88;place.y=b.top+b.height*.48}
 if(kind==='interval'){place.x=aim.x;place.y=aim.y-extent*.83}
 if(kind==='rule'){place.x=b.right;place.y=aim.y-extent*.75}
 if(kind==='thread'){
  // Work from above on a phone so the new edge stays in view.
  place.x=pageW<=760?b.left+extent*.32:b.left-extent*.62
  place.y=pageW<=760?b.top+extent*.43:b.top+b.height*.38
 }
 if(kind==='bolt'){
  if(variant){place.x=b.left+b.width*.15;place.y=b.top+b.height*.36}
  else place.y=aim.y-extent*.87
 }
 if(kind==='type')place.y=b.bottom+extent*.58
 let score=-Infinity,best
 for(let y=30;y<pageH-26;y+=8)for(let x=22;x<pageW-22;x+=8){
  const p={x,y},d=dist(p,aim)
  if(d>extent*(parts?2.45:1.95)+36)continue
  // Keep the work visible between the outstretched tip and the back loop.
  const space=parts?Math.min(...parts.points.map(pt=>dist(pt,p))):0
  const value=Math.min(free(p),extent*.87)-.46*dist(p,place)-.48*Math.max(0,extent*.76-d)
    -(parts?1.2*Math.max(0,extent*1.32-space):0)
  if(value>score){score=value;best=p}
 }
 if(!best){parts?.restore();return false}
 if(parts)parts.dir=best.y<aim.y?-1:1
 pos=best;release();body.length=0;turn=.15;interest=.08;attentive=0
 yaw=heading=Math.atan2(aim.y-pos.y,aim.x-pos.x)
 playing=true;entering=false;idle=wake=clock
 const a=errand={el,aim,kind,parts,variant,stage:'working',start:clock,strength:1,
  notice:1.5,hesitation:1.47-.16*pet.trust,side:right?1:-1,tempo:1}
 if(kind==='rule'){
  a.border=el.style.borderTopColor
  el.style.borderTopColor='transparent'
 }
 if(kind==='type')a.tilt=el.style.rotate
 document.body.classList.add('already-built')
 readyAt=repeatAt=clock+8+Math.random()*4
 nextVisit=clock+5
 work(a,0,0)
 // Settle into the first pull against the actual page before painting.
 // This advances the springs without spending any of the first stitch.
 for(let i=0;i<12;i++)simulate(1/120)
 render()
 return true
}
// The last part of the job is suddenly very urgent. Keep each contact
// briefly still so the placement is readable even at a low frame rate.
const taps=[0,.27,.51,.73,.93,1.11]
function construction(t,rush){
 let seam=ease((t-.08)/.55)+ease((t-.79)/.56)
 for(let i=0;i<5;i++)seam+=ease((rush-taps[i])/((taps[i+1]-taps[i])*.77))
 const build=Math.max(0,seam-2)
 const beat=sin(PI*(seam%1))
 return {seam,build,beat,finish:build/5,loose:1-seam/7}
}
function catchesViewer(a,delay=0){
 const since=a.since-delay
 return since>=0&&since<.64||since>=.91&&since<a.hesitation||since>=a.hesitation+1.25
}
function work(a,t,dt){
 const previous=a.since
 const since=a.since=t-a.notice
 if(previous<0&&since>=0)ripple()
 if(previous<.91&&since>=.91)ripple(.52)
 const rush=since-a.hesitation
 const look=catchesViewer(a)
 const {seam,build,beat,finish,loose}=construction(t,rush)
 const retreat=ease((rush-1.09)/.39)
 const startle=ease((since-.065)/.16)*(1-ease((since-.62)/.24))
 const check=ease((since-.91)/.14)*(1-ease((rush+.08)/.21))
 a.alarm=startle+.85*check
 a.brace=startle+.68*check+.26*ease((since-.07)/.11)*(1-ease((since-.18)/.2))
 a.hurry=ease(rush/.15)*(1-ease((rush-1.05)/.23))
 a.stroke=beat*(.44+.56*a.hurry)
 a.recoil=a.brace+((a.recoil??0)-a.brace)*Math.exp(-dt*12)
 a.followThrough=a.stroke+((a.followThrough??0)-a.stroke)*Math.exp(-dt*18)
 const hold=ease((t-1.35)/.16)*(1-ease(rush/.13))
 const fade=1-ease((rush-1.3)/.35)
 const detail={seam,build,beat,hold,fade,loose,from:pos,variant:a.variant,amount:loose,contact:null,finish}
 if(a.parts){
  detail.contact=setPieces(a,detail)
 }else if(a.kind==='thread'||a.kind==='bolt'||a.kind==='interval'){
  a.signal=a.kind==='interval'&&!a.variant?'lemni-touch':'lemni-build'
  if(!a.yielded)a.el.dispatchEvent(new CustomEvent(a.signal,{detail}))
 }else if(a.kind==='rule'){
  const b=a.el.getBoundingClientRect()
  const step=Math.min(32,b.width*.052)
  const x=b.right-step*(7-seam)
  const y=b.top+.5-beat*Math.min(29,extent*.32)
  a.line={left:b.left,top:b.top+.5,x,y,step,seam,fade}
  detail.contact={x,y}
 }else{
  a.el.style.rotate=(-1.65*loose+.21*beat)+'deg'
 }
 // If a reader takes over the timeline, release the last grip in place.
 if(a.signal&&!detail.contact)a.yielded=true
 reach(a,a.yielded?a.touch||a.aim:detail.contact||a.aim,a.yielded?0:1-retreat)
 a.look=look?a.viewer||pos:a.touch
 if(!following()&&rush>1.19&&slot){
  const r=slot.getBoundingClientRect()
  a.look={x:r.left+r.width/2,y:r.top+r.height/2}
 }
 const k=1-Math.exp(-dt*(look?13:9))
 const dx=a.look.x-pos.x,dy=a.look.y-pos.y,d=Math.max(40,hypot(dx,dy))
 gaze.x+=(dx/d-gaze.x)*k;gaze.y+=(dy/d-gaze.y)*k
 interest+=((look?.04:.115)-interest)*k
 if(!a.back){
  const away=a.touch.x>pos.x?-1:1
  // Keep the recoil in the nearest patch of paper, even on phones.
  const room=away<0?pos.x:pageW-pos.x
  a.back=away*clamp((room-extent*.62)/extent,.06,.46)
 }
 if(rush>1.68){
  tidy()
  if(!following()){returnToSlot();return}
  const destination={x:clamp(pos.x+(pos.x<pageW/2?-1:1)*extent*1.4,24,pageW-24),
    y:clamp(pos.y+extent*(pos.y<pageH*.5?1.6:-1.6),36,pageH-36)}
  visit(null,destination,false)
 }
}
function drawRule(line){
 const {left,top,x,y,step,seam,fade}=line
 const laid=x-step*(seam%1)
 ctx.save();ctx.strokeStyle=getComputedStyle(errand.el).color;ctx.lineWidth=1
 ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(laid,top)
 ctx.quadraticCurveTo((x+laid)*.5,top,x,y);ctx.stroke()
 // Tiny wet points of ink settle into the finished rule.
 ctx.fillStyle=ink;ctx.globalAlpha=fade
 for(let i=1;i<=Math.floor(seam);i++){
  const r=1.9+1.55*(1-ease(seam-i))
  ctx.beginPath();ctx.arc(x-step*(seam-i),top,r,0,tau);ctx.fill()
 }
 ctx.restore()
}

let entrance=null
function appear(){
 if(napping){syncMark();return}
 clearTimeout(arrival);cancelAnimationFrame(frame)
 if(paused||suspended||(!following()&&(!rehearsal||madeEntrance))){syncMark();return}
 parked=false
 Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%'})
 canvas.id='lemni-traveler'
 if(canvas.parentNode!==document.body)document.body.append(canvas,callBack)
 arrivalSide=Math.random()<.5?-1:1
 opened=true;playing=false;entering=true;returning=false
 pointer=null;pet.reset();restEyes();phaseOffset=Math.random()*tau
 canvas.style.display='block';canvas.style.opacity='0'
 callBack.style.display='none'
 if((rehearsal&&!madeEntrance)||demo){
  madeEntrance=true
  callBack.style.display=following()?'block':'none'
  guestLayout(true)
  if(demo){
   playing=true;entering=false;idle=wake=clock;armVisit();syncMark()
   last=performance.now();frame=requestAnimationFrame(loop)
   return
  }
  if(startWork()){
   syncMark()
   canvas.style.opacity='1';last=performance.now();frame=requestAnimationFrame(loop)
   return
  }
  callBack.style.display='none'
 }
 if(!following()){hideVisitor();return}
 syncMark()
 const trust=pet.trust
 arrival=setTimeout(()=>{
  if(!following()||suspended||paused)return
  callBack.style.display='block'
  guestLayout(true)
  canvas.style.opacity='1'
  entrance={start:clock,duration:3.9-1.32*trust,first:Math.random()<.5?-1:1,
   margin:extent*3.5,hesitate:.42+.13*Math.random(),bend:.29+.22*Math.random()}
  yaw=heading=arrivalSide<0?0:PI
  turn=interest=0;gaze.x=gaze.y=0;lookAt=null
  pupils.length=0;third=null
  last=performance.now();frame=requestAnimationFrame(loop)
 },660+(1-trust)*(780+Math.random()*430))
}
function finishEntrance(){
   entrance=null;restEyes()
   // Keep the wake behind him as the edge becomes an ordinary route.
   target=guide=null;path=[];previous={...pos,at:0};travel=0;starts=clock
   if(!entering||suspended||!following())return
   armVisit();entering=false;playing=true;wake=idle=clock;nextVisit=clock+3.6;attentive=.46;pulse=.27
   const heading=[...document.querySelectorAll('h1,h2,main a')].find(el=>{
    const r=el.getBoundingClientRect()
    return r.width&&r.top>0&&r.bottom<pageH&&Math.abs(pos.y-r.top)<pageH*.47
   })
   if(!scrolling){
    if(heading&&pageW>670)visit(heading,null,true)
    else driftClear()
   }
}
// Only steer the destination. The same springs that follow the cursor
// carry the leading bend and the rest of the loop through the open edge.
function senseEntrance(dt){
 const a=entrance,u=(clock-a.start)/a.duration
 idle=clock;pet.step(dt)
 const side=arrivalSide,edge=side>0?pageW:0
 const lean=ease(u/.23),commit=ease((u-a.hesitate)/(.93-a.hesitate))
 const scan=a.first*(ease((u-.09)/.13)-1.9*ease((u-.25)/.18)+.9*ease((u-.48)/.21))
 const flinch=ease((u-a.hesitate+.1)/.12)*(1-ease((u-a.hesitate-.03)/.14))
 const inward=extent*(-1.6+1.05*lean-.13*flinch)-Math.max(0,72-extent)*.52*lean
 const arc=extent*(scan*.19+a.first*a.bend*sin(PI*commit)+.11*lean*(1-commit)*sin(phase*2.4))
 pos={x:(edge-side*inward)*(1-commit)+opening.x*commit,
  y:opening.y+arc}
 recordTrail()
 a.winding=.63*sin(PI*commit)
 const follow=1-Math.exp(-dt*8)
 const look=cursor?scan+(clamp((cursor.y-pos.y)/220,-1,1)-scan)*ease((u-.24)/.23):scan
 gaze.x+=(-side*.72-gaze.x)*follow
 gaze.y+=(look*.86-gaze.y)*follow
 interest+=(.16+.12*lean+.13*sin(PI*commit)-interest)*follow
 heading=(side<0?0:PI)-side*(scan*.4+a.first*.6*sin(tau*commit))
 a.drive=.26+.16*lean+.41*sin(PI*commit)-.16*commit
 a.margin=extent*3.5*(1-ease((u-.68)/.32))
 a.aim={x:pos.x-side*130,y:pos.y+look*170}
 a.open=ease((u-.17)/.08)*(1-ease((u-.89)/.11))
}
function hideVisitor(){
 if(press)endPress()
 finger=null;tidy()
 if(docking?.bed&&!nest.hidden){napping=true;bedtime=clock}
 clearTimeout(arrival);clearTimeout(scrollTimer);clearTimeout(delay)
 unfolding=docking=entrance=null;scrolling=entering=playing=false
 cancelAnimationFrame(frame)
 callBack.style.display='none'
 if(!parked)canvas.style.display='none'
 syncMark()
}
// Scroll with the paper, then swim towards the next opening. The live guide,
// springs and recently travelled path all use the same frame of reference.
let lastScroll=scrollY
function pageMoved(){
 const dy=scrollY-lastScroll
 if(dy&&press)endPress()
 lastScroll=scrollY
 if(!dy||!playing||docking||paused||suspended||returning)return
 if(!home&&!following()){
  if(scrollY>=8)hideVisitor()
  return
 }
 if(!scrolling){
  tidy();clearTimeout(delay);finger=null
  pointer=hovered=guide=target=null;curiousAt=0;watching=false;path=[]
  scrolling={delta:0,side:pos.x<pageW/2?-1:1,dx:0,dy:0,dir:0,speed:0,fast:-1,coast:-1}
 }
 const s=scrolling
 s.delta+=dy
 if(Math.sign(dy)!==s.dir){
  s.dir=Math.sign(dy);pulse=.72;attentive=.64
 }
 s.moved=clock
}
function shiftSpring(dx,dy){
 pos={x:pos.x+dx,y:pos.y+dy}
 for(const p of body){p.x+=dx;p.y+=dy}
 for(const p of trail){p.x+=dx;p.y+=dy}
}
function carryScroll(){
 const s=scrolling
 if(home||!s.delta)return
 // On Home the canvas itself travels with the paper. On the other
 // pages the viewport canvas stays still, so carry the entire spring.
 shiftSpring(0,-s.delta)
 if(!outline.track?.(lastScroll))outline=viewportMap(pageW,pageH)
}
// Sample a whole strip of paper. A gap at the very edge may end at the
// first line of type, or at the fixed recall button in the right margin.
function chaseLane(edge,dir,depth){
 let best=pos.x,score=-Infinity
 const step=pageW<600?3:6
 for(let x=8;x<=pageW-8;x+=step){
  let room=extent,space=0
  // Home's paper continues beyond the viewport. Leave a little space
  // behind the first visible coil there, too.
  for(let d=home?-Math.ceil(extent/6)*6:0;d<=depth;d+=6){
   const gap=Math.min(extent,outline.distance(x,edge+dir*d))
   room=Math.min(room,gap);space+=gap
   if(room<7)break
  }
  const value=room+space*3/depth-Math.abs(x-pos.x)*.06-(room<7?100:0)
  if(value>score){score=value;best=x}
 }
 return best
}
// Only shorten a long trip once the last coil is out of sight. Keep
// every spring and its velocity, and swim in through the edge just passed.
function catchUp(s,edge,dir,depth){
 const best=s.lane=chaseLane(edge,dir,depth)
 const y=edge-dir*Math.max(extent*.95,...body.map(p=>dir*(p.y-pos.y)+base*1.3))
 shiftSpring(best-pos.x,y-pos.y)
 trail.length=0;recordTrail()
 s.side=best<pageW/2?-1:1
 s.dx=0;s.dy=dir;s.launched=true
 pulse=.8;attentive=.82;ripple(.54)
}
function swim(dt){
 const s=scrolling,age=clock-s.moved
 idle=clock;pet.step(dt)
 const change=1-Math.exp(-dt*14)
 const speed=Math.min(1250,Math.abs(s.delta)/Math.max(.008,dt))
 s.speed+=(speed-s.speed)*change
 if(speed>860)s.fast=clock
 const top=home?lastScroll:0,h=home?innerHeight:pageH
 const depth=Math.min(h*.34,extent*2.4+98)
 const behind=pos.y<top+extent*.85?1:pos.y>top+h-extent*.85?-1:0
 if(behind){
  const edge=behind>0?top:top+h
  const hidden=body.every(p=>behind*(edge-p.y)>base*1.3)
  if(hidden&&(!s.launched||s.chase!==behind||behind*(edge-pos.y)>extent*2.7)){
   // Let a flick outrun him. Consecutive wheel events share a single
   // catch-up and a quick reversal may bring him back all by itself.
   if(clock-s.fast<.07){s.delta=0;return}
   catchUp(s,edge,behind,depth)
  }else if(s.chase!==behind){
   // Still visible, so steer sideways into the opening first.
   s.lane=chaseLane(edge,behind,depth)
   s.launched=false
  }
  s.chase=behind
 }else if(s.chase&&(s.chase>0?pos.y-top:top+h-pos.y)>depth*.86){
  s.chase=0;s.launched=false;s.coast=clock
 }
 const offset=pos.y-top
 const dir=s.chase||s.dir
 const since=Math.min(age,clock-s.coast)
 const flow=s.chase?1:1-ease((since-.045)/.31)
 const rush=s.chase?1-ease(((dir>0?offset:h-offset)/depth-.43)/.75):0
 // As the rush tails off, bank into a paragraph break if there is one.
 const coast=age>.05&&(s.chase||clock-s.coast<.36)?1-rush:0
 const front=offset/h
 const roomAhead=dir>0?1-front:front
 const lead=clamp((roomAhead-.17)/.32,0,1)
 const reach=extent*.75+Math.max(48*coast,Math.min(62,s.speed*.055))
 const hurry=clamp(s.speed/850,0,1)
 const edge=Math.min(pos.x,pageW-pos.x)
 const sway=.27*sin(phase*3.4)
 const towardSide=(edge>extent*1.3?.24:.05)+.28*hurry
 if(!home){
  const space=Math.min(pos.y,pageH-pos.y)
  s.bend=flow*((s.bend||0)*(1-change)+change*Math.max(rush,ease((space-extent*.95)/extent)))
 }
 let score=-Infinity,best
 // Look ahead along a fan of short paths. Test the whole segment so the
 // tip can turn along a baseline instead of cutting across a word.
 for(let i=-9;i<=9;i++){
  const x=sin(i*.215),y=dir*cos(i*.215)
  for(let d=5;d<=reach;d+=5){
   const px=pos.x+x*d,py=pos.y+y*d
   const room=outline.distance(px,py)
   if(room<(pageW<600?6.4:9)||py<Math.min(pos.y,top+16)||py>Math.max(pos.y,top+h-16))break
   const outward=x*s.side
   const alignment=x*s.dx+y*s.dy
   const across=rush?(Math.abs(s.lane-pos.x)-Math.abs(s.lane-px))*rush:0
   const forward=y*dir*(.22+.85*lead+rush)+outward*towardSide*(1-rush)+alignment*.19+x*sway
   const rank=d*forward*(1-.78*coast)+Math.min(room,extent*.8)*(.87+1.4*coast)+across*3.4
   if(rank>score){score=rank;best={x:px,y:py,dx:x,dy:y,d}}
  }
 }
 if(!best){
  // A page jump can land the guide inside ink. Recover through the nearest
  // clear patch, leaving the individual spring positions intact.
  for(let d=9;d<=extent*2&&!best;d+=8)for(let i=0;i<20;i++){
   const dx=sin(i*tau/20),dy=dir*cos(i*tau/20)
   const x=pos.x+dx*d,y=pos.y+dy*d
   if(outline.distance(x,y)>(home?12:Math.min(12,extent*.18))&&y>top+12&&y<top+h-12){best={x,y,dx,dy,d};break}
  }
 }
 if(best){
  s.dx+=(best.dx-s.dx)*change;s.dy+=(best.dy-s.dy)*change
  const drive=Math.max(Math.min(1080,s.speed*.64+speed*.54),rush*(520+extent*5))
  const step=Math.min(best.d,dt*(165*flow+drive)*(.25+.75*lead))
  pos={x:pos.x+step*best.dx,y:pos.y+step*best.dy}
  lookAt=best
  gaze.x+=(s.dx-gaze.x)*change;gaze.y+=(s.dy-gaze.y)*change
  heading=Math.atan2(s.dy,s.dx)
  recordTrail()
  // A wheel jump can replace the whole route with ink. Seed a short
  // clear wake so the body still has a guide during that first frame.
  if(!home&&trail.length===1&&outline.distance(pos.x,pos.y)>6){
   for(let d=3;d<extent*1.6;d+=3){
    const x=pos.x,y=pos.y-dir*d
    if(outline.distance(x,y)<6)break
    trail.push({x,y})
   }
  }
 }
 s.delta=0
 interest+=(.065*flow-interest)*change
 pulse*=Math.exp(-dt*4)
 if((!s.chase&&since>.36)||age>1.35){
  scrolling=false;previous={...pos,at:0};travel=0;starts=clock
  nextVisit=clock+1.8
  if(!home)opening=landing(arrivalSide)
 }
}
function refreshVisitor(event){
 if(press){
  if(pageW===document.documentElement.clientWidth&&pageH===innerHeight)return
  endPress()
 }
 // The delayed peek measures its own landing once the page is assembled.
 if(parked||docking||(entering&&!entrance))return
 if(demo&&event?.type==='resize')previewPlaced=false
 if(errand?.stage==='working'&&event?.type!=='toggle'&&
   (event?.type!=='resize'||pageW===document.documentElement.clientWidth&&pageH===innerHeight)){
  outline=viewportMap(pageW,pageH);return
 }
 if(!playing&&!entering||suspended||!canvas.isConnected)return
 if(!following()){hideVisitor();return}
 if(scrolling&&!event?.type)return
 clearTimeout(scrollTimer)
 scrollTimer=setTimeout(()=>{
  if(!playing&&!entering)return
  // Mobile browser bars can resize the window during a flick. Retain
  // the same spring and pursuit when only the visible height changes.
  if(scrolling&&pageW===document.documentElement.clientWidth){
   pageH=innerHeight
   if(canvas.height!==Math.round(pageH*ratio))canvas.height=Math.round(pageH*ratio)
   canvas.style.height=pageH+'px'
   outline=viewportMap(pageW,pageH)
   return
  }
  tidy();scrolling=false;guestLayout(false);idle=clock;nextVisit=clock+3
 },110)
}
function checkActivity(){
 const hidden=document.hidden||!!document.querySelector('dialog[open],figure.wide')
 if(hidden===suspended)return
 suspended=hidden
 if(hidden)hideVisitor()
 else appear()
}
const {PI,sin,cos,hypot}=Math,tau=PI*2,quiet=matchMedia('(prefers-reduced-motion: reduce)');
let mode=0,frame;
const size=2/3; // Scale Lemni in page coordinates without scaling the page or pointer.
const curves=[
 t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-sin(3*t)],
 t=>[2.35*cos(t),1.65*sin(2*t),1.1*sin(t)],
 t=>[2.1*cos(t),2.1*sin(t),1.25*cos(4*t)],
 t=>[2*cos(3*t),2*sin(2*t),1.3*sin(4*t+.6)]
];
const motion=document.querySelector('#motion'),links=[...document.links,sky].filter(Boolean);
let pageW,pageH;let paused=quiet.matches||saved(pauseKey),birth=0,extent,pos,target,path=[],outline,ink,paper,pupilInk,ratio;
let interest=0;let gaze={x:0,y:0},pointer=null,clock=0,pulse=0,last=0,starts=0,travel=0,previous,delay;
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y),clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const pet=instincts();
let anticipation=0,pace=1;
function box(rect){
 const x=rect.left+(home?scrollX:0),y=rect.top+(home?scrollY:0);
 return {x,y,r:x+rect.width,b:y+rect.height}
}
// Each destination is either a measured text element or a clear patch of paper.
let seedPoint,opening,opened=false,wake=0,idle=0,nextVisit=0,hovered=null,watching=false;
let investigate=null,visitCount=0,attentive=0,curiousAt=0;
const seed=document.querySelector('#seed');
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const plate=document.querySelector('.plate'),call=document.querySelector('#call');
const graph=plate?.querySelector('.space'),hint=document.querySelector('#hint');
let returning=false,phaseOffset=0,playing=false;
// A short, self-contained glance. Cursor motion never starts a visit.
let cursor=null,peekAt=Infinity,peek=0,peekAim=null,cameBack=false;
let outing=null,nextOuting=14
function restEyes(){
 peek=0;peekAim=outing=null
 peekAt=clock+(home&&!cameBack?2.1+Math.random()*1.6:6+Math.random()*5)
}
function glance(dt){
 const age=clock-peekAt;
 const curious=home&&!cameBack
 if(age>=2.15){restEyes();peekAt=clock+(curious?7+Math.random()*6:15+Math.random()*14)}
 if(age>=0&&age<2.15&&!peekAim){
  peekAim=cursor||{x:opening.x+(parked?240:-240),y:opening.y+(Math.random()-.5)*340};
  // Choose a direction first. Only a visible eye can lead the lean.
  if(curious&&!finger&&body.length){
   const x=peekAim.x-opening.x,y=peekAim.y-opening.y,d=hypot(x,y)||1
   outing={dx:x/d,dy:y/d,start:clock,tip:null}
  }
  if(outing&&clock>nextOuting&&Math.random()<.16){
   const edge=graph.getBoundingClientRect()
   if(edge.top>0&&edge.bottom<innerHeight){
    outing.edge=Math.min(pageW-7,edge.right+scrollX+8)
    outing.dx=1;outing.dy=0
    nextOuting=clock+42
   }
  }
 }
 if(outing?.edge&&!finger){
  const t=clock-outing.start
  peekAim={x:outing.edge+54,y:opening.y+extent*(-1.8+2.8*ease((t-.87)/.49))}
 }
 const lean=peekAim?ease((age-(outing?.24:0))/.65)*ease((2.15-age)/.82):0;
 peek=outing?ease(age/.25)*ease((2.13-age)/.35):peekAim?ease((age-.26)/.36)*ease((1.74-age)/.38):0;
 const x=peekAim?peekAim.x-opening.x:0,y=peekAim?peekAim.y-opening.y:0;
 const d=Math.max(finger?35:90,hypot(x,y)),amount=lean*(finger?.74:curious?.67:.28);
 gaze.x+=(x/d*amount-gaze.x)*(1-Math.exp(-dt*8));
 gaze.y+=(y/d*amount-gaze.y)*(1-Math.exp(-dt*8))
}
function controls(){
 if(!home)return;
 syncMark();
 const text=playing?'Call Lemni home':'Invite Lemni out to play';
 call.setAttribute('aria-label',text);
 graph.setAttribute('aria-label',text);
 hint.hidden=!playing;
 graph.disabled=call.disabled=!opened||returning||paused;
}
function homeward(){
 if(press)endPress()
 finger=null;tidy()
 idle=clock
 follow(false)
 if(!home){if(playing&&!scrolling&&scrollY<40)returnToSlot();else hideVisitor();return}

 if(!opened||paused)return;
 scrolling=false;clearTimeout(delay);curiousAt=0;
 pointer=hovered=null;playing=false;
 visit(null,opening,false);returning=true;controls();
}
function atHome(){
 if(!home)return;
 const away=opened&&dist(pos,opening)>extent*.88;
 plate.classList.toggle('away',away);
 if(returning&&!path.length){
  cameBack=true
  returning=false;pos=opening;release();pet.reset();restEyes();controls()
 }
}
function beginScene(){
 flight=chooseTake(3)
 phaseOffset=Math.random()*tau;returning=playing=false;pointer=hovered=null;curiousAt=0;
 mode=0;clearTimeout(delay);restEyes();controls()
}
if(home)graph.onclick=call.onclick=()=>{
 if(!opened||paused||returning)return;
 if(playing){homeward();return}
 if(errand?.kind==='period')tidy()
 armVisit();follow(true);restEyes();playing=true;idle=clock;hovered=null;pointer=null;visitCount=0;
 controls();attentive=1;pulse=.8;
 const area=box(plate.getBoundingClientRect());
 const end=pageW<=760?{x:opening.x,y:area.b+54}:{x:area.x-32,y:opening.y+60};
 visit(null,end,false)
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&(playing||entering)&&!suspended&&!document.querySelector('dialog[open],figure.wide'))homeward()});
function chooseOpening(){
 const r=box(document.querySelector('.space').getBoundingClientRect());
 return {x:(r.x+r.r)/2,y:(r.y+r.b)/2}
}
function release(){
 guide=null;trail.length=0;winding=0;
 target=null;path=[];previous={...pos,at:0};travel=0;starts=clock;watching=false
}
function visit(el,point,auto){
 if(!opened||paused||(!playing&&point!==opening))return;
 if(el&&!auto&&!errand&&!docking&&!pet.shy)react('listen')
 if(winding<.025)trail.length=0
 returning=false;watching=auto;investigate=point;
 route(el,point);
 anticipation=pet.shy?0:auto?.27:.23-.17*pet.trust;
 pace=pet.shy?.57:auto?1.03:1.1-.36*pet.trust;
 nextVisit=clock+(auto?4.3+Math.random()*2.4:3.3)
}
function explore(){
 visitCount++;
 const visible=el=>{
  const b=el.getBoundingClientRect();
  return b.width&&b.top>8&&b.bottom<innerHeight-12
 };
 const options=[...document.querySelectorAll(home?'.entrylink, .preview, h1, footer a':'main a,h1,h2,h3,footer a')].filter(el=>visible(el)&&el!==target&&el!==hovered);
 const nearby=options.filter(el=>{
  const b=box(el.getBoundingClientRect());
  return dist(pos,{x:b.x+40,y:b.y+20})>165
 });
 const choices=nearby.length?nearby:options;
 const orb=document.querySelector('.notebook header canvas')
 if(orb&&visible(orb)&&Math.random()<.32){
  const b=orb.getBoundingClientRect()
  visit(null,{x:b.left+b.width*(pos.x<b.left+b.width/2?.71:.29),y:b.top+b.height*(.3+Math.random()*.4)},true)
  return
 }
 if(visitCount%3===0){visit(null,opening,true);return}
 if(choices.length){
  const link=choices[Math.floor(Math.random()*choices.length)];
  visit(link,null,true)
 }else{
  let point,score=-Infinity;
  for(let i=0;i<85;i++){
   const p={x:pageW*(.07+.86*Math.random()),y:(home?scrollY:0)+Math.random()*Math.min(innerHeight,pageH)};
   const value=Math.min(145,free(p))+.12*Math.min(dist(p,pos),560)+Math.random()*28;
   if(value>score){point=p;score=value}
  }
  visit(null,point,true)
 }
}
function notice(){
 if(docking||errand)return
 if(!opened||paused)return;
 const still=clock-idle;
 if(pet.shy){idle=clock;return}
 if(still>1.1||watching){
  pulse=1;attentive=1;
  if(watching){
   release();
   curiousAt=clock+.22
  }
  if(hovered)invite(hovered,100)
 }
 idle=clock;
}
// A short visit has a destination, a contact point and a way to put things back.
let errand=null,readyAt=Infinity,repeatAt=0

function armVisit(){
 if(demo){
  previewPlaced=false
  canvas.style.transition='opacity .18s'
  canvas.style.opacity='0'
 }
 repeatAt=0;readyAt=clock+(demo?.56:1.45+Math.random()*1.3)
}
function tidy(){
 const a=errand
 if(!a)return
 if(a.kind==='period')restorePeriod()
 if(a.copy){a.copy.remove();a.el.style.opacity=a.opacity}
 if(a.stage==='working'){
  restEyes()
  if(a.kind==='rule')a.el.style.borderTopColor=a.border
  if(a.kind==='type')a.el.style.rotate=a.tilt
  a.parts?.restore()
  if(a.signal)a.el.dispatchEvent(new CustomEvent(a.signal,{detail:null}))
 }else if(a.scene){
  a.scene.cleanup?.()
  repeatAt=clock+(demo?1.3:9+Math.random()*6)
 }
 errand=null
 nextVisit=clock+3
}
function onPage(p){
 return home?{x:p.x+scrollX,y:p.y+scrollY}:p
}
// Find space for the body beside the prop, using the existing glyph mask.
function beside(aim,side){
 const top=home?scrollY:0,bottom=Math.min(pageH,top+innerHeight)
 let score=-Infinity,best=aim
 for(let i=0;i<32;i++)for(const r of [1.14,1.42,1.65,1.92,2.22,2.52]){
  const p={x:aim.x+extent*r*cos(i*tau/32),y:aim.y+extent*r*sin(i*tau/32)}
  if(p.y<top+14||p.y>bottom-14||p.x<14||p.x>pageW-14)continue
  const room=Math.min(free(p),p.y-top,bottom-p.y,extent*.98)
  // Keep the rear loop clear of the action. Props that sweep an arc can
  // suggest a side, but walls and lettering still take priority.
  const bearing=side?(side[0]*cos(i*tau/32)+side[1]*sin(i*tau/32)):0
  const value=room-extent*.31*Math.abs(1.72-r)-.009*dist(p,pos)+extent*.39*bearing
  if(value>score){score=value;best=p}
 }
 return best
}
function tryVisit(){
 if(errand||!playing||!following()||paused||clock<readyAt||clock<repeatAt||!tricks.length)return
 if(!demo&&(pet.shy||clock-idle>26||finger||(hovered&&clock-idle<3)))return
 readyAt=clock+2.6
 // One independent, uniform draw. An offscreen prop waits for another opportunity.
 const trick=demo||tricks[Math.floor(Math.random()*tricks.length)]
 const scene=trick.start()
 if(!scene)return
 const {el,kind='trick'}=scene
 const aim=onPage(scene.aim),place=beside(aim,scene.side||trick.side)
 if(demo){
  if(!previewPlaced){
   pos=place;body.length=0;previewPlaced=true;canvas.style.opacity='1'
  }
  release();idle=clock;watching=true
 }else visit(null,place,true)
 if(dist(path.at(-1)||pos,aim)>extent*2.55+50){
  scene.cleanup?.();release();return
 }
 const variant=Math.floor(Math.random()*3)
 errand={scene,el,kind,aim,place,variant,mass:trick.mass,stage:'approach',start:clock,strength:0}
 pointer=null;clearTimeout(delay);curiousAt=0
}
let previewPlaced=false
function finishVisit(){
 tidy()
 if(demo){release();idle=clock}
 else driftClear()
}
function stage(name){
 errand.stage=name;errand.start=clock
}
function propCopy(a){
 const style=getComputedStyle(a.el),r=a.el.getBoundingClientRect()
 const copy=a.copy=document.createElement('span')
 copy.setAttribute('aria-hidden','true')
 copy.textContent=a.el.textContent
 copy.style.cssText='pointer-events:none;position:fixed;z-index:9;display:grid;place-items:center;margin:0;transform-origin:center;'
 Object.assign(copy.style,{font:style.font,color:style.color,letterSpacing:style.letterSpacing,
  left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
 if(a.kind==='apostrophe'){
  copy.style.transformOrigin='50% 24%'
  copy.style.textShadow='0 0 2px '+paper+', 0 0 4px '+paper
  copy.style.lineHeight=r.height+'px'
 }
 a.opacity=a.el.style.opacity;a.el.style.opacity='0'
 document.body.append(copy)
}
function shiftProp(a,x,y,angle){
 a.copy.style.transform='translate('+x+'px,'+y+'px) rotate('+angle+'deg)'
 return {x:a.aim.x+x,y:a.aim.y+y}
}
function reach(a,p,amount){
 a.touch=p;a.strength=amount;investigate=p
 if(!amount)a.tip=null
}
// A prop follows the pull with a short, mass-dependent lag. Aim and
// painting use the same phase, while the hand can arrive first. Recover
// that time before cleanup so every prop finishes on its original beat.
function propProgress(a,u,dt,contact){
 if(a.scene.balanced)return u
 const mass=a.mass??.35
 const give=.014+.091*mass
 const drive=u*(1-mass*(1-ease(contact/.72))*(1-ease(u/.2)))
 const prior=a.phase||0
 a.phase=prior+Math.max(0,drive-prior)*(1-Math.exp(-dt/give))
 return a.phase+(u-a.phase)*ease((u-.58)/.4)
}
function playVisit(dt){
 const a=errand
 if(a.stage==='working'){
  work(a,clock-a.start,dt)
  // His eyes can stop abruptly. The loops take time to slow down.
  const speed=1-.46*a.alarm+.58*a.hurry
  a.tempo+=(speed-a.tempo)*(1-Math.exp(-dt*9))
  pet.step(dt,false,a.tempo)
  return
 }
 pet.step(dt);advance(dt)
 let t=clock-a.start
 if(a.stage==='approach'){
  investigate=a.aim
  if(path.length)return
  stage('inspect');t=0
 }
 if(a.kind==='trick'){
  // Give a reader time to follow a discovery under their pointer or keyboard focus.
  if(a.scene.hold?.()&&t>a.scene.duration*.76){
   t=a.scene.duration*.76;a.start=clock-t
  }
  const u=clamp(t/a.scene.duration,0,1)
  const contact=grip&&grip.tip===a.tip?grip.load:0
  a.progress=propProgress(a,u,dt,contact)
  const point=a.scene.frame(a.progress,dt,contact)
  if(a.scene.balanced)a.balance=point
  a.forceX=point.forceX||0;a.forceY=point.forceY||0
  reach(a,onPage(point),(point.reach??1)*ease(u/.1)*ease((1-u)/.11))
  a.look=point.look?onPage(point.look):a.touch
  pulse=Math.max(pulse,point.pulse||0)
  if(u===1)finishVisit()
  return
 }
 if(a.stage==='inspect'){
  reach(a,a.aim,ease((t-.16)/.45))
  if(t<.61)return
  propCopy(a);pulse=1;react('jolt');ripple(.85,a.tip);stage('bump');t=0
 }
 if(a.kind==='arrow'){
  const slip=ease(t/.19)+.13*sin(t*19)*Math.exp(-t*3)
  const align=ease((t-1.33)/.5)+.07*sin((t-1.83)*17)*ease((t-1.83)/.1)*(1-ease((t-1.94)/.34))
  const f=slip*(1-align)
  const tilt=[28,-23,41][a.variant]
  const wobble=a.variant===2?9*sin(13*t)*Math.exp(-2*t):0
  const end=shiftProp(a,-3*f,Math.sign(tilt)*6*f,(tilt+wobble)*f)
  reach(a,end,1-ease((t-.04)/.36)+ease((t-.85)/.48)*(1-ease((t-1.85)/.46)))
  if(t>2.42){tidy();driftClear()}
  return
 }
 if(a.stage==='bump'){
  if(!a.landing){
   // Let the mark land in a free part of the bottom margin, clear of ink.
   // Save room for the trailing loop as he reverses with the letter.
   const floor=Math.min(pageH,scrollY+innerHeight)-Math.max(36,.82*extent)
   const target=a.aim.x*[.37,.62,.47][a.variant]
   let best=-Infinity
   for(let x=14;x<=Math.max(a.aim.x,80);x+=4)for(let dy=0;dy<60;dy+=5){
    const point={x,y:floor-dy}
    const score=Math.min(free(point),extent*.45)-.075*Math.abs(x-target)-.19*dy
    if(score>best){a.landing=point;best=score}
   }
  }
  const floor=a.landing.y,dx=a.landing.x-a.aim.x
  const u=clamp(t/.76,0,1)
  const bounce=Math.max(0,t-.76)
  const dy=(floor-a.aim.y)*u*u-[30,48,18][a.variant]*Math.abs(sin(bounce*12))*Math.exp(-bounce*5)
  a.drop=shiftProp(a,dx*ease(u),dy,-78*ease(u)+10*sin(12*bounce)*Math.exp(-bounce*5))
  reach(a,a.drop,1-ease(t/.26))
  if(t>[1.42,1.16,1.68][a.variant]){
   visit(null,{x:a.drop.x+.25*extent,y:a.drop.y-.51*extent},true)
   stage('fetch')
  }
 }else if(a.stage==='fetch'){
  investigate=a.drop
  if(!path.length){stage('lift');attentive=1}
 }else if(a.stage==='lift'){
  reach(a,a.drop,ease(t/.38))
  if(t>.43){
   visit(null,a.place,true);stage('carry')
   a.pick={...pos}
  }
 }else if(a.stage==='carry'){
  const u=clamp((pos.y-a.pick.y)/(a.place.y-a.pick.y||1),0,1)
  const p=shiftProp(a,pos.x-a.aim.x+(a.drop.x-a.pick.x)*(1-u)+10*u,
    pos.y-a.aim.y+(a.drop.y-a.pick.y)*(1-u),-78*(1-u)+6*sin(9*t)*u)
  reach(a,p,1)
  if(!path.length){a.held=p;stage('replace')}
 }else if(a.stage==='replace'){
  const f=1-ease((t-.15)/.53)
  const p=shiftProp(a,(a.held.x-a.aim.x)*f,(a.held.y-a.aim.y)*f,7*sin(t*10)*f)
  reach(a,p,1-ease((t-.72)/.55))
  if(t>1.45)finishVisit()
 }
}
// A grip has two parts. The whole spring leans into the pull, while the
// few turns actually touching the object can extend past the letter mask.
// Both run on the simulation clock, including the recoil after release.
let grip=null
function feelPull(dt){
 const a=errand
 if(grip&&grip.root!==body[0])grip=null
 if(a?.strength&&a.touch&&a.tip==null){
  a.tip=a.kind==='period'?periodTurn(a.touch,a.watchTurn):
   body.reduce((best,p,i)=>dist(p,a.touch)<dist(body[best],a.touch)?i:best,0)
  // Heavier jobs recruit a longer stretch of the spring. A light
  // touch, like lifting punctuation, keeps its shorter, quicker grip.
  const mass=press?.helping?1:a.mass??(a.kind==='period'?.16:.31)
  const span=press?.helping?39:Math.round(35+8*mass)
  grip={root:body[0],tip:a.tip,span,mass,x:0,y:0,load:0,speed:0,dx:0,dy:0,
   fastX:a.touch.x,fastY:a.touch.y,slowX:a.touch.x,slowY:a.touch.y,
   swayX:0,swayY:0,forceX:0,forceY:0,flexion:0,
   pinned:a.stage==='working'&&clock===a.start,
   arc:Array.from({length:span*2+1},(_,k)=>{
    const j=k-span,d=Math.abs(j)/span
    return {i:cycle(a.tip+j),x:0,y:0,vx:0,vy:0,reach:0,
     weight:(1-d*d)**3,lock:1-ease(d/(.35+.05*mass)),
     flex:.142-(.039+.029*mass)*d,drag:.71+(.04+.04*mass)*d}
   })}
 }
 if(!grip)return
 const g=grip,point=a?.tip===g.tip?a.touch:null,load=point?a.strength:0
 const dx=point?point.x-pos.x:0,dy=point?point.y-pos.y:0
 const k=g.pinned?1:1-Math.exp(-dt*9)
 const speed=point&&g.load>.03?clamp(hypot(dx-g.dx,dy-g.dy)/(dt*extent*2.8),0,1):0
 g.dx=dx;g.dy=dy
 g.speed+=(speed-g.speed)*k
 g.load+=(load-g.load)*k
 const lean=load*Math.min(.24,extent*.36/Math.max(1,hypot(dx,dy)))
 g.x+=(dx*lean-g.x)*k;g.y+=(dy*lean-g.y)*k
 if(!a?.balance&&!press?.helping){
  // The difference between fast and slow followers measures the moving
  // load, including abrupt reversals. Ignore detached props in free fall.
  const pull=point&&load>.06
  const catchUp=pull?1-Math.exp(-32*dt):1
  const drag=pull?1-Math.exp(-dt*(12-6*g.mass)):1
  g.fastX+=((point?.x??g.fastX)-g.fastX)*catchUp
  g.fastY+=((point?.y??g.fastY)-g.fastY)*catchUp
  g.slowX+=(g.fastX-g.slowX)*drag
  g.slowY+=(g.fastY-g.slowY)*drag
  const norm=Math.max(12,.41*extent)
  const x=(g.fastX-g.slowX)/norm,y=(g.fastY-g.slowY)/norm
  const damp=1/Math.max(1,hypot(x,y))
  const weight=load*g.mass
  const fx=weight*clamp(.77*x*damp+(a?.forceX||0),-1.35,1.35)
  const fy=weight*clamp(.77*y*damp+(a?.forceY||0)+.15,-1.35,1.35)
  const response=1-Math.exp(-dt*17)
  g.forceX+=(fx-g.forceX)*response;g.forceY+=(fy-g.forceY)*response
  g.swayX+=(g.forceX-g.swayX)*k;g.swayY+=(g.forceY-g.swayY)*k
  const gather=weight*(.68*(1-g.load)+.45*Math.min(1,hypot(fx,fy)))
  g.flexion+=(gather-g.flexion)*response
 }
}
function stretch(dt){
 if(!grip)return
 const g=grip,a=errand?.tip===g.tip?errand:null
 const tip=body[g.tip],amount=a?.strength||0
 const dx=amount?a.touch.x-tip.x:0,dy=amount?a.touch.y-tip.y:0
 const step=dt*60
 let moving=false
 for(const q of g.arc){
  const f=amount*q.weight,lock=amount*q.lock
  // The inner and outer bends carry the traveling wave around the grip.
  // Both bends meet on the exact same contact, even on a long reach.
  const j=nearTurn(q.i,g.tip)/g.span
  const bow=(.237-.042*g.mass)*f*sin(PI*j)*sin(phase*2.4-3*Math.abs(j)+.55*j)
  const drag=Math.pow(q.drag,step)
  let x=dx*f-dy*bow,y=dy*f+dx*bow
  // Sweep along the strip of blank paper over the pronunciation.
  // Keep the tap free to dip onto each letter and spring back up.
  const lane=a?.scene?.staff
  if(lane&&amount){
   const p=body[q.i],u=Math.abs(j)
   const band=ease((lane.end+extent*.84-p.x-x)/extent)
   const k=band*ease((1-u)/.4)*ease(amount/.6)*ease(u/.225)
   const clearance=(p.y+y)-lane.y
   const limit=pageW<=760?6:12
   const arc=limit*Math.tanh(clearance/(limit*2))
   y+=(arc-clearance)*k
  }
  if(a?.balance&&amount){
   // Follow the rounded outside corner of the word with the reaching
   // turn. A straight line from shoulder to lever cuts through “play”.
   const b=a.balance,p=body[q.i],tx=p.x+x,ty=p.y+y
   const side=b.side,space=base*.79
   const above=b.top-ty,below=ty-b.bottom
   const offset=Math.max(above,below,0)
   const guard=space-offset*offset*.41/Math.max(space,1)
   const inset=(tx-b.edge)*side
   const push=.5*(guard-inset+hypot(guard-inset,space*.68))
   const hasRoom=ease((1-Math.abs(j))/.27)
   const around=ease((Math.abs(j)+1-amount)/.16)
   const correction=hasRoom*around*ease(amount/.4)
   x+=side*correction*push
   y-=Math.sign(above-below)*Math.min(push*.18,space*.75)*correction*ease(offset/space)
   const room=side>0?pageW-p.x-x:p.x+x
   const limit=space+3-room
   x-=.5*side*correction*(limit+hypot(limit,space*.55))
  }
  if(g.pinned){q.x=x;q.y=y;q.reach=f}
  // The point of contact follows the prop exactly. Each shoulder takes
  // the strain a beat later, keeping its momentum when the grip opens.
  q.vx=(q.vx*drag+(x-q.x)*q.flex*step)*(1-lock)
  q.vy=(q.vy*drag+(y-q.y)*q.flex*step)*(1-lock)
  q.x+=(x-q.x)*lock+q.vx*step
  q.y+=(y-q.y)*lock+q.vy*step
  q.reach+=(f-q.reach)*(1-Math.exp(-dt*17))
  if(Math.abs(q.x)+Math.abs(q.y)+Math.abs(q.vx)+Math.abs(q.vy)>.075)moving=true
 }
 g.pinned=false
 if(!moving&&!amount&&g.load<.005)grip=null
}
function reachPose(){
 if(!grip||grip.root!==body[0])return body
 const posed=body.slice()
 const {arc,span}=grip
 let tension=0
 for(const q of arc){
  const p=body[q.i]
  const reach=clamp(hypot(q.x,q.y)/extent,0,1)
  const strain=Math.max(reach,q.reach)
  tension=Math.max(tension,reach)
  if(strain>.002)posed[q.i]={...p,x:p.x+q.x,y:p.y+q.y,reach:q.reach}
 }
 if(tension<.02)return posed
 // Re-space the visible turns along each bent half of the reach. Its
 // shoulder and contact never move. Keep the underlying spring indices
 // and velocities intact so opening the grip releases the same strand.
 const blend=ease((tension-.02)/.65)
 // Share a sharp bend with the turns on either side. The tip still
 // lands on the prop, even when the shoulder is steering around type.
 const original=posed.slice()
 const band=Math.ceil(span*.23)
 for(let j=-span+1;j<span;j++){
  const i=arc[span+j].i,p=original[i]
  const u=Math.abs(j)/span
  const strength=blend*ease(u/.23)*(1-ease((u-.69)/.31))
  let x=0,y=0,z=0,sum=0
  for(let k=-band;k<=band;k++){
   const q=original[cycle(i+k)],w=1+cos(PI*k/band)
   x+=(q.x-p.x)*w;y+=(q.y-p.y)*w;z+=(q.z-p.z)*w;sum+=w
  }
  const f=strength/sum
  posed[i]={...p,x:p.x+f*x,y:p.y+f*y,z:p.z+f*z}
 }
 const t=posed[grip.tip]
 const tipReach=t.reach||0
 const taper=tipReach+(tension-tipReach)*blend
 posed[grip.tip]={...t,reach:taper}
 for(const side of [-1,1]){
  const half=[posed[grip.tip]],length=[0]
  for(let j=1;j<=span;j++){
   const p=posed[arc[span+side*j].i],prev=half[j-1]
   half.push(p)
   length.push(length[j-1]+hypot(p.x-prev.x,p.y-prev.y,.55*(p.z-prev.z)))
  }
  let k=1
  for(let j=1;j<span;j++){
   const u=j/span,amount=.89*blend
   const d=length[j]+amount*(u*length[span]-length[j])
   while(k<span&&length[k]<d)k++
   const f=clamp((d-length[k-1])/Math.max(.0001,length[k]-length[k-1]),0,1)
   const a=half[k-1],b=half[k]
   const i=arc[span+side*j].i
   posed[i]={...posed[i],x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f,
    reach:((a.reach||0)*(1-f)+(b.reach||0)*f)*(1-blend)+blend*tension*(1-ease(u))}
  }
 }
 return posed
}

// Only the leading turn has a destination. Both halves of the folded strand
// feed out of the period along its wake, then recoil into their natural shape.
let firstTurn=null,marginRoom=0,flight=0
function wakePeriod(dt){
 const age=clock-wake
 if(age<.54)return
 const mobile=pageW<=760
 if(firstTurn==null){
  pose()
  firstTurn=attention.index=frontTurn(rest,null)
  for(const q of rest)body.push({x:seedPoint.x,y:seedPoint.y,z:q.z,vx:0,vy:0,growth:0})
  trail.push({...seedPoint})
 }
 pet.step(dt*.82)
 const lift=ease((age-.54)/.54)
 birth=clamp((age-1.46)/2.35,0,1)
 const t=ease(birth/.76),wave=sin(PI*t)
 const x=seedPoint.x+lift*(mobile?10:16),y=seedPoint.y-lift*4
 const dx=opening.x-x,dy=opening.y-y
 let px=x+dx*t,py=y+dy*t
 if(mobile){
  const edge=pageW-marginRoom*.53
  const u=clamp(birth/.76,0,1)
  px=x+(edge-x)*ease(u/.30)+(opening.x-edge)*ease((u-.57)/.43)
  px+=marginRoom*.12*wave*sin(tau*t+flight*2)
  py=y+dy*ease((u-.12)/.73)
 }else{
  py-=wave*(flight===1?21*sin(tau*t)+10:30)
 }
 if(flight===2){
  const loop=ease((t-(mobile?.75:.34))/(mobile?.24:.46))
  const r=Math.min(mobile?21:42,extent*.43)
  px+=(mobile?-1:1)*r*sin(tau*loop)
  py-=r*(1-cos(tau*loop))
 }
 pos={x:px,y:py}
 peek=lift*(1-ease((birth-.58)/.29))
 const glance=ease((age-.98)/.34)
 peekAim=peek?{x:x-16+glance*(dx+16),y:y+glance*dy}:null
 gaze.x=.29*peek*glance;gaze.y=(mobile?.28:-.08)*peek*glance
 const stack=1-ease((birth-.16)/.29)
 seed.style.transform='scale('+((1-.28*lift)*stack)+')'
 seed.style.opacity=String(1-ease((age-.67)/.38))
 if(birth<1)return
 pos=opening;opened=true;release();restEyes();idle=clock-1.8;nextVisit=clock+2.2
 // His first glance is back at the space he just left in the greeting.
 errand={kind:'period',stage:'approach',start:clock+.46,aim:seedPoint,look:seedPoint}
 controls()
}
function restorePeriod(){
 seed.style.transform='none'
 seed.style.opacity='1'
}
// The front arc watches the empty space. Reach around it with the back
// of the knot so the grip never stretches the watching eye.
function periodTurn(target,watch){
 const x=target.x-pos.x,y=target.y-pos.y,r=hypot(x,y)||1
 let best=-Infinity,chosen=0
 for(let i=0;i<N;i++){
  if(watch!=null&&Math.abs(nearTurn(i,watch))<53)continue
  const p=body[i],dx=p.x-pos.x,dy=p.y-pos.y
  const ahead=(dx*x+dy*y)/r
  const score=watch==null?ahead+1.12*p.z-.24*dy:ahead-.81*p.z-.4*dist(p,target)
  if(score>best){chosen=i;best=score}
 }
 return chosen
}
// Roll the bend toward the viewer before the pupil opens, then let the
// surrounding spring unwind once the period has landed.
function lookAtPeriod(a){
 const x=seedPoint.x-pos.x,y=seedPoint.y-pos.y,len=hypot(x,y)||1
 for(let i=0;i<N;i++){
  const q=rest[i],j=nearTurn(i,a.watchTurn)
  const lobe=Math.exp(-j*j/1100)*a.hold
  q.x+=base*x/len*.3*lobe
  q.y+=base*y/len*.3*lobe
  q.z+=(base*(2.52-j*j*.0023)-q.z)*Math.exp(-j*j/300)*a.hold
 }
}
function replacePeriod(dt){
 const a=errand,t=clock-a.start,mobile=pageW<=760
 if(seedPoint.y<scrollY||opening.y-extent>scrollY+innerHeight||finger){
  tidy();restEyes();return
 }
 if(t>=-.25&&a.watchTurn==null)a.watchTurn=periodTurn(seedPoint)
 a.hold=ease((t+.25)/.23)*(1-ease((t-1.96)/.34))
 if(t<0)return
 a.stage='notice'
 const beat=(start,end)=>ease((t-start)/(end-start))
 const lean=beat(0,.27),notice=beat(.18,.29)-beat(.29,.53)
 if(t>.2&&!a.noticed){ripple(.44);a.noticed=true}
 const edge=pageW-marginRoom*.5
 const contact=mobile?{x:edge,y:opening.y-extent*1.42}
                     :{x:seedPoint.x+base*.38,y:seedPoint.y-5*sin(PI*beat(.58,1.18))}
 const strength=mobile?beat(.53,1.04)-beat(1.06,1.49):beat(.52,1.18)-beat(1.32,1.96)
 reach(a,contact,strength)
 const dx=seedPoint.x-opening.x,dy=seedPoint.y-opening.y,d=Math.max(1,hypot(dx,dy))
 const pull=lean*(.65-.42*notice)*(1-beat(1.94,2.26))
 gaze.x+=(dx/d*pull-gaze.x)*(1-Math.exp(-dt*12))
 gaze.y+=(dy/d*pull-gaze.y)*(1-Math.exp(-dt*12))
 pulse+=(notice*.74+.26*strength-pulse)*(1-Math.exp(-dt*13))
 peek=lean*(1-beat(1.97,2.27))
 if(t>2.28){
  tidy();restEyes();peekAt=clock+7+Math.random()*6
 }
}
// The real mark stays in the line. It rides the live tip until it lands.
// On narrow pages a flick sends it up the clear margin beside the prose.
function carryPeriod(a,posed){
 const t=clock-a.start,mobile=pageW<=760,land=mobile?1.72:1.18
 if(t<.59||a.placed)return
 let x=seedPoint.x,y=seedPoint.y
 if(mobile&&t>=1.04&&t<land){
  const u=(t-1.04)/(land-1.04),edge=pageW-marginRoom*.5
  x=edge+(seedPoint.x-edge)*ease((u-.58)/.42)
  y=opening.y-extent*1.42+(seedPoint.y-opening.y+extent*1.42)*ease(u/.87)-11*sin(PI*u)
 }else if(t<land&&a.tip!=null){
  const tip=posed[a.tip]
  x=tip.x-(mobile?0:base*.38);y=tip.y
 }
 const settle=t-land
 if(settle>.31){restorePeriod();a.placed=true;return}
 const squash=settle>0?.24*sin(settle*26)*Math.exp(-settle*8):0
 const grow=ease((t-.59)/.25)
 seed.style.opacity=String(grow)
 seed.style.transform='translate('+(x-seedPoint.x)+'px,'+(y-seedPoint.y)+'px) scale('+grow*(1+squash)+','+grow*(1-squash)+')'
}
// Keep the ordinary resting pose, gaze and narrow coil openings. Only the
// spring targets differ while turns are still coming off the stack.
function pullStack(dt){
 recordTrail()
 followTrail(dt)
 const nose=rest[firstTurn],dt60=dt*60
 const lift=ease((clock-wake-.54)/.54)
 const loosen=ease((birth-.41)/.5)
 const pulse=sin(phase*3.7)
 for(let i=0;i<N;i++){
  const p=body[i],q=rest[i],j=nearTurn(i,firstTurn),k=Math.abs(j)
  const lane=spine[k]
  const face=Math.exp(-j*j/(19+81*ease(birth/.16)))*lift
  const freeEnd=(lane?.drawn||0)*ease(birth/.12)
  const ready=Math.max(face,freeEnd,loosen)
  const unfold=loosen*ease((freeEnd+loosen)*1.12)
  const coil=face*(.65+.35*freeEnd)
  const width=Math.min((lane?.room||0)*.47,base*1.18)
  const bow=freeEnd*width*(sin(j*tau/N)+.34*sin(phase*3-k*.058))
  const tx=(lane?.x??seedPoint.x)+(lane?.nx||0)*bow+(q.x-nose.x)*coil
  const ty=(lane?.y??seedPoint.y)+(lane?.ny||0)*bow+(q.y-nose.y)*coil
  const wx=tx+(opening.x+q.x-tx)*unfold
  const wy=ty+(opening.y+q.y-ty)*unfold
  const spring=.079+.085*face-.036*unfold
  const damping=(.84-.08*face)**dt60
  p.oldX=p.x;p.oldY=p.y
  p.x+=(p.vx*damping+(wx-p.x)*spring*dt60)*dt60
  p.y+=(p.vy*damping+(wy-p.y)*spring*dt60)*dt60
  const depth=q.z+(nose.z-q.z)*Math.exp(-j*j/460)*(1-ease(birth/.19))
    +base*(1-unfold)*(face*1.12+.18*pulse*freeEnd)
  p.z+=(depth-p.z)*(1-Math.exp(-dt*13))
  p.growth+=(ready-p.growth)*(1-Math.exp(-dt*22))
 }
}

function think(dt){
 if(press){typesetter(dt);return}
 if(unfolding){
  const {at,from,to}=unfolding,t=ease((clock-at-.06)/.9)
  extent=from+(to-from)*t
  if(t===1)unfolding=null
 }
 attentive*=Math.exp(-dt*2.5);
 if(docking?.bed){idle=clock;dockStep(dt);return}
 if(napping){
  idle=clock;pet.step(dt,true);interest=0
  const age=clock-bedtime
  if(age<2.5&&peekAt===Infinity){
   peekAim={x:opening.x+extent*1.8,y:opening.y-extent}
   // One slow blink, a last look up, then let the watching coil close.
   peek=(.94-.78*ease((age-.65)/.36)+.48*ease((age-1.04)/.27))*(1-ease((age-1.4)/.61))
   gaze.x=.21*peek;gaze.y=-.12*peek
  }else if(peekAt!==Infinity){
   glance(dt)
   if(peekAt>clock)peekAt=Infinity
  }else{peek=0;gaze.x*=.89;gaze.y*=.89}
  pulse*=Math.exp(-dt*4)
  return
 }
 if(!opened){wakePeriod(dt);return}
 if(entrance){senseEntrance(dt);return}
 if(!home&&!following()&&playing&&!errand){
  if(!docking)returnToSlot()
  dockStep(dt);return
 }
 if(!playing){
  if(returning){pet.step(dt);advance(dt)}
  else {
   pet.step(dt,true);idle=clock;pos=opening;
   interest*=Math.exp(-dt*7);pulse*=Math.exp(-dt*5)
   if(errand?.kind==='period')replacePeriod(dt)
   else glance(dt)
  }
  return
 }
 if(scrolling){swim(dt);return}
 if(!errand&&(demo||clock-idle>.55))tryVisit()
 if(errand){playVisit(dt);return}
 if(demo){pet.step(dt);return}
 if(clock-idle>22&&target&&!path.length)release()
 pet.step(dt);
 if(curiousAt&&clock>=curiousAt&&!pet.shy){
  curiousAt=0;
  if(pointer&&!hovered&&!target&&dist(pointer,pos)>140){
   const d=dist(pointer,pos),fraction=Math.min(.32+.52*pet.trust,(155+265*pet.trust)/d);
   visit(null,{x:pos.x+(pointer.x-pos.x)*fraction,y:pos.y+(pointer.y-pos.y)*fraction},false)
  }
 }
 if(clock-idle<22&&clock-idle>3.35&&clock>=nextVisit&&!pet.still){
  explore();
  if(clock-idle>12&&visitCount%3===0)nextVisit+=2
 }
 advance(dt)
}
function freeSpaceHeight(){return document.querySelector('.space').getBoundingClientRect().height}
function measure(restart=false){
 lastScroll=scrollY;scrolling=false;firstTurn=null;spine.length=0;tidy()
 pageW=document.documentElement.clientWidth;pageH=document.body.offsetHeight;
 seed.style.transform='none';
 const dot=box(seed.getBoundingClientRect());
 seedPoint={x:(dot.x+dot.r)/2,y:(dot.y+dot.b)/2,r:(dot.r-dot.x)/2};
 opening=chooseOpening();
 if(pageW<=760){
  const lines=new Range()
  marginRoom=pageW*.24
  for(const p of document.querySelectorAll('.intro p')){
   lines.selectNodeContents(p)
   for(const rect of lines.getClientRects())marginRoom=Math.min(marginRoom,pageW-rect.right)
  }
  marginRoom=clamp(marginRoom,18,68)
 }
 extent=size*(pageW<=760?pageW*.16:Math.min(pageW*.16,175,Math.max(70,freeSpaceHeight()*.46)));
 ratio=Math.min(devicePixelRatio*1.35,2,3000/pageW);
 canvas.width=Math.round(pageW*ratio);canvas.height=Math.round(pageH*ratio);
 canvas.style.width=pageW+'px';canvas.style.height=pageH+'px';
  body.length=0;turn=interest=0;
 outline=inkMap(pageW,pageH,seed);
 if(restart||!opened){
  // A history return may recreate the document instead of resuming it.
  // In that case the greeting has already been typeset.
  opened=paused||performance.getEntriesByType('navigation')[0]?.type==='back_forward'
  pet.reset();curiousAt=0;wake=clock;birth=opened?1:0;pos=opened?opening:seedPoint;visitCount=0;idle=clock;
 }else pos=opening;
 release();colors();
 if(restart)beginScene();else restEyes();
 if(following()&&!paused){
  armVisit();opened=playing=true;birth=1;pos=opening;release();idle=wake=clock;nextVisit=clock+3
 }
 restorePeriod();controls();atHome();render()
}
function free({x,y}){
 return Math.max(0,outline.distance(x,y)-5)
}
// A low-cost route favors wider passages between the actual lines of text.
// Check the entire segment, including diagonal shortcuts past letter corners.
const trail=[];
function clearSegment(a,b){
 const steps=Math.ceil(dist(a,b)/3);
 for(let i=1;i<=steps;i++){
  const t=i/steps;
  if(outline.distance(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)<8)return false
 }
 return true
}
function route(el,point){
 target=el;
 let aim=point;
 if(el){
  const b=box((el.querySelector('strong')||el).getBoundingClientRect());
  aim={x:b.x+Math.min(58,(b.r-b.x)/2),y:(b.y+b.b)/2}
 }
 const step=pageW<600?6:11,cols=Math.floor(document.documentElement.clientWidth/step)
 const floor=errand?.kind==='apostrophe'?Math.min(pageH,scrollY+innerHeight-.92*extent):pageH
 const rows=Math.floor(floor/step);
 // Allocate nodes only where the route search actually goes.
 const grid=new Array(cols*rows)
 function cell(i){
  if(i<0||i>=grid.length)return
  if(grid[i])return grid[i]
  const x=(i%cols+.5)*step,y=(Math.floor(i/cols)+.5)*step
  const n={x,y,i,cost:Infinity,room:free({x,y}),prev:null,done:false}
  grid[i]=n
  return n
 }
 const start=cell(clamp(Math.floor(pos.y/step),0,rows-1)*cols+clamp(Math.floor(pos.x/step),0,cols-1))
 // A tight lower bound on the best landing near the target lets us stop
 // without flooding the rest of the viewport.
 const maxBonus=el?1.76*66*size:0
 let bound=Infinity
 const range=Math.ceil((maxBonus+50)/step)
 const cx=clamp(Math.floor(aim.x/step),0,cols-1),cy=clamp(Math.floor(aim.y/step),0,rows-1)
 function rank(n,delta){
  return el?delta-1.76*Math.min(n.room,66*size)+(n.room<26*size?150:0):delta+Math.max(0,26*size-n.room)*2
 }
 for(let j=Math.max(0,cy-range);j<=Math.min(rows-1,cy+range);j++)
  for(let k=Math.max(0,cx-range);k<=Math.min(cols-1,cx+range);k++){
   const v=cell(j*cols+k)
   if(v.room>=4)bound=Math.min(bound,rank(v,dist(v,aim)))
  }
 const jumps=[-cols-1,-cols,-cols+1,-1,1,cols-1,cols,cols+1]
 let reverse=false
 start.cost=0;
 const queue=[{node:start,cost:0}];let best=start,score=Infinity;
 function enqueue(node){
  const item={node,cost:node.cost+(reverse?0:dist(node,aim))};
  let i=queue.length;
  while(i>0){
   const parent=(i-1)>>1;
   if(queue[parent].cost<=item.cost)break;
   queue[i]=queue[parent];i=parent
  }
  queue[i]=item
 }
 function nearest(){
  const first=queue[0].node,last=queue.pop();
  if(queue.length){
   let i=0;
   while(2*i+1<queue.length){
    let child=2*i+1;
    if(queue[child+1]?.cost<queue[child].cost)child++;
    if(queue[child].cost>=last.cost)break;
    queue[i]=queue[child];i=child
   }
   queue[i]=last
  }
  return first
 }
 const repairRoom=press?.essay&&press.dropped?(pageW<=760?21:40):0
 function expand(n){
  const clearance=repairRoom||(reverse?21*size:15)
  for(const jump of jumps){
   const v=cell(n.i+jump)
   if(!v||v.done||v.room<4||Math.abs(v.x-n.x)>step)continue
   const length=v.x===n.x||v.y===n.y?step:step*Math.SQRT2
   const cost=n.cost+length*(1+(clearance/v.room)**2)
   if(cost>=v.cost)continue
   if(Math.min(v.room,n.room)<4+length*.55&&!clearSegment(n,v))continue
   v.cost=cost;v.prev=n;enqueue(v)
  }
 }
 while(queue.length){
  const n=nearest();if(n.done)continue;n.done=true
  const delta=dist(n,aim)
  const merit=rank(n,delta)+(el?n.cost*.012:0)
  if(merit<score){best=n;score=merit}
  if(rank(n,delta)<=bound+step*.6||(!el&&delta<11&&n.room>18))break
  expand(n)
 }
 path=[];
 for(let n=best;n&&n!==start;n=n.prev)path.unshift(n);

 // Round bends only when both new segments fit.
 for(let pass=0;pass<3;pass++)for(let i=1;i<path.length-1;i++){
  const a=path[i-1],b=path[i],c=path[i+1];
  const mid={x:(a.x+2*b.x+c.x)/4,y:(a.y+2*b.y+c.y)/4};
  if(clearSegment(a,mid)&&clearSegment(mid,c))path[i]=mid
 }
 if(point===opening&&clearSegment(best,opening))path.push({...opening});
 previous={...pos};travel=0;
 for(const n of path){travel+=dist(previous,n);n.at=travel;previous=n}
 previous={...pos,at:0};starts=clock;
 // Use anticipation time to build guidance for trailing coils in small slices.
 for(const v of grid)if(v){v.done=false;v.cost=Infinity;v.prev=null}
 reverse=true;best.cost=0;queue.length=0;enqueue(best)
 guide={grid,cols,step,fill(){
  const until=performance.now()+1.5
  let batch=0
  while(queue.length){
   const n=nearest();if(n.done)continue;n.done=true
   expand(n)
   if(++batch%64===0&&performance.now()>=until)return
  }
  this.fill=null
 }}
}
let guide=null;
function steer(p,goal){
 if(!guide||dist(p,pos)<base*2)return goal;
 const {grid,cols,step}=guide;
 const ix=Math.floor(p.x/step),iy=Math.floor(p.y/step);
 let node=grid[iy*cols+ix];
 if(!node?.prev){
  let score=Infinity;
  for(const j of [-cols,0,cols])for(const k of [-1,0,1]){
   const v=grid[(iy*cols+ix)+j+k];
   if(v?.prev&&dist(v,p)<step*2&&v.cost<score){score=v.cost;node=v}
  }
 }
 if(!node?.prev)return goal;
 // A trailing loop keeps its own pose until a word blocks its pull.
 let blocked=0;
 for(let i=1;i<=5;i++){
  const f=i*.19;
  const room=outline.distance(p.x+(pos.x-p.x)*f,p.y+(pos.y-p.y)*f);
  blocked=Math.max(blocked,1-ease((room-8)/24))
 }
 const contact=1-ease((free(p)-16)/36);
 const weight=Math.max(contact*.86,blocked)*ease((dist(p,pos)-base*2)/90);
 if(weight<.01)return goal;
 for(let i=0;i<6&&node.prev&&clearSegment(p,node.prev);i++)node=node.prev;
 const factor=clamp(dist(p,pos)/135,1,2.5);
 return {x:goal.x+(p.x+(node.x-p.x)*factor-goal.x)*weight,y:goal.y+(p.y+(node.y-p.y)*factor-goal.y)*weight}
}
function recordTrail(p=pos){
 if(!trail.length||dist(trail[0],p)>2){
  trail.unshift({x:p.x,y:p.y});if(trail.length>160)trail.pop()
 }
}
// For a known gap in the type, give the same navigator a curved route.
// Only the leading turn travels the path. The spring follows its wake.
function bendTo(b,c,d){
 const a=path.at(-1)||pos
 for(let i=1;i<=24;i++){
  const u=i/24,v=1-u
  const at=k=>v*v*v*a[k]+3*v*v*u*b[k]+3*v*u*u*c[k]+u*u*u*d[k]
  const p={x:at('x'),y:at('y')}
  travel+=dist(path.at(-1)||pos,p)
  p.at=travel;path.push(p)
 }
}
function advancePath(u){
 guide?.fill?.()
 const at=travel*ease(u)
 while(path.length&&path[0].at<=at){
  previous=path.shift()
  // A slow frame can skip an entire bend. Keep its intermediate
  // points for the trailing coils instead of cutting through the word.
  if(press&&(press.essay||network))recordTrail(previous)
 }
 if(path.length){
  const next=path[0],mix=(at-previous.at)/(next.at-previous.at);
  pos={x:previous.x+(next.x-previous.x)*mix,y:previous.y+(next.y-previous.y)*mix}
 }else pos=previous;
 recordTrail()
}
function advance(dt){
 const duration=Math.max(travel/(docking?(pageW<600?320:445):(pageW<600?350:530)),pace*(watching?.96+Math.min(1.7,travel/500):.43+Math.min(1.15,travel/705)));
 const u=clamp((clock-starts-anticipation)/duration,0,1);
 advancePath(u)
 const arrived=target ? clamp((u-.64)/.36,0,1) : pet.curious;
 interest+=(arrived-interest)*(1-Math.exp(-dt*9));




 let focus=errand?.look||(watching?investigate:pointer);
 if(target&&(watching||!pointer||!target.matches(':hover'))){
  const r=box(target.getBoundingClientRect());focus={x:(r.x+r.r)/2,y:(r.y+r.b)/2}
 }
 if(target?.classList.contains('entrylink')){
  const title=box(target.querySelector('strong').getBoundingClientRect());
  focus={x:title.x+50+clamp((focus.x-title.x-50)*.3,-30,60),y:title.y+16}
 }
 lookAt=focus;
 const dx=focus?focus.x-pos.x:0,dy=focus?focus.y-pos.y:0,len=Math.max(55,hypot(dx,dy));
 gaze.x+=(dx/len-gaze.x)*(1-Math.exp(-dt*6));
 gaze.y+=(dy/len-gaze.y)*(1-Math.exp(-dt*6));
 pulse*=Math.exp(-dt*3)
}
// Keep the page paper separate from Lemni's ink and night colors.
const slate=document.querySelector('.edition.legacy:not(.study)>header')
let coilFill,moodEnabled=false,slateInk
function colors(){
 const css=getComputedStyle(document.body)
 ink=css.getPropertyValue('--accent').trim()||'#8b3047'
 if(slate)slateInk=css.getPropertyValue('--accent-light').trim()||'#f4a6b8'
 pupilInk=css.getPropertyValue('--pupil').trim()||'#471328'
 paper=css.getPropertyValue('--paper').trim()||css.getPropertyValue('--bg').trim()||'#f7f5ef'
 coilFill=paper
 moodEnabled=ink.toLowerCase()==='#8b3047'||!!nest
 if(moodEnabled){
  coilFill=napping?'#182332':'#111214'
  pupilInk='#f8f6ef'
 }
}
// A closed strand of spring-linked rings. Its leading bend seeks the link,
// while the rest of the spine is pulled along by the neighboring rings.
const N=244,body=[],rest=[];
let yaw=0,heading=0,phase=0,turn=0,base=1;
const cycle=i=>(i+N)%N;
// Keep color attached to turns along the spring, even where two loops cross.
// The same 0..144 scale puts charcoal at 36 and the silver crest at 144.
function ramp(black,charcoal,silver){
 return Array.from({length:145},(_,i)=>{
  const [a,b,t]=i<=36?[black,charcoal,i/36]:[charcoal,silver,(i-36)/108]
  return 'rgb('+a.map((v,j)=>Math.round(v+(b[j]-v)*t)).join(',')+')'
 })
}
const daylight=ramp([17,18,20],[53,55,58],[160,161,163])
const moonlight=ramp([24,35,50],[57,67,82],[160,166,178])
const bloom=new Float32Array(N),shades=new Float32Array(N)
let lastTint=0,portraitLook=-Infinity,surge=null
function ripple(strength=1,origin){
 if(!moodEnabled||paused||napping)return
 // Capture the turn once. A glance from a second eye can't teleport the wave.
 const eye=attention.eye||pupils[0]
 surge={at:clock,strength,origin:origin??eye?.index??Math.max(0,attention.index)}
}
function tintStrand(){
 const dt=clamp(clock-lastTint,0,.06)
 lastTint=clock
 if(!moodEnabled||paused){
  bloom.fill(0);surge=null
  return null
 }
 const eye=attention.eye||pupils[0]
 const look=sitting ? 1-ease((clock-portraitLook-1.12)/1.45) :
  Math.max(peek,pet.curious,attentive*.75,interest*.8,errand?.stage==='working'?.57:0)
 const watching=eye?.index!=null?look*ease(eye.open):0
 const nap=pet.sleep*(1-.65*peek)
 const age=clock-bedtime
 if(napping||(surge&&clock-surge.at>1.02))surge=null
 const rise=1-Math.exp(-dt*10),fall=1-Math.exp(-dt*5)
 for(let i=0;i<N;i++){
  // Cross-fade between openings when the visible eye changes.
  const target=watching?36*watching*(1-ease(Math.abs(nearTurn(i,eye.index))/(N*.18))):0
  bloom[i]+=(target-bloom[i])*(target>bloom[i]?rise:fall)
  let value=bloom[i]
  if(nap>.01){
   const lag=cos(tau*i/N)
   const inhale=napping?nightBreath(age,lag):sin(clock*1.04+phaseOffset-.46*lag)
   value=Math.max(value,nap*(napping?34:23)*ease(.5+.5*inhale))
  }
  if(surge){
   const d=Math.abs(nearTurn(i,surge.origin))/(N/2)
   const t=clock-surge.at-.52*d
   const crest=ease(t/.095)*(1-ease((t-.095)/.40))
   value=Math.max(value,144*surge.strength*crest*(1-.36*d))
  }
  shades[i]=value
 }
 // Keep the pale pupils legible without turning one coil into a dark eyelid.
 if(surge){
  for(const pupil of pupils)softenCrest(pupil)
  if(third)softenCrest(third)
 }
 return napping?moonlight:daylight
}
function softenCrest(eye){
 if(eye.index==null||eye.radius<.15)return
 for(let j=-5;j<=5;j++){
  const i=cycle(eye.index+j)
  shades[i]=Math.min(shades[i],89+55*ease(Math.abs(j)/6))
 }
}
function coreColor(ring,scale){
 const i=Math.floor(ring.i),t=ring.i-i
 const v=shades[i]*(1-t)+shades[(i+1)%N]*t
 return scale[Math.round(v)]
}
// The lower loop makes a bed. The upper one folds over it a little later.
// Sample the closed curve in strand order so every spring keeps its neighbors.
function sleepingLoop(){
 const knots=[
  [.06,-.12,-.13],[.4,-.18,-.34],[.68,-.09,-.26],[.73,.13,.09],
  [.46,.24,.37],[.11,.255,.44],[-.18,.20,.05],[-.33,-.01,-.3],
  [-.39,-.25,-.12],[-.16,-.22,.32],[.04,-.06,.55],[-.05,.05,.14],
  [-.33,.24,-.22],[-.64,.20,-.28],[-.72,.045,.1],[-.46,.035,.39]
 ]
 return Array.from({length:N},(_,i)=>{
  const t=tau*i/N+3.7,u=knots.length*t/tau,k=Math.floor(u),f=u-k
  const at=j=>knots[(k+j)%knots.length]
  const [x,y,z]=at(0).map((b,j)=>{
   const a=at(-1)[j],c=at(1)[j],d=at(2)[j]
   return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
  })
  return {x,y,z,head:ease((-cos(t)+.03)/.91),lag:cos(tau*i/N)}
 })
}
const nightBreath=(age,lag)=>sin((age-1.24)*tau/5.4-.32*lag)
function curlUp(){
 const age=clock-bedtime
 const fold=ease((age-.26)/1.46),tuck=ease((age-.86)/1.47)
 const nod=ease((age-.58)/.45)-ease((age-1.03)/.33)
 const lift=peekAt===Infinity?0:peek
 // A soft overshoot on contact, then only the upper loops rise with a breath.
 const sigh=ease((age-1.65)/.55)*(1-ease((age-2.22)/.73))
 base+=(extent*.268-base)*fold
 for(let i=0;i<N;i++){
  const p=rest[i],q=pillow[i],inhale=nightBreath(age,q.lag)
  const w=fold+(tuck-fold)*q.head
  const roll=q.head*(.14*nod+.085*sigh-.34*lift)
  const x=q.x*(1+.023*inhale)-q.head*(.03*inhale-.105*lift)
  const y=q.y+roll-(.32-q.y)*.079*inhale
  // The last traveling bend settles a fraction behind the front coil.
  const settle=age-.16*(1+q.lag)
  if(settle>0&&settle<1.6){
   const drift=sin(settle*7.9)*Math.exp(-settle*3.6)
   p.x+=extent*drift*(.36-.25*q.head)
   p.y-=extent*drift*(.22+.17*q.head)
  }
  p.x+=(x*extent-p.x)*w
  p.y+=(y*extent-p.y)*w+extent*q.head*nod*.09*(1-w)
  p.z+=((q.z+.06*q.head*inhale)*extent-p.z)*w
 }
}
function pose(){
 base=shape(rest,extent,pet.time+phaseOffset,gaze,pulse,pet.morph)
 if(napping){curlUp();return}
 if(outing?.tip!=null&&!playing&&!returning){
  const {tip,edge,start,dx,dy}=outing,t=clock-start
  const along=rest[tip].x*dx+rest[tip].y*dy
  const reach=edge?(edge-opening.x-along-base*.42)*1.1:
   clamp(extent*.94-along,extent*.24,extent*.96)
  const face=ease((t-.03)/.32)*(1-ease((t-1.52)/.5))
  let front=0
  for(const p of rest)front=Math.max(front,p.z)
  // As the bend rounds, a neighboring turn can overtake the pupil.
  // Keep the eye at the crest and let its two shoulders trail behind.
  for(let i=0;i<N;i++){
   const d=nearTurn(i,tip)/N
   const influence=.12+.88*Math.exp(-43*d*d),u=t-.46*Math.abs(d)
   const lean=ease((u-.21)/.59)*(1-ease((u-1.31)/.62))*influence
   const ahead=rest[i].x*dx+rest[i].y*dy-along
   const extension=reach-ahead*Math.exp(-85*d*d)
   rest[i].x+=dx*extension*lean
   rest[i].y+=lean*(dy*extension+extent*(edge?-.42+.25*ease((u-.86)/.37)+.14*sin(6*u+tau*d):-.1))
   rest[i].z+=base*lean*.6+(front+base*.95-rest[i].z)*face*Math.exp(-d*d*280)
  }
 }
 if(pet.sleep<.001)return
 // Draw the turns closer without thinning the strand. The far lobe follows
 // a fraction behind, keeping the resting knot loose as it breathes.
 const t=clock*1.04+phaseOffset,quiet=pet.sleep
 for(let i=0;i<N;i++){
  const p=rest[i],breath=sin(t-.46*cos(tau*i/N))
  p.x*=1-quiet*(.078-.019*breath)
  p.y*=1-quiet*(.13-.036*breath)
  p.y+=extent*quiet*(.04-.016*breath)
  p.z*=1-quiet*(.06+.016*breath)
 }
}
function shape(rest,extent,clock,gaze,pulse,morph){
 const a=(.18+.29*gaze.y+.2*sin(clock*.69))*(1-posing)
 const b=(-.32+.46*gaze.x+.23*sin(clock*.52))*(1-posing)
 const c=(-.32+.18*sin(clock*.57)+pulse*.12)*(1-posing)
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 const blend=posing+(1-posing)*(.11+.29*morph)*(1-cos(clock*.59));
 for(let i=0;i<N;i++){
  const t=tau*i/N+3.7;
  const p=curves[mode](t)
  // Align the two lobes with the knot's upper and lower turns for the portrait.
  const q=sitting?[3*cos(t-PI/4),-1.4*cos(2*t),1.34*sin(t-PI/4)+.34*sin(3*t)]:curves[(mode+1)%4](t)
  const [u,v,z]=p.map((x,j)=>x+(q[j]-x)*blend);
  const m=v*cos(a)-z*sin(a),n=v*sin(a)+z*cos(a),k=u*cos(b)+n*sin(b);
  const x=k*cos(c)-m*sin(c)+.18*sin(3*t-clock*1.6);
  const y=m*cos(c)+k*sin(c)+.19*sin(2*t+clock*1.24);
  rest[i]={x,y,z:n*cos(b)-u*sin(b)};
  x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
 }
 const base=extent*(1.93+.04*sin(clock*1.6))/Math.max(x1-x0+1.35,y1-y0+1.35);
 for(const p of rest){
  p.x=(p.x-(x0+x1)/2)*base;p.y=(p.y-(y0+y1)/2)*base;p.z*=base
 }
 return base
}
// Use a broad gradient for steering, and a shorter one at contact.
// Limit the correction so opposing surfaces cannot throw a coil across a word.
function boundX(x,pad){
 const extra=entrance?.margin||0
 return clamp(x,pad-(arrivalSide<0?extra:0),pageW-pad+(arrivalSide>0?extra:0))
}
function boundY(y,pad){
 return scrolling&&!home?y:clamp(y,pad,pageH-pad)
}
function push(p,margin){
 const d=outline.distance,room=d(p.x,p.y);
 if(room>margin+6)return;
 const span=Math.min(10,2+room*.44);
 let nx=d(p.x+span,p.y)-d(p.x-span,p.y);
 let ny=d(p.x,p.y+span)-d(p.x,p.y-span);
 let length=Math.sqrt(nx*nx+ny*ny);
 if(length<.12&&p.oldX!==undefined){
  nx=p.oldX-p.x;ny=p.oldY-p.y;length=Math.sqrt(nx*nx+ny*ny)
 }
 if(length<.01)return;
 const force=Math.min(4.5,(margin+6-room)**2/(margin+12)*.52)/length;
 p.x=boundX(p.x+nx*force,4);p.y=boundY(p.y+ny*force,4)
}
// The two sides of the knot follow the same trail, with a small
// sinusoidal offset on each side that contracts as the gap narrows.
const spine=[];
let winding=0;
function followTrail(dt){
 const bend=scrolling?.bend||0
 // Do not tighten the whole spring around a newly sampled two-pixel path.
 const driven=path.length?ease((clock-starts-anticipation)/(press?.essay ? .12 : .26)):0
 const moving=scrolling?(home ? .81 : .35+.46*ease(1-(clock-scrolling.moved)/.35)):entrance?entrance.winding:driven
 if(!opened)winding=1-ease((birth-.57)/.37)
 else winding+=(moving-winding)*(1-Math.exp(-dt*(moving?6:3.6)));
 if(winding<.01||trail.length<2)return;
 const reach=press?.stride??extent
 let j=1,at=0;
 for(let k=0;k<=N/2;k++){
  const length=reach*k*4/N*winding;
  while(j<trail.length-1&&at+dist(trail[j-1],trail[j])<length){
   at+=dist(trail[j-1],trail[j]);j++
  }
  const a=trail[j-1],b=trail[j],d=dist(a,b)||1,t=clamp((length-at)/d,0,1);
  const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
  const room=outline.distance(x,y);
  // Carry a swimming bend down the wake when crossing the open sheet.
  // Shorten its throw automatically as a letter or the rule comes close.
  const roll=press?Math.min(Math.max(0,room-14)*.28,reach*.29)*winding*
   sin(phase*4.2-14.8*k/N)*ease(12*k/N):0
  const wave=Math.min(room*.32,base*.78)*sin(phase*3-8*k/N)+roll;
  const drawn=opened||j<trail.length-1?1:ease((at+d-length)/5)
  spine[k]={x,y,nx:(b.y-a.y)/d,ny:(a.x-b.x)/d,wave,room,drawn}
 }
 if(!bend)return
 // Swim the spine itself, so a wave can open into a paragraph break
 // even when the tip and tail are both in the same narrow margin.
 const slope=4*extent*winding/N*1.05
 let last=0
 for(let k=0;k<=N/2;k++){
  const p=spine[k],u=2*k/N
  const bias=1-ease((Math.min(p.x,pageW-p.x)/extent-.45)/.8)
  const roll=.31*sin(phase*4.2-7.4*u)+.09*bias
  const side=-scrolling.side*Math.sign(roll)
  const limit=Math.min(last+slope,extent*bend*Math.abs(roll)*ease(6*u))
  let shift=0,d=p.room
  while(shift<limit&&d>6.4){
   const next=Math.min(limit,shift+Math.max(1,d-6.4))
   d=outline.distance(p.x+side*next,p.y)
   if(d>=6.4)shift=next
  }
  p.shift=side*shift;last=shift
 }
 // Ease into tight clearances on both sides of the bend, without
 // averaging a strand back across an obstacle.
 for(let k=N/2;k>0;k--){
  const p=spine[k]
  last=Math.min(last+slope,Math.abs(p.shift))
  p.x+=Math.sign(p.shift)*last
  p.room=outline.distance(p.x,p.y)
 }
}
// Sample the closed spine every fourth ring. Spread contacts along the
// intervening rings so a single collision cannot put a kink in the tube.
const stride=4, count=N/stride;
const sx=new Float64Array(count),sy=new Float64Array(count),sz=new Float64Array(count);
function separate(){
 sx.fill(0);sy.fill(0);sz.fill(0);
 // Let the middle crossing slip free as the knot opens, then restore its spacing.
 const gap=1.42*base*(1-.76*sin(PI*posing)),limit=gap*gap;
 for(let i=0;i<count;i++){
  const p=body[i*stride];
  for(let j=i+5;j<count&&j-i<=count-5;j++){
   const q=body[j*stride],x=p.x-q.x,y=p.y-q.y,z=p.z-q.z;
   const d2=x*x+y*y+z*z;
   if(d2>=limit)continue;
   const d=Math.max(.01,Math.sqrt(d2));
   // Prefer to pass over/under rather than shove either strand into type.
   const weight=(gap-d)*.17/d;
   const dx=x*weight*.40,dy=y*weight*.40,dz=z*weight*2.15;
   sx[i]+=dx;sx[j]-=dx;sy[i]+=dy;sy[j]-=dy;sz[i]+=dz;sz[j]-=dz
  }
 }
 for(let i=0;i<count;i++){
  const gain=Math.min(1,base*.09/(Math.sqrt(sx[i]**2+sy[i]**2+sz[i]**2)||1));
  sx[i]*=gain;sy[i]*=gain;sz[i]*=gain
 }
 for(let i=0;i<N;i++){
  const p=body[i],a=Math.floor(i/stride),b=(a+1)%count,u=i%stride/stride;
  p.x+=sx[a]*(1-u)+sx[b]*u;
  p.y+=sy[a]*(1-u)+sy[b]*u;
  p.z+=sz[a]*(1-u)+sz[b]*u
 }
}
function bend(p,q,r,width){
 // Circumradius of a local arc. A tube thicker than its bend folds inward.
 const ax=q.x-p.x,ay=q.y-p.y,az=q.z-p.z;
 const bx=p.x-r.x,by=p.y-r.y,bz=p.z-r.z;
 const a=Math.sqrt(ax*ax+ay*ay+az*az),b=Math.sqrt(bx*bx+by*by+bz*bz);
 const sine=Math.sqrt(Math.max(0,.5-.5*(ax*bx+ay*by+az*bz)/(a*b||1)));
 const usable=(a+b)/Math.max(.01,4*sine);
 return width*(.70+.30*ease((usable/width-.55)/.95))
}
// Bend the strand itself. A turn toward the viewer exposes the end of
// several neighboring coils. The pupils still have to fit the resulting gaps.
const attention={index:-1,amount:0,eye:null}
function nearTurn(i,j){return cycle(i-j+N/2)-N/2}
function frontTurn(points,tip){
 let best=-Infinity,index=0
 for(let i=0;i<N;i++){
  if(tip!=null&&Math.abs(nearTurn(i,tip))<26)continue
  const p=points[i]
  const value=p.z-.12*p.y
  if(value>best){best=value;index=i}
 }
 return index
}
function bendStrand(points,radius,index,amount,age,scale){
 if(index<0||amount<.001)return
 for(let i=0;i<N;i++){
  const p=points[i],j=nearTurn(i,index),d=Math.abs(j)
  // The far side of the spring takes up the slack a beat later.
  const t=age-.29*d/(N*.5)
  const wave=t>0?sin(t*10.8)*Math.exp(-t*4.3)*scale:0
  const shoulder=Math.exp(-j*j/430)

  const pull=amount*shoulder
  p.x+=p.x*(wave*.17-pull*.045)+radius*wave*.16*sin(j*tau/N)
  p.y-=radius*(.24*pull+.62*wave)-p.y*(wave*.13+pull*.036)
  p.z+=radius*(.36*pull+wave*.62)
 }
}
// Attention uses the same narrow oval as a travelling coil. As the spring
// braces, the surrounding turns open with it. Their depth still comes from
// the simulated spine, including the ripple travelling around the back.
function coilOpening(travel,amount){
 const awake=.92*ease(amount/.52)+.38*ease((amount-.54)/.82)
 return .09+.15*Math.max(travel,awake)
}
// A focus lives on a bend of the spring. The eyes can look back before
// the lobe turns, and the other end of the knot follows on its own spring.
const acting={
 x:0,y:0,angle:0,speed:0,neck:0,back:0,weight:0,engaged:0,wide:0,lid:0,
 nod:0,tilt:0,stretch:0,echo:0,returnLook:0,still:0,noted:false,
 lastX:0,lastY:0,at:-10,kind:'',anchor:-1,anchorAge:0
}
function react(kind){
 if(paused||!opened||napping||docking)return
 const a=acting
 if(a.kind==='jolt'&&clock-a.at<.85)return
 if(a.kind===kind&&clock-a.at<.68)return
 a.at=clock;a.kind=kind
}
function expressionTarget(){
 if(sitting)return peekAim
 if(errand)return errand.look||errand.touch||errand.aim
 if(entrance)return entrance.aim
 if(peek)return peekAim
 return playing&&opened&&!docking&&!returning?(watching?lookAt:pointer||lookAt):null
}
function conduct(dt){
 const a=acting,aim=expressionTarget(),quiet=paused||napping||!opened||!!docking||returning
 const smooth=(v,to,k)=>v+(to-v)*(1-Math.exp(-k*dt))
 const available=!quiet&&(sitting||playing&&!errand&&!entrance&&!scrolling)
 const live=available&&aim&&(sitting||!!target||!!finger||clock-idle<3.5)
 const go=aim&&!quiet
 const dx=go?aim.x-pos.x:0,dy=go?aim.y-pos.y:0
 const length=Math.max(sitting?extent*.99:52,hypot(dx,dy))
 const x=dx/length,y=dy/length
 // If something held his attention, check in once. A renewed movement
 // breaks the look immediately. The page can still use its usual idle cues.
 if(live&&(!sitting||clock-portraitLook<2.6)&&hypot(aim.x-a.lastX,aim.y-a.lastY)<3.5){
  a.still+=dt
  if(!a.noted&&a.still>1.16&&clock-a.at>2.25&&!pet.shy){
   react('check');a.noted=true
  }
 }else{
  if(a.kind==='check'&&clock-a.at<.85)a.at=-10
  a.still=0;a.noted=false
 }
 if(aim){a.lastX=aim.x;a.lastY=aim.y}
 const t=clock-a.at
 const rise=(l,h)=>ease((t-l)/(h-l))
 const hold=(l,h,k,m)=>rise(l,h)-rise(k,m)
 const wave=(at,speed,fall)=>t>at?sin((t-at)*speed)*Math.exp(-(t-at)*fall):0
 const old=a.kind
 let lift=0,tilt=0,wide=0,lids=0,stretch=0,echo=0,check=0
 if(old==='check'){
  // Pupil first, shoulders still turned, then a slow blink and a nod.
  check=hold(.04,.18,.72,1.06)
  tilt=-.21*Math.sign(a.neck||1)*hold(.24,.68,.94,1.65)
  lift=.31*hold(.12,.39,.55,.86)-.24*hold(.65,.94,1,1.4)
  wide=.53*hold(.06,.21,.44,.78)
  lids=hold(.67,.86,.96,1.29)
  stretch=.045*check-.096*lids
 }else if(old==='jolt'){
  const brace=hold(.04,.19,.27,.69),again=hold(.58,.74,.82,1.32)
  wide=brace+.43*again;lift=.6*brace+.28*again
  tilt=-.2*Math.sign(x||1)*(brace-.45*again)
  stretch=.145*brace+.058*again-.055*wave(.23,13,3.2)
  echo=wave(.12,13,3.9)
  lids=hold(.38,.44,.48,.57)
 }else if(old==='happy'){
  const spring=hold(.14,.34,.42,.7)+.52*hold(.74,.9,.96,1.23)
  const gather=hold(0,.12,.15,.29)+.54*hold(.46,.65,.71,.88)
  stretch=.113*spring-.19*gather
  lift=.5*spring-.49*gather+.17*wave(.74,12,3)
  tilt=.155*spring-.12*hold(.55,.78,.91,1.36)
  echo=.56*wave(.12,11,3);wide=.58*spring
  lids=.96*hold(.01,.1,.136,.23)+hold(1.11,1.28,1.37,1.68)
 }else if(old==='listen'){
  const listen=hold(.15,.55,.78,1.32)
  tilt=.18*Math.sign(a.x||1)*listen
  wide=.43*listen;lift=.29*listen-.22*wave(.82,9,4)
  stretch=.052*listen
 }
 if(errand?.watchTurn!=null)wide+=.58*errand.hold
 if(press?.helping&&press.pin){
  const u=press.t
  const pull=ease((u-1.4)/.28)-ease((u-1.68)/.49)
  const pop=ease((u-1.71)/.37)-ease((u-2.13)/.29)
  tilt+=.23*pull-.15*pop;lift+=-.48*pull+.47*pop;stretch+=.09*pop-.12*pull
  wide+=.36*pop
 }
 const direct=sitting||outing||entrance?.open||errand||live
 const active=quiet?0:direct?1:Math.max(peek,pet.curious,Math.min(1,turn))
 const strength=quiet ? 0 : sitting ? 1 : outing ? .26 : errand?.stage==='working' ? .4 :
  scrolling ? .15 : press ? .61 : playing ? .68 : .42
 a.engaged=smooth(a.engaged,live&&!sitting?1:0,live?15:3.8)
 a.weight=smooth(a.weight,active*strength,quiet?13:8)
 // Spring integration is independent of the visible size of the coil.
 a.returnLook=smooth(a.returnLook,check,25)
 a.x=smooth(a.x,x,28);a.y=smooth(a.y,y,23)
 a.speed+=((a.x*(1-.35*check)-a.angle)*245-a.speed*23)*dt
 a.angle+=a.speed*dt
 a.neck=smooth(a.neck,a.angle,10);a.back=smooth(a.back,a.neck,6.5)
 a.nod=smooth(a.nod,lift-.14*y,19);a.tilt=smooth(a.tilt,tilt,18)
 a.stretch=smooth(a.stretch,stretch,21);a.echo=echo
 a.wide=smooth(a.wide,wide,23)
 const natural=available&&!press&&t>1.8?1-pet.blink:0
 a.lid=quiet?0:Math.max(lids,natural)
}
// Apply the look to the rest curve, before solving collisions or contact.
// In a narrow passage the front turn can still swivel in depth while the
// sideways lean yields to the space between the actual letters.
function turnToLook(){
 const a=acting
 if(a.weight<.002||!opened||napping||paused)return
 const anchor=sitting?2:outing?.tip??attention.index
 if(anchor==null||anchor<0)return
 if(a.anchor!==anchor){a.anchorAge=clock;a.anchor=anchor}
 const w=a.weight*(sitting?1:.48+.52*ease((clock-a.anchorAge)/.18))
 const pivot=rest[anchor],cx=pivot.x,cy=pivot.y,cz=pivot.z
 const freeTurn=sitting?1:1-.55*winding
 for(let i=0;i<N;i++){
  const q=rest[i],d=nearTurn(i,anchor),f=Math.abs(d)*2/N
  const face=Math.exp(-d*d/360),lobe=Math.exp(-d*d/1460)
  const follow=a.back+(a.neck-a.back)*lobe+(a.angle-a.neck)*face
  const k=w*freeTurn
  const yaw=(.18+.34*lobe)*follow*k
  const c=cos(yaw),s=sin(yaw)
  const x=q.x,z=q.z,y=q.y
  const lead=base*1.72*a.angle-(sitting?.88*cx:0)
  const dx=x*c+z*s+k*lobe*(lead-cz*s+cx*(1-c))
  const dy=y+(y-.55*extent)*a.stretch*k+base*k*(lobe*(.16+.16*Math.abs(a.angle))-(.57*face+.43*lobe)*a.nod)
  const twist=k*(a.tilt*(.25+.75*lobe)+.15*a.echo*sin(f*5.3))
  q.x=dx*cos(twist)-dy*sin(twist);q.y=dx*sin(twist)+dy*cos(twist)
  q.z=z*c-x*s
  const distance=(x-cx)**2+(y-cy)**2
  const front=base*(2.38+.29*a.wide)+cz*.24-distance*.12/base
  q.z+=(front-q.z)*face*w*(sitting?1:.55)+base*w*(.19*a.echo*sin(f*6)-.15*a.lid*face)
  if(sitting)q.z+=base*(.27+.18*a.wide)*Math.exp(-d*d/152)
 }
}
// A nearby coil in the same loop wins over a different loop passing
// through the same screen position. Let the eye close if its bend hides.
function sameBend(candidates,eye,primary){
 let best=null,score=-Infinity
 for(const c of candidates){
  if(c.r.eye)continue
  const gap=eye.index==null?0:Math.abs(nearTurn(c.r.i,eye.index))
  const d=dist(c.r.p,eye.p)
  if(gap>(primary?12:10)||d>Math.max(14,base*1.32))continue
  const value=c.score*(.42+.58*Math.exp(-gap*gap/40))/(1+d/(base*2+5))
  if(value>score){best=c;score=value}
 }
 return best
}
function response(dt){
 conduct(dt)
 const job=errand?.stage==='working',bump=errand?.stage==='bump'
 const age=job?clock-errand.start-errand.notice:bump?clock-errand.start:-1
 const accent=job?errand.alarm:age<0?0:ease(age/.13)*(1-ease((age-.28)/.48))
 const active=errand&&errand.stage!=='approach'
 const want=active ? .54+(job?.82:.44)*accent : entrance ? entrance.open*.59 : Math.max(peek*.47,acting.engaged*.47)
 if(want&&attention.index<0&&body.length){
  const tip=errand?.tip??(errand?.touch?body.reduce((n,p,i)=>dist(p,errand.touch)<dist(body[n],errand.touch)?i:n,0):null)
  attention.index=sitting?2:errand?.watchTurn??attention.eye?.index??frontTurn(body,tip)
  // On first paint he is already at work.
  if(job)attention.amount=want
 }
 attention.amount+=(want-attention.amount)*(1-Math.exp(-dt*(want>attention.amount?19:10)))
 if(!want&&attention.amount<.003)attention.index=-1
 bendStrand(rest,base,attention.index,attention.amount,age,job?1.35:.7)
 turnToLook()
 if(errand?.watchTurn!=null)lookAtPeriod(errand)
 if(job){
  const {back,hurry}=errand
  // The held turn stays with the object. The reaction reaches the other
  // lobe later and keeps moving after the gaze has turned back.
  const rhythm=phase*2.45
  for(let i=0;i<N;i++){
   const q=rest[i]
   const along=tau*(i-(grip?.tip??0))/N
   const rear=.5-.5*cos(along)
   const brace=errand.brace+(errand.recoil-errand.brace)*rear
   const stroke=errand.stroke+(errand.followThrough-errand.stroke)*rear
   const wave=sin(rhythm+along-.84*rear)
   const tension=.095*wave*(1-.63*brace)
   const lift=(.32+.29*rear)*brace-.14*hurry+(.14+.11*rear)*stroke+tension
   const twist=back*(.57*brace-.21*hurry+.33*stroke)+tension
   const x=q.x,y=q.y
   q.x=x*(1-.13*brace)+twist*y+extent*(back*(brace-.46*hurry+.21*stroke)+.087*cos(rhythm+along))
   q.y=y*(1+.14*brace)-twist*x-extent*lift
   q.z+=extent*(.10*wave+.16*rear*brace)
  }
 }
}
function simulate(dt){
 pose();
 if(!body.length)for(const p of rest)body.push({x:pos.x+p.x,y:pos.y+p.y,z:p.z,vx:0,vy:0});
 if(dt)feelPull(dt)
 response(dt);
 if(!dt)return;
 if(!opened){
  phase+=dt*1.83
  pullStack(dt)
  relax(dt*60)
  return
 }
 followTrail(dt);
 const run=target||path.length||pet.shy||scrolling;
 const working=grip&&errand&&!run
 const effort=working?grip.load*(.145+.16*grip.speed+.095*(errand.hurry||0))*Math.min(1,extent/65):0
 const departure=path.length&&!scrolling&&!pet.shy?ease((clock-starts-anticipation+.12)/.31):1
 const motionLevel=entrance ? entrance.drive : run?departure:Math.max(effort,pet.curious*.9)
 turn+=(motionLevel-turn)*(1-Math.exp(-dt*(run?5:2.6)));
 const dx=pos.x-body[0].x,dy=pos.y-body[0].y;
 if(working&&grip.load>.06)heading=Math.atan2(grip.y,grip.x)
 else if(path.length&&departure<1)heading=Math.atan2(path[0].y-pos.y,path[0].x-pos.x)
 else if(!entrance&&interest<.04&&Math.hypot(dx,dy)>15)heading=Math.atan2(dy,dx);
 phase+=dt*((watching?.91:1.4)+pulse)*(1-.9*pet.sleep);
 const wanted=heading+Math.atan2(sin(Math.atan2(gaze.y,gaze.x)-heading),cos(Math.atan2(gaze.y,gaze.x)-heading))*interest;
 yaw+=Math.atan2(sin(wanted-yaw),cos(wanted-yaw))*(1-Math.exp(-dt*5));
 const angle=yaw;
 // Leave the rear loop in the larger opening while the tip investigates.
 const back=Math.atan2(pageH*.48-pos.y,pageW*.5-pos.x);
 const side=clamp((pageW*.52-pos.x)/270,-1,1);
 const clearance=clamp((pos.y-pageH*.5)/165,-1,1);
 const orbit=size*interest*Math.min(1,free(pos)/(43*size));
 const nose={x:pos.x+orbit*(67*sin(phase)+20*gaze.x),y:pos.y+orbit*(26*cos(phase)+10*gaze.y)};
 pet.noseOffset(nose);

 for(let i=0;i<5;i++)push(nose,26*size);

 const dt60=dt*60;
 const span=press?.stride??extent
 for(let i=0;i<N;i++){
  const p=body[i],q=rest[i],j=i>N/2?i-N:i,f=Math.abs(j)/N*2;
  const front=Math.exp(-f*f*28)*turn;
  const pull=turn*(1-.84*f**.44);
  const wave=sin(pet.time*(pet.shy?3:2.1)-10*f);
  const curl=phase*.72;
  const width=52*sin(j*.096)+18*sin(j*.062)*cos(curl),along=-Math.abs(j)*2.9;
  const driftX=84*sin(tau*i/N+curl),driftY=64*cos(tau*i/N+curl);
  const loosen=interest*(1-front);
  const bow=1+.18*loosen;
  const hx=nose.x+size*(along*cos(angle)-width*sin(angle));
  const hy=nose.y+size*(along*sin(angle)+width*cos(angle));
  const ax=pos.x+q.x*bow+size*(gaze.x*(21+42*attentive)+turn*(26*wave-110*cos(angle))+loosen*(driftX*.58+110*cos(angle)+side*205+65*cos(back)));
  const ay=pos.y+q.y*bow+size*(gaze.y*(19+38*attentive)+turn*(26*cos(clock*1.61-8*f)-70*sin(angle))+loosen*(driftY*.65+70*sin(angle)-clearance*39));
  const goal={x:ax+(hx-ax)*front,y:ay+(hy-ay)*front};
  if(grip){
   // Let the far side counterbalance the held end. The natural traveling
   // wave continues through a stroke, even with the working tip pinned.
   const u=(i-grip.tip)*tau/N
   const load=(.45+.78*cos(u))*(1-.62*turn)
   const roll=(errand?.balance ? .26 : .58)*sin(phase*2.35-2*u)*(.68+.32*cos(u))
   goal.x+=grip.x*load-grip.y*roll
   goal.y+=grip.y*load+grip.x*roll
   // Press into the support, then let the returning lever carry the
   // shoulders up. The contact itself stays locked by stretch().
   if(errand?.balance){
    const {pressure,rebound,travel}=errand.balance
    const shift=.125*pressure+.106*travel-.213*rebound
    goal.y+=extent*shift*(.88+.12*cos(u))-q.y*(.24*pressure-.105*rebound)
    goal.x+=q.x*(.104*pressure-.045*rebound)
    if(Math.abs(pos.x-errand.aim.x)<extent*1.2&&pos.y<errand.aim.y)
     goal.y-=extent*.19*grip.load
   }else if(!press?.helping){
    // Load the working shoulder before the back follows. The slow
    // side still carries momentum when a taut thread slips free.
    const front=.5+.5*cos(u)
    const pullX=grip.swayX+(grip.forceX-grip.swayX)*front
    const pullY=grip.swayY+(grip.forceY-grip.swayY)*front
    const throwSize=extent*(.14+.09*front)
    goal.x+=throwSize*pullX+q.x*grip.flexion*.19
    goal.y+=throwSize*pullY-q.y*grip.flexion*.28
   }
  }
  const guided=steer(p,goal);
  let wx=guided.x,wy=guided.y;
  const lane=spine[Math.abs(j)];
  let squeeze=0;
  if(winding>.01&&lane&&trail.length>1){
   squeeze=winding*(.58+.42*(1-ease((lane.room-20)/span)));
   const spread=lane.wave+Math.min(lane.room*.25,base*.85)*sin(tau*j/N);
   wx+=(lane.x+lane.nx*spread-wx)*squeeze;
   wy+=(lane.y+lane.ny*spread-wy)*squeeze
  }
  // Catch up on longer trips without making the resting knot stiffer.
  const lag=ease((dist(p,pos)-span*1.08)/(span*1.32));
  const spring=.083*squeeze+(1-turn)*.035+turn*(.0025+.005*loosen+.003*pull+.145*front**5+(.004+.012*ease((pageW-375)/650))*lag);
  p.oldX=p.x;p.oldY=p.y;
  const damping=(.82-.075*front)**dt60;
  const step=Math.min(23,Math.max(2,free(p)*.55));
  p.x+=clamp(p.vx*damping+(wx-p.x)*spring*dt60,-step,step)*dt60;
  p.y+=clamp(p.vy*damping+(wy-p.y)*spring*dt60,-step,step)*dt60;
  p.z+=(q.z*(1-front)+front*base*1.45-p.z)*(1-Math.exp(-dt*6))
 }
 relax(dt60)
 stretch(dt)
}
function relax(dt60){
 // Limit local strain, leaving slack for broad bends and reversals.
 for(let pass=0;pass<9;pass++){
  if(pass%3===0&&(opened||birth>.46))separate();
  for(let k=0;k<N;k++){
   const i=pass%2?k:N-1-k,p=body[i],q=body[cycle(i+1)];
   const x=q.x-p.x,y=q.y-p.y,d=Math.sqrt(x*x+y*y);
   const limit=base*(.173+.025*turn);
   if(d>limit){
    const f=(d-limit)*.5/d;
    p.x+=x*f;p.y+=y*f;q.x-=x*f;q.y-=y*f
   }
   const r=body[cycle(i-1)],smooth=.025+.105*turn;
   p.z+=(r.z+q.z-2*p.z)*.17;
   p.x+=(r.x+q.x-2*p.x)*smooth;p.y+=(r.y+q.y-2*p.y)*smooth;
   if(pass%3===2){

    if(opened||p.growth>.55)push(p,Math.min(26,base*.55)*(1-.43*winding));
    const padding=Math.min(10,base*.38);
    p.x=boundX(p.x,padding);
    p.y=boundY(p.y,padding)
   }
  }
 }
 for(let idx=0;idx<N;idx++){
  const p=body[idx];
  // Do not let a spring correction fling a ring through a thin stroke.
  const lane=spine[opened?Math.min(idx,N-idx):Math.abs(nearTurn(idx,firstTurn))];
  // During the essay turns the head can travel farther in one frame
  // than the margin is wide. The measured trail already bounds the
  // following turns, so don't pin them to a spot in a moving line.
  const onTrail=press&&(press.essay||network)&&lane&&trail.length>1&&winding>.45
  if(winding>.04&&lane&&trail.length>1&&(opened||lane.drawn>.5)){
   const dx=p.x-lane.x,dy=p.y-lane.y,d=hypot(dx,dy);
   const guard=onTrail?6.7:scrolling?Math.min(8,base*.56):8
   const room=Math.max(onTrail ? .2 : 2,lane.room-guard);
   if(d>room){
    const correction=(scrolling||!opened||onTrail?d-room:Math.min(d-room,4*dt60))/d*ease(winding/.45);
    p.x-=dx*correction;p.y-=dy*correction
   }
  }
  const delta=hypot(p.x-p.oldX,p.y-p.oldY);
  const safe=Math.max(0,outline.distance(p.oldX,p.oldY)-6);
  if(delta>safe&&winding<.45&&outline.distance(p.x,p.y)<7&&(!scrolling||outline.distance(p.x,p.y)<outline.distance(p.oldX,p.oldY))){
   p.x=p.oldX+(p.x-p.oldX)*safe/delta;
   p.y=p.oldY+(p.y-p.oldY)*safe/delta
  }
  // A recovering contact at a glyph edge must not kick the next coil free.
  if(errand&&!onTrail&&safe<10&&delta>4.75*dt60){
   const fraction=4.75*dt60/delta
   p.x=p.oldX+(p.x-p.oldX)*fraction
   p.y=p.oldY+(p.y-p.oldY)*fraction
  }
  const friction=.91+.07*ease(free(p)/26);
  p.vx=clamp((p.x-p.oldX)/dt60,-24,24)*friction;
  p.vy=clamp((p.y-p.oldY)/dt60,-24,24)*friction
 }
}
// A pupil can only occupy an exposed ring. Paint it at that ring's depth,
// so a passing coil covers the pupil just as it covers the opening.
const pupils=[];
let lastLook=0,lookAt=null,third=null;
function updateEyes(rings){
 const dt=Math.min(.05,clock-lastLook);lastLook=clock;
 const visible=opened&&!entrance?Math.max(ease((turn-.25)/.54),acting.engaged*.84):0;
 const action=errand&&errand.stage!=='approach'
 const focus=action?(errand.look||errand.touch||errand.aim):entrance?.aim||(peek?peekAim:acting.engaged>.04?expressionTarget():null)
 const opening=action?1:entrance?.open??Math.max(peek,acting.engaged,visible)
 const job=errand?.stage==='working'?errand:null

 if(!visible&&!focus){pupils.length=0;third=null;attention.eye=null;return}
 // A partly unfurled coil has a correspondingly smaller opening.
 // A coil at the end of a bend naturally narrows as it leans.
 // Test its own aperture instead of rejecting it at the resting width.
 const min=outing?clamp(base*.076,.8,5):clamp(base*.10*(opened?1:.45+.55*ease(birth/.25)),1.05,5);
 const candidates=[];
 // In the portrait the upper turn is his steady lookout, even when
 // closed. The foremost exposed ring on that short arc owns the gaze.
 // Free movement still allows separate eyes in other natural openings.
 if(sitting){
  const bend=rings.findLast(r=>r.alpha==null&&Math.abs(nearTurn(r.i,2))<=7)
  if(!bend)return
  const eye=attention.eye||{open:1,x:0,y:0}
  eye.index=bend.i;eye.p=bend.p;eye.gap=bend.ry;eye.open=1
  pupils.length=1;third=null
  bend.eye=attention.eye=pupils[0]=eye
  candidates.push({r:bend,score:1,clearance:bend.ry})
 }
 for(let i=rings.length-1;!sitting&&i>=0;i--){
  const r=rings[i];
  if(r.alpha!=null)continue
  if(entrance&&(r.p.x<r.rx*.6||r.p.x>pageW-r.rx*.6))continue
  const normal=r.ry>=min&&r.rx>=min*1.32&&r.ry/r.rx>=.16;
  if(!normal)continue;
  let clearance=r.ry;
  for(let j=i+1;j<rings.length&&clearance>min*.62;j++){
   const s=rings[j],x=r.p.x-s.p.x,y=r.p.y-s.p.y;
   if(s.alpha<.5)continue
   if(x*x+y*y>(s.rx+r.ry)**2)continue;
   const c=cos(s.angle),v=sin(s.angle);
   const d=Math.hypot((x*c+y*v)/s.rx,(y*c-x*v)/s.ry);
   clearance=Math.min(clearance,(d-1)*s.ry)
  }
  if(clearance<min*.62)continue;
  let score=clearance*.6+r.rx*.23+Math.min(r.ry,25)*.32+i*.035
  if(focus&&attention.index>=0){
   const nearby=Math.exp(-(nearTurn(r.i,attention.index)**2)/380)
   score*=(1+nearby*.95+1.4*Math.exp(-(nearTurn(r.i,attention.index)**2)/50))*(1-.9*(r.p.reach||0))
  }
  if(errand?.watchTurn!=null)score*=.12+5*Math.exp(-(nearTurn(r.i,errand.watchTurn)**2)/109)
  candidates.push({r,score,clearance})
 }
 // Catch the most forward *open* oval, then pull on that material
 // point. Follow adjacent exposed rings as the spring twists in depth.
 if(outing&&focus){
  if(outing.tip==null){
   let best=-Infinity
   for(const {r,score,clearance} of candidates){
    if(clearance<min*.86)continue
    const ahead=(r.p.x-pos.x)*outing.dx+(r.p.y-pos.y)*outing.dy
    const value=ahead+.36*score+.74*r.p.z
    if(value>best){best=value;outing.tip=attention.index=r.i}
   }
  }
  if(outing.tip!=null){
   const t=clock-outing.start
   const lead=ease((t-.32)/.42)*ease((2.02-t)/.46)
   for(let i=candidates.length-1;i>=0;i--){
    const c=candidates[i]
    const distance=nearTurn(c.r.i,outing.tip)
    if(Math.abs(distance)>17){candidates.splice(i,1);continue}
    const ahead=(c.r.p.x-pos.x)*outing.dx+(c.r.p.y-pos.y)*outing.dy
    c.score*=.15+5*Math.exp(-distance*distance/125)
    c.score*=Math.exp(lead*(ahead/extent-.45)*5)
   }
  }
 }
 candidates.sort((a,b)=>b.score-a.score);
 for(const eye of pupils){
  if(sitting)break
  const pick=outing&&eye===attention.eye?candidates[0]:
   sameBend(candidates,eye,eye===attention.eye);
  if(pick){
   eye.p=pick.r.p;eye.gap=pick.clearance;pick.r.eye=eye;
   eye.open=job?1:Math.min(1,eye.open+dt*5)
  }else eye.open-=dt*8
 }
 for(let i=pupils.length-1;i>=0;i--)if(pupils[i].open<=0)pupils.splice(i,1);
 for(const {r,clearance} of candidates){
  if(pupils.length>=(outing||sitting?1:2))break;
  if(r.eye||clearance<min*.86||pupils.some(e=>dist(e.p,r.p)<base*1.6))continue;
  r.eye={p:r.p,open:job?1:.02,gap:clearance,x:0,y:0};pupils.push(r.eye)
 }
 // Let a third opening earn its pupil. Follow the same bend as it moves,
 // and close it a little before the two neighboring openings crowd it.
 const clearPair=pupils.length===2&&pupils.every(e=>e.open>.65);
 const roomy=({r,clearance},hold)=>!r.eye&&clearance>=min*(hold?.69:.84)
  &&r.ry>=min*(hold?1:1.11)
  &&pupils.every(e=>dist(e.p,r.p)>base*(job?1.22:hold?1.28:1.60));
 if(third){
  const slot=sameBend(candidates.filter(c=>roomy(c,true)),third,false);
  if(slot){
   third.p=slot.r.p;third.gap=slot.clearance;slot.r.eye=third;
   const wide=playing&&clearPair&&(job||turn>.55&&pupils.every(e=>dist(e.p,third.p)>base*1.42));
   third.open=job?1:clamp(third.open+dt*(wide?5:-6.5),0,1);
  }else third.open-=dt*9;
  if(third.open<=0)third=null
 }
 if(!third&&playing&&clearPair&&(turn>.68||job)){
  const slot=candidates.find(c=>roomy(c,false));
  if(slot){
   third={p:slot.r.p,open:job?1:.01,gap:slot.clearance,x:0,y:0}
   slot.r.eye=third
  }
 }
 // Focus is a gaze target for one of the existing eyes. It cannot create
 // another pupil or claim a ring that would be hidden during normal motion.
 let awake=null
 if(focus){
  const eyes=candidates.filter(({r})=>r.eye&&r.eye!==third)
  const pick=errand?.watchTurn!=null
   ?eyes.find(({r})=>Math.abs(nearTurn(r.i,errand.watchTurn))<10)
   :eyes.find(({r})=>r.eye===attention.eye&&(r.p.reach||0)<.14)||eyes[0]
  if(pick){
   awake=pick.r.eye
   awake.open=1
  }
 }
 attention.eye=awake
 // Use a single distance along the line of sight to the period. Scaling
 // each axis independently would steer the pupil along the tilted oval.
 const watchingPeriod=errand?.watchTurn!=null&&focus
 for(const {eye,p,rx,ry,angle,i} of rings){
  if(!eye)continue;
  eye.index=i
  // All the eyes follow the work. Only their glances are staggered.
  const delay=eye===awake?0:eye===third?.28:.135
  const leaving=job&&job.since>=job.hesitation+1.19&&!following()
  const stare=job&&!leaving&&catchesViewer(job,delay)
  const aim=job?(stare?job.viewer:leaving?job.look:job.touch):focus||(!watching&&pointer)||lookAt;
  const depth=watchingPeriod?0:acting.weight*(eye===awake?1:.48)
  const dx=aim?aim.x-p.x+depth*(p.x-pos.x):gaze.x*90,dy=aim?aim.y-p.y+depth*(p.y-pos.y):gaze.y*90;
  const length=Math.max(32,hypot(dx,dy));
  const c=cos(angle),s=sin(angle);
  const direct=stare&&!job.viewer
  const along=(dx*c+dy*s)/length,across=(dy*c-dx*s)/length
  const ray=1/Math.max(1/rx,hypot(along/rx,across/ry))
  const aimWeight=direct?0:1-acting.returnLook
  const u=watchingPeriod?along*.60*ray:along*(.36*rx+depth*(.04*rx+.255*ray))*aimWeight
  const v=watchingPeriod?across*.60*ray:across*(.30*ry+depth*(.02*ry+.215*ray))*aimWeight
  const follow=1-Math.exp(-dt*(watchingPeriod||job?29:13+12*depth));
  eye.x+=(u*c-v*s-eye.x)*follow;eye.y+=(u*s+v*c-eye.y)*follow;
  const amount=job?1:eye===awake?opening:action?Math.max(.85,visible):visible
  eye.radius=Math.min(ry*.53,eye.gap*.72,base*(sitting?.152:.216))*amount*ease(eye.open)
  eye.blink=job||napping?1:1-acting.lid
  const roomX=Math.max(.1,rx-eye.radius*1.12),roomY=Math.max(.1,ry-eye.radius*1.04)
  const scale=Math.max(1,hypot((eye.x*c+eye.y*s)/roomX,(eye.y*c-eye.x*s)/roomY))
  eye.x/=scale;eye.y/=scale
 }
}
function pupil(eye,p){
 if(!eye||eye.radius<.15||eye.blink<.03)return;
 ctx.save();ctx.clip();ctx.fillStyle=pupilInk;
 ctx.beginPath();ctx.ellipse(p.x+eye.x,p.y+eye.y,eye.radius,eye.radius*eye.blink,0,0,tau);ctx.fill();ctx.restore()
}
// Dock the live canvas inside the cage. Only its coordinate origin changes.
// Each ring keeps its position, velocity, depth and phase through the landing.
const slot=document.querySelector('.lemni-slot')
const cage=slot?.closest('[data-cage]')
const berth=slot?.attachShadow({mode:'open'})
let parked=false,slotInView=true
const nest=document.querySelector('#night-nest')
const pillow=nest&&sleepingLoop()
let napping=false,bedtime=0,bedShift=0,landingShift=0
function syncCage(){
 if(!cage)return
 const out=following()
 cage.disabled=paused||suspended||napping||!!docking?.bed||!!demo
 cage.setAttribute('aria-label',out?'Call Lemni home':'Let Lemni out')
 cage.setAttribute('aria-pressed',String(out))
 if(portrait)portrait.setAttribute('aria-label',out?'Call Lemni back to the portrait':'Let Lemni pose as a lemniscate')
}
// Unpin the spring in place, even when a second tap interrupts the return.
// Transfer the actual coils to viewport coordinates before moving the canvas.
function leaveCage(){
 if(press)endPress()
 clearTimeout(arrival);clearTimeout(scrollTimer);clearTimeout(delay)
 cancelAnimationFrame(frame);tidy()
 const rect=canvas.getBoundingClientRect(),startSize=extent
 shiftSpring(rect.left,rect.top)
 const here=pos,coils=body.slice()
 if(sitting){
  sitting=false;posing=0;document.body.classList.remove('posing')
 }
 finger=grip=entrance=docking=hovered=pointer=null
 parked=entering=returning=scrolling=false
 opened=playing=madeEntrance=true;birth=1
 follow(true)
 Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',
  opacity:'1',display:'block',maxWidth:'none',pointerEvents:'none',zIndex:5})
 canvas.id='lemni-traveler'
 document.body.append(canvas,callBack)
 callBack.style.display='block'
 guestLayout(true)
 pos=here;body.push(...coils)
 release();restEyes();armVisit();syncMark()
 idle=wake=clock;attentive=1;pulse=.66;curiousAt=0
 // Find the first stretch of clear paper below the navigation. Leave room
 // to unwind without crossing the name or the first line of type.
 const aim={x:clamp(pos.x+(pos.x>pageW*.6?-1:1)*extent*2.1,38,pageW-38),
  y:clamp(pos.y+extent*2,60,pageH-55)}
 let goal=aim,score=-Infinity
 for(let dy=-85;dy<=105;dy+=10)for(let dx=-95;dx<=95;dx+=10){
  const q={x:aim.x+dx,y:aim.y+dy}
  if(q.x<26||q.x>pageW-26||q.y<66||q.y>pageH-30)continue
  const value=Math.min(free(q),extent)-.21*dist(q,aim)
  if(value>score){goal=q;score=value}
 }
 visit(null,goal,false);anticipation=.05;pace=.94
 unfolding={at:clock,from:startSize,to:extent};extent=startSize
 render();last=performance.now();frame=requestAnimationFrame(loop)
}
cage?.addEventListener('click',()=>{
 if(following())homeward()
 else leaveCage()
})
function parkInHeader(){
 if(portrait){seatPortrait();return}
 const width=(napping?nest:slot).getBoundingClientRect().width||38
 const center=width*(napping?.75:2)
 if(napping)landingShift=docking?.bed?center-width*.39:0
 if(docking){
  const dx=center-docking.goal.x,dy=center-docking.goal.y
  for(const p of body){p.x+=dx;p.y+=dy}
 }else{
  body.length=0;turn=interest=attentive=pulse=0
  gaze.x=gaze.y=0;colors()
 }
 parked=true;docking=null;playing=entering=false;opened=true
 pos=opening={x:center,y:center};extent=width*.45
 pageW=pageH=2*center
 outline={distance:()=>pageW}
 figures.clear();release();restEyes();idle=clock
 ratio=ratio||2
 canvas.width=canvas.height=Math.round(pageW*ratio)
 slot.style.position='relative'
 const scale=napping?'150%':'400%',offset=napping?'-25%':'-150%'
 Object.assign(canvas.style,{position:'absolute',inset:offset+' auto auto '+offset,width:scale,height:scale,opacity:'1',display:'block'})
 canvas.removeAttribute('id')
 if(napping){
  Object.assign(canvas.style,{top:'auto',bottom:'0',height:'auto'})
  nest.append(canvas)
  peekAt=Infinity
  if(paused){pet.doze();bedtime=clock-4.16}
 }else berth.append(canvas)
 render()
}
function syncMark(){
 document.body.classList.toggle('lemni-loose',!paused&&!demo&&following())
 syncCage()
 if(!slot)return
 if(portrait){
  if(!sitting&&!playing&&!following())seatPortrait()
  return
 }
 const bound=napping||(!following()&&!playing&&!entering)
 slot.style.visibility=bound&&!napping?'visible':'hidden'
 if(!bound)return
 if(!parked)parkInHeader()
 cancelAnimationFrame(frame)
 if(!paused&&!suspended&&!document.hidden&&(napping||slotInView)){
  last=performance.now()
  frame=requestAnimationFrame(loop)
 }
}
if(slot)new IntersectionObserver(([entry])=>{
 slotInView=entry.isIntersecting
 if(parked)syncMark()
}).observe(slot)

// At night the live coil moves from its usual berth into the engraving.
// The visit is independent of whether the reader let him out on the homepage.
if(nest){
 let settleTimer
 nest.addEventListener('nightfall',({detail})=>{
  if((napping||!!docking?.bed)===detail.night)return
  clearTimeout(settleTimer);nest.classList.remove('stir')
  const r=nest.getBoundingClientRect()
  const here={x:r.left+r.width/2,y:r.bottom-r.width*.39}
  const walking=playing&&following()&&body.length&&!detail.paused&&!suspended
  // Keep each spring in screen space when the figure lets go of him.
  const waking=!detail.night&&following()&&!detail.paused&&!suspended
  const rect=waking&&napping?canvas.getBoundingClientRect():null
  const coils=waking?body.slice():null
  if(rect)for(const p of coils){p.x+=rect.left;p.y+=rect.top+bedShift}
  hideVisitor();cancelAnimationFrame(frame)
  parked=false;napping=detail.night;paused=detail.paused
  if(napping){
   // A free Lemni travels through the actual gaps to the caption. Keep the
   // full-size fixed canvas until he is close enough to transfer to the nest.
   if(walking&&here.y>0&&here.y<innerHeight){
    napping=false;playing=true;pointer=hovered=null
    nest.append(canvas)
    canvas.style.display='block'
    canvas.style.opacity='1'
    if(!outline.track?.(scrollY))outline=viewportMap(pageW,pageH)
    docking={bed:true,goal:here,size:extent,final:r.width*.45}
    syncCage()
    visit(null,here,false);pace=.87;anticipation=.04
    last=performance.now();frame=requestAnimationFrame(loop)
    return
   }
   bedtime=clock;pet.reset();turn=interest=0
   syncMark()
   if(!paused)canvas.animate([{opacity:0},{opacity:1}],{duration:370})
  }else{
   canvas.getAnimations().forEach(a=>a.cancel())
   canvas.remove();pet.reset();restEyes();body.length=0;playing=false
   if(!following()||paused||suspended){syncMark();return}
   if(here.y<10||here.y>innerHeight-10){appear();return}
   // Wake in the spot the reader just saw instead of starting at the page edge.
   Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',display:'block',opacity:'1'})
   canvas.id='lemni-traveler'
   document.body.append(canvas,callBack)
   callBack.style.display='block'
   guestLayout(true)
   if(coils?.length)body.push(...coils)
   pos=here;release();idle=wake=clock;playing=true;turn=interest=0
   armVisit();nextVisit=clock+2.6;attentive=.48;pulse=.42
   syncMark();render();last=performance.now();frame=requestAnimationFrame(loop)
  }
 })
 nest.addEventListener('dream-motion',({detail})=>{
  if(detail===paused){if(napping){colors();render()}return}
  paused=detail
  if(paused){
   canvas.getAnimations().forEach(a=>a.cancel())
   hideVisitor();if(parked){colors();render()}
  }else appear()
 })
 nest.onclick=()=>{
  if(!napping||paused)return
  peekAt=clock-.19;peekAim={x:opening.x+extent*.85,y:opening.y-extent*1.1}
  pulse=.82;nest.classList.add('stir')
  clearTimeout(settleTimer)
  settleTimer=setTimeout(()=>nest.classList.remove('stir'),2150)
 }
 new ResizeObserver(()=>{
  if(napping&&Math.abs(nest.clientWidth-pageW/1.5)>1){parkInHeader();syncMark()}
 }).observe(nest)
}

// Sample extra turns between stretched springs without changing the physics
// or the eye anchors. Keep each midpoint as the next pair of turns fades in.
function fillStrand(rings,spacing){
 const count=rings.length
 for(let j=0;j<count;j++){
  const a=rings[j],b=rings[(j+1)%count]
  if(cycle(a.i+spacing)!==b.i)continue
  const width=(a.rx+b.rx)*.5
  const distance=dist(a.p,b.p)
  const stretched=Math.max(a.p.reach||0,b.p.reach||0)
  const pitch=Math.max(2.15,1+.29*width)*(1-.27*stretched)
  let gap=distance
  if(width>.55&&distance>pitch){
   const da=b.angle-a.angle,angle=.5*Math.atan2(sin(2*da),cos(2*da))
   const first=rings.length
   for(let parts=2;parts<=8;parts*=2){
    const alpha=ease((2*distance/(parts*pitch)-1)/.48)
    if(!alpha)break
    gap+=(distance/parts-gap)*alpha
    for(let k=1;k<parts;k+=2){
     const t=k/parts,u=1-t
     const p={x:u*a.p.x+t*b.p.x,y:u*a.p.y+t*b.p.y,z:u*a.p.z+t*b.p.z}
     // When the tip is intentionally holding a mark, carry its tapered
     // width through the contact just like the surrounding turns.
     const radius=u*a.rx+t*b.rx
     const rx=a.p.reach||b.p.reach?radius:Math.min(radius,outline.distance(p.x,p.y)-2)
     if(rx<.45)continue
     rings.push({i:a.i+t*spacing,p,rx,ry:u*a.ry+t*b.ry,angle:a.angle+t*angle,alpha})
    }
   }
   for(let i=first;i<rings.length;i++)rings[i].gap=gap
  }
  a.gap=Math.max(a.gap,gap);b.gap=Math.max(b.gap,gap)
 }
 for(const r of rings)r.ry=Math.min(r.rx,Math.max(r.ry,.68*r.gap))
}
function render(){
 atHome();

 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,pageW,pageH);
 if(!opened&&firstTurn==null)return
 if(!body.length)simulate(0);
 ctx.fillStyle=coilFill;ctx.strokeStyle=ink;ctx.lineWidth=sitting?clamp(extent*.0058,.86,1.36):home?.87:clamp(extent*.025,.39,.87);
 if(napping)ctx.lineWidth=clamp(extent*.012,.46,.7)
 if(errand?.line)drawRule(errand.line)
 const rings=[],posed=reachPose(),aperture=coilOpening(turn,attention.amount);
 const open=errand?.watchTurn!=null?Math.max(aperture,.22*errand.hold):aperture
 if(errand?.kind==='period')carryPeriod(errand,posed)
 const widthTime=napping?pet.time*(1-ease((clock-bedtime)/2.3)):pet.time
 // Keep the full spring simulation, but leave space between turns at figure size.
 const spacing=napping?2:1
 const taper=.39+.04*(grip?.mass||0)
 for(let i=0;i<N;i+=spacing){
  const p=posed[i],q=posed[cycle(i+3)],r=posed[cycle(i-3)],t=tau*i/N;
  if(!opened&&p.growth<.04)continue
  const l=q.x-r.x,m=q.y-r.y,n=q.z-r.z;
  const head=Math.exp(-(Math.min(i,N-i)**2)/220)*turn;
  const nominal=base*(1+.062*turn*sin(phase*3.6-13*Math.min(i,N-i)*2/N))*(opened?1:p.growth)*(.62+.112*cos(5*t-widthTime*1.7)+.06*cos(3*t+widthTime)+.24*head);
  const workingWidth=nominal*(sitting?1-.16*posing:1-taper*(p.reach||0))
  const desired=bend(p,posed[cycle(i+6)],posed[cycle(i-6)],workingWidth);
  const width=body[i].width=(body[i].width??desired)*.74+desired*.26;
  // In a thin margin use the actual contour with a two-pixel gutter.
  // The standard five pixels on both sides would erase most of the coil.
  const padding=press?.essay&&press.dropped&&press.mobile?2:scrolling?.bend?5-2*scrolling.bend:5
  let room=Math.max(0,outline.distance(p.x,p.y)-padding)
  if(p.reach){
   room+=Math.max(0,width*(1-.25*p.reach)-room)*ease(p.reach*6)
   room=Math.min(room,pageW-p.x,p.x)
  }
  const rx=Math.max(.01,Math.min(width,room))
  const eyelid=attention.index>=0?Math.exp(-((nearTurn(i,attention.index)/10)**2)):0
  const ry=rx*clamp(Math.abs(n)/(hypot(l,m,n)||1),open+.092*eyelid*acting.wide,.99)*(1-.62*eyelid*acting.lid)
  const ring={i,p,rx,ry,gap:0,angle:Math.atan2(m,l)+PI/2}
  rings.push(ring)
 }
 fillStrand(rings,spacing)
 rings.sort((a,b)=>a.p.z-b.p.z)
 updateEyes(rings);
 if(napping){
  // Anchor the outside of the lowest ellipse on the rule, even while breathing.
  let bottom=0
  for(const r of rings)bottom=Math.max(bottom,r.p.y+hypot(r.rx*sin(r.angle),r.ry*cos(r.angle)))
  const floor=pageH-bottom-ctx.lineWidth/2-.65
  const fall=ease((clock-bedtime)/.66)
  bedShift=landingShift+(floor-landingShift)*fall
  ctx.translate(0,bedShift)
 }
 const scale=tintStrand()
 // Keep the cage legible against slate. Switch each turn as it crosses
 // the paper edge, including when the reader scrolls beneath the spring.
 const edge=slate&&(parked?Infinity:slate.getBoundingClientRect().bottom-canvas.getBoundingClientRect().top)
 for(const ring of rings){
  const {p,rx,ry,angle,eye}=ring
  if(slate)ctx.strokeStyle=p.y<edge?slateInk:ink
  if(scale)ctx.fillStyle=coreColor(ring,scale)
  ctx.globalAlpha=ring.alpha??1
  ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,angle,0,tau);ctx.fill();ctx.stroke();pupil(eye,p)
 }
 ctx.globalAlpha=1;
 // Small props are held in front of the strand, at its working tip.
 if(errand?.scene?.paint&&errand.progress!=null){
  ctx.save()
  if(home)ctx.translate(scrollX,scrollY)
  errand.scene.paint(ctx,errand.progress)
  ctx.restore()
 }
}
function loop(now){
 if(paused||(!home&&(suspended||(!playing&&!entering&&!parked))))return;
 if(parked&&((!slotInView&&!napping)||document.hidden))return;
 if(nest)colors()
 if(parked&&now-last<30){frame=requestAnimationFrame(loop);return}
 const dt=clamp((now-last)/1000,0,1/30);last=now;clock+=dt;
 if(scrolling)carryScroll()
 if(!home&&!parked)updateFigures()
 if(entrance&&clock-entrance.start>=entrance.duration)finishEntrance()
 const prior=pos,wasParked=parked
 think(dt);if(!wasParked&&parked)return;if(!home&&!playing&&!entering&&!parked)return
 if(opened||firstTurn!=null){
  // Keep the same solver frequency at 60/90/120Hz. Ease the guide point
  // between samples instead of springing twice toward a jumped target.
  const steps=Math.max(1,Math.round(dt*120))
  const end=pos
  if(dt>0)for(let i=1;i<=steps;i++){
   const f=i/steps
   if(i<steps&&prior&&dist(prior,end)<extent)
    pos={x:prior.x+(end.x-prior.x)*f,y:prior.y+(end.y-prior.y)*f}
   else pos=end
   simulate(dt/steps)
  }
 }
 render();frame=requestAnimationFrame(loop)
}
function playback(restart=false){
 finger=null;tidy()
 cancelAnimationFrame(frame);motion.setAttribute('aria-pressed',paused);motion.textContent=paused?'Resume motion':'Pause motion';
 if(restart||!pos||(paused&&!opened))measure(true);controls();
 if(!paused){last=performance.now();if(!restart)idle=clock;frame=requestAnimationFrame(loop)}
 else if(!restart)render()
}
// A spring may be in page space, a header berth, or a fixed canvas.
// Keep the same world-space pose at the instant the reader turns a page.
const handKey='wes.lemni.paper-trip'
let press=null
document.addEventListener('paper-departure',({detail:{clear,destination}})=>{
 if(paused||demo||!pos||!canvas.isConnected||canvas.style.opacity==='0')return
 const rect=canvas.getBoundingClientRect()
 const at=p=>({x:p.x+rect.left,y:p.y+rect.top})
 const momentum=new Map(grip?.arc.map(q=>[q.i,q]))
 const strands=reachPose().map((p,i)=>{
  const lift=momentum.get(i)
  return [p.x+rect.left,p.y+rect.top,p.z,p.vx+(lift?.vx||0),p.vy+(lift?.vy||0),p.width]
 })
 const pack=e=>({x:e.x,y:e.y,open:e.open,gap:e.gap,index:e.index,blink:e.blink,p:at(e.p)})
 const state={at:Date.now(),destination,parked,pos:at(pos),extent,phaseOffset,shapeTime:pet.time,sleep:pet.sleep,
  yaw,heading,phase,turn,winding,mode,opened,base,pulse,gaze,strands,
  eyes:pupils.map(pack),thirdEye:third&&pack(third),primary:pupils.indexOf(attention.eye),
  expression:{...acting,at:acting.at-clock,anchorAge:acting.anchorAge-clock},
  trail:trail.slice(0,90).map(at)}
 try{sessionStorage.setItem(handKey,JSON.stringify(state))}catch{return}
 // The browser can paint another Home frame after pageswap. Keep the
 // strand visible and isolate its snapshot from the outgoing paper.
 const actor=parked?slot:canvas,old=actor.style.viewTransitionName
 actor.style.viewTransitionName='departing-lemni'
 clear.push(()=>{actor.style.viewTransitionName=old})
})
if(network||document.querySelector('.definition,.article-head,article .timeline,.workshop #machine')){
 document.addEventListener('paper-arrival',({detail})=>{
  let state
  try{state=JSON.parse(sessionStorage.getItem(handKey));sessionStorage.removeItem(handKey)}catch{}
  if(!state||state.destination!==detail.destination||paused||suspended||Date.now()-state.at>10000||!Array.isArray(state.strands))return
  state.word=detail.word||state.pos
  arriveWithInk(state,detail.turn,detail.clear)
 })
}

// Turn above the small type before crossing the title. Measure the
// printed words, since the two essays align and wrap them differently.
function climbEssay(s,source,head){
 const {rest,h,nav}=s
 const text=new Range()
 text.selectNodeContents(document.querySelector('h1'))
 const title=text.getBoundingClientRect()
 const y=(nav.bottom+head)/2
 const right=source.x>(title.left+title.right)*.5
 const side=right?1:-1
 const edge=right?title.right:title.left
 const room=right?pageW-edge:edge
 const rim=edge+side*Math.min(room*.53,extent*.77)
 const outside=source.y>h.bottom+115||(source.y>head&&Math.abs(edge-source.x)<title.width*.29)
 const x=outside?rim:source.x
 const across=Math.sign(rest.x-x)
 const corner=Math.min(Math.abs(rest.x-x)*.36,Math.abs(source.y-y)*.44,98)
 if(source.y>y+26){
  const gate={x:x+across*corner,y}
  const rise=source.y-y
  bendTo({x:x+(x-source.x)*.14,y:source.y-Math.min(rise*.23,46)},
   {x,y},gate)
  bendTo({x:gate.x+(rest.x-gate.x)*.36,y},{x:rest.x,y:y+6},rest)
 }else{
  const dx=rest.x-source.x
  bendTo({x:source.x+dx*.16,y},{x:rest.x-dx*.18,y:y+6},rest)
 }
}

function arriveWithInk(state,transition,clear){
 const essay=!!document.querySelector('.prose'),timeline=document.querySelector('article .timeline')
 const bench=document.querySelector('.workshop #machine')
 const numeral=network||bench||document.querySelector('.definition b, #moment circle, .byline [data-sort]')
 if(!numeral)return
 const b=numeral.getBoundingClientRect()
 const h=document.querySelector('h1').getBoundingClientRect()
 const edge=network||bench?b:document.querySelector('.essays h2,.prose').getBoundingClientRect()
 const nav=document.querySelector('nav').getBoundingClientRect()
 if(!b.width||b.top<0||(!network&&!bench&&b.bottom>innerHeight))return
 cancelAnimationFrame(frame);clearTimeout(arrival);clearTimeout(scrollTimer)
 tidy();pet.reset();restEyes();grip=null;entrance=docking=null
 parked=entering=returning=false;opened=playing=madeEntrance=true;birth=1
 pointer=hovered=null;lastLook=idle=wake=clock
 Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',opacity:'1',
  display:'block'})
 canvas.id='lemni-traveler'
 document.body.append(canvas,callBack)
 callBack.style.display=following()?'block':'none'
 guestLayout(true)
 const normal=extent,inkField=outline
 colors();syncMark()
 const source={x:state.pos.x,y:state.pos.y}
 // Offscreen springs enter from the edge they just disappeared through.
 const dx=clamp(source.x,12,pageW-12)-source.x,dy=clamp(source.y,8,pageH-10)-source.y
 source.x+=dx;source.y+=dy
 pos=source;release()
 yaw=state.yaw;heading=state.heading;phase=state.phase;turn=state.turn
 mode=state.mode;extent=state.opened?state.extent:Math.max(8,state.base*4)
 phaseOffset=state.phaseOffset;pet.resume(state.shapeTime,state.sleep)
 pulse=state.pulse;gaze=state.gaze;winding=state.winding
 trail.push(...state.trail.map(p=>({x:p.x+dx,y:p.y+dy})))
 if(state.strands.length===N){
  for(const [x,y,z,vx,vy,width] of state.strands)body.push({x:x+dx,y:y+dy,z,vx,vy,width})
  base=state.base
 }
 pupils.length=0;third=null
 for(const e of state.eyes){e.p.x+=dx;e.p.y+=dy;pupils.push(e)}
 if(state.thirdEye){third=state.thirdEye;third.p.x+=dx;third.p.y+=dy}
 attention.eye=pupils[state.primary]||null
 if(state.expression){
  Object.assign(acting,state.expression)
  acting.at+=clock;acting.anchorAge+=clock
  attention.index=attention.eye?.index??-1
 }
 const mobile=pageW<=760
 const point={x:b.left+b.width/2,y:b.top+b.height/2}
 const brand=slot.closest('.site-owner')
 const right=brand.getBoundingClientRect().right
 const gap=brand.nextElementSibling.getBoundingClientRect().left-right
 const head=document.querySelector('.kicker-line,article header small')?.getBoundingClientRect().top??h.top
 const perch=mobile?{x:nav.left+47,y:(nav.bottom+head)/2+1}
                  :{x:right+gap*.5,y:nav.top+nav.height*.43}
 const helping=bench&&b.width>185&&b.top+b.height*.43<innerHeight
 // The free spring can stay beside the question on a stacked layout.
 // It has space to open there without growing into the heading.
 const beside=network&&mobile&&following()&&b.top<innerHeight
 const rest=beside?{x:b.right-Math.min(b.width*.17,73),y:b.top-38}:
  helping?{x:b.left+b.width*(mobile?.218:.246),y:b.top+b.height*(mobile?.22:.162)}:perch
 const size=beside?Math.min(32,normal):helping?clamp(b.width*.092,28,51):Math.min(normal,mobile?clamp((head-nav.bottom)*.68,18,37):Math.min(nav.height*.44,Math.max(25,gap*.43)))
 const underName=!mobile&&!following()?{right,bottom:nav.bottom}:null
 const lost=timeline?{x:point.x-Math.min(104,pageW*.23),y:point.y-24}:
  essay?{x:point.x+62,y:b.bottom+19}:{x:point.x+(mobile?40:87),y:edge.top-b.height*.55}
 const loose=network||bench||underName||essay&&!following()?null:timeline?document.createElement('span'):numeral.cloneNode(true)
 if(loose){
  const style=getComputedStyle(numeral)
  Object.assign(loose.style,{position:'fixed',display:'block',left:'0',top:'0',margin:'0',
   color:style.color,font:style.font,letterSpacing:style.letterSpacing,lineHeight:b.height+'px',
   pointerEvents:'none',opacity:'0',zIndex:'6',transformOrigin:'center'})
  if(timeline)Object.assign(loose.style,{width:b.width+'px',height:b.height+'px',borderRadius:'50%',background:'var(--accent)'})
  loose.setAttribute('aria-hidden','true')
  numeral.style.opacity='0'
  document.body.append(loose)
 }
 const a=errand={kind:'typesetter',stage:'notice',look:state.word,aim:point}
 const scene=press={rest,perch,helping,point,lost,numeral,loose,b,normal,inkField,size,stride:extent,clearance:175,essay,timeline,
  t:0,start:null,end:(network?window.buildResearch:bench?window.buildWorkbench:window.printWriting).duration/1000,extent,word:state.word,edge,nav,h,mobile,a,underName,bench}
 if(!network&&!bench){
  const observe=e=>{scene.reading=e.detail}
  document.addEventListener('type-position',observe,{once:true})
  clear.push(()=>document.removeEventListener('type-position',observe))
 }
 // Catch the moving page with a turn away from the print, then bank
 // up through the opening in the masthead. Keep the live trail intact.
 const vx=rest.x-source.x,vy=rest.y-source.y
 const span=Math.max(1,hypot(vx,vy))
 const bow=Math.min(span*.24,mobile?68:124)*(source.y<rest.y+32?-1:1)
 const steerAt=(along,across)=>({
  x:clamp(source.x+vx*along-vy/span*bow*across,14,pageW-14),
  y:clamp(source.y+vy*along+vx/span*bow*across,22,pageH-18)
 })
 if(helping){
  const pin=e=>{scene.pin={x:b.left+e.detail[0]*b.width/560,y:b.top+e.detail[1]*b.height/310}}
  bench.addEventListener('flag-eyelet',pin)
  bench.dataset.hoist=''
  clear.push(()=>{bench.removeEventListener('flag-eyelet',pin);delete bench.dataset.hoist})
  if(mobile&&source.y<h.bottom){
   const rim=Math.max(10,h.left*.54)
   bendTo({x:source.x*.44,y:source.y},{x:rim,y:source.y}, {x:rim,y:h.top+18})
   bendTo({x:rim,y:b.top+8},{x:rim+12,y:rest.y+25},rest)
  }else if(!mobile&&source.x<b.left-15){
   const y=nav.bottom+17
   bendTo({x:source.x+35,y:y-12},{x:rest.x-102,y:y-22},{x:b.left-6,y:y})
   bendTo({x:b.left+30,y:y+6},{x:rest.x-18,y:rest.y-20},rest)
  }else{
   const arc=source.x>rest.x?-1:1
   bendTo({x:source.x+arc*32,y:source.y-48},{x:rest.x-arc*78,y:rest.y-66},rest)
  }
 }else if(beside){
  const bank=Math.min(pageW-34,rest.x+38)
  bendTo({x:source.x+vx*.56,y:source.y+vy*.12},{x:bank,y:rest.y+48},rest)
 }else if(state.parked&&source.y<nav.bottom+12){
  // Leave the little header berth under the name, already in motion.
  const low=nav.bottom+(mobile?13:18)
  bendTo({x:source.x-14,y:low},{x:rest.x,y:low+24},rest)
 }else if(essay){
  climbEssay(scene,source,head)
 }else if(mobile&&source.x<=rest.x+60&&source.y>h.top){
  // A roaming spring already on the left can take the short way up.
  const margin=h.left*.52
  bendTo({x:margin,y:source.y},{x:margin,y:h.top},{x:margin,y:rest.y+16})
  bendTo({x:margin,y:rest.y-5},{x:rest.x-20,y:rest.y-5},rest)
 }else if(mobile&&source.x>rest.x+60){
  // The mobile h1 fills its row. Round the actual end of the printed
  // word, then travel along the strip of clear paper above the letters.
  const line=document.createRange()
  line.selectNodeContents(document.querySelector('h1'))
  const edge=line.getBoundingClientRect().right
  const gate=clamp(edge+extent*.97,rest.x+46,pageW-26)
  const bank=clamp(source.x+extent*.44,gate+12,pageW-18)
  bendTo({x:bank,y:source.y+vy*.36},{x:bank,y:rest.y-7},{x:gate,y:rest.y-7})
  bendTo({x:gate-48,y:rest.y-7},{x:rest.x+50,y:rest.y+6},rest)
 }else{
  bendTo(steerAt(.14,1),steerAt(.32,.56),steerAt(.5,0))
  bendTo(steerAt(.68,-.56),{x:rest.x,y:rest.y+Math.min(92,span*.35)},rest)
 }
 anticipation=.07
 scene.climb=beside?clamp(.39+travel/770,.59,.98):helping?clamp(.48+travel/980,.73,1.22):bench&&mobile?clamp(.42+travel/850,.68,1.16):clamp(.44+travel/(mobile?555:810),.68,1.36)
 if(essay&&!state.parked){
  anticipation=.015
  scene.climb=clamp(.28+travel/(mobile?630:1100),.57,1.35)
 }
 // During the dodge, the new type is still in pieces. Let the letter
 // outlines become solid as the sheet settles around the moving spring.
 outline={distance(x,y){
  const paper=Math.min(x,pageW-x,y,pageH-y)
  // The bench surface is under construction. Give the working loop
  // clearance over the moving tray only, restoring its contours on release.
  const inside=scene.helping&&x>b.left&&x<b.right&&y>=b.top&&y<b.bottom
  const space=inside?Math.min(y-b.top+10,b.bottom-y,x-b.left,b.right-x)*ease((2.956-scene.t)/.3):0
  return Math.min(paper,Math.max(space,inkField.distance(x,y)+scene.clearance))
 }}
 render()
 transition.ready.then(()=>{
  if(scene!==press)return
  scene.start=performance.now()
  last=scene.start;frame=requestAnimationFrame(loop)
 },()=>{if(scene===press)endPress()})
 clear.push(()=>{
  if(scene===press&&scene.t<scene.end-.23)endPress()
 })
}

function endPress(swoop=false){
 if(!press)return
 const s=press;press=null
 if(s.helping)delete s.bench.dataset.hoist
 if(s.loose){s.numeral.style.removeProperty('opacity');s.loose.remove()}
 if(errand===s.a)errand=null
 outline=s.inkField;interest=0;idle=clock;peek=0
 if(!following())returnToSlot(swoop&&s.underName)
 else{
  if(network||s.bench||s.essay)unfolding={at:clock,from:extent,to:s.normal}
  else extent=s.normal
  release();armVisit();nextVisit=clock+3.2;driftClear()
 }
 // A skipped native transition can finish before its first animation tick.
 if(s.start===null){last=performance.now();frame=requestAnimationFrame(loop)}
}

function typesetter(dt){
 const s=press,{rest,point,lost,numeral,loose,b,normal,size,word,h,mobile,a}=s
 const t=s.t=Math.max(0,(performance.now()-s.start)/1000)
 // Cue the last look and dive from the end of the print run.
 const exit=t-s.end
 if(!loose&&exit>=.01){endPress(true);return}
 const part=(start,end)=>ease((t-start)/(end-start))
 const beat=(start,end)=>ease((exit-start)/(end-start))
 s.clearance=175*(1-(mobile?part(.29,.72):part(.59,1.15)))
 if(s.essay&&!s.dropped){
  // Only the live tail knows when it has rounded the letterforms.
  if(!s.cleared&&t>.40&&(body.every(p=>p.y<h.top&&s.inkField.distance(p.x,p.y)>11)||t>2))s.cleared=t
  s.clearance=158*(1-part(.18,.66))+17*(s.cleared?1-part(s.cleared,s.cleared+.22):1)
 }
 if((network&&!following()||s.bench)&&mobile){
  // A tall incoming sheet can leave the trailing loop below the subtitle
  // on a slow frame. Arm each obstacle only when the tail has passed.
  const clear=body.every(p=>p.y<h.top+12)
  if(!s.cleared&&(clear||t>1.9))s.cleared=Math.max(.62,t)
  s.clearance=175*(s.cleared?1-part(s.cleared,s.cleared+.37):1)
 }
 const mix=(p,q,k)=>({x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k})
 const arch=(p,q,k,rx,ry)=>{
  const v=mix(p,q,k),lift=sin(PI*k)
  v.x+=rx*lift;v.y+=ry*lift
  return v
 }
 idle=clock
 pet.step(dt)
 const alert=part(.02,.16)-part(.16,.39)
 const title=mix(word,{x:h.left+h.width*.5,y:h.top+h.height*.5},part(.08,.79))
 const brace=beat(-.22,-.02)-beat(-.02,.20)
 const settle=beat(.67,.86)-beat(.86,1.17)
 const dive=mobile?-.11:.03
 if(loose&&exit>=dive&&!s.dropped){
  s.dropped=true
  release();anticipation=0
  const aim={x:mobile?lost.x-28:point.x-normal*.81,
   y:mobile?lost.y-9:point.y+Math.min(70,(lost.y-point.y)*.62)}
  if(s.essay){
   // Travel down the near margin when the byline starts on the left.
   // A weighted search would otherwise cross the whole title twice.
   if(mobile&&!s.timeline){
    const lane=h.left*.53,low=lost.y+12
    bendTo({x:rest.x-18,y:pos.y-6},{x:lane,y:pos.y-2},{x:lane,y:pos.y+17})
    // Relax into the open space between lines on the way down.
    bendTo({x:lane-1,y:h.top-6},{x:lane+1,y:h.top},{x:lane,y:h.top+8})
    bendTo({x:lane,y:h.bottom},{x:lane+3,y:h.bottom+6},{x:lane,y:b.top})
    bendTo({x:lane-1,y:b.bottom},{x:lane,y:b.bottom+6},{x:lane,y:low-20})
    bendTo({x:lane,y:low},{x:lost.x-56,y:low+8},{x:lost.x-24,y:low})
   }else{
    const y=s.timeline?(h.bottom+s.timeline.getBoundingClientRect().top)*.5:lost.y+9
    route(null,{x:lost.x-(mobile?24:46),y})
   }
  }else if(mobile){
   // Round the left edge of the W before turning back into the gap.
   const margin=h.left*.52,mid=h.top+h.height*.52
   bendTo({x:margin,y:pos.y},{x:margin,y:h.top},{x:margin,y:mid})
   bendTo({x:margin,y:h.bottom+27},{x:margin,y:aim.y},aim)
  }else bendTo({x:rest.x-38,y:rest.y+82},{x:aim.x+12,y:aim.y-64},aim)
 }
 // The grip releases before the return. Feed the trailing loop through
 // the same corridor the leading turn traced, even on a small phone.
 if(s.helping&&t>2.34&&!s.bank){
  s.bank=t
  release()
  const gate=s.perch
  if(following()){
   // The free spring backs away into the white wedge above the tray.
   // Keep the lead below the caption and let the trailing turn clear it.
   const safe={x:b.left+b.width*.14,y:b.top+b.height*.218}
   bendTo({x:pos.x-18,y:pos.y-18},{x:safe.x+22,y:safe.y+3},safe)
  }else if(mobile){
   const rim=Math.max(10,h.left*.54)
   bendTo({x:pos.x-20,y:pos.y+12},{x:rim+4,y:b.top+12},{x:rim,y:b.top-13})
   bendTo({x:rim,y:h.bottom},{x:rim,y:gate.y},gate)
  }else{
   bendTo({x:pos.x-30,y:pos.y-75},{x:gate.x+124,y:gate.y-11},gate)
  }
 }
 const u=s.bank?(t-s.bank)/.57:s.dropped?(exit-dive)/(mobile?.85:.65):(t-anticipation)/s.climb
 if(path.length){
  advancePath(u)
  // Printing follows wall time. Keep the wake in step with the lead
  // if several animation frames went by between spring updates.
  if(network||s.essay)winding=Math.max(winding,.94*ease((s.dropped?exit-dive:t-anticipation)/.36))
 }
 // Folding into a narrow perch changes the resting radius, never the
 // speed of the tip or the spacing of the wake it leaves for the tail.
 // Leave room for the back turn above the timeline until the dot is seated.
 const repair=s.essay?Math.min(normal,mobile?35:57):normal
 const fit=s.bank&&!following()?size+(Math.min(size,26)-size)*ease(u):s.dropped?size+(repair-size)*ease(u)
                    :s.extent+(size-s.extent)*ease((ease(u)-.44)/.54)
 extent+=(fit-extent)*(1-Math.exp(-dt*11))
 // Let the loop coast around the last bend. Reconcile its length only
 // as the normal spring unwinds, so tightening can't yank the tail up.
 if(!path.length)s.stride+=(extent-s.stride)*(1-Math.exp(-dt*3*(1-winding)))
 if(t>.06&&!s.alert){s.alert=true;ripple(.55);react('listen')}
 const definition={x:point.x+part(1.76,2.24)*Math.min(260,pageW-point.x-20),y:point.y}
 const essays={x:s.edge.left+42+part(.9,1.56)*116,y:s.edge.top+122+part(1.16,1.54)*170}
 const reading={x:mobile?essays.x:point.x,y:s.edge.top+part(2.09,2.6)*150}
 const next=s.underName?{x:s.underName.right,y:s.nav.bottom}:lost
 const watch=mix(mix(title,essays,part(.8,1.02)),definition,part(1.54,1.76))
 const scanning=s.essay?mix(mix(title,point,part(.86,1.25)),
  {x:s.edge.left+s.edge.width*(.5-.35*cos((t-1.55)*8)),y:s.edge.top+part(1.4,2.6)*130},part(1.33,1.64)):
  mix(watch,reading,part(2.1,2.31))
 let look=mix(scanning,next,beat(-.38,-.15))
 if(network){
  // Follow the plane tipping back, then the travelling front of peaks.
  // He is a spectator, leaving every sampled height untouched.
  const at=(x,y)=>({x:b.left+b.width*x,y:b.top+b.height*y})
  look=mix(point,at(.68,.25),part(.24,1.18))
  look=mix(look,at(.34,.74),part(1.25,2.21))
  if(!s.sawPeak&&t>1.64){s.sawPeak=true;react('listen');ripple(.30)}
  if(s.underName)look=mix(look,next,beat(-.18,0))
 }
 if(s.bench){
  // His gaze tracks the sliding controls, then the little flag at the summit.
  const at=(x,y)=>({x:b.left+b.width*x,y:b.top+b.height*y})
  look=mix(title,at(.17,.7),part(.62,1.06))
  look=mix(look,at(.8,.32),part(1.1,1.41))
  look=mix(look,at(.42,.12),part(1.48,1.93))
  if(s.helping&&s.pin){
   const pull=part(1.31,1.69)*(1-part(2.12,2.36))
   look=mix(look,s.pin,part(1.03,1.32))
   reach(a,s.pin,pull)
   if(t>=1.68&&!s.taut){s.taut=true;ripple(.38,a.tip)}
   if(s.bank&&!following())look=mix(look,s.perch,part(2.22,2.57))
  }
  if(s.underName)look=mix(look,next,beat(-.22,0))
 }
 if(!s.bench&&s.reading&&exit<-.14){
  const line=s.reading(t*1000)
  if(line)look=line
 }
 const lift=beat(.83,1.17)
 const held=arch(lost,point,lift,mobile?6:-20,-10)
 a.look=lookAt=mix(look,held,beat(.70,.87))
 const x=a.look.x-pos.x,y=a.look.y-pos.y,d=Math.max(60,hypot(x,y))
 gaze.x+=(x/d*.43-gaze.x)*(1-Math.exp(-dt*11))
 gaze.y+=(y/d*.43-gaze.y)*(1-Math.exp(-dt*11))
 pulse+=(.53*alert+.28*brace+.4*settle-pulse)*(1-Math.exp(-dt*16))
 if(!loose)return
 // One unseated sort. Carry it back by its edge and release the original ink.
 if(exit<1.18){
  loose.style.opacity=String(part(1.43,1.62))
  loose.style.transform='translate('+(held.x-b.width/2)+'px,'+(held.y-b.height/2)+'px) rotate('+(-29*(1-lift))+'deg)'
 }else if(!s.fixed){
  s.fixed=true;loose.remove();numeral.style.removeProperty('opacity')
 }
 const contact={x:held.x-b.width*.52,y:held.y+b.height*.23}
 reach(a,contact,beat(.54,.79)*(1-beat(1.19,1.48)))
 if(exit>1.55)endPress()
}

// On the back of the graph the same spring sits for a portrait.
function sitForPortrait(){
 let poseAt=-Infinity,aim=null,seen=-Infinity
 opened=true;birth=peek=1
 function resize(keepSpring=false){
  if(!sitting)return
  pageW=portrait.clientWidth;pageH=portrait.clientHeight
  ratio=Math.min(2.5,devicePixelRatio*1.35)
  canvas.width=Math.round(pageW*ratio);canvas.height=Math.round(pageH*ratio)
  extent=Math.min(pageW*.43,pageH*.44)
  pos=opening={x:pageW/2,y:pageH/2}
  outline={distance:(x,y)=>Math.min(x,y,pageW-x,pageH-y)}
  if(keepSpring!==true)body.length=0
  pupils.length=0;attention.index=-1
  peekAim=pos;release();colors();render()
 }
 function look(e){
  if(!sitting||paused||!e.isPrimary)return
  const r=portrait.getBoundingClientRect()
  aim={x:e.clientX-r.left,y:e.clientY-r.top};seen=clock
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)portraitLook=clock
 }
 function draw(now){
  const dt=clamp((now-last)/1000,0,1/30);last=now;clock+=dt;idle=clock
  const age=clock-poseAt
  posing=ease(age/.8)*(1-ease((age-2.35)/1.15))
  if(age>3.5&&poseAt!==-Infinity){
   poseAt=-Infinity;document.body.classList.remove('posing')
  }
  peekAim=clock-seen<2.6?aim:{x:pos.x+extent*.6*sin(clock*.8),y:pos.y+extent*.4*cos(clock*.63)}
  const dx=peekAim.x-pos.x,dy=peekAim.y-pos.y
  const lean=(1-posing)*.55/Math.max(extent,hypot(dx,dy))
  gaze.x+=(dx*lean-gaze.x)*(1-Math.exp(-dt*5))
  gaze.y+=(dy*lean-gaze.y)*(1-Math.exp(-dt*5))
  pulse*=Math.exp(-dt*4)
  pet.step(dt*(.72-.63*posing))
  const steps=Math.max(1,Math.round(dt*120))
  for(let i=0;i<steps;i++)simulate(dt/steps)
  render();frame=requestAnimationFrame(draw)
 }
 function playback(){
  cancelAnimationFrame(frame)
  motion.setAttribute('aria-pressed',paused)
  motion.textContent=paused?'Resume motion':'Pause motion'
  syncCage()
  if(paused||document.hidden){
   document.body.classList.remove('posing')
   return
  }
  last=performance.now();frame=requestAnimationFrame(sitting?draw:loop)
 }
 // The portrait is his oversized home on this sheet. The header control
 // still operates the same spring and the portrait still responds to taps.
 seatPortrait=()=>{
  const landed=!!docking
  if(landed)shiftSpring(portrait.clientWidth/2-docking.goal.x,portrait.clientHeight/2-docking.goal.y)
  docking=null;playing=parked=false;sitting=true;peek=1
  poseAt=seen=portraitLook=-Infinity;posing=0
  canvas.removeAttribute('style');canvas.removeAttribute('id')
  portrait.append(canvas)
  resize(landed);playback()
 }
 portrait.onclick=()=>{
  if(!sitting){if(!docking)homeward();return}
  if(paused){
   posing=posing<.5?1:0;poseAt=posing?clock-1:-Infinity;resize()
   return
  }
  if(clock-poseAt<3.5)return
  poseAt=clock;pulse=.87;pet.pat();ripple();react('happy')
  document.body.classList.add('posing')
 }
 sky.onclick=()=>{sky.setAttribute('aria-pressed',document.body.classList.toggle('night'));colors();render()}
 motion.onclick=()=>{paused=!paused;remember(pauseKey,paused);playback()}
 quiet.onchange=()=>{paused=quiet.matches||saved(pauseKey);playback()}
 document.addEventListener('pointermove',look,{passive:true})
 document.addEventListener('pointerdown',look,{passive:true})
 document.addEventListener('visibilitychange',playback)
 new ResizeObserver(resize).observe(portrait)
 resize();playback()
}
if(home)motion.onclick=()=>{paused=!paused;remember(pauseKey,paused);playback()};
quiet.onchange=()=>{paused=quiet.matches||saved(pauseKey);if(home)playback(true);else if(paused)hideVisitor();else appear();syncMark()};
// Touch is a gaze target even before release. Let the browser own vertical swipes.
let finger=null,ignoreClickUntil=0
function traceFinger(e){
 const f=finger
 if(!f||e.pointerId!==f.id||paused||scrolling||docking)return
 const point=guestPoint(e)
 if(dist(f.origin,point)>8)f.dragged=true
 if(!playing){
  cursor=peekAim=point;peekAt=clamp(peekAt,clock-.86,clock-.36)
  return
 }
 if(errand||!f.dragged)return
 pointer=point;notice();attentive=.83
 if(!pet.shy&&clock-f.at>.28&&dist(f.last,point)>20){
  visit(null,point,false);anticipation=0;pace=.56
  f.last=point;f.at=clock
 }
}
function liftFinger(e){
 if(finger?.id!==e.pointerId)return
 if(finger.graph&&finger.dragged)ignoreClickUntil=performance.now()+420
 if(e.type==='pointercancel')pointer=null
 cursor=null;finger=null
}
document.addEventListener('pointerup',liftFinger,{passive:true})
document.addEventListener('pointercancel',liftFinger,{passive:true})
graph?.addEventListener('click',e=>{
 if(e.detail&&e.pointerType!=='mouse'&&performance.now()<ignoreClickUntil){e.stopImmediatePropagation();e.preventDefault()}
},true)
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'){traceFinger(e);return}
 if(!demo&&playing&&errand&&e.target.closest('a')&&!e.target.closest('a').contains(errand.el)&&errand.stage==='approach'){tidy();release();repeatAt=clock+3}
 if((home||entering)&&!playing&&!paused)cursor=guestPoint(e);
 if(demo||docking||!playing||paused||scrolling||e.target.closest('footer button,#call'))return;
 if(errand?.stage==='working'){
  errand.viewer=guestPoint(e)
 }
 if(errand)return
 const next=guestPoint(e);
 pet.gesture(next,e.timeStamp);
 if(pointer)pulse=Math.min(1,pulse+dist(next,pointer)*.0016);
 pointer=next;notice()
});
function invite(el,wait){
 if(demo||docking||errand||scrolling)return
 clearTimeout(delay)
 delay=setTimeout(()=>{
  if(hovered!==el||target===el||pet.shy||errand||!playing||!following())return
  const arrow=el.querySelector('[data-loose=arrow]')
  // A deliberately held link can still get its arrow knocked askew.
  if(!arrow||!arrow.offsetWidth||clock<repeatAt){visit(el,null,false);return}
  const b=box(arrow.getBoundingClientRect())
  const aim={x:(b.x+b.r)/2,y:(b.y+b.b)/2},place=beside(aim)
  visit(null,place,true)
  errand={el:arrow,kind:'arrow',aim,place,variant:Math.floor(Math.random()*3),stage:'approach',start:clock,strength:0}
  pointer=null;repeatAt=clock+12
 },wait)

}
function leave(el){
 if(hovered!==el)return;
 hovered=null;clearTimeout(delay);
 if(!watching&&target===el)delay=setTimeout(()=>{if(!hovered&&!watching&&!pet.shy)driftClear()},290)
}
for(const el of links){
 el.addEventListener('pointerenter',e=>{if(playing&&!docking&&e.pointerType!=='touch'&&clock-wake>.2){hovered=el;notice();invite(el,115)}});
 el.addEventListener('pointerleave',()=>leave(el));
 el.addEventListener('focus',()=>{if(playing&&!docking&&el.matches(':focus-visible')){hovered=el;notice();invite(el,60)}});
 el.addEventListener("blur",()=>leave(el))
}
document.addEventListener('pointerdown',e=>{
 if(docking||scrolling||paused||e.target.closest('[data-lemni-secret]'))return
 if(errand?.scene&&(errand.el.contains(e.target)||e.target.closest('a,button,canvas,svg,select,input')||(!demo&&e.pointerType==='touch'))){
  tidy();release()
 }
 const overGraph=graph?.contains(e.target)
 if(!demo&&opened&&(playing||home)&&!returning&&e.pointerType==='touch'&&e.isPrimary&&
  (overGraph||!e.target.closest('a,button,canvas,svg,select,input,label,video,dialog,summary,[role=slider]'))){
  const point=guestPoint(e)
  finger={id:e.pointerId,graph:overGraph,origin:point,last:point,at:clock-.3}
  if(!playing&&home){cursor=peekAim=point;peekAt=clock-.36}
 }
 if(errand?.stage==='working'&&errand.el.contains(e.target)){tidy();release();if(!following())return}
 if(demo||!playing||paused||!opened||e.target.closest('a,button,select,input,video,dialog,summary,[role=slider]'))return;
 // A visitor stirring the orb can draw him into the mesh, even mid-poke.
 if(e.target.matches('.notebook header canvas')&&!scrolling&&!suspended){
  tidy()
  const b=e.target.getBoundingClientRect()
  const aim=guestPoint(e)
  const side=Math.random()<.5?-1:1
  const place={x:clamp(aim.x+side*extent*.52,b.left+22,b.right-22),
   y:clamp(aim.y-extent*.24,b.top+18,b.bottom-18)}
  readyAt=clock+5;curiousAt=0;attentive=1
  clearTimeout(delay);visit(null,place,false)
  return
 }
 if(errand||e.target.closest('svg,canvas,.map,[contenteditable]'))return
 const tap=guestPoint(e);
 if(body.some(p=>dist(p,tap)<base*.94)&&!pet.shy){pet.pat();react('happy');ripple(.64)}
 else if(!pet.shy)react('listen')
 pointer=tap;notice();attentive=1;
 if(e.pointerType==='touch'&&!pet.shy)visit(null,tap,false)
});
document.documentElement.addEventListener('pointerleave',()=>{cursor=null;pointer=null;if(hovered)leave(hovered)});
if(portrait){
 sitForPortrait()
 window.addEventListener('scroll',pageMoved,{passive:true})
 window.addEventListener('resize',refreshVisitor)
}else if(home){
sky.onclick=()=>{sky.setAttribute('aria-pressed',document.body.classList.toggle('night'));colors();syncMark();render()};
document.fonts.ready.then(()=>{outline=inkMap(pageW,pageH,seed)});
window.addEventListener('resize',()=>{if(pageW!==document.documentElement.clientWidth||pageH!==document.body.offsetHeight){const prior=wake;measure();wake=prior}});
window.addEventListener('scroll',pageMoved,{passive:true});
playback(true)
}else{
 const dirty=el=>{const f=figures.get(el);if(f)f.dirty=true}
 const marks=new MutationObserver(records=>{
  for(const {target} of records)dirty(target.closest('svg'))
 })
 for(const svg of document.querySelectorAll('svg'))
  marks.observe(svg,{attributes:true,childList:true,subtree:true})
 document.addEventListener('lemni-terrain',e=>dirty(e.target))
 document.addEventListener('animationend',e=>{if(e.target.matches('.timeline line'))dirty(e.target.ownerSVGElement)})
 const observer=new MutationObserver(checkActivity)
 for(const el of document.querySelectorAll('dialog,figure'))observer.observe(el,{attributes:true,attributeFilter:['open','class']})
 document.addEventListener('visibilitychange',checkActivity)
 window.addEventListener('resize',refreshVisitor)
 window.addEventListener('scroll',pageMoved,{passive:true})
 document.addEventListener('toggle',refreshVisitor,true)
 document.fonts.ready.then(refreshVisitor)
 new ResizeObserver(refreshVisitor).observe(document.body)
 checkActivity()
 if(!suspended&&!press)appear()
}
window.addEventListener('pagehide',()=>{
 tidy()
 if(!home&&!portrait)hideVisitor()
})
window.addEventListener('pageshow',event=>{
 if(!event.persisted)return
 paused=quiet.matches||saved(pauseKey)
 if(portrait){
  if(!sitting&&!following())homeward()
  syncCage();return
 }
 if(home){
  if(playing!==following()||paused){
   opened=true;birth=1;playing=following()&&!paused;returning=false
   pos=opening;body.length=0;pet.reset();release();idle=clock;restorePeriod();controls();render()
  }
  playback()
 }else{
  suspended=document.hidden||!!document.querySelector('dialog[open],figure.wide')
  if(!suspended&&!press)appear()
 }
})
// Uncurl in an adjacent opening, instead of expanding on the last word.
function driftClear(){
 if(paused||!opened)return;
 let best=pos,score=free(pos);
 for(let i=0;i<24;i++)for(const r of [60,120,180,240,300]){
  const n={x:pos.x+r*cos(i*tau/24),y:pos.y+r*sin(i*tau/24)};
  if(n.x<0||n.y<0||n.x>pageW||n.y>pageH)continue;
  const value=Math.min(extent,free(n))-.19*r;
  if(value>score){best=n;score=value}
 }
 if(best===pos)release();else visit(null,best,false)
}

})()
