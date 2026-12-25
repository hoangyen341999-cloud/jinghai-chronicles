import {cloudsAt,court} from './cloud-map.js'
import {inside} from './solid.js'

// Positions on the high terrace cannot be routed through the ocean below.
// Keep a one-metre grid in memory only while the cloud court is in use.
export function cloudWalk(walls){
 const nodes=new Map()
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function free(x,z,margin=.64){
  const y=cloudsAt(x,z,court.y+4)
  if(y===null||walls.some(q=>inside(q,x,y,z,margin,1.8)))return false
  // The turn begins a little before the centre of a waypoint. Reserve a
  // wheelbase at exposed edges, including both sides of the stair opening.
  const pad=(margin-.26)*1.4
  return pad<=0||cloudsAt(x+pad,z,73)!=null&&cloudsAt(x-pad,z,73)!=null&&cloudsAt(x,z+pad,73)!=null&&cloudsAt(x,z-pad,73)!=null
 }
 function node(x,z){
  const key=x+512*z
  if(!nodes.has(key))nodes.set(key,free(x,z)?{x,z}:null)
  return nodes.get(key)
 }
 function clear(a,b){
  const n=Math.ceil(gap(a,b)*4)
  for(let i=1;i<=n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,Math.min(.66,.26+.08*i,.26+.08*(n-i))))return false
  return true
 }
 return (a,b)=>{
  if(!free(b.x,b.z,.26))return []
  if(clear(a,b))return [b]
  const open=new Set([a]),seen=new Set(),prev=new Map(),cost=new Map([[a,0]])
  const rank=q=>cost.get(q)+gap(q,b)
  while(open.size){
   let u=null
   for(const v of open)if(!u||rank(v)<rank(u))u=v
   seen.add(u);open.delete(u)
   if(gap(u,b)<1.8&&clear(u,b)){
    const path=[b]
    for(let q=u;q;q=prev.get(q))path.push(q)
    const result=[]
    for(let i=path.length-1;i>0;){
     let j=0
     while(j<i-1&&!clear(path[i],path[j]))j++
     result.push(path[j]);i=j
    }
    return result
   }
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
    const v=node(Math.round(u.x)+dx,Math.round(u.z)+dz)
    if(!v||seen.has(v))continue
    const next=cost.get(u)+gap(u,v)
    if(next>=(cost.get(v)??Infinity)||!clear(u,v))continue
    prev.set(v,u);cost.set(v,next);open.add(v)
   }
  }
  return []
 }
}

// Link clear stretches of sky. A flyer can arrive from under the hanging
// rock, from a gallery or above the ridge. Floor and roof checks must use
// the same altitude as the flight model.
export function palaceFlight(p,obstacles,mounted=false){
 const walls=obstacles.filter(q=>q.h>46&&Math.abs(q.x-court.x)<46&&Math.abs(q.z-court.z)<46)
 const h=mounted?3.3:1.89,r=mounted?.73:.39
 const point=(x,y,z)=>({x:x+court.x,y,z:z+court.z})
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
 const aim=point(0,77,30)
 function clear(a,b){
  const n=Math.max(1,Math.ceil(distance(a,b)/.39))
  const region=walls.filter(q=>Math.min(a.y,b.y)<q.h+.23&&Math.max(a.y,b.y)+h+.13>q.low&&
   q.x+q.r+r+.28>Math.min(a.x,b.x)&&q.x-q.r-r-.28<Math.max(a.x,b.x)&&
   q.z+q.r+r+.28>Math.min(a.z,b.z)&&q.z-q.r-r-.28<Math.max(a.z,b.z))
  for(let i=1;i<=n;i++){
   const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t
   const margin=Math.min(i*.03,.22)
   if(region.some(q=>inside(q,x,y-margin,z,r+margin,h+2*margin)))return false
   const floor=cloudsAt(x,z,y)
   if(floor!==null&&y<floor-.06)return false
  }
  return true
 }
 if(clear(p,aim))return [aim]
 const marks=[aim],put=(x,y,z)=>marks.push(point(x,y,z))
 for(const side of [-1,1]){
  for(const x of [8,17,39])for(const z of [-40,-18,-6,18,39])for(const y of [47,81,95])put(side*x,y,z)
  for(const [x,z] of [[6,-5],[6,3],[6,-12],[30,0],[30,5],[37,0],[17,0],[2,-15],[0,3]])put(x*side,73,z)
  for(const z of [-40,-18,5,17,39])put(side*39,64,z)
 }
 for(const y of [47,76,94])for(const z of [-41,12,39])put(0,y,z)
 const cost=new Map([[p,0]]),prev=new Map(),open=new Set([p]),settled=new Set()
 const rank=u=>cost.get(u)+distance(u,aim)*1.28
 while(open.size){
  let v=null
  for(const m of open)if(!v||rank(m)<rank(v))v=m
  open.delete(v);settled.add(v)
  if(v===aim){
   const result=[]
   for(let m=v;m!==p;m=prev.get(m))result.unshift(m)
   return result
  }
  for(const m of marks){
   if(settled.has(m))continue
   const next=cost.get(v)+distance(v,m)+1.4
   if(next>=(cost.get(m)??Infinity)||!clear(v,m))continue
   prev.set(m,v);cost.set(m,next);open.add(m)
  }
 }
 return []
}
