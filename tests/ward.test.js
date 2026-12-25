import test from 'node:test'
import assert from 'node:assert/strict'
import * as game from '../src/ward-model.js'
import {auto} from './ward-playbook.mjs'
const point=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function advance(s,n){
 for(let k=0;k<n;k++){game.tick(s);s.events.length=0}
}
test('御 · 三地五条潮路都连续可走，且阵位不压路',()=>{
 let n=0
 for(const b of game.boards){
  assert.equal(b.sites.length,10)
  for(const path of b.routes){
   assert.ok(path.length>22)
   for(let site of b.sites)assert.ok(Math.min(...path.nodes.map(node=>point(site,node)))>1)
   let previous=path.point(0)
   for(let i=.061;i<path.length;i+=.061){
    const p=path.point(i)
    assert.ok(point(previous,p)>.059&&point(previous,p)<.062)
    previous=p
   }
   assert.ok(point(path.point(path.length),b.end)<1e-6)
   n++
  }
 }
 assert.equal(n,5)
})
test('御 · 首潮前拆装无损，开战后不能靠回收赚钱，升级路线互斥',()=>{
 const s=game.start({seed:1441})
 const start=s.gold
 assert.equal(game.build(s,4,'fire'),false)
 assert.equal(game.build(s,-1,'bow'),false)
 assert.equal(game.build(s,0,'fire'),true);assert.equal(s.gold,start-70)
 assert.equal(game.upgrade(s,0,1),false)
 assert.equal(game.sell(s,0),true);assert.equal(s.gold,start)
 assert.equal(game.sell(s,0),false)
 assert.ok(game.build(s,0,'bow'));assert.ok(game.upgrade(s,0,0))
 assert.equal(s.towers[0].branch,0)
 assert.ok(game.sendWave(s));assert.equal(game.sendWave(s),false)
 game.sell(s,0)
 assert.ok(s.gold<start)
 assert.equal(game.build(s,0,'unknown'),false)
})
test('御 · 一次性阵符只能三选一，不能反复领取',()=>{
 const s=game.start({seed:5893,blessing:3})
 assert.equal(s.phase,'choose')
 assert.equal(new Set(s.options).size,3)
 assert.ok(!game.choose(s,-1));assert.ok(!game.build(s,1,'bow'))
 const n=s.options[0]
 assert.ok(game.choose(s,n));assert.equal(s.phase,'ready')
 assert.equal(s.marks.length,1)
 assert.ok(!game.choose(s,n))
 game.offer(s);assert.ok(!s.options.includes(n))
})
test('御 · 预览不会改变随机种子或潮灵序列',()=>{
 for(let seed=1;seed<=180;seed++){
  const s=game.start({seed,map:seed%3,mode:seed%2}),before=game.snapshot(s)
  const first=game.wavePlan(s),second=game.wavePlan(s)
  assert.deepEqual(first,second);assert.deepEqual(before,game.snapshot(s))
  game.sendWave(s)
  assert.deepEqual(first,s.script)
  for(const {route,at} of first){assert.ok(game.boards[s.map].routes[route]);assert.ok(at>=0)}
 }
})
test('御 · 中途存档恢复，潮灵、塔、资源和下一次选符逐帧一致',()=>{
 const s=game.start({seed:41992,map:1})
 game.build(s,4,'frost');game.build(s,7,'bow')
 game.sendWave(s);advance(s,218)
 assert.ok(s.foes.length>0)
 const resumed={...JSON.parse(JSON.stringify(game.snapshot(s))),events:[]}
 const oldWave=s.wave
 advance(s,1520);advance(resumed,1520)
 assert.equal(s.phase,'ready');assert.equal(s.wave,oldWave)
 game.sendWave(s);game.sendWave(resumed)
 advance(s,1820);advance(resumed,1820)
 assert.deepEqual(game.snapshot(s),game.snapshot(resumed))
 assert.ok(JSON.stringify(game.snapshot(s)).length<35000)
})
test('御 · 雷击空放不扣蓄力，落雷生效后不能立刻连击',()=>{
 const s=game.start({seed:7,blessing:2})
 assert.equal(game.storm(s,0,0),-1)
 game.sendWave(s)
 assert.equal(game.storm(s,9,9),0);assert.equal(s.charge,1)
 advance(s,48)
 const e=s.foes[0]
 assert.ok(e)
 assert.ok(game.storm(s,e.x,e.z)>0);assert.equal(s.cast,1)
 assert.equal(game.storm(s,e.x,e.z),-1)
 assert.equal(s.charge,0);advance(s,55)
 assert.ok(s.charge>0&&s.charge<1)
})
test('御 · 共鸣只照顾邻塔，重新布阵后能重新计算',()=>{
 const s=game.start()
 s.gold=510
 game.build(s,3,'frost')
 game.build(s,9,'bow')
 const start=game.profile(s,4)
 game.upgrade(s,3,1)
 assert.ok(game.profile(s,4).haste)
 assert.ok(game.profile(s,4).delay<start.delay)
 assert.equal(game.profile(s,9).haste,false)
 game.sell(s,3)
 assert.deepEqual(game.profile(s,4),start)
})
test('御 · 只看初始塔守不住，组合塔与落雷可守完三图',()=>{
 for(let map of [0,1,2]){
  const bare=auto(map,0,3333,'one').s,used=auto(map,0,3333,'mix').s
  assert.equal(bare.won,false);assert.equal(game.stars(bare),0)
  assert.ok(used.won);assert.ok(used.cast>0)
  assert.ok(used.score>bare.score)
 }
})
test('御 · 三张试炼图可过，最晚的无尽潮有真实压力',()=>{
 for(let map of [0,1,2]){
  const pass=[34,35,36,37,38,39].map(seed=>auto(map,1,seed,'mix',3).s)
  assert.ok(pass.some(s=>s.won),game.boards[map].name)
  const late=auto(map,2,35,'mix',3).s
  assert.ok(late.wave>5&&late.wave<25)
  assert.equal(late.phase,'done')
  assert.equal(late.hp,0)
  assert.ok(!game.sendWave(late))
 }
})

