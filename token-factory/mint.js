;(function(){
  'use strict'
  const T=window.THREE
  const $=id=>document.getElementById(id)
  const canvas=$('drawing'), form=$('composer')
  const input=$('prompt')
  // Prevent a native form navigation from clearing a prompt during a failed load.
  form.onsubmit=event=>event.preventDefault()
  if(typeof validatePrompt!=='function'||typeof DreamBPE==='undefined'||typeof planRun!=='function'){
    $('notice').textContent='The tokenizer couldn’t load. Refresh the page to try again.'
    return
  }
  input.addEventListener('input',validatePrompt)
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
      e.preventDefault()
      if(validatePrompt())form.requestSubmit()
    }
  })
  $('sample').onclick=()=>{input.value=$('sample').dataset.prompt;validatePrompt();input.focus();input.select()}
  let renderer
  try{
    renderer=new T.WebGLRenderer({canvas,stencil:true,antialias:true,alpha:true,powerPreference:'low-power'})
    startFactory(T,renderer,$,input)
  }catch(error){
    // The token ledger works even if WebGL or a machine part failed to load.
    console.error('Could not start the 3D tokenizer',error)
    if(renderer){
      renderer.dispose()
      $('noGL').textContent='The 3D machine couldn’t start. You can still inspect your tokens below.'
    }
    document.body.classList.add('paper-only')
    $('noGL').hidden=false
    form.onsubmit=event=>{
      event.preventDefault()
      if(!validatePrompt())return
      const plan=planRun(input.value)
      $('entry').hidden=true
      document.body.dataset.mode='line'
      document.querySelector('main').inert=false
      $('sequence').replaceChildren()
      $('entries').replaceChildren()
      printRun(plan)
      $('record').open=true
      $('record').scrollTop=0
      $('record-title').focus({preventScroll:true})
    }
    $('replay').onclick=()=>{
      document.body.dataset.mode='compose'
      document.querySelector('main').inert=true
      $('entry').hidden=false
      $('record').open=false
      input.focus();input.select()
    }
    validatePrompt()
  }
})()

