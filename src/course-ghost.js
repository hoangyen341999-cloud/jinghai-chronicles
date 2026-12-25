import * as T from 'three'
import {bend,courseLayout,height,shoulder} from './course-route.js'
import {clamp,mix} from './atlas.js'

// One sample every two metres, plus the origin. Four ASCII characters pack
// a time delta (10 bits, 1/256 s), a signed offset from the route (9 bits,
// 1/8 m) and the lift above the surface (5 bits). No frame-rate dependency.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const route=t=>t.long?(t.free?'skiRoam':'skiDistance'):t.kind+(t.free?'Free':t.level)
const samples=t=>Math.ceil(t.length/2)
const {abs,round,floor,sin,cos,min,max}=Math

function pack(items,track,score){
 let ticks=0,data=''
 for(let i=1;i<items.length;i++){
  const {x,z,h,t}=items[i]
  const tx=round(t*256),dx=round((x-bend(z,track.ski))*8)+256
  const dy=round(h*6)
  if(dx<0||dx>511||dy<0||dy>31||tx<=ticks||tx-ticks>1023)return null
  const v=((tx-ticks)<<14)|(dx<<5)|dy
  data+=alphabet[v>>18]+alphabet[v>>12&63]+alphabet[v>>6&63]+alphabet[v&63]
  ticks=tx
 }
 return {v:1,route:route(track),score,data}
}
const origin=()=>({x:0,z:0,h:0,t:0})
function unpack(record,track){
 const count=samples(track)
 if(!record||record.v!==1||record.route!==route(track))return null
 const {score,data}=record
 if(!Number.isInteger(score)||score<0||score>(track.long?400000:100000)||typeof data!=='string'||data.length!==count*4)return null
 const rows=[origin()]
 for(let i=1;i<=count;i++){
  let bits=0
  for(let k=(i-1)*4;k<i*4;k++){
   const val=alphabet.indexOf(data[k])
   if(val<0)return null
   bits=(bits<<6)|val
  }
  const prev=rows[i-1],z=i*track.length/count,dt=(bits>>14)/256
  const dx=((bits>>5&511)-256)/8,x=bend(z,track.ski)+dx,h=(bits&31)/6
  // Keep malformed imports out of the scene and off the leaderboard.
  if(dt<.035||dt>2.8||abs(dx)>shoulder(z,track.ski)+.1||
     abs(prev.x-x)>dt*(track.long?17:15.9)+.23+(track.long?.63*(z-prev.z):0)||(!track.ski&&h!==0)||h>4.667||
     (i<count&&abs(prev.h-h)>dt*14+.23))return null
  rows.push({z,t:prev.t+dt,x,h})
 }
 const duration=rows[count].t
 if(duration<track.length/48||duration>track.length*.61||rows[count].h!==0)return null
 return {rows,duration,score}
}

// Whitelist the fixed layouts. Validate the size before decoding and
// reconstruct each record so imported, unrelated properties are not retained.
export function cleanCourseGhosts(input){
 const out={}
 if(!input||typeof input!=='object'||Array.isArray(input))return out
 for(const kind of ['horse','ski'])for(const id of kind==='ski'?[0,1,2,'Free','Roam','Distance']:[0,1,2,'Free']){
  const key=kind+id
  if(!Object.hasOwn(input,key))continue
  const track=courseLayout(kind,id==='Roam'||id==='Distance'?3:id==='Free'?0:id,id==='Free'||id==='Roam')
  const item=input[key]
  if(unpack(item,track)){
   out[key]={v:1,route:key,data:item.data,score:item.score}
   if(item.enabled===true)out[key].enabled=true
  }
 }
 return out
}
const timeAt=(rows,z,spacing)=>{
 const u=clamp(z/spacing,0,rows.length-1)
 const i=min(rows.length-2,floor(u))
 return mix(rows[i].t,rows[i+1].t,u-i)
}
export function createGhost(track,book){
 const key=route(track),count=samples(track),spacing=track.length/count
 const best=unpack(book[key],track),current=[origin()]
 let prev=origin(),lap=0,delta=0,improved=false
 function sample(p){
  while(current.length<=count){
   const z=current.length*track.length/count
   if(p.z<z)break
   const f=clamp((z-prev.z)/max(1e-7,p.z-prev.z))
   current.push({z,x:mix(prev.x,p.x,f),t:mix(prev.t,p.elapsed,f),h:mix(prev.h,p.h,f)})
  }
  if(best&&p.k>lap){
   const q=track.checkpoints[p.k-1]
   const f=clamp((q.d-prev.z)/max(1e-7,p.z-prev.z))
   delta=mix(prev.t,p.elapsed,f)-timeAt(best.rows,q.d,spacing)
   lap=p.k
  }
  prev.x=p.x;prev.z=p.z;prev.h=p.h;prev.t=p.elapsed
 }
 function finish(p){
  if(!p.finished||current.length!==count+1)return
  if(best)delta=p.elapsed-best.duration
  if(best&&(p.points<best.score||p.points===best.score&&round(p.elapsed*256)>=round(best.duration*256)))return
  const saved=pack(current,track,p.points)
  if(saved&&unpack(saved,track)){
   if(book[key]?.enabled===true)saved.enabled=true
   book[key]=saved
   improved=true
  }
 }
 function distanceAt(t){
  if(!best||t<=0)return 0
  if(t>=best.duration)return track.length
  let lo=0,hi=count
  while(hi-lo>1){
   const i=(lo+hi)>>1
   if(best.rows[i].t<=t)lo=i
   else hi=i
  }
  const {rows}=best
  return spacing*(lo+(t-rows[lo].t)/(rows[hi].t-rows[lo].t))
 }
 function point(z,target){
  const u=clamp(z/spacing,0,count)
  const i=min(count-1,floor(u)),a=best.rows[i],b=best.rows[i+1]
  const x=mix(a.x,b.x,u-i)
  target.set(x,height(x,z,track.ski)+mix(a.h,b.h,u-i),-z)
  return target
 }
 return {
  best,sample,finish,distanceAt,point,key,
  get record(){return book[key]},
  get improved(){return improved},
  get lap(){return lap},
  get delta(){return delta}
 }
}

