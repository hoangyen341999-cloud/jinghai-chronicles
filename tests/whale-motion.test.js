import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {newWalker} from '../src/journey.js'
import {travel} from '../src/travel.js'
import {stroke,whaleCourse,whaleClearance} from '../src/whale-motion.js'
import {dorsal,station} from '../src/whale-profile.js'
import {lookResponse,lidState} from '../src/whale-gaze.js'

function creature(){
 const group=new Group()
 group.add(new Group(),new Group(),new Group())
 group.children[0].position.set(-3.3,-.25,-2.45)
 group.children[1].position.set(-3.3,-.25,2.45)
 group.children[2].position.set(9.4,.64,0)
 return {group,dorsal}
}
function sample(group,time){
 whaleCourse(group,time)
 stroke(group,time)
 group.updateMatrixWorld()
}
function setup(p,whale,state={modes:{}}){
 return travel(p,whale,state,{sfx(){},toast(){},discovery(){}})
}
test('星鲸经过弯道时头部朝向速度方向，低点航高与巡航速度有界',()=>{
 const {group}=creature(),forward=new Vector3(),previous=new Vector3(),velocity=new Vector3()
 sample(group,0);previous.copy(group.position)
 for(let i=1;i<=1010;i++){
  sample(group,i*.24)
  assert.ok(group.position.y>=35&&group.position.y<=44)
  assert.ok(group.scale.x>1.9)
  velocity.subVectors(group.position,previous).divideScalar(.24)
  assert.ok(velocity.length()<1.73)
  forward.set(-1,0,0).applyQuaternion(group.quaternion);forward.y=velocity.y=0
  assert.ok(forward.normalize().dot(velocity.normalize())>.999)
  previous.copy(group.position)
 }
})

test('跟随轻唤开眼、闭眼、复明，手指引导视线，降低动态时停止追视',()=>{
 const eye=lookResponse()
 eye.follow(-1,.3)
 assert.ok(eye.step(.35,1,false).x<-.23)
 eye.follow(1,.4)
 assert.ok(eye.step(.34,1.34,false).x>.23)
 eye.call()
 const before=eye.step(.23,0,false),closed=eye.step(.52,.52,false),open=eye.step(.88,1.4,false)
 assert.ok(before.glow>.8&&before.blink<.01)
 assert.ok(closed.blink>.96&&open.blink<.01)
 assert.ok(lidState(1.3,.84,false,closed).shut>.94)
 assert.ok(lidState(2,0,false,open).shut<.35)
 assert.equal(eye.step(.13,2,true).x,0)
 assert.equal(lidState(3.61,0,true).shut,0)
})

test('鲸腹、后背、两侧与尾后的自动飞行先绕至安全高度再靠近，登背点稳定',()=>{
 const whale=creature(),g=whale.group,v=new Vector3(),deck=new Vector3()
 for(const rate of [24,60,120])for(const epoch of [0,48.4,93.2,155.4]){
  for(const [x,z] of [[-4.5,0],[0,0],[-8.76,-2],[10,0],[11.5,3.4],[3,-8],[30,1],[2,36],[-2,-29]]){
   sample(g,epoch)
   const spot=g.localToWorld(new Vector3(x,0,z))
   const p=newWalker({x:spot.x,z:spot.z})
   const w=setup(p,whale)
   w.action('whale')
   for(let k=1;k<rate*24&&!w.aboard;k++){
    sample(g,epoch+k/rate)
    w.step(1/rate,{})
    const mid=g.worldToLocal(v.set(p.x,p.y+1,p.z))
    if(mid.x<=-9||mid.x>=11)continue
    const a=station(mid.x)
    assert.ok(Math.hypot((mid.y-a.cy)/a.h,mid.z/a.w)>.998)
   }
   assert.ok(w.aboard,'angle '+epoch+' local start '+x+','+z)
   assert.ok(g.localToWorld(deck.set(-4.47,dorsal(-4.47)-.018,0)).distanceTo(v.set(p.x,p.y,p.z))<.01)
  }
 }
})

test('鲸腹可挡住上升与镜头，只有高维成就、穿行开关同时启用才允许穿越',()=>{
 const whale=creature(),g=whale.group
 g.position.set(0,41,0);g.scale.setScalar(2)
 const eye=new Vector3(-9,40,1.3),safe=whaleClearance(whale)
 const focus=new Vector3(-9,33,0)
 assert.ok(safe.safeLens(focus,eye,focus))
 assert.ok(eye.y<36.5)
 for(const [unlocked,dimension] of [[false,false],[false,true],[true,false],[true,true]]){
  const p=newWalker({x:-9,z:0})
  const w=setup(p,whale,{modes:{},dimension,found:{'achievement/dimension':unlocked}})
  w.action('wing')
  for(let i=0;i<365;i++)w.step(1/60,{up:true})
  assert.equal(p.y>49,dimension&&unlocked)
  if(!dimension||!unlocked)assert.ok(p.y<35)
 }
})
