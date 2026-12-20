;(()=>{
const dialog=document.querySelector('#service'),mini=document.querySelector('#mini')
const get=id=>document.getElementById(id)
const staff=['Ana','Marcus','Jade'],colors=['#c47658','#55a98f','#7fa3ce']
const floor=[]
function add(id,x,y,size,shape,owner){floor.push({id,x,y,size,shape,owner})}
for(let i=0;i<6;i++)add(i+1,29+17*(i%3),33+23*Math.floor(i/3),4,'round',0)
for(let i=0;i<4;i++){
 add(21+i,9,30+17*i,4,'booth',2)
 add(11+i,90,22+18*i,2,'smalltable',1)
}
add(15,32,81,6,'large',0);add(16,62,81,6,'large',0);add('Bar',36,9,6,'barseat',2)

function initial(){
 return {busy:{1:[4,0],5:[3,0],12:[2,1],13:[2,1],21:[4,2],23:[2,2]},dirty:[],
 waits:[{name:'Chen',n:4,time:'18 min'},{name:'Avery',n:2,time:'12 min'},{name:'Vega',n:5,time:'6 min'}],
 book:[{name:'Harper',n:4,id:3,time:'7:00 PM'},{name:'Okafor',n:6,id:15,time:'7:45 PM'}],
 covers:[7,4,6],turns:[2,2,2],sort:'covers',event:'6:52 PM  ·  Dinner service'}
}
const s=initial()
const hold=id=>s.book.find(b=>b.id===id)
const order=()=>[0,1,2].sort((a,b)=>s[s.sort][a]-s[s.sort][b]||a-b)
const dot=i=>'<b class="spdot" style="--c:'+colors[i]+'"></b>'
function plan(){
 return '<div class="plan"><div class="bardots">'+('<b></b>'.repeat(6))+'</div>'+floor.map(t=>{
  const b=s.busy[t.id],held=hold(t.id),dirty=s.dirty.includes(t.id)
  const status=b?'seated':dirty?'bus':held?'held':'free'
  const label=b?b[0]+' · '+staff[b[1]]:dirty?'BUS':held?'Held':t.size+' seats'
  const detail=t.shape==='smalltable'&&b?b[0]:label
  return '<button data-table="'+t.id+'" aria-label="Table '+t.id+', '+label+'" class="desk '+t.shape+' '+status+'" style="left:'+t.x+'%;top:'+t.y+'%;'+(b?'--edge:'+colors[b[1]]:'')+'">'+t.id+'<span>'+detail+'</span></button>'
 }).join('')+'</div>'
}
function rotation(){
 return '<div class="spfoot">'+order().map((i,j)=>'<span>'+dot(i)+staff[i]+(j?'':' · Up')+' '+s[s.sort][i]+'</span>').join('')+'<span>'+s.covers.reduce((a,b)=>a+b)+' covers</span></div>'
}
function preview(){
 mini.innerHTML='<div class="sptitle"><span class="spmark"></span><strong>Floor</strong><span>'+s.waits.length+' waiting</span></div><div class="room-bg">'+plan()+'</div>'+rotation()
 mini.querySelector('.spmark').innerHTML=dialog.querySelector('.spmark').innerHTML
}
const slot=get('app-slot')
let timer
function launch(){
 clearTimeout(timer)
 const frame=document.createElement('iframe')
 frame.title='Service Pilot · Sample restaurant'
 frame.src='host/index.html'
 slot.replaceChildren(frame)
 timer=setTimeout(()=>{
  const note=document.createElement('div')
  note.className='spnote'
  note.textContent='Still loading? Check the preview server, then select Reset.'
  slot.append(note)
 },18000)
}
window.addEventListener('message',event=>{
 if(event.source!==slot.querySelector('iframe')?.contentWindow||event.data!=='pilot-ready')return
 clearTimeout(timer)
 slot.querySelector('.spnote')?.remove()
})
function open(){
 if(dialog.open)return
 dialog.showModal()
 launch()
}
dialog.querySelector('[data-do=reset]').onclick=launch
dialog.querySelector('[data-do=exit]').onclick=()=>dialog.close()
dialog.onclose=()=>{
 clearTimeout(timer)
 slot.replaceChildren()
 if(location.hash==='#host-stand')location.hash='pilot'
}
get('host').onclick=open
mini.onclick=open
preview()
function directHost(){if(location.hash==='#host-stand')open()}
window.addEventListener('hashchange',directHost)
directHost()
})()
