import test from 'node:test'
import assert from 'node:assert/strict'
import {seaSound,getVolume} from '../src/muse-sea.js'
import {listener,sourceAt,contact,movement} from '../src/soundscape-field.js'
import {timbres,waveform} from '../src/soundscape-voices.js'

test('legacy master volume, separate music/effects/nature levels and safe pre-gesture calls',()=>{
 const s=seaSound()
 const before=s.mix()
 assert.deepEqual(before,{music:1,effects:1,ambience:1})
 before.music=0
 assert.equal(s.mix().music,1)
 s.volume(.73)
 assert.equal(getVolume(),.73)
 s.mix({music:.6,effects:7,ambience:-1})
 assert.deepEqual(s.mix({music:NaN}),{music:.6,effects:1,ambience:0})
 assert.equal(getVolume(),.73*.6)
 s.spatial(1/60,{mode:'walk'})
 s.spatial(0,null)
 s.mix({music:1});s.volume(.86)
})

test('sources pan in world coordinates and attenuate with height and occlusion',()=>{
 const p=listener({x:0,y:2,z:0,view:0},4)
 const right=sourceAt(p,8,2,0)
 assert.ok(right.pan>.5)
 assert.ok(sourceAt({...p,view:Math.PI},8,2,0).pan<-.5)
 assert.ok(sourceAt({...p,view:Math.PI/2},0,2,-8).pan>.5)
 assert.ok(sourceAt({...p,first:true},8,2,0).pan>right.pan)
 assert.ok(sourceAt(p,0,2,8).gain<sourceAt(p,0,2,-8).gain)
 assert.ok(sourceAt(p,8,25,0).gain<right.gain*.3)
})

test('coast, eaves, water and flight respond continuously to the listener',()=>{
 const sea={x:1,z:63,ground:0,y:0,zone:'sea'}
 const pier=listener(sea,10),above=listener({...sea,y:33,mode:'wing'},10)
 assert.ok(above.sea<pier.sea*.05&&above.high>.8)
 assert.ok(listener({...sea,inside:1},10).breeze<pier.breeze*.12)
 assert.equal(listener({...sea,submerged:true},10).breeze,0)
 assert.equal(listener({...sea,submerged:.4},10).water,.4)
 assert.ok(listener({...sea,y:28,ground:28},10).canopy>above.canopy)
 assert.notEqual(listener(sea,4).gust,pier.gust)
})

test('actual ground chooses wood, stone, grass, snow, damp sand and hoof',()=>{
 for(const [x,z,expect,opts] of [[0,15,'plank'],[0,0,'stone'],[-9,13,'grass'],[3,-132,'snow',{zone:'ski'}],
   [104,23,'sand',{ground:.4}],[0,0,'hoof',{mode:'horse'}],[-92,-63,'stone',{zone:'sword'}]]){
  assert.equal(contact(listener({x,z,ground:5,...opts},0)),expect)
 }
})

function trace(fps,mode='walk',advance=true,on=true){
 const walker=movement(),events=[]
 for(let i=0;i<=10*fps;i++){
  const x=advance?4.85*i/fps:0
  walker.advance(1/fps,listener({mode,on,x,z:0,y:3,ground:3,speed:4.85},i/fps),(key,v,side)=>events.push({key,v,side}))
 }
 return events
}
test('post-collision distance controls gait and prevents phantom steps against walls, on the whale and in the air',()=>{
 const a=trace(30),b=trace(120)
 assert.ok(a.length>22&&Math.abs(a.length-b.length)<=1)
 assert.ok(a.every(({side},i)=>!i||a[i-1].side*side<0))
 assert.equal(trace(30,'walk',false).length,0)
 assert.equal(trace(30,'walk',true,false).length,0)
 for(let mode of ['wing','aboard','sword','ski'])assert.equal(trace(60,mode).length,0)
 assert.ok(trace(45,'boat').some(v=>v.key==='stroke'))
 assert.ok(trace(45,'horse').some(v=>v.key==='hoof'))
})

test('teleports and long frames stay silent, jumps and immersion get one contact',()=>{
 const walk=movement(),hits=[]
 const tick=(state,dt=1/60)=>walk.advance(dt,listener({ground:0,...state},0),name=>hits.push(name))
 tick({});tick({x:71});tick({x:13},.8)
 assert.deepEqual(hits,[])
 for(let i=0;i<22;i++)tick({x:13,on:false,y:1})
 tick({x:13});tick({x:13});tick({x:13,submerged:true});tick({x:13,submerged:true})
 assert.deepEqual(hits,['landing','splash'])
 walk.reset();tick({x:-120})
 assert.equal(hits.length,2)
})

test('all contact and natural voices are deterministic and stop without an edge discontinuity',()=>{
 for(const n of timbres){
  const a=waveform(n)
  assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<.32),n)
  assert.ok(a.some(v=>Math.abs(v)>.02),n)
  assert.equal(Math.abs(a.at(-1)),0,n)
  assert.deepEqual(a,waveform(n))
 }
})
test('压刃有左右方向，离地、换场景或输入越界不会残留雪板摩擦声',()=>{
 const ski={mode:'ski',on:true,edge:-.42,braking:.67}
 const t=a=>{const p=listener({...ski,...a},2);return [p.edge,p.braking]}
 assert.deepEqual(t({}),[-.42,.67])
 assert.deepEqual(t({edge:2,braking:-18}),[1,0])
 assert.deepEqual(t({on:false}),[0,0])
 assert.deepEqual(t({mode:'walk'}),[0,0])
})
