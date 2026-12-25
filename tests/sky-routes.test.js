import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {newWalker,stepWalk,steer} from '../src/journey.js'
import {floor} from '../src/atlas.js'
import {travel} from '../src/travel.js'
import {region,skyFloor} from '../src/regions.js'
import {crags,spans} from '../src/skyTerrain.js'
const origin=region('sword')
const caches=[[-15,-15,40],[16,-4,33],[1,16,29]].map(([x,z,h])=>[x+origin.x,z+origin.z,h])
const blockers=[[-3.77,-1.96,.89],[-4.823,-5.8,.53],[-2.65,-5.8,.53],[2.65,-5.8,.53],[4.823,-5.8,.53],[13.13,-1.6,.83],[13.3,-6.73,1.29]].map(([x,z,r])=>({x:x+origin.x,z:z+origin.z,r,h:40}))
for(const hz of [24,60,120]){
 for(const [x,z,h] of caches){
  test('步行往返 '+[x,z]+' @'+hz,()=>{
   const p=newWalker(origin)
   for(const target of [{x,z},origin]){
    steer(p,target)
    let maxDelta=0
    for(let i=0;i<7*hz;i++){
     const old=p.y
     stepWalk(p,{},1/hz,0,blockers)
     maxDelta=Math.max(maxDelta,Math.abs(p.y-old))
     assert.ok(p.y>=28.9,'fall '+[p.x,p.z,p.y])
    }
    assert.ok(Math.hypot(p.x-target.x,p.z-target.z)<.63,'distance '+[p.x,p.z,p.y])
    assert.ok(maxDelta<.619,'jump '+maxDelta)
    assert.equal(p.boat,false)
    assert.ok(Math.abs(p.y-(target===origin?32:h))<.07)
   }
  })
  test('直降 '+[x,z]+' @'+hz,()=>{
   const p=newWalker({x,z}),whale={group:new T.Group(),dorsal:()=>0}
   const w=travel(p,whale,{modes:{}},{sfx(){},toast(){}},blockers)
   p.y=58;w.action('wing');w.action('land')
   for(let i=0;i<9*hz&&w.air;i++)w.step(1/hz,{forward:0,right:0})
   assert.equal(w.air,false);assert.equal(p.y,h+.055)
  })
 }
}
test('山下可以行船，山外使用常规地形',()=>{
 for(const [x,z] of crags)assert.equal(skyFloor(x+origin.x,z+origin.z,.12),.12)
 assert.equal(skyFloor(0,0,88),null)
 for(const [x,z,h] of caches)assert.equal(floor(x,z),h+.055)
})
