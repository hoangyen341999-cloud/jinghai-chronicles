import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {caches} from '../src/relics.js'
import {collection} from '../src/treasury.js'
import {insideAt,inspectAt,sequence} from '../src/treasury-stage.js'
import {carve,carvers} from '../src/treasury-models.js'
import {disposeTree} from '../src/craft.js'

test('山海藏珍 · 九处物品说明和三维雕件齐备，离线也可读取',()=>{
 const ids=caches.map(({id})=>id)
 assert.equal(ids.length,9)
 assert.deepEqual(Object.keys(collection),ids)
 assert.deepEqual(Object.keys(carvers),ids)
 for(let id of ids){
  const [genre,detail,history,place,color,drawing]=collection[id]
  assert.ok(genre&&detail&&history.length>=30&&place)
  assert.match(color,/^#[\da-f]{6}$/i)
  assert.ok(drawing.startsWith('M'))
 }
})
test('山海藏珍 · 雕件几何坐标有效，重心对准旋转轴，整件可收入内衬',()=>{
 for(let {id} of caches){
  const object=carve(id)
  const bounds=new T.Box3().setFromObject(object)
  assert.ok(bounds.getCenter(new T.Vector3()).length()<1e-5,id)
  const size=bounds.getSize(new T.Vector3())
  assert.ok(size.x<=2.0001&&size.y<=2.0001&&size.z<1.81,id)
  assert.ok(size.x>1&&size.y>1&&size.z>0,id)
  object.traverse(n=>{
   if(!n.isMesh)return
   assert.ok(n.geometry.attributes.position.array.every(Number.isFinite),id)
   assert.ok(n.geometry.attributes.normal.array.every(Number.isFinite),id)
  })
  disposeTree(object)
 }
})
test('山海藏珍 · 先解除锁扣再掀盖，盖子打开时可回看匣底，藏品随后升起',()=>{
 let previous=sequence(0)
 assert.equal(previous.open,0)
 for(let i=1;i<=500;i++){
  const frame=sequence(i/100)
  assert.ok(frame.open>=previous.open&&frame.lift>=previous.lift&&frame.latch>=previous.latch)
  if(frame.open>.002)assert.ok(frame.latch>.98)
  if(frame.lift>0)assert.equal(frame.open,1)
  assert.ok(frame.distance>2.6&&frame.distance<5)
  previous=frame
 }
 const interior=sequence(insideAt)
 assert.equal(interior.open,1)
 assert.equal(interior.lift,0)
 assert.ok(interior.angle < -Math.PI/2)
 assert.equal(sequence(inspectAt).lift,1)
})
