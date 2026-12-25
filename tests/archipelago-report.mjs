// Keep reported counts reproducible from the raw chronological log. A route is
// credited only after an actual arrival, activity and return to the sea chart.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const source=process.argv[2]||'tmp/summit/voyage/run.jsonl'
const data=fs.readFileSync(source,'utf8').trim().split('\n').map(JSON.parse)
const chosen=k=>data.filter(v=>v.kind===k)
const samples=chosen('sample'),routes=chosen('route')
const stages=key=>samples.filter(v=>v.stage.startsWith(key))
const issues=data.filter(v=>['console','exception','external','issue','crash','halt'].includes(v.kind))
const stats=k=>{
 const items=samples.map(a=>a[k]).filter(Number.isFinite).sort((a,b)=>a-b)
 return [items[0],items[Math.floor(items.length/2)],items.at(-1)]
}
const completed=data.at(-1).kind==='finish'
const summary={first:data[0].time,last:data.at(-1).time,elapsedSeconds:data.at(-1).seconds,complete:completed,builds:new Set(samples.map(a=>a.build)).size,
 samples:samples.length,routes:routes.length,restores:chosen('restored').length,flights:stages('arrival-').length,
 duels:stages('duel').length,ski:stages('finish-ski').length,horse:stages('finish-horse').length,
 whale:stages('rest').length,firstPerson:stages('eye').length,viewports:new Set(samples.map(a=>a.width+'x'+a.height)).size,
 ranges:Object.fromEntries(['nodes','views','geos','maps','heap','save'].map(k=>[k,stats(k)])),issues:issues.length}
console.log(JSON.stringify(summary,null,2))
if(issues.length)console.log(issues.slice(-5))
assert.ok(data.every((v,i)=>!i||v.seconds>=data[i-1].seconds))
for(let r of routes){
 const steps=samples.filter(a=>a.loop===r.loop)
 assert.ok(steps.some(x=>x.stage.startsWith('arrival-')&&x.zone===x.stage.slice(8)))
 assert.ok(steps.some(x=>x.stage.startsWith('finish-')||x.stage==='swordmove'))
 assert.ok(steps.some(x=>x.stage==='rest'&&x.mode3==='aboard'))
 assert.ok(steps.some(x=>x.stage==='atlas'&&x.modal==='chart'))
}
if(process.argv.includes('--complete')){
 assert.ok(completed&&data.at(-1).seconds>28800)
 assert.equal(issues.length,0)
 assert.ok(summary.routes>0&&summary.restores>0&&summary.duels>0&&summary.horse>0&&summary.ski>0)
}
