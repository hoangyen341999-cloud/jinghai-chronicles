import test from 'node:test'
import assert from 'node:assert/strict'
import {day,age,answer,reachable,havens,other,exists,phase,clockText,advanceWatch,here,watchOf,revive,defeatDemon,clarity,freshWatch,residents} from '../src/siege-rules.js'
import {battle,advance,threat} from '../src/rampart-rules.js'

const bridge={x:0,z:26}
const reload=w=>watchOf({modes:{siege:structuredClone(w)}})
test('守城 · 真实一秒等于山海一分钟，一日到点才开始外蚀',()=>{
 const w=freshWatch()
 assert.equal(clockText(w),'24:00')
 advanceWatch(w,NaN);advanceWatch(w,-1)
 for(let i=1;i<day;i++){
  advanceWatch(w,.25,bridge);advanceWatch(w,.75,bridge)
  assert.equal(phase(w),0)
  assert.equal(age(w),i-day)
 }
 assert.equal(clockText(w),'00:01')
 advanceWatch(w,1)
 assert.equal(phase(w),1)
 assert.equal(clockText(w),'02:30')
 advanceWatch(w,24)
 assert.equal(exists(w,{x:123,z:0}),false)
 assert.equal(exists(w,bridge),true)
 for(const p of Object.values(havens))assert.equal(exists(w,p),true)
})
for(const id of ['forge','sword'])test('守城 · 驻守'+havens[id].name+'，另一处先化作微尘，读档不会互换',()=>{
 const w=freshWatch(),far=other(id)
 advanceWatch(w,day+59,havens[far]);assert.equal(w.last,'')
 advanceWatch(w,5,havens[id]);assert.equal(w.last,id)
 assert.equal(exists(w,bridge),false)
 assert.equal(reachable(w,havens[far]),false)
 assert.equal(reachable(w,havens[id]),true)
 const copy=reload(w)
 advanceWatch(copy,20,havens[far])
 assert.equal(copy.last,id);assert.equal(phase(copy),4)
 assert.ok(exists(copy,havens[id]));assert.ok(!exists(copy,havens[far]))
 advanceWatch(copy,65.95)
 assert.ok(exists(copy,havens[id]));assert.equal(phase(copy),5)
 advanceWatch(copy,.1)
 assert.equal(phase(copy),6);assert.equal(copy.outcome,'lost')
 assert.equal(exists(copy,havens[id]),false)
})
test('守城 · 非据点位置沿用最后抵达处，若从未抵达才按距离决定',()=>{
 const a=freshWatch(),b=freshWatch()
 advanceWatch(a,1,havens.sword)
 assert.equal(here(bridge),'')
 advanceWatch(a,day+64,bridge);advanceWatch(b,day+64,bridge)
 assert.equal(a.last,'sword');assert.equal(b.last,'forge')
})
test('守城 · 不可跳印，允许问错重答，斩断命核后时间停止，回到完整群岛',()=>{
 const w=freshWatch();advanceWatch(w,day+149,havens.sword)
 assert.ok(!answer(w,3,residents[3].right))
 for(const [i,q] of residents.entries()){
  assert.ok(!defeatDemon(w));assert.ok(!answer(w,i,(q.right+1)%3))
  assert.ok(answer(w,i,q.right));assert.ok(!answer(w,i,q.right))
  assert.equal(reload(w).known,i+1)
 }
 assert.equal(clarity(w),4)
 assert.ok(defeatDemon(w))
 advanceWatch(w,5000);assert.equal(w.elapsed,day+149)
 assert.equal(phase(w),0);assert.ok(exists(reload(w),bridge))
 assert.equal(revive(w),false)
})
test('守城 · 终局路径仅可触发一次，存取后仍有效',()=>{
 const w=freshWatch()
 assert.equal(revive(w),false)
 advanceWatch(w,1800,havens.forge)
 assert.ok(revive(w))
 const b=reload(w);assert.equal(b.last,'forge');assert.equal(clarity(b),4)
 advanceWatch(b,89.98);assert.equal(b.outcome,'active');assert.ok(defeatDemon(b))
 advanceWatch(w,91);assert.equal(w.outcome,'lost');assert.equal(revive(reload(w)),false)
})
test('守城 · 从不完整、越界或异常存档恢复为可操作的世界',()=>{
 assert.deepEqual(reload({}),freshWatch())
 const w=reload({v:1,choice:'constructor',last:'__proto__',elapsed:12,known:-77,outcome:'lost'})
 assert.equal(phase(w),6);assert.equal(w.last,'sword');assert.equal(w.known,0)
 assert.equal(reload({v:1,elapsed:1590}).outcome,'lost')
 assert.equal(reload({v:1,elapsed:0,revived:true}).elapsed,day+60)
})
for(const line of ['wall','sword','forge'])test('守城 · '+line+' 从双向问答到收剑的规则可贯通',()=>{
 const w=freshWatch()
 residents.forEach((q,i)=>answer(w,i,q.right))
 if(line!=='wall')advanceWatch(w,day+84,havens[line])
 const b=battle(line,clarity(w),phase(w))
 for(let i=0;!b.end&&i<3500;i++){
  advance(b,1/60,{attack:true,dodge:!b.evade&&threat(b)<.12&&threat(b)>0,special:b.charge===100,finish:b.broken})
  advanceWatch(w,1/60,havens[line])
 }
 assert.equal(b.end,'win');assert.ok(defeatDemon(w))
})
