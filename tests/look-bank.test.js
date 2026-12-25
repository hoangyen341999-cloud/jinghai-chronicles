import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createBank} from '../src/look-bank.js'
import {createLook} from '../src/look-control.js'

test('重力镜头 · 10–144 Hz 下同样的缓入与回稳，不污染朝向、俯仰或移动',()=>{
 for(const hz of [10,30,60,144]){
  const dt=1/hz,look=createLook({}),p={view:0,pitch:0}
  let last=0
  for(let i=0;i<hz;i++){
   look.step(p,{ArrowLeft:true},dt)
   assert.ok(look.bank.roll>last)
   last=look.bank.roll
  }
  assert.ok(Math.abs(last-.108*Math.tanh(.55*2.18))<1e-5)
  const pose={...p}
  for(let i=0;i<hz;i++){
   assert.equal(look.step(p,{},dt),false)
   assert.ok(look.bank.roll>=0&&look.bank.roll<=last)
   last=look.bank.roll
  }
  assert.equal(last,0)
  assert.deepEqual(p,pose)
 }
})

test('重力镜头 · 反向、拖拽、上下视角有惯性，回到原定角，暂停时立即归零',()=>{
 for(const sign of [1,-1]){
  const look=createLook({}),p={view:0,pitch:0}
  look.drag(-sign*40,-sign*30)
  look.step(p,{},1/60)
  assert.ok(look.api.roll*sign>0&&look.api.pitchLag*sign<0)
  assert.ok((p.pitch+look.api.pitchLag)*sign>0)
  for(let i=0;i<70;i++)look.step(p,{},1/60)
  assert.ok(Math.abs(p.pitch-sign*.12)<1e-10)
  assert.equal(look.api.pitchLag,0)
  for(let i=0;i<12;i++)look.step(p,{ArrowRight:true,ArrowDown:true},1/60)
  assert.ok(look.api.roll<0&&look.api.pitchLag>0)
  for(let i=0;i<14;i++)look.step(p,{ArrowLeft:true,ArrowUp:true},1/60)
  assert.ok(look.api.roll>0&&look.api.pitchLag<0)
  look.pause()
  assert.equal(look.api.pitchLag,0)
  assert.equal(look.api.roll,0)
 }
})

test('重力镜头 · 俯仰极限附近衰减，强弱、飞行与近景幅度有上限，关闭时角度不变',()=>{
 const bank=createBank()
 function amplitude(level,scale,elevation=0){
  bank.reset()
  for(let i=0;i<80;i++)bank.step(1/60,2,2,elevation,level,scale)
  assert.ok(Math.abs(bank.pitch)<.057)
  return bank.roll
 }
 const near=amplitude(1,.74),walk=amplitude(1,1),fly=amplitude(1,1.28),strong=amplitude(2,1.28)
 assert.ok(near<walk&&walk<fly&&fly<strong&&strong<13*Math.PI/180)
 assert.ok(amplitude(2,1.28,1.39)<near)
 bank.step(1/60,.2,.2,0,0)
 assert.equal(bank.roll,0);assert.equal(bank.pitch,0)
 const on=createLook({}),off=createLook({}),a={view:0,pitch:0},b={view:0,pitch:0}
 for(let i=0;i<24;i++){
  const keys={ArrowRight:true,ArrowDown:true}
  on.step(a,keys,.02,false,false,2)
  off.step(b,keys,.02,false,false,0)
 }
 assert.deepEqual(a,b)
 assert.equal(off.api.roll,0);assert.equal(off.api.pitchLag,0)
})

test('重力镜头 · 手机按屏幕重力向量倾斜，手动优先，校准、转屏和超时不会残留侧倾',async()=>{
 let ms=0
 const host=Object.assign(new EventTarget(),{
  DeviceMotionEvent:{},screen:{orientation:{angle:0}},performance:{now:()=>ms},setTimeout(){},clearTimeout(){}
 })
 const look=createLook(host),p={view:0,pitch:0}
 const gravity=(x,y,z)=>host.dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{x,y,z}}))
 await look.api.enable()
 gravity(0,6,8);gravity(-2,6,8)
 assert.ok(Math.abs(look.api.readTilt().lean+Math.atan2(2,6))<1e-8)
 look.step(p,{},.1)
 assert.ok(look.api.roll<0)
 for(let i=0;i<5;i++)look.step(p,{ArrowLeft:true},.05)
 assert.ok(look.api.roll>0)
 look.api.calibrate()
 assert.equal(look.api.readTilt().lean,0)
 host.screen.orientation.angle=90
 gravity(6,0,8)
 assert.equal(look.api.readTilt().lean,0)
 gravity(6,-3,8)
 assert.ok(look.api.readTilt().lean>0)
 ms=710
 assert.equal(look.api.readTilt(),null)
 for(let i=0;i<25;i++)look.step(p,{},.05)
 assert.equal(look.api.roll,0)
 look.dispose()
})
