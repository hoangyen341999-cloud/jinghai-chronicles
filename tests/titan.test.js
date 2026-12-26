import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,advance,selectMark,distance,aimedAt,bonus,untilHit,unsafe,recordOf,settle,skyLimit,reach} from '../src/titan-rules.js'
import {wingProfile} from '../src/wing-rules.js'
import {vault,stock,limit} from '../src/vault.js'

function run(g,control=(g)=>({attack:true,special:g.chi===100,
 dodge:g.hazard&&!g.hazard.resolved&&untilHit(g)<.17&&!g.cooldown})){
 const seen=new Set(),events=[]
 for(let i=0;i<1250&&!g.done;i++){
  if(g.hazard)seen.add(g.hazard.kind)
  events.push(...advance(g,.103,control(g)))
 }
 return {seen,events}
}
test('镇岳天隙 · 三阶都能全程在地面破阵，也可飞到眉心，云上风险不同',()=>{
 for(const tier of [0,1,2])for(const air of [false,true]){
  const g=begin({tier,air}),{seen,events}=run(g)
  assert.equal(g.done,'win');assert.equal(g.enemy,0);assert.equal(g.phase,2)
  assert.ok(g.hp>0&&g.perfect>0)
  assert.ok(seen.has(air?'flare':'wave'))
  assert.ok(seen.has('storm'))
  assert.ok(events.some(e=>e.type==='burst'))
  assert.equal(g.armour[air?3:0],0);assert.equal(g.brow,air)
  assert.equal(g.airborne,air);assert.equal(g.highest,air?77:0)
 }
})
test('镇岳天隙 · 升空、松手悬停、换翼、俯冲落地，冲刺不穿越边界',()=>{
 const g=begin()
 const marks=new Set()
 for(let i=0;i<58;i++){advance(g,.1,{y:1});marks.add(g.target)}
 assert.equal(g.y,skyLimit);assert.equal(marks.size,4)
 selectMark(g,1);g.craft='wing';g.wing=wingProfile({id:'rocket'})
 for(let i=0;i<18;i++)advance(g,.1,{y:-1,z:-1})
 assert.equal(g.target,1);assert.ok(g.y>40&&g.y<90)
 for(let i=0;i<16;i++)advance(g,.1,{z:-1,dodge:true})
 const y=g.y;advance(g,.18);assert.ok(Math.abs(g.y-y)<.01)
 assert.ok(Math.hypot(g.x,g.z)>=35-.0001)
 selectMark(g,-1)
 for(let i=0;i<46;i++)advance(g,.1,{y:-1,z:1,dodge:true})
 assert.equal(g.y,0);assert.equal(g.target,0);assert.equal(g.manual,false)
 assert.ok(Math.hypot(g.x,g.z)<=149.00001)
})
test('镇岳天隙 · 百步剑气有行程，过远不伤敌，锁定随实体坐标与高度变化',()=>{
 const g=begin(),a=aimedAt(g)
 assert.ok(distance(g,a)>100)
 advance(g,.2,{attack:true})
 assert.equal(g.shots.length,1);assert.equal(g.enemy,g.total)
 selectMark(g,2)
 for(let i=0;i<6;i++)advance(g,.13)
 assert.equal(g.hits,1);assert.ok(g.armour[0]<g.maxArmour[0])
 assert.equal(g.armour[2],g.maxArmour[2])
 g.z=149;selectMark(g,3)
 assert.ok(distance(g,aimedAt(g))>reach)
 advance(g,.19,{attack:true});advance(g,.18)
 assert.equal(g.shots.length,0);assert.ok(g.far)
 assert.equal(bonus(g,3,112),1)
 const flying=begin({air:true})
 assert.ok(bonus(flying,3,112)>bonus(g,3,112))
 assert.ok(bonus(flying,3,37)>bonus(flying,3,112))
})
test('镇岳天隙 · 裂地潮可腾空躲，横扫须换高度，落星与天眼可侧移',()=>{
 const g=begin()
 for(const [kind,width] of [['wave',10],['flare',10],['storm',7.5],['beam',5.7]]){
  const h={kind,x:0,y:1,z:119,width,origin:{x:0,y:84,z:0}}
  g.x=0;g.y=0;assert.ok(unsafe(g,h))
  g.x=12
  assert.equal(unsafe(g,h),kind==='wave'||kind==='flare')
  g.y=16;assert.equal(unsafe(g,h),false)
 }
})
test('镇岳天隙 · 只攻不守会败，重新开阵恢复气血，没收获时不改变行囊',()=>{
 const s={modes:{}},r=recordOf(s),g=begin({tier:2})
 run(g,()=>({attack:true}))
 assert.equal(g.done,'loss')
 assert.equal(settle(g,s,r),null);settle(g,s,r)
 assert.equal(r.losses[2],1);assert.equal(s.modes.vault,undefined)
 const next=begin({tier:2})
 assert.equal(next.hp,100);assert.equal(next.enemy,next.total)
 assert.equal(next.hazard,null)
})
test('镇岳天隙 · 首胜战印和入箱只算一次，重载后保留，满箱不虚报',()=>{
 const s={modes:{siege:{outcome:'live'},sword:{qualified:false}}},r=recordOf(s),g=begin()
 run(g)
 const loot=settle(g,s,r)
 assert.ok(loot.earned.includes('踏石'));assert.ok(loot.earned.includes('百步'))
 const book=JSON.stringify(s)
 assert.equal(settle(g,s,r),null);assert.equal(JSON.stringify(s),book)
 assert.deepEqual(recordOf(s),r);assert.equal(s.modes.sword.qualified,false);assert.equal(s.modes.siege.outcome,'live')
 assert.ok(stock(s,'coin')>60)
 vault(s).coin=limit
 const next=begin();run(next);const more=settle(next,s,s.modes.titan)
 assert.equal(more.first,false)
 assert.equal(stock(s,'coin'),limit)
 assert.ok(!more.gifts.some(([name])=>name==='贝钱'))
 assert.equal(s.modes.titan.wins[0],2)
})
test('镇岳天隙 · 损坏进度无法注入提示或生成无限奖励',()=>{
 const s={modes:{titan:{wins:[NaN,-9,1e21],seals:[1,true,'x'],tier:11,craft:'<script>',times:{2:45}}}}
 const r=recordOf(s)
 assert.deepEqual(r.wins,[0,0,0]);assert.deepEqual(r.seals,[false,true,false,false,false])
 assert.equal(r.tier,2);assert.equal(r.craft,'sword');assert.deepEqual(r.times,[0,0,45])
})
test('镇岳天隙 · 已得剑印也不能在问锋、天劫站桩连发通过，地面与云上均须应招',()=>{
 for(const tier of [1,2])for(const air of [false,true])for(const qualified of [false,true]){
  const g=begin({tier,air,qualified})
  run(g,()=>({attack:true}))
  assert.equal(g.done,'loss',JSON.stringify({tier,air,qualified}))
  assert.ok(g.enemy>0)
 }
})
