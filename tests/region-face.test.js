import test from 'node:test'
import assert from 'node:assert/strict'
import {regionFaces,regionOf,wearPortrait} from '../src/region-face.js'
import {cleanFace} from '../src/visage.js'
import {mirrorSheet} from '../src/mirror-sheet.js'
import {fresh} from '../src/memory.js'
import {readBook} from '../src/haven.js'
import {presetBody} from '../src/physique.js'

test('八方初相 · 燕山凌霄是无存档角色，八地各有男女两位独立侠客',()=>{
 assert.equal(regionOf(cleanFace()).name,'凌霄')
 assert.equal(regionOf(cleanFace()).region,'燕山')
 assert.equal(regionFaces.length,16)
 const places=new Set(regionFaces.map(f=>f.region))
 assert.equal(places.size,8)
 for(const place of places){
  const pair=regionFaces.filter(f=>f.region===place)
  assert.deepEqual(pair.map(f=>f.gender),[0,1])
  for(const keys of [['jaw','width','chin'],['eyeWidth','eyeHeight','tilt'],['browSize','arch','browY'],['noseLen','ala','bridge'],['mouthWidth','upper','bow'],['pin','ear','coif','fringe']]){
   assert.ok(keys.some(k=>pair[0].face[k]!==pair[1].face[k]),place+' '+keys)
  }
 }
 assert.equal(new Set(regionFaces.map(f=>f.name)).size,16)
 assert.equal(new Set(regionFaces.map(f=>JSON.stringify(f.face))).size,16)
})

test('八方初相 · 每个角色可重选与撤销，保留体格并允许另配性别',()=>{
 const body=presetBody(3,2)
 for(const {face,id,gender} of regionFaces){
  const editor=mirrorSheet({face:{body,animal:2}})
  const before=editor.face
  editor.set(wearPortrait(id,before))
  assert.deepEqual(editor.face.body,{...body,gender})
  assert.equal(editor.face.animal,0)
  assert.equal(regionOf(editor.face).id,id)
  assert.deepEqual(cleanFace(face),face)
  editor.travel(-1);assert.deepEqual(editor.face,before)
  editor.travel(1);assert.equal(regionOf(editor.face).id,id)
  editor.set({...editor.face,body})
  assert.equal(regionOf(editor.face).id,id)
  editor.set({...editor.face,tress:{length:10}})
  assert.equal(regionOf(editor.face),undefined)
 }
})

test('八方初相 · 全部人像可导出重读，遮面后还原妆发和画册',()=>{
 for(const {id,name} of regionFaces){
  const data=fresh(),editor=mirrorSheet()
  editor.set(wearPortrait(id,editor.face));editor.store(0,name)
  const chosen=editor.face
  editor.set({...chosen,animal:8})
  assert.equal(regionOf(editor.face),undefined)
  assert.ok(editor.save(data,{save:()=>true}))
  const copy=readBook(JSON.stringify({format:'沧澜书院 2',bag:data}))
  const loaded=mirrorSheet(copy.modes.visage)
  assert.deepEqual(loaded.slots[0],{name,face:chosen})
  loaded.set({...loaded.face,animal:0})
  assert.deepEqual(loaded.face,chosen)
  assert.equal(regionOf(loaded.face).id,id)
 }
})
