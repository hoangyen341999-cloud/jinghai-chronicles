import assert from 'node:assert/strict'
import {test} from 'node:test'
import {sites,islands,school,floor,lookup,center,dist,migrateLanding,paths} from '../src/atlas.js'
import {octants,quarters} from '../src/compass.js'
import {region,regions,bay} from '../src/regions.js'
import {cache,caches} from '../src/relics.js'
import {fresh} from '../src/memory.js'
import {travel} from '../src/travel.js'
import {newWalker,snap,routeTo,stepWalk,steer} from '../src/journey.js'
import {nextBell,strikeBells} from '../src/garden.js'
import {dialMarks,dialScore} from '../src/sundial.js'
import {arts,finishRecord} from '../src/curriculum-rules.js'

test('后天八卦 · 三阴三阳、主辅卦的爻序和方位都在真实地面上',()=>{
 assert.deepEqual(octants.map(q=>q.gua+q.art),['坎数','艮节','震射','巽御','离书','坤乐','兑和','乾礼'])
 assert.deepEqual(octants.map(q=>q.yao),['010','001','100','011','101','000','110','111'])
 assert.deepEqual(school.filter(q=>q.polarity==='阳').map(q=>q.art),['礼','射','数'])
 assert.deepEqual(school.filter(q=>q.polarity==='阴').map(q=>q.art),['乐','御','书'])
 assert.deepEqual(new Set(school.map(q=>q.element)),new Set('金木水火土'))
 for(const a of school)assert.deepEqual([a.gua,a.sign],arts[a.id].slice(0,2))
 assert.equal(new Set(sites.concat(regions).map(q=>q.i)).size,sites.length+regions.length)
 for(const [i,q] of octants.entries()){
  const a=lookup[q.id],b=lookup[octants[(i+1)%8].id]
  assert.ok(Math.abs(dist(a,center)-42)<.001)
  assert.ok(Math.abs(a.x-42*Math.sin(Math.PI*i/4))<.001)
  assert.ok(Math.abs(a.z+42*Math.cos(Math.PI*i/4))<.001)
  assert.ok(Math.abs(floor(a.x,a.z)-a.y)<.1)
  assert.ok(paths.some(p=>p.a===a&&p.b===b))
  assert.ok(routeTo(center,a).length<=2)
 }
})
test('五行岛链 · 每岛处在其对应的方位内，雪山、火山等保留海面间距',()=>{
 const radii=new Set()
 for(const a of [...regions,...islands,bay]){
  const i=(Math.round(Math.atan2(a.x,-a.z)*4/Math.PI)+8)%8
  assert.equal(quarters[a.id],octants[i].element,a.id)
  radii.add(Math.round(dist(a,center)))
  if(a===bay){assert.equal(floor(a.x,a.z),.12);continue}
  assert.ok(floor(a.x,a.z)>.12)
  for(const b of regions)if(a!==b)assert.ok(dist(a,b)>b.radius+(a.radius||a.r),a.id+' × '+b.id)
 }
 assert.ok(radii.size>=7)
})
test('旧存档 · 保留洞内楼层、寻宝相对位置与镜头，迁移后的坐标不会再偏移',()=>{
 for(const [id,x,z] of [['summit',82,-69],['hollow',98,-38],['cave',113,-58],['maple',-80,72],['ember',95,79],['ice',-5,-151]]){
  const c=cache(id)
  const q=newWalker(migrateLanding({x,z,y:c.y,yaw:1.31,zoom:6.3}))
  assert.ok(dist(q,c)<1e-6)
  assert.ok(Math.abs(q.y-c.y)<.2,id)
  assert.equal(q.yaw,1.31)
  const saved=snap(q)
  assert.deepEqual(migrateLanding(saved),saved)
 }
 assert.deepEqual(migrateLanding(null),null)
 for(const [id,x,z] of [['music',25,2],['li',-25,0],['tree',-31,36],['math',12,-48]]){
  assert.equal(dist(migrateLanding({x,z}),lookup[id]),0)
 }
 const fromSea=migrateLanding({x:62,z:62})
 assert.equal(dist(fromSea,bay),0)
 assert.ok(caches.filter(c=>!c.sub).every(c=>dist(c,region(c.place))<region(c.place).radius))
})
test('兑和 · 27 种目标与 27 种当前铃声都能解，提示不会把玩家困住',()=>{
 const triples=Array.from({length:27},(_,n)=>[n%3,Math.floor(n/3)%3,Math.floor(n/9)])
 for(const src of triples)for(const target of triples){
  let q=src
  for(let n=0;n<6;n++){
   const i=nextBell(q,target)
   if(i===undefined)break
   q=strikeBells(q,i)
  }
  assert.deepEqual(q,target)
 }
})
test('太极台 · 每一关、两处辅卦分别对应一颗灯，重游不会多加',()=>{
 const s=fresh()
 assert.ok(dialScore(dialMarks(s)).every(row=>!row.count))
 for(const a of school){
  const bag=s.modes[a.id]={}
  for(let n=10;n;n--)finishRecord(bag,n,{step:2,errors:0,helps:0})
  finishRecord(bag,1,{step:2,errors:2,helps:1})
 }
 const score=dialScore(dialMarks(s))
 assert.equal(score.filter(row=>row.full).length,6)
 assert.equal(score.reduce((n,row)=>n+row.count,0),60)
 s.found['garden/he']=s.found['garden/jie']=true
 assert.ok(dialScore(dialMarks(s)).every(row=>row.full))
})

test('跨海循路 · 从丹枫马岛骑到岸边会换船并按原路线抵达西岭',()=>{
 const p=newWalker(region('horse')),target=islands.find(v=>v.id==='west')
 const trek=travel(p,{},{modes:{}},{sfx(){}},[])
 trek.action('horse')
 steer(p,target)
 let switched=0
 for(let i=0;i<1100&&p.target;i++){
  const input={horse:trek.mode==='horse'}
  stepWalk(p,input,1/30)
  if(p.boat&&input.horse){
   switched++;trek.action('walk')
   assert.equal(p.target,target.id)
   assert.equal(trek.mode,'')
  }
 }
 assert.equal(switched,1)
 assert.ok(dist(p,target)<1)
})

