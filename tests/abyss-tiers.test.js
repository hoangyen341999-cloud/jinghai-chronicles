import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,available} from '../src/memory.js'
import {recordOf,begin,advance,settle,danger} from '../src/abyss-rules.js'
import {keepers,ranks,refine,select,relics} from '../src/abyss-vault.js'

function duel(g,play=true){
 let steps=0
 const seen=new Set()
 while(!g.done&&++steps<5000){
  const h=g.hazard,q=h?.shapes[0]
  if(h)seen.add(h.kind)
  const seek=h?.kind==='ward'
  const fire=h?.kind==='sun'?h.wind+(Math.hypot(g.x,g.z+6)-.44)/7.72:h?.kind==='ice'?h.wind+(7.7-Math.hypot(g.x,g.z)-.44)/6.05:h?.wind
  const dodge=play&&h&&!seek&&!h.resolved&&h.age>=fire-g.tempo*.13
  advance(g,.04,{attack:true,special:play,dodge,
   x:play&&seek?Math.sign(q.x-g.x)*Math.min(1,Math.abs(q.x-g.x)):0,
   z:play&&seek?Math.sign(q.z-g.z)*Math.min(1,Math.abs(q.z-g.z)):0})
 }
 return seen
}

test('镇妖窟 · 二十场均可用初始剑心、无装备和公开操作通关，硬扛过不了初阶以上',()=>{
 const levels=new Set(),seen=new Set()
 const state=fresh(),book=recordOf(state)
 for(let boss=0;boss<4;boss++)for(const m of ranks){
  const g=begin({embers:0},m.id,boss)
  const moves=duel(g)
  for(const k of moves)seen.add(k)
  levels.add(g.level)
  assert.equal(g.done,'win',boss+' '+m.id)
  if(g.tier>=3)assert.ok(moves.has('ward'))
  settle(g,state,book)
  assert.ok(g.loot.first)
  if(g.tier){
   const idle=begin({embers:0},m.id,boss)
   duel(idle,false)
   assert.equal(idle.done,'loss')
  }
 }
 assert.equal(levels.size,20)
 assert.ok(['spring','ice','bolt','wheel','moon','shadow','echo','ward','fan'].every(k=>seen.has(k)))
 assert.ok(state.found['abyss/all'])
 assert.equal(book.wins,20)
 assert.ok(book.times.every(ms=>ms>0))
})

test('镇妖窟 · 移星不可靠原地闪避或护体，最远边缘起步也能赶到',()=>{
 for(const mode of ['master','sky']){
  for(let i=0;i<24;i++){
   const g=begin({embers:0},mode,2)
   g.windows=1;g.delay=0
   g.x=Math.sin(i*Math.PI/12)*6.15;g.z=Math.cos(i*Math.PI/12)*4.35
   advance(g,.02)
   const q=g.hazard.shapes[0]
   assert.equal(q.type,'haven')
   const still=structuredClone(g);still.guard=10;still.dash=.3
   assert.ok(danger(q,g.x,g.z))
   advance(still,still.hazard.wind/still.tempo+.1,{dodge:true})
   assert.equal(still.hits,1)
   advance(g,.22)
   while(!g.hazard.fired){
    const d=Math.hypot(q.x-g.x,q.z-g.z)
    advance(g,.03,d>.22?{x:q.x-g.x,z:q.z-g.z}:{})
   }
   assert.equal(g.hits,0);assert.equal(g.chi,48)
  }
 }
})

test('镇妖窟 · 自动拾取、重复结算、三胜保底、佩戴、升阶和旧档迁移',()=>{
 const state=fresh();state.modes.abyss={wins:9,embers:50,best:10987,perfect:7,slot:999,levels:{1:-1}}
 let r=recordOf(state)
 assert.equal(r.slot,-1)
 assert.equal(r.best,10987)
 const win=i=>{
  const g=begin(r,'calm',i);duel(g)
  settle(g,state,r,()=>.99)
  const before=JSON.stringify(r)
  settle(g,state,r)
  assert.equal(JSON.stringify(r),before)
  return g.loot
 }
 assert.equal(available(state).length,3)
 assert.ok(win(1).equipped)
 assert.equal(available(state).at(-1).name,'冰绡')
 assert.ok(!win(1).shiny)
 assert.equal(r.jewels,1)
 assert.ok(win(1).shiny)
 assert.equal(r.jewels,2)
 assert.ok(begin(r).health===152)
 assert.ok(refine(r,1));assert.equal(r.jewels,1)
 assert.ok(!refine(r,1))
 assert.equal(begin(r).health,166)
 for(const i of [0,2,3])win(i)
 assert.equal(available(state).length,7)
 assert.ok(select(r,2));assert.equal(begin(r).bonus,2)
 assert.ok(select(r,0));assert.equal(begin(r).sword,1.12)
 assert.ok(select(r,3));assert.equal(begin(r).heal,5)
 const next=recordOf(JSON.parse(JSON.stringify(state)))
 assert.deepEqual(next,r)
 assert.equal(next.wins,15)
 assert.ok(!select(next,4))
 assert.equal(relics({slot:'1',levels:[1,1]}).slot,-1)
 const lost=begin(r,'sky',3)
 duel(lost,false);settle(lost,state,r)
 assert.equal(lost.loot,undefined)
 assert.equal(r.wins,15)
})
