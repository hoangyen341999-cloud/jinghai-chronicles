import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {wingTypes,createWings,cleanWings,wingProfile} from '../src/wing-kit.js'
import {wingRack,flightMotion} from '../src/wing-rules.js'
import {wingRig} from '../src/portrait-wings.js'
import {travel} from '../src/travel.js'
import {newWalker} from '../src/journey.js'
import {dorsal} from '../src/whale-profile.js'
import {peerWings} from '../src/visitors.js'
import {rooms} from '../tools/rooms.mjs'
import {floor} from '../src/atlas.js'
import {readBook} from '../src/haven.js'
import {fresh} from '../src/memory.js'

function setup(id,span=100,sweep=0){
 const state={modes:{},wings:{id,span,sweep}},p=newWalker({x:48,z:84})
 const whale={group:new T.Group(),dorsal}
 whale.group.position.set(-19,36,17)
 const w=travel(p,whale,state,{sfx(){},toast(){},discovery(){}})
 return {p,w,state}
}
test('凌霄翼坊 · 旧存档、超限参数和每款独立存档',()=>{
 assert.deepEqual(cleanWings(null),cleanWings({id:'angel'}))
 const foreign={id:'elf',main:'javascript:x',trim:'#abcdFF',pattern:555,span:15,sweep:-55,trail:false,photo:'personal'}
 const d=cleanWings(foreign)
 assert.deepEqual(d,{id:'elf',main:'#74ede0',trim:'#abcdff',pattern:4,span:80,sweep:-20,trail:false})
 const rack=wingRack({elf:foreign,rocket:foreign,photo:foreign})
 assert.deepEqual(rack,{elf:d})
 const save={format:'沧澜书院 2',bag:{...fresh(),wings:foreign,wingRack:rack}}
 const loaded=readBook(JSON.stringify(save))
 assert.deepEqual(loaded.wings,d);assert.deepEqual(loaded.wingRack,rack)
 assert.equal(readBook(JSON.stringify({...save,bag:fresh()})).wings,undefined)
})
test('凌霄翼坊 · 六种器型具有不同巡航与攀升性能，宽翼换升力，后掠换速度',()=>{
 assert.equal(wingTypes.length,6)
 const types=wingTypes.map(wingProfile)
 assert.equal(new Set(types.map(t=>t.control)).size,types.length)
 for(const t of types){
  const broad=wingProfile({id:t.id,span:120}),fast=wingProfile({id:t.id,sweep:30})
  assert.ok(broad.lift>t.lift&&broad.control<t.control&&fast.speed>t.speed&&fast.lift<t.lift)
 }
})
for(const {id,name} of wingTypes){
 test('凌霄 · '+name+' 接口、蒙皮权重、收展、减弱动态与拆卸',()=>{
  const defaults=new T.Group(),rig=wingRig(new T.Bone(),defaults),kit=createWings({id,span:120,sweep:30})
  const cue={action:'glide',bank:.43,speed:.76,pitch:-.27}
  let skins=0,count=0,disposed=0
  kit.root.traverse(o=>{
   if(o.isMesh){
    count++
    o.geometry.addEventListener('dispose',()=>disposed++)
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
   }
   if(o.isSkinnedMesh){
    skins++
    const weights=o.geometry.attributes.skinWeight
    for(let i=0;i<weights.count;i++)assert.ok(Math.abs(weights.getX(i)+weights.getY(i)-1)<1e-5)
    assert.equal(o.skeleton.bones.length,5)
   }
  })
  if(!['rocket','bamboo'].includes(id))assert.equal(skins,['elf','dragonfly'].includes(id)?8:4)
  rig.attachWings(kit);assert.equal(kit.root.visible,false)
  const camera=new T.PerspectiveCamera();camera.position.set(0,2,8)
  const point=()=>{kit.root.updateWorldMatrix(true,true);return new T.Box3().setFromObject(kit.root,true)}
  const first=()=>{
   for(let i=0;i<20;i++){
    rig.step(i/30,1/30,1,cue,{motion:{verticalSpeed:8}})
    kit.trace(camera,1/30)
   }
   return point()
  }
  const box=first()
  assert.ok(rig.open>.99&&box.max.x>.33&&box.min.x<-.33)
  assert.ok(Number.isFinite(box.max.z))
  rig.step(1,.09,1,cue,{reduced:true});const still=point()
  rig.step(43,.09,1,cue,{reduced:true});assert.ok(still.equals(point()))
  rig.step(43,.09,0,{...cue,action:'land'},{reduced:true})
  assert.equal(kit.root.visible,false)
  rig.attachWings(null);assert.equal(disposed,count);assert.equal(kit.root.parent,null)
 })
 test('凌霄 · '+name+' 在 24、60、120 Hz 上升、蓄速转弯、悬停、触地及追鲸',()=>{
  const samples=[]
  for(const hz of [24,60,120]){
   const {p,w}=setup(id),dt=1/hz
   const run=(t,input)=>{for(let j=0;j<Math.round(hz*t);j++)w.step(dt,input)}
   w.action('wing');run(1.5,{up:true})
   assert.ok(Math.abs(p.vy-w.wing.lift)<.03)
   run(1.25,{forward:1})
   assert.ok(Math.abs(-p.vz-w.wing.speed)<.09)
   const before=p.vz
   w.action('rise');assert.equal(p.vz,before)
   p.view-=.83;run(.16,{forward:1});assert.ok(w.turn>.24&&p.vx>1)
   run(2,{});const h=p.y;run(1,{})
   assert.ok(Math.abs(w.turn)<.005&&Math.abs(p.y-h)<.001)
   samples.push(p.y)
   run(5,{down:true});assert.ok(p.on&&!w.air);assert.equal(p.y,floor(p.x,p.z,p.y))
   w.action('whale');run(24,{});assert.ok(w.aboard)
   w.action('wing');run(.1,{});assert.equal(w.mode,'wing')
  }
  assert.ok(Math.max(...samples)-Math.min(...samples)<.065)
 })
}
test('凌霄 · 动作按真实接地切换，减少动态关闭弹跳',()=>{
 const {w,p}=setup('angel'),pose=flightMotion()
 w.action('wing');w.step(.05,{})
 assert.equal(pose(p,w,.05).action,'takeoff')
 for(let i=0;i<14;i++)pose(p,w,.05)
 assert.equal(pose(p,w,.05).action,'glide')
 w.action('land')
 while(w.air)w.step(.05,{})
 assert.equal(pose(p,w,.05).action,'land')
 assert.equal(pose(p,w,.05,true).action,'')
})
test('凌霄 · 同游只带入清洗后的当前翼具，相同造型复用并在切换时释放',()=>{
 const send=rooms().process
 const secret='only_local_photo',a=send({op:'host',name:'巽风',mode:'wing',wing:{id:'bamboo',main:secret,photo:secret}})
 const b=send({op:'join',name:'行云',id:a.id})
 assert.ok(!JSON.stringify(b.peers).includes(secret))
 const first=b.peers[0]
 assert.deepEqual(first.wing,cleanWings({id:'bamboo'}))
 const q={hero:wingRig(new T.Group(),new T.Group())}
 peerWings(q,first);const old=q.hero.wingMount.children.at(-1)
 peerWings(q,{...first});assert.equal(q.hero.wingMount.children.at(-1),old)
 send({op:'pulse',id:a.id,secret:a.secret,mode:'wing',wing:{id:'rocket',span:10000}})
 const next=send({op:'pulse',id:b.id,secret:b.secret}).peers[0]
 assert.equal(next.wing.span,120);peerWings(q,next);assert.equal(old.parent,null)
 send({op:'pulse',id:a.id,secret:a.secret,mode:'walk',wing:next.wing})
 assert.equal(send({op:'pulse',id:b.id,secret:b.secret}).peers[0].wing,undefined)
 q.hero.attachWings(null)
})
