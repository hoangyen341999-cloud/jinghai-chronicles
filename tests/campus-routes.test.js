import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sites,lookup,dist} from '../src/atlas.js'
import {newWalker,steer,stepWalk} from '../src/journey.js'
import {campusBounds,inside} from '../src/solid.js'

test('书院外环双向步行绕过廊柱与灯架，无需跳跃脱困',()=>{
 // Reproduce the relevant land.js pavilion anchors without building a WebGL scene.
 const edges=[['music','tree'],['he','dye'],['archery','rest'],['rest','ward']]
 const schoolBlockers=['music','he','archery','rest','ward','dye'].map(id=>{
  const {x,z}=lookup[id],scale=1+(id==='rest'?3.88:3.75)/Math.hypot(x,z)
  return {id,x:x*scale,z:z*scale}
 })
 const blocks=campusBounds({schoolBlockers},sites,()=>3.3)
 for(const fps of [13,30])for(const [a,b] of edges)for(const [from,to] of [[a,b],[b,a]]){
  const p=newWalker(lookup[from]),msg=from+' → '+to+' @'+fps
  steer(p,lookup[to])
  let arrived=''
  for(let i=0;i<fps*12&&!arrived;i++){
   arrived=stepWalk(p,{},1/fps,0,blocks)
   assert.equal(p.leap,0,msg)
   assert.ok(!blocks.some(q=>inside(q,p.x,p.y,p.z,.26,1.76)),msg)
  }
  assert.equal(arrived,to,msg)
  assert.ok(dist(p,lookup[to])<.5,msg)
 }
})
