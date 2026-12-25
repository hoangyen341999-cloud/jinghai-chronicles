import {test} from 'node:test'
import assert from 'node:assert/strict'
import {letters,turns,evaluateStroke} from '../src/curriculum-brush.js'
import {hands,handById,studyPaths,labelFor,nib} from '../src/ink-studies.js'
import {chapters} from '../src/curriculum-rules.js'
const raw=chapters.shu.join('')
test('Every writing prompt offers all ten hands with a traversable keyboard and pen path',()=>{
 assert.equal(raw.length,30)
 assert.equal(new Set(raw).size,29)
 assert.deepEqual(hands.map(h=>h.name),['甲骨文','大篆','小篆','隶书','草书','楷书','行书','颜体','宋体','毛体'])
 for(const char of raw)for(const {id} of hands){
  const paths=studyPaths(id,char,letters[char])
  assert.ok(paths.length)
  if(id==='regular')assert.deepEqual(paths,letters[char])
  for(const route of paths){
   assert.ok(route.length>1)
   assert.ok(turns(route).every(k=>/^Arrow(Right|Left|Down|Up)$/.test(k)))
   assert.equal(evaluateStroke(route,route,8.4),'')
   for(const [x,y] of route)assert.ok(x>=0&&x<=100&&y>=0&&y<=100)
  }
 }
})
test('All lessons have a primary example, an identifiable companion, a historical question and formative feedback',()=>{
 const seen=new Set()
 for(const h of hands){
  assert.ok(!seen.has(h.ask));seen.add(h.ask)
  assert.notEqual(h.pair,h.id);assert.ok(handById[h.pair]&&letters[h.example])
  assert.ok(h.choices[h.answer]&&h.choices[1-h.answer])
  for(const paragraph of [h.birth,h.shift,h.why])assert.ok(paragraph.length>20)
 }
 assert.match(handById.song.kind,/印刷/)
 assert.match(handById.mao.kind,/个人/)
 assert.match(labelFor('bone','地'),/借今字/)
})
test('Distinguish the oracle and seal diagrams for 下, and leave guide data immutable',()=>{
 const base=structuredClone(letters)
 const a=studyPaths('bone','下',letters.下),b=studyPaths('seal','下',letters.下)
 assert.equal(turns(a[1])[0],'ArrowRight');assert.equal(turns(b[1])[0],'ArrowDown')
 const signatures=new Set()
 for(const {id} of hands){
  for(const letter of raw)studyPaths(id,letter,letters[letter])
  signatures.add(JSON.stringify(studyPaths(id,'水',letters.水))+nib(id,.25,1,0))
  for(const dx of [-1,0,1])for(const dy of [-1,0,1])for(let j=0;j<=64;j++){
   const r=nib(id,j/64,dx,dy)
   assert.ok(r>0&&r*12.8<127)
  }
 }
 assert.equal(signatures.size,10)
 assert.deepEqual(letters,base)
})
test('Print studies have stronger uprights, seal studies have uniform weight',()=>{
 assert.ok(nib('song',.4,1,0)*2<nib('song',.4,0,1))
 assert.equal(nib('seal',.3,0,1),nib('seal',.9,1,0))
 assert.ok(nib('yan',.4,0,1)>nib('regular',.4,0,1))
})

