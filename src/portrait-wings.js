// Fixed sockets for optional flight equipment. All attachment coordinates are
// in torso space. The travel and combat controllers choose the equipment.
import * as T from 'three'
import {clamp} from './atlas.js'
import {makeJoint} from './portrait-hand.js'
import {wingPosture} from './wing-rules.js'
export function wingRig(torso,defaults){
 const wingMount=makeJoint(torso,'翼根',0,.39,.166)
 const scapulae=[-1,1].map(d=>makeJoint(wingMount,(d<0?'左':'右')+'肩胛',d*.104,-.018,-.047))
 let equipped=null,posture=null,amount=0
 function attachWings(next){
  if(next===equipped)return
  if(next&&(!next.root?.isObject3D||next.root===wingMount))throw TypeError('翼具需要独立的三维根节点')
  if(equipped){
   equipped.root.removeFromParent()
   equipped.dispose?.()
  }
  equipped=next||null
  posture=equipped?.design?wingPosture(equipped.design):null
  defaults.visible=!equipped&&amount>.001
  if(equipped){
   wingMount.add(equipped.root)
   equipped.root.visible=amount>.001
  }
 }
 function step(t,dt,flight,cue,pose){
  const reduced=!!pose.reduced
  const open=clamp(flight+(cue.action==='takeoff'?cue.hit:0))
  wingMount.rotation.set(0,0,0)
  if(posture&&pose.activity==='wing'&&flight>0&&(!cue.action||cue.action==='glide'||cue.action==='takeoff')){
   const {pose:style,lean,bank}=pose.flightForm||posture
   // Ease out of the launch animation before assuming the cruising stance.
   const u=cue.action==='takeoff'?clamp((cue.phase-.46)/.54):1
   const weight=flight*u*u*(3-2*u)
   const leanRad=lean*Math.PI/180,roll=bank*Math.PI/180
   const pitch=(leanRad-.34)*weight
   cue.form={style,leanRad,pitch,roll:roll*weight,weight}
   // The bamboo spindle must clear the head even in a steep dive.
   const mast=equipped.design.id==='bamboo'
   wingMount.rotation.x=pitch*(mast?1:equipped.design.id==='rocket'?.18:.61)
   wingMount.rotation.z=mast?roll*weight*.56:0
  }
  amount=reduced?open:amount+(open-amount)*(1-Math.exp(-clamp(dt,0,.108)*(open>amount?14:12)))
  if(amount<.001)amount=0
  if(amount>.999)amount=1
  for(let i=0;i<2;i++){
   const d=i*2-1
   scapulae[i].rotation.set(-cue.pitch*.136,d*(.16+.39*(1-amount)),d*amount*.211-.192*cue.bank)
  }
  defaults.visible=!equipped&&amount>.001
  defaults.scale.setScalar(amount)
  defaults.rotation.x=reduced?0:Math.sin(t*3.4)*.05
  if(equipped){
   equipped.root.visible=amount>.001
   equipped.step?.(t,dt,{open:amount,flight,speed:cue.speed,bank:cue.bank,pitch:cue.pitch,
    turn:clamp(pose.turn||0,-1,1),reduced,motion:pose.motion,scapulae})
  }
 }
 return {wingMount,scapulae,attachWings,step,get open(){return amount}}
}
