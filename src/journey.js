import {constrain} from './solid.js'
import {bounds} from './regions.js'
import {terrain,floor,around,bridge,sites,islands,lookup,field,paths,origin,center,clamp,mix,smooth,TAU,dist,reach} from './atlas.js'
const {sin,cos,abs,exp,PI,hypot,atan2,max,min}=Math
export function angleDiff(a,b){return Math.atan2(sin(a-b),cos(a-b))}
// Walk around the outer pillars and lanterns where a straight road clips a courtyard.
// Store each bend once so the return walk follows the same line in reverse.
const campusBends={
 'music-tree':[[-30,25],[-38,26]],
 'he-dye':[[-40,-6]],
 'archery-rest':[[40,6]],
 'rest-ward':[[36,24]]
}
export function routeTo(a,b){
 const nodes=[origin,center,...sites],n=nodes.length
 function nearest(p){return nodes.reduce((best,q,i)=>dist(p,q)<dist(p,nodes[best])?i:best,0)}
 const start=nearest(a),end=nearest(b)
 if(dist(a,b)<14||dist(a,nodes[start])>20||dist(b,nodes[end])>17)return [b]
 let cost=Array(n).fill(Infinity),from=Array(n).fill(-1),open=new Set(nodes.map((_,i)=>i))
 cost[start]=0
 while(open.size){
  let i=[...open].reduce((k,j)=>cost[j]<cost[k]?j:k)
  open.delete(i);if(i===end||!isFinite(cost[i]))break
  for(let p of paths){
   let j=p.i===i?p.j:p.j===i?p.i:-1
   if(j<0||!open.has(j))continue
   let v=cost[i]+p.l
   if(v<cost[j]){cost[j]=v;from[j]=i}
  }
 }
 let line=[b]
 for(let i=end;i>=0;i=from[i])if(dist(b,nodes[i])>.6&&dist(a,nodes[i])>2.5)line.unshift(nodes[i])
 let prev=nodes[start]
 return line.flatMap(q=>{
  const next=q===b&&dist(q,nodes[end])<=.6?nodes[end]:q
  const mid=campusBends[prev.id+'-'+next.id]||campusBends[next.id+'-'+prev.id]?.slice().reverse()
  prev=next
  return mid?[...mid.map(([x,z])=>({x,z})),q]:[q]
 })
}
export function newWalker(last){
 const l=last||{}
 const p={x:clamp(l.x??0,bounds.west,bounds.east),z:clamp(l.z??31.8,bounds.north,bounds.south),yaw:l.yaw||0,view:l.view||0,pitch:l.pitch??-.216,zoom:l.zoom??5.48,run:0,vx:0,vz:0,vy:0,fly:0,on:true,boat:false,riding:false,sprint:0,leap:0,boost:0,way:[],approach:0,target:'',stuck:0}
 p.y=floor(p.x,p.z,l.y);p.boat=p.y<.21
 return p
}
export function snap(p){return {map:3,x:p.x,z:p.z,y:p.y,yaw:p.yaw,view:p.view%TAU,pitch:p.pitch,zoom:p.zoom}}
export function teleport(p,q){
 let a=atan2(-q.x,-q.z)
 if(q===origin||q.id==='show'||q.id==='tree')a=0
 if(q.id==='shu')a=atan2(-5.3,-3.75)
 if(q.region)a=q.view
 if(q.tint)a=q.id==='west'?.67:0
 if(q.id==='tree')a=-.33+PI
 if(q.id==='plaza'||q===center)a=0
 Object.assign(p,newWalker({x:q.x,z:q.z,y:q.y,yaw:a,view:a,zoom:q.region?7.52:5.5,pitch:q.region?-.16:-.18}))
}
export function cancel(p){p.way=[];p.target='';p.stuck=0;p.approach=0}
export function steer(p,q){
 p.way=q.id?routeTo(p,q):[q];p.target=q.id||'';p.stuck=0;p.approach=0
}
export function jump(p,level=1){
 if(p.riding)return
 if(p.on){p.vy=p.boat?7.8:7;p.on=false;p.leap=1;p.boat=false;return true}
 if(p.leap<2){p.leap=2;p.vy=level>=3?9.7:6.8;return true}
 p.leap=p.leap===3?2:3
 return true
}
export function stepWalk(p,input,dt,bonus=0,blockers=[]){
 if(dt<=0)return ''
 const count=Math.max(1,Math.ceil(dt*(input.horse?64:36)))
 let id=''
 for(let j=0;j<count&&!id;j++)id=walkSlice(p,input,dt/count,bonus,blockers)
 return id
}
function walkSlice(p,input,dt,bonus,blockers){
 const {forward=0,right=0,sprint=false}=input
 let l=hypot(forward,right)
 let dx=-sin(p.view)*forward+cos(p.view)*right,dz=-cos(p.view)*forward-sin(p.view)*right
 if(l>.01){cancel(p);dx/=max(1,l);dz/=max(1,l)}
 let arrived=''
 if(p.way.length){
  let q=p.way[0],d=dist(q,p)
  if(d<(p.way.length===1?.49:.82)){
   p.way.shift()
   if(!p.way.length){arrived=p.target;cancel(p)}
  }
  if(p.way.length){
   q=p.way[0];d=dist(q,p)||1;dx=(q.x-p.x)/d;dz=(q.z-p.z)/d
   if(p.target&&p.approach<=0){p.view+=angleDiff(atan2(-dx,-dz),p.view)*(1-exp(-dt*3.8))}
  }
 }
 p.boost=max(0,p.boost-dt);p.approach=max(0,p.approach-dt)
 let speed=(input.horse?(sprint||p.boost>0||p.target?17:9.8):sprint||p.boost>0||p.target?9.65:5.4)*(1+bonus*.014)
 if(p.boat||p.fly)speed*=1.22
 else if(!input.horse)speed*=input.pace||1
 if(input.horse&&input.hoof)speed*=1.2
 let damp=1-exp(-dt*14)
 p.vx+=(dx*speed-p.vx)*damp;p.vz+=(dz*speed-p.vz)*damp
 if(hypot(p.vx,p.vz)>.25)p.yaw+=angleDiff(atan2(-p.vx,-p.vz),p.yaw)*(1-exp(-dt*12))
 const oldX=p.x,oldZ=p.z
 p.x=clamp(p.x+dt*p.vx,bounds.west,bounds.east);p.z=clamp(p.z+dt*p.vz,bounds.north,bounds.south)
 const oldY=p.y
 if(!input.phase)constrain(p,blockers,oldX,oldZ,oldY,input.horse?.58:.26,input.horse?2.76:1.76)
 if(bridge(p.x,p.z)&&abs(oldX)<=1.94&&p.on&&p.z>6.35&&p.z<24.5)p.x=clamp(p.x,-1.92,1.92)
 const v=hypot(p.x-oldX,p.z-oldZ)/dt
 if(p.way.length&&v<.2)p.stuck+=dt;else p.stuck=0
 if(p.stuck>.55){
  const jam=blockers.find(q=>dist(p,q)<q.r+.14&&p.y<q.h&&!(p.y<q.low))
  if(jam&&p.target){
   // Approach a tangent ahead of the obstacle before resuming the route.
   const bearing=atan2(p.z-jam.z,p.x-jam.x),next=p.way[0]
   const turn=angleDiff(atan2(next.z-jam.z,next.x-jam.x),bearing)>0?1:-1
   const u=bearing+turn*.91,r=jam.r+1.44
   p.way.unshift({x:jam.x+r*cos(u),z:jam.z+r*sin(u)})
  }else{jump(p);if(p.way.length>1)p.way.shift();else if(!p.target)cancel(p)}
  p.stuck=-.36
 }
 const h=floor(p.x,p.z,p.y)
 if(p.on&&p.y>h+.61){p.on=false;p.leap=1}
 if(!p.on){
  p.vy-=18.6*dt
  if(p.leap===3||input.glide&&p.vy<0)p.vy=max(p.vy,bonus>=3?-1.11:-1.86)
  p.y+=dt*p.vy
  if(p.y<=h){p.on=true;p.y=h;p.vy=0;p.leap=0}
 }else p.y=mix(p.y,h,1-exp(-dt*27))
 if(p.y<h-.08)p.y=h
 if(!input.phase&&!p.on){
  constrain(p,blockers,oldX,oldZ,oldY,input.horse?.58:.26,input.horse?2.76:1.76)
  if(p.y>=oldY&&p.vy===0&&p.y>h+.25){p.on=true;p.leap=0}
 }
 p.boat=p.on&&h<.18
 p.fly=mix(p.fly,!p.on&&(p.leap===3||input.glide&&p.vy<0)?1:0,1-exp(-dt*9))
 p.run=mix(p.run,min(1,v*.124),1-exp(-dt*12))
 return arrived
}

