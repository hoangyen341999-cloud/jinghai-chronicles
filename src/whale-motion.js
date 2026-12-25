import * as T from 'three'
import {clamp} from './atlas.js'
import {station} from './whale-profile.js'
const {sin,cos,abs,hypot,atan2,min,max,PI,exp}=Math
export const skyWhaleScale=2.02

// Position and facing use the very same ellipse. Height, pitch and bank
// change on a slower cycle than the stroke of either flipper.
export function whaleCourse(group,time,ride=false){
 const phase=time*.032+.056*sin(time*.057)+1.32
 const vx=-39*sin(phase),vz=22*cos(phase+.34)
 const offset=2.65*sin(time*.115)+.93*sin(time*.173+.27)
 const ascent=.305*cos(time*.115)+.161*cos(time*.173+.27)
 group.position.set(39*cos(phase),(ride?48:39.3)+offset,-27+22*sin(phase+.34))
 group.rotation.set(.022*cos(time*.264)+.018*sin(phase),atan2(vz,-vx),-.144*ascent+.013*cos(time*.427),'YZX')
 group.scale.setScalar(skyWhaleScale)
}

export function stroke(group,t,reply=0,offset=0){
 // A burst of movement is followed by a long, gliding recovery. Keep the
 // fluke's root fixed to the moving end of the spine in the hull shader.
 const [left,right,tail]=group.children
 const cycle=t*.563+offset+.218*sin(t*.197+offset)
 const launch=sin(cycle-.51)
 tail.rotation.z=.217*launch+.055*sin(2*cycle-.43)+.101*reply
 tail.rotation.x=.035*sin(cycle*.74+.42)
 tail.position.y=.64+.244*sin(t*.563-.52)
 tail.position.z=.093*sin(t*.331-.72)
 for(const sign of [-1,1]){
  const fin=sign<0?left:right
  const beat=cycle*.76+sign*.167
  fin.rotation.x=sign*(.135+.137*sin(beat)+.036*sin(beat*2-.72)-.132*reply)
  fin.rotation.y=sign*(.051*cos(beat+.98)-.037*reply)
  fin.rotation.z=.031*sin(beat-.59)
 }
}

// The calf trails a soft target so a player turning on the spot no longer
// teleports it through the cloak. Warp only between distant islands.
export function calfNear(group,p,t,now){
 const slim=innerWidth<innerHeight,reach=slim?1.13:1.64
 const yaw=p.yaw+sin(.459*t)*.216
 const lateral=reach+.17*sin(.383*t)
 const x=p.x+lateral*cos(yaw)+.58*sin(yaw),z=p.z-lateral*sin(yaw)+.58*cos(yaw)
 const y=p.y+1.61+.143*cos(t*.931)+.079*cos(t*.542)
 const ahead=group.position,dx=x-ahead.x,dz=z-ahead.z
 const warp=now<=0||now>.5||hypot(dx,dz,ahead.y-y)>9
 const step=warp?1:1-exp(-now*3.4)
 const face=p.yaw-PI/2+.091*sin(t*.382)
 const angle=group.rotation.y,diff=atan2(sin(face-angle),cos(face-angle))
 group.position.set(ahead.x+dx*step,ahead.y+(y-ahead.y)*step,ahead.z+dz*step)
 group.scale.setScalar(slim?.044:.064)
 group.rotation.set(.033*sin(.74*t),angle+diff*step,.059*sin(.937*t),'YZX')
}

