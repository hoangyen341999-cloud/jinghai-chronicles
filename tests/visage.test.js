import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cleanFace,faceGroups,facePresets} from '../src/visage.js'
const fields=faceGroups.flatMap(g=>g.fields)
const fallback=cleanFace()
test('照影台 · 十套人相经存档往返保持一致，初始为凌霄',()=>{
 assert.equal(new Set(fields.map(f=>f.key)).size,50)
 assert.equal(new Set(facePresets.map(p=>p.name)).size,10)
 assert.deepEqual(facePresets[6].face,fallback)
 for(const {face} of facePresets){
  assert.equal(Object.keys(face).length,fields.length+1)
  assert.deepEqual(cleanFace(JSON.parse(JSON.stringify(face))),face)
  assert.notEqual(cleanFace(face),face)
 }
})
test('照影台 · 捏脸参数逐项限界，错误或多余字段不会带入存档',()=>{
 for(const v of [null,[],{},'length',Object.create({length:44})])assert.deepEqual(cleanFace(v),fallback)
 const parsed=cleanFace({dye:'#AABBcc',tone:'red',lash:-1,lip:5,pupil:131,eyeWidth:49.9,chin:Infinity,mark:99,coif:3.6,pin:-1})
 assert.deepEqual(parsed,{...fallback,dye:'#aabbcc',lash:0,pupil:100,eyeWidth:50})
 for(const field of fields){
  const {key,options,type}=field
  const values=type==='range'?[0,1,50,99,100]:type==='choice'?options.map((_,i)=>i):options
  for(const v of values)assert.equal(cleanFace({[key]:v})[key],v)
  for(const v of [null,true,NaN,new Array(6),'#ff','<script>'])assert.equal(cleanFace({[key]:v})[key],field.default)
 }
})


test('照影台 · 人相、生肖与常见野兽使用独立的存档字段',()=>{
 for(let animal=0;animal<=17;animal++)assert.equal(cleanFace({animal}).animal,animal)
 for(const animal of [18,-1,1.6,NaN,Infinity,false,'5',{},['龙']])assert.equal(cleanFace({animal}).animal,0)
})

