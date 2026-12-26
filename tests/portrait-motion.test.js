import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {castList} from '../src/cast.js'
import {fitFor} from '../src/portrait-head.js'
import {eyeBinding,drapeEye,lidProfile} from '../src/portrait-eyes.js'
import {humanForm,bodyKeys} from '../src/physique.js'
import {articulatedHand,makeJoint} from '../src/portrait-hand.js'
import {wingRig} from '../src/portrait-wings.js'
import {motionCue,actionFrame,twoBone,locomotion,strideAt} from '../src/portrait-motion.js'
import {strandInertia} from '../src/portrait-strands.js'

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} 与 ${b} 的误差大于 ${e}`)
const loc=o=>o.getWorldPosition(new T.Vector3())
test('凌霄 · 47 位人像的上下眼睑和角膜都跟随原脸网格，闭眼也能捏脸',()=>{
 for(const {id} of castList){
  const fit=fitFor(id),binding=eyeBinding(fit)
  for(const side of [0,1]){
   const q=lidProfile(fit,side,.5)
   assert.ok(q.upper<q.lower&&Number.isFinite(q.closed))
  }
  const moved=fit.base.slice()
  for(let i=0;i<moved.length;i+=3)moved[i]+=.007
  for(const mask of [binding.open,binding.closed]){
   const pos=new Float32Array(mask.length/7*3),next=pos.slice()
   drapeEye(mask,fit.base,pos)
   drapeEye(mask,moved,next)
   for(let i=0,j=0;i<mask.length;i+=7,j+=3){
    near(mask[i+3]+mask[i+4]+mask[i+5],1)
    assert.ok(Number.isFinite(pos[j]+pos[j+1]+pos[j+2]))
    near(next[j]-pos[j],.007)
    near(next[j+1],pos[j+1])
   }
  }
 }
})

test('凌霄 · 双手有独立指骨，蒙皮权重守恒，握拳与剑诀分指',()=>{
 for(const d of [-1,1]){
  const wrist=new T.Bone(),hand=articulatedHand(wrist,d)
  const {mesh,skeleton,joints}=hand
  assert.equal(skeleton.bones.length,16)
  assert.equal(joints.length,5)
  const {skinWeight:w,skinIndex:n,position:p}=mesh.geometry.attributes
  assert.equal(w.count,p.count)
  let shared=0
  for(let i=0;i<p.count;i++){
   near(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i),1)
   assert.ok(n.getX(i)<16&&n.getY(i)<16)
   if(w.getY(i)>0&&w.getY(i)<1)shared++
  }
  assert.ok(shared>100)
  const extent=pose=>{
   hand.poseHand(1,pose)
   wrist.updateMatrixWorld(true)
   return joints.map(({base,tip})=>loc(base).distanceTo(loc(tip)))
  }
  const relaxed=extent({open:1}),grip=extent({grip:1}),salute=extent({sign:1})
  for(let i=0;i<4;i++){
   assert.ok(grip[i]<relaxed[i]-.012)
   if(i<2)near(relaxed[i],salute[i],.002)
   else assert.ok(salute[i]<relaxed[i]-.01)
  }
  skeleton.computeBoneTexture()
  mesh.geometry.dispose()
  assert.equal(skeleton.boneTexture,null)
  mesh.material.dispose()
 }
})

test('凌霄 · 脚跟、前掌切换连续，接地时向后等速抵消地面行进',()=>{
 for(const speed of [.15,.36,.71,1])for(const legs of [.86,1,1.16]){
  const {support,hz}=strideAt(0,speed,legs),delta=1e-6
  for(const u of [0,support]){
   const a=strideAt(u-delta,speed,legs),b=strideAt(u+delta,speed,legs)
   near(a.z,b.z,2e-5)
   near(a.lift,b.lift)
   near(a.tilt,b.tilt)
   near((b.z-a.z)*legs*hz/(2*delta),8.06*speed,.001)
  }
  const from=strideAt(.22*support,speed,legs),to=strideAt(.79*support,speed,legs)
  assert.ok(from.contact&&to.contact)
  near((to.z-from.z)*legs*hz/(to.phase-from.phase),8.06*speed)
 }
})

function model(value){
 const root=new T.Group(),hip=makeJoint(root,'盆'),torso=makeJoint(root,'身'),head=makeJoint(torso,'头')
 const limbs=[-1,1].map(d=>{
  const thigh=makeJoint(root,'髋'),knee=makeJoint(thigh,'膝'),shoe=makeJoint(knee,'踝')
  const arm=makeJoint(torso,'臂'),toe=makeJoint(shoe,'前掌'),heel=makeJoint(shoe,'足跟')
  return {d,arm,thigh,knee,shoe,toe,heel}
 })
 const figure=humanForm(torso,hip,head,limbs)
 figure.apply(Object.fromEntries(bodyKeys.map(k=>[k,value])),28)
 const q=figure.values,gait=locomotion(torso,hip,limbs)
 function frame(t,run,flight=0,motion){
  const cue=gait.advance(1/60,run,flight,{motion},true)
  torso.rotation.set(0,0,0);hip.rotation.set(0,0,0)
  gait.body(cue,t,run,flight,q,0,0,true)
  figure.pose(false,false,false)
  gait.feet(cue,q,run,0,0,true)
  root.updateMatrixWorld(true)
  return cue
 }
 return {frame,q,limbs,hip}
}

test('凌霄 · 极限身材跑步时足底贴地，关节到达边界仍保持大腿与小腿的长度',()=>{
 for(const size of [0,50,100])for(const speed of [0,.24,.57,1]){
  const {frame,limbs,q}=model(size)
  let grounded=0
  for(let j=0;j<120;j++){
   frame(j/60,speed)
   for(const l of limbs){
    near(loc(l.thigh).distanceTo(loc(l.knee)),.392*q.legs)
    near(loc(l.knee).distanceTo(loc(l.shoe)),.396*q.legs)
    if(!l.contact)continue
    grounded++
    const sole=z=>l.shoe.localToWorld(new T.Vector3(0,-.092*q.legs,z*q.thigh))
    near(Math.min(sole(-.167).y,sole(.057).y),0,.00001)
   }
  }
  assert.ok(grounded>=40)
 }
})

test('凌霄 · 踢腿有支撑脚、腾空解除锁足、落地屈膝后恢复',()=>{
 const {frame,limbs,hip}=model(50)
 frame(0,0)
 const base=hip.position.y
 for(const side of [-1,1]){
  frame(0,0,0,{action:'kick',phase:.502,side})
  const kick=limbs.find(l=>l.d===side),other=limbs.find(l=>l.d!==side)
  assert.ok(loc(kick.shoe).y>.84&&!kick.contact&&other.contact)
  near(loc(other.shoe).y,.092)
 }
 for(let j=0;j<12;j++){
  frame(j/60,0,1,{grounded:false,verticalSpeed:-8})
  assert.ok(limbs.every(l=>!l.contact))
 }
 const ys=[]
 for(let j=0;j<48;j++){frame(j/60,0,0,{grounded:true});ys.push(hip.position.y)}
 assert.ok(Math.min(...ys)<base-.09)
 near(ys.at(-1),base,.004)
})

test('凌霄 · 两段骨链同向、目标重合及超出范围时保持单位四元数',()=>{
 const a=new T.Bone(),b=makeJoint(a,'膝',0,-.39),end=makeJoint(b,'踝',0,-.4)
 const solve=twoBone()
 for(const pos of [[0,0,0],[0,-.74,0],[0,0,-2],[.25,-.3,.19]]){
  solve(a,b,.39,.4,...pos,...pos)
  near(a.quaternion.length(),1);near(b.quaternion.length(),1)
  near(loc(a).distanceTo(loc(b)),.39);near(loc(end).distanceTo(loc(b)),.4)
  assert.ok(loc(end).length()<=.79)
 }
})

test('凌霄 · 挥剑、突刺、出拳、踢腿、闪避、格挡与起落关键帧连续',()=>{
 for(const action of ['slash','thrust','punch','kick','guard','dodge','takeoff','land']){
  let last=null
  for(let j=0;j<=100;j++){
   const cue=motionCue({action,phase:j/100}),frame=actionFrame(cue.action,cue.phase)
   assert.ok(frame.every(Number.isFinite))
   if(last)frame.forEach((v,k)=>assert.ok(Math.abs(v-last[k])<.2))
   if(j===50)assert.equal(cue.hit,1)
   last=frame
  }
 }
 assert.equal(motionCue({action:'unknown',weight:5}).amount,0)
 assert.equal(motionCue({action:'glide',weight:5}).amount,1)
})

test('凌霄 · 可换翼具随肩胛展开、收拢并释放，减少动态立即生效',()=>{
 const torso=new T.Bone(),defaults=new T.Group(),rig=wingRig(torso,defaults)
 const root=new T.Group(),samples=[]
 let count=0
 const wing={root,step(t,dt,c){samples.push(c.open)},dispose(){count++}}
 rig.attachWings(wing)
 assert.equal(root.parent,rig.wingMount)
 const [left,right]=rig.scapulae
 near(left.position.x,-right.position.x)
 const frame=(flight,reduced=false)=>rig.step(0,1/60,flight,motionCue({bank:.4}),{reduced})
 for(let j=0;j<60;j++)frame(1)
 near(rig.open,1)
 assert.ok(samples[0]>0&&samples[0]<.5)
 assert.ok(samples.every((v,i)=>i===0||v>=samples[i-1]))
 frame(0,true)
 near(rig.open,0)
 assert.ok(!root.visible&&!defaults.visible)
 rig.attachWings(null);rig.attachWings(null)
 assert.equal(count,1);assert.equal(root.parent,null)
 frame(1,true)
 assert.ok(defaults.visible)
})

test('凌霄 · 发梢滞后于发根，长帧与减少动态不会留下漂移',()=>{
 const hair=strandInertia()
 hair.step(0,1,1,{dt:1/60})
 assert.ok(hair.nodes[0].z>hair.nodes[3].z)
 for(let i=0;i<100;i++)hair.step(i/10,.8,1,{dt:.39,cue:{bank:i%2?1:-1,root:[0,0,0,i%2]}})
 assert.ok(hair.nodes.every(p=>p.length()<600))
 hair.step(0,0,0,{reduced:true})
 assert.ok(hair.nodes.every(p=>p.lengthSq()===0))
})
