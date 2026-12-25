// Verify the bundled assessment using only the recorded evidence. Run in
// canglan before repeating any interactive test which overwrites its own log.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

let links=0
for(const m of ['README.md','art/创作记录.md',...fs.readdirSync('review').filter(k=>k.endsWith('.md')).map(k=>'review/'+k)]){
 for(const [,target] of fs.readFileSync(m,'utf8').matchAll(/\]\(([^)]+)\)/g)){
  if(target.startsWith('http'))continue
  links++
  const file=path.join(path.dirname(m),decodeURIComponent(target))
  assert.ok(fs.existsSync(file),file)
 }
}
console.log(links,'local links checked')
const log=k=>fs.readFileSync('tmp/'+k+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
const master=log('master')
assert.equal(master.at(-1).kind,'finished')
assert.ok(master.at(-1).s>=4200)
assert.equal(master.filter(v=>v.kind==='sample').length,363)
assert.equal(master.filter(v=>v.kind==='restore').length,8)
for(const v of master.filter(v=>v.kind==='restore'))assert.deepEqual(v.old,v.next)
assert.ok(!master.some(v=>['exception','crash','warning','error','external'].includes(v.kind)))
const chapters=log('ascend')
for(const id of ['li','shu','math']){
 const a=chapters.filter(q=>q.kind==='clear'&&q.id===id)
 assert.deepEqual(a.map(q=>q.i),Array.from({length:40},(_,i)=>i))
 assert.ok(a.every(v=>v.text.startsWith('✦✦✦')))
}
assert.deepEqual(chapters.filter(q=>q.kind==='restored').map(q=>+q.rank[0]),[6,8,9])
const calendar=log('calendar-service')
assert.equal(calendar.filter(e=>e.type==='pass').length,34)
assert.deepEqual(calendar.at(-1).failures,[])
assert.deepEqual(calendar.at(-1).notes,[])
const ward=log('late-ward-post')
assert.equal(ward.filter(e=>e.type==='plan').length,76)
assert.equal(ward.filter(e=>e.type==='pass').length,115)
assert.equal(ward.find(e=>e.type==='stop').issueCount,0)
for(const k of ['polished','retina']){
 const a=log(k)
 assert.equal(a.at(-1).type,'exit')
 assert.ok(!a.some(v=>['error','crash','miss'].includes(v.type)))
 const data=a.filter(v=>v.type==='travel')
 assert.ok(data.length>30&&data.every(v=>v.ok))
 console.log(k,data.length,'journeys')
}
for(const k of ['small','wide','keys','flatkeys','rotate','normal','denied']){
 const v=log('access-ship-'+k).at(-1)
 assert.equal(v.type,'done',k)
 assert.equal(v.failures,0,k)
 assert.deepEqual(v.uncaught,[])
 assert.ok(v.requests.every(a=>a==='file'))
}
for(const k of ['from-flight','from-flight-release']){
 const journey=log(k)
 assert.equal(journey.filter(e=>e.event==='reloaded').length,4)
 assert.equal(journey.at(-1).event,'done')
 assert.deepEqual(journey.at(-1).detail,{songs:8,errors:[],unplanned:[]})
}
for(const wav of fs.readdirSync('gallery').filter(x=>x.endsWith('.wav'))){
 const b=fs.readFileSync('gallery/'+wav)
 assert.equal(b.toString('ascii',0,4),'RIFF')
 assert.equal(b.readUInt16LE(22),2)
 assert.equal(b.readUInt32LE(24),44100)
 assert.equal(b.readUInt32LE(40)+44,b.length)
 let max=0,diff=0
 for(let i=44;i<b.length;i+=4){
  const a=b.readInt16LE(i),r=b.readInt16LE(i+2)
  max=Math.max(max,Math.abs(a),Math.abs(r))
  diff+=Math.abs(a-r)
 }
 assert.ok(max>300&&max<32767&&diff>50000)
 console.log(wav,((b.length-44)/176400).toFixed(2),'seconds, peak',(max/32767).toFixed(3))
}
console.log('Evidence consistent')
