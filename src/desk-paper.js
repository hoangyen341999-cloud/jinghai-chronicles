import {range,seeded} from './desk-rules.js'
import {linked} from './desk-ink.js'

export const D=1280,mid=D/2
export const colors=['#af392f','#106765','#4c5297','#95600f','#833968','#487836']
const peng='"Kaiti SC","STKaiti","KaiTi","Songti SC","STSong",serif'
const gold='#d8b26c'
const tau=Math.PI*2
export function surface(w=D,h=w){
 const e=document.createElement('canvas');e.width=w;e.height=h
 return e.getContext('2d')
}
function box(c,x,y,w,h,r=0,ink=null,edge=null,stroke=2){
 c.beginPath()
 if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)
 paint(c,ink,edge,stroke)
}
function paint(c,ink,edge,stroke){
 if(ink){c.fillStyle=ink;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=stroke;c.stroke()}
}
function disk(c,x,y,r,ink=null,edge=null,stroke=2){
 c.beginPath();c.arc(x,y,r,0,tau);paint(c,ink,edge,stroke)
}
function line(c,a,b,x,y,color,w=3){
 c.beginPath();c.moveTo(a,b);c.lineTo(x,y);paint(c,null,color,w)
}
function text(c,str,x,y,size,ink,font=peng){
 c.font='bold '+size+'px '+font;c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y+size*.062)
}
function halo(c,x,y,r,ink){
 let g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00');disk(c,x,y,r,g)
}
// Layered trees of narrow bands form warm burl, parchment or midnight jade.
// Each table is generated once in the live browser, with no image requests.
export function grain(style,size=1024){
 const c=surface(size),rnd=seeded(37611),im=c.createImageData(size,size)
 const base={li:[222,174,111],shu:[246,233,193],math:[25,61,83],walnut:[104,61,44],ebony:[54,40,38]}[style]
 for(let j=0;j<size;j++){
  const y=j/size
  const rings=2.48*Math.sin(j*.051)+1.15*Math.sin(j*.19)
  for(let i=0;i<size;i++){
   const x=i/size,subtle=style==='math'||style==='shu'
   const k=(j*size+i)*4
   let n
   if(subtle)n=(rnd()-.5)*13+3*Math.sin(4*Math.sin(x*10+y*3)+y*18)+1.5*Math.sin(x*437)
   else{
    let u=y*151+x*1.9+Math.sin(x*8+y*10)*.72+Math.sin(x*14+y*18)*.19
    n=(.5-rnd())*13+Math.sin(6*u)*1.75+Math.sin(u*1.7)*4+1.24*rings-5*Math.cos(y*15)+Math.cos(u*.31)*4
   }
   const vignette=1-(subtle?.13:.22)*((x-.47)**2+(y-.42)**2)
   for(let z=0;z<3;z++)im.data[k+z]=base[z]*vignette+n
   im.data[k+3]=255
  }
 }
 c.putImageData(im,0,0)
 c.save();c.scale(size/1024,size/1024)
 c.lineCap='round'
 if(style==='shu'||style==='math'){
  for(let i=0;i<2700;i++){
   let a=rnd()*6.3,x=rnd()*1024,y=rnd()*1024
   line(c,x,y,x+Math.cos(a)*rnd()*15,y+Math.sin(a)*rnd()*9,rnd()>.3?'#6944191a':'#fff7cc48',rnd()*1.4)
  }
 }else{
  for(let i=0;i<1080;i++){
   const y=rnd()*1024,x=rnd()*1080-70,length=8+rnd()*312
   c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+length*.36,y-1,x+length*.61,y+2.2,x+length,y+4)
   paint(c,null,rnd()<.52?'#180c0219':'#ffdc9815',rnd()+.15)
  }
 }
 c.restore();return c.canvas
}
export function point(id,n,i){
 let span=id==='math'?892:id==='li'?1126:1068
 let d=span/n,x,y
 if(i<n*n){x=i%n;y=Math.floor(i/n)}
 else{
  let k=i-n*n,r=k%n,side=Math.floor(k/n)
  const gap=(mid-119)/d-(n-1)*.5
  x=[-gap,r,n-1+gap,r][side];y=[r,-gap,r,n-1+gap][side]
 }
 return [mid+d*(x+.5-n*.5),mid+d*(y+.5-n*.5),d]
}
function corner(c){
 c.beginPath();c.moveTo(-20,61);c.lineTo(-20,-20);c.lineTo(61,-20);c.moveTo(-34,43);c.lineTo(43,43);c.lineTo(43,-34)
 c.moveTo(19,19);c.lineTo(19,67);c.lineTo(-34,67);c.moveTo(19,19);c.lineTo(67,19);c.lineTo(67,-34)
 paint(c,null,gold,6)
 c.rotate(Math.PI/4);box(c,-10,-10,20,20,2,'#e6bd7a')
}
function border(c,id){
 box(c,16,16,D-32,D-32,14,null,'#4b230d8a',9)
 box(c,20,20,D-40,D-40,8,null,'#e0b265',5)
 box(c,37,37,D-74,D-74,1,null,id==='math'?gold:'#6037168a',3)
 for(let i=0;i<4;i++){
  c.save();c.translate(mid,mid);c.rotate(i*Math.PI/2);c.translate(-580,-580);corner(c);c.restore()
 }
}
export function basePaper(id,n){
 const c=surface(),rnd=seeded(63)
 c.drawImage(grain(id),0,0,D,D);border(c,id)
 if(id==='li'){
  for(let i=0;i<n;i++){
   const [x,y]=point(id,n,i*n+i),b=point(id,n,0)[0]
   line(c,b-46,y,D-b+46,y,'#6e421d',4)
   line(c,x,b-46,x,D-b+46,'#6e421d',4)
  }
  const [b]=point(id,n,0)
  box(c,b-43,b-43,D-2*b+86,D-2*b+86,0,null,'#80512b',3)
  for(let i=0;i<n*n;i++){
   const [x,y,d]=point(id,n,i)
   disk(c,x,y,d*.035,'#653823')
  }
  for(let i=0;i<4;i++){
   c.save();c.translate(mid,mid);c.rotate(i*Math.PI/2);c.translate(0,-587)
   line(c,-50,0,50,0,'#8d4d21',2);c.rotate(Math.PI/4);box(c,-9,-9,18,18,1,'#8d4d21');c.restore()
  }
 }else if(id==='shu'){
  if(n===1)return c.canvas
  for(let j=0;j<=n;j++){
   const b=106,y=b+j*1068/n
   line(c,b,y,D-b,y,'#8848215d',2.4);line(c,y,b,y,D-b,'#8848215d',2.4)
  }
  for(let j=0;j<n*n;j++){
   let [x,y,d]=point(id,n,j)
   c.save();c.setLineDash([5,12])
   for(let i of [-1,1])line(c,x-d*.46,y+i*d*.46,x+d*.46,y-i*d*.46,'#92451f2a',2)
   c.restore()
   disk(c,x,y,6,'#773d204f')
  }
 }else{
  for(let i=0;i<800;i++)disk(c,60+rnd()*1160,60+rnd()*1160,rnd()*2+.25,'#ecfaffa3')
  for(let r=500;r<=640;r+=25)disk(c,mid,mid,r,null,'#dbc18730',2)
  for(let j=0;j<n*n;j++){
   const [x,y,d]=point(id,n,j),w=d*.95
   box(c,x-w/2,y-w/2,w,w,d*.12,'#06192d5e','#6db5b8a3',2)
   disk(c,x,y,d*.38,null,'#6db5b84c',2.2)
   disk(c,x,y,d*.35,null,'#6db5b83b',1.8)
   for(let k=0;k<4;k++)disk(c,x+d*.385*(k%2===0?1:-1),y+d*.385*(k<2?1:-1),2.3,gold)
  }
 }
 return c.canvas
}
export function tiles(c,s,flat=false){
 c.drawImage(s.paper,0,0)
 if(s.art){drawInk(c,s,true);return}
 if(s.id==='math')math(c,s,flat)
 if(s.id==='li')(s.paint||go)(c,s,flat)
 if(s.id==='shu')char(c,s,flat)
 if(s.hover>=0||s.focus>=0){
  const i=s.hover>=0?s.hover:s.focus
  const [x,y,d]=point(s.id,s.q.n,i),span=i<s.q.n*s.q.n?.885:.52
  box(c,x-d*span*.5,y-d*span*.5,d*span,d*span,d*.13,null,s.id==='math'?'#fff1af':'#9d471b',5)
 }
}
function go(c,s,flat){
 const {n}=s.q,{board,legal,last,win}=s.analysis
 if(last!=null&&!win){
  const [x,y,d]=point('li',n,last),m=point('li',n,0)[0]
  if(legal.some(i=>i%n===last%n||Math.floor(i/n)===Math.floor(last/n))){
   line(c,x,m,x,D-m,'#01b18966',d*.114)
   line(c,m,y,D-m,y,'#01b18966',d*.114)
  }
 }
 for(let i of legal){
  const [x,y,d]=point('li',n,i)
  halo(c,x,y,d*.26,'#fffccc')
  disk(c,x,y,d*.112,'#14695c','#fbe3a7',4)
  disk(c,x,y,d*.047,'#b2f8db')
 }
 for(let [i,v] of board.entries()){
  const [x,y,d]=point('li',n,i)
  if(v){
   shadow(c,x+11,y+18,d*.45)
   if(flat){
    disk(c,x,y,d*.354,v===1?'#fbf8db':'#12273e',gold,5)
    if(i===last)disk(c,x,y,d*.153,'#b64130')
   }
  }
  if(win?.includes(i))disk(c,x,y,d*.422,null,'#9f3227',10)
 }
 if(s.threats)for(const gap of s.threats){
  const [x,y,d]=point('li',n,gap)
  c.save()
  disk(c,x,y,d*.218,'#ff922233','#fff7d8',d*.057)
  disk(c,x,y,d*.218,null,'#dc5316',d*.036)
  c.setLineDash([d*.062,d*.07]);disk(c,x,y,d*.281,null,'#b43f17',d*.015)
  c.restore()
 }
 if(s.hint>=0){
  const [x,y,d]=point('li',n,s.hint)
  halo(c,x,y,d*.37,'#fff5a0')
  disk(c,x,y,d*.212,'#077e59','#f7efb0',6)
  inkStar(c,x,y,d*.145,'#fff9d8')
 }
}
function math(c,s,flat){
 const {n,clues}=s.q,{checks,conflicts}=s.analysis,selected=s.focus>=0?s.focus:s.active
 for(let [i,value] of s.values.entries()){
  const [x,y,d]=point('math',n,i)
  if(s.view>=0&&!s.axis.includes(i)&&!flat)continue
  if(s.view>=0&&s.axis.includes(i))box(c,x-.501*d,y-.499*d,d,d,d*.038,'#72c8c35f')
  if(s.view<0&&selected>=0&&(i%n===selected%n||Math.floor(i/n)===Math.floor(selected/n)))disk(c,x,y,.407*d,'#3bedda2e')
  if(s.view<0&&(i===selected||conflicts.has(i)||i===s.hint)){
   const v=conflicts.has(i)?'#ff765a':'#fff397'
   halo(c,x,y,d*.62,v+'c0')
   box(c,x-.451*d,y-.45*d,d*.902,d*.9,d*.117,null,v,d*.036)
  }
  if(!value){
   if(s.notes?.[i]){
    const list=range(n).map(v=>v+1).filter(v=>s.notes[i]&(1<<v))
    const w=Math.min(.292*d,.72*d/Math.min(3,list.length))
    for(let [k,num] of list.entries()){
     const a=x+(k%3-(Math.min(list.length-(k>=3?3:0),3)-1)*.5)*w,b=y+(list.length>3?(k>=3?.65:-.65):0)*w
     text(c,num,a,b,w*1.16,'#b3ece1','Georgia,serif')
    }
    continue
   }
   disk(c,x,y,d*.232,'#0e344d8e','#64b5bc',3)
   line(c,x-d*.08,y,x+d*.08,y,'#89cddd',5)
   line(c,x,y-d*.08,x,y+d*.08,'#89cddd',5)
  }else{
   shadow(c,x,y+d*.052,d*.47)
   if(flat){
    const k=s.axis?.indexOf(i)
    const color=conflicts.has(i)?'#ff8f6e':s.q.start[i]?'#ffcb72':'#6eefdf'
    disk(c,x,y,d*.33,s.view>=0&&(!s.visible[k]||k<0)?'#688899':color)
    text(c,value,x,y,d*.42,'#152a40')
   }
  }
 }
 for(let j=0;j<4*n;j++){
  const [x,y,d]=point('math',n,n*n+j)
  if(s.view>=0&&s.view!==j)continue
  if(!clues[j]){
   c.save();c.translate(x,y);c.rotate(Math.PI*.25);box(c,-7,-7,14,14,1,gold);c.restore();continue
  }
  let color=checks[j]===1?'#7cf6be':checks[j]===-1?'#ff8772':'#ffdfa5'
  const r=Math.min(d*.3,64)
  c.save();c.translate(x,y);c.rotate(Math.floor(j/n)*Math.PI*.5);c.beginPath();c.moveTo(1.06*r,-r*.19);c.lineTo(r*1.31,0);c.lineTo(1.06*r,.19*r);c.closePath();paint(c,color);c.restore()
  disk(c,x,y,r*.96,s.view===j?color:'#0a243b',color,4)
  text(c,clues[j],x,y-2,r*1.28,s.view===j?'#102d38':color,'"Songti SC", Georgia, serif')
 }
}
function inkStar(c,x,y,r,col){
 c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y,x,y-r);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.fillStyle=col;c.fill()
}
function shadow(c,x,y,r){
 const g=c.createRadialGradient(x,y,r*.56,x,y,r);g.addColorStop(0,'#20120da0');g.addColorStop(1,'#10050000')
 disk(c,x,y,r,g)
}
function char(c,s,flat){
 const {n,ends,letters}=s.q
 for(let k=0;k<s.paths.length;k++){
  const path=s.paths[k]
  if(!path.length)continue
  const color=colors[k],d=1068/n
  c.lineCap='round';c.lineJoin='round'
  for(let j=1;j<path.length;j++){
   let [x,y]=point('shu',n,path[j-1]),[u,v]=point('shu',n,path[j])
   line(c,x,y,u,v,color+'44',d*.235)
   line(c,x,y,u,v,color+'f5',d*.175)
   line(c,x-3,y-3,u-3,v-3,'#ffefa947',2)
   if(j<path.length-1)disk(c,u,v,d*.098,'#ffecc0',color,5)
  }
  if(s.active===k&&!linked(s.q,path,k)){
   const [x,y,d]=point('shu',n,path.at(-1))
   disk(c,x,y,d*.198,color,'#fff8cd',5);inkStar(c,x,y,d*.119,'#fff4bc')
  }
 }
 if(s.guide?.length){
  for(let [j,i] of s.guide.entries()){
   const [x,y,d]=point('shu',n,i)
   if(j){
    const [u,v]=point('shu',n,s.guide[j-1])
    line(c,x,y,u,v,'#ffefbb',d*.133)
    c.save();c.setLineDash([10,14]);line(c,x,y,u,v,colors[s.guideID],d*.046);c.restore()
   }
  }
 }
 for(let [i,k] of ends.entries())if(k!==-1){
  const [x,y,d]=point('shu',n,i)
  const active=s.active===k
  shadow(c,x+d*.03,y+d*.05,d*.495)
  if(s.active===k||s.guideID===k)box(c,x-.434*d,y-.434*d,.868*d,.868*d,d*.141,'#ffe5ab',colors[k],6)
  if(flat){
   box(c,x-d*.36,y-d*.36,d*.72,d*.72,d*.11,'#fff2cf',colors[k],5)
   text(c,letters[i],x,y,d*.46,colors[k])
  }
 }
}
// Materials are generated per glyph, shared by all corresponding seals.
export function face(label,ink,paper,kind){
 const c=surface(256)
 c.fillStyle=paper;c.fillRect(0,0,256,256)
 if(kind==='stone'){
  const fill=c.createRadialGradient(83,77,12,126,126,124)
  fill.addColorStop(0,paper);fill.addColorStop(1,ink+'66')
  disk(c,128,128,128,fill)
  disk(c,128,128,107,null,ink,4)
  disk(c,128,128,97,null,ink+'98',1.5)
  if(label){
   disk(c,128,128,61,'#b2492f','#f7d699',5)
   inkStar(c,128,128,42,'#fff5d2')
  }else{
   disk(c,128,128,27,null,ink+'95',5)
   for(let k=0;k<5;k++){
    c.save();c.translate(128,128);c.rotate(k*tau/5)
    c.beginPath();c.moveTo(0,-26);c.bezierCurveTo(-27,-40,-15,-61,0,-80);c.bezierCurveTo(15,-61,27,-40,0,-26)
    paint(c,null,ink+'a3',3.4);c.restore()
   }
  }
 }else if(kind==='glyph'){
  box(c,6,6,244,244,26,null,ink,8)
  box(c,18,18,220,220,19,null,ink+'bb',2)
  text(c,label,128,128,164,ink)
  for(let i=0;i<4;i++){c.save();c.translate(128,128);c.rotate(i*Math.PI*.5);c.translate(94,94);c.rotate(Math.PI*.25);box(c,-7,-7,14,14,1,ink);c.restore()}
 }else{
  disk(c,128,128,119,null,ink,6)
  disk(c,128,128,106,null,ink,2)
  text(c,label,128,123,173,ink,'Georgia, "Songti SC", serif')
 }
 return c.canvas
}

