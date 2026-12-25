import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../src/memory.js'
import {advance,begin,rank,recordOf,settle,danger} from '../src/abyss-rules.js'

test('镇妖窟 · 三个难度都能以初始剑心破阵，踏焰不扣血，通关奖励只结算一次',()=>{
 for(const mode of ['normal','calm','hard']){
  const state=fresh(),record=recordOf(state),g=begin(record,mode),seen=new Set()
  while(!g.done&&g.elapsed<110){
   const h=g.hazard
   if(h)seen.add(h.kind)
   const fire=h?.kind==='sun'?h.wind+(g.z+6)/7.72:h?.wind
   advance(g,.04,{attack:true,special:true,dodge:h&&!h.resolved&&h.age>fire-.125})
  }
  assert.equal(g.done,'win')
  assert.equal(g.phase,2)
  assert.equal(g.hp,g.health)
  assert.ok(g.parries>=3)
  assert.ok(seen.has('sun')&&seen.has('star')&&seen.has('claw'))
  if(mode==='normal')assert.ok(seen.has('cross'))
  settle(g,state,record);settle(g,state,record)
  assert.equal(record.wins,1);assert.equal(rank(record),2)
  assert.ok(state.found['abyss/ember']);assert.equal(state.journal.length,1)
  assert.ok(begin(record,mode).health>g.health)
 }
})

test('镇妖窟 · 只斩不躲会败退，按破阵进度保留灵火，再战时重新开始',()=>{
 const state=fresh(),record=recordOf(state),g=begin(record)
 advance(g,45,{attack:true})
 assert.equal(g.done,'loss')
 assert.ok(settle(g,state,record)>0)
 assert.equal(record.wins,0)
 assert.equal(state.found['abyss/ember'],undefined)
 const next=begin(record)
 assert.equal(next.hp,next.health);assert.equal(next.enemy,next.total)
 assert.equal(next.hazard,null)
})

test('镇妖窟 · 奔跑与闪避均受场地约束，走出落星提示区不会受伤',()=>{
 const g=begin({embers:0})
 advance(g,1.8)
 assert.ok(danger(g.hazard.shapes[0],g.x,g.z))
 advance(g,1.76,{x:1})
 assert.equal(g.hits,0)
 for(let i=0;i<66;i++){
  advance(g,.1,{z:1,x:1,dodge:true})
  assert.ok(Math.hypot(g.x/6.15,g.z/4.35)<1.000001)
 }
})

test('镇妖窟 · 剑意未满不可归元，满蓄后回复、护体、攻击同时生效',()=>{
 const g=begin({embers:0})
 advance(g,3.73,{special:true})
 assert.equal(g.enemy,g.total)
 assert.equal(g.hits,1)
 g.chi=100
 advance(g,.12,{special:true})
 assert.equal(g.chi,0)
 assert.ok(g.enemy<g.total&&g.guard>0&&g.hp===g.health-5)
})
