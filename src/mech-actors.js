import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import sentinel from '../art/mech-fushan.glb'
import {createHero} from './traveler.js'
import {twoBone} from './portrait-motion.js'
import {disposeTree} from './craft.js'
const {sin,cos,PI,max,min,atan2}=Math
const smooth=v=>(v=max(0,min(1,v)),v*v*(3-2*v))
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
const direction=a=>atan2(-a.fx,-a.fz)
const vec=new T.Vector3(),qa=new T.Quaternion(),qb=new T.Quaternion(),qend=new T.Quaternion()
const solve=twoBone()

// A servo chooses the closest reachable wrist, preserving arm lengths. Rotate
// in the shoulder parent's basis even when the user edited limb proportions.
function reach(a,b,l,m,x,y,z,side,weight){
 qa.copy(a.quaternion);qb.copy(b.quaternion)
 vec.set(x,y,z)
 a.parent.worldToLocal(vec);vec.sub(a.position)
 solve(a,b,l,m,vec.x,vec.y,vec.z,side*.43,-1,.13)
 a.quaternion.slerp(qa,1-weight);b.quaternion.slerp(qb,1-weight)
}
export function heroAt(s,scene){
 const body=createHero(s.color||'#64342e',{...s,bareCape:true}),root=body.group
 scene.add(root)
 function update(g,time,dt,down,reduced){
  const h=g.hero,b=g.bot,a=h.act,key=a?.key,p=a?.phase||0,d=a?.side||-1
  const walking=min(.29,h.walk/8.06)
  root.position.set(h.x,0,h.z);root.rotation.y=direction(h)
  const motion=down?{action:'land',phase:.266,weight:down}:a?{action:key,phase:p,side:d}:
   {action:'guard',phase:.5,weight:h.guard?1:.855+.044*sin(time*4.29),side:-1}
  motion.grounded=true
  body.step(time,walking,0,dt,0,false,{motion,item:'none',grip:.92,speed:walking,reduced,expression:down>.54?'eyes':'calm'})
  const {head,torso}=body
  torso.rotation.x+=h.pitch-.29*down;torso.rotation.z+=h.roll
  head.rotation.y=-.82*torso.rotation.y-.125
  head.rotation.x+=.63*h.pitch-.205*down
  const hit=pulse(p,.282,.47,.543,.732)
  // Contact tracking only in the last third of the windup. The shoulder
  // and hips keep the costume's existing acceleration and recovery curves.
  for(const l of body.limbs){
   if(l.d===d&&key==='punch'&&hit>0){
    reach(l.arm,l.elbow,.293,.236,b.x-h.fx*.282,1.277,b.z-h.fz*.282,d,.91*hit)
   }
   if(l.d===d&&key==='kick'&&hit>0){
    const {thigh,knee,shoe}=l
    qa.copy(thigh.quaternion);qb.copy(knee.quaternion)
    vec.set(b.x-h.fx*.304,.965,b.z-h.fz*.304)
    thigh.parent.worldToLocal(vec);vec.sub(thigh.position)
    const foot=solve(thigh,knee,-knee.position.y,-shoe.position.y,vec.x,vec.y,vec.z,d*.44,1,.03)
    qend.copy(foot).invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(.194,0,-d*.285)))
    thigh.quaternion.slerp(qa,1-hit);knee.quaternion.slerp(qb,1-hit);shoe.quaternion.slerp(qend,hit)
   }
   if(!down&&(key!=='punch'||d!==l.d)){
    const guard=(h.guard?1:.843)*(key==='dodge'?.28:1)
    qa.setFromEuler(new T.Euler((h.guard?1.126:.962)-l.d*.16+.047*sin(time*4.3),-l.d*.079,l.d*.311,'YXZ'))
    qb.setFromEuler(new T.Euler((h.guard?1.99:1.87)+l.d*.159,l.d*.471,0,'YXZ'))
    l.arm.quaternion.slerp(qa,guard);l.elbow.quaternion.slerp(qb,guard)
   }
  }
  if(down){
   const rig=body.hip.parent
   rig.position.y-=.164*down
   for(const l of body.limbs){
    const lean=l.d===1
    const foot=solve(l.thigh,l.knee,-l.knee.position.y,-l.shoe.position.y,.04*l.d,.093-l.thigh.position.y-rig.position.y,lean?-.246:.333,.082*l.d,0,-1)
    l.shoe.quaternion.copy(foot).invert()
   }
  }
 }
 function strikingPoint(key,d,out){
  const part=body.limbs[d>0?1:0]
  return key==='kick'?part.shoe.localToWorld(out.set(0,-.038,-.166)):part.wrist.localToWorld(out.set(0,-.086,0))
 }
 return {update,root,strikingPoint,body}
}

