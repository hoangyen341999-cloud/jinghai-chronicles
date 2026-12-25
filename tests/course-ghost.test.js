import test from 'node:test'
import assert from 'node:assert/strict'
import {createRide,courseLayout} from '../src/course-route.js'
import {cleanCourseGhosts,createGhost} from '../src/course-ghost.js'
import {random} from '../src/atlas.js'
import {fresh} from '../src/memory.js'
import {readBook} from '../src/haven.js'
const original=(kind,id=0)=>courseLayout(kind,id%3,id===3)
function drive(track,book={},style=0){
 const r=random(9034+style)
 const pace=createGhost(track,book)
 const p=createRide(track)
 const timings=[],jumps=[]
 while(!p.finished){
  const dx=(p.status().featureX??0)-p.x
  const steer=Math.abs(dx)>.38?Math.sign(dx):0
  if(style>2&&r()<.13)p.fire()
  p.step(.016+r()*.092,steer,style%3===1,style%3===2,s=>{
   pace.sample(s)
   if(s.k>timings.length)timings.push(s.elapsed)
   if(s.h>3.6)jumps.push({d:s.z,h:s.h})
  })
 }
 pace.finish(p)
 return {p,pace,jumps,timings,book}
}
test('packs the eight independent routes under 10 KB including the free lanes',()=>{
 const book={}
 for(const kind of ['horse','ski'])for(let id=0;id<4;id++){
  const track=original(kind,id),{pace,p,jumps}=drive(track,book)
  assert.ok(pace.improved)
  assert.ok(p.features>0)
  const saved=structuredClone(book)
  assert.deepEqual(cleanCourseGhosts(saved),saved)
  const replay=createGhost(original(kind,id),saved)
  assert.ok(Math.abs(replay.best.duration-p.elapsed)<.003)
  assert.equal(replay.best.score,p.points)
  assert.equal(replay.distanceAt(-1),0)
  assert.equal(replay.distanceAt(p.elapsed+1),track.length)
  if(kind==='ski'){
   assert.ok(jumps.length>0)
   assert.ok(replay.best.rows.some(sample=>sample.h>3.67),'keeps side ramp altitude')
  }else assert.ok(replay.best.rows.every(sample=>sample.h===0))
 }
 assert.equal(Object.keys(book).length,8)
 assert.ok(Buffer.byteLength(JSON.stringify(book))<10240)
})
test('time, lateral position and airborne samples survive inconsistent frame rates',()=>{
 for(const kind of ['horse','ski'])for(let id=0;id<4;id++)for(let i=0;i<6;i++){
  const {book,p,timings}=drive(original(kind,id),{},i)
  const track=original(kind,id),g=createGhost(track,cleanCourseGhosts(book))
  assert.ok(g.best)
  assert.ok(Math.abs(p.elapsed-g.best.duration)<=.002)
  for(let j=0;j<track.n;j++){
   assert.ok(Math.abs(g.distanceAt(timings[j])-track.checkpoints[j].d)<.65)
  }
 }
})
test('the previous route survives cancellation, lower scores and an equal slower run',()=>{
 const book=drive(original('horse')).book
 const stored=structuredClone(book)
 const slower=createGhost(original('horse'),book)
 slower.finish({finished:false,points:99999})
 assert.deepEqual(book,stored)
 const {pace,p}=drive(original('horse'),book,1)
 assert.ok(pace.delta>1)
 assert.equal(pace.improved,false)
 assert.deepEqual(book,stored)
 // Compare equal scores while keeping the driven trajectory and duration.
 const replay=createGhost(original('horse'),book),r=createRide(original('horse'))
 while(!r.finished)r.step(.09,0,true,false,replay.sample)
 replay.finish({...r,points:stored.horse0.score})
 assert.deepEqual(book,stored)
 assert.ok(p.elapsed>pace.best.duration)
})
test('a new result replaces the previous route only after crossing the finish',()=>{
 const book=drive(original('ski'),{},1).book
 const older=book.ski0
 const {pace,p}=drive(original('ski'),book)
 assert.equal(pace.lap,10)
 assert.ok(pace.improved)
 assert.equal(pace.best.score,older.score)
 assert.equal(book.ski0.score,p.points)
 assert.ok(pace.delta<0)
})
test('old saves default to no pursuit, malformed imports cannot inject ghost data',()=>{
 for(const v of [undefined,1,[],null,'bad',{enabled:'true'}])assert.deepEqual(cleanCourseGhosts(v),{})
 const good=drive(original('horse')).book.horse0
 good.enabled=true
 const base={horse0:good}
 assert.deepEqual(cleanCourseGhosts({...base,horse0:{...good,other:'discard'},junk:good}),base)
 assert.deepEqual(cleanCourseGhosts({ski0:good,horseFree:good}),{})
 for(const patch of [
  {score:NaN},{score:-1},{score:1.1},{score:'0'},{score:1e9},{v:5},{route:'ski0'},
  {data:0},{data:'x'.repeat(500000)},{data:good.data.slice(1)},
  {data:'A'.repeat(good.data.length)},{data:'____'+good.data.slice(4)},
  {data:'<>!?'+good.data.slice(4)},{data:good.data.slice(0,-4)+'AAAA'}
 ])assert.deepEqual(cleanCourseGhosts({horse0:{...good,...patch}}),{})
})

test('archive import filters invalid paths without dropping valid routes or changing the old format',()=>{
 const bag=fresh()
 const load=()=>readBook(JSON.stringify({format:'沧澜书院 2',bag})).modes.courseGhosts
 assert.equal(load(),undefined)
 const book=drive(original('horse'),{},1).book
 drive(original('ski'),book)
 book.horse0.enabled=true
 const expected=structuredClone(book)
 bag.modes.courseGhosts={...book,horse1:book.horse0,skiFree:{v:1,data:'invalid'},extra:{enabled:true}}
 assert.deepEqual(load(),expected)
 const imported=load()
 assert.ok(drive(original('horse'),imported).pace.improved)
 assert.equal(imported.horse0.enabled,true)
 assert.equal(imported.ski0.enabled,undefined)
})
test('same score uses the faster recorded route',()=>{
 const track=original('horse'),book=drive(track,{},1).book
 const old=book.horse0
 const ghost=createGhost(track,book),p=createRide(track)
 while(!p.finished)p.step(.06,0,false,true,ghost.sample)
 ghost.finish({...p,points:old.score})
 assert.ok(ghost.improved)
 assert.ok(createGhost(track,book).best.duration<ghost.best.duration)
})
