import {random,clamp} from './atlas.js'
import {sanctuary} from './regions.js'
import {beasts} from './beastLore.js'
import {found} from './memory.js'

// Coordinates are local to the island. Keeping these separate from patrol
// animation gives each animal a clear patch for the encounter and camera.
const entries=[
 ['qilin','碧苔阶',-6.85,1.8,2,.85,1.25],
 ['fox','桃花坳',-8.8,10.7,1,1.33,.7],
 ['crane','涧上松',-13.9,-4.5,1,.78,1.6],
 ['rabbit','照月石',-2.8,-12.4,2,1.34,.68],
 ['pegasus','星草甸',9.4,-9.4,3,.91,1.43],
 ['dragon','听海崖',14.15,5.1,4,.56,1.37]
]
const small={
 fox:{name:'丹霞灵狐',skill:'踏风',text:'随行时提升陆地步行与疾跑速度',glyph:'wind',color:'#ffb77c'},
 rabbit:{name:'捣月玉兔',skill:'轻身',text:'随行时提升跳跃初速',glyph:'jump',color:'#e7c5ff'}
}
export const animals=entries.map(([id,home,x,z,level,scale,height])=>({
 ...small[id]||beasts.find(b=>b.id===id),id,home,x,z,level,scale,height,ride:!small[id]
}))
export const breed=id=>animals.find(a=>a.id===id)
export const nests=[[-5.77,7.56,'荧花丛'],[8.35,9.27,'铃兰坡'],[3.8,-12,'玉竹林']].map(([x,z,name],i)=>({x,z,name,i}))
export const gate={x:7.65,z:1.2}
export const altar={x:0,z:0}
export const here=(p,q=altar)=>Math.hypot(p.x-sanctuary.x-q.x,p.z-sanctuary.z-q.z)
export const onIsle=p=>p&&p.y>1&&p.y<19&&here(p)<28.2
export const grade=n=>['','一阶','二阶','三阶','四阶','五阶'][n]||'未定'
export const skillBoost=n=>12+4*n
export const spellPower=n=>n*5
export const capacity=3
const count=(n,max=1e6)=>Number.isInteger(n)?clamp(n,0,max):0
const valid=new WeakSet()
export function pact(s){
 const old=s.modes.ling
 if(valid.has(old))return old
 const inventory=Object.create(null)
 for(const {id} of animals){
  const n=count(old?.allies?.[id],5)
  if(n)inventory[id]=n
 }
 const clock=Number.isFinite(s.time)?s.time:0
 const q={stone:old?.stone===1?1:0,miss:count(old?.miss,2),allies:inventory,visits:count(old?.visits),
  receipts:count(old?.receipts),hatches:count(old?.hatches),tries:count(old?.tries),
  eggs:Array.isArray(old?.eggs)?old.eggs.filter(x=>Number.isInteger(x)&&x>0&&x<4294967296).slice(0,capacity):[],
  ready:nests.map(({i})=>clamp(Number(old?.ready?.[i])||0,0,clock+45)),
  following:inventory[old?.following]?old.following:'',last:breed(old?.last)?old.last:''}
 s.modes.ling=q;valid.add(q)
 return q
}
export const chance=(q,a)=>q.miss>=2?100:Math.min(96,78-a.level*9+q.miss*22)
export const available=(s,n)=>pact(s).ready[n.i]<=(s.time||0)
export const waitForNest=s=>Math.max(0,Math.ceil(Math.min(...pact(s).ready)-(s.time||0)))
export const nextNest=(s,p)=>nests.filter(n=>available(s,n)).sort((a,b)=>here(p,a)-here(p,b))[0]
export function collect(s){
 const q=pact(s)
 if(q.stone)return false
 q.stone=1;q.receipts++
 found(s,'ling/gate','御兽之门','门前领到一枚召唤晶石，用尽后可免费再领。')
 return true
}
export function gather(s,index,rng=Math.random){
 const q=pact(s),n=nests[index]
 if(!n||!available(s,n)||q.eggs.length>=capacity)return false
 // Only a seed is stored. Species and rank are resolved once at hatching.
 q.eggs.push(1+Math.floor(rng()*4294967294))
 q.ready[index]=(s.time||0)+38
 found(s,'ling/egg','叶间的温度','荧花间藏着一枚温热的蛋。把它带回岛心的菱晶法阵。')
 return true
}
function sign(s,a,level){
 const q=pact(s),before=q.allies[a.id]||0
 const rank=Math.min(5,Math.max(level,before+1))
 q.allies[a.id]=rank;q.following=a.id
 found(s,'ling/ally/'+a.id,'灵契 · '+a.name,a.skill+'，'+a.text+'。')
 if(Object.keys(q.allies).length===animals.length)found(s,'ling/family','灵岛知交','与御灵岛六种灵兽全部结契。')
 return {ok:true,id:a.id,level,rank,before}
}
export function attempt(s,id,rng=Math.random){
 const q=pact(s),a=breed(id)
 if(!q.stone||!a)return null
 const odds=chance(q,a)
 q.tries++;q.stone=0;q.last=a.id
 if(odds<100&&rng()*100>=odds){
  q.miss++
  return {ok:false,id,odds,miss:q.miss}
 }
 q.miss=0
 return {...sign(s,a,a.level),odds}
}
export function hatch(s){
 const q=pact(s)
 if(!q.stone||!q.eggs.length)return null
 const roll=random(q.eggs.shift())
 const unseen=animals.filter(a=>!q.allies[a.id])
 // The first egg always produces a mount. Later eggs favour new species.
 const prospective=!q.hatches?animals.filter(a=>a.ride):unseen.length&&roll()<.62?unseen:animals
 const a=prospective[Math.floor(roll()*prospective.length)],v=roll()
 const level=v<.04?5:v<.14?4:v<.36?3:v<.735?2:1
 q.stone=0;q.hatches++
 return {...sign(s,a,level),hatched:true}
}
export function follow(s,id){
 const q=pact(s)
 if(id&&(!breed(id)||!q.allies[id]))return false
 q.following=id||''
 return true
}
export function boon(s,id){
 const q=s.modes.ling
 return q?.following===id&&q.allies?.[id]?1+skillBoost(q.allies[id])*.01:1
}