function startFactory(T,renderer,$,input){
  'use strict'
  const canvas=renderer.domElement, stage=$('stage'), hud=$('labels'), leaders=$('leaders')
  const K=inkKit(T)
  const {C,group,clamp,travel}=K
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-12,12,5,-5,.1,135)
  const line=group(scene), assembler=[]
  const belt=buildConveyor(K,line)
  const main=document.querySelector('main'),body=document.body
  let mode='compose',clock=0,bounds=null
  let run,flow,opening,tongue,feed,pieces,openingLength,duration,sentence=[]
  const mix=(a,b,t)=>a+(b-a)*t
  const stations=[
    {x:plant.knife,y:4.46,z:-1.48,name:'Group cutter',small:'Cutter',builder:buildCutter,aim:[-2.1,2.83,-.05]},
    {x:plant.drum,y:2.83,z:-1.59,name:'Byte rollers',small:'Rollers',builder:buildRollers,aim:[-.02,1.24,.12]},
    {x:plant.jaws,y:2.91,z:-.1,name:'Merging arms',small:'Arms',builder:buildMerger,aim:[0,1.12,.17]},
    {x:plant.die,y:4.88,z:1.04,name:'Token press',small:'Press',builder:buildPress,aim:[0,1.71,.31]}
  ]
  const briefs=['Nothing can join across a cut.','One letter can take several tiles.','Which neighbors belong together?','These are the numbers the model sees.']
  const rates=[1,1.5,2,4,8,.25,.5,.75]
  const mobile=matchMedia('(max-width:680px)'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let w=0,h=0,focus=-1,inspect=false
  let active=!reduce.matches,elapsed=0,rate=0,last=0,frame=0,drag=null,selected=-1,visible=true
  // Reserve the high diagonal view for upright phones. In landscape
  // the first and last rollers otherwise run underneath the controls.
  const upright=()=>w<=680&&h>w
  const standard=()=>{
    if(upright()){
      // Use the same angle throughout the pullback, leaving room for the
      // sample question and the label above the press on shorter phones.
      const room=run&&isThreeCoinExample(run)?mix(.68,1,K.smooth(520,800,h)):1
      return {a:mix(-.405,-1.055,K.smooth(1.06,1.82,h/w))*room,e:.764}
    }
    const room=K.smooth(350,575,h)*K.smooth(.26,.59,h/Math.max(1,w))
    return {a:mix(.114,.389,room),e:mix(.389,.512,room)}
  }
  let view={...standard(),pan:0,up:0,zoom:1,dx:0,dy:0},target={...view},blend=0
  let tour=null,guiding=false,startWord=null,bookmark=null,pinned=false
  let looping=false,panning=false,returnToLoop=false
  const repeatButton=$('loop'),panButton=$('pan'),jumpButton=$('jump-work')
  const question=$('coin-question')
  const picker=$('follow-word'),tourButton=$('follow-toggle')
  const sketches=Array.from($('follow-note').querySelectorAll('g'))
  const type=factoryStory(K.smooth)
  const portrait=matchMedia('(max-aspect-ratio:11/10)')
  const projector=new T.Vector3()
  // Screen-space lens shift reserves paper for the typography without
  // moving or scaling the 3D machinery. Match the last intro frame too.
  function composeShot(shot){
    const v={...shot},aspect=w/h
    const nearEnd=K.smooth(plant.die+.2,plant.die+2.65,v.pan)
    if(portrait.matches){
      const base=Math.max(6.87,7.19*aspect)
      v.dx=.014;v.dy=.168
      v.up+=.39*nearEnd
      v.zoom*=base/Math.max(7.51,15.54*aspect)
      // At the handoff look along the bar, past the front bearing.
      const sweep=K.smooth(13.42,14.37,v.pan)*(1-K.smooth(14.37,15.68,v.pan))
      v.a-=.09*(1-nearEnd)+.283*sweep
    }else{
      v.dx=.214;v.dy=.025
      v.zoom*=Math.min(.806,aspect*.551)
      v.a-=(.57-.36*nearEnd)
    }
    const blade=1-K.smooth(plant.knife+.01,plant.knife+2.65,v.pan)
    if(!portrait.matches){
      v.dx+=.037*blade
      v.dy+=.024*blade
      v.zoom*=1-.076*blade
    }else{
      v.dy+=.026*blade
      v.zoom*=.951-.016*blade
    }
    return v
  }
  function project(x,y,z){
    projector.set(x,y,z).project(camera)
    return [(1+projector.x)*w*.5,(1-projector.y)*h*.5]
  }
  function wake(force=false){
    if(!frame&&!document.hidden&&mode!=='compose'&&(visible||force||mode==='opening'))frame=requestAnimationFrame(render)
  }
  function indexButton(i,title){
    const b=document.createElement('button');b.textContent=title;b.onclick=()=>visit(i);$('stations').appendChild(b)
    return b
  }
  const all=indexButton(-1,'All')
  stations.forEach((s,i)=>{
    const g=group(line,s.x,0,0,true)
    g.userData.station=i
    assembler.push(s.builder(K,g))
    // A spring-loaded brass telltale rises when the drive engages.
    const [x,y,z]=[[cutBed.left-plant.knife-.472,cutBed.y-.224+3.241,-1.85],[-1.46,2.12,-1.59],[-1.92,2.26,-2.73],[-.29,4.3,-1.72]][i]
    const {cyl,C}=K
    const beacon=group(g,0,0,0,true)
    cyl(beacon,x,y+.046,z,.141,.123,C.navy,'y')
    cyl(beacon,x,y+.116,z,.132,.041,C.brass,'y')
    const signal=group(beacon,x,y,z,true)
    cyl(signal,0,.077,0,.096,.204,C.rose,'y')
    cyl(signal,0,.154,0,.097,.046,C.paper,'y')
    cyl(signal,0,.212,0,.109,.067,C.gold,'y')
    s.power=(u,lift)=>{signal.position.y=y-.044+u*.166;if(!i)beacon.position.y=lift}
    s.tab=indexButton(i,s.small)
    s.btn=document.createElement('button')
    s.btn.innerHTML='<span>0'+(i+1)+'</span><b>'+s.name+'</b><i>'+s.small+'</i><small id="brief-'+i+'">'+briefs[i]+'</small>'
    s.btn.setAttribute('aria-label',s.name)
    s.btn.setAttribute('aria-describedby','brief-'+i)
    s.btn.setAttribute('aria-controls','story')
    s.btn.onclick=()=>visit(i)
    s.btn.onpointerenter=()=>highlight(i)
    s.btn.onpointerleave=()=>highlight(-1)
    s.btn.onfocus=()=>highlight(i);s.btn.onblur=()=>highlight(-1)
    hud.appendChild(s.btn)
    const svg=document.createElementNS('http://www.w3.org/2000/svg','g')
    svg.innerHTML='<path/><circle r="3.5"/>'
    leaders.appendChild(svg);s.guide=svg
  })
  const display=buildRailDisplay(K,line)
  // The trolley parks at its last stop while the user leaves to orbit
  // the model. Free camera rotations cannot twist the articulated arm.
  let railView=null,restoreLabel=null
  K.bake(line)
  // Very soft pools of ink below the cast feet, plus a directional shadow
  // projected from the four moving stations into the paper.
  const floor=new T.Group()
  scene.add(floor)
  function shade(x,z,width,depth,opacity){
    const surf=document.createElement('canvas');surf.width=surf.height=128
    const ctx=surf.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'rgba(35,47,55,1)');grad.addColorStop(.53,'rgba(35,47,55,.6)');grad.addColorStop(1,'rgba(35,47,55,0)')
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
    const q=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map:new T.CanvasTexture(surf),opacity,transparent:true,depthWrite:false}))
    q.rotation.x=-Math.PI/2;q.position.set(x,-1.948,z);q.renderOrder=-3;floor.add(q)
  }
  shade(5.5,-.17,48.2,6,.15)
  for(const x of [plant.knife-5.35,plant.knife-2.70,plant.knife-.2,1.5,3.4,21.45,25.3])for(const z of [-.85,.85])shade(x+.08,z,1.87,1.1,.35)
  for(const x of [11.385,13.915])for(const z of [-1.25,1.25])shade(x+.08,z,1.57,1.1,.35)
  for(const s of stations)shade(s.x,-1.54,4.6,1.7,.26)
  shade(trayX,0,2.72,2.57,.28)
  const shadowMat=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,stencilWrite:true,stencilRef:1,
    uniforms:{appear:{value:1}},
    stencilFunc:T.NotEqualStencilFunc,stencilZPass:T.ReplaceStencilOp,
    vertexShader:'void main(){vec4 p=modelMatrix*vec4(position,1.); p.xz+=vec2(.34,-.28)*(p.y+1.95); p.y=-1.956; gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'uniform float appear; void main(){gl_FragColor=vec4(.07,.12,.16,.095*appear);}'
  })
  const stencil=renderer.getContext().getContextAttributes().stencil
  const pickTargets=[]
  function register(root,interactive){
    const cast=[]
    root.traverse(m=>{if(m.userData.surface)cast.push(m)})
    if(interactive)pickTargets.push(...cast)
    if(stencil)for(const mesh of cast){
      let p=mesh
      while(p&&!p.userData.lower)p=p.parent
      if(p)continue
      const s=new T.Mesh(mesh.geometry,shadowMat)
      s.renderOrder=-2
      mesh.parent.add(s)
    }
  }
  register(line,true)
  const baseTargets=pickTargets.length
  function clearRun(){
    if(!run)return
    // Lighting shaders and the machine persist. Paper, text maps and
    // moving pieces belong only to the active prompt.
    pickTargets.length=baseTargets
    const resources=new Set()
    for(const root of [tongue,feed]){
      scene.remove(root)
      root.traverse(m=>{
        if(m.geometry)resources.add(m.geometry)
        if(m.material&&m.material!==shadowMat){
          resources.add(m.material)
          if(m.material.map)resources.add(m.material.map)
        }
      })
    }
    resources.forEach(resource=>resource.dispose())
    setGuide(false)
    type.reset()
    tour=bookmark=null
    tourButton.hidden=true
    picker.replaceChildren()
    run=flow=opening=tongue=feed=pieces=null
    sentence=[]
    $('sequence').replaceChildren()
    $('entries').replaceChildren()
  }
  function prepareRun(plan){
    clearRun()
    run=plan
    flow=freeLine(plan)
    duration=plan.duration
    $('time').max=duration
    $('time').parentElement.style.setProperty('--strokes',Math.min(28,plan.tokens.length+plan.stages.length))
    tongue=group(scene,0,0,0,true)
    feed=group(scene,0,0,0,true)
    const paper=inkKit(T,K.scale)
    pieces=buildPieces(paper,feed,plan,flow)
    opening=buildOpening(paper,tongue,feed,plan.groups)
    openingLength=opening.duration
    paper.bake(tongue)
    paper.bake(feed)
    register(tongue,false)
    register(feed,true)
    sentence=printRun(plan,seek,showStage,follow)
    $('token-count').textContent=plan.tokens.length+(plan.tokens.length===1?' token':' tokens')
    tour=followLine(plan,K.smooth)
    startWord=null
    run.groups.forEach((g,i)=>{
      const opt=new Option((i+1)+' · '+g.word,String(i))
      picker.add(opt)
    })
  }
  function tourAction(){
    const done=guiding&&elapsed>=duration
    const name=done?(w<=680?'Explore':'Explore on loop'):guiding?'Full line':bookmark?'Resume tour':'Take the tour'
    if(tourButton.textContent!==name)tourButton.textContent=name
    tourButton.dataset.action=done?'explore':guiding?'out':'in'
    tourButton.title=done?'Repeat this prompt with a free camera':guiding?'Explore the whole machine':bookmark?'Follow the current operation':'Follow your prompt from the first cut'
  }
  function setDuration(){
    duration=guiding?run.duration:looping?flow.period:flow.duration
    $('time').max=duration
    $('time').setAttribute('aria-label',looping?'Position in the current feed':'Position in prompt')
  }
  // Only the paper counter wraps. A new strip inherits the actual
  // availability of the rollers, wrists, pusher and die from the last.
  function advanceLine(ms){
    elapsed=ms
    while(looping&&elapsed>=flow.period){
      elapsed-=flow.period
      flow.next()
      setDuration()
    }
  }
  function setLoop(on){
    const done=elapsed>=duration&&!looping
    looping=on
    if(flow&&!guiding){
      if(done&&on){
        flow.restart(true)
        elapsed=0
      }
      setDuration()
      if(on)advanceLine(elapsed)
    }
    repeatButton.setAttribute('aria-pressed',String(on))
    repeatButton.querySelector('span').textContent=on?'Looping':'Loop prompt'
    repeatButton.title=on?'Stop after this run':'Explore this prompt on repeat'
    if(!on)jumpButton.hidden=true
  }
  function setPan(on){
    panning=on
    body.classList.toggle('panning',on)
    panButton.setAttribute('aria-pressed',String(on))
    panButton.title=on?'Return to turning the camera':'Drag to pan instead of turning'
    $('camera-hint').textContent=on?'Drag to pan · Scroll to zoom':'Drag to turn · Scroll to zoom'
  }
  repeatButton.onclick=()=>{
    setLoop(!looping)
    if(!active)play(looping&&!reduce.matches)
    wake()
  }
  panButton.onclick=()=>setPan(!panning)
  function setGuide(on){
    unpin()
    if(on&&!guiding)returnToLoop=looping
    if(on){setLoop(false);setPan(false)}
    guiding=on
    if(run)setDuration()
    body.classList.toggle('guiding',on)
    body.classList.toggle('on-rail',on)
    $('story').hidden=$('follow-picker').hidden=$('follow-note').hidden=!on
    if(!on){
      type.reset()
      body.style.removeProperty('--rim')
    }
    tourAction()
    $('wide').hidden=on||focus<0
  }
  function follow(i,scroll=false){
    startWord=i
    const task=run.jobs[i]
    // Picking the leading group of a new length includes its feed motion.
    bookmark=null
    setGuide(true)
    elapsed=task.cut.work
    tourAction()
    direct(run.frameAt(elapsed))
    play(!reduce.matches)
    last=0
    wake(true)
    if(scroll){
      stage.scrollIntoView({block:'center',behavior:'instant'})
      canvas.focus({preventScroll:true})
    }
  }
  function detach(){
    unpin()
    if(!guiding)return
    const done=elapsed>=duration
    const state=run.forGuide(run.frameAt(elapsed),startWord)
    bookmark=true
    flow.restart()
    setGuide(false)
    elapsed=done?flow.duration:translate(state,flow)
    if(!done&&returnToLoop)setLoop(true)
    // Start orbiting exactly where the tour left off.
    Object.assign(target,view)
    wake(true)
  }
  // Preserve the operation being watched, not a percentage of the much
  // longer tour. Other machines can now be working at the same time.
  function translate(f,to){
    const j=to.jobs[f.j.number]
    const step=[j.cut,j.roll,j.arm,to.stamps[f.index]][f.station]
    if(f.time<0)return step.work+Math.max(f.time,-step.receive)
    if(f.station===0){
      const since=f.time-f.step.lead
      return Math.min(step.ready,Math.max(step.work,step.work+step.lead+since))
    }
    if(f.station===2&&f.time>=f.step.action){
      // The jig can finish before the dock frees up. Match the actual
      // handoff, independent of how long either clock spent waiting.
      const unload=Math.max(0,f.ms-f.step.ready)
      return Math.min(step.loaded,step.ready+unload)
    }
    return Math.min(step.end,step.work+f.time)
  }
  picker.onchange=()=>follow(Number(picker.value))
  tourButton.onclick=()=>{
    if(guiding){
      const done=elapsed>=duration
      select(-1)
      if(done){
        setLoop(true)
        play(!reduce.matches)
      }
      return
    }
    if(!bookmark){follow(0);startWord=null;return}
    const state=flow.frameAt(elapsed)
    const visible=state.lanes[focus]
    const watched=visible?.busy?visible:state
    const resume=elapsed>=duration&&!looping?run.duration:translate(watched,run)
    startWord=watched.j.number
    setGuide(true)
    elapsed=resume
    tourAction()
    direct(run.frameAt(elapsed))
    last=0
    controls()
    wake(true)
  }
  function direct(state){
    state=run.forGuide(state,startWord)
    const shot=tour.at(startWord,elapsed,state,reduce.matches)
    if(focus!==shot.station||inspect)
      markFocus(shot.station,false)
    Object.assign(target,composeShot(shot.view))
    if(park>=.999)railView=composeShot(shot.view)
    target.a+=Math.round((view.a-target.a)/(2*Math.PI))*2*Math.PI
    if(picker.selectedIndex!==shot.group)picker.selectedIndex=shot.group
    const label=run.groups[shot.group].word
    if($('follow-label').textContent!==label)$('follow-label').textContent=label
    const note=$('follow-note')
    if(note.dataset.sketch!==shot.sketch){
      note.dataset.sketch=shot.sketch
      for(const el of sketches)el.classList.toggle('show',el.dataset.sketch===shot.sketch)
    }
    type.update(run,shot,state,elapsed,reduce.matches)
    if($('live-note').textContent!==shot.line)$('live-note').textContent=shot.line
    if($('live-note').hidden)$('live-note').hidden=false
    return shot.token
  }
  function showStage(stageIndex,group,step){
    detach()
    flow.restart()
    setDuration()
    advanceLine(stageIndex===2?flow.joinAt(group,step):stageIndex===1?flow.byteAt(group,step):flow.cutTime(group,step))
    select(stageIndex)
    play(false)
    stage.scrollIntoView({block:'center',behavior:'instant'})
  }
  function highlight(i){
    canvas.classList.toggle('hot',i>=0)
    stations.forEach((s,j)=>{s.guide.classList.toggle('lit',j===i);s.btn.classList.toggle('lit',j===i)})
  }
  // A station visit borrows the tour's physical display, but never its
  // clock. The four machines keep working under the same free camera.
  function visit(i){
    select(i)
    if(i<0)return
    pinned=true
    body.classList.add('on-rail','visiting')
    $('story').hidden=$('follow-note').hidden=false
    $('free-learn').hidden=true
    type.introduce(run,i)
    Object.assign(target,composeShot(tour.stationView(i)))
    if(park>=.999)railView={...target}
    target.a+=Math.round((view.a-target.a)/(2*Math.PI))*2*Math.PI
  }
  function unpin(){
    if(!pinned)return
    pinned=false
    body.classList.remove('on-rail','visiting')
    $('story').hidden=$('follow-note').hidden=true
    $('free-learn').hidden=focus<0
    type.reset()
  }
  function select(i,coin=false){
    // The label returns only after the camera has cleared the screen.
    const back=i<0&&focus>=0&&!guiding&&mode==='line'&&
      (document.activeElement===$('wide')||$('story').contains(document.activeElement))
    restoreLabel=back?stations[focus].btn:null
    if(back)canvas.focus({preventScroll:true})
    detach()
    markFocus(i,coin)
    target.dx=target.dy=0
    const framing=standard()
    target.a=inspect?.13:i<0?framing.a:[.235,.24,.135,.30][i]
    target.e=inspect?.45:i<0?framing.e:[.56,.62,.726,.328][i]
    target.a+=Math.round((view.a-target.a)/(2*Math.PI))*2*Math.PI
    target.pan=i<0?0:i===0?cutBed.x:stations[i].x+(i===3?(coin?2.2+ejectTravel:.73):i===1?1.28:i===2?-.258:0)
    target.up=inspect?.785:i<0?0:[1.78,mobile.matches?1.08:.7,.905,1.78][i]
    target.zoom=i===3?(inspect?2.42:1)*pressLens():i===0?(mobile.matches?.743:.91):i===2?(mobile.matches?1.077:1.254):i===1?1.13:1
  }
  function markFocus(i,coin){
    focus=i;inspect=coin
    $('free-learn').hidden=i<0
    jumpButton.hidden=true
    $('wide').hidden=guiding||i<0
    $('fig').textContent=i<0?'Fig. 1':'Fig. 1'+String.fromCharCode(97+i)
    $('caption').textContent=inspect?'Token '+run.tokens[currentToken()].id:i<0?'Choose a machine':stations[i].name
    stations.forEach((s,j)=>{if(i===j)s.tab.setAttribute('aria-current','true');else s.tab.removeAttribute('aria-current')})
    if(i<0)all.setAttribute('aria-current','true');else all.removeAttribute('aria-current')
    highlight(-1)
    if(i>=0&&hud.contains(document.activeElement))$('wide').focus({preventScroll:true})
    // Entries below the machine can select a frame before the scroll
    // back to the stage has reached IntersectionObserver.
    wake(true)
  }
  function resize(){
    const r=stage.getBoundingClientRect()
    const lens=w&&h?pressLens():1
    const oldWide=standard()
    // A change of orientation can move the whole line off screen at
    // high zoom. Keep the selected stretch in view across the reframe.
    const turning=mode==='line'&&!guiding&&!pinned&&!drag&&w&&h&&r.width&&r.height&&
      (w!==r.width||h!==r.height)&&(target.dx||target.dy)
    const before=turning?panBounds(target):null
    w=r.width;h=r.height
    if(mode==='line')tourAction()
    if(mode==='line'&&focus<0&&!drag&&Math.abs(target.a-oldWide.a)<.001&&Math.abs(target.e-oldWide.e)<.001){
      Object.assign(target,standard())
    }
    if(pinned)Object.assign(target,composeShot(tour.stationView(focus)))
    else if(focus===3&&!guiding&&w&&h)target.zoom*=pressLens()/lens
    if(before){
      reframe(target,before)
      if(focus<0&&blend===0)Object.assign(view,target)
    }
    const drawing=mode==='line'?r:canvas.getBoundingClientRect()
    const rw=drawing.width,rh=drawing.height
    bounds={rw,rh,midX:r.left+w*.5,midY:r.top+h*.5}
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2.3,2600/rw))
    renderer.setSize(rw,rh,false)
    if(mode==='opening')opening.measure()
    display.size(w,h,portrait.matches)
    if(guiding||pinned)type.fit()
    if(mode==='compose')validatePrompt()
    wake()
  }
  const railEnd=28.96
  function fitWidth(a,e){
    // Frame the entrance all the way to the far stop of the display rail.
    const span=railEnd-opening.left
    const x=Math.abs(Math.cos(a)),z=Math.abs(Math.sin(a))
    return Math.max(span*x+6.65*z+3.65,
      ((span*z+6.65*x)*Math.sin(e)+7.2*Math.cos(e)+1.5)*w/h)
  }
  function currentToken(){
    return inspect?inspectedIndex:(guiding?run:flow).frameAt(elapsed).index
  }
  function transport(frame){
    const {byteTime,roller}=frame
    const [cut,roll,merge,press]=assembler
    opening.advance(frame)
    cut(frame)
    const rig=pieces(frame)
    roll(0,0,roller&&!roller.special?roller.bytes[Math.floor(byteTime)]:null,byteTime%1,frame.feed,frame.lanes?.[1]??frame.parallel??frame,rig)
    stations[2].head=merge(rig)
    // The crank completes one revolution even while a busy table
    // holds both belts still for a longer cycle.
    press(frame.strike,rig.depth)
    belt(frame,rig.sunk)
    stations.forEach((s,i)=>s.power(frame.power?.[i]??0,frame.bridgeLift||0))
  }
  function openingFrame(t){
    const {smooth}=K
    const {rw,rh,midX,midY}=bounds
    const shot=opening.draw(t,mobile.matches)
    shadowMat.uniforms.appear.value=smooth(.36,1.18,t)
    const end=standard()
    const {reveal}=shot
    const a=mix(shot.a,end.a,reveal),e=mix(shot.e,end.e,reveal)
    const spacing=Math.min(rw/shot.closeWidth,rh/(mobile.matches?5.75:6.56))
    // Ease out from the paper to the same lens and pivot as Full line.
    // Move the cutter across the screen in proportion to the widening
    // field so it stays in view throughout the long diagonal phone turn.
    const start=mix(shot.unit,spacing,shot.zoom),wide=w/fitWidth(a,e)
    const density=start*Math.pow(wide/start,reveal)
    const shift=reveal*wide/density
    const anchorX=mix(mix(shot.sourceX,rw*.5,shot.orient),midX,reveal)
    const anchorY=mix(mix(shot.sourceY,rh*.49,shot.orient),midY,reveal)
    const aim=new T.Vector3(mix(shot.x,(opening.left+railEnd)*.5,shift),mix(shot.y,1.14,shift),-1.75*shift)
    camera.position.set(Math.sin(a)*Math.cos(e)*59,Math.sin(e)*59,Math.cos(a)*Math.cos(e)*59).add(aim)
    camera.lookAt(aim)
    camera.left=-anchorX/density;camera.right=(rw-anchorX)/density
    camera.top=anchorY/density;camera.bottom=(anchorY-rh)/density
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    K.scale.value=clamp(w/1100,.78,1.23)/density
    // Slide the rest of the bench under the raised paper. Moving it
    // in as a single assembly avoids popping a full tabletop into view.
    line.visible=floor.visible=t>.314
    line.position.x=floor.position.x=(6+rw/(2*shot.unit))*(1-smooth(.314,.996,t))
    display.draw(composeShot(tour.firstView),portrait.matches,2800,false,false,1,0,0,null,1-smooth(3.29,4.68,t),shot.bridgeLift)
    transport({...shot,separated:0,slice:0,byteTime:0})
    body.style.setProperty('--intro-copy',1-smooth(.01,.312,t))
    body.style.setProperty('--depress',2*(1-smooth(.036,.156,t))+'px')
    body.style.setProperty('--corner',1-smooth(.063,.236,t))
    body.style.setProperty('--intro-form',1-smooth(.207,.279,t))
    const ui=smooth(openingLength-.272,openingLength,t)
    body.style.setProperty('--arrive',ui)
    body.style.setProperty('--arrive-vis',ui>0?'visible':'hidden')
    $('skip').style.opacity=smooth(.25,.42,t)-smooth(openingLength-.55,openingLength-.347,t)
    renderer.render(scene,camera)
  }
  function resetView(){
    drag=null;touches.clear()
    setLoop(false);setPan(false)
    select(-1)
    Object.assign(view,standard(),{zoom:1,pan:0,up:0,dx:0,dy:0})
    Object.assign(target,view)
    blend=0
    // Show the chosen pace on the existing control. A reduced-motion
    // preference always starts on a paused, standard-speed frame.
    const length=run?.tokens.length??0
    rate=reduce.matches?0:length>=40?2:length>=12?1:0
    $('rate').textContent=rates[rate]+'×'
    last=0;selected=-1
  }
  function finishOpening(){
    if(mode!=='opening')return
    mode=body.dataset.mode='line'
    body.style.removeProperty('--rim')
    $('entry').hidden=true;$('skip').hidden=true;main.inert=false
    opening.settle()
    feed.visible=line.visible=floor.visible=true
    line.position.x=floor.position.x=0
    shadowMat.uniforms.appear.value=1
    resetView();elapsed=0
    railView=composeShot(tour.firstView)
    park=1;readingPose=0
    tourButton.hidden=false
    setGuide(false)
    setLoop(!reduce.matches)
    resize();play(!reduce.matches)
    canvas.focus({preventScroll:true})
    for(const prop of ['--intro-copy','--intro-form','--corner','--depress','--arrive','--arrive-vis'])body.style.removeProperty(prop)
  }
  function send(ev){
    ev.preventDefault()
    if(mode!=='compose'||!validatePrompt())return
    const plan=planRun(input.value)
    input.blur()
    prepareRun(plan)
    body.style.setProperty('--rim',1)
    mode=body.dataset.mode='opening'
    $('entry').inert=true
    $('skip').style.opacity=0;$('skip').hidden=false
    $('skip').focus({preventScroll:true})
    hud.hidden=true;leaders.style.display='none'
    clock=0;last=0;elapsed=0
    resize()
    if(reduce.matches)finishOpening()
    else wake()
  }
  function compose(){
    mode=body.dataset.mode='compose'
    window.scrollTo(0,0)
    $('entry').hidden=false;$('entry').inert=false;main.inert=true
    $('skip').hidden=true
    if(frame){cancelAnimationFrame(frame);frame=0}
    active=false;last=0
    clearRun();resetView();resize()
  }
  function pressLens(){
    return Math.max(6.87,7.19*w/h)/Math.max(6.87,8.54*w/h)
  }
  function position(dt){
    const ease=reduce.matches?1:1-Math.exp(-dt*(drag?26:guiding?11:7.6))
    // Keep the surface under a fingertip, even when rendering at 30 fps.
    // The automatic framing between wide and close still eases separately.
    const motion=drag?.touch&&drag.moved?1:ease
    let moving=false
    for(const key of Object.keys(view)){
      view[key]+=(target[key]-view[key])*motion
      if(Math.abs(view[key]-target[key])<.0003)view[key]=target[key];else moving=true
    }
    const next=focus===-1?0:1
    blend+=(next-blend)*ease
    if(Math.abs(next-blend)>.0005)moving=true;else blend=next
    const {a,e,pan,up,zoom,dx,dy}=view
    const aspect=w/h, ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e)
    const wide=fitWidth(a,e)
    const close=Math.max(6.87,7.19*aspect)
    const dist=mix(wide,close,blend)/zoom
    const center=new T.Vector3((opening.left+railEnd)*.5*(1-blend)+pan,1.14*(1-blend)+up,-1.75*(1-blend))
    camera.position.set(sa*ce*59,se*59,ca*ce*59).add(center);camera.lookAt(center)
    camera.left=-dist*(.5+dx);camera.right=dist*(.5-dx)
    camera.top=dist*(.5+dy)/aspect;camera.bottom=-dist*(.5-dy)/aspect
    if(readingPose)display.inspect(camera,portrait.matches,readingPose)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    K.scale.value=dist/w*clamp(w/1100,.78,1.23)
    const visible=focus<0&&park>.9&&blend<.18&&zoom<1.14&&Math.abs(dx)+Math.abs(dy)<.08&&Math.cos(a-standard().a)>.93&&Math.abs(e-standard().e)<.19
    hud.hidden=!visible;leaders.style.display=visible?'block':'none'
    if(visible){
      $('wide').hidden=true
      drawLabels()
      if(restoreLabel&&document.activeElement===canvas)restoreLabel.focus({preventScroll:true})
      restoreLabel=null
    }
    return moving
  }
  function drawLabels(){
    const phone=upright(),compact=h<=540||w<940
    const xList=phone?[.171,.81,.21,.799]:compact?[.18,.417,.659,.88]:[.24,.462,.672,.874]
    const yList=phone?[.417,.722,.219,.136]:[.201,.201,.201,.201]
    const header=Math.max(h<=500?46:55,question.hidden?0:question.offsetTop+question.offsetHeight+(h<720?0:10))
    const labelTop=phone?header:Math.max(header,h*.201-stations[0].btn.offsetHeight*.5)
    // Each label owns its entire tap target, even where two leaders
    // would meet. Fit them along one datum above a short machine.
    const half=stations.map(s=>s.btn.offsetWidth*.5+4)
    const lefts=xList.map((x,i)=>clamp(w*x,half[i],w-half[i]))
    if(!phone){
      for(let i=2;i>=0;i--)lefts[i]=Math.min(lefts[i],lefts[i+1]-half[i+1]-half[i])
    }
    stations.forEach((s,i)=>{
      const head=s.head
      const [tx,ty]=project((i===0?cutBed.left-.472:s.x)+(head?.x||0),s.y,s.z+(head?.z||0))
      const gap=s.btn.offsetHeight*.5
      const left=lefts[i],top=phone?Math.max(header+gap,h*yList[i]):labelTop+gap
      s.btn.classList.toggle('working',working[i])
      s.guide.classList.toggle('working',working[i])
      s.btn.style.left=left+'px';s.btn.style.top=top+'px'
      const origin=top+(ty>top?gap:-gap),end=ty+(ty>top?-5:5)
      s.guide.children[0].setAttribute('d','M'+left+' '+origin+' V'+(origin+(end-origin)*.34)+' L'+tx+' '+end)
      s.guide.children[1].setAttribute('cx',tx);s.guide.children[1].setAttribute('cy',end)
    })
  }
  function play(value){
    if(value&&looping&&elapsed>=duration)advanceLine(elapsed)
    else if(value&&elapsed>=duration){
      elapsed=0
      if(!guiding){flow.restart();setDuration()}
      if(guiding)startWord=null
    }
    active=value
    controls()
    if(active&&inspect)select(3)
    tourAction()
    const finished=!looping&&elapsed>=duration
    const name=active?'Pause':finished?'Replay run':'Play'
    $('play').classList.toggle('held',!active&&!finished)
    $('play').setAttribute('aria-label',name)
    $('play').title=name
    $('symbol').setAttribute('d',active?'M9 6v12M15 6v12':finished?'M4 10a8 8 0 1 1 .85 6M4 4v6h6':'M7 5l11 7-11 7Z')
    wake()
  }
  let inspectedIndex=0
  function seek(i){
    detach()
    flow.restart()
    setDuration()
    inspectedIndex=mod(i,run.tokens.length)
    advanceLine(flow.coinAt(inspectedIndex))
    play(false)
    select(3,true)
  }
  let readingPose=0,park=1,working=[]
  // A station can be idle for a while on long prompts. Offer a shortcut
  // without jumping the clock just because someone moved the camera.
  let upcoming=null
  function stationCue(state){
    const idle=looping&&focus>=0&&!inspect&&!state.lanes[focus].busy
    jumpButton.hidden=!idle
    if(!idle)return
    $('live-note').hidden=true
    upcoming=state.lanes[focus].stage
    const cue=['Watch the cutter','Watch the rollers','Watch the arms','Watch the press'][focus]+'  →'
    if(jumpButton.textContent!==cue)jumpButton.textContent=cue
  }
  jumpButton.onclick=()=>{
    if(!upcoming||jumpButton.hidden)return
    if(upcoming.start<=flow.pass.start+elapsed){
      flow.next()
      setDuration()
      upcoming=flow.pass.lanes[focus][0]
    }
    advanceLine(upcoming.steps[0].work-flow.pass.start)
    canvas.focus({preventScroll:true})
    play(!reduce.matches)
    last=0
  }
  function render(now){
    frame=0
    const dt=last?clamp((now-last)/1000,.001,.066):.016
    last=now
    if(mode==='compose')return
    if(mode==='opening'){
      clock+=dt*(1+.16*(1-K.smooth(1.46,2.96,clock)))
      if(clock<openingLength){openingFrame(clock);wake();return}
      finishOpening()
    }
    if(active){
      const step=1000*dt*rates[rate]
      if(guiding)elapsed=tour.advance(startWord,elapsed,step)
      else advanceLine(elapsed+step)
      if(elapsed>=duration){elapsed=duration;play(false)}
    }
    const state=(guiding?run:flow).frameAt(elapsed)
    transport(state)
    // The selected machine owns its own readout, even when all four
    // operations are happening on different copies of the same prompt.
    const shown=state.lanes?.[focus]??state
    const current=guiding?direct(state):inspect?inspectedIndex:shown.index
    if(!guiding){
      describeStage(run,shown,focus,inspect,current)
      if(pinned)type.reflect(run,shown)
      stationCue(state)
    }
    if(selected!==current){
      if(inspect)$('caption').textContent='Token '+run.tokens[current].id
      selected=current
      sentence.forEach((b,i)=>{if(selected===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})
      $('rank').textContent=String(current+1).padStart(2,'0')
    }
    const t=elapsed/duration
    $('time').value=Math.round(elapsed)
    $('time').setAttribute('aria-valuetext',Math.round(t*100)+'%, token '+(selected+1)+' of '+run.tokens.length)
    $('time').parentElement.style.setProperty('--value',t*100+'%')
    const shot=type.current
    const monitor=guiding||pinned
    const read=Number(monitor&&$('lesson').open)
    const ease=reduce.matches?1:1-Math.exp(-dt*12)
    readingPose+=(read-readingPose)*ease
    if(Math.abs(read-readingPose)<.001)readingPose=read
    working=stations.map((_,i)=>guiding?i===shot.station:state.lanes[i].busy&&!state.lanes[i].holding)
    const parked=Number(!monitor)
    park=reduce.matches?parked:park+clamp(parked-park,-dt/.67,dt/.95)
    if(Math.abs(park-parked)<.001)park=parked
    const moving=position(dt)
    const track=composeShot(guiding?shot.view:pinned?tour.stationView(focus):tour.firstView)
    const followEase=reduce.matches?1:1-Math.exp(-dt*(guiding?11:8))
    let tracking=false
    if(monitor)for(const key of Object.keys(railView)){
      const delta=track[key]-railView[key]
      if(Math.abs(delta)<.0003||reduce.matches)railView[key]=track[key]
      else {railView[key]+=delta*followEase;tracking=true}
    }
    // The overhead view already shows the finished carriage. It only
    // has to unfold from its parked position when a station is selected.
    const travel=guiding&&!reduce.matches?Math.tanh((track.pan-railView.pan)*2.25):0
    const phase=state.slice%1
    const shock=!guiding||reduce.matches?0:focus===0?K.smooth(.438,.5,phase)-K.smooth(.5,.69,phase):
      focus===3&&state.strike?state.strike.shake*21:0
    display.draw(railView,portrait.matches,2800,
      false,reduce.matches,park,shock,travel,shot)
    if(monitor){
      display.project(camera,w,h)
      if(pinned)$('story').style.opacity=1-K.smooth(.02,.23,park)
      $('story').inert=park>.2
    }
    renderer.render(scene,camera)
    if(moving||tracking||active||drag||readingPose!==read||park!==parked)wake()
  }
  // Only the reading layer owns the pause. Choosing an operation in
  // the ledger hands the clock to its own step or follow action instead.
  let reading=null
  function showDialog(el){
    reading={active}
    play(false)
    el.showModal()
    el.scrollTop=0
    if(el===$('record')&&sentence[selected]){
      const chip=sentence[selected],strip=$('sequence')
      strip.scrollLeft=chip.offsetLeft-(strip.clientWidth-chip.offsetWidth)/2
    }
  }
  function dismiss(el,resume=true){
    const was=reading
    reading=null
    el.close()
    if(el===$('record'))sentence.forEach((chip,i)=>{if(i===selected)chip.setAttribute('aria-current','true');else chip.removeAttribute('aria-current')})
    last=0
    if(resume&&was)play(was.active&&!reduce.matches)
    // A ledger action chooses its own frame and playback state.
    else if(was&&guiding)active=was.active&&!reduce.matches
  }
  function lesson(i){
    if(i<0)return
    if(pinned&&i===type.current?.station){
      const {g,token,byte,frame}=type.current.visit
      explainMachine(run,i,g,token,false,byte,null,frame)
      showDialog($('lesson'))
      return
    }
    const state=(guiding?run:flow).frameAt(elapsed)
    // A second belt can be live at the same time. Explain the motion
    // the visitor actually selected, including a later merge in a group.
    const guide=guiding&&i===type.current?.station?type.current:null
    const frame=state.lanes?.[i]??(state.parallel?.station===i?state.parallel:state)
    const t=run.tokens[selected>=0?selected:0]
    const here=frame.station===i&&(frame.busy??(frame.ms<frame.stage.end))
    const g=guide?run.groups[guide.group]:inspect&&i===3?run.groups[t.group]:here?frame.j.g:run.groups[t.group]
    const coin=guide?run.tokens[guide.token]:inspect&&i===3?t:here&&i===3?frame.step.t:t.group===g.tokens[0].group?t:g.tokens[0]
    const shot=guide||(here&&i<3&&frame.ms>=frame.stage.ready?{summary:true,batch:frame.batch}:null)
    const done=i===3&&!inspect&&(guide?.done||(!looping&&elapsed>=duration))
    explainMachine(run,i,g,coin,done,here?Math.floor(frame.byteTime):0,shot,here?frame:null)
    showDialog($('lesson'))
  }
  $('learn').onclick=$('free-learn').onclick=()=>lesson(focus)
  $('story').addEventListener('click',e=>{
    if((guiding||pinned)&&!e.target.closest('button'))lesson(focus)
  })
  question.onclick=$('ledger-open').onclick=()=>showDialog($('record'))
  for(const id of ['lesson','record']){
    const dialog=$(id)
    $(id+'-close').onclick=()=>dismiss(dialog)
    dialog.oncancel=e=>{e.preventDefault();dismiss(dialog)}
    dialog.addEventListener('click',e=>{
      if(e.target===dialog){
        const box=dialog.getBoundingClientRect()
        if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dismiss(dialog)
      }
      if(id==='record'&&e.target.closest('#entries button,#sequence button'))dismiss(dialog,false)
    },true)
  }
  let quietTimer
  function controls(){
    clearTimeout(quietTimer)
    body.classList.remove('quiet')
    if(active&&guiding)quietTimer=setTimeout(()=>{if(active&&guiding)body.classList.add('quiet')},2200)
  }
  for(const key of ['pointerdown','pointermove','keydown'])document.addEventListener(key,controls,{passive:true})
  const ray=new T.Raycaster(),cursor=new T.Vector2()
  let coinHit=null
  function pick(x,y,radius=0){
    coinHit=null
    const b=canvas.getBoundingClientRect()
    // Each ink dot deliberately sits just clear of the machine's edge.
    // Tapping that dot should work even when the ray misses the metal.
    if(!hud.hidden){
      const i=stations.findIndex(s=>{
        const dot=s.guide.lastElementChild
        return Math.hypot(x-b.left-dot.cx.baseVal.value,y-b.top-dot.cy.baseVal.value)<=Math.max(6,radius)
      })
      if(i>=0)return i
    }
    const surfaces=pickTargets.filter(m=>{
      let parent=m
      while(parent){if(!parent.visible)return false;parent=parent.parent}
      return true
    })
    function cast(dx,dy){
      cursor.set(2*(x+dx-b.left)/w-1,1-2*(y+dy-b.top)/h)
      ray.setFromCamera(cursor,camera)
      return ray.intersectObjects(surfaces,false)[0]
    }
    // Prefer the exact visible surface. Only on a missed tap, sample a
    // small ring around the pointer so a thin moving edge is still usable.
    let hit=cast(0,0)
    if(radius&&!hit){
      for(let i=0;i<8&&!hit;i++){
        const a=i*Math.PI/4
        hit=cast(radius*Math.cos(a),radius*Math.sin(a))
      }
    }
    if(!hit)return -1
    let o=hit.object
    while(o){
      if(o.userData.station!==undefined){coinHit=o.userData.coin;return o.userData.station}
      o=o.parent
    }
    return stations.findIndex(s=>Math.abs(s.x-hit.point.x)<2.2)
  }
  const touches=new Map()
  // Give the moving view to the full-line controls without flying home.
  // The two lenses use different origins and zoom units. Project the
  // line's center through the current lens, including mid-flight frames,
  // so the same part of the machine stays under the visitor's fingers.
  function freeCamera(){
    detach()
    if(focus<0&&!blend)return
    const [x,y]=project((opening.left+railEnd)*.5,1.14,-1.75)
    const zoom=fitWidth(view.a,view.e)/(camera.right-camera.left)
    Object.assign(view,{pan:0,up:0,zoom,dx:x/w-.5,dy:y/h-.5})
    Object.assign(target,view)
    blend=readingPose=0
    restoreLabel=null
    markFocus(-1,false)
    $('wide').hidden=false
  }
  // Limit the camera against the projected conveyor. On a phone the
  // floor runs diagonally, so separate x/y limits leave empty corners.
  function panBounds(v){
    const wide=focus<0
    const aspect=w/h,depth=Math.sin(v.e)
    const unit=v.zoom/(wide?fitWidth(v.a,v.e):Math.max(6.87,7.19*aspect))
    const half=wide?(railEnd-opening.left)*.5-1:0
    const x=unit*Math.cos(v.a),y=unit*aspect*depth*Math.sin(v.a)
    // Full line frames both the belt and the rail behind it. Once
    // zoomed in, pivot about the working surface of the belt itself.
    const weight=wide?K.smooth(1.12,2.3,v.zoom):0
    const bx=weight*unit*1.75*Math.sin(v.a)
    const by=-weight*unit*aspect*(1.75*depth*Math.cos(v.a)+.72*Math.cos(v.e))
    const offset=clamp(((bx-v.dx)*x+(by-v.dy)*y)/(x*x+y*y),-half,half)
    return {cx:bx-offset*x,cy:by-offset*y,x,y,bx,by,offset,aspect,
      padX:.26+unit*(wide?1.35:2.1),
      padY:.22+unit*aspect*(1.62*depth+1.95*Math.cos(v.e))}
  }
  function panTo(x,y){
    const b=panBounds({...target,dx:x,dy:y})
    target.dx=b.cx+clamp(x-b.cx,-b.padX,b.padX)
    target.dy=b.cy+clamp(y-b.cy,-b.padY,b.padY)
  }
  function reframe(base,before){
    const after=panBounds(target)
    const across=Math.min(before.aspect/after.aspect,after.aspect/before.aspect)
    const keep=focus<0?K.smooth(.18,.85,across):1
    panTo(after.bx-before.offset*after.x+(base.dx-before.cx)*keep,
          after.by-before.offset*after.y+(base.dy-before.cy)*keep)
  }
  function orbit(base,a,e){
    const before=panBounds(base)
    target.a=a;target.e=clamp(e,.08,1.39)
    reframe(base,before)
  }
  // Keep the point under the cursor or pinch midpoint fixed during zoom.
  function magnify(base,z,x=0,y=0,moveX=0,moveY=0){
    // A coin close-up can start beyond the usual maximum magnification.
    // Let it zoom back smoothly rather than snapping on first contact.
    const to=clamp(z,.7,Math.max(9,base.zoom))
    const scale=to/base.zoom
    target.zoom=to
    panTo(x+(base.dx-x)*scale+moveX,y+(base.dy-y)*scale+moveY)
  }
  function fingers(){
    const [[x,y],[x2,y2]]=touches.values()
    const b=canvas.getBoundingClientRect()
    return {x:((x+x2)/2-b.left)/w-.5,y:((y+y2)/2-b.top)/h-.5,
      dist:Math.max(2,Math.hypot(x-x2,y-y2))}
  }
  let tap=null,blockTap=false
  function startMove(){
    // Labels and the monitor need normal click targets until the user
    // starts moving. Transfer capture before either overlay folds away.
    if(drag.touch)for(const id of touches.keys()){
      if(!canvas.hasPointerCapture(id))canvas.setPointerCapture(id)
    }
    if(drag.moved)return
    drag.moved=true
    blockTap=drag.touch
    freeCamera()
    if(drag.touch)Object.assign(target,view)
    drag.base={...view}
    highlight(-1)
  }
  stage.addEventListener('pointerdown',e=>{
    const touch=e.pointerType==='touch'
    if(!touches.size)blockTap=false
    if(e.target!==canvas&&!(touch&&e.target.closest('#labels button,#story,#coin-question')))return
    if(mode!=='line'||reading||e.button!==0||touches.size>=2)return
    if(drag?drag.touch!==touch:!e.isPrimary)return
    tap=null
    touches.set(e.pointerId,[e.clientX,e.clientY])
    if(e.target===canvas)canvas.setPointerCapture(e.pointerId)
    if(touches.size===2){
      startMove()
      drag.pinch=fingers()
      drag.base={...target}
    }else{
      drag={x:e.clientX,y:e.clientY,pan:panning||e.shiftKey,moved:false,touch}
    }
    wake()
  })
  let justMoved=0
  stage.addEventListener('pointermove',e=>{
    if(!drag){
      if(e.target===canvas&&!mobile.matches&&e.pointerType!=='touch'&&performance.now()-justMoved>85){
        highlight(pick(e.clientX,e.clientY));justMoved=performance.now()
      }
      return
    }
    if(!touches.has(e.pointerId))return
    touches.set(e.pointerId,[e.clientX,e.clientY])
    if(drag.pinch){
      const {base,pinch}=drag,now=fingers()
      magnify(base,base.zoom*now.dist/pinch.dist,pinch.x,pinch.y,now.x-pinch.x,now.y-pinch.y)
      wake()
      return
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved){
      if(Math.hypot(dx,dy)<(drag.touch?8:5))return
      startMove()
    }
    const {base}=drag
    if(drag.pan)panTo(base.dx+dx/w,base.dy+dy/h)
    else orbit(base,base.a-dx*3.9/w,base.e+dy*2.15/h)
    wake()
  })
  canvas.addEventListener('wheel',e=>{
    if(reading||mode!=='line'||e.metaKey||e.ctrlKey)return
    e.preventDefault()
    freeCamera()
    const b=canvas.getBoundingClientRect()
    const step=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1)
    magnify(target,target.zoom*Math.exp(clamp(-.00165*step,-.48,.48)),(e.clientX-b.left)/w-.5,(e.clientY-b.top)/h-.5)
    wake()
  },{passive:false})
  function finish(e){
    if(!touches.delete(e.pointerId))return
    if(drag&&!drag.moved&&e.type==='pointerup'&&e.target===canvas)
      tap=pick(e.clientX,e.clientY,e.pointerType==='touch'?17:11)
    if(!touches.size)drag=null
    else{
      // Either finger can lift first. Continue from the pinch's exact
      // framing, without treating the remaining contact as a new tap.
      const [[x,y]]=touches.values()
      drag={x,y,base:{...target},moved:true,touch:true,pan:drag.pan}
    }
    wake()
  }
  function cancelGesture(){
    touches.clear()
    drag=tap=null
  }
  stage.addEventListener('pointerup',finish)
  stage.addEventListener('pointercancel',finish)
  canvas.addEventListener('lostpointercapture',finish)
  window.addEventListener('blur',cancelGesture)
  stage.addEventListener('click',e=>{
    if(blockTap&&e.detail&&e.target.closest('#labels button,#story,#coin-question')){
      e.preventDefault()
      e.stopPropagation()
    }
  },true)
  // WebKit dispatches a click after pointerup. Opening a dialog any
  // earlier makes the same tap land on its backdrop and close it.
  canvas.addEventListener('click',()=>{
    const i=tap
    tap=null
    if(i===null||i<0)return
    if(coinHit!=null){
      // A coin in the tray represents a specific occurrence of a token.
      // Highlight that occurrence even when several IDs are identical.
      showDialog($('record'))
      const chip=sentence[coinHit]
      if(chip){
        sentence.forEach(el=>el.removeAttribute('aria-current'))
        chip.setAttribute('aria-current','true')
        chip.focus({preventScroll:true})
        $('sequence').scrollLeft=chip.offsetLeft-( $('sequence').clientWidth-chip.offsetWidth)/2
      }
    }else if(guiding||i===focus)lesson(i)
    else visit(i)
  })
  canvas.onpointerleave=()=>highlight(-1)
  $('time').oninput=e=>{
    elapsed=clamp(Number(e.target.value),0,duration)
    if(inspect)select(3)
    play(false)
  }
  $('play').onclick=()=>play(!active)
  $('rate').onclick=()=>{rate=(rate+1)%rates.length;$('rate').textContent=rates[rate]+'×';wake()}
  $('prev').onclick=()=>seek(selected-1)
  $('next').onclick=()=>seek(selected+1)
  $('wide').onclick=$('home').onclick=()=>select(-1)
  function zoomBy(v){freeCamera();magnify(target,target.zoom*v);wake()}
  $('minus').onclick=()=>zoomBy(1/1.22)
  $('plus').onclick=()=>zoomBy(1.22)
  function fullscreen(active){
    document.body.classList.toggle('immersive',active)
    $('full').setAttribute('aria-label',active?'Exit full screen':'Full screen')
    $('full').title=$('full').getAttribute('aria-label')
    resize()
  }
  $('full').onclick=async()=>{
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(document.body.classList.contains('immersive')){fullscreen(false);return}
    if(document.documentElement.requestFullscreen){
      try{await document.documentElement.requestFullscreen();return}catch{}
    }
    fullscreen(true)
  }
  document.addEventListener('fullscreenchange',()=>fullscreen(!!document.fullscreenElement))
  document.addEventListener('keydown',e=>{
    if(mode!=='line'){
      if(e.key==='Escape'&&mode==='opening'){e.preventDefault();finishOpening()}
      else if(e.key==='Enter'&&mode==='compose'&&e.target===body)send(e)
      return
    }
    if(reading||e.target===picker)return
    if(e.key==='Escape'){
      if(document.body.classList.contains('immersive'))fullscreen(false)
      else select(-1)
    }
    if(hud.contains(e.target)&&['ArrowLeft','ArrowRight'].includes(e.key)){
      const i=stations.findIndex(s=>s.btn===e.target)
      stations[(i+(e.key==='ArrowRight'?1:3))%4].btn.focus({preventScroll:true})
      e.preventDefault()
      return
    }
    if(e.target.matches('input,textarea,button,a')||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.shiftKey&&e.key.startsWith('Arrow')){
      freeCamera()
      panTo(target.dx+(e.key==='ArrowLeft'?.08:e.key==='ArrowRight'?-.08:0),
        target.dy+(e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0))
      e.preventDefault();wake();return
    }
    if(e.key==='ArrowUp'||e.key==='ArrowDown')freeCamera()
    if(e.key===' ')play(!active)
    else if(e.key==='ArrowRight')visit((focus+2)%5-1)
    else if(e.key==='ArrowLeft')visit((focus+5)%5-1)
    else if(e.key==='ArrowUp')orbit(target,target.a,target.e+.14)
    else if(e.key==='ArrowDown')orbit(target,target.a,target.e-.14)
    else if(e.key==='+'||e.key==='=')zoomBy(1.22)
    else if(e.key==='-')zoomBy(1/1.22)
    else if(!guiding&&e.key.toLowerCase()==='p')setPan(!panning)
    else if(!guiding&&e.key.toLowerCase()==='l')repeatButton.click()
    else return
    e.preventDefault();wake()
  })
  $('composer').onsubmit=send
  $('skip').onclick=finishOpening
  $('replay').onclick=()=>{compose();input.focus({preventScroll:true});input.select()}
  reduce.addEventListener('change',()=>{
    if(mode==='line'&&reading){reading.active=false;return}
    if(mode==='line'&&reduce.matches){detach();play(false)}
    else if(mode==='line'&&elapsed<duration)play(true)
    else if(reduce.matches&&mode==='opening')finishOpening()
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelGesture();last=0;wake()})
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;wake()}).observe(stage)
  new ResizeObserver(resize).observe(stage)
  mobile.addEventListener('change',resize)
  portrait.addEventListener('change',resize)
  window.addEventListener('resize',resize)
  compose()
}
