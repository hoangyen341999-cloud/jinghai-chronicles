import test from 'node:test'
import assert from 'node:assert/strict'
import {brush,cleanClay,mold,decodeBrush,encodeBrush,mirrorIndex,pointCount,longitude} from '../src/clay-data.js'
import {mirrorSheet} from '../src/mirror-sheet.js'
import {cleanFace} from '../src/visage.js'

const blank=()=>new Float32Array(pointCount*3)
const egg=()=>{
 const positions=blank(),normals=blank()
 mold(positions,blank(),0)
 for(let i=0;i<pointCount;i++){
  const j=i*3
  const x=positions[j],y=positions[j+1]-.037,z=positions[j+2]
  const n=Math.hypot(x,y,z)
  normals.set([x/n,y/n,z/n],j)
 }
 return {positions,normals}
}

test('塑颜斋 · 体积和笔迹可精确回读，损坏字段会被丢弃',()=>{
 const delta=blank();delta[1]=.01;delta[12456]=-.02;delta[delta.length-1]=.037
 const d=encodeBrush(delta)
 assert.equal(d.length,32)
 assert.deepEqual(decodeBrush(d),delta)
 const body={v:1,d,base:41}
 assert.deepEqual(cleanFace({clay:body}).clay,body)
 assert.equal(cleanClay({v:1,d:'',base:100}),null)
 for(const invalid of [null,[],{v:2,d,base:33},{v:1,d,base:Infinity},{v:1,d:'<',base:32},{v:1,d:'////',base:12},{v:1,d:'A'.repeat(200000),base:0}])assert.equal(cleanClay(invalid),null)
 const extreme=blank();extreme.fill(10)
 const encoded=encodeBrush(extreme)
 assert.ok(encoded.length<150000);assert.ok(cleanClay({v:1,d:encoded,base:0}))
 assert.ok(decodeBrush(encoded).every(n=>Math.abs(n-.038)<.000001))
})

test('塑颜斋 · 对称笔保持中缝与极点，关闭后可只改一侧',()=>{
 const {positions,normals}=egg(),delta=blank()
 const stamp={tool:'raise',rad:.065,point:{x:.042,y:.04,z:-.11},paired:true,gain:.004}
 brush(stamp,delta,positions,normals)
 let touched=0
 for(let i=0;i<pointCount;i++){
  const m=mirrorIndex(i)
  assert.equal(mirrorIndex(m),i)
  assert.ok(Math.abs(delta[i*3]+delta[m*3])<1e-6)
  assert.equal(delta[i*3+1],delta[m*3+1]);assert.equal(delta[i*3+2],delta[m*3+2])
  if(Math.abs(delta[i*3+2])>.0005)touched++
 }
 assert.ok(touched>40&&touched<pointCount/2)
 delta.fill(0)
 brush({...stamp,paired:false,rad:.031},delta,positions,normals)
 assert.ok(delta.some((v,i)=>i%3===2&&v<-.0005&&positions[i-2]>0))
 assert.ok(delta.every((v,i)=>i%3!==2||v===0||positions[i-2]>=0))
 delta.fill(0)
 brush({...stamp,tool:'move',point:{x:0,y:.202,z:.015},vector:[.02,.01,0],gain:1},delta,positions,normals)
 const top=pointCount-longitude
 for(let i=top;i<pointCount;i++){
  assert.equal(delta[3*i],0)
  assert.ok(delta[3*i+1]>.005)
  assert.equal(delta[3*i+1],delta[3*top+1])
 }
})

test('塑颜斋 · 同一位点可堆可压，抚平会缓和起伏，脸型调整保留刻痕',()=>{
 const {positions,normals}=egg(),delta=blank()
 const stamp={tool:'raise',rad:.049,point:{x:0,y:.037,z:-.12},paired:true,gain:.003}
 const k=3*(longitude*50+48)+2
 brush(stamp,delta,positions,normals)
 assert.ok(delta[k]<-.0025)
 const lowered=blank()
 brush({...stamp,tool:'carve'},lowered,positions,normals)
 assert.ok(lowered[k]>.0025)
 brush({...stamp,tool:'smooth',gain:1.2},delta,positions,normals)
 assert.ok(Math.abs(delta[k])<lowered[k])
 const model=blank()
 const untouched=positions[k]
 mold(model,positions,70,delta)
 assert.ok(Math.abs((model[k]-untouched)-delta[k])<.000001)
 mold(positions,positions,70,delta)
 assert.deepEqual(model,positions)
})

test('塑颜斋 · 撤销、重做、画册和导出回读不丢笔迹',()=>{
 const a=mirrorSheet(),off=blank()
 off[181]=-.02
 const clay={v:1,d:encodeBrush(off),base:92}
 a.set({...a.face,clay})
 assert.equal(a.dirty,true);a.travel(-1);assert.ok(!a.face.clay)
 a.travel(1);assert.deepEqual(a.face.clay,clay)
 a.store(2,'明眸')
 const state={modes:{}}
 assert.ok(a.save(state,{save:()=>true}))
 const restored=mirrorSheet(JSON.parse(JSON.stringify(state.modes.visage)))
 assert.deepEqual(restored.slots[2].face.clay,clay)
 assert.deepEqual(restored.face.clay,clay)
})
