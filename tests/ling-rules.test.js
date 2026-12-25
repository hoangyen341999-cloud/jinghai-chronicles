import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../src/memory.js'
import {floor,field,random,reach} from '../src/atlas.js'
import {fronts} from '../src/front-rules.js'
import {region,sanctuary,zoneAt} from '../src/regions.js'
import {person} from '../src/mentors.js'
import {bonded} from '../src/beastLore.js'
import {stepWalk,newWalker} from '../src/journey.js'
import {animals,gate,altar,here,onIsle,nests,pact,breed,collect,attempt,follow,boon,gather,hatch,
 chance,capacity,waitForNest,available,nextNest} from '../src/ling-rules.js'

const saveReload=s=>JSON.parse(JSON.stringify(s))
test('御灵岛 · 登陆点、野兽、法阵和草丛同属御灵岛，有守门人，不改变十处防区',()=>{
 const land=region('ling')
 assert.equal(land,sanctuary)
 assert.equal(person('ling').place,land)
 assert(field.includes(land))
 assert.equal(fronts.length,10)
 assert(!fronts.includes(land))
 for(const place of [gate,altar,...nests,...animals]){
  const x=land.x+place.x,z=land.z+place.z,p={x,z,y:floor(x,z)}
  assert.equal(zoneAt(x,z),land)
  assert.equal(reach(x,z),land)
  assert(onIsle(p))
  assert(here(p,place)<1e-8)
 }
 assert(!onIsle({x:land.x,z:land.z,y:57}))
})

test('御兽之门 · 一次一枚，无晶石不能缔约，连败两次后重开仍必中',()=>{
 let s=fresh()
 const fail=()=>.999
 assert.equal(attempt(s,'qilin'),null)
 assert.equal(collect(s),true)
 assert.equal(collect(s),false)
 assert.equal(attempt(s,'bad'),null)
 assert.equal(pact(s).stone,1)
 assert.equal(attempt(s,'dragon',fail).ok,false)
 assert.equal(pact(s).stone,0)
 assert.equal(chance(pact(s),breed('dragon')),64)
 collect(s)
 assert.equal(attempt(s,'dragon',fail).ok,false)
 s=saveReload(s)
 assert.equal(chance(pact(s),breed('dragon')),100)
 collect(s)
 assert.equal(attempt(s,'dragon',fail).ok,true)
 assert(bonded(s,'dragon'))
 assert.equal(pact(s).following,'dragon')
 assert.equal(pact(s).miss,0)
 assert.equal(pact(s).stone,0)
 assert.equal(pact(s).receipts,3)
 assert.equal(pact(s).tries,3)
})

test('灵兽蛋 · 草丛轮换，容量与刷新计时存档，种类等阶在孵化时才揭晓',()=>{
 const s=fresh(),rng=random(93)
 assert.equal(hatch(s),null)
 assert.equal(gather(s,0,rng),true)
 assert.equal(gather(s,0,rng),false)
 assert.equal(gather(s,1,rng),true)
 assert.equal(gather(s,2,rng),true)
 assert.equal(pact(s).eggs.length,capacity)
 assert.equal(waitForNest(s),38)
 assert.equal(nextNest(s,sanctuary),undefined)
 assert.equal(hatch(s),null)
 const r=saveReload(s)
 r.time=38
 assert(available(r,nests[0]))
 assert.equal(gather(r,0,rng),false)
 collect(s);collect(r)
 const a=hatch(s)
 assert.deepEqual(hatch(r),a)
 assert(breed(a.id).ride&&bonded(r,a.id))
 assert.equal(pact(r).eggs.length,2)
 assert.equal(pact(r).stone,0)
 assert.equal(hatch(r),null)
 assert.equal(gather(r,0,rng),true)
 assert.equal(waitForNest(r),0)
})
test('灵契 · 六种野兽皆能孵出，初蛋可乘，同类成长至五阶，骑乘与宝匣均可解锁',()=>{
 const rng=random(155)
 const species=new Set(),grades=new Set()
 for(let i=0;i<180;i++){
  const s=fresh()
  for(let n=0;n<3;n++){
   gather(s,n,rng);collect(s)
   const a=hatch(s)
   assert(!n?breed(a.id).ride:true)
   assert(a.rank>=a.level&&a.rank<=5)
   species.add(a.id);grades.add(a.level)
  }
 }
 assert.equal(species.size,animals.length)
 assert.equal(grades.size,5)
 const s=fresh()
 s.found['cache/maple']=true
 assert(bonded(s,'pegasus'))
 for(const a of animals){
  for(let i=0;i<6;i++){
   collect(s)
   assert.equal(attempt(s,a.id,()=>0).rank,Math.min(5,i+a.level))
  }
 }
 assert(s.found['ling/family'])
 assert.equal(s.journal.filter(a=>a.title.startsWith('灵契 · ')).length,6)
})

test('随行 · 狐的陆行加速、兔的轻身和暂别；损坏条目不会凭空增加伙伴',()=>{
 const s=fresh()
 s.modes.ling={allies:{fox:1,dragon:-1,fish:99},eggs:[1,0,-2,'na'],following:'dragon'}
 const q=pact(s)
 assert.deepEqual(q.eggs,[1])
 assert.deepEqual(Object.keys(q.allies),['fox'])
 assert.equal(q.following,'')
 assert.equal(follow(s,'dragon'),false)
 assert.equal(follow(s,'fox'),true)
 assert.equal(boon(s,'rabbit'),1)
 assert.equal(boon(s,'fox'),1.16)
 const advance=pace=>{
  const p=newWalker({...sanctuary,view:0})
  stepWalk(p,{forward:1,pace},.3)
  return here(p)
 }
 assert(advance(boon(s,'fox'))>advance(1))
 collect(s);attempt(s,'rabbit',()=>0)
 assert.equal(boon(s,'fox'),1)
 assert.equal(boon(s,'rabbit'),1.2)
 assert(follow(s,''))
 assert.equal(boon(s,'rabbit'),1)
})
