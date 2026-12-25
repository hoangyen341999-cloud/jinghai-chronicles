import test from 'node:test'
import assert from 'node:assert/strict'
import {answer,advance,begin,rivals} from '../src/sword-rules.js'
import {random} from '../src/atlas.js'

const jump=g=>advance(g,g.seconds+1)
function play(g,answerAt=n=>n.next,counterAt=()=>1){
 for(let i=0;i<150&&!g.done;i++){
  if(g.phase==='tell'){
   advance(g,g.seconds*.8)
   answer(g,answerAt(g))
  }else if(g.phase==='opening')answer(g,counterAt(g))
  jump(g)
 }
 return g
}
test('剑修 · 不限时学剑允许反复纠错，收式中按键无效',()=>{
 const g=begin('lesson')
 jump(g);jump(g)
 assert.equal(g.phase,'tell')
 assert.ok(answer(g,1));assert.equal(answer(g,0),false)
 jump(g);assert.equal(g.n,0);assert.equal(g.next,0)
 assert.ok(answer(g,0));jump(g);jump(g)
 assert.equal(g.phase,'opening');answer(g,2)
 assert.equal(g.phase,'opening')
 play(g)
 assert.equal(g.win,true);assert.equal(g.counters,2)
 assert.equal(g.hits,3)
})
test('剑修 · 100 次洗牌的六式考核都覆盖三种来势，五式加一次追击可过',()=>{
 for(let i=0;i<100;i++){
  const g=begin('exam',{rng:random(i),slow:i%2===0})
  assert.deepEqual(g.sequence.slice().sort(),[0,0,1,1,2,2])
  play(g,q=>q.n===0?null:q.next,q=>q.counters?null:1)
  assert.ok(g.win);assert.equal(g.hits,5);assert.equal(g.counters,1)
  assert.equal(answer(g,1),false)
 }
})
test('剑修 · 少于五式或缺追击无法出师，乱按突刺也无法出师',()=>{
 const a=play(begin('exam'),g=>g.next,()=>null),b=play(begin('exam'),g=>g.n>1?g.next:null),c=play(begin('exam'),()=>1)
 assert.equal(a.win,false);assert.equal(a.hits,6)
 assert.equal(b.win,false);assert.equal(b.hits,4)
 assert.equal(c.win,false);assert.equal(c.hits,2)
})
test('剑修 · 对战金光可选择回气、飞星和保留，剑意有上限',()=>{
 const g=begin('duel')
 jump(g);g.charge=1
 answer(g,0);jump(g)
 assert.equal(answer(g,0),false);assert.equal(answer(g,2),false)
 assert.equal(g.charge,1);g.me--
 assert.ok(answer(g,0));assert.equal(g.charge,0);assert.equal(g.me,rivals[0].me)
 jump(g);g.charge=2
 answer(g,g.next);jump(g)
 const hp=g.enemy
 assert.ok(answer(g,2));assert.equal(g.charge,0);assert.equal(g.enemy,hp-4)
 jump(g);g.charge=2;answer(g,g.next);jump(g);answer(g,1);assert.equal(g.charge,2)
})
test('剑修 · 三位剑客都能战胜或落败，虚招不收误触',()=>{
 for(let i=0;i<3;i++){
  const a=play(begin('duel',{foe:i})),b=play(begin('duel',{foe:i}),()=>null)
  assert.ok(a.win);assert.equal(a.enemy,0);assert.equal(a.perfect,a.n)
  assert.ok(b.done);assert.equal(b.win,false);assert.equal(b.me,0)
 }
 const g=begin('duel',{foe:2});jump(g);answer(g,0);jump(g);answer(g,1);jump(g)
 assert.equal(g.phase,'feint');assert.equal(answer(g,1),false)
 jump(g);assert.equal(g.phase,'tell')
})
test('剑修 · 自由练习可专练、不中断，内存只保留十二式',()=>{
 const g=begin('drill',{focus:0,slow:true})
 for(let i=0;i<1000;i++){
  jump(g)
  if(g.phase==='tell'){assert.equal(g.next,0);answer(g,i%3)}
 }
 assert.equal(g.log.length,12);assert.equal(g.done,false)
})
