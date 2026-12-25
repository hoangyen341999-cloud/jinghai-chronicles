// Scripted play policies for tuning, not player reviews. All decisions use public
// simulation operations. Run from project root with node tests/ward-playbook.mjs
import * as g from '../src/ward-model.js'
const slots=[[4,3,6,7,0,9,1,8,2,5],[3,4,7,5,6,8,0,2,1,9],[2,3,6,7,4,5,0,1,8,9]]
// Compare with "mix" using identical decisions until the final dragon is close
// to the gate. The active variant only rotates a tower that can no longer reach it.
function intercept(s){
 if(!g.canShift(s)||s.wave<(s.cap??10))return
 const e=s.foes.find(e=>e.kind==='dragon'&&e.remaining<5.9&&e.hp>0)
 if(!e)return
 const {sites}=g.boards[s.map],d=i=>Math.hypot(e.x-sites[i].x,e.z-sites[i].z)
 const from=s.towers.findIndex((t,i)=>t?.kind==='bow'&&t.tier===3&&d(i)>g.profile(s,i).r)
 if(from<0)return
 const r=g.profile(s,from).r
 const to=s.towers.map((t,i)=>({i,t,dist:d(i)}))
  .filter(o=>!o.t&&o.dist<r)
  .sort((a,b)=>a.dist-b.dist)[0]?.i
 if(to!==undefined)g.shift(s,from,to)
}
export function auto(map,mode,seed,policy,blessing=0){
 const s=g.start({map,mode,seed,blessing})
 const mixed=policy.startsWith('mix')
 let t=0,script=slots[map],status=[]
 if(policy==='naive')script=[script[0],...s.towers.map((_,i)=>i).filter(i=>i!==script[0])]
 while(s.phase!=='done'&&s.wave<25) {
  if(s.phase==='choose'){
   const rank=[6,0,1,2,4,7,3,5]
   g.choose(s,mixed?rank.find(i=>s.options.includes(i)):s.options[0])
  }
  let plan=[]
  if(policy==='one')plan=[['bow',1]]
  if(policy==='bow'||policy==='naive')plan=script.map((_,i)=>['bow',policy==='naive'?0:i%2])
  if(policy==='fire')plan=script.map((_,i)=>['fire',1])
  if(policy==='frost')plan=script.map((_,i)=>['frost',0])
  if(policy==='easy')plan=['bow','frost','fire','bow','fire','bow','fire','frost','bow','bow'].map(k=>[k,0])
  if(mixed)plan=['bow','frost','fire','bow','frost','fire','bow','bow','frost','fire'].map((k,j)=>[k,k==='frost'?0:1])
  if(plan.length>1){
   let moves
   if(mixed)moves=[1,2,0,3,1,2,0,4,3,5,3,2,4,1,5,6,7,5,6,7,8,9]
   else moves=[1,2,3,4,5,6,7,8,9,0,1,2,3,4,5,6,7,8,9,0,1,2,3,4,5,6,7,8,9]
   if(policy==='mixFour')moves=moves.filter(i=>i<4)
   let hits={}
   for(let j of moves){
    let k=script[j],q=hits[k]=(hits[k]??(j===0?1:0))+1
    const [kind,branch]=plan[j]
    if(q>3||s.towers[k]?.tier>=q)continue
    if(!s.towers[k]?!g.build(s,k,kind):!g.upgrade(s,k,branch))break
   }
  }
  g.sendWave(s)
  while(s.phase==='run'&&t++<72000){
   if(policy==='mixLast')intercept(s)
   if(mixed&&policy!=='mixSilent'&&s.charge>=1&&s.foes.length&&t%8===0){
    let best=null,bn=0
    for(let e of s.foes){
     let count=s.foes.filter(f=>Math.hypot(f.x-e.x,f.z-e.z)<=g.radius(s)).length+(e.kind==='dragon'?3:0)
     if(policy==='mixFrost')count=s.foes.filter(f=>f.chill>0&&Math.hypot(f.x-e.x,f.z-e.z)<=g.radius(s)).length*3
     if(count>bn){best=e;bn=count}
    }
    if(best&&(bn>=3||s.foes[0].remaining<2))g.storm(s,best.x,best.z)
   }
   g.tick(s);s.events.length=0
  }
  status.push([s.hp,s.gold,s.slain,s.lost])
 }
 return {s,status}
}
if(process.argv[1]?.endsWith('/ward-playbook.mjs')){
 const n=Number(process.argv[2])||1
 console.log('Seeds 33 through '+(32+n)+' | reached wave, HP, wins, stars | 松风渡, 枫桥关, 星沉浦')
 for(let mode of [0,1,2]){
  for(let policy of (mode===2?['mix']:['one','naive','bow','fire','frost','easy','mixFour','mixSilent','mix','mixLast'])){
   let row=[]
   for(let map of [0,1,2]){
    let hp=0,wins=0,stars=0,wave=0
    for(let seed=33;seed<33+n;seed++){
     const {s}=auto(map,mode,seed,policy)
     stars+=g.stars(s);hp+=s.hp;wave+=s.wave;wins+=s.won?1:0
    }
    row.push([(wave/n).toFixed(1),(hp/n).toFixed(1),wins+'/'+n,(stars/n).toFixed(2)].join(' '))
   }
   console.log(g.modes[mode],policy.padEnd(10),row.join(' | '))
  }
 }
}
