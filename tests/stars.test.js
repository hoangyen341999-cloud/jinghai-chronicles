import test from 'node:test'
import assert from 'node:assert/strict'
import {visions,angleSet,settled,transform} from '../src/asterisms.js'
import {random} from '../src/atlas.js'
test('All seven star images are distinct and match the collected poems',()=>{
 assert.equal(new Set(visions.map(a=>a.name)).size,7)
 assert.deepEqual(visions.map(a=>a.poem.id),Array.from({length:7},(_,i)=>'ink'+i))
 for(let v of visions)for(const p of v.points){
  assert.ok(p.group<v.layers)
  const [x,y]=transform(p,[[0,0],[0,0]])
  assert.equal(x,p.x);assert.equal(y,p.y)
  assert.ok(Math.hypot(x,y)<1.2)
 }
})
test('Star pins align without precision dragging for every layer at 1,000 starts',()=>{
 let r=random(44355)
 visions.forEach(({layers},i)=>{
  for(let j=0;j<1000;j++){
   const angles=angleSet(i,r)
   assert.equal(angles.length,layers)
   for(let a of angles){
    assert.ok(!settled(a))
    for(let k=0;k<2;k++)a[k]-=Math.round(a[k]/.08)*.08
    assert.ok(settled(a))
   }
  }
 })
})
