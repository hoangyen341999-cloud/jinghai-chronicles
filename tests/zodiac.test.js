import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {animalHeads,animalCoats,createAnimal} from '../src/zodiac.js'
import {disposeTree} from '../src/craft.js'

test('灵相 · 十二生肖和五种动物可无浏览器创建，网格可装在头骨挂点',()=>{
 assert.equal(animalHeads.slice(0,12).join(''),'鼠牛虎兔龙蛇马羊猴鸡狗猪')
 assert.deepEqual(animalHeads.slice(12),['猫','狐','狼','鹿','熊猫'])
 assert.equal(animalCoats.length,animalHeads.length)
 for(const [i,name] of animalHeads.entries()){
  const head=createAnimal(i)
  assert.ok(head.name.includes(name))
  const bounds=new T.Box3().setFromObject(head)
  assert.ok(bounds.min.y>-.2&&bounds.max.y<.37&&bounds.min.z<-.16,name)
  assert.ok(bounds.max.x<.3&&bounds.min.x>-.3,name)
  assert.ok(head.children.length<=4)
  for(const mesh of head.children){
   assert.ok(mesh.geometry.index.count>0)
   for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite),name)
  }
  const eye=head.getObjectByName('瞳光')
  const u=eye.material.uniforms
  head.userData.step(2.71)
  assert.equal(u.squint.value,1)
  head.userData.step(2.71,{reduced:true})
  assert.equal(u.squint.value,0)
  head.userData.step(3,{shut:.33})
  assert.equal(u.squint.value,.33)
  head.userData.step(3,{expression:'joy'})
  assert.equal(u.squint.value,1)
  head.userData.step(3,{expression:'wonder'})
  assert.equal(u.wonder.value,1)
  disposeTree(head)
 }
})
test('灵相 · 同款换装时地图和预览可分别释放，眨眼互不影响',()=>{
 const a=createAnimal(4),b=createAnimal(4)
 const watched=[]
 for(const mesh of a.children){
  const items=[mesh.geometry,mesh.material,mesh.material.map].filter(Boolean)
  for(const item of items)item.addEventListener('dispose',()=>watched.push(item))
 }
 a.userData.step(0,{shut:true})
 assert.equal(b.getObjectByName('瞳光').material.uniforms.squint.value,0)
 disposeTree(b)
 assert.equal(watched.length,0)
 disposeTree(a)
 assert.equal(watched.length,a.children.length*2+1)
})
