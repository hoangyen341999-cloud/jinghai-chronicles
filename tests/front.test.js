import test from 'node:test'
import assert from 'node:assert/strict'
import {fronts,consumed,newWar,restoreWar,enlist,withdraw,tickWar,tickField,total} from '../src/front-rules.js'
import {freshWatch,fallen,defeatDemon} from '../src/siege-rules.js'
const simulate=(f,w,q,duration,key)=>{
 for(let t=0;t<duration&&!f.result&&w.hp>0;t+=.025){
  w.pulse=Math.max(0,w.pulse-.025)
  tickField(f,q,.025,typeof key==='function'?key(t):key,w)
 }
}
test('烽火 · 十岛在没有主角时自动迎战，守兵持续减员，外岛先后陷落',()=>{
 const w=newWar(),lost=[]
 assert.equal(new Set(fronts.map(f=>f.id)).size,10)
 for(let j=0;j<24;j++){
  const counts=w.sites.map(g=>g.guards.length)
  tickWar(w,j*60,'',60)
  for(const [i,g] of w.sites.entries()){
   assert.ok(g.guards.length<=counts[i])
   if(g.result==='lost'&&!lost.includes(i))lost.push(i)
  }
  if(!j)assert.ok(w.sites.every(g=>g.spawn&&g.t>0))
 }
 assert.equal(lost.length,10)
 assert.ok(w.sites.every(g=>g.taint===1&&g.allied>0))
 assert.notEqual(lost[0],9)
})
test('烽火 · 战图离场、转场、读档均不会补员，轮回后重新开战',()=>{
 const w=newWar(),q=fronts[0],g=enlist(w,q)
 simulate(g,w,q,12,{weapon:'bow',attack:true})
 assert.ok(g.guards.length<q.count&&g.guards.length>0)
 const left=g.guards.map(u=>u.id)
 withdraw(g);w.relic=true
 tickWar(w,0,'horse',4)
 const s={modes:{fronts:JSON.parse(JSON.stringify(w))}},after=restoreWar(s,freshWatch())
 const back=enlist(after,q)
 assert.ok(back.relic&&back.p.weapon==='bow')
 assert.ok(back.guards.every(b=>left.includes(b.id)))
 assert.equal(g.kills,back.kills)
 assert.equal(g.pools.length,back.pools.length)
 assert.equal(g.taint,back.taint)
 const next=restoreWar(s,freshWatch(2))
 assert.equal(next.relic,false);assert.equal(next.sites[0].guards.length,q.count)
})
test('烽火 · 战斗阵列中含三种敌兵，魔兵死后延时爆炸，留下污染，净化生效',()=>{
 const w=newWar(),q=fronts[1],g=enlist(w,q)
 simulate(g,w,q,.03,{})
 assert.deepEqual(new Set(g.enemies.map(b=>b.kind)),new Set(['horn','brute','wing']))
 simulate(g,w,q,1.14,{attack:true,weapon:'bow'})
 assert.ok(g.bombs.length>0);assert.equal(g.pools.length,0)
 simulate(g,w,q,1.5,{})
 assert.ok(g.pools.length>0)
 Object.assign(g.p,{x:g.pools[0].x,z:g.pools[0].z})
 const before=g.taint
 simulate(g,w,q,.02,{power:true})
 assert.ok(g.taint<before)
})
test('烽火 · 持剑贴身与远弓都能独立保卫海岛',()=>{
 for(const weapon of ['sword','bow']){
  const w=newWar(),q=fronts[3],g=enlist(w,q)
  simulate(g,w,q,84,{weapon,attack:true,power:true})
  assert.equal(g.result,'saved')
  assert.ok(w.hp>0&&g.kills>50)
  assert.equal(g.kills+g.allied+g.breach,total)
  assert.equal(g.taint,0)
 }
})
test('烽火 · 神器星落受冷却约束，三箭具穿透效果，十座岛均可生还',()=>{
 for(const q of fronts){
  const w=newWar();w.relic=true
  const g=enlist(w,q)
  tickField(g,q,.025,{},w)
  tickField(g,q,.025,{weapon:'bow',attack:true,power:true},w)
  assert.equal(w.pulse,8)
  assert.ok(g.fx.some(f=>f.kind==='star'))
  assert.equal(g.shots.length,3)
  assert.ok(g.shots.every(x=>x.n===4))
  simulate(g,w,q,64,{attack:true,power:true,weapon:'bow'})
  assert.equal(g.result,'saved')
 }
})
test('烽火 · 自爆可以导致真实身陨，读档保留灵体，无法继续斩核',()=>{
 const w=newWar(),q=fronts[0],g=enlist(w,q)
 simulate(g,w,q,40,{attack:true,weapon:'sword'})
 assert.equal(w.hp,0)
 const watch=freshWatch();watch.known=4
 assert.equal(fallen(watch,'legion',q),true);assert.equal(defeatDemon(watch),false)
 const s={modes:{fronts:w}}
 assert.equal(restoreWar(s,watch).hp,0)
})
test('烽火 · 七处外围阵地陷落后封闭，三个核心保留，战胜天魔恢复通路',()=>{
 const w=newWar(),watch=freshWatch(),s={modes:{fronts:w,siege:watch}}
 tickWar(w,0,'',1440)
 assert.equal(fronts.filter(q=>consumed(s,q.id)).length,7)
 assert.equal(consumed(s,'forge'),false)
 watch.known=4;defeatDemon(watch)
 assert.ok(!fronts.some(q=>consumed(s,q.id)))
})
