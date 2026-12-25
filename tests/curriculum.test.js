import test from 'node:test'
import assert from 'node:assert/strict'
import {arts,chapters,artIds,range,records,checkpoint,finishRecord,courseProgress,banquet,relation,tune,volleys,aimPoint,shot,courier,route,stepHorse,abacus,equations} from '../src/curriculum-rules.js'
import {letters,evaluateStroke} from '../src/curriculum-brush.js'
import {fresh,summary} from '../src/memory.js'

const lessons=range(10).map(i=>i+1)
test('sixty distinct challenges, stage checkpoints, records and experience are independent of free practice',()=>{
 const s=fresh()
 assert.equal(artIds.length,6)
 for(const id of artIds){
  assert.equal(new Set(chapters[id]).size,10)
  assert.equal(arts[id][5].length,3)
  const p=s.modes[id]={freeScore:123}
  for(const n of lessons){
   const draft={step:1,errors:2,helps:1}
   checkpoint(p,n,draft)
   assert.equal(records(JSON.parse(JSON.stringify(p)))[n-1].step,1)
   const {score,stars}=finishRecord(p,n,draft)
   summary(s,id,{stars,score,won:true,title:chapters[id][n-1],key:'curriculum-'+n})
   assert.equal(score,879);assert.equal(stars,2)
   finishRecord(p,n,{step:2,errors:0,helps:0})
   finishRecord(p,n,{step:2,errors:56,helps:4})
   assert.equal(records(p)[n-1].score,1000)
  }
  assert.equal(p.freeScore,123)
  assert.equal(Object.keys(s.milestones[id].best).length,10)
  assert.deepEqual(courseProgress(s,id),{total:10,cleared:10,stars:30,next:1})
 }
 assert.deepEqual(courseProgress(s),{total:60,cleared:60,stars:180,next:1})
 assert.equal(records({curriculum:{1:{step:88,stars:NaN}}})[0].step,2)
})

function arrangements(set){
 if(set.length===1)return [set]
 return set.flatMap(v=>arrangements(set.filter(x=>x!==v)).map(row=>[v,...row]))
}
test('each banquet has unique seats and enough distinct presents to satisfy every guest',()=>{
 for(const n of lessons){
  const b=banquet(n)
  assert.equal(new Set(b.priority).size,b.people.length)
  assert.equal(b.priority.slice(0,b.first.length).every(i=>b.first.includes(i)),true)
  const seats=arrangements(b.people).filter(row=>b.clues.every(q=>relation(q,row)))
  assert.deepEqual(seats,[b.answer])
  const matches=arrangements(b.giftOrder).filter(line=>line.every((v,i)=>b.likes[i].includes(v)))
  assert.deepEqual(matches,[b.presents])
  assert.notDeepEqual(b.answer,b.initial)
 }
})
test('all musical responses stay on seven strings, the third act changes the melody',()=>{
 for(const n of lessons)for(const p of range(3)){
  const score=tune(n,p)
  assert.ok(score.goal.length>=3)
  assert.ok(score.goal.every(k=>Number.isInteger(k)&&k>=0&&k<7))
  if(p===2)assert.notDeepEqual(score.goal,score.notes)
 }
})
test('moving targets can be intercepted at every wind and phase of their cycle',()=>{
 const visited=new Set()
 for(const n of lessons)for(const p of range(3)){
  const list=volleys(n,p);visited.add(JSON.stringify(list))
  for(const q of list)for(let t=0;t<12;t+=.17){
   const aim=aimPoint(q,t)
   assert.ok(aim.x>=5&&aim.x<=715&&aim.y>=5&&aim.y<=435)
   assert.equal(shot(q,t,aim).bull,true)
   assert.equal(shot(q,t,{x:5,y:430}).hit,false)
  }
 }
 assert.equal(visited.size,30)
})
test('all thirty courier maps can be completed with their starting stamina and scheduled resupply',()=>{
 const visited=new Set()
 for(const n of lessons)for(const p of range(3)){
  const map=courier(n,p);visited.add(JSON.stringify(map.tiles))
  let s={pos:map.start,energy:map.energy,at:0}
  assert.equal(stepHorse(map,s,map.finish),null)
  for(const stop of map.points.concat(map.finish)){
   const leg=route(map,s.pos,stop)
   for(const target of leg.path){
    s=stepHorse(map,s,target)
    assert.ok(s?.energy>=0)
   }
  }
  assert.equal(s.won,true)
 }
 assert.equal(visited.size,30)
})
test('all written strokes accept a faithful trace and reject a missing or reversed stroke',()=>{
 let count=0
 for(const text of chapters.shu)for(const glyph of text){
  for(const line of letters[glyph]){
   assert.equal(evaluateStroke(line,line),'')
   assert.ok(evaluateStroke([line[0]],line))
   assert.ok(evaluateStroke(line.slice().reverse(),line,5))
   count++
  }
 }
 assert.ok(count>105)
})
test('all number boards need actual moves and can be solved without moving a pinned counter',()=>{
 for(const n of lessons)for(const p of range(3)){
  const problem=abacus(n,p)
  assert.ok(equations(problem,problem.initial).some(row=>!row.ok))
  assert.ok(equations(problem,problem.answer).every(row=>row.ok))
  for(const i of problem.fixed)assert.equal(problem.initial[i],problem.answer[i])
  if(p===2&&n===10)assert.ok(problem.goals.every(total=>total===34))
 }
})
