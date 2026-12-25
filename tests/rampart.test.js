import test from 'node:test'
import assert from 'node:assert/strict'
import {battle,advance,changeLine,threat,hearthX,limit,edge,danger,warnings} from '../src/rampart-rules.js'

// A human-reachable policy: hold cut, use the charged skill, dodge on the last warning.
function defend(g,dt=.12){
 const seen=new Set(),events=new Set()
 while(g.time<80&&!g.end&&!g.broken){
  const gap=threat(g)
  const controls={attack:true,special:g.charge===100,dodge:!g.evade&&gap>=0&&gap<.16}
  for(const e of advance(g,dt,controls))events.add(e)
  seen.add(g.phase)
 }
 return {seen,events}
}
test('剑气长城 · 三重魔相在三处阵地可破，须亲手斩断命核',()=>{
 for(const line of ['wall','sword','forge']){
  for(const dt of [1/60,.049,.12])for(const stage of [0,3,5]){
   const g=battle(line,4,stage)
   const {seen,events}=defend(g,dt)
   assert.deepEqual([...seen],[0,1,2])
   assert.equal(g.boss,1)
   assert.equal(g.broken,true)
   assert.equal(g.end,'')
   assert.ok(events.has('parry')&&events.has('storm')&&events.has('heart'))
   assert.ok(g.time<55)
   advance(g,.12,{attack:true})
   assert.equal(g.end,'')
   assert.deepEqual(advance(g,.12,{finish:true}),['seal'])
   assert.equal(g.end,'win')
   assert.equal(g.boss,0)
   assert.deepEqual(advance(g,.12,{finish:true}),[])
  }
 }
})
test('四线索门槛不能由普攻、重战或任一末日阵地越过',()=>{
 for(const line of ['wall','forge','sword'])for(let n=0;n<4;n++){
  const g=battle(line,n,5)
  defend(g)
  assert.equal(g.end,'need')
  assert.equal(g.boss,1)
  advance(g,.12,{attack:true,special:true,finish:true})
  assert.equal(g.end,'need')
  assert.equal(g.boss,1)
 }
})
test('万剑破甲与归一是两次单独的输入',()=>{
 const g=battle('wall',4)
 g.boss=45;g.charge=100
 advance(g,.12,{special:true})
 assert.equal(g.broken,true)
 assert.equal(g.end,'')
 advance(g,.12,{special:true})
 assert.equal(g.end,'win')
})
test('战斗中失去长城，转入剑阁增伤、炉火蓄剑，保留战况',()=>{
 const g=battle('wall',4,3)
 g.boss=1301;g.charge=35
 advance(g,1.9)
 assert.ok(g.hazard)
 const h=g.hazard
 assert.equal(changeLine(g,'sword'),true)
 assert.equal(changeLine(g,'sword'),false)
 assert.equal(g.hp,1);assert.equal(g.charge,35)
 assert.equal(g.boss,1301);assert.equal(g.hazard,h)
 advance(g,.05,{attack:true})
 assert.equal(g.lastDamage,Math.round(9*1.4))
 const old=g.charge
 changeLine(g,'forge');advance(g,.5)
 assert.equal(g.health,1)
 assert.equal(g.hp,1)
 assert.ok(Math.abs(g.charge-old-2)<.01)
 g.end='win'
 assert.equal(changeLine(g,'wall'),false)
 assert.equal(g.line,'forge')
})
test('巡城能四向行动但不能越墙，巡城本身无伤害',()=>{
 const g=battle('wall',0,0)
 advance(g,8,{x:1,z:1,attack:true},true)
 assert.equal(g.x,limit);assert.equal(g.z,edge)
 advance(g,10,{x:-1,z:-1,attack:true,dodge:true},true)
 assert.equal(g.x,-limit);assert.equal(g.z,-edge)
 assert.equal(g.hp,g.health);assert.equal(g.boss,g.total);assert.equal(g.hazard,null)
})
test('燃烽解锁两处独立聚气点，必须驻留才能触发',()=>{
 for(const clues of [2,3]){
  const g=battle('wall',clues)
  g.z=0;g.x=-hearthX;g.charge=15
  advance(g,.25)
  assert.equal(g.charge,15)
  advance(g,.3)
  assert.equal(g.charge,clues===3?55:15)
  advance(g,.56)
  assert.equal(g.charge,clues===3?55:15)
  g.x=hearthX
  advance(g,.56)
  assert.equal(g.beacons,clues===3?2:0)
 }
})
test('天魔七招触碰即死，所有阵地都无法自行恢复、重开或破甲',()=>{
 const types=new Set()
 for(const line of ['wall','sword','forge']){
  for(const [phase,wave] of [[0,0],[0,1],[0,2],[0,3],[1,0],[1,1],[2,0]]){
   const g=battle(line,4,5)
   Object.assign(g,{phase,wave})
   advance(g,7)
   assert.equal(g.end,'loss');assert.equal(g.hp,0);assert.equal(g.hits,1)
   types.add(g.fatal)
   const time=g.time
   assert.equal(changeLine(g,'wall'),false)
   assert.deepEqual(advance(g,20,{attack:true,finish:true,special:true,dodge:true}),[])
   assert.equal(g.end,'loss');assert.equal(time,g.time)
  }
 }
 assert.deepEqual(types,new Set(Object.keys(warnings)))
})
test('破甲与受击处于同帧时仍会阵亡，万剑施展期间不抵伤',()=>{
 for(const simultaneous of [false,true]){
  const g=battle('wall',4)
  g.charge=100;g.delay=.001
  advance(g,.05)
  advance(g,threat(g)-(simultaneous?.001:.2))
  if(simultaneous)g.boss=2
  advance(g,.12,{special:true})
  if(!simultaneous){
   assert.ok(g.special>0)
   advance(g,.12)
  }
  assert.equal(g.end,'loss')
  assert.ok(!g.broken)
 }
})
test('锁魂雷狱内外伤害同源，双环之间可安然驻足',()=>{
 const g=battle('wall',4)
 g.phase=1;g.delay=.001
 advance(g,.1);assert.equal(g.hazard.kind,'thunder')
 const [core,outer]=g.hazard.forms
 assert.ok(danger(core,core.x,core.z))
 assert.ok(!danger(core,core.x+3.3,core.z)&&!danger(outer,core.x+3.3,core.z))
 assert.ok(danger(outer,core.x+5.4,core.z))
 advance(g,.5,{x:1})
 advance(g,1.8)
 assert.equal(g.hp,1)
})
test('轮刃锁定后不再偏转，显示位置与命中范围一致',()=>{
 const g=battle('wall',4)
 g.phase=2;g.delay=.001
 advance(g,.1)
 assert.equal(g.hazard.kind,'wheel')
 const first=g.hazard.forms[0].a
 advance(g,1.1)
 const angle=g.hazard.forms[0].a
 assert.notEqual(angle,first)
 advance(g,.5)
 assert.equal(g.hazard.forms[0].a,angle)
 for(const f of g.hazard.forms)assert.ok(danger(f,g.x,g.z))
})

