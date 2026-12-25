// First run node tests/compass-tour.mjs to export the current game's collision geometry.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newWalker,stepWalk} from '../src/journey.js'
import {starHall,cloudGate,atHall,atCourt,cloudsAt} from '../src/cloud-map.js'
import {cloudWalk} from '../src/cloud-path.js'
import {inside} from '../src/solid.js'
import {sites,center,origin} from '../src/atlas.js'
import {regions} from '../src/regions.js'
import {travel} from '../src/travel.js'
import {Group} from 'three'
const walls=JSON.parse(readFileSync('tmp/block.json'))
const air=walls.filter(q=>q.low>44)
assert.ok(air.length>140,'Export the current game with tests/compass-tour.mjs first')
const nav=cloudWalk(air)
let g=0,n=0,f=[]
for(let x=52;x<125;x++)for(let z=-162;z<-90;z++){
 const y=cloudsAt(x,z,75)
 if(!y||air.some(q=>inside(q,x,y,z,.3)))continue
 const p=newWalker({x,z,y})
 const buttons=nav(p,starHall)
 p.way=buttons.slice();p.target='observatory'
 n++
 let event=''
 for(let j=0;j<175&&p.way.length&&atCourt(p);j++)event=stepWalk(p,{},1/12,0,air)
 if(event&&atHall(p))g++
 else f.push([x,z,buttons.length,p.x.toFixed(1),p.z.toFixed(1)])
}
assert.ok(n>1500);assert.equal(g,n,JSON.stringify(f.slice(0,10)))
console.log(g,'walks to the hall')
const points=[...sites,center,origin,...regions,...[[0,-12],[0,-4],[10,-120],[88,-126],[83,-164],[88,-95],[132,-162],[77,-118],[110,-135],[51,-132]].map(([x,z])=>({x,z}))]
for (const a of points){
 const p=newWalker(a)
 const whale={group:new Group(),dorsal:()=>1};whale.group.position.set(70,44,80)
 const w=travel(p,whale,{modes:{},found:{}},{sfx(){},toast(){}},walls)
 w.action('wing');w.setPoint(cloudGate)
 for(let j=0;j<340&&w.air;j++)w.step(1/10,{forward:0,right:0})
 assert.ok(atCourt(p)&&Math.hypot(p.x-cloudGate.x,p.z-cloudGate.z)<2,'from '+(a.id||[a.x,a.z]))
}

console.log(points.length,'flights from the ground')


let count=0,errors=[]
for (let x=50;x<130;x+=11)for(let z=-170;z<-80;z+=13)for(const y of [64,71,76,83,93]){
 if(air.some(q=>inside(q,x,y,z,.33,1.84)))continue
 const a={x,z,y}
  const p=newWalker(a)
 const whale={group:new Group(),dorsal:()=>1};whale.group.position.set(70,44,80)
 const w=travel(p,whale,{modes:{},found:{}},{sfx(){},toast(){}},air)
 w.action('wing');Object.assign(p,a);count++;w.setPoint(cloudGate)
 for(let j=0;j<340&&w.air;j++)w.step(1/10,{forward:0,right:0})
 if(!atCourt(p)||Math.hypot(p.x-cloudGate.x,p.z-cloudGate.z)>2)errors.push([x,z,y,w.goal,...[p.x,p.z,p.y].map(x=>x.toFixed(1))])
}

assert.ok(count>240);assert.deepEqual(errors,[])
console.log(count,'aerial approaches')