import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {award,bout,issue,tick,guide,record} from '../src/mech-rules.js'
import {vault} from '../src/vault.js'

function run(g,seconds){
 for(let i=0;i<Math.round(seconds*120);i++)tick(g,1/120)
}
function until(g,condition,seconds=4){
 for(let i=0;i<seconds*120;i++){
  if(condition())return
  tick(g,1/120)
 }
 assert.fail('条件逾时 '+JSON.stringify(guide(g)))
}
function strike(g,key){
 issue(g,key);until(g,()=>g.hero.act?.hit)
 until(g,()=>!g.hero.act)
}

test('负山的 GLB 可离线解码，保留层级、双 UV、材质参数和独立活动的手脚',async()=>{
 const data=readFileSync(new URL('../art/mech-fushan.glb',import.meta.url))
 const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
 let vertices=0,triangles=0,pivots=0
 scene.traverse(m=>{
  if(!m.isMesh)return
  pivots++
  const {attributes:a,index}=m.geometry
  for(const key of ['uv','uv1','color','normal','_surface'])assert.equal(a[key].count,a.position.count)
  assert.notDeepEqual(Array.from(a.uv.array.slice(0,16)),Array.from(a.uv1.array.slice(0,16)))
  vertices+=a.position.count;triangles+=index.count/3
 })
 assert.equal(pivots,19);assert.ok(vertices>30000&&triangles>20000)
 assert.equal(scene.getObjectByName('BootR').parent.name,'KneeR')
 assert.equal(scene.getObjectByName('FistL').parent.name,'ElbowL')
 assert.equal(scene.getObjectByName('Mask').parent.name,'Spine')
})
test('出力半拍才生效，同一击只结算一次，远处空挥无伤害',()=>{
 const g=bout(1),hp=g.bot.hp
 issue(g,'punch');run(g,.15);assert.equal(g.bot.hp,hp)
 run(g,.025);assert.equal(g.bot.hp,hp-9);assert.ok(g.freeze>0);assert.equal(g.hero.act.phase>=.5,true)
 run(g,.14);assert.ok(g.bot.x>.592);assert.ok(g.bot.pitch>0);assert.equal(g.total,1)
 const far=bout(1);far.hero.x=-2.33;strike(far,'kick')
 assert.equal(far.bot.hp,hp);assert.equal(far.total,0)
})
test('教学不会扣血，先拳再腿，挡住或让开，反击通关',()=>{
 const g=bout()
 run(g,10);assert.equal(g.step,0);assert.equal(g.pattern,0)
 strike(g,'punch');assert.equal(g.step,1)
 strike(g,'kick');assert.equal(g.step,2)
 run(g,3);assert.equal(g.hero.hp,100);assert.equal(g.final,'')
 g.input.guard=true;until(g,()=>g.reaction>0)
 assert.equal(g.step,3);assert.equal(guide(g)[2],'punch')
 issue(g,'punch');until(g,()=>g.final)
 assert.equal(g.final,'win');assert.equal(g.counters,1)
 const s={modes:{}};assert.deepEqual(award(s,g),[]);assert.equal(record(s).trained,true)
 assert.equal(s.modes.vault,undefined)
})
test('蓄力时间内侧步脱离直拳，闪避也能开启反击窗口',()=>{
 for(const useDodge of [false,true]){
  const g=bout(1)
  until(g,()=>g.bot.act?.phase>.27)
  if(useDodge)issue(g,'dodge')
  else g.input.z=1
  until(g,()=>g.bot.act?.hit)
  assert.ok(g.reaction>0);assert.equal(g.hero.hp,100)
  assert.ok(Math.abs(g.hero.z)>.3)
  g.input.z=0
  run(g,1.05);assert.equal(g.reaction,0)
 }
})
test('交替三击破甲，加回气血，迟拍重置连击',()=>{
 const g=bout(1);g.hero.hp=58
 strike(g,'punch');strike(g,'kick');strike(g,'punch')
 assert.equal(g.best,3);assert.equal(g.hero.hp,62)
 assert.ok(g.events.some(e=>e.finish&&e.type==='hit'))
 const late=bout();strike(late,'punch');run(late,1.2);strike(late,'kick')
 assert.equal(late.best,1)
})
test('赤铜会看破连续直拳，玄青的撞钟可以破防',()=>{
 const g=bout(2)
 for(let n=0;n<3;n++)strike(g,'punch')
 assert.equal(g.total,2)
 assert.ok(g.events.some(e=>e.type==='block'&&e.ai))
 const boss=bout(3);boss.input.guard=true
 until(boss,()=>boss.hero.hp<100,7)
 assert.ok(boss.events.some(e=>e.key==='hammer'&&e.type==='hit'))
 assert.ok(boss.defends>=1)
})
test('三阶实战均能获胜，首胜入箱一次，重赛只奖贝钱，落败无奖励',()=>{
 for(const level of [1,2,3]){
  const s={modes:{}},box=vault(s)
  for(const attempt of [0,1]){
   const g=bout(level),before=box.box[g.spec.item],coin=box.coin
   let last='kick'
   for(let i=0;i<1600&&!g.final;i++){
    const a=g.bot.act
    g.input.x=Number(g.bot.x-g.hero.x>1.14)
    g.input.guard=!!a&&!a.hit
    if(i%10===0){
     if(g.input.guard&&a?.key==='hammer'&&a.phase>.33)issue(g,'dodge')
     if(!g.input.guard){
      const key=last==='kick'?'punch':'kick'
      if(issue(g,key))last=key
     }
    }
    tick(g,1/60)
   }
   assert.equal(g.final,'win')
   assert.equal(award(s,g).length,attempt?1:2)
   assert.equal(box.box[g.spec.item],before+1-attempt);assert.ok(box.coin>coin)
   assert.deepEqual(award(s,g),[]);assert.equal(record(s).wins[level],attempt+1)
  }
  const lost=bout(level)
  run(lost,19);assert.equal(lost.final,'loss')
  assert.deepEqual(award(s,lost),[]);assert.equal(record(s).wins[level],2)
 }
})
test('不同绘制频率得到相同结果，移动与击退保持场内、双方不重叠',()=>{
 const result=rate=>{
  const g=bout(3);g.input.x=-1;g.input.z=1
  for(let i=0;i<rate*7;i++){
   tick(g,1/rate)
   assert.ok(g.bot.x-g.hero.x>.42)
   for(const q of [g.hero,g.bot]){
    assert.ok(Math.abs(q.x)<=2.771);assert.ok(Math.abs(q.z)<=1.351)
    assert.ok(Number.isFinite(q.pitch)&&Number.isFinite(q.roll))
   }
  }
  return [g.hero.hp,g.bot.hp,g.defends,g.pattern,g.hero.x,g.bot.x]
 }
 assert.deepEqual(result(30),result(120));assert.deepEqual(result(60),result(120))
})
