import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createLook} from '../src/look-control.js'

function device(gesture){
 const host=new EventTarget()
 let timer=null,ms=0
 Object.assign(host,{
  screen:{orientation:{angle:0}},performance:{now:()=>ms},
  DeviceOrientationEvent:gesture?{requestPermission:gesture}:{},DeviceMotionEvent:{},
  setTimeout(fn){timer=fn;return 1},clearTimeout(){timer=null}
 })
 const look=createLook(host),p={view:0,pitch:0}
 const emit=(name,fields)=>host.dispatchEvent(Object.assign(new Event(name),fields))
 return {
  host,p,look,api:look.api,
  orient:(beta,gamma)=>emit('deviceorientation',{beta,gamma}),
  gravity:(x,y,z)=>emit('devicemotion',{accelerationIncludingGravity:{x,y,z}}),
  step:(keys={},dt=.05,first=false)=>look.step(p,keys,dt,first),
  elapse:n=>ms+=n,timeout:()=>timer?.()
 }
}
test('视角 · 方向键加速、松开停转、短按、反向与俯仰上限',()=>{
 const {p,look,step}=device()
 step({ArrowLeft:true,ArrowUp:true})
 const first=p.view
 assert.ok(first>0&&p.pitch>0)
 step({ArrowLeft:true,ArrowUp:true})
 assert.ok(p.view>first*2)
 const stop=p.view
 step();assert.equal(p.view,stop)
 step({KeyE:true});assert.ok(p.view<stop)
 for(let i=0;i<32;i++)step({ArrowUp:true})
 assert.equal(p.pitch,.32)
 for(let i=0;i<64;i++)step({ArrowDown:true},.05,true)
 assert.equal(p.pitch,-1.39)
 const before=p.view
 look.press('ArrowRight');step()
 assert.ok(p.view<before)
 const after=p.view
 step({KeyW:true,KeyA:true})
 assert.equal(p.view,after)
})
test('视角 · 低帧与高刷转角一致，拖动不超调，暂停清空残余输入',()=>{
 for(const hz of [10,30,60,144]){
  const {p,look,step}=device()
  for(let i=0;i<hz;i++)step({ArrowRight:true},1/hz)
  assert.ok(Math.abs(p.view+2.18*(1-(1-Math.exp(-17))/17))<1e-9)
  p.view=0
  look.drag(100,50)
  step({},1/hz)
  assert.ok(p.view<0&&p.view>-.5)
  for(let i=0;i<hz/5;i++)step({},1/hz)
  assert.ok(Math.abs(p.view+.5)<1e-10&&Math.abs(p.pitch+.2)<1e-10)
  look.drag(-100,30);look.press('ArrowDown');look.pause()
  assert.equal(step(),false)
 }
})
test('体感 · 主动授权、冷启动、校准、静止死区与回正',async()=>{
 let asked=0
 const {api,step,p,orient,gravity}=device(async()=>{asked++;return 'granted'})
 const states=[],cancel=api.subscribe(q=>states.push(q.status))
 assert.equal(asked,0)
 orient(20,0);assert.equal(step(),false)
 assert.equal(await api.enable(),true);assert.equal(asked,1)
 orient(null,0);assert.equal(api.calibrate(),false)
 orient(40,0);orient(41,1);assert.equal(step(),false)
 orient(52,17);gravity(8,0,6)
 assert.equal(step(),true);assert.ok(p.view<0&&p.pitch>0)
 orient(40,0);assert.equal(step(),false)
 orient(31,-15);assert.equal(api.calibrate(),true);assert.equal(step(),false)
 orient(52,18)
 const pitch=p.pitch
 step({ArrowLeft:true});assert.equal(p.pitch,pitch)
 api.disable()
 orient(10,-32);assert.equal(step(),false)
 assert.deepEqual(states,['off','requesting','waiting','orientation','off'])
 cancel()
})
test('体感 · 重力备选，横竖屏旋转自动归中，过期信号不持续转动',async()=>{
 const {api,p,host,step,elapse,gravity,orient}=device()
 await api.enable()
 gravity(null,0,9.8);gravity(0,0,0)
 assert.equal(api.status,'waiting')
 gravity(0,6,8);gravity(-3,6,8)
 assert.equal(api.status,'gravity')
 step();assert.ok(p.view<0)
 host.screen.orientation.angle=90
 gravity(6,0,8);assert.equal(step(),false)
 const old=p.view
 gravity(6,3,8);step();assert.ok(p.view<old)
 host.screen.orientation.angle=270
 gravity(-6,0,8);assert.equal(step(),false)
 gravity(-4,0,9);step();assert.ok(p.pitch<0)
 elapse(800);assert.equal(step(),false)
 orient(20,0);assert.equal(api.status,'orientation')
 assert.equal(step(),false)
})
test('体感 · 拒绝、授权期间关闭、缺少设备及无信号降级',async()=>{
 const denied=device(async()=>'denied')
 assert.equal(await denied.api.enable(),false)
 assert.equal(denied.api.status,'denied')
 assert.equal(denied.api.enabled,false)
 assert.equal(denied.step({ArrowRight:true}),true)
 let grant
 const pending=device(()=>new Promise(resolve=>grant=resolve))
 const enable=pending.api.enable()
 pending.api.disable();grant('granted')
 assert.equal(await enable,false)
 pending.orient(45,14);assert.equal(pending.api.status,'off')
 for(const secure of [true,false]){
  const {host,api}=device()
  if(secure){delete host.DeviceOrientationEvent;delete host.DeviceMotionEvent}
  else host.isSecureContext=false
  assert.equal(await api.enable(),false)
  assert.equal(api.status,'unsupported')
 }
 const silent=device()
 await silent.api.enable()
 silent.timeout()
 assert.equal(silent.api.status,'unsupported')
 assert.equal(silent.api.enabled,false)
})
