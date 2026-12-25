// Walkable floors and flight corridors are shared by hand movement, camera,
// route planning and the field guide. Heights refer to the traveller's feet.
import {clamp} from './atlas.js'
const {min,max,sin,cos,atan2,hypot,abs,exp}=Math
export const distance=(p,q)=>hypot(p.x-q.x,p.z-q.z,p.y-q.y)
export const arc=(a,b)=>atan2(sin(a-b),cos(a-b))
const inside=(q,x,z,r=0)=>(q.x-x)**2+(q.z-z)**2<(q.r+r)**2
const top=(q,x,z)=>q.surface?.(x,z)??q.top??q.y
const hit=(o,x,y,z,padding=.36,h=1.58)=>y+h>(o.bottom??-999)&&inside(o,x,z,padding)&&y<top(o,x,z)-.028
const unit=(x,y,z)=>({x,y,z})
export function park(kind,g){
 const wood=kind==='tree',radius=wood?62:52,ceiling=wood?156:30
 const obs=g.obstacles,deck=g.pads
 function floor(x,z,under){
  let height=g.floor(x,z)
  for(const q of deck)if(inside(q,x,z)){
   const h=top(q,x,z)
   if(h<=under+.065&&h>height)height=h
  }
  for(const o of obs)if(inside(o,x,z,.008)){
   const h=top(o,x,z)
   if(h<=under+.065&&h>height)height=h
  }
  return height
 }
 function clear(x,y,z,padding=.36){
  return x*x+z*z<radius*radius&&y<=ceiling&&y>=g.floor(x,z)-.035&&!obs.some(o=>hit(o,x,y,z,padding))
 }
 function clearLine(a,b){
  // Keep margin for the chord between samples, including the thinnest stems.
  const n=Math.ceil(distance(a,b)/.22)
  for(let j=1;j<=n;j++){
   const f=j/n
   if(!clear(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a.z+(b.z-a.z)*f,.39))return false
  }
  return true
 }
 function move(p,dt,forward,right,lift,rush,free=false,boost=1){
  const length=max(1,hypot(forward,right)),approach=1-exp(-dt*13)
  const speed=p.air?(rush?20:10.6):(rush?9:5.35)
  const dx=(-sin(p.view)*forward+cos(p.view)*right)*speed/length
  const dz=(-cos(p.view)*forward-sin(p.view)*right)*speed/length
  p.vx+=(dx-p.vx)*approach;p.vz+=(dz-p.vz)*approach
  if(p.air)p.vy+=((lift*(wood?rush?26:15:9.1)*boost)-p.vy)*(1-exp(-dt*12))
  else p.vy=max(-19,p.vy-25*dt)
  const n=max(1,Math.ceil(hypot(p.vx,p.vy,p.vz)*dt/.22))
  for(let i=0;i<n;i++){
   let x=p.x+p.vx*dt/n,z=p.z+p.vz*dt/n
   // Follow a curved crown uphill on foot without stepping through it from below.
   let strideY=p.y
   if(!free){
    for(const q of deck)if(q.surface&&inside(q,p.x,p.z,.01)&&inside(q,x,z,.025)&&abs(top(q,p.x,p.z)-p.y)<.11&&p.vy<=0){
     const height=top(q,x,z)
     if(abs(height-p.y)<.43)strideY=height
    }
    for(const o of obs)if(hit(o,x,strideY,z)){
     let u=x-o.x,v=z-o.z
     const k=(o.r+.364)/(hypot(u,v)||1)
     x=o.x+u*k;z=o.z+v*k
    }
   }
   const d=hypot(x,z)
   if(d>radius){x*=radius/d;z*=radius/d}
   if(free||!obs.some(o=>hit(o,x,strideY,z))){p.x=x;p.z=z;p.y=strideY}
   let y=p.y+p.vy*dt/n
   if(p.vy>0&&!free){
    for(const o of obs)if(hit(o,p.x,y,p.z)&&p.y+1.58<=(o.bottom??-999)+.01){
     y=o.bottom-1.58;p.vy=0
    }
   }
   const base=floor(p.x,p.z,p.y)
   if(y<base||y<=base+.03&&p.vy<=0){
    y=base;p.vy=0
    if(lift<0)p.air=false
   }
   if(y>=ceiling){y=ceiling;p.vy=min(p.vy,0)}
   p.y=y
  }
  const v=hypot(p.vx,p.vz)
  if(v>.1)p.yaw+=arc(atan2(-p.vx,-p.vz),p.yaw)*(1-exp(-dt*12))
  p.run=clamp(v/6)
 }
 function camera(a,b){
  // Stop the chase arm on the near side of a trunk or a mushroom cap.
  const n=Math.ceil(distance(a,b)/.16)
  for(let j=1;j<=n;j++){
   const f=j/n,x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f,z=a.z+(b.z-a.z)*f
   if(y<g.floor(x,z)+.23||obs.some(o=>hit(o,x,y-.14,z,.17,.28)))return max(.015,(j-1.5)/n)
  }
  return 1
 }
 // Shortest corridor on a local 3D lattice. Re-test every shortcut with the
 // avatar's full clearance so curved trunks cannot be crossed on diagonals.
 function route(from,to){
  const h=1.58,v=wood?2.7:1.58
  const costs=new Map(),heap=[]
  function push(node){
   let j=heap.length
   while(j>0){
    const k=(j-1)>>1
    if(heap[k].rank<=node.rank)break
    heap[j]=heap[k];j=k
   }
   heap[j]=node
  }
  function pop(){
   const result=heap[0],last=heap.pop()
   if(heap.length){
    let j=0
    while(j*2+1<heap.length){
     let k=j*2+1
     if(k+1<heap.length&&heap[k+1].rank<heap[k].rank)k++
     if(last.rank<=heap[k].rank)break
     heap[j]=heap[k];j=k
    }
    heap[j]=last
   }
   return result
  }
  const origin={...unit(from.x,from.y,from.z),i:0,j:0,k:0,cost:0,rank:0,key:0}
  push(origin);costs.set(0,0)
  let best=origin,dist=distance(origin,to)
  const steps=[[0,1,0],[0,-1,0]]
  for(const i of [-1,0,1])for(const k of [-1,0,1])if(i||k)for(const j of [0,1,-1])steps.push([i,j,k])
  for(let t=0;t<4200&&heap.length;t++){
   const q=pop()
   if(costs.get(q.key)<q.cost)continue
   const d=distance(q,to)
   if(d<dist){best=q;dist=d}
   if(d<2.53&&q.y>to.y-.85){best=q;break}
   for(const [u,w,s] of steps){
    const i=q.i+u,j=q.j+w,k=q.k+s,key=i*65536+j*256+k
    const cost=q.cost+hypot(u*h,w*v,s*h)
    if((costs.get(key)??Infinity)<=cost+.001)continue
    const p=unit(origin.x+h*i,origin.y+v*j,origin.z+h*k)
    if(!clear(p.x,p.y,p.z)||!clearLine(q,p))continue
    costs.set(key,cost)
    push({...p,i,j,k,key,cost,rank:cost+1.2*distance(p,to),prev:q})
   }
  }
  const raw=[]
  while(best.prev){raw.unshift(unit(best.x,best.y,best.z));best=best.prev}
  const pts=[]
  let last=origin,i=0
  while(i<raw.length){
   let j=raw.length-1
   while(j>i&&!clearLine(last,raw[j]))j--
   pts.push(last=raw[j]);i=j+1
  }
  return pts
 }
 return {move,clear,floor,camera,route,ceiling,radius}
}
export function traveller(g){
 return {x:0,z:15,y:g.floor(0,15),view:0,pitch:.075,yaw:0,air:false,vx:0,vy:0,vz:0,run:0}
}
export function follow(p,path,dt,speed){
 let stride=speed*dt
 const x=p.x,y=p.y,z=p.z
 while(path.length&&stride>0){
  const aim=path[0],d=distance(p,aim)
  if(d<=stride){Object.assign(p,aim);path.shift();stride-=d}
  else{
   p.x+=(aim.x-p.x)*stride/d;p.z+=(aim.z-p.z)*stride/d;p.y+=(aim.y-p.y)*stride/d
   break
  }
 }
 p.vx=p.vz=p.vy=0;p.air=true;p.run=path.length?1:0
 if(hypot(x-p.x,z-p.z)>.005)p.yaw+=arc(atan2(x-p.x,z-p.z),p.yaw)*(1-exp(-dt*9))
 if(path.length){
  const tilt=atan2(p.y-y,hypot(x-p.x,z-p.z))
  p.pitch+=(clamp(tilt*.48,-.67,.46)-p.pitch)*(1-exp(-dt*3))
  p.view+=arc(p.yaw,p.view)*(1-exp(-dt*4))
 }
}
