import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {makeWhale,dorsal} from '../src/celestial.js'
import {tideTown} from '../src/whale-island.js'

// Rasterisation belongs to the browser tests. Here only the model and its
// transforms are needed, so substitute a drawing surface for the two maps.
function model(){
 const empty=()=>{}
 const drawing=new Proxy({},{get:()=>()=>({addColorStop:empty})})
 const prior=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>drawing})}
 try{return makeWhale()}
 finally{if(prior)globalThis.document=prior;else delete globalThis.document}
}

function measure(groups,distance){
 const cam=new T.PerspectiveCamera(39,1,.1,300)
 cam.position.z=distance;cam.updateMatrixWorld()
 let triangles=0
 for(const group of groups){
  group.updateMatrixWorld()
  group.traverse(node=>{if(node.isLOD)node.update(cam)})
  group.traverseVisible(node=>{
   if(!node.isMesh)return
   const geo=node.geometry
   triangles+=geo.index.count/3
   for(const value of Object.values(geo.attributes))assert.ok(value.array.every(Number.isFinite))
  })
 }
 return triangles
}

test('星鲸 · 近景与远海切换不会丢失村庄，面数在原全景预算之内',()=>{
 const whale=model(),town=tideTown(null,null)
 const groups=[whale.group,town.group]
 whale.step(.57,0,false,1)
 town.step(whale.group,.57,1,false)
 const close=measure(groups,16),far=measure(groups,115)
 assert.ok(close>far&&close<95000,close)
 assert.ok(far<17000,far)
 assert.equal(measure(groups,16),close)
 const w=whale.group
 w.position.set(-7,39,76);w.rotation.set(.18,1.27,.066);w.scale.setScalar(1.37)
 town.step(w,1,.6,false)
 assert.ok(town.group.position.equals(w.position))
 assert.ok(town.group.quaternion.equals(w.quaternion))
 assert.ok(town.group.scale.equals(w.scale))
})

test('星鲸 · 幼鲸共用材质和几何，鳍和尾部可独立运动，呼吸不改变鲸背坐标',()=>{
 const whale=model(),w=whale.group,young=w.clone()
 for(let i=0;i<3;i++){
  const a=w.children[i].children[0],b=young.children[i].children[0]
  assert.equal(a.geometry,b.geometry);assert.equal(a.material,b.material)
 }
 young.children[2].rotation.z=.723
 whale.step(2.61,.4,false,.8)
 assert.equal(young.children[2].rotation.z,.723)
 const lod=w.children.find(m=>m.isLOD)
 const surface=lod.levels[0].object.children.find(c=>c.geometry?.attributes.position.count>6000)
 const {position,color,uv}=surface.geometry.attributes
 for(let i=0;i<position.count;i++){
  if(uv.getY(i)<.5)assert.equal(color.getY(i),0)
  if(uv.getY(i)===0)assert.ok(Math.abs(position.getY(i)-dorsal(position.getX(i)))<.0001)
 }
})

test('星鲸 · 轻唤时笑眼回应，减少动态效果时视线和尾鳍保持稳定',()=>{
 const whale=model(),w=whale.group
 let eye
 w.traverse(node=>{if(node.geometry?.attributes.cheekUv)eye=node.geometry.attributes})
 assert.ok(eye)
 whale.step(1,0,true)
 const before=eye.position.array.slice(),gaze=eye.uv.array.slice(),tail=w.children[2].rotation.clone()
 whale.step(8.64,0,true)
 assert.deepEqual(eye.position.array,before)
 assert.deepEqual(eye.uv.array,gaze)
 assert.ok(tail.equals(w.children[2].rotation))
 whale.step(2,1,true)
 assert.notDeepEqual(eye.position.array,before)
 whale.step(2,0,true)
 assert.deepEqual(eye.position.array,before)
})
