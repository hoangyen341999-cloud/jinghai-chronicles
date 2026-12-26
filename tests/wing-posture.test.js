import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cleanWings,wingTypes,flightPoses,wingPosture,wingProfile,wingRack} from '../src/wing-rules.js'
import {wingRig} from '../src/portrait-wings.js'
import {createWings} from '../src/wing-kit.js'
import {animateArm,motionCue} from '../src/portrait-motion.js'
import {rooms} from '../tools/rooms.mjs'
import {peerWings} from '../src/visitors.js'
import {fresh} from '../src/memory.js'
import {readBook} from '../src/haven.js'
import {seaRidges} from '../src/sea-ridges.js'
import {bounds} from '../src/regions.js'
import {disposeTree} from '../src/craft.js'

test('飞行姿态 · 老行囊、超限输入与每款翼具的独立角度',()=>{
 const old=cleanWings({id:'angel'})
 assert.equal('lean' in old,false)
 assert.deepEqual(wingPosture(old),{pose:'spread',lean:22,bank:0})
 assert.deepEqual(wingPosture({pose:'dive',lean:NaN,bank:'36'}),{pose:'dive',lean:69,bank:0})
 assert.deepEqual(wingPosture({pose:'unknown',lean:-7,bank:66}),{pose:'spread',lean:0,bank:36})
 const rack=wingRack(Object.fromEntries(wingTypes.map(({id},i)=>[id,{id,pose:flightPoses[i%4].pose,lean:i*15.8,bank:-43+i*10,privateImage:'only-local'}])))
 assert.equal(rack.angel.bank,-36)
 assert.equal(rack.rocket.lean,78)
 assert.equal(rack.elf.lean,16)
 assert.ok(!JSON.stringify(rack).includes('only-local'))
 const book=readBook(JSON.stringify({format:'沧澜书院 2',bag:{...fresh(),wings:rack.elf,wingRack:rack}}))
 assert.deepEqual(book.wings,rack.elf)
 assert.deepEqual(book.wingRack,rack)
 for(const {id} of wingTypes)assert.deepEqual(wingProfile(rack[id]),wingProfile({id}))
})

test('飞行姿态 · 远端只接收当前翼具的合法姿态，换姿势后重新绑定',()=>{
 const send=rooms().process
 const a=send({op:'host',mode:'wing',name:'向云',wing:{id:'elf',pose:'dive',lean:99,bank:28,debug:'unsent'}})
 const b=send({op:'join',name:'青松',id:a.id})
 const remote={hero:wingRig(new T.Group(),new T.Group())}
 const pose=m=>{
  peerWings(remote,m)
  const cue=motionCue({action:'glide'})
  remote.hero.step(0,.05,1,cue,{activity:'wing'})
  return cue.form
 }
 const first=b.peers[0]
 assert.deepEqual(first.wing,cleanWings({id:'elf',pose:'dive',lean:78,bank:28}))
 assert.equal(pose(first).style,'dive')
 send({op:'pulse',id:a.id,secret:a.secret,mode:'wing',wing:{...first.wing,pose:'hover',lean:6,bank:-27}})
 const next=pose(send({op:'pulse',id:b.id,secret:b.secret}).peers[0])
 assert.equal(next.style,'hover')
 assert.ok(Math.abs(next.roll+27*Math.PI/180)<1e-6)
 remote.hero.attachWings(null)
})

test('飞行姿态 · 四套手臂姿势各异，起飞渐入并在着陆、出招时交还骨骼',()=>{
 const rig=wingRig(new T.Bone(),new T.Group())
 const samples=[]
 for(const {pose,lean} of flightPoses){
  rig.attachWings(createWings({id:'bamboo',pose,bank:34}))
  const cueAt=(action,phase=1,mode='wing')=>{
   const cue=motionCue({action,phase})
   rig.step(1,.04,mode==='wing'?1:0,cue,{activity:mode,reduced:true})
   return cue
  }
  assert.equal(cueAt('takeoff',.12).form.weight,0)
  const mid=cueAt('takeoff',.73)
  assert.ok(Math.abs(mid.form.weight-.5)<1e-6)
  const cue=cueAt('glide')
  assert.ok(Math.abs(rig.wingMount.rotation.x-(lean*Math.PI/180-.34))<1e-6)
  assert.equal(cue.form.style,pose)
  Object.assign(cue,{glide:1,air:1,landing:0})
  const arm=new T.Bone(),elbow=new T.Bone(),wrist=new T.Bone()
  arm.add(elbow);elbow.add(wrist);elbow.position.y=-.31;wrist.position.y=-.27
  animateArm({d:1,arm,elbow,wrist,hand:{poseHand(){}}},cue,{},0,0,0,0,0,false,0)
  const tip=wrist.getWorldPosition(new T.Vector3())
  assert.ok(tip.toArray().every(Number.isFinite))
  for(const other of samples)assert.ok(other.distanceTo(tip)>.12)
  samples.push(tip)
  assert.equal(cueAt('slash').form,undefined)
  assert.equal(cueAt('land',.1,'walk').form,undefined)
  assert.equal(rig.wingMount.rotation.x,0)
 }
 rig.attachWings(null)
})

test('海上峰林 · 沿一圈飞行边界保留镜头退距，山石与松针共用世界晴雨昼夜',()=>{
 const sky={twilight:{value:0},rain:{value:0}},rock=new T.Texture(),leaf=new T.Texture()
 const group=seaRidges(new T.Scene(),rock,leaf,sky)
 let nearest=Infinity,farthest=0,triangles=0
 assert.equal(new Set(group.children.map(m=>m.material)).size,2)
 for(const {geometry,material} of group.children){
  const {position,normal,uv}=geometry.attributes
  assert.equal(material.uniforms.dusk,sky.twilight)
  assert.equal(material.uniforms.rain,sky.rain)
  assert.ok([position,normal,uv].every(a=>a.array.every(Number.isFinite)))
  assert.ok(geometry.index.array.every(i=>i<position.count))
  triangles+=geometry.index.count/3
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   nearest=Math.min(nearest,Math.hypot(Math.max(0,bounds.west-x,x-bounds.east),Math.max(0,bounds.north-z,z-bounds.south)))
   farthest=Math.max(farthest,Math.hypot(Math.max(x-bounds.west,bounds.east-x),Math.max(z-bounds.north,bounds.south-z),Math.max(Math.abs(y-121),y)))
  }
 }
 assert.ok(nearest>18,nearest)
 assert.ok(farthest+18<528,farthest)
 assert.ok(triangles<100000,triangles)
 disposeTree(group);rock.dispose();leaf.dispose()
})