// All measurements below are whale-local. The rider is modelled as an
// upright capsule; the radii grow with a mount, not with the whale.
export function whaleClearance(whale){
 const w=whale.group,at=new T.Vector3(),copy=new T.Vector3(),aim=new T.Vector3(),inv=new T.Quaternion()
 let side=1
 const scale=()=>w.scale.x
 const origin=new T.Vector3(),eye=new T.Vector3(),point=new T.Vector3(),finPoint=new T.Vector3(),jointInv=new T.Quaternion()
 // Sample each fin in its own moving coordinate frame. Its section follows
 // the tapered sweep of the rendered vane, inflated by the wave amplitude.
 function touchFin(a,wide,high,project){
  const tail=a.x>6.6,index=tail?2:a.z<0?0:1
  const joint=w.children[index]
  if(!joint||(!tail&&(a.x < -5.51||a.x>3.4||abs(a.z)<2.12)))return false
  const q=finPoint.copy(a).sub(joint.position).applyQuaternion(jointInv.copy(joint.quaternion).invert())
  const sign=tail?Math.sign(q.z)||1:index===0?-1:1
  const span=tail?4.35:5.22,z=sign*q.z
  if(z<-.19||z>span+wide)return false
  const u=clamp(z/span),tip=max(0,z-span)
  const spanX=(tail?.92+.72*sin(PI*u):.57+.53*sin(PI*u))*(1-u**4)**.72+.006
  const dx=q.x-(tail?1.02+3.3*u**1.82:4.74*u**1.83)
  const wx=spanX+wide+.151
  if(abs(dx)>=wx)return false
  const ridge=tail?.155+.73*u**1.7:-1.37*u+.39*sin(u*2*PI)
  const dy=q.y-ridge-clamp(dx,-spanX,spanX)*(tail?-.16:.43)
  const wy=spanX*(tail?.243:.31)+high+.13+.418*u*u
  const d=hypot(dy/wy,dx/wx,tip/(wide+.063))
  if(d>=1)return false
  if(project){
   if(d<.001)q.y+=wy
   else{
    const n=1/d-1
    q.x+=dx*n;q.y+=dy*n;q.z+=sign*tip*n
   }
   a.copy(q).applyQuaternion(joint.quaternion).add(joint.position)
  }
  return true
 }
 function contains(v){
  if(v.x< -9.21||v.x>14.2||abs(v.z)>8.25||v.y>7.12||v.y< -4.6)return false
  if(v.y>1.55&&v.x> -2.61&&v.x<6.34&&abs(v.z)<(v.x<2.7?2.29:1.72))return true
  if(v.x<=11.09){
   const section=station(v.x)
   if(hypot(v.z/(section.w+.132),(v.y-section.cy)/(section.h+.091))<1)return true
  }
  return touchFin(v,.12,.12,false)
 }
 function safeLens(focus,camera,p){
  const s=scale()
  if(abs(p.y-w.position.y)>s*12+17||hypot(p.x-w.position.x,p.z-w.position.z)>s*16+18)return
  origin.copy(toLocal(focus));eye.copy(toLocal(camera))
  if(contains(origin)){
   origin.copy(toLocal(p,1.01))
   if(contains(origin))return
  }
  const distance=origin.distanceTo(eye)
  const n=max(1,Math.ceil(distance/.26))
  for(let i=1;i<=n;i++){
   if(!contains(point.lerpVectors(origin,eye,i/n)))continue
   let low=(i-1)/n,hi=i/n
   for(let j=0;j<4;j++){
    const mid=(low+hi)*.5
    if(contains(point.lerpVectors(origin,eye,mid)))hi=mid
    else low=mid
   }
   const near=max(.019,low-.19/max(.13,distance))
   camera.lerpVectors(origin,eye,near).multiplyScalar(s).applyQuaternion(w.quaternion).add(w.position)
   return origin.multiplyScalar(s).applyQuaternion(w.quaternion).add(w.position)
  }
 }
 function toLocal(p,lift=0){
  inv.copy(w.quaternion).invert()
  return at.set(p.x,p.y+lift,p.z).sub(w.position).applyQuaternion(inv).divideScalar(scale())
 }
 function begin(p){side=toLocal(p).z<0?-1:1}
 // Rise outside the pectorals before crossing the brow. On approach from
 // behind, give the tower and trees on the back a wider berth.
 function meet(p,target){
  const r=toLocal(p)
  if(p.y>=target.y+1.6&&r.x < -3.24)return target
  const arc=r.x> -3.24?8.96:5.35
  const z=(abs(r.z)>3.8?Math.sign(r.z):side)*arc
  const approach=aim.set(-5.55,3.4,z).multiplyScalar(scale()).applyQuaternion(w.quaternion).add(w.position)
  return approach
 }
 function push(p,mounted=false){
  const s=scale()
  const lift=mounted?1.78:1.055
  if(hypot(p.x-w.position.x,p.z-w.position.z)>s*18||abs(p.y-w.position.y)>s*11+lift)return false
  const a=toLocal(p,lift)
  copy.copy(a)
  const wide=(mounted?1.35:.55)/s,high=lift/s
  touchFin(a,wide,high,true)
  // Round the nose instead of suddenly projecting a player crossing an
  // end cap to the middle of the next ring.
  const x=clamp(a.x,-9,11),section=station(x)
  if(abs(a.x-x)<wide){
   const radius=section.w+wide+.133,height=section.h+high+.061
   const z=a.z/radius,y=(a.y-section.cy)/height
   const end=(a.x-x)/wide,d=hypot(z,y,end)
   if(d<1){
    if(d<.001)a.z=radius
    else{
     a.y=section.cy+y*height/d;a.z=z*radius/d
     a.x=x+end*wide/d
    }
   }
  }
  // Village, lighthouse and tree occupy the rear part of the riding
  // surface. Keep the forward third free for landing and taking off.
  if(a.x> -2.65-wide&&a.x<6.5+wide&&a.y>1.38&&a.y<6.93+high){
   const zmax=(a.x<2.7?2.19:1.58)+wide
   if(abs(a.z)<zmax){
    const d=[a.x+2.65+wide,6.5+wide-a.x,zmax-abs(a.z),6.93+high-a.y]
    const face=d.indexOf(min(...d))
    if(face===0)a.x-=d[0]
    else if(face===1)a.x+=d[1]
    else if(face===2)a.z=(a.z<0?-1:1)*zmax
    else a.y+=d[3]
   }
  }
  if(copy.equals(a))return false
  // Remove inward velocity while keeping tangential motion for sliding.
  copy.sub(a).applyQuaternion(w.quaternion).normalize()
  const speed=max(0,copy.x*p.vx+copy.y*p.vy+copy.z*p.vz)
  p.vx-=copy.x*speed;p.vy-=copy.y*speed;p.vz-=copy.z*speed
  a.multiplyScalar(s).applyQuaternion(w.quaternion).add(w.position)
  p.x=a.x;p.y=a.y-lift;p.z=a.z
  return true
 }
 return {begin,meet,push,safeLens}
}
