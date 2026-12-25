import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {travel} from '../src/travel.js'
import {dorsal} from '../src/celestial.js'
import {beastMenu,beasts,bonded} from '../src/beastLore.js'
import {beastRides} from '../src/beasts.js'
import {beastSeat} from '../src/beastPose.js'
import {newWalker} from '../src/journey.js'
import {floor} from '../src/atlas.js'
import {caches} from '../src/relics.js'

const oldSave=()=>({modes:{sword:{qualified:true}},found:{}})
function begin(unlocked=true,hz=60){
 const p=newWalker({x:-17,z:76}),whale={group:new T.Group(),dorsal}
 const state=oldSave(),reports=[],ledger=[]
 if(unlocked)for(const {need} of beasts)if(need)state.found['cache/'+need]=true
 const w=travel(p,whale,state,{sfx(){},toast:text=>reports.push(text),discovery:id=>ledger.push(id)})
 const tick=(seconds,intent={})=>{
  for(let i=0;i<Math.round(seconds*hz);i++)w.step(1/hz,{right:0,forward:0,...intent})
 }
 return {p,w,state,tick,reports,ledger}
}

test('神兽 · 旧存档自带鹤，另外三只由对应宝匣解锁，不需新增存档字段',()=>{
 const {p,w,state,ledger}=begin(false)
 assert.ok(bonded(state,'crane'))
 assert.equal(bonded(state,'ghost'),false)
 assert.match(beastMenu(state,w),/motion\/crane/)
 assert.equal(w.action('crane'),true);assert.equal(w.air,true)
 for(const a of beasts.filter(b=>b.need)){
  const y=p.y,current=w.mode
  assert.match(beastMenu(state,w),new RegExp('track/'+a.need))
  assert.equal(w.action(a.id),false)
  assert.equal(p.y,y);assert.equal(w.mode,current)
  state.found['cache/'+a.need]=true
  assert.ok(bonded(state,a.id))
  assert.equal(w.action(a.id),true)
  assert.equal(w.beast.id,a.id)
 }
 assert.deepEqual(ledger,['beast/crane','beast/qilin','beast/pegasus','beast/dragon'])
 assert.equal(w.action('sword'),true);assert.equal(w.beast,null)
 assert.equal(w.action('pulse'),false)
 assert.equal(w.action('wing'),true)
})

for(const hz of [24,60,120]){
 test('神兽 · 鹤举升空、逐日冲刺、落地与切换 @'+hz,()=>{
  const {p,w,tick}=begin(true,hz)
  w.action('crane');w.action('stop')
  const y=p.y;assert.equal(w.action('pulse'),true)
  tick(.5);assert.ok(p.y-y>8&&p.y-y<16)
  assert.ok(w.cooldown>0);assert.equal(w.action('pulse'),false)
  const h=p.y
  w.action('pegasus')
  assert.equal(p.y,h)
  assert.equal(w.cooldown,0)
  assert.equal(w.action('pulse'),true)
  const z=p.z
  tick(1)
  assert.ok(z-p.z>34)
  w.action('crane')
  assert.equal(w.action('pulse'),false)
  w.action('land');tick(3.5)
  assert.equal(w.air,false);assert.equal(w.beast,null);assert.ok(p.on)
  assert.equal(p.y,floor(p.x,p.z,p.y))
 })
 test('神兽 · 麒麟踏海、金线寻珍和主动升空 @'+hz,()=>{
  const {p,w,state,tick}=begin(true,hz)
  w.action('qilin');tick(1,{right:1})
  assert.ok(p.x> -4&&p.y<.22&&!p.boat&&w.onTrail)
  assert.ok(w.action('pulse'))
  const d=c=>Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z)
  const available=caches.filter(c=>!c.sub&&!state.found['cache/'+c.id]).sort((a,b)=>d(a)-d(b))
  assert.equal(w.scent,available[0])
  assert.ok(Math.abs(p.view-Math.atan2(p.x-w.scent.x,p.z-w.scent.z))<.001)
  tick(1,{up:true});assert.ok(!w.onTrail&&p.y>6)
  tick(3);const y=p.y;tick(1)
  assert.ok(Math.abs(y-p.y)<.01)
  w.action('land');tick(1.5)
  assert.equal(w.mode,'');assert.equal(w.scent,null);assert.ok(p.boat)
 })
 test('神兽 · 龙门可跨坐骑保留，传回后清除 @'+hz,()=>{
  const {p,w,tick}=begin(true,hz)
  w.action('dragon');tick(1)
  assert.equal(w.action('pulse'),true)
  const before={x:p.x,y:p.y,z:p.z,yaw:p.yaw}
  tick(1.75,{right:1});assert.ok(p.x-before.x>17)
  w.action('crane');tick(.6);w.action('dragon')
  assert.ok(w.gate);assert.ok(w.action('pulse'))
  for(const key of Object.keys(before))assert.equal(p[key],before[key])
  assert.equal(w.gate,null)
  assert.equal(w.action('pulse'),false)
 })
}
test('神兽 · 骑手与坐骑共用位姿，翅膀、龙身及脚蹬均有有限世界坐标',()=>{
 const scene=new T.Scene(),hero=new T.Group(),spirits=beastRides(scene)
 const {p,w,tick}=begin()
 for(const b of beasts){
  w.action(b.id);w.action('pulse');tick(.2,{forward:.4,right:.56})
  for(const still of [true,false]){
   spirits.step(b.id,p,w,8.5,.016,still,hero)
   scene.updateMatrixWorld(true)
   const obj=scene.getObjectByName('结缘 · '+b.id)
   assert.ok(hero.position.equals(obj.position)&&hero.quaternion.equals(obj.quaternion))
   let skins=0
   obj.traverseVisible(el=>{
    if(el.isSkinnedMesh)skins++
    assert.ok(el.matrixWorld.elements.every(Number.isFinite))
    if(el.isMesh){
     const attr=el.geometry.attributes.position
     assert.ok(attr.array.every(Number.isFinite))
    }
   })
   assert.equal(skins,b.id==='dragon'?1:b.id==='qilin'?0:2)
   const seat=beastSeat(b.id,8.5,p.run,w.turn,still)
   assert.ok(seat.hand(-1).every(Number.isFinite))
   if(seat.boot)assert.ok(Math.hypot(seat.boot[0]-.109,seat.y-.016-seat.boot[1],seat.boot[2])<.788)
  }
 }
 w.reset();spirits.step('',p,w,9,.016,false,hero)
 for(const b of beasts)assert.ok(!scene.getObjectByName('结缘 · '+b.id).visible)
 spirits.dispose()
})
