import {createBank} from './look-bank.js'
// Convert both browser sensor formats to the same angles in screen coordinates.
// Heading is deliberately ignored. Looking around must also work without a compass.
const {sin,cos,hypot,atan2,abs,exp,min,max,PI}=Math
const rad=PI/180
const messages={
 off:'体感已关闭',
 requesting:'等待动作与方向权限…',
 waiting:'请保持舒适的握姿，正在读取手机姿态…',
 orientation:'陀螺仪已开启 · 轻倾转向，回正停下',
 gravity:'重力感应已开启 · 轻倾转向，回正停下',
 denied:'未获动作与方向权限，可在浏览器设置中允许，或继续拖动画面。',
 unsupported:'未收到体感信号。可在支持体感的手机浏览器中用 HTTPS 打开，或继续拖动画面。'
}
function tiltSpeed(angle){
 const strength=min(1,max(0,(abs(angle)/rad-2.6)/19))
 return Math.sign(angle)*strength*(.47+.53*strength)
}
function tiltSensor(host){
 const listeners=new Set()
 let status='off',generation=0,timeout,base=null,sample=null,screenAngle,gravitySign=1
 const time=()=>host.performance.now()
 function change(next){
  if(next===status)return
  status=next
  for(const notify of listeners)notify(api)
 }
 function receive(source,x,y,z){
  const angle=host.screen?.orientation?.angle??host.orientation??0
  const c=cos(angle*rad),s=sin(angle*rad)
  const horizontal=x*c-y*s,vertical=x*s+y*c
  const reset=source!==status||screenAngle!==angle
  screenAngle=angle
  if(source==='gravity'&&reset)gravitySign=vertical+z<0?-1:1
  const sign=source==='gravity'?gravitySign:1
  sample={x:atan2(horizontal*sign,hypot(vertical,z)),y:atan2(vertical*sign,z*sign),
   roll:atan2(horizontal*sign,vertical*sign),projection:hypot(horizontal,vertical)/hypot(horizontal,vertical,z),time:time()}
  if(reset||!base)base=sample
  if(timeout!==undefined){host.clearTimeout(timeout);timeout=undefined}
  change(source)
 }
 function orient({beta,gamma}){
  if(!Number.isFinite(beta)||!Number.isFinite(gamma))return
  const b=beta*rad,g=gamma*rad
  receive('orientation',-cos(b)*sin(g),sin(b),cos(b)*cos(g))
 }
 function motion({accelerationIncludingGravity:v}){
  if(status==='orientation'&&sample&&time()-sample.time<700)return
  if(!v||![v.x,v.y,v.z].every(Number.isFinite))return
  const length=hypot(v.x,v.y,v.z)
  if(length<6||length>14)return
  receive('gravity',v.x,v.y,v.z)
 }
 function stop(next='off'){
  ++generation
  host.removeEventListener('deviceorientation',orient)
  host.removeEventListener('devicemotion',motion)
  if(timeout!==undefined)host.clearTimeout(timeout)
  timeout=undefined
  sample=base=null
  change(next)
 }
 async function enable(){
  if(api.enabled)return status!=='requesting'
  const id=++generation,orientation=host.DeviceOrientationEvent,movement=host.DeviceMotionEvent
  if(host.isSecureContext===false||(!orientation&&!movement)){change('unsupported');return false}
  change('requesting')
  // Ask from the original user gesture. Never request at load, resume, or rotation.
  const gate=orientation?.requestPermission?orientation:movement
  if(gate?.requestPermission){
   let permission
   try{permission=await gate.requestPermission()}catch{permission='denied'}
   if(id!==generation)return false
   if(permission!=='granted'){stop('denied');return false}
  }
  if(id!==generation)return false
  host.addEventListener('deviceorientation',orient)
  host.addEventListener('devicemotion',motion)
  timeout=host.setTimeout(()=>stop('unsupported'),4000)
  change('waiting')
  return true
 }
 const api={
  enable,disable(){stop()},
  calibrate(){
   if(!sample||time()-sample.time>700)return false
   base=sample;return true
  },
  get message(){return messages[status]},
  get status(){return status},
  get enabled(){return ['requesting','waiting','orientation','gravity'].includes(status)},
  subscribe(fn){listeners.add(fn);fn(api);return ()=>listeners.delete(fn)}
 }
 return {
  api,
  read(){
   if(!sample||!base||time()-sample.time>700)return null
   const dx=sample.x-base.x,dy=sample.y-base.y,dr=sample.roll-base.roll
   const x=tiltSpeed(dx)
   // Roll is ill-defined for a nearly flat device. Blend back to the
   // horizontal tilt and suppress noise inside the steering dead zone.
   const confidence=min(1,max(0,(min(base.projection,sample.projection)-.16)/.44))
   const tilt=dx*(1-confidence)+atan2(sin(dr),cos(dr))*confidence
   const lean=Math.sign(x)*min(.62,max(0,tilt*Math.sign(x)),abs(x)*2)
   return {x,y:tiltSpeed(atan2(sin(dy),cos(dy))),lean}
  },
  dispose(){listeners.clear();stop()}
 }
}

