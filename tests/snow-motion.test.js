import test from 'node:test'
import assert from 'node:assert/strict'
import {bend,courseLayout,createRide,forkWidth,height,shoulder,skiForks,snowZone,snowZones} from '../src/course-route.js'
import {cleanCourseGhosts,createGhost} from '../src/course-ghost.js'

const snow=free=>courseLayout('ski',3,free)
const steer=dx=>Math.abs(dx)>.38?Math.sign(dx):0

test('The long descent crosses seven distinct regions and six two-way forks',()=>{
 const t=snow(true)
 assert.equal(t.length,3200);assert.equal(snow(false).length,1800)
 assert.equal(t.n,35);assert.equal(snow(false).n,39)
 assert.equal(snowZones.length,7)
 for(const zone of snowZones)assert.equal(snowZone(zone.start),zone)
 assert.equal(skiForks.length,6)
 for(const {start,end} of skiForks){
  assert.equal(forkWidth(start),0);assert.equal(forkWidth(end),0)
  assert.ok(forkWidth((start+end)/2)>=12)
  const choice=t.checkpoints.find(q=>q.d>start&&q.d<end&&q.branch)
  assert.ok(choice?.glide&&choice.branch.rare&&choice.branch.hop)
  assert.ok(choice.x-choice.branch.x>choice.width*2)
 }
 for(let z=0;z<=t.length;z+=.5){
  const x=bend(z,true),width=shoulder(z,true)
  assert.ok(width<30&&width>=forkWidth(z)+12)
  for(const side of [-1,0,1]){
   const east=x+side*width*.8,y=height(east,z,true)
   assert.ok(Number.isFinite(y)&&Math.abs(y-height(east,z+.5,true))<1)
  }
 }
})

for(const free of [false,true]){
 test((free?'Traverse':'Race')+' allows every gate across all supported frame intervals',()=>{
  for(const dt of [1/60,.041,.069,.12]){
   const track=snow(free),p=createRide(track),saved={},ghost=createGhost(track,saved)
   const zones=new Set(),lanes=[]
   let last=0
   while(!p.finished){
    const dx=(p.next()?.x??p.x)-p.x
    if(p.hint()==='起跳！')p.fire()
    p.step(dt,steer(dx),false,false,ghost.sample)
    zones.add(p.status().zone)
    if(!last&&p.lane)lanes.push(p.lane)
    last=p.lane
    if(forkWidth(p.z)>11)assert.ok((p.x-bend(p.z,true))*p.lane>4.6)
    assert.ok(p.elapsed<180)
   }
   assert.equal(p.hits,track.n);assert.ok(p.bonus>7)
   assert.equal(zones.size,free?7:4);assert.equal(lanes.length,free?6:4)
   assert.ok(lanes.includes(-1)&&lanes.includes(1))
   ghost.finish(p)
   assert.ok(ghost.improved)
   assert.equal(ghost.record.data.length,track.length*2)
   const replay=createGhost(snow(free),cleanCourseGhosts(saved))
   assert.equal(replay.best.score,p.points)
   assert.ok(Math.abs(replay.best.duration-p.elapsed)<.003)
  }
 })
}

test('With no input, the long, untimed route still reaches the harbour',()=>{
 const p=createRide(snow(true))
 while(!p.finished&&p.elapsed<180)p.step(.12)
 assert.equal(p.z,3200)
 assert.equal(p.status().zone,'万灯归港')
 assert.ok(p.hits<20)
 assert.equal(p.carves,0)
})

test('Charge controls lift. Turning and pitching combine. A centered landing preserves speed.',()=>{
 function run(hold,front,land){
  const p=createRide(snow(true))
  p.step(.84);p.windUp();p.step(hold)
  assert.equal(p.h,0);p.release()
  p.step(.22,1,!front,front)
  p.step(.32)
  const flip=p.flip,spin=p.spin
  let peak=p.h
  while(p.h&&p.elapsed<4){
   p.step(.016,land?0:1)
   peak=Math.max(peak,p.h)
  }
  assert.equal(p.h,0);assert.equal(p.spin,0);assert.equal(p.flip,0)
  assert.equal(p.jumps,1);assert.equal(p.tricks,1)
  assert.equal(p.clean,land?1:0)
  assert.ok(spin>0&&flip*(front?-1:1)>0)
  return {p,peak}
 }
 const short=run(.01,true,true),charged=run(.72,false,true),skid=run(.72,false,false)
 assert.ok(charged.peak>4&&charged.peak>short.peak+1)
 assert.ok(charged.p.v>skid.p.v&&charged.p.points>skid.p.points)
 const p=createRide(snow(true))
 p.windUp();p.step(.5);p.cancel();p.release();p.step(.2)
 assert.equal(p.h,0);assert.equal(p.charge,0)
})

test('Alternating turns chain in open snow, while a held edge cannot farm a chain',()=>{
 const p=createRide(snow(true))
 p.step(.52)
 // Start on the right to keep clear of the launch lip at 52 metres.
 for(let i=0;i<5;i++)p.step(.82,i%2?-1:1)
 assert.equal(p.streak,5)
 const n=p.carves
 p.step(1,1)
 assert.equal(p.carves,n)
 p.step(1,0,true)
 assert.ok(p.v<7&&p.braking>.9)
})

