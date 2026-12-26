import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {bowRig} from '../src/bow-rig.js'
import {createRound,fovTangent,loose,tick,forecast,flightPoint} from '../src/bow-rules.js'
import {courseRig} from '../src/curriculum-archery.js'
import {aimPoint,volleys} from '../src/curriculum-rules.js'
import {sightPlacement} from '../src/bow-sight.js'

test('开局即发的满弦箭可以入靶，光效落在实际触点',()=>{
 const g=createRound(0),u=g.units[0]
 const x=u.x+.038,y=u.y-.012
 assert.ok(loose(g,x,y,1))
 for(let i=0;i<14;i++)tick(g,1/60)
 assert.equal(g.defeated,1)
 const hit=g.events.find(e=>e.kind==='hit')
 assert.ok(Math.hypot(hit.x-x,hit.y-y)<1e-7)
})
test('桌面、横屏、竖屏的箭尾贴弦，箭头与第一帧轨迹重合，发射时撤下手中的箭',()=>{
 const rig=bowRig()
 const [upper,lower,dart]=rig.e.children
 for(const aspect of [390/844,1,1366/768,740/360]){
  for(const stage of [0,5,7,13,23,25]){
   for(const power of [0,.43,.72,1]){
    const g=createRound(stage,713,aspect),aim=g.units.at(-1)
    const tip=rig.pose(g,aim,power,aspect)
    assert.ok(dart.visible)
    assert.ok(dart.position.x>.094&&dart.position.y>.114,'shaft outside grip')
    const tail=dart.position.clone().add(new Vector3(0,0,.41))
    for(const line of [upper,lower]){
     const end=new Vector3().fromBufferAttribute(line.geometry.attributes.position,1)
     assert.ok(tail.distanceTo(end)<1e-6)
    }
    const head=dart.localToWorld(new Vector3(0,0,-.57))
    assert.ok(Math.abs(head.x/(-head.z*aspect*fovTangent)-tip.x)<1e-6)
    assert.ok(Math.abs(head.y/(-head.z*fovTangent)-tip.y)<1e-6)
    loose(g,aim.x,aim.y,power,tip)
    const arrow=g.arrows[0],start=flightPoint(g,arrow,0)
    assert.ok(Math.hypot(start.x-tip.x,start.y-tip.y)<1e-6)
    for(const u of g.units)assert.deepEqual(flightPoint(g,arrow,u.depth),forecast(g,arrow,u.depth))
    rig.pose(g,aim,power,aspect)
    assert.equal(dart.visible,false)
   }
  }
 }
})
test('射艺十关三幕的每一处开弓、搭箭、箭头与瞄点共线',()=>{
 for(let n=1;n<=10;n++)for(let phase=0;phase<3;phase++)for(const q of volleys(n,phase)){
  for(const active of [false,true])for(const t of [0,.24,1.2,3.14]){
   const aim=aimPoint(q,t),{tail,tip}=courseRig(aim.x,aim.y,active)
   assert.ok(tail.y<440&&tip.y<tail.y)
   assert.ok(Math.abs((tip.x-tail.x)*(aim.y-tail.y)-(tip.y-tail.y)*(aim.x-tail.x))<.0001)
  }
 }
})
test('触屏放大镜在射场和课程画布边缘保留边框并避开手指',()=>{
 for(const [w,h,s] of [[720,440,2.15],[740,360,1],[390,844,1],[320,568,1],[720,440,1]]){
  for(let i=0;i<=100;i++)for(const x of [1,w*.5,w-1]){
   const y=h*i/100
   const {cx,cy,radius}=sightPlacement(x,y,w,h,s)
   assert.ok(cx-radius>=3&&cy-radius>=3&&cx+radius<=w-3&&cy+radius<=h-3)
   assert.ok(Math.hypot(cx-x,cy-y)>radius*1.85)
  }
 }
})
