import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bend,shoulder,height,courseLayout,createRide} from '../src/course-route.js'

const steer=dx=>Math.abs(dx)<.38?0:Math.sign(dx)
function traverse(layout,dt,drive){
 const ride=createRide(layout)
 let peak=0,fire=-1
 while(!ride.finished){
  const control=drive?.(ride)
  if(control==null&&fire!==ride.k&&/挥杖|起跳/.test(ride.hint())){
   ride.fire()
   fire=ride.k
  }
  ride.step(dt,control??steer((ride.next()?.x??ride.x)-ride.x))
  assert.ok(Number.isFinite(ride.points)&&ride.elapsed<180)
  assert.ok(Math.abs(ride.x-bend(ride.z,layout.ski))<=shoulder(ride.z,layout.ski)+1e-6)
  peak=Math.max(peak,ride.h)
 }
 return {ride,peak}
}
for(const kind of ['horse','ski']){
 test(kind+' · three race layouts are playable with the visible jump/strike cue',()=>{
  for(let level=0;level<3;level++){
   const layout=courseLayout(kind,level)
   assert.equal(layout.n,10+level*3)
   const {ride}=traverse(layout,1/60)
   assert.equal(ride.hits,layout.n)
   const expected=kind==='horse'?layout.n:layout.checkpoints.filter(q=>q.hop).length
   assert.equal(ride.bonus,expected)
   assert.equal(ride.z,layout.length)
   assert.ok(ride.points>=expected*140+108*ride.hits)
   assert.equal(ride.v,0)
   if(level)assert.ok(ride.doubles>0,'a gold gate can be chosen')
   const state=ride.status()
   ride.fire();ride.step(.12,1)
   assert.deepEqual(ride.status(),state)
  }
 })
 test(kind+' · a low frame rate still permits ten clean gates',()=>{
  for(const dt of [.04,.083,.12]){
   const {ride}=traverse(courseLayout(kind),dt)
   assert.equal(ride.hits,10)
   assert.equal(ride.bonus,kind==='horse'?10:2)
  }
 })
 test(kind+' · the free route rewards side features independently of gates',()=>{
  const route=courseLayout(kind,0,true)
  const {ride,peak}=traverse(route,.058,r=>steer((r.status().featureX??0)-r.x))
  assert.equal(ride.features,route.pads.length)
  assert.ok(ride.hits<route.n)
  assert.ok(ride.points>ride.features*96)
  if(route.ski)assert.ok(peak>4)
  else assert.ok(ride.topSpeed>19)
 })
 test(kind+' · slowing, sprinting and steering change the actual trajectory',()=>{
  const ride=createRide(courseLayout(kind))
  for(let i=0;i<35;i++)ride.step(.1,0,false,true)
  const fast=ride.v
  for(let i=0;i<20;i++)ride.step(.1,0,true)
  assert.ok(ride.v<fast*.57)
  const before=ride.x
  ride.step(.35,-1)
  assert.ok(ride.x<before-1)
  const {ride:edge}=traverse(courseLayout(kind),.096,()=>-1)
  assert.ok(edge.hits<6)
  assert.equal(edge.bonus,0)
 })
}
test('ski · physical clearance and one rotation per jump',()=>{
 const t=courseLayout('ski')
 const skier=createRide(t)
 for(let i=0;i<36;i++)skier.step(.038)
 skier.fire();skier.step(.13,-1)
 const h=skier.h
 assert.ok(h>.4)
 skier.fire()
 assert.equal(skier.h,h)
 skier.step(.38)
 assert.ok(Math.abs(skier.spin)>.1)
 skier.step(.9)
 assert.equal(skier.tricks,1)
 assert.equal(skier.h,0)
 assert.equal(skier.spin,0)
 assert.equal(height(0,100,true)<height(0,0,true),true)
})
test('horse · holding fire too early cannot hit the next ball automatically',()=>{
 const t=courseLayout('horse')
 const r=createRide(t)
 r.fire()
 while(r.k===0)r.step(.016,steer(r.next().x-r.x))
 assert.equal(r.hits,1)
 assert.equal(r.bonus,0)
 assert.equal(t.checkpoints[0].struck,undefined)
})
