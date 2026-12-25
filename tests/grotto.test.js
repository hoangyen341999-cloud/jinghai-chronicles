import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {grotto} from '../src/grotto.js'

const reef=grotto(null,()=>{})
after(()=>reef.dispose())
function dive(x,y,z){
 reef.reset()
 reef.eye.set(x,y,z)
 const p={view:0,pitch:0}
 return (dt,key,phase)=>reef.swim(dt,p,{[key]:true,ShiftLeft:true},[0,0],true,phase)
}

test('海底 · 掉帧时冲刺不会穿过铜钟、过梁或龙宫薄墙',()=>{
 for(const [x,y,z,front] of [[0,2,0,-1.55],[1,5,0,-1.85],[3,2,-28,-29.77]]){
  const swim=dive(x,y,z)
  swim(.8,'KeyW')
  assert.ok(reef.eye.z>=front-1e-6 && reef.eye.z<front+.04,JSON.stringify(reef.eye))
  swim(.8,'KeyW',true)
  assert.ok(reef.eye.z<front-3)
 }
})

test('海底 · 上浮不能穿透宫顶，高维模式可穿越，退出即恢复碰撞',()=>{
 const swim=dive(0,2,-33.7)
 swim(.8,'Space')
 assert.equal(reef.eye.y,4.75)
 swim(.2,'Space',true)
 assert.ok(reef.eye.y>6)
 swim(0,'Space',false)
 assert.equal(reef.eye.y,4.75)
})

test('海底 · 高维模式退出时能从柱体轴心脱离',()=>{
 const swim=dive(-2.61,2,-2.91)
 swim(0,'KeyW',true)
 assert.equal(reef.eye.x,-2.61)
 swim(0,'KeyW')
 assert.ok(Math.hypot(reef.eye.x+2.61,reef.eye.z+2.91)>=.93-1e-6)
})

test('海底 · 高维模式仍受海床、水面和海域边界约束',()=>{
 for(const [key,z] of [['KeyW',-44.5],['KeyS',14.5]]){
  dive(0,2,0)(6,key,true)
  assert.equal(reef.eye.z,z)
 }
 dive(0,2,0)(2,'Space',true)
 assert.equal(reef.eye.y,10.47)
 dive(0,2,0)(2,'KeyX',true)
 assert.equal(reef.eye.y,.76)
 dive(0,2,-20)(3,'KeyD',true)
 assert.equal(reef.eye.x,14.5)
})

test('海底 · 下潜遇到柱顶时不从柱心弹向侧面',()=>{
 dive(-3.86,6,3.1)(.6,'KeyX')
 assert.equal(reef.eye.x,-3.86)
 assert.equal(reef.eye.z,3.1)
 assert.ok(Math.abs(reef.eye.y-4.32)<1e-6)
})

test('海底 · 掉帧时沿光游到目标后减速停下，手动游泳会取消跟随',()=>{
 const p={view:0,pitch:0}
 reef.reset()
 reef.chime(p)
 assert.ok(reef.trail.auto)
 reef.swim(5,p,{},[0,0])
 assert.ok(reef.trail.near && !reef.trail.auto)
 reef.reset()
 reef.chime(p)
 reef.swim(.05,p,{KeyA:true},[0,0])
 assert.equal(reef.trail.auto,false)
})
