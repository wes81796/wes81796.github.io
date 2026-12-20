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
     if(edge.y<scrollY+innerHeight&&edge.y>scrollY&&score>cover){cover=score;retreat=edge}
    }
   }
   clearTimeout(delay);curiousAt=0;visit(null,retreat,false);
   if(streak>=2&&trust<.55){until=clock+1.42;cooldown=clock+2.7}
  }
 }
 function reset(){
  speed=runUp=approach=drowsy=settling=streak=0;
  refuge=false;playUntil=startledUntil=0;retreat=null;
  lastLead=lastScare=-10;nextBlink=clock+3;playAgain=clock+1
 }
 function step(dt){
  const still=clock-idle,alarmed=clock<startledUntil;
  if(clock>=nextBlink){blinkAt=clock;nextBlink=clock+2.8+Math.random()*4.7}
  speed*=Math.exp(-dt*5);
  if(still>30&&!refuge){
   refuge=true;
   let best=-Infinity,spot=pos;
   for(let i=0;i<65;i++){
    const p={x:pageW*(.09+.82*Math.random()),y:scrollY+Math.min(innerHeight,pageH-scrollY)*(.12+.76*Math.random())};
    const value=free(p)-.09*dist(p,pos);
    if(value>best){best=value;spot=p}
   }
   visit(null,spot,true)
  }
  if(still<1)refuge=false;
  drowsy+=((still>32&&!path.length?1:0)-drowsy)*(1-Math.exp(-dt*(still>32?.95:4)));
  settling+=((still>12&&still<30&&!path.length?1:0)-settling)*(1-Math.exp(-dt*.95));
  shapeTime+=dt*(1-.88*drowsy+.27*attentive);
  if(pointer&&still<2.1&&!alarmed&&clock-lastScare>1.5&&!watching){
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
  const engaged=pointer&&!hovered&&!watching&&!alarmed&&still<2.5&&dist(pos,pointer)<300;
  approach+=((engaged?.45+.55*trust:0)-approach)*(1-Math.exp(-dt*4));
 }
 function noseOffset(nose){
  if(!pointer||approach<.01)return;
  const angle=bearing;
  const play=ease((playUntil-clock)*2)*ease((clock-playUntil+2.6)*2);
  const orbit=angle+play*2.7*sin((clock-playUntil+2.6)*2.5);
  const radius=132-94*trust+play*26;
  const dx=pointer.x+radius*cos(orbit)-nose.x,dy=pointer.y+radius*sin(orbit)-nose.y;
  const amount=approach*Math.min(1,150/Math.max(1,hypot(dx,dy)));
  nose.x+=dx*amount;nose.y+=dy*amount
 }
 return {gesture,step,reset,noseOffset,pat(){if(clock-lastTouch>.85){lastTouch=clock;learn(.055)}},
  get trust(){return trust},get sleep(){return drowsy},get time(){return shapeTime},
  get still(){return refuge},get playing(){return clock<playUntil&&approach>.1},
  get shy(){return clock<startledUntil},get curious(){return approach},
  get morph(){return settling},get blink(){return 1-ease(1-Math.abs(clock-blinkAt-.09)/.09)}
 }
}
