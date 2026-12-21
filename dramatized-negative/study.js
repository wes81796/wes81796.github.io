;(()=>{
 const links=[...document.querySelectorAll('.toc a')]
 const sections=links.map(a=>document.getElementById(a.hash.slice(1)))
 let active,queued=false
 function mark(){
  queued=false
  // The active entry follows the reader even when they enter via a model.
  const cut=Math.min(innerHeight*.25,185)
  let i=sections.findLastIndex(el=>el.getBoundingClientRect().top<=cut)
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)i=sections.length-1
  if(i===active)return
  links[active]?.removeAttribute('aria-current')
  links[i]?.setAttribute('aria-current','location')
  active=i
 }
 function update(){
  if(!queued){queued=true;requestAnimationFrame(mark)}
 }
 addEventListener('scroll',update,{passive:true})
 addEventListener('resize',update)
 mark()
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 if(!('IntersectionObserver' in window)||motion.matches||location.hash)return
 try{if(sessionStorage.getItem('wes.lemni.paused')==='1')return}catch{}
 const chart=document.querySelector('.measures')
 const lines=[]
 function stop(){
  observer.disconnect()
  for(const a of lines)a.cancel()
 }
 const observer=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting||entry.intersectionRatio<.22)return
  observer.disconnect()
  if(entry.boundingClientRect.top<0||motion.matches||location.hash)return
  for(const [i,b] of [...chart.querySelectorAll('b')].entries()){
   lines.push(b.animate([{transform:'scaleX(0)'},{transform:'none'}],
    {duration:595,delay:i*59,fill:'backwards',easing:'cubic-bezier(.23,.6,.18,1)'}))
  }
 },{threshold:.22})
 observer.observe(chart)
 for(const name of ['pointerdown','focusin'])chart.addEventListener(name,stop,{once:true})
 motion.addEventListener('change',stop,{once:true})
 window.addEventListener('pagehide',stop,{once:true})
})()
