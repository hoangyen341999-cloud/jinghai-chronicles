import test from 'node:test'
import assert from 'node:assert/strict'
import {verses,identify} from '../src/verse-book.js'
import {landOf,lands,cuts,clipSeconds} from '../src/poem-lands.js'
test('九天 · 原有 42 篇及新增诗词只归入一重天，完整演绎所有文字',()=>{
 assert.equal(lands.length,9);assert.equal(verses.length,145);assert.equal(verses[41].title,'浣溪沙·游蕲水清泉寺')
 assert.deepEqual(lands.flatMap(l=>l.ids).sort((a,b)=>a-b),verses.map(q=>q.id))
 for(const l of lands){
  assert.ok(l.ids.length>1)
  for(const i of l.ids){
   const poem=verses[i],lines=cuts(poem)
   assert.strictEqual(landOf(i),l)
   assert.equal(lines.join(''),poem.text)
   assert.ok(lines.every(line=>line.length>1&&clipSeconds(line)>=3.2&&clipSeconds(line)<=7.6))
  }
 }
})
test('九天 · 旧双印编号及小初名句的去向',()=>{
 for(const [q,id,land] of [['千山鸟飞绝',3,2],['明月几时有',12,8],['火树银花',null,null],['星汉灿烂',29,5],['枯藤老树昏鸦',32,4],['黄河远上白云间',33,3],['翩若惊鸿',38,5]]){
  if(id===null)assert.deepEqual(identify(q),[])
  else{assert.equal(identify(q)[0].v.id,id);assert.equal(landOf(id).i,land)}
 }
})
