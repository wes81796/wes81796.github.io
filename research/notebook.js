const ink='#24384a',rust=getComputedStyle(document.body).getPropertyValue('--accent').trim(),paper='#f6f4ec'
document.querySelectorAll('.pair button').forEach(b=>b.onclick=()=>b.classList.toggle('marked'))

const runs=Object.values(records)
function mean(rows){return rows[0].map((_,i)=>rows.reduce((sum,row)=>sum+row[i],0)/rows.length)}
const curves=['plain','permanent'].map(key=>runs[0][key].map((_,i)=>mean(runs.map(r=>r[key][i]))))
const matched=mean(runs.map(r=>r.crossing))
const controls=document.querySelectorAll('.switch button'),plot=document.querySelector('#plot')
const X=s=>43+(s-5120)*386/10880,Y=v=>184-(v-2.2)*234
let equalLoss=false
// Match within each seed before averaging, as in the study.
function plainAtFit(index){
 return mean(runs.map(({plain,permanent})=>{
  const fit=permanent[index][1]
  const end=plain.findIndex(row=>row[1]<=fit)
  const a=plain[end-1],b=plain[end]
  const ratio=(fit-a[1])/(b[1]-a[1])
  return a.map((v,j)=>v+ratio*(b[j]-v))
 }))
}
function chart(index=curves[1].length-1){
 // At the first checkpoint the matching plain run is outside the displayed range.
 const min=equalLoss?1:0
 index=Math.max(min,index)
 const plain=equalLoss?(index===curves[1].length-1?matched:plainAtFit(index)):curves[0][index]
 const pair=[plain,curves[1][index]]
 const step=pair[1][0]
 plot.setAttribute('aria-valuemin',curves[1][min][0])
 let html=''
 const text=(x,y,str,c=ink,anchor='start')=>html+='<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="'+anchor+'">'+str+'</text>'
 const line=(x,y,a,b)=>html+='<path stroke="'+ink+'" opacity=".34" stroke-dasharray="2 3" d="M'+x+' '+y+' L'+a+' '+b+'"/>'
 for(let v of [2.2,2.4,2.6,2.8]){line(43,Y(v),429,Y(v));text(5,Y(v)+4,v)}
 for(let s of [5120,8000,12000,16000])text(X(s),204,s.toLocaleString('en-US'),ink,'middle')
 // Keep the two-line endpoint labels clear when the curves meet.
 const labelPositions=pair.map(row=>Y(row[2]))
 const gap=labelPositions[1]-labelPositions[0]
 if(Math.abs(gap)<42){
  const mid=Math.max(40,Math.min(144,(labelPositions[0]+labelPositions[1])/2))
  const spread=gap<0?-21:21
  labelPositions[0]=mid-spread
  labelPositions[1]=mid+spread
 }
 curves.forEach((curve,i)=>{
  const color=i?rust:ink,[s,,v]=pair[i],x=X(s),y=Y(v)
  html+='<polyline fill="none" stroke-width="2" stroke="'+color+'" points="'+curve.map(([s,,v])=>X(s)+','+Y(v)).join(' ')+'"/>'
  line(x,y,x,184)
  html+='<circle cx="'+x+'" cy="'+y+'" r="5" stroke="'+paper+'" fill="'+color+'"/>'
  const labelY=labelPositions[i]
  text(444,labelY-3,i?'Pruned':'Plain',color)
  text(444,labelY+12,v.toFixed(3),color)
 })
 plot.innerHTML=html
 plot.setAttribute('aria-valuenow',step)
 const steps=(equalLoss?'≈'+Math.round(plain[0]).toLocaleString('en-US')+' vs. ':'')+step.toLocaleString('en-US')
 const result=steps+' steps · '+(plain[2]<pair[1][2]?'Plain':'Pruned')+' has lower test loss.'
 plot.setAttribute('aria-valuetext',result)
 document.querySelector('output').textContent=result
}
controls.forEach((b,i)=>b.onclick=()=>{
 equalLoss=!!i
 controls.forEach(c=>c.setAttribute('aria-pressed',c===b))
 chart()
})
function inspect(e){
 const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse()).x
 chart(curves[0].reduce((best,p,i)=>Math.abs(X(p[0])-x)<Math.abs(X(curves[0][best][0])-x)?i:best,0))
}
plot.onpointerdown=plot.onpointermove=inspect
plot.onpointerleave=plot.onblur=()=>chart()
plot.onkeydown=e=>{
 const i=curves[0].findIndex(p=>p[0]===Number(plot.getAttribute('aria-valuenow')))
 const j={Home:0,End:curves[0].length-1,ArrowLeft:i-1,ArrowRight:i+1}[e.key]
 if(j!=null){e.preventDefault();chart(Math.max(0,Math.min(curves[0].length-1,j)))}
}
chart()
