import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {castList,candidate,castById,newFace} from '../src/cast.js'
import {fitFor} from '../src/portrait-head.js'
import {portraitId} from '../src/portrait-atlas.js'
import {guidance} from '../src/mentor-notes.js'
import {artIds,banquet,chapters} from '../src/curriculum-rules.js'
import {scans} from '../src/cast-map.js'
import {cleanFace} from '../src/visage.js'
test('群英录 · 47 张人像都具备独立的相貌、头像与全幅画面',()=>{
 assert.equal(castList.length,47)
 for(const key of ['name','id','code'])assert.equal(new Set(castList.map(x=>x[key])).size,47)
 const shapes=new Set()
 for(const q of castList){
  assert.equal(portraitId(q.face),q.id)
  assert.equal(scans[q.id].length,478)
  assert.equal(castById(q.id).name,q.name)
  assert(existsSync('cast/'+q.code+'.webp')&&existsSync('cast/'+q.code+'-s.webp'))
  const {base,uv,marks}=fitFor(q.id)
  assert(base.every(Number.isFinite)&&uv.every(Number.isFinite))
  shapes.add(JSON.stringify(marks[4]))
 }
 assert.equal(shapes.size,47)
})
test('照影台 · 男女各十相，保留眼宽、身形和保存的身份',()=>{
 for(const gender of [0,1]){
  const list=castList.filter(q=>q.gender===gender&&candidate(q.id))
  assert.equal(list.length,10)
  for(const q of list){
   const f=newFace(q.id,{body:{height:65}})
   f.eyeWidth=71
   const copy=cleanFace(JSON.parse(JSON.stringify(f)))
   assert.deepEqual([copy.likeness,copy.body.gender,copy.body.height,copy.eyeWidth],[q.id,gender,65,71])
  }
 }
})
test('六艺问学 · 六十关各有指点，水榭宾客的名字与年龄和名册一致',()=>{
 const notes=artIds.flatMap(id=>{
  assert.equal(guidance[id].length,chapters[id].length)
  return guidance[id]
 })
 assert.equal(new Set(notes).size,60)
 const guests=new Set()
 for(let i=1;i<=10;i++){
  const table=banquet(i)
  table.names.forEach((name,j)=>{
   guests.add(name)
   const q=castList.find(c=>c.name===name&&c.code[0]==='B')
   assert.equal(table.ages[j],parseInt(q.place))
  })
 }
 assert.equal(guests.size,12)
})
