import {readFileSync} from 'node:fs'
import {field,dist,origin,center} from '../src/atlas.js'
import {newWalker,steer,stepWalk} from '../src/journey.js'
const block=JSON.parse(readFileSync(process.argv[2]||'tmp/block.json'))
const failures=[]
let total=0
const sources=[...field,{...origin,id:'gate'},{...center,id:'plaza'}]
for(let step of [1/30,1/13,1/8.4])for(let a of sources)for(let b of sources){
 if(a.id===b.id)continue
 total++
 let p=newWalker(a)
 steer(p,b)
 let t=0
 for(;t<46;t+=step){
  if(stepWalk(p,{},step,0,block))break
 }
 if(t>=46||dist(p,b)>1.35)failures.push([Math.round(1/step),a.id,b.id,Math.round(p.x),Math.round(p.z),p.target])
}
console.log(total,failures.length,failures.slice(0,14))
if(failures.length)process.exitCode=1