function enamel(){
 const glow={value:0},flash={value:0},tint={value:new T.Color('#ffffff')}
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1})
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{lxGlow:glow,lxFlash:flash,lxTint:tint})
  shader.vertexShader='attribute vec4 _surface; varying vec4 finish; varying vec2 grain;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfinish=_surface;grain=uv;')
  shader.fragmentShader='uniform float lxGlow; uniform float lxFlash; uniform vec3 lxTint; varying vec4 finish; varying vec2 grain;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(finish.w>.8){
     float growth=grain.x*134.+sin(8.*grain.y+grain.x*3.)*1.81+sin(grain.y*17.+4.*grain.x)*.45;
     diffuseColor.rgb*=1.+.121*sin(growth)+.082*sin(growth*2.71+grain.y);
    }else if(finish.w>.25){diffuseColor.rgb*=lxTint;}
    if(finish.b>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.21,.029),lxGlow);
    totalEmissiveRadiance+=finish.b*diffuseColor.rgb*(1.13+1.7*lxGlow)+lxFlash*vec3(.269,.075,.016);`)
   .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=finish.x*.855;')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=finish.y;')
 }
 return {material,glow,flash,tint}
}
export async function fushan(scene){
 const data=typeof sentinel==='string'?await (await fetch(sentinel)).arrayBuffer():sentinel.buffer.slice(sentinel.byteOffset,sentinel.byteOffset+sentinel.byteLength)
 const {scene:root}=await new GLTFLoader().parseAsync(data,'')
 const parts={},coat=enamel()
 let original
 root.traverse(o=>{
  if(!o.isMesh)return
  parts[o.name]=o;original=o.material;o.material=coat.material;o.castShadow=true
 })
 original?.dispose()
 scene.add(root)
 const {Spine,Base,Mask,Crest,Rotor}=parts
 const sides=[-1,1].map(d=>Object.fromEntries(['Arm','Elbow','Fist','Thigh','Knee','Boot','Tassel'].map(k=>[k,parts[k+(d>0?'R':'L')]])))
 function update(g,time,dt,down,reduced,menu){
  const b=g.bot,h=g.hero,a=b.act,p=a?.phase||0,d=a?.side||1
  const wind=pulse(p,.011,.249,.306,.47),hit=pulse(p,.296,.488,.531,.827)
  const hammer=a?.key==='hammer',kick=a?.key==='kick',press=kick?0:hit
  const step=b.stride*5.35,walking=min(1,b.walk/1.15),breath=reduced?0:sin(time*3.2)
  const guard=g.protect>0?1:0,tell=a&&!a.hit?smooth(p*3.2):0
  root.rotation.y=menu?2.71+.112*sin(.43*time):direction(b)
  root.position.set(b.x,0,b.z)
  const height=.865+.008*breath-.034*wind-.025*walking*absWave(step)-.348*down
  Base.position.set(-d*kick*.047*hit,height,0)
  Base.rotation.set(0,0,0)
  Spine.rotation.set(-.071+b.pitch-.235*press+.166*hit*kick+.081*wind-.72*down,
   .253-.364*d*wind+.356*d*press+.095*walking*sin(step),b.roll+.068*d*wind+.136*d*hit*kick,'YXZ')
  Mask.rotation.set(.09+.76*b.pitch-.21*down,-.704*Spine.rotation.y+.157,-.46*b.roll)
  Rotor.rotation.z=time*.72+g.total*.855+(a?min(.5,p)*PI:0)
  Crest.rotation.set(.124*breath-1.18*b.pitch+.18*down,0,-.121*sin(time*2.9)-b.roll)
  coat.glow.value=tell;coat.flash.value=reduced?0:min(1,b.flash*7)
  if(g.level===2)coat.tint.value.setRGB(17.7,.31,.148)
  else if(g.level===3)coat.tint.value.setRGB(.32,.68,1.81)
  else coat.tint.value.setRGB(1,1,1)
  for(const sign of [-1,1]){
   const {Arm,Elbow,Fist,Thigh,Knee,Boot,Tassel}=sides[sign>0?1:0]
   const striking=sign===d,muscle=hammer||striking?1:0,raise=wind*muscle
   const stance=sign>0?1:-1
   const shot=press*muscle
   const swing=walking*stance*sin(step)
   const walkLift=walking*max(0,stance*cos(step))
   const chamber=kick&&striking?wind:0,extend=kick&&striking?hit:0
   const ankleX=sign*(.196-.022*walking)+extend*.078*d
   const ankleZ=-.172*stance*(1-walking)-.211*swing-.164*chamber-.692*extend+.239*down
   const ankleY=.114+.092*walkLift+.325*chamber+.739*extend
   const foot=solve(Thigh,Knee,.41,.392,ankleX-Thigh.position.x-Base.position.x,ankleY-height-Thigh.position.y,ankleZ,sign*.19,extend*.79,-1)
   Boot.quaternion.copy(foot).invert().multiply(qend.setFromEuler(new T.Euler(.25*extend,-sign*.159,-sign*.28*extend)))
   const upper=.669+.168*stance+.046*breath-.22*swing+raise*(hammer?1.38:-.75)+.48*guard-.48*down
   Arm.rotation.set(upper,-.12*sign,.269*sign+.24*raise*sign+.48*extend*sign,'YXZ')
   Elbow.rotation.set(1.78+.125*sign-.49*guard-.344*down-.139*wind,sign*.301,0,'YXZ')
   Fist.rotation.set(-.054,.197*sign,.102*sign)
   if(shot){
    const y=hammer?1.106:1.226
    reach(Arm,Elbow,.32,.305,h.x-b.fx*.228+(hammer?sign*.08*b.fz:0),y,h.z-b.fz*.228-(hammer?sign*.08*b.fx:0),sign,shot)
   }
   Tassel.rotation.x=-.103*breath-.044*sin(time*4+sign)-b.pitch+.54*down
  }
 }
 function strikingPoint(key,d,out){
  const link=sides[d>0?1:0]
  return key==='kick'?link.Boot.localToWorld(out.set(0,-.026,-.21)):link.Fist.localToWorld(out.set(0,-.124,0))
 }
 return {update,root,strikingPoint,parts,dispose(){disposeTree(root);root.removeFromParent()}}
}
const absWave=t=>.5+.5*cos(2*t)