import {audit,reviewHTML} from '../src/ward-review.js'
test('御 · 三地自选目标都有实际可行解，不牵动其他地图',()=>{
 for(const [map,policy] of ['mixFour','mixSilent','mixFrost'].entries()){
  const {s}=auto(map,0,3333,policy)
  const objective=game.challenges[map]
  assert.equal(game.challengeWon(s),true,objective.name)
  assert.ok(game.challengeText(s).includes(String(game.challengeStats(s))))
  assert.ok(reviewHTML(s).includes(objective.name))
  assert.ok(audit(s).leader.damage>0)
  assert.equal(game.challengeWon({...s,won:false}),false)
  assert.equal(game.challengeWon({...s,peak:5,cast:1,struck:3}),false)
 }
})
test('御 · 已回收塔的伤害保留在阵位，复盘不改变防守',()=>{
 const s=game.start({seed:14192})
 game.sendWave(s)
 advance(s,1350)
 assert.equal(s.phase,'ready')
 const before=audit(s),snapshot=game.snapshot(s)
 reviewHTML(s)
 assert.deepEqual(snapshot,game.snapshot(s))
 assert.ok(before.sum>0)
 game.sell(s,4)
 assert.equal(audit(s).sum,before.sum)
 assert.equal(audit(s).line[4].kind,'bow')
 game.build(s,4,'fire')
 assert.equal(audit(s).sum,before.sum)
 assert.equal(audit(s).line[4].kind,'fire')
})
test('御 · 积雷、连珠、凝川、共鸣与穿杨路线在同位产生不同收益',()=>{
 const s=game.start({seed:110})
 s.gold=1500
 const normal=game.profile(s,4)
 game.upgrade(s,4,0)
 const multi=game.profile(s,4)
 assert.equal(multi.shots,2)
 game.sell(s,4)
 game.build(s,4,'bow')
 game.upgrade(s,4,1)
 const piercing=game.profile(s,4)
 assert.ok(piercing.r>multi.r)
 assert.ok(piercing.power>normal.power&&piercing.delay>multi.delay)
 game.build(s,3,'frost')
 const frost=game.profile(s,3)
 game.upgrade(s,3,0)
 assert.ok(game.profile(s,3).slow>frost.slow)
 game.sell(s,3);game.build(s,3,'frost');game.upgrade(s,3,1)
 assert.ok(game.profile(s,4).delay<piercing.delay)
 s.marks=[3]
 game.sendWave(s);s.charge=0
 advance(s,211)
 assert.equal(s.charge,1)
})
test('御 · 移阵一潮一次，不刷灵砂、冷却或历史伤害',()=>{
 const s=game.start({seed:34})
 game.build(s,3,'frost')
 assert.equal(game.shift(s,4,7),false)
 game.sendWave(s);advance(s,3)
 assert.equal(game.shift(s,4,7),false)
 advance(s,1200)
 s.wave=3
 game.sendWave(s)
 advance(s,150)
 const before=audit(s),gold=s.gold,old=s.towers[4],timer=old.cd
 assert.equal(game.shift(s,4,28),false)
 assert.equal(game.shift(s,4,4),false)
 assert.equal(game.shift(s,7,4),false)
 assert.ok(game.shift(s,4,3))
 assert.equal(s.towers[3],old)
 assert.equal(s.towers[4].kind,'frost')
 assert.equal(old.cd,timer)
 assert.equal(s.gold,gold)
 assert.equal(s.shifts,1)
 for(let i of [3,4]){
  assert.equal(audit(s).line[i].damage,before.line[i].damage)
  assert.equal(audit(s).line[i].kills,before.line[i].kills)
 }
 assert.equal(game.shift(s,3,4),false)
 const restored={...game.snapshot(s),events:[]}
 assert.equal(game.shift(restored,3,4),false)
 advance(s,1600);advance(restored,1600)
 assert.deepEqual(game.snapshot(s),game.snapshot(restored))
})
test('御 · 星沉浦试炼第八潮，及时调塔可在同样开局下扭转败局',()=>{
 const a=auto(2,1,34,'mix').s,b=auto(2,1,34,'mixLast').s
 assert.deepEqual(a.summary.slice(0,7),b.summary.slice(0,7))
 assert.deepEqual(a.marks,b.marks)
 assert.equal(a.wave,8)
 assert.equal(b.wave,8)
 assert.equal(a.hp,0)
 assert.equal(b.hp,4)
 assert.equal(b.shifts,1)
 assert.ok(b.savedByShift)
 assert.equal(b.won,true)
})
test('御 · 星沉浦末潮双龙走不同路，混合阵和调塔都有稳定解',()=>{
 let basic=0,four=0,shifted=0
 for(let seed=33;seed<57;seed++){
  const s=game.start({map:2,seed});s.wave=5
  const pair=game.wavePlan(s).filter(v=>v.kind==='dragon')
  assert.deepEqual(pair.map(v=>v.route),[0,1])
  basic+=Number(auto(2,0,seed,'naive').s.won)
  four+=Number(auto(2,0,seed,'mixFour').s.won)
  shifted+=Number(auto(2,0,seed,'mixLast').s.won)
 }
 assert.ok(basic<6)
 assert.equal(four,24)
 assert.equal(shifted,24)
})
test('御 · 换潮势每次发生可见变化，连续三次能看齐三种规则',()=>{
 for(let seed=1;seed<=5000000;seed+=7357){
  const next=game.nextWeather(seed),later=game.nextWeather(next)
  for(let v of [next,later])assert.ok(v>=1&&v<=5000000)
  assert.equal(new Set([seed,next,later].map(k=>game.sky(game.start({mode:1,seed:k}))[0])).size,3)
 }
})
test('御 · 六艺谱记录实际守住的潮次，失败与新开不会降低纪录',()=>{
 const progress={}
 const s=game.start({seed:3333})
 assert.equal(game.keepBestWave(progress,s),0)
 game.sendWave(s)
 advance(s,45)
 assert.equal(game.keepBestWave(progress,s),0)
 advance(s,1600)
 assert.equal(s.phase,'ready')
 assert.equal(game.keepBestWave(progress,s),1)
 game.sendWave(s);advance(s,1600)
 assert.equal(s.phase,'choose')
 assert.equal(game.keepBestWave(progress,s),2)
 game.choose(s,s.options[0]);game.sendWave(s)
 advance(s,1650)
 assert.equal(s.phase,'done')
 assert.equal(s.won,false)
 assert.equal(game.clearedWaves(s),2)
 assert.equal(game.keepBestWave(progress,s),2)
 assert.equal(game.keepBestWave(progress,game.start({map:2})),2)
 const previous={records:{'0_0':{best:6},'1_2':{best:9}}}
 assert.equal(game.keepBestWave(previous,s),9)
 const run={...s,mode:2,wave:12,hp:0,won:true}
 assert.equal(game.keepBestWave(previous,run),11)
 assert.equal(previous.topWave,11)
})
test('御 · 急流多给灵砂，同等无损通关不会多计分',()=>{
 const a=[33,34,35].map(seed=>auto(0,1,seed,'mix').s)
 assert.deepEqual(a.map(s=>s.weather),[1,2,3])
 for(const s of a){
  assert.ok(s.won&&s.perfect)
  assert.equal(s.kills,129)
  assert.equal(s.score,10953)
 }
})

