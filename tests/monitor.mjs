import fs from 'node:fs'
const file=process.argv[2]||'mainloop'
const v=fs.readFileSync('tmp/'+file+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
const err=v.filter(a=>['exception','crash','warning','error','external'].includes(a.kind))
const take=v.filter(a=>a.kind==='sample')
const med=(a,f=.5)=>a.sort((x,y)=>x-y)[Math.floor(a.length*f)]
const groups=Object.groupBy(take,v=>v.id)
console.log('elapsed',v.at(-1)?.s,'states',take.length,'issues',err.length,'restores',v.filter(a=>a.kind==='restore').length)
console.log('latency ms n p50 p90 max')
for(let [k,g] of Object.entries(groups)){
 const l=g.map(a=>a.entry)
 console.log([k,l.length,med(l),med(l,.9),Math.max(...l)].join(' '))
}
console.log('sample progression avg live MB, max DOM, max textures, max programs, min/max listeners')
for(let i=0;i<take.length;i+=48){
 let b=take.slice(i,i+48)
 console.log(i,b.length,Math.round(b.reduce((s,a)=>s+a.mb,0)/b.length),...['ui','textures','programs','listeners'].map(k=>Math.max(...b.map(a=>a[k]))),Math.min(...b.map(a=>a.listeners)))
}
console.log('Latest',JSON.stringify(v.at(-1)).slice(0,210))
for(let a of err.slice(-4))console.log(JSON.stringify(a).slice(0,220))
