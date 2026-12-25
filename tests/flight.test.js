import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {newWalker} from '../src/journey.js'
import {floor} from '../src/atlas.js'
import {dorsal} from '../src/celestial.js'
import {travel} from '../src/travel.js'

const idle={forward:0,right:0,up:false,down:false,sprint:false}
function setup(){
 const p=newWalker(),whale={group:new Group(),dorsal},state={modes:{}}
 const events=[]
 whale.group.position.set(12,29,-12)
 whale.group.scale.setScalar(1.37)
 const w=travel(p,whale,state,{sfx(){},toast(){},discovery:k=>events.push(k)})
 return {p,w,state,whale,events}
}
for(const hz of [24,60,120,240]){
 test('飞行 · '+hz+' Hz 松手保持高度，按 X 及自动降落均可触地',()=>{
  for(const manual of [true,false]){
   const {p,w}=setup(),dt=1/hz
   w.action('wing')
   for(let i=0;i<hz*2;i++)w.step(dt,{...idle,up:true})
   for(let i=0;i<hz;i++)w.step(dt,idle)
   const y=p.y
   assert.ok(y>floor(p.x,p.z)+16)
   for(let i=0;i<hz*50;i++)w.step(dt,idle)
   assert.ok(Math.abs(p.y-y)<.01)
   if(!manual)w.action('land')
   for(let i=0;i<hz*6&&w.air;i++)w.step(dt,{...idle,down:manual})
   assert.ok(!w.air&&p.on)
   assert.equal(p.y,floor(p.x,p.z))
  }
 })
}
test('飞行 · 剑印检查、85 处止升与改向中断追鲸',()=>{
 const {w,p,state}=setup()
 assert.equal(w.action('sword'),false)
 assert.equal(w.air,false)
 state.modes.sword={qualified:true}
 assert.equal(w.action('sword'),true)
 for(let i=0;i<600;i++)w.step(1/60,{...idle,up:true})
 assert.equal(p.y,85)
 w.action('whale')
 w.step(1/60,{...idle,right:1})
 assert.equal(w.goal,'')
 assert.equal(w.mode,'sword')
})
test('飞行 · 玩家自行下落触及鲸背，随鲸转弯后盘坐和起飞',()=>{
 const {w,p,whale,events}=setup()
 whale.group.rotation.set(.037,.38,.067)
 w.action('wing')
 for(let i=0;i<100;i++)w.step(1/60,idle)
 const deck=()=>whale.group.localToWorld(new Vector3(-4.47,dorsal(-4.47)-.018,0))
 const a=deck()
 p.x=a.x;p.y=a.y+4;p.z=a.z
 for(let i=0;i<90&&!w.aboard;i++)w.step(1/60,{...idle,down:true})
 assert.ok(w.aboard)
 w.action('sit')
 whale.group.position.set(-18,25,10)
 whale.group.rotation.set(.04,2.75,-.09)
 w.step(1/60,idle)
 assert.ok(deck().distanceTo(new Vector3(p.x,p.y,p.z))<.001)
 assert.equal(w.pose,'sit')
 w.step(1/60,{...idle,up:true})
 assert.equal(w.mode,'wing')
 assert.deepEqual(events,['back'])
})
test('飞行 · 不同方位自动追上移动的星鲸',()=>{
 for(let angle=0;angle<6;angle+=.55){
  const {w,whale}=setup()
  w.action('whale')
  for(let step=0;step<1200&&!w.aboard;step++){
   const a=angle+step/60*.057
   whale.group.position.set(39*Math.cos(a),24+4.6*Math.sin(a*4),-27+22*Math.sin(a+.34))
   whale.group.rotation.set(.02,Math.atan2(22*Math.cos(a+.34),39*Math.sin(a)),.05)
   w.step(1/60,idle)
  }
  assert.ok(w.aboard,'angle '+angle)
 }
})
