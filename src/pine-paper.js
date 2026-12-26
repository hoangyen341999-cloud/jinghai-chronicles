// Every board is laid out in the coordinate system of the original 3D table.
// Its lacquer, inlay and guide marks also work in the no-WebGL fallback.
import {surface,D,grain,point} from './desk-paper.js'
import {games,flips,opening,play,bridgeEdges} from './pine-rules.js'
import {moveAt,refresh} from './pine-session.js'

const tau=Math.PI*2,ink='#613518',gilt='#ffe2a0',mint='#056556',dark='#153847'
const pos=(n,i)=>point('li',n,i)
function paint(c,fill,stroke,w){
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function disc(c,x,y,r,...style){
 c.beginPath();c.arc(x,y,r,0,tau);paint(c,...style)
}
function box(c,x,y,w,h,r,...style){
 c.beginPath()
 if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)
 paint(c,...style)
}
function line(c,x,y,a,b,ink,width=3){
 c.beginPath();c.moveTo(x,y);c.lineTo(a,b);paint(c,null,ink,width)
}
function flower(c,x,y,r,fill,inner){
 c.save();c.translate(x,y)
 for(let j=0;j<5;j++){disc(c,0,-r*.61,r*.4,fill);c.rotate(tau/5)}
 disc(c,0,0,r*.24,inner);c.restore()
}
function chip(c,x,y,r,v){
 const g=c.createRadialGradient(x-r*.31,y-r*.42,r*.06,x,y,r)
 const colors=v===1?['#fffefa','#fcf5e0','#d0d7c4','#848b79']:['#587b8a','#234357','#122534','#071623']
 for(const [k,f] of [0,.5,.84,1].entries())g.addColorStop(f,colors[k])
 disc(c,x,y+r*.095,r*1.09,'#28120560')
 disc(c,x,y,r,g,'#7d532c',r*.032)
 disc(c,x,y,r*.77,null,v===1?'#a78653ba':'#eecf9694',r*.038)
}
function node(c,x,y,d,hover){
 const r=(hover?.215:.118)*d
 disc(c,x,y,r*1.29,'#fcfabb6b')
 disc(c,x,y,r,mint,'#fff4bd',d*.021)
 disc(c,x,y,r*.42,'#aafbe1')
}
function path(c,n,i,j,color,w){
 const [x,y]=pos(n,i),[u,v]=pos(n,j)
 line(c,x,y,u,v,color,w)
}
function arrow(c,x,y,r,dir,fill){
 c.save();c.translate(x,y);c.rotate(dir)
 c.beginPath();c.moveTo(-r,-r*.54);c.lineTo(0,r*.55);c.lineTo(r,-r*.54);c.lineTo(0,-r*.08);c.closePath()
 paint(c,fill);c.restore()
}
function rim(c){
 for(let [offset,border,w] of [[13,'#542913',13],[21,'#f3cd81',6],[39,'#854823',4],[45,'#fff1b467',3]]){
  box(c,offset,offset,D-2*offset,D-2*offset,10,null,border,w)
 }
 c.save()
 for(let i=0;i<4;i++){
  c.translate(78,78)
  box(c,-43,-43,86,86,7,'#6c371e',gilt,4)
  box(c,-30,-30,60,60,5,null,'#c69d59',3)
  flower(c,0,0,22,'#f1cd89','#754121')
  c.translate(-78,-78);c.translate(D,0);c.rotate(tau/4)
 }
 c.restore()
}
function rails(c,n,bridge){
 const [start,,d]=pos(n,0)
 c.save();c.translate(D/2,D/2)
 for(let i=0;i<4;i++){
  const white=i%2===0
  if(bridge||white){
   const light=bridge?white:i===0
   const tint=light?'#fff9dc':'#173746'
   box(c,start-D/2-28,-566,D-2*start+56,53,27,tint,ink,7)
   for(let j=0;j<n;j++){
    const x=start-D/2+j*d
    arrow(c,x,-538,21,bridge?0:Math.PI,light?'#b48341':'#ebc689')
    if(bridge)line(c,x,-510,x,-D/2+start,tint,12)
   }
  }
  c.rotate(tau/4)
 }
 c.restore()
}
function etch(c,kind){
 const n=games[kind]?.n||5,[a,,d]=pos(n,0),span=d*n,b=a-d/2
 c.save()
 c.lineJoin=c.lineCap='round'
 if(kind==='drop'){
  for(let i=0;i<n;i++){
   const x=a+i*d
   const shade=c.createLinearGradient(x-.46*d,0,x+.46*d,0)
   ;[[0,'#4b241665'],[.21,'#7335101c'],[.89,'#fae8981c'],[1,'#ffebae6a']].forEach(([k,v])=>shade.addColorStop(k,v))
   box(c,x-.455*d,b+50,d*.91,span-55,d*.38,shade,'#704217b3',5)
   arrow(c,x,b+33,d*.17,0,'#85421e')
   for(let j=0;j<n;j++){
    const y=a+j*d
    disc(c,x,y,d*.357,'#6b411318','#fff2c467',5)
    disc(c,x,y-3,d*.353,null,'#65401c75',3)
   }
  }
 }else if(kind==='bridge'||kind==='old'){
  if(kind==='bridge'){
   rails(c,n,true)
   for(const [i,j] of bridgeEdges)path(c,n,i,j,j-i===n-1?'#7e411d':ink,j-i===n-1?5:6)
  }else for(let i=0;i<n;i++){
   const u=a+d*i
   line(c,a,u,D-a,u,ink,6);line(c,u,a,u,D-a,ink,6)
  }
  for(let i=0;i<n*n;i++){
   const [x,y]=pos(n,i)
   disc(c,x,y,d*.065,ink,'#f5d997',4)
  }
 }else if(kind==='jump'){
  rails(c,n,false)
  for(let i=0;i<n*n;i++){
   const [x,y]=pos(n,i),odd=(i%n+Math.floor(i/n))%2
   if(!odd)continue
   c.save();c.translate(x,y);c.rotate(tau/8)
   box(c,-d*.35,-d*.35,d*.7,d*.7,10,'#62351238','#603517be',5)
   box(c,-d*.31,-d*.31,d*.62,d*.62,5,null,'#ffdb8e89',3)
   c.restore()
   disc(c,x,y,8,ink)
  }
  for(let i=0;i<n*n;i++){
   if(!(i%n+Math.floor(i/n)&1)||i>=n*(n-1))continue
   if(i%n!==0)path(c,n,i,i+n-1,'#66371075',3)
   if(i%n!==n-1)path(c,n,i,i+n+1,'#66371075',3)
  }
 }else{
  box(c,b,b,span,span,6,null,ink,7)
  for(let i=0;i<n*n;i++){
   const [x,y]=pos(n,i),odd=(i%n+Math.floor(i/n))%2
   const tint=kind==='trail'?'#fffbe83d':odd?'#643f1910':'#fff4cb1e'
   box(c,x-d*.49,y-d*.49,d*.98,d*.98,2,tint,'#66380d99',4)
   if(kind==='trail'){
    disc(c,x,y,d*.36,null,'#fff5ca78',4);flower(c,x,y,d*.105,'#7845264d','#ffe6978c')
   }else if([0,n-1,n*n-n,n*n-1].includes(i)){
    disc(c,x,y,d*.29,null,'#69381d69',4)
    flower(c,x,y,d*.18,'#8f532883','#fcebaf')
   }
  }
 }
 rim(c);c.restore()
}
export function tablePaper(kind){
 const c=surface()
 c.drawImage(grain('li'),0,0,D,D)
 etch(c,kind)
 return c.canvas
}
function join(c,p){
 const {board,n}=p
 for(const [i,j] of bridgeEdges){
  if(!board[i]||board[i]!==board[j])continue
  path(c,n,i,j,'#7d491d',27)
  path(c,n,i,j,board[i]===1?'#fff7d7':dark,18)
 }
}
export function paintPine(c,s,flat){
 const p=s.analysis,{n,kind,last,board}=p,[,,d]=pos(n,0)
 c.save();c.lineJoin=c.lineCap='round'
 const focus=s.hover>=0?s.hover:s.focus
 const hover=moveAt(s,focus)
 if(kind==='bridge')join(c,p)
 if(kind==='drop'&&hover!=null){
  const [x,y]=pos(n,hover)
  box(c,x-.44*d,124,d*.88,y-53,d*.34,'#bafddd50','#ffefac',5)
  arrow(c,x,109,39,0,mint)
 }
 if(kind==='flip'&&hover!=null){
  for(const j of flips(p,hover)){
   const [x,y]=pos(n,j)
   path(c,n,j,hover,'#fff39ade',14)
   disc(c,x,y,d*.414,'#fff0a54d',mint,10)
  }
 }
 if(kind==='trail'){
  for(let i=0;i<board.length;i++)if(board[i]<0){
   const [x,y]=pos(n,i)
   c.save();c.translate(x,y);c.rotate((i%5-2)*.047)
   box(c,-.39*d,-.39*d,.78*d,.78*d,13,'#a73422c9','#872b1c',6)
   box(c,-.335*d,-.335*d,.67*d,.67*d,9,null,'#ffdaa6',5)
   c.fillStyle='#ffedc4';c.font='bold '+(d*.46)+'px "Kaiti SC","KaiTi",serif';c.textBaseline='middle';c.textAlign='center'
   c.fillText('封',0,5);c.restore()
  }
 }
 if(p.from>=0&&last>=0){
  c.setLineDash([15,26])
  path(c,n,p.from,last,'#fff2b3',9);c.setLineDash([])
  if(kind==='jump'&&p.changed.length){
   const [x,y]=pos(n,p.changed[0])
   flower(c,x,y,d*.19,'#a63921','#fff1bd')
  }
 }
 if(p.win.length>1)for(let i=1;i<p.win.length;i++){
  path(c,n,p.win[i-1],p.win[i],'#a54219',36)
  path(c,n,p.win[i-1],p.win[i],'#ffed8f',21)
 }
 for(let i=0;i<board.length;i++){
  if(board[i]<=0)continue
  const [x,y]=pos(n,i)
  if(s.origins.includes(i)){
   disc(c,x,y,d*.45,'#48d3a445','#ffe6a1',6)
   disc(c,x,y,d*.413,null,mint,11)
  }
  if(s.selected===i&&!s.over){
   disc(c,x,y,d*.454,null,'#fff5a4',13)
   disc(c,x,y,d*.41,null,'#a5501c',7)
  }
  if(p.win.includes(i))disc(c,x,y,d*.413,'#fde970cc','#9c331d',10)
  if(flat){
   chip(c,x,y,d*.359,board[i])
   if(last===i)disc(c,x,y,d*.099,'#b63323',gilt,3)
  }else{
   const g=c.createRadialGradient(x+9,y+15,d*.19,x+9,y+15,d*.45)
   g.addColorStop(0,'#302317a8');g.addColorStop(1,'#2e190400')
   disc(c,x+9,y+15,d*.45,g)
  }
 }
 const start=kind==='trail'?board.indexOf(p.turn):s.selected
 if(start>=0&&(hover!=null||s.hint>=0)){
  const dest=hover!=null?hover%100:s.hint
  path(c,n,start,dest,'#075c4cce',10)
 }
 for(const i of s.legal){
  const [x,y]=pos(n,i)
  if(i!==s.hint){node(c,x,y,d,hover!=null&&hover%100===i);continue}
  disc(c,x,y,d*.31,'#fff3ae92','#fff3a9',6)
  disc(c,x,y,d*.234,mint,'#a05221',6)
  c.beginPath()
  for(let j=0;j<10;j++){
   const t=tau*j/10-tau/4,r=d*(j%2?.076:.177)
   c.lineTo(x+r*Math.cos(t),y+r*Math.sin(t))
  }
  paint(c,'#fff3aa')
 }
 c.restore()
}
const sample={
 old:[12,7,11,6,18],drop:[31,32,25,33,19,27],flip:[16,10,19,13],bridge:[3,10,8,11,12,14,16],trail:[12,0,14,15],jump:[2722,813]
}
export function preview(canvas,kind,history){
 const c=canvas.getContext('2d')
 c.save();c.scale(canvas.width/D,canvas.height/D)
 const g=c.createLinearGradient(0,0,D,D)
 g.addColorStop(0,'#ffe0a5');g.addColorStop(.58,'#dfb477');g.addColorStop(1,'#bd814c')
 c.fillStyle=g;c.fillRect(0,0,D,D)
 etch(c,kind)
 if(kind==='old'){
  for(const [k,i] of sample.old.entries()){
   const [x,y,d]=pos(5,i)
   chip(c,x,y,d*.36,k%2+1)
  }
 }else{
  let p=opening(kind)
  for(const move of history||sample[kind]){if(!p.moves.includes(move))break;p=play(p,move)}
  const s={kind,q:{n:p.n},states:[p],moves:[]}
  refresh(s);s.legal=[];s.origins=[];s.selected=-1
  paintPine(c,s,true)
 }
 c.restore()
}
// Movement is in table space. Each callback only belongs to the newly
// created stone. A fast second move can interrupt a previous arc safely.
export function animatePine(s,item,prev,unit){
 const p=s.analysis,n=p.n,idx=item.i
 if(s.timeline||s.review||s.motion!==p)return
 if(p.kind==='flip'&&prev&&p.changed.includes(idx)){
  const old=prev.hub
  old.rotation.set(0,0,0);old.visible=true;old.scale.y=1
  item.g.add(old)
  const gap=Math.max(Math.abs(idx%n-p.last%n),Math.abs(Math.floor(idx/n)-Math.floor(p.last/n)))
  const delay=Math.min(.4,gap*.115)
  item.speed=2.35
  item.animate=(u,base)=>{
   const t=Math.max(0,(u-delay)/(1-delay))
   old.visible=t<.5;item.hub.visible=!old.visible
   item.hub.scale.y=1
   old.rotation.x=Math.PI*t;item.hub.rotation.x=Math.PI*(t-1)
   item.g.position.y=base+Math.sin(Math.PI*t)*.61
   if(u===1)item.g.remove(old)
  }
 }else if(idx===p.last&&(p.kind==='drop'||p.from>=0)){
  const drop=p.kind==='drop',[x,y]=pos(n,p.last)
  const [sx,sy]=drop?[x,70]:pos(n,p.from)
  item.speed=drop?2.65:3.35
  item.animate=(u,base)=>{
   const t=drop?Math.min(1,(u/.85)**2):u*u*(3-2*u)
   const arc=Math.sin(Math.PI*u)
   item.g.position.x=item.x+(sx-x)*unit*(1-t)
   item.g.position.z=item.z+(sy-y)*unit*(1-t)
   const bounce=u>.85?.095*Math.sin((u-.85)*Math.PI/.15):0
   item.g.position.y=base+(drop?.35*(1-t)+bounce:arc*(p.kind==='jump'?.89:.1))
   item.hub.scale.y=1;item.hub.rotation.x=arc*(drop?.32:.085)
  }
 }
}
