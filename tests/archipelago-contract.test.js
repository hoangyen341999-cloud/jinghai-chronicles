import {test} from 'node:test'
import assert from 'node:assert/strict'
import {regions,zoneAt,landAt,bounds} from '../src/regions.js'
import {terrain,floor,reach,field} from '../src/atlas.js'
import {bellTrail,voices} from '../src/bay-song.js'
import {newWalker,teleport} from '../src/journey.js'
import {bay} from '../src/grotto.js'
import {fresh} from '../src/memory.js'
import {portfolio,total} from '../src/album.js'
test('行游 · 四处地界各自登岛，脚下、地图与活动入口一致',()=>{
 assert.deepEqual(regions.map(r=>r.id),['sword','horse','ski','forge'])
 for(const a of regions){
  assert.ok(field.includes(a))
  assert.equal(zoneAt(a.x,a.z),a)
  assert.equal(landAt(a.x,a.z),a.y)
  assert.equal(reach(a.x,a.z),a)
  assert.ok(Math.abs(floor(a.x,a.z)-a.y)<.16)
  let p=newWalker();teleport(p,a)
  assert.equal(p.view,a.view);assert.equal(p.boat,false)
  for(let r of regions)if(r!==a)assert.ok(Math.hypot(r.x-a.x,r.z-a.z)>r.radius+a.radius)
 }
})
test('行游 · 岛岸外仍为可行舟水域，雪山北界留在世界内',()=>{
 for(let a of regions){
  for(let j=0;j<128;j++){
   const t=2*Math.PI*j/128,d=a.radius+2
   const x=a.x+d*Math.sin(t),z=a.z+d*Math.cos(t)
   assert.ok(terrain(x,z)<.17)
   assert.ok(x>bounds.west&&x<bounds.east&&z>bounds.north&&z<bounds.south)
  }
 }
 const p=newWalker()
 teleport(p,bay);assert.ok(p.boat)
})
test('鲸落湾 · 三种顺序与重复触发不影响下一次潜游',()=>{
 let trail=bellTrail(),sets=new Set()
 for(let d=1;d<=31;d++){
  trail.reset(d);sets.add(trail.order.join())
  assert.equal(new Set(trail.order).size,voices.length)
  let [a,b,c]=trail.order
  assert.equal(trail.strike(b),'hint');assert.equal(trail.count,0)
  assert.equal(trail.strike(a),'note');assert.equal(trail.strike(a),'known')
  assert.equal(trail.strike(b),'note');assert.equal(trail.strike(c),'whale')
  assert.equal(trail.strike(a),'again')
  assert.ok(trail.solved)
 }
 assert.equal(sets.size,3)
})
test('拾影册 · 旧档、外部图片和非图片内容都用本地印记占位',()=>{
 const s=fresh()
 assert.equal(total(s),0)
 s.views={bay:'https://example.com/log',horse:'data:image/svg+xml;base64,AAA',ski:'data:image/webp;base64,QUJD" onerror=1',sword:'data:image/webp;base64,'+'a'.repeat(66000)}
 const html=portfolio(s,true)
 assert.ok(html.includes('继续取景'))
 assert.doesNotMatch(html,/<img|onerror|https?:|data:image/)
 for(const id of Object.keys(s.views))s.found['photo/'+id]=true
 assert.equal(total(s),4)
 assert.ok(portfolio(s).includes('看极光'))
})