// A folded paper bird follows the recorded clock. The quieter broken line
// ahead is projected by distance, so a faster player can still study the path.
// All meshes belong to the stage and are released by its normal disposal.
export function paperBird(stage,pace,track){
 const group=new T.Group()
 const wing=new T.BufferGeometry(),v=new Float32Array(27)
 const attr=new T.BufferAttribute(v,3).setUsage(T.DynamicDrawUsage)
 wing.setAttribute('position',attr)
 wing.setAttribute('color',new T.Float32BufferAttribute([.02,.42,.63,1,.85,.26,.03,.85,.83,1,1,.84,.01,.31,.69,1,.62,.12,.09,.99,.74,.96,.98,.88,.05,.71,.69],3))
 wing.setIndex([0,1,2,2,1,3,1,4,3,4,5,3,3,6,2,1,7,4,1,8,0])
 const bird=new T.Mesh(wing,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false}))
 bird.frustumCulled=false;bird.renderOrder=6
 const geom=new T.BufferGeometry(),n=42,dots=new Float32Array(n*12),col=[],ix=[]
 const pos=new T.BufferAttribute(dots,3).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<n;i++){
  const j=i*4
  ix.push(j,j+1,j+2,j,j+2,j+3)
  const rgb=i<11?[1,.73,.17]:track.ski?[.004,.35,.52]:[.02,.96,.93]
  for(let k=0;k<4;k++)col.push(...rgb)
 }
 geom.setIndex(ix);geom.setAttribute('position',pos);geom.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const ribbon=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}))
 ribbon.frustumCulled=false;ribbon.renderOrder=5
 group.add(ribbon,bird);stage.add(group)
 const a=new T.Vector3(),b=new T.Vector3()
 function draw(p){
  const d=pace.distanceAt(p.elapsed),z=p.z
  pace.point(d,a);pace.point(min(track.length,d+.47),b)
  const wingLift=sin(p.elapsed*8)*.35
  const rise=track.ski?.83:1.46
  attr.array.set([-.83,.19+wingLift,.23,-.14,.017,-.21,-.29,.05,.31,0,-.129,.27,.15,.017,-.21,.84,.19+wingLift,.23,
    .07,.23,.75,0,.136,-.72,-.53,.04,.17])
  attr.needsUpdate=true
  bird.rotation.set(.04,-Math.atan2(b.x-a.x,max(.01,a.z-b.z)),.071*cos(4*p.elapsed))
  bird.position.copy(a);bird.position.y+=rise+.08*sin(p.elapsed*5)
  const gap=Math.hypot(p.x-a.x,z-d)
  bird.visible=d>z-.84&&d<z+68&&gap>1.49&&p.elapsed<pace.best.duration
  bird.material.opacity=clamp((gap-1.49)*.56)*.93
  for(let i=0;i<n;i++){
   const trail=i<11
   const s=trail?d-(i+1)*.38:Math.ceil((z+1.1)*.8)*1.25+(i-11)*1.25
   if(s<0||s>=track.length||trail&&!bird.visible){dots.fill(0,i*12,i*12+12);continue}
   const e=min(track.length,s+(trail?.26:.76))
   pace.point(s,a);pace.point(e,b)
   const w=trail?.08*(1-i/12):.056+.0017*(i-11)
   const y=trail?rise*(1-i/16):.112
   const j=i*12
   dots[j]=a.x-w;dots[j+1]=a.y+y;dots[j+2]=-s
   dots[j+3]=a.x+w;dots[j+4]=a.y+y;dots[j+5]=-s
   dots[j+6]=b.x+w;dots[j+7]=b.y+y;dots[j+8]=-e
   dots[j+9]=b.x-w;dots[j+10]=b.y+y;dots[j+11]=-e
  }
  pos.needsUpdate=true
 }
 return {group,draw}
}
