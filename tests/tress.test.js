import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {cleanFace} from '../src/visage.js'
import {mirrorSheet} from '../src/mirror-sheet.js'
import {defaults,cleanTress,count,sections,reflection,cut,hairstyles,pieces} from '../src/tress-data.js'
import {lockMesh,customLocks} from '../src/tress-model.js'
import {disposeTree} from '../src/craft.js'

test('梳云阁 · 清洗旧形象和截短记录，重复导入保持一致',()=>{
 assert.equal(cleanTress(null),null)
 assert.ok(!cleanFace({}).tress)
 const q=cleanTress({stiff:NaN,length:-4,density:1e12,style:128,trim:[56.3,-77,999,Infinity,null,'red']})
 assert.equal(q.length,0)
 assert.equal(q.stiff,33)
 assert.equal(q.style,hairstyles.length-1)
 assert.equal(count(q),120)
 assert.equal(count({...q,density:0}),30)
 assert.equal(q.trim.length,pieces)
 assert.deepEqual(q.trim.slice(0,6),[56,0,100,100,100,100])
 assert.deepEqual(cleanTress(q),q)
})
test('梳云阁 · 剪短可逆，量尺以原发长为基准，镜像反射两次仍为本人',()=>{
 const q=defaults()
 for(let i=0;i<pieces;i++)assert.equal(reflection(reflection(i)),i)
 const a=cut(q,sections(0),.56),b=cut(a,[4,7],.73)
 assert.equal(q.trim[4],100);assert.equal(b.trim[4],56);assert.equal(b.trim[7],73)
 const doc=mirrorSheet({face:{animal:0,tress:q}})
 doc.set({...doc.face,tress:b,dye:'#119955'})
 doc.travel(-1);assert.equal(doc.face.tress.trim[4],100)
 doc.travel(1);assert.equal(doc.face.tress.trim[4],56)
 doc.store(0,'松风')
 const s={modes:{}}
 assert.equal(doc.save(s,{save:()=>true}),true)
 const old=mirrorSheet(JSON.parse(JSON.stringify(s.modes.visage)))
 assert.equal(old.face.dye,'#119955')
 assert.deepEqual(old.slots[0].face.tress,b)
})
test('梳云阁 · 五款头发对长度、硬度、色彩、密度和直接剪发做可见的几何或材质响应',()=>{
 const data=opts=>lockMesh(cleanFace({tress:defaults(opts),dye:opts?.dye||'#25232c'}))
 const styles=new Set()
 for(let i=0;i<hairstyles.length;i++){
  const o=data({style:i,length:91}),a=o.geometry.attributes
  assert.ok(a.position.array.every(Number.isFinite))
  assert.ok(a.normal.array.every(Number.isFinite))
  styles.add(Array.from(a.position.array.slice(-32)).join('|'))
  assert.equal(new Set(a.section.array).size,pieces)
  assert.ok(a.uv.getY(a.uv.count-1)>.99)
  disposeTree(o)
 }
 assert.equal(styles.size,hairstyles.length)
 const q=data({}),height=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.min.y}
 const short=data({length:0}),hard=data({stiff:98}),silver=data({dye:'#d6d6e5'}),dense=data({density:100})
 assert.ok(height(q)<height(short))
 assert.notDeepEqual(hard.geometry.attributes.position.array,q.geometry.attributes.position.array)
 assert.notDeepEqual(q.geometry.attributes.color.array,silver.geometry.attributes.color.array)
 assert.ok(dense.geometry.attributes.position.count>q.geometry.attributes.position.count)
 for(const o of [q,short,hard,silver,dense])disposeTree(o)
})
test('梳云阁 · 发色变更释放旧网格与着色器，切换头型卸下自定义发束',()=>{
 const group=new T.Group(),kit=customLocks(group),face=cleanFace({tress:{length:80}})
 kit.setFace(face)
 const first=group.children[0]
 let releases=0
 for(const obj of [first.material,first.geometry])obj.addEventListener('dispose',()=>releases++)
 kit.setFace({...face,tone:'#ecc7ad'})
 assert.equal(group.children[0],first)
 kit.step(2,.5,.55,true,false)
 assert.ok(first.userData.uniforms.gust.value>.8)
 kit.setFace({...face,dye:'#112233'})
 assert.equal(releases,2)
 assert.equal(group.children.length,1)
 kit.setFace({});assert.equal(group.children.length,0)
})