test('御 · 两只浮鳞和两条蜃龙漏过，复盘指向主要耐久损失',async()=>{
 const {audit}=await import('../src/ward-review.js')
 let s=game.start({map:2,mode:2,seed:39})
 Object.assign(s,{wave:10,leaks:{fish:2,ray:1,dragon:2},gateLoss:{fish:2,ray:1,dragon:7},hp:0,phase:'done'})
 assert.equal(game.pressure(s),'dragon')
 assert.match(game.result(s).desc,/蜃龙.*7 点耐久/)
 assert.match(audit(s).tip,/蜃龙.*7 点耐久/)
 delete s.gateLoss
 assert.equal(audit(s).arrived,'dragon')
 assert.match(game.result(s).desc,/蜃龙/)
})
test('御 · 最后一击只算实际耐久损失，重载后与结算一致',()=>{
 const s=game.start({map:1,mode:1,seed:36})
 let steps=0
 while(s.hp>0&&steps<19000){
  if(s.phase==='ready')game.sendWave(s)
  if(s.phase==='choose')game.choose(s,s.options[0])
  advance(s,1);steps++
 }
 assert.equal(s.hp,0)
 assert.equal(Object.values(s.gateLoss).reduce((sum,n)=>sum+n,0),10)
 assert.equal(game.pressure(game.snapshot(s)),game.pressure(s))
})