// Integrate a short speed ramp analytically, independent of frame rate.
// There is no coast on key release or when the phone returns to neutral.
function axis(){
 let speed=0
 return (target,dt)=>{
  if(!target){speed=0;return 0}
  if(target*speed<0)speed=0
  const gain=target-speed,delta=gain*(1-exp(-dt*17))
  speed+=delta
  return target*dt-delta/17
 }
}
export function createLook(host=window){
 const tilt=tiltSensor(host),horizontal=axis(),vertical=axis(),taps=new Set()
 const bank=createBank()
 tilt.api.readTilt=tilt.read
 Object.defineProperties(tilt.api,{roll:{get:()=>bank.roll},pitchLag:{get:()=>bank.pitch}})
 let yaw=0,pitch=0
 function pause(){
  bank.reset()
  yaw=pitch=0
  horizontal(0,0);vertical(0,0)
  taps.clear()
 }
 function step(p,keys,dt,first=false,touching=false,level=1,scale=1){
  if(dt<=0)return false
  const x=(keys.ArrowLeft||keys.KeyQ?1:0)-(keys.ArrowRight||keys.KeyE?1:0)
  const y=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0)
  // Manual aiming takes precedence, including during a two-finger zoom.
  const tiltNow=touching||yaw||pitch||x||y||taps.size?null:tilt.read()
  let dx=horizontal(x||tiltNow?.x||0,dt)*(first?1.72:2.18)
  let dy=vertical(y||tiltNow?.y||0,dt)*1.38
  // Keep very short taps even if press and release happened between frames.
  for(const key of taps)if(!keys[key]){
   if(!x&&(key==='ArrowLeft'||key==='KeyQ'))dx+=.028
   if(!x&&(key==='ArrowRight'||key==='KeyE'))dx-=.028
   if(!y&&key==='ArrowUp')dy+=.022
   if(!y&&key==='ArrowDown')dy-=.022
  }
  taps.clear()
  // Filter drag samples, preserving the exact angular distance of each gesture.
  const remaining=exp(-62*dt)
  const left=abs(yaw*remaining)>.00008?yaw*remaining:0
  const up=abs(pitch*remaining)>.00008?pitch*remaining:0
  dx+=yaw-left;dy+=pitch-up;yaw=left;pitch=up
  const next=dy?max(first?-1.39:-1.22,min(first?1.39:.32,p.pitch+dy)):p.pitch
  bank.step(dt,dx,next-p.pitch,next,level,scale,tiltNow?.lean)
  if(!dx&&!dy)return false
  p.view+=dx
  p.pitch=next
  p.approach=2.4
  return true
 }
 return {
  api:tilt.api,bank,pause,step,
  press(key){if(key.startsWith('Arrow')||key==='KeyQ'||key==='KeyE')taps.add(key)},
  drag(dx,dy){yaw-=dx*.005;pitch-=dy*.004},
  dispose:tilt.dispose
 }
}
