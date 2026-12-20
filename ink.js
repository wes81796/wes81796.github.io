// Rasterize text at its measured position once per layout. Use a distance
// map so the spine, ring widths and navigation all agree on the same edges.
function inkMap(w,h,seed){
 const scale=Math.min(1,2000/w,2200/h);
 const mask=document.createElement('canvas');
 const W=mask.width=Math.ceil(w*scale),H=mask.height=Math.ceil(h*scale);
 const pen=mask.getContext('2d',{willReadFrequently:true});
 pen.scale(scale,scale);
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),range=new Range();
 while(walker.nextNode()){
  const node=walker.currentNode,el=node.parentElement;
  if(!node.data.trim()||seed.contains(node)||el.closest('script,style,svg'))continue;
  const style=getComputedStyle(el);
  pen.font=[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ');
  const metrics=pen.measureText('Hg');
  const baseline=(metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2;
  // Use the browser's glyph origins for kerning, line breaks and tracking.
  for(const match of node.data.matchAll(/\S/gu)){
   range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
   const rect=range.getBoundingClientRect();
   if(!rect.width)continue;
   pen.fillText(match[0],rect.left+scrollX,rect.top+scrollY+rect.height/2+baseline);
   if(style.textDecorationLine.includes('underline'))pen.fillRect(rect.left+scrollX,rect.top+scrollY+rect.height/2+baseline+5,rect.width,1.5)
  }
 }
 for(const el of document.querySelectorAll('.brand svg,.entrylink strong,#motion')){
  const b=el.getBoundingClientRect();
  if(!b.width)continue;
  if(el.matches('strong')){
   pen.fillRect(b.right+scrollX-25,b.top+scrollY+8,23,23)
  }else if(el.id==='motion')pen.fillRect(b.left+scrollX,b.top+scrollY+6,16,15);
  else {pen.beginPath();pen.arc(b.left+scrollX+b.width/2,b.top+scrollY+b.height/2,b.width/2,0,2*Math.PI);pen.fill()}
 }
 const pixels=pen.getImageData(0,0,W,H).data,field=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x;
  field[i]=pixels[i*4+3]>30?0:Math.min(x,y,W-1-x,H-1-y)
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
 // A soft paper edge around each glyph keeps fine strokes legible.
 const halo=document.createElement('canvas');halo.width=W;halo.height=H;
 const hc=halo.getContext('2d'),image=hc.createImageData(W,H);
 for(let i=0;i<field.length;i++){
  const r=field[i]/scale;
  image.data[4*i+3]=255*Math.min(1,Math.max(0,1-(r-1.4)/4.5))
 }
 hc.putImageData(image,0,0);
 return {distance,mask,halo}
}
