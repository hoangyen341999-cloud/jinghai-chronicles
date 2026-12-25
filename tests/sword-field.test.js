import test from 'node:test'
import assert from 'node:assert/strict'
import {fight,meeting,nextSeat,intent,stepFight,footprint,inside,distanceToRival,limit} from '../src/sword-field.js'

function run(g,seconds,keys={},rate=60){
 for(let i=0;i<Math.round(seconds*rate);i++)stepFight(g,1/rate,keys)
}
function combat(g,attack,rate=60){
 const {e,p}=g
 for(let i=0;i<rate*68&&!g.done;i++){
  const d=distanceToRival(g)
  const keys=d>1.72?{x:(e.x-p.x)/d,z:(e.z-p.z)/d}:{cut:true}
  if(attack==='none')keys.cut=false
  if(attack==='read'){
   if(e.pose==='wind'&&e.t/e.duration>.46){
    keys.cut=false
    if(e.foot.crush&&e.t/e.duration>.768)intent(g,'dash')
    else if(!e.foot.crush&&e.t/e.duration>.81)keys.guard=true
   }
   if(g.motes===3&&(!g.coach||g.lesson===4))intent(g,'moon')
  }
  stepFight(g,1/rate,keys)
  for(const a of [p,e]){
   assert.ok(Number.isFinite(a.x+a.z+a.yaw))
   assert.ok(Math.hypot(a.x,a.z)<=limit+1e-6)
   assert.ok(a.hp>=0&&a.hp<=a.max)
  }
  assert.ok(g.events.length<=32&&g.motes<=3)
 }
 assert.ok(g.done)
 return g
}
test('照雪 · 直刺、扇形、圆心震荡和追身霜花共用朝向及碰撞边界',()=>{
 const origin={x:0,z:0},target={x:2,z:0}
 const line=footprint('line',origin,target)
 assert.ok(inside(line,{x:.1,z:.78}))
 assert.ok(!inside(line,{x:.1,z:.83}))
 assert.ok(!inside(line,{x:5.76,z:0}))
 assert.ok(!inside(line,{x:-1,z:0}))
 const fan=footprint('fan',origin,target)
 assert.ok(inside(fan,{x:1,z:2}))
 assert.ok(!inside(fan,{x:0,z:2}))
 assert.ok(!inside(fan,{x:3,z:2}))
 assert.ok(inside(footprint('wave',origin,target),{x:-3,z:.1}))
 const frost=footprint('mist',origin,target)
 assert.equal(frost.x,2);assert.equal(frost.z,0)
 assert.ok(inside(frost,target));assert.ok(!inside(frost,origin))
})
test('照雪 · 移动方向、斜向速度、剑台边界、闪身冷却',()=>{
 const g=fight(0,{coach:true}),x=g.p.x,z=g.p.z
 run(g,.5,{x:-1,z:-1})
 assert.ok(g.p.x<x&&g.p.z<z)
 assert.ok(Math.abs(Math.hypot(x-g.p.x,z-g.p.z)-4.26*.5)<.01)
 intent(g,'dash');run(g,.43,{x:1,z:0})
 const cd=g.p.dashCd
 intent(g,'dash');run(g,.21,{x:1,z:0})
 assert.ok(g.p.dashCd<cd)
 assert.equal(g.events.filter(x=>x.kind==='dash').length,1)
 run(g,8,{x:1,z:-1})
 assert.ok(Math.abs(Math.hypot(g.p.x,g.p.z)-limit)<1e-6)
})
test('照雪 · 教学可等待，五步过关不用承受伤害',()=>{
 const g=fight(0,{coach:true})
 run(g,15)
 assert.equal(g.lesson,0);assert.equal(g.p.hp,g.p.max)
 combat(g,'read')
 assert.ok(g.win);assert.equal(g.lesson,5)
 assert.equal(g.p.hp,g.p.max);assert.equal(g.spells,1)
})
test('照雪 · 正面蓄势封剑，绕后可破，满光可中断',()=>{
 const g=fight()
 Object.assign(g.e,{x:0,z:0,pose:'wind',t:0,duration:3,yaw:0})
 Object.assign(g.p,{x:0,z:1.4,yaw:Math.PI})
 g.e.foot=footprint('line',g.e,g.p)
 intent(g,'cut');run(g,.6)
 assert.equal(g.hits,0);assert.ok(g.events.some(x=>x.kind==='bind'))
 g.p.z=-1.3
 intent(g,'cut');run(g,.6)
 assert.ok(g.hits===1&&g.backcuts===1&&g.motes===1)
 intent(g,'moon');run(g,.15)
 assert.equal(g.spells,0)
 g.motes=3;intent(g,'moon');run(g,.8)
 assert.equal(g.e.pose,'stun')
 assert.equal(g.spells,1);assert.equal(g.motes,0)
})
test('照雪 · 三位剑友均可战胜，硬拼有代价，快慢帧率都能弹剑',()=>{
 for(const i of [0,1,2]){
  assert.ok(!combat(fight(i),'none').win)
  const mash=combat(fight(i),'mash')
  assert.ok(mash.loss>0&&!mash.win)
  for(const rate of [24,60,120]){
   const win=combat(fight(i,{slow:rate===24}),'read',rate)
   assert.ok(win.win)
   assert.ok(win.parries>0&&win.spells>0)
   assert.ok(win.loss<mash.loss)
   const hp=win.p.hp
   intent(win,'dash');run(win,1)
   assert.equal(win.p.hp,hp)
  }
 }
})
test('照雪 · 留在金圈中格挡会失剑意，改为闪身能保住并积光',()=>{
 for(const key of ['guard','dash']){
  const g=fight()
  Object.assign(g.e,{x:0,z:0,pose:'wind',t:.88,duration:1,yaw:0})
  Object.assign(g.p,{x:0,z:1.47,yaw:Math.PI})
  g.e.foot=footprint('wave',g.e,g.p)
  intent(g,key);run(g,.32)
  if(key==='guard')assert.equal(g.p.hp,g.p.max-4)
  else{
   assert.equal(g.p.hp,g.p.max)
   assert.equal(g.dodges,1);assert.equal(g.motes,1)
  }
 }
})

test('照雪 · 剑会只在胜出后进下一席，煮茶补剑意，引潮补光，三席可连胜',()=>{
 const g=meeting(true)
 assert.equal(nextSeat(g,'tea'),null)
 combat(g,'read')
 assert.equal(g.foe,0)
 g.p.hp=5;g.motes=1
 assert.equal(nextSeat(g,'skip'),null)
 const tea=nextSeat(g,'tea'),tide=nextSeat(g,'tide')
 assert.equal(tea.p.hp,11);assert.equal(tea.motes,1)
 assert.equal(tide.p.hp,5);assert.equal(tide.motes,3)
 assert.equal(tide.foe,1);assert.equal(tea.slow,true)
 combat(tea,'read')
 const end=nextSeat(tea,'tide')
 combat(end,'read')
 assert.ok(end.win);assert.equal(end.foe,2)
 assert.equal(nextSeat(end,'tide'),null)
 const lost=combat(meeting(),'none')
 assert.equal(nextSeat(lost,'tea'),null)
})
