import test from 'node:test'
import assert from 'node:assert/strict'
import {fitFor} from '../src/portrait-head.js'
import {portraitId,dressedHair,originalIds,portraitImage} from '../src/portrait-atlas.js'
import {regionFaces,wearPortrait} from '../src/region-face.js'
import {pointCount,encodeBrush} from '../src/clay-data.js'
import {cleanFace} from '../src/visage.js'
import {mirrorSheet} from '../src/mirror-sheet.js'
import {fresh} from '../src/memory.js'
import {readBook} from '../src/haven.js'

test('原画初相 · 四个深度场有不同的脸型，前额、下颌与颅后表面有完整体积',()=>{
 const jaws=new Set()
 for(const id of originalIds){
  const a=fitFor(id)
  assert.equal(a.marks.length,478)
  assert.equal(a.base.length,pointCount*3)
  assert.equal(a.uv.length,pointCount*2)
  assert.ok(a.uv.every(Number.isFinite)&&a.base.every(Number.isFinite))
  const forward=[],rear=[]
  a.coords.forEach(({U,Y,f},i)=>{
   if(Math.abs(U)<5&&Math.abs(Y-68)<12&&f>.9)forward.push(a.base[i*3+2])
   if(Math.abs(U)<5&&f<-.9)rear.push(a.base[i*3+2])
  })
  assert.ok(Math.min(...forward)<-.145)
  assert.ok(Math.max(...rear)>.116)
  jaws.add(a.chin)
  assert.equal(portraitImage(id),null)
 }
 assert.equal(jaws.size,4)
})
test('四侠 · 改动眼尾、脸型、泥塑和头发后仍保有原角色，游戏行囊和画册可往返',()=>{
 for(const id of originalIds){
  const original=wearPortrait(id,cleanFace())
  const sheet=mirrorSheet({face:original})
  assert.equal(portraitId(sheet.face),id)
  assert.equal(dressedHair(sheet.face,id),id)
  const off=new Float32Array(pointCount*3)
  off[14641]=.0064
  sheet.set({...sheet.face,tilt:18,eyeWidth:73,jaw:33,clay:{v:1,base:100,d:encodeBrush(off)}})
  const f=sheet.face
  assert.equal(portraitId(f),id)
  assert.equal(dressedHair({...f,coif:(f.coif+1)%7},id),-1)
  assert.equal(portraitId({...f,animal:8}),-1)
  sheet.store(0,regionFaces[id].name)
  const s=fresh()
  assert.ok(sheet.save(s,{save:()=>true}))
  const restored=readBook(JSON.stringify({format:'沧澜书院 2',bag:s})).modes.visage
  assert.deepEqual(restored.face,f)
  assert.deepEqual(restored.slots[0].face,f)
 }
})
test('四侠 · 初始凌霄可以微调，旧初相与无效的标识不会加载错误的原画',()=>{
 const sheet=mirrorSheet()
 sheet.set({...sheet.face,bridge:13})
 assert.equal(portraitId(sheet.face),0)
 for(const likeness of ['0',NaN,-1,1,15,63,65535,{},null,4.5]){
  assert.equal(portraitId(cleanFace({...regionFaces[3].face,likeness})),-1)
 }
})
