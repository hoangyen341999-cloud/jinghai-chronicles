import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {rooms} from '../tools/rooms.mjs'
import {peerMount} from '../src/visitors.js'
import {beasts} from '../src/beastLore.js'

test('同游 · 四种神兽由房间传递，队友使用同种坐骑及跨骑动作，切换时释放旧模型',()=>{
 const send=rooms().process
 const a=send({op:'host',name:'山岚',mode:'crane'}),b=send({op:'join',name:'海月',id:a.id})
 assert.equal(b.peers[0].mode,'crane')
 const steps=[]
 const q={group:new Group(),hero:{group:new Group(),step(...args){steps.push(args)}}}
 let t=1
 for(const {id} of beasts){
  const old=q.spirit?.root
  send({op:'pulse',id:a.id,secret:a.secret,mode:id,x:8,y:33,z:35,run:.6})
  const m=send({op:'pulse',id:b.id,secret:b.secret}).peers[0]
  assert.equal(m.mode,id)
  assert.ok(peerMount(q,m,t,.016,false,47))
  assert.equal(steps.at(-1)[6].activity,id)
  assert.equal(steps.at(-1)[6].speed,.6)
  assert.equal(q.group.children.length,1)
  assert.equal(q.spirit.root.position.y,q.hero.group.position.y)
  if(old)assert.equal(old.parent,null)
  const before=steps.length
  peerMount(q,m,t+.016,.016,false,47)
  assert.equal(steps.length,before)
  t++
 }
 send({op:'pulse',id:a.id,secret:a.secret,mode:'invalid'})
 const m=send({op:'pulse',id:b.id,secret:b.secret}).peers[0]
 assert.equal(m.mode,'walk')
 assert.equal(peerMount(q,m,t,.016,false,2),false)
 assert.equal(q.group.children.length,0);assert.equal(q.hero.group.position.y,0)
})
