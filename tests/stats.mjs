import {readFileSync} from 'node:fs'
const file=process.argv[2]||'roam'
const events=readFileSync('tmp/'+file+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
const legs=events.filter(a=>a.type==='travel')
const median=(nums,frac=.5)=>nums.sort((a,b)=>a-b)[Math.floor(nums.length*frac)]
const sum=(rows,key)=>rows.reduce((n,row)=>n+row[key],0)
let rows=[]
for(let q of new Set(legs.map(a=>a.quality))){
 const t=legs.filter(a=>a.quality===q)
 const range=key=>Math.min(...t.map(a=>a[key]))+'–'+Math.max(...t.map(a=>a[key]))
 const steady=t.slice(8)
 rows.push({quality:q,seconds:events.find(a=>a.type==='finishStage'&&a.quality===q)?.elapsed/1000,n:t.length,failed:t.filter(a=>!a.ok).length,fps10:median(t.map(a=>a.fps),.1),fps50:median(t.map(a=>a.fps)),frames:sum(t,'frames'),over67:sum(t,'slow'),maxTime:Math.max(...t.map(a=>a.max)),mb:range('mb'),geo:range('geometries'),textures:range('textures'),programs:range('programs'),lateMax:Math.max(...steady.map(a=>a.geometries)),lateMin:Math.min(...steady.map(a=>a.geometries))})
}
console.table(rows)
console.log(events.filter(a=>['launch','error','crash','miss','restore'].includes(a.type)).slice(-6))
console.log(legs.filter(a=>!a.ok).slice(0,5))
console.log('last run',events.at(-1)?.when,'total',events.at(-1)?.at,'seconds')

