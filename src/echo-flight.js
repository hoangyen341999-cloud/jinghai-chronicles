import * as T from 'three'
import {stroke} from './whale-motion.js'
import {clamp} from './atlas.js'
const {sin,cos,min,max,PI}=Math

export function echoFlight(scene,whale,halo){
 let camera,score,screen=0,depth=0,top=.54
 let second,gold,jade,phrase=0,beat=0,on=false,still=false,pitch=0,answer=false
 const pivot=new T.Group(),offset=new T.Vector3(),pos=new T.Vector3()
 scene.add(pivot)
 function garland(tint){
  const geo=new T.BufferGeometry()
  const xyz=new T.Float32BufferAttribute(new Float32Array(3*120),3)
  geo.setAttribute('position',xyz)
  const m=new T.Points(geo,new T.PointsMaterial({map:halo,size:.66,opacity:.84,transparent:true,depthWrite:false,color:tint,blending:T.AdditiveBlending}))
  m.frustumCulled=false
  pivot.add(m)
  return m
 }
 function prepare(){
  second=whale.group.clone();second.scale.setScalar(.54)
  pivot.add(second);gold=garland(0xffce66);jade=garland(0x48f7ff)
 }
 function show(enabled,time,reduce){
  if(enabled&&!second)prepare()
  if(!enabled&&on&&camera)camera.updateProjectionMatrix()
  score=null;screen=depth=0
  on=pivot.visible=enabled;beat=-50;still=reduce
  phrase=time
 }
 function ring(note,other,at){pitch=note;answer=other;beat=at}
 function shoot(light,from,to,age,dir){
  const a=light.geometry.attributes.position
  light.visible=age<2.45&&!still
  if(!light.visible)return
  light.material.opacity=(1-clamp((age-1.6)/.85))*.92
  for(let i=0;i<a.count;i++){
   const u=i/a.count,t=clamp(age*2.3-u*.75)
   const angle=7.92*i+t*5,w=.13+u*.63
   const dy=(1.6+pitch*.32)*sin(PI*t)*dir
   a.setXYZ(i,from.x+t*(to.x-from.x)+w*sin(angle),from.y+(to.y-from.y)*t+dy+w*cos(angle),from.z+(to.z-from.z)*t+.5*sin(angle))
  }
  a.needsUpdate=true
 }
 const star=new T.Vector3(),tail=new T.Vector3()
 function frame(cam,t){
  if(!on)return
  const w=whale.group,elapsed=still?0:t-phrase,age=t-beat
  pivot.position.copy(w.position)
  pivot.rotation.set(0,w.rotation.y,0)
  const a=cam.aspect,slim=a<.96,short=innerHeight<540
  if(screen!==innerWidth||depth!==innerHeight||!score){
   score=document.querySelector('.echoPage')
   screen=innerWidth;depth=innerHeight
   top=clamp((score?.getBoundingClientRect().top||depth*.52)/depth,.22,.88)
  }
  // In local space the adult faces -X. Keep two silhouettes apart and
  // follow them around the island without disturbing the travel camera.
  const tilt=.105*sin(elapsed*.158)
  second.position.set(-22.6+1.45*sin(elapsed*.224),-2.2+.47*sin(elapsed*.584),4.9+.91*cos(elapsed*.248))
  second.rotation.set(.04,tilt,.089*sin(elapsed*.438)-(answer&&!still?.14*sin(PI*clamp(age*1.4)):0),'YZX')
  stroke(second,elapsed,0,1.6)
  const span=max(63/a,21/top)/(2*Math.tan(cam.fov*PI/360))
  const q=-.21+tilt
  offset.set(span*sin(q),span*.15,span*cos(q)).applyQuaternion(pivot.quaternion)
  pos.set(-3.4,0,0).applyQuaternion(pivot.quaternion).add(pivot.position)
  cam.position.copy(pos).add(offset)
  cam.lookAt(pos)
  // An off-axis projection puts the horizon behind the performance. Reset
  // on leaving so the normal travel, shooting and flight cameras stay centred.
  camera=cam
  cam.projectionMatrix.elements[9]=top-1+(slim?.082:short?.02:0)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  star.set(-7.68,6.93,.15);tail.copy(second.position);tail.y+=1.25
  shoot(gold,star,tail,answer?9:age,1)
  shoot(jade,tail,star,answer?age:9,1)
 }
 return {frame,show,ring,get active(){return on}}
}
