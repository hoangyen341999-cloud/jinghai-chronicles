import {test} from 'node:test'
import assert from 'node:assert/strict'
import {meadowPlay} from '../src/butterfly-path.js'
import {newWalker} from '../src/journey.js'
import {box,inside} from '../src/solid.js'
import {companion} from '../src/voyage.js'

const flat=()=>4,point=()=>({...newWalker(),x:0,y:4,z:0})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

test('白猫会伏低、跃起伸爪、落地，在远游后跑回身边',()=>{
 for(const fps of [15,30,60]){
  const p=point(),sim=meadowPlay({ground:flat}),c=sim.cat
  const modes=new Set()
  let highest=0,farthest=0,back=false,hunt=0,catEscapes=0,playerEscapes=0
  for(let i=0;i<45*fps;i++){
   sim.step(p,1/fps)
   modes.add(c.mode)
   highest=Math.max(c.lift,highest)
   const d=distance(c,p)
   farthest=Math.max(farthest,d)
   if(farthest>11&&d<4)back=true
   assert.ok(d<24&&c.y===4&&c.lift>=0)
   if(c.reach>.95)assert.ok(c.mode==='jump'&&c.lift>.3)
   for(const f of sim.swarm){
    assert.ok(f.y>4.2&&distance(f,p)<29)
    if(f.following)hunt++
    if(f.avoid==='cat')catEscapes++
    if(f.avoid==='player')playerEscapes++
   }
  }
  assert.deepEqual([...modes].sort(),['chase','idle','jump','land','load','rest','return'])
  assert.ok(highest>.51&&sim.pounces>4)
  assert.ok(back&&hunt>100&&catEscapes>50&&playerEscapes>20)
 }
})

test('猫和蝶绕开立柱和有角度的围墙，屋顶下仍能活动',()=>{
 const p=point(),blocks=[box(0,-2.7,1.8,.16,3.5,8,.49),box(0,0,7,7,7.3,8.9),{x:2.24,z:-.8,r:.41,h:6.8}]
 const sim=meadowPlay({ground:flat,blocks}),c=sim.cat
 for(let j=0;j<1200;j++){
  sim.step(p,.025)
  for(const b of blocks){
   assert.ok(!inside(b,c.x,c.y+.03,c.z,.16,.53+c.lift))
   for(const f of sim.swarm)assert.ok(!inside(b,f.x,f.y-.11,f.z,.11,.22))
  }
 }
 assert.ok(sim.pounces>0)
})

test('骑马、飞行、跨层传送与减少动态效果后能安全归位',()=>{
 const p=point(),sim=meadowPlay({ground:(x,z,y)=>y>40?69:4})
 for(let i=0;i<50;i++)sim.step(p,.04,{horse:true})
 assert.equal(sim.pounces,0)
 const snap={...sim.cat}
 sim.step(p,.04,{active:false})
 assert.deepEqual(sim.cat,snap)
 Object.assign(p,{x:88,y:69,z:-126})
 sim.step(p,.03)
 assert.equal(sim.cat.y,69)
 assert.ok(distance(p,sim.cat)<1.7)
 for(const f of sim.swarm)assert.ok(f.y>69)
 for(let i=0;i<71;i++)sim.step(p,.04,{reduced:true})
 assert.equal(sim.pounces,0)
 assert.equal(sim.cat.seated,true)
})

test('腾跃、缩身与回到摸头模式后猫的关节保持有效',()=>{
 const kitty=companion()
 const sim=meadowPlay({ground:flat}),p=point()
 for(let i=0;i<90;i++){
  sim.step(p,.033)
  kitty.step(i*.033,sim.cat.run,.033,sim.cat)
  kitty.group.updateMatrixWorld()
  kitty.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
 }
 kitty.step(0,0,.03,{seated:true,reduced:true})
 for(const child of kitty.group.children)assert.ok(child.visible)
})