export const inks=['#172229','#ac3e2e','#18634e','#284d84','#93641d']
// Join variable-width pressure samples with tapered edges. Reuse completed
// paths on every redraw, including when a replay adds one stroke at a time.
const brushPaths=new WeakMap()
function brushPath(pts){
 const seen=brushPaths.get(pts)
 if(seen&&seen.length===pts.length)return seen
 const body=new Path2D(),fiber=new Path2D()
 let [x,y,r]=pts
 const dot=(a,b,radius)=>{body.moveTo(a+radius,b);body.arc(a,b,radius,0,tau)}
 dot(x,y,r*.5);fiber.moveTo(x-r*.39,y-r*.39)
 for(let i=3;i<pts.length;i+=3){
  const u=pts[i],v=pts[i+1],next=pts[i+2]
  const len=Math.hypot(u-x,v-y)||1
  const a=(y-v)/len*.5,b=(u-x)/len*.5
  body.moveTo(x-a*r,y-b*r);body.lineTo(u-a*next,v-b*next)
  body.lineTo(u+a*next,v+b*next);body.lineTo(x+a*r,y+b*r)
  body.closePath();dot(u,v,next*.5)
  fiber.lineTo(u-.39*next,v-.39*next)
  x=u;y=v;r=next
 }
 const value={body,fiber,w:Math.max(1.2,pts[2]*.065),length:pts.length}
 brushPaths.set(pts,value)
 return value
}
export function drawInk(c,s,guide=false,tint=''){
 if(guide&&s.grid){
  const span=1068,side=s.grid===2?2:1,d=span/side,b=106
  c.save()
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const u=b+d*x,v=b+d*y
   box(c,u,v,d,d,0,null,'#9f382d65',3)
   c.save();c.setLineDash([.016*d,.013*d])
   for(const [l,t] of [[.5,0],[0,.5],[0,0],[1,0]])line(c,u+l*d,v+t*d,u+(1-l)*d,v+(1-t)*d,'#a7382c58',2.5)
   c.restore()
  }
  c.restore()
 }
 if(guide&&s.copy){
  // Optical centring uses the printed outlines, which can sit well below
  // the middle baseline in the CJK fallback selected by a mobile browser.
  c.save()
  const size=s.grid===2?430:912
  c.font='bold '+size+'px '+peng;c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle='#912c252e'
  const box=c.measureText(s.copy)
  const x=mid+((box.actualBoundingBoxLeft-box.actualBoundingBoxRight)*.5||0)
  const y=mid+((box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)*.5||size*.32)
  if(s.grid===2)for(const j of [-1,1])for(const i of [-1,1])c.fillText(s.copy,x+i*267,y+j*267)
  else c.fillText(s.copy,x,y)
  c.restore()
 }
 for(const [ink,pts] of s.strokes){
  const color=tint||inks[ink]
  const {body,fiber,w}=brushPath(pts)
  c.fillStyle=color;c.fill(body)
  c.lineCap=c.lineJoin='round';c.lineWidth=w;c.strokeStyle=color+'8c';c.stroke(fiber)
 }
 if(s.signed){
  box(c,1064,1040,103,164,9,'#a63a29')
  box(c,1071,1047,89,150,4,null,'#ffefc3',3)
  text(c,'沧',1116,1084,73,'#ffeeca');text(c,'澜',1116,1158,73,'#ffeeca')
 }
}
