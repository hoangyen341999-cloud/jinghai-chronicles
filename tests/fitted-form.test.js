import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {people,hosts,tutors,aides} from '../src/mentors.js'
import {hasPlate} from '../src/full-plates.js'
import {fitFor} from '../src/portrait-head.js'
import {castByCode,castList} from '../src/cast.js'
import {fitting} from '../src/fitted-form.js'
import {plateScans} from '../src/photo-forms.js'
import {proportions} from '../src/physique.js'
import {cleanFace} from '../src/visage.js'
import {estimateFrame,portraitAxis,userPatch} from '../src/own-fit.js'
import {rooms} from '../tools/rooms.mjs'
test('御灵新章 · 二十五位岛主与六名书僮均使用全身样本及校准后的三维头身',()=>{
 assert.deepEqual([hosts.length,tutors.length,aides.length,people.length],[25,6,6,31])
 const shapes=new Set(),names=new Set()
 for(const {code} of people){
  const q=castByCode(code)
  assert.ok(hasPlate(q.id)&&existsSync('full/'+code+'.webp'),code)
  const frame=fitting[q.id],body=q.face.body,fit=fitFor(q.id)
  assert.deepEqual(body,frame.body)
  assert.ok(fit.registered&&fit.base.every(Number.isFinite))
  assert.equal(plateScans[q.id].length,478)
  assert.ok(frame.headScale>.73&&frame.headScale<.94)
  const expectedIpd=.102*.739*frame.headScale*(q.gender?.938:.99)/proportions(body).headY
  assert.ok(Math.abs(expectedIpd-frame.eyeRatio)<.0037,code)
  shapes.add(JSON.stringify(body));names.add(q.name)
 }
 assert.equal(names.size,31)
 assert.ok(shapes.size>=30)
 assert.equal(castList.filter(q=>hasPlate(q.id)).length,31)
})
test('本人入画 · 双眼归一化、身体量取和缺陷样本拒绝',()=>{
 const frame=estimateFrame([[524,88],[413,341],[629,339],[520,850],[525,1440]],{gender:1,muscle:48},168)
 assert.equal(frame.height,36);assert.equal(frame.gender,1)
 for(const q of Object.values(plateScans)){
  const m=portraitAxis([468,473,4,13,152].map(i=>q[i]))
  assert.ok(m.u>.23&&m.length>0&&m.width>0)
 }
 assert.throws(()=>portraitAxis([[1,1],[1,1],[1,1],[1,1],[1,1]]))
 assert.throws(()=>estimateFrame([[1,1],[1,1],[1,1],[1,1],[1,1]]))
 for(const p of [false,'https://example.org','data:text/html,abc','x'.repeat(300000),{}]){
  assert.equal(userPatch(p),undefined)
  assert.equal(cleanFace({likeness:19,personal:p}).personal,undefined)
 }
})
test('结伴同游 · 仅交换预设角色编号，裁剪照片与捏脸参数不进入房间消息',()=>{
 const call=rooms().process
 const host=call({op:'host',name:'兰溪',avatar:19,personal:'abc',body:{height:55},face:{jaw:30},clay:{}})
 const guest=call({op:'join',id:host.id,name:'听雨',avatar:1000})
 const m=guest.peers[0]
 assert.equal(m.avatar,19)
 for(const key of ['personal','face','body','clay'])assert.ok(!(key in m))
 assert.equal(call({...host,op:'pulse',avatar:18}).peers[0].avatar,0)
})

