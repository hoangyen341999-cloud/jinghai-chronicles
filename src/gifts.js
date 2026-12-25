import * as T from 'three'
import {calfNear,stroke} from './whale-motion.js'
import {TAU,clamp,random} from './atlas.js'
import {Batch,gold,cream} from './craft.js'
const {sin,cos,PI}=Math

export function gifts(scene,whale,halo){
 const rng=random(8372),kites=[],pod=[],flutters=[]
 const lights=new Batch()
 for(let j=0;j<45;j++){
  const a=rng()*TAU,r=10+rng()*52,x=cos(a)*r,z=sin(a)*r-14,y=rng()*24
  lights.pole(x,y,z,.76,.25,0xffb03f,.37,6)
  lights.pole(x,y+.76,z,.15,.37,0xffc75a,.23,6)
  lights.pole(x,y-.05,z,.094,.24,0xcf4c1a,.25,6)
 }
 const lamp=lights.mesh(undefined,false,false)
 lamp.material.emissive.set(0x8a3712);scene.add(lamp)
 const specs=new Float32Array(3*32),geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(specs,3))
 const stars=new T.Points(geo,new T.PointsMaterial({color:0xffdc76,size:.24,map:halo,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 stars.frustumCulled=false;scene.add(stars)
 function addWhale(scale){
  const group=whale.group.clone()
  group.scale.setScalar(scale);scene.add(group);return group
 }
 for(let j=0;j<2;j++){
  const moth=new T.Group()
  for(let sign of [-1,1]){
   let w=new Batch(),l=sign*.117
   w.ball(l*.48,.013,-.023,.071,.009,.046,j?0xffcf5c:0x83f3e1,9,3)
   w.ball(l*.28,0,.038,.045,.01,.037,j?0xff9350:0xbefbff,7,3)
   w.rod([0,0,-.04],[l*.8,.037,-.096],.003,.005,cream,4)
   const a=w.mesh(undefined,false,false)
   a.material.emissive.set(j?0xc8851a:0x2e9d9c)
   moth.add(a)
  }
  scene.add(moth);flutters.push(moth)
 }
 let advance=0
 return function(t,p,rank,night,ride){
  for(let i=0;i<2;i++){
   const m=flutters[i]
   m.visible=rank>1&&!ride
   if(!m.visible)continue
   let a=t*(1.09+.15*i)+i*PI
   m.position.set(p.x+.81*cos(a),p.y+1.42+.4*sin(t*2.41+i*2),p.z+.78*sin(a))
   m.rotation.y=-a-PI/2
   m.children.forEach((c,j)=>c.rotation.z=(j?1:-1)*(.42+.73*sin(31*t+i)))
  }
  lamp.visible=rank>=5
  if(lamp.visible){lamp.position.y=6.3+sin(t*.088)*3.2;lamp.rotation.y=t*.023;lamp.material.emissiveIntensity=.6+night}
  stars.visible=rank>=6&&!ride
  if(stars.visible){
   for(let i=31;i>=1;i--)for(let k=0;k<3;k++)specs[i*3+k]=specs[(i-1)*3+k]+(k===1?.005:0)
   if(Math.hypot(p.x-specs[0],p.z-specs[2])>4)for(let i=0;i<32;i++)specs.set([p.x,p.y+1,p.z],3*i)
   specs.set([p.x+sin(p.yaw)*.38+.16*sin(t*7),p.y+1+.15*sin(t*5),p.z+cos(p.yaw)*.38],0)
   geo.attributes.position.needsUpdate=true;stars.material.opacity=.18+.82*p.run
  }
  if(rank>6&&!pod.length)pod.push(addWhale(.064))
  if(rank>=9&&pod.length<4)for(let i=0;i<3;i++)pod.push(addWhale(.48+i*.23))
  const dt=t-advance;advance=t
  pod.forEach((m,i)=>{
   if(i===0){
    m.visible=!ride
    calfNear(m,p,t,dt)
   }else{
    const a=t*.023+i*1.82
    m.position.set(59*cos(a),28+4.7*sin(t*.083+i*1.75),-16+58*sin(a))
    m.rotation.set(.026*cos(.42*t+i),Math.atan2(58*cos(a),59*sin(a)),-.067*cos(t*.083+i*1.75),'YZX')
   }
   stroke(m,t,0,i*1.32+1.73)
  })
 }
}
