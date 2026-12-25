import {test} from 'node:test'
import assert from 'node:assert/strict'
import {proportions,presetBody,cleanBody,bodyKeys} from '../src/physique.js'
import {cleanFace} from '../src/visage.js'
import {freshWatch,fallen,isShade,advanceWatch,watchOf,havens,day,revive,defeatDemon,answer} from '../src/siege-rules.js'
import {mirrorSheet} from '../src/mirror-sheet.js'
import {fresh} from '../src/memory.js'
import {readBook} from '../src/haven.js'
import {pointCount,encodeBrush} from '../src/clay-data.js'
test('灵游 · 一次阵亡永久封存本日的交谈、归一与再战',()=>{
 const w=freshWatch()
 w.known=4
 assert.equal(fallen(w,'wheel',havens.forge),true)
 assert.equal(fallen(w,'claw',havens.sword),false)
 assert.equal(w.fallen.kind,'wheel')
 assert.ok(isShade(w))
 const a=watchOf({modes:{siege:JSON.parse(JSON.stringify(w))}})
 assert.ok(isShade(a))
 assert.equal(defeatDemon(a),false)
 a.known=0
 assert.equal(answer(a,0,1),false)
 advanceWatch(a,day+69,havens.sword)
 assert.equal(a.last,'forge')
 assert.equal(a.choice,'forge')
 assert.equal(a.outcome,'active')
 advanceWatch(a,200,havens.sword)
 assert.equal(a.outcome,'lost')
 assert.equal(revive(a),false)
 assert.equal(freshWatch(2).fallen,null)
})
test('灵游 · 阵亡的最后半秒与错误视角均能恢复至可用状态',()=>{
 const w=freshWatch();advanceWatch(w,day+149.5,havens.sword)
 assert.equal(fallen(w,'thunder',havens.sword),true)
 w.fallen.cam={x:1e14,y:NaN,pitch:'abc',zoom:-3}
 const a=watchOf({modes:{siege:w}})
 assert.ok(Object.values(a.fallen.cam).every(Number.isFinite))
 assert.equal(a.fallen.cam.x,160)
 assert.equal(a.fallen.cam.zoom,2.25)
 advanceWatch(a,.51)
 assert.equal(a.outcome,'lost')
 assert.ok(!isShade(a))
 assert.equal(revive(a),false)
})
test('身量 · 身高、四肢、腰身和性别可分别调整，极值不会产生负比例',()=>{
 for(let gender=0;gender<=2;gender++){
  const slim=proportions(presetBody(0,gender)),heavy=proportions(presetBody(3,gender))
  assert.ok(heavy.breadth>slim.breadth*1.35)
  assert.ok(heavy.width>slim.width&&heavy.arm>slim.arm)
  for(let mask=0;mask<32;mask++){
   const body=Object.fromEntries(bodyKeys.map((k,i)=>[k,mask&(1<<i)?0:100]))
   const q=proportions({...body,gender})
   assert.ok(q.headY>1.28&&q.headY<1.76)
   assert.ok(Object.values(q).every(x=>Number.isFinite(x)&&x>=0))
  }
 }
 assert.deepEqual(cleanBody({gender:4,height:Infinity,leg:300,shoulder:-30}),{gender:0,height:50,leg:100,shoulder:0,muscle:50,girth:50})
 assert.notEqual(proportions({gender:1}).hip,proportions({gender:0}).hip)
})
test('照影 · 同一幅画册中储存三维笔迹、分区剪发与身材，撤销并导出重读',()=>{
 const raw=fresh(),ed=mirrorSheet(),b=presetBody(3,2)
 const offsets=new Float32Array(pointCount*3)
 offsets[3*5002]=.001
 const clay={v:1,base:75,d:encodeBrush(offsets)}
 ed.set({...ed.face,body:b})
 ed.set({...ed.face,tress:{length:89,density:90,stiff:63,trim:[10,74,25]}})
 ed.set({...ed.face,clay})
 const prior=ed.face
 ed.travel(-1);assert.equal(ed.face.clay,undefined);ed.travel(1);assert.deepEqual(ed.face,prior)
 ed.store(0,'雪 <b>');ed.set({...ed.face,animal:5});ed.set({...ed.face,animal:0})
 assert.deepEqual(ed.face,prior)
 assert.ok(ed.save(raw,{save:()=>true}))
 const copy=readBook(JSON.stringify({format:'沧澜书院 2',bag:raw}))
 assert.deepEqual(cleanFace(copy.modes.visage.face),prior)
 assert.deepEqual(copy.modes.visage.slots[0].face,prior)
 assert.equal(copy.modes.visage.slots[0].name,'雪 <b>')
 assert.ok(prior.clay.d.length>0)
})
