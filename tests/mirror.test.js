import {test} from 'node:test'
import assert from 'node:assert/strict'
import {facePresets,faceGroups,cleanFace} from '../src/visage.js'
import {mirrorSheet,caption,faceFields,presetOf} from '../src/mirror-sheet.js'
import {random} from '../src/atlas.js'

test('照影台 · 一次拖动只占一次撤销，分支编辑截断重做，复原限于当前分区',()=>{
 const model=mirrorSheet(),original=model.face
 assert.equal(presetOf(original),6)
 for(let i=0;i<100;i++)model.set({...model.face,eyeWidth:i},true)
 assert.equal(model.face.eyeWidth,99)
 model.commit()
 model.travel(-1)
 assert.deepEqual(model.face,original)
 assert.equal(model.undo,false)
 assert.equal(model.redo,true)
 model.travel(1)
 assert.equal(model.face.eyeWidth,99)
 model.set({...model.face,width:25})
 model.reset(faceGroups[1])
 assert.equal(model.face.eyeWidth,original.eyeWidth)
 assert.equal(model.face.width,25)
 model.travel(-1)
 model.set({...model.face,width:45})
 assert.equal(model.redo,false)
 model.reset()
 assert.equal(model.dirty,false)
})

test('照影台 · 输入归一化，手动调色，预设互不串染，灵感只改变选中部位',()=>{
 const s=mirrorSheet({
  face:{tone:'url(javascript:bad)',eyeWidth:-100,mole:4,iris:'#ABCDEF'},
  slots:[{name:'古镜',face:facePresets[3].face},null,{face:[]},{name:7,face:1}]
 })
 assert.equal(s.face.tone,cleanFace().tone)
 assert.equal(s.face.iris,'#abcdef')
 assert.equal(s.face.eyeWidth,0)
 assert.equal(s.face.mole,0)
 assert.equal(s.slots.length,6)
 assert.equal(s.slots.filter(Boolean).length,1)
 const rng=random(86)
 for(const g of faceGroups){
  const previous=s.face
  s.inspire(g,rng)
  assert.deepEqual(s.face,cleanFace(s.face))
  assert.notDeepEqual(s.face,previous)
  for(const f of faceFields)if(!g.fields.includes(f))assert.equal(s.face[f.key],previous[f.key])
 }
 assert.deepEqual(s.slots[0].face,facePresets[3].face)
 assert.equal(caption('  霜\n华\u202e   '),'霜华')
 assert.equal(caption('白云出岫风满楼凭栏回首'), '白云出岫风满楼凭栏回')
})

test('照影台 · 入册、替换、删除可撤回，失败恢复原存档，保存后可重新载入',()=>{
 const s={modes:{visage:{face:facePresets[1].face},abyss:{wins:4}}}
 const old=JSON.stringify(s)
 const model=mirrorSheet(s.modes.visage)
 model.store(1,'云鬓')
 model.set(facePresets[2].face)
 model.store(1,'浮光')
 model.store(1,null)
 assert.equal(model.slots[1],null)
 model.travel(-1);assert.equal(model.slots[1].name,'浮光')
 model.travel(-1);assert.equal(model.slots[1].name,'云鬓')
 assert.equal(JSON.stringify(s),old)
 assert.equal(model.save(s,{save:()=>false}),false)
 assert.equal(JSON.stringify(s),old)
 assert.equal(model.save(s,{save(){throw Error('quota')}}),false)
 assert.equal(JSON.stringify(s),old)
 assert.ok(model.save(s,{save:()=>true}))
 const restored=mirrorSheet(JSON.parse(JSON.stringify(s)).modes.visage)
 assert.deepEqual(restored.face,facePresets[2].face)
 assert.deepEqual(restored.slots[1].face,facePresets[1].face)
 assert.equal(s.modes.abyss.wins,4)
 assert.equal(restored.dirty,false)
})


test('照影台 · 灵相保留已捏好的容貌，入册、还原和撤销互相独立',()=>{
 const game={modes:{}},sheet=mirrorSheet()
 sheet.set({...facePresets[7].face,beard:2,bone:61,eyeWidth:31})
 const custom=sheet.face
 sheet.set({...custom,animal:5})
 assert.equal(presetOf(sheet.face),-1)
 sheet.store(0,'青龙')
 sheet.set({...sheet.face,animal:17})
 sheet.travel(-1)
 assert.equal(sheet.face.animal,5)
 sheet.travel(1)
 assert.equal(sheet.face.animal,17)
 assert.ok(sheet.save(game,{save(){}}))
 const again=mirrorSheet(JSON.parse(JSON.stringify(game.modes.visage)))
 assert.equal(again.slots[0].face.animal,5)
 assert.equal(again.face.animal,17)
 again.set({...again.face,animal:0})
 assert.deepEqual(again.face,custom)
})

