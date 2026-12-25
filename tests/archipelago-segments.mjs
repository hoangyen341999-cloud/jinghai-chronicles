// Audit consecutive capture files without turning them into a single run.
// The single-run --complete check in archipelago-report.mjs is independent.
// Count elapsed time only through the last completed itinerary in each file.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'

const args=process.argv.slice(2),files=args.filter(x=>!x.startsWith('--'))
if(!files.length)files.push('tmp/summit/voyage/run.jsonl','tmp/summit/resumed/run.jsonl')
let previous=0,activeMs=0,excludedMs=0
const resolutions=new Set()
const report=fileURLToPath(new URL('archipelago-report.mjs',import.meta.url))
const segments=files.map(file=>{
 const rows=fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse)
 const start=rows[0],end=rows.at(-1),last=rows.findLast(r=>r.kind==='route')
 assert.equal(start.kind,'start')
 assert.equal(rows.filter(r=>r.kind==='start').length,1)
 assert.ok(last,'No complete itinerary in '+file)
 const a=Date.parse(start.time),b=Date.parse(last.time),until=Date.parse(end.time)
 assert.ok(a>=previous&&a<b&&b<=until,'Files must be disjoint and ordered')
 assert.ok(rows.every((r,i)=>!i||Date.parse(rows[i-1].time)<=Date.parse(r.time)))
 assert.ok(Math.abs(last.seconds*1000-(b-a))<=510)
 if(previous)excludedMs+=a-previous
 excludedMs+=until-b
 previous=until
 activeMs+=b-a
 // Validate every credited route, including the return to chart and whale.
 const check=execFileSync(process.execPath,[report,file],{encoding:'utf8'})
 const checked=JSON.parse(check.slice(0,check.indexOf('\n}')+2))
 assert.equal(checked.issues,0)
 const completed=new Set(rows.filter(r=>r.kind==='route').map(r=>r.loop))
 assert.equal(completed.size,checked.routes)
 const samples=rows.filter(r=>r.kind==='sample'&&completed.has(r.loop))
 const count=stage=>samples.filter(r=>r.stage===stage).length
 const restores=rows.filter(r=>r.kind==='restored'&&completed.has(r.loop))
 assert.ok(restores.every(r=>r.now.rank>=r.age.rank&&r.now.found>=r.age.found&&r.now.time>=r.age.time-5))
 for(const r of samples)resolutions.add(r.width+'x'+r.height)
 return {file,start:start.time,lastRoute:last.time,lastEvent:end.time,finished:end.kind==='finish',creditedMs:b-a,
  routes:completed.size,reads:restores.length,whale:count('rest'),ski:count('finish-ski'),horse:count('finish-horse'),duel:count('duel'),issues:checked.issues}
})
const sums=Object.fromEntries(['routes','reads','whale','ski','horse','duel','issues'].map(k=>[k,segments.reduce((s,v)=>s+v[k],0)]))
console.log(JSON.stringify({segments,activeMs,excludedMs,viewports:resolutions.size,...sums},null,2))
assert.equal(sums.whale,sums.routes)
if(args.includes('--verify')){
 assert.ok(segments.at(-1).finished,'Last segment is still running')
 assert.ok(activeMs>8*3600000,'Under eight hours of credited test time')
 assert.ok(sums.reads&&sums.ski&&sums.horse&&sums.duel)
}
