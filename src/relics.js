import {region} from './regions.js'
import {floor} from './atlas.js'
import {palaceChests} from './palace.js'
import {found} from './memory.js'
const land=[
 ['summit','归鹤匣','sword','山巅','西北云桥尽头，鹤影掠过最高的石台。',-15,-15,40,'鹤举诀','展翼或御剑时，上升速度提高四成。'],
 ['hollow','青冥匣','sword','山腹','顺南桥下行，在悬崖边听瀑声。',1,16,29,'逐风诀','按下疾行后，顺风加速延长至四秒。'],
 ['cave','照壁匣','sword','东洞','向东过桥，入洞后找天光落下的地方。',16,-4,33,'洞明玉','未开启的宝匣会在远处发出更高的光柱。'],
 ['ice','霜星匣','ski','雪脊','从雪山出发往北偏西飞，越过最高的白峰。',-8,-18,76,'寒星铁','取自雪峰的冷铁，能与龙鳞一起铸成星环。'],
 ['maple','枫影匣','horse','枫林','背对马厩，沿东南的草坡去找金叶。',9,9,5,'赤枫木','可在地火中炼成踏焰铃。'],
 ['ember','流焰匣','forge','火山口','面对火炉，沿右侧的黑石路往东走。',6,1,15,'地心火种','带回赤铜炉，能反复引火炼器。']
].map(([id,name,place,where,hint,dx,dz,h,loot,text])=>{
 const a=region(place),x=a.x+dx,z=a.z+dz
 return {id,name,place,where,hint,x,z,y:floor(x,z,h),loot,text}
})
const sea=[
 ['珊瑚庭','游到月门前，往左下看。','游鱼诀','在水下，前游和浮潜都快三分之一。'],
 ['龙宫东廊','循右侧宫灯，找蟹将守着的金光。','鲛珠','与洞明玉合炼，得到一枚引路的潮镜。'],
 ['深海正殿','越过守卫，潜向双龙盘旋的殿前。','真龙鳞','解锁鲸海灯会的「游龙」，也可铸成星环。']
]
export const caches=land.concat(palaceChests.map((p,i)=>{
 const [where,hint,loot,text]=sea[i]
 return {...p,sub:true,place:'palace',where,hint,loot,text}
}))
export const cache=id=>caches.find(c=>c.id===id)
export const owned=(s,id)=>!!s.found['cache/'+id]
export const made=(s,id)=>!!s.found['forge/'+id]
export const recipes=[
 {id:'lamp',name:'赤霄灯',need:['ember'],effect:'身边会有一颗绕行的火萤，夜里也能看见。',glyph:'sun',start:1,end:9,steps:4},
 {id:'bell',name:'踏焰铃',need:['maple','ember'],effect:'在大世界骑马时，奔跑速度提高两成。',glyph:'horse',start:10,end:12,steps:5},
 {id:'glass',name:'定潮镜',need:['cave','tide'],effect:'寻宝时即使尚未开匣，也能从奇遇直接抵达匣前。',glyph:'compass',start:11,end:3,steps:5},
 {id:'ring',name:'星河环',need:['ice','dragon'],effect:'展翼和御剑的平飞速度提高三成，最高可飞到百米。',glyph:'wing',start:11,end:7,steps:5}
]
export const recipe=id=>recipes.find(r=>r.id===id)
export const ready=(s,r)=>r&&r.need.every(id=>owned(s,id))
export function closest(s,p,sub=false,range=3.45){
 if(!p)return null
 let best=null
 for(const c of caches){
  if(!!c.sub!==sub||owned(s,c.id))continue
  const n=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z)
  if(n<=range){range=n;best=c}
 }
 return best
}
export function claim(s,id,p,sub=false){
 const c=closest(s,p,sub)
 if(!c||c.id!==id)return false
 return found(s,'cache/'+id,c.where+' · '+c.loot,c.text)
}
// Temperature and blows are integers. No wall-clock deadline and no lost ingredients.
export const blows=[['鼓风','+4',n=>n+4],['落锤','−3',n=>n-3],['淬水','减半',n=>Math.floor(n/2)]]
export function forgeState(r,actions){
 if(!r||!Array.isArray(actions)||actions.length>r.steps)return null
 let heat=r.start
 for(const i of actions){
  if(!Number.isInteger(i)||!blows[i])return null
  heat=blows[i][2](heat)
  if(heat<0||heat>14)return null
 }
 return {heat,left:r.steps-actions.length,won:heat===r.end}
}
export function suggest(r,actions=[]){
 const queue=[actions]
 for(const path of queue){
  const st=forgeState(r,path)
  if(!st)continue
  if(st.won)return path.slice(actions.length)
  if(st.left)for(let i=0;i<3;i++)queue.push([...path,i])
 }
 return null
}
export function forge(s,r,path){
 if(!ready(s,r)||!forgeState(r,path)?.won)return false
 return found(s,'forge/'+r.id,'地火炼器 · '+r.name,r.effect)
}
