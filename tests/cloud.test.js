import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {verses,plain,identify,coupled,phrasing} from '../src/verse-book.js'
import {cloudGate,starHall,atCourt,atHall,cloudsAt,beyond} from '../src/cloud-map.js'
import {cloudWalk,palaceFlight} from '../src/cloud-path.js'
import {inside,box,constrain} from '../src/solid.js'
import {newWalker,snap,stepWalk} from '../src/journey.js'
import {travel} from '../src/travel.js'

test('吟风台 · 全文、题名、每句与跟吟字数逐一对应',()=>{
 for(const era of ['唐','宋'])assert.equal(verses.slice(0,24).filter(q=>q.era===era).length,12)
 for(const q of verses){
  assert.equal(q.lines.join(''),q.text)
  assert.ok(identify(q.title).some(m=>m.v===q&&m.cost===0))
  for(const [i,l] of q.lines.entries()){
   assert.ok(identify(l).some(m=>m.v===q&&m.cost===0))
   const {beats}=phrasing(l,i)
   assert.equal(beats.length,plain(l).length)
   assert.ok(beats[beats.length-1].ms>beats[0].ms)
  }
 }
})
test('吟风台 · 繁简和断句不影响匹配，误字保留近似提示',()=>{
 assert.equal(plain('但願 人長久。'),'但愿人长久')
 assert.equal(identify('不知天上宮闕　今夕是何年')[0].v.author,'苏轼')
 assert.equal(identify('千山鸟飞决')[0].cost,1)
 assert.equal(identify('千山鸟飞决')[0].v.title,'江雪')
 assert.ok(identify('李清照').length>1)
 assert.deepEqual(identify(' ？！'),[])
 assert.deepEqual(identify('紫色大鲸鱼'),[])
})
test('观星阁 · 星环联动和成就开关分离',()=>{
 const before=[6,1,4]
 let t=before
 for(const [i,n] of [[0,2],[1,-3],[2,-1]])for(let k=0;k<Math.abs(n);k++)t=coupled(t,i,Math.sign(n))
 assert.deepEqual(t,[0,0,0]);assert.deepEqual(before,[6,1,4])
 assert.equal(beyond({dimension:true}),false)
 const s={found:{'achievement/dimension':{}}}
 assert.equal(beyond(s),false);s.dimension=true;assert.equal(beyond(s),true)
})
test('云上宫阙 · 海面和天台同坐标分层，刷新后保留高度',()=>{
 assert.equal(cloudsAt(88,-96,Infinity),null)
 assert.ok(newWalker({x:88,z:-96}).y<1)
 assert.ok(atCourt(newWalker(snap(newWalker(cloudGate)))))
 assert.ok(atHall(newWalker(snap(newWalker(starHall)))))
})
test('云上宫阙 · 自正门、两翼、后廊绕开浑仪，走到观星阁',()=>{
 const walls=[{x:88,z:-131,low:72,h:77.3,r:2.38}]
 const route=cloudWalk(walls)
 for(const [x,z] of [[88,-96],[88,-150],[58,-126],[118,-126],[73,-115]]){
  const p=newWalker({x,z,y:73})
  p.way=route(p,starHall);p.target='observatory'
  assert.ok(p.way.length)
  for(let i=0;i<120&&p.way.length;i++){stepWalk(p,{},1/10,0,walls);assert.ok(atCourt(p))}
  assert.equal(p.way.length,0);assert.ok(atHall(p))
 }
 assert.deepEqual(route(newWalker(starHall),{x:66,z:-146}),[])
})
test('云上宫阙 · 从背面自动飞来时绕屋檐，最后落足门前',()=>{
 const walls=[box(88,-131,10,6.46,77.7,87)]
 const p=newWalker({x:88,z:-150})
 const whale={group:new Group(),dorsal:()=>1}
 const t=travel(p,whale,{found:{},modes:{}},{sfx(){}},walls)
 t.action('wing');p.y=79;t.setPoint(cloudGate)
 assert.ok(palaceFlight(p,walls).length>1)
 for(let i=0;i<290&&t.air;i++){
  t.step(.12,{})
  assert.ok(!inside(walls[0],p.x,p.y,p.z))
 }
 assert.ok(!t.air&&atCourt(p))
 assert.ok(Math.hypot(p.x-cloudGate.x,p.z-cloudGate.z)<1)
})
test('实体相交 · 屋顶双向限位，斜墙保留切线方向的速度',()=>{
 const roof=box(0,0,3,3,4,6)
 const p={x:0,y:2.5,z:0,vx:0,vy:3,vz:0}
 constrain(p,[roof],0,0,2)
 assert.ok(p.y<2.32&&p.vy===0)
 p.y=5.8;p.vy=-4;constrain(p,[roof],0,0,6.2)
 assert.ok(p.y>6&&p.vy===0)
 const wall=box(0,0,3,.08,0,4,Math.PI/4)
 Object.assign(p,{x:0,z:.24,y:1,vx:0,vz:-3})
 constrain(p,[wall],0,.52,1)
 assert.ok(!inside(wall,p.x,p.y,p.z))
 assert.ok(p.vx>1.4&&p.vz< -1.4)
})
