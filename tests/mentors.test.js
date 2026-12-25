import test from 'node:test'
import assert from 'node:assert/strict'
import {hosts,people,tutors,aides,canMeet,met,person,recordVisit,answer,scores,correctCount} from '../src/mentors.js'
import {fronts} from '../src/front-rules.js'
import {residents,freshWatch} from '../src/siege-rules.js'
import {sites,school} from '../src/atlas.js'
import {roster} from '../src/cast-data.js'
import {fresh} from '../src/memory.js'

test('山海问学 · 十处防区、六艺和游览各岛都能找到自己的岛主',()=>{
 const expected=[...fronts,...sites,{id:'cloud'},{id:'ling'}].map(a=>a.id)
 assert.equal(hosts.length,expected.length)
 for(const id of expected)assert.equal(hosts.filter(a=>a.id===id).length,1)
 assert.equal(new Set(people.map(q=>q.code)).size,people.length)
 for(const q of people){
  assert(roster.some(([code])=>q.code===code))
  assert(Number.isFinite(q.place.y))
  assert(q.speech.length>12)
 }
 for(const [i,resident] of residents.entries()){
  const q=people.find(q=>q.story===i)
  assert.equal(roster.find(([code])=>code===q.code)[1],resident.name)
 }
})
test('每门老师、书僮各一，错题可重试，重读存档及再次完成无重复奖励',()=>{
 let s=fresh()
 for(const {id,sign} of school){
  const teacher=person(id),student=person(id+'-aide')
  assert(tutors.includes(teacher)&&aides.includes(student))
  assert.equal(student.master,id)
  assert.equal(teacher.art,sign)
  assert.equal(teacher.questions.length,3)
  assert.equal(met(s,student),false)
  recordVisit(s,student)
  assert.equal(met(s,teacher),false)
  recordVisit(s,teacher)
  for(const [i,[prompt,options,right,why]] of student.questions.entries()){
   assert(prompt&&why&&options[right]&&new Set(options).size===3)
   assert.equal(answer(s,student,i,(right+1)%3),false)
   assert.equal(correctCount(s,teacher),i)
   assert.equal(answer(s,student,i,right),true)
   s=JSON.parse(JSON.stringify(s))
   assert.equal(correctCount(s,teacher),i+1)
  }
  assert.equal(scores(s,student),7)
  const count=s.journal.length
  recordVisit(s,teacher)
  answer(s,student,2,student.questions[2][2])
  assert.equal(s.journal.length,count)
  assert(s.found['mentors/'+id])
 }
 assert(s.found['mentors/review']&&s.found['mentors/masters'])
 assert(!s.found['mentors/hosts'])
 for(const q of hosts)recordVisit(s,q)
 assert(s.found['mentors/hosts'])
})
test('四印旧进度保留，岛屿陷落后无法借问学册穿越，重开后恢复',()=>{
 const s=fresh()
 s.modes.siege=freshWatch()
 s.modes.siege.visited=0b1010
 assert(met(s,person('music'))&&met(s,person('sword')))
 assert(!met(s,person('forge')))
 const q=person('east')
 assert(canMeet(s,q))
 s.modes.fronts={sites:fronts.map(q=>({result:q.id==='east'?'lost':''}))}
 assert.equal(canMeet(s,q),false)
 assert(canMeet(s,person('west')))
 s.modes.siege.outcome='won'
 assert(canMeet(s,q))
})
