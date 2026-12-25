import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {companion} from '../src/voyage.js'
import {disposeTree} from '../src/craft.js'
import {forestCoffer} from '../src/treasury-field.js'
import {coffer} from '../src/treasury-box.js'
import {carve} from '../src/treasury-models.js'
import {caches} from '../src/relics.js'

const line=mesh=>{
 const data=mesh.geometry.attributes.position
 const centres=[]
 for(let i=0;i<37;i++){
  const p=new T.Vector3(),v=new T.Vector3()
  for(let j=0;j<18;j++)p.add(v.fromBufferAttribute(data,i*18+j))
  centres.push(p.divideScalar(18))
 }
 return centres
}
test('小白 · 尾骨定长，休息时有两种姿态，扑蝶时平衡，减弱动态时静止',()=>{
 const c=companion(),mesh=c.group.getObjectByName('小白 · 雪尾')
 assert.ok(mesh)
 let low=1,high=0,jump=0
 for(let j=0;j<560;j++){
  const seat=j<330,reach=j>440?1:0
  c.step(j/30,seat?0:1,1/30,{seated:seat,reach})
  const spine=line(mesh)
  for(let i=1;i<spine.length;i++){
   assert.ok(Math.abs(spine[i].distanceTo(spine[i-1])-.616/36)<.00001)
   assert.ok(spine[i].y>=.05)
  }
  const tip=spine.at(-1)
  if(seat){low=Math.min(low,tip.y);high=Math.max(high,tip.y)}
  if(reach)jump=Math.max(jump,tip.z)
 }
 assert.ok(high-low>.23);assert.ok(jump>.71)
 c.step(134,0,.03,{seated:true,reduced:true})
 const before=mesh.geometry.attributes.position.array.slice()
 c.step(156,0,.03,{seated:true,reduced:true})
 assert.deepEqual(mesh.geometry.attributes.position.array,before)
 disposeTree(c.group)
})
test('山海及双林 · 匣盖绕后轴展开，已开过的匣子进图时直接打开',()=>{
 for(const kind of ['tree','mushroom',...caches.map(q=>q.id)]){
  const scene=new T.Scene(),caseA=forestCoffer(scene,{kind})
  caseA.step(1,false);assert.equal(caseA.spark.visible,false)
  caseA.step(1.1,true);caseA.step(1.43,true)
  assert.ok(caseA.cover.rotation.x<-.5&&caseA.cover.rotation.x>-1.5)
  caseA.step(1.88,true)
  const saved=forestCoffer(scene,{kind});saved.step(1,true)
  assert.ok(saved.spark.visible)
  assert.equal(saved.cover.rotation.x,caseA.cover.rotation.x)
  scene.traverse(o=>{if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))})
  disposeTree(scene)
 }
})
test('初芽玉与月伞灯 · 两件独立雕件嵌入宝匣，锁扣、吊坠、匣盖能单独转动',()=>{
 for(const kind of ['tree','mushroom']){
  const scene=new T.Scene(),obj=carve(kind)
  scene.add(obj)
  const bounds=new T.Box3().setFromObject(obj)
  assert.ok(bounds.getCenter(new T.Vector3()).length()<1e-5)
  assert.ok(bounds.getSize(new T.Vector3()).z<1.81)
  const c=coffer(scene,{kind},0x62eabc)
  assert.equal(c.badge.parent,c.hasp)
  assert.equal(c.drop.parent,c.badge)
  assert.notEqual(c.base,c.hinge)
  scene.traverse(o=>{if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))})
  disposeTree(scene)
 }
})
