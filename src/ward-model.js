// Deterministic tower simulation. World coordinates are x, z. Routes, budgets and elapsed
// time are independent of the WebGL scene, animation cadence and viewport.
export const STEP=1/30
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function rng(s){s.rng=s.rng*16807%2147483647;return s.rng/2147483647}
function curve(points){
 const nodes=[]
 let length=0
 for(let k=0;k<points.length-1;k++){
  const a=points[k-1]||points[k],b=points[k],c=points[k+1],d=points[k+2]||c
  for(let n=0;n<(k===points.length-2?25:24);n++){
   let t=n/24
   const axis=i=>b[i]+.5*t*((c[i]-a[i])+t*((2*a[i]-5*b[i]+4*c[i]-d[i])+t*(3*b[i]-a[i]-3*c[i]+d[i])))
   let p={x:axis(0),z:axis(1)}
   if(nodes.length)length+=dist(p,nodes[nodes.length-1])
   nodes.push({...p,d:length})
  }
 }
 function point(d){
  d=clamp(d,0,length)
  let i=0,j=nodes.length-1
  while(i+1<j){
   const m=(i+j)>>1
   if(nodes[m].d>d)j=m;else i=m
  }
  const a=nodes[i],b=nodes[i+1],dx=b.x-a.x,dz=b.z-a.z,t=(d-a.d)/(b.d-a.d)
  return {x:a.x+dx*t,z:a.z+dz*t,dir:Math.atan2(dx,dz)}
 }
 return {nodes,point,length}
}
function board(name,story,terrain,paths,sites,start){
 const routes=paths.map(curve)
 return {name,story,terrain,routes,sites:sites.map(([x,z])=>({x,z})),start,end:routes[0].point(routes[0].length)}
}
export const boards=[
 board('松风渡','一条山路，两处回弯。把弩台放在弯内，能照看两段路。',0,[
  [[-9.3,-2.35],[-6,-2.35],[-4.65,-1.8],[-4.1,1.65],[-3.45,2.46],[-.85,2.6],[.02,1.67],[.14,-1.66],[.95,-2.55],[3.5,-2.45],[4.3,-1.63],[4.6,1.65],[5.4,2.3],[8.15,2.3]]
 ],[[-6.35,-.45],[-5.9,2.05],[-3.1,-3.05],[-2.23,-1.1],[-2.08,.96],[.05,3.92],[2.18,-.85],[2.28,1.28],[4.91,-3.38],[6.24,-.3]],4),
 board('枫桥关','双潮在枫桥汇合。前线打散甲阵，桥头截住漏网之鱼。',1,[
  [[-8.87,-3.27],[-6.18,-2.94],[-5.68,-.64],[-3.65,-.65],[-3.16,-2.99],[-.57,-2.92],[.21,-.68],[1,0],[2.92,0],[3.84,-2.15],[6.02,-2.4],[6.75,-1.14],[6.7,1.45],[7.68,2.76]],
  [[-9.18,2.38],[-7.03,2.7],[-5.65,1.36],[-4.08,1.52],[-3.38,3.3],[-.64,3.08],[.21,.75],[1,0],[2.92,0],[3.84,-2.15],[6.02,-2.4],[6.75,-1.14],[6.7,1.45],[7.68,2.76]]
 ],[[-7.22,-.17],[-4.5,-2.49],[-4.9,3.22],[-1.84,-1.08],[-1.65,1.26],[1.62,-2.24],[1.8,1.78],[4.91,-.56],[5,1.95],[7.53,-3.41]],3),
 board('星沉浦','两路在星潭交叉。游历终潮有两条蜃龙，分头绕向山门。',2,[
  [[-9.37,-.1],[-6.3,-.2],[-5.6,2.48],[-3.16,2.91],[-1.15,1.12],[.15,-.05],[1.97,-2.55],[4.46,-2.87],[5.4,-.78],[6.28,0],[8.42,0]],
  [[-9.26,.05],[-6.23,-.22],[-5.28,-2.65],[-3.23,-2.91],[-1.17,-1.28],[.15,-.05],[2.3,2.8],[4.39,2.99],[5.39,1.25],[6.28,0],[8.42,0]]
 ],[[-7.72,1.72],[-7.45,-2.13],[-4.3,-.98],[-4.15,1.18],[-.52,3.16],[-.31,-3.16],[2.45,-.77],[2.72,1.1],[6.22,3.22],[6.03,-3.07]],2)
]
export const enemies={
 fish:{name:'浮鳞',hp:35,speed:1.47,armor:0,reward:5,harm:1,tip:'成群游来，引到一处用焰塔。'},
 eel:{name:'逐电',hp:25,speed:2.38,armor:0,reward:5,harm:1,tip:'身轻迅捷，用霜钟减速。'},
 crab:{name:'玄甲',hp:93,speed:.97,armor:6,reward:9,harm:2,tip:'护甲抵挡弩箭，焰塔无视护甲。'},
 ray:{name:'灵翼',hp:52,speed:1.69,armor:1,reward:8,harm:1,tip:'为周围同伴疗伤，可让弩台优先瞄准。'},
 dragon:{name:'蜃龙',hp:410,speed:.96,armor:4,reward:45,harm:6,tip:'抗减速。霜钟留下寒印，配合弩台或焰塔。'}
}
export const towers={
 bow:{name:'云弩',cost:50,power:14,delay:.48,r:3.38,tip:'快攻点射，寒印增伤',color:'#f0c569',paths:[
  ['连珠','一次两箭，可同时打两条路。','每次连发三箭。'],
  ['穿杨','射程更远，重箭穿甲。','寒印目标再受双倍重击。']
 ]},
 frost:{name:'霜钟',cost:52,power:8,delay:1.25,r:2.83,tip:'群体减速，附加寒印',color:'#95ecf6',paths:[
  ['凝川','减速增强，寒印持续更久。','寒印中的目标短暂冻结。'],
  ['共鸣','周围弩台和焰塔攻击加快。','加速范围和效果同时提升。']
 ]},
 fire:{name:'焰塔',cost:70,power:29,delay:1.47,r:3.13,tip:'破甲溅射，遇寒印炸裂',color:'#ff9969',paths:[
  ['燎原','扩大溅射范围，伤及更多目标。','爆炸点燃目标，持续灼烧。'],
  ['破阵','直击加重，额外伤害玄甲和蜃龙。','对半血以下目标额外增伤。']
 ]}
}
export const marks=[
 {name:'飞羽',desc:'云弩伤害提高 25%'},
 {name:'鸣泉',desc:'霜钟射程增加 0.8，伤害翻倍'},
 {name:'炽心',desc:'焰塔伤害提高 25%'},
 {name:'积雷',desc:'落雷蓄力加快一倍'},
 {name:'丰年',desc:'立即得到 80 灵砂'},
 {name:'长明',desc:'修复 4 点山门，获得 35 灵砂'},
 {name:'合纵',desc:'每种已建塔让全阵伤害提高 6%'},
 {name:'追风',desc:'全体射程增加 0.42'}
]
export const blessings=[
 {name:'青玉',desc:'起始多 30 灵砂',ask:'初始可用'},
 {name:'回澜',desc:'每潮守住山门后回复 1 点耐久',ask:'守完一张地图'},
 {name:'雷鸣',desc:'手动落雷范围扩大，威力提高 45%',ask:'一次落雷击退 3 只潮灵'},
 {name:'知微',desc:'开局额外选一次阵符',ask:'使用三种塔无损通关'}
]
// Each destination offers a different, strictly optional tactical constraint.
// They never penalise ordinary play, nor lock the next map.
export const challenges=[
 {name:'四隅',goal:'上阵不超过四座塔，守完整局。',note:'在一个回弯内侧，云弩能先后照顾两段路。把灵砂交给这些阵位，也能以少守多。'},
 {name:'静守',goal:'全局不引雷，守住两路潮灵。',note:'选好两路汇合处的塔位，霜钟先减速，再让焰塔照顾整群。留白也可以是战术。'},
 {name:'霜雷',goal:'引雷命中带寒印的潮灵累计 4 次并通关。',note:'霜钟延缓了脚步，把分散的潮灵聚在一起。等到两路相会，一道雷便能照亮两边。'}
]
export function challengeStats(s){
 return [s.peak||1,s.cast,s.struck||0][s.map]
}
export function challengeText(s){
 const n=challengeStats(s)
 return [`最多同时上阵 ${n} 座`,`已引雷 ${n} 次`,`霜雷命中 ${n} / 4`][s.map]
}
export function challengeWon(s){
 return !!s.won&&[(s.peak||1)<=4,s.cast===0,(s.struck||0)>=4][s.map]
}
export const modes=['游历','试炼','无尽']
export function available(p,k){return !k||!!p.unlocked?.includes(k)}
const weather=[
 ['静潮','海面平静，适合练习站位。'],
 ['急流','潮灵游速提高 13%，击退额外得 1 灵砂，灵砂加成不计分。'],
 ['薄雾','射程缩短 0.25，所有塔伤害提高 14%。'],
 ['金潮','潮灵体力提高 19%，开局多得 70 灵砂。']
]
export const sky=(s)=>weather[s.weather]
// Rotate through three distinct weather rules while changing the route seed.
export function nextWeather(n){
 const next=((n*14107+98771)%4999995)+1
 return next+((n+4-next%3)%3)
}
export const strength=s=>Math.min(5,1+s.map+(s.mode?2:0))
export function start({map=0,mode=0,seed=7623,blessing=0}={}){
 const weather=mode?1+seed%3:0,base=boards[map],t=base.start
 const s={version:1,rng:seed,seed,map,mode,blessing,weather,cap:mode===2?null:mode?8:6,
  gold:(mode===1?92:86)+(blessing===0?30:0)+(weather===3?70:0),hp:10,score:0,step:0,wave:0,clean:0,
  kills:0,total:0,elapsed:0,slain:0,lost:0,cast:0,blast:0,combo:false,script:[],waveAt:0,count:0,
  uid:0,phase:'ready',marks:[],options:[],events:[],foes:[],towers:base.sites.map(()=>null),effects:[],
  charge:1,struck:0,peak:1,shifts:0,shiftWave:0,history:base.sites.map(()=>({damage:0,kills:0,kind:''})),summary:[],perfect:true,leaks:{},armed:false}
 s.towers[t]={kind:'bow',tier:1,branch:-1,priority:0,cd:0,cost:50,facing:0,damage:0,kills:0}
 if(blessing===3)offer(s)
 return s
}
// Record cleared waves during a session, including partial attempts. A launched
// wave and a wave lost at the gate must not count as completed.
export function clearedWaves(s){
 if(!s)return 0
 return Math.max(0,s.wave-(s.phase==='run'||s.phase==='done'&&s.hp<=0?1:0))
}
export function keepBestWave(progress,s){
 const previous=Number(progress.topWave)||0
 const recorded=Object.values(progress.records||{}).map(record=>Number(record?.best)||0)
 progress.topWave=Math.max(previous,clearedWaves(s),...recorded)
 return progress.topWave
}
export function snapshot(s){
 const {events, ...state}=s
 return JSON.parse(JSON.stringify(state))
}
export function offer(s){
 const ids=marks.map((_,i)=>i).filter(i=>!s.marks.includes(i))
 if(!ids.length)return
 s.phase='choose';s.options=[]
 // Guarantee one relevant doctrine to avoid three upgrades for unused buildings.
 let fixed=ids.filter(i=>i>=3||s.towers.some(t=>t?.kind===['bow','frost','fire'][i]))
 if(fixed.length) s.options.push(ids.splice(ids.indexOf(fixed[Math.floor(rng(s)*fixed.length)]),1)[0])
 while(ids.length&&s.options.length<3)s.options.push(ids.splice(Math.floor(rng(s)*ids.length),1)[0])
}
export function choose(s,n){
 if(s.phase!=='choose'||!s.options.includes(n))return false
 s.marks.push(n);s.options=[];s.phase='ready'
 if(n===4)s.gold+=80
 if(n===5){s.hp=Math.min(10,s.hp+4);s.gold+=35}
 return true
}
export function price(t){return t.tier===1?Math.ceil(towers[t.kind].cost*1.32):t.tier===2?Math.ceil(towers[t.kind].cost*2):0}
export const refund=(s,t)=>s.wave===0?t.cost:Math.floor(t.cost*.8)
export const mutable=s=>s.phase==='ready'||s.phase==='run'
export function build(s,i,kind){
 const def=towers[kind]
 if(!mutable(s)||!def||s.gold<def.cost||s.towers[i]!==null)return false
 s.gold-=def.cost
 s.towers[i]={kind,tier:1,branch:-1,priority:0,cd:0,cost:def.cost,since:s.wave,facing:0,damage:0,kills:0}
 return true
}
export function upgrade(s,i,branch=0){
 const t=s.towers[i]
 if(!mutable(s)||!t||t.tier>=3||s.gold<price(t)||(branch!==0&&branch!==1))return false
 const cost=price(t)
 s.gold-=cost;t.cost+=cost
 if(t.tier===1)t.branch=branch
 t.tier+=1
 return true
}
// On a rotation, keep each tower's lifetime total while retaining a separate
// contribution for its previous site. A fire left at the old site still belongs there.
function leaveSite(s,i){
 const t=s.towers[i],before=s.history?.[i]
 if(!t)return
 const damage=t.damage-(t.baseDamage||0),kills=t.kills-(t.baseKills||0)
 if(before&&damage>0){
  before.damage+=damage;before.kills+=kills
  if(before.kind&&before.kind!==t.kind)before.mixed=true
  before.kind=t.kind
 }
 t.baseDamage=t.damage;t.baseKills=t.kills;t.since=s.wave
 for(const e of s.foes)if(e.burn>0&&e.flame===i)e.flame=-2-i
}
export const canShift=s=>s.phase==='run'&&s.wave>=4&&s.wave!==s.shiftWave
export function shift(s,from,to){
 if(!canShift(s)||!Number.isInteger(from)||!Number.isInteger(to)||from===to||!s.towers[from]||s.towers[to]===undefined)return false
 const sites=boards[s.map].sites,a=s.towers[from],b=s.towers[to]
 const oldRange=profile(s,from).r
 leaveSite(s,from);leaveSite(s,to)
 s.towers[to]=a;s.towers[from]=b
 s.shifts=(s.shifts||0)+1;s.shiftWave=s.wave
 const r=profile(s,to).r
 s.intercept={site:to,ids:s.foes.filter(e=>e.hp>0&&e.remaining<6&&dist(e,sites[from])>=oldRange&&dist(e,sites[to])<r).map(e=>e.id)}
 s.events.push({kind:'shift',p:sites[from],e:sites[to],r:1})
 return true
}
export function sell(s,i){
 const t=s.towers[i]
 if(!mutable(s)||!t)return false
 leaveSite(s,i)
 if(s.intercept?.site===i)s.intercept=null
 s.gold+=refund(s,t);s.towers[i]=null
 return true
}
export const priorities=['靠前','强敌','灵翼','最快']
export function profile(s,i,t=s.towers[i]){
 if(!t)return null
 const {kind,tier,branch}=t,d=towers[kind],l=tier-1,a=branch===0,b=branch===1
 const has=n=>s.marks.includes(n)
 let power=d.power*(1+l*.54),r=d.r+l*.15,delay=d.delay,shots=1,slow=.34,hold=1.66,splash=1.38
 if(kind==='bow'){
  if(has(0))power*=1.25
  if(a){shots=tier;power*=tier===2?.68:.55}
  if(b){r+=.65;power*=1.25;delay*=1.25}
 }else if(kind==='fire'){
  if(has(2))power*=1.25
  if(a)splash=2.13
  if(b){power*=1.22;splash=1.05}
 }else{
  if(has(1)){r+=.8;power*=2}
  if(a){slow=.56;hold=2.42}
 }
 let haste=false
 if(kind!=='frost'&&s.towers.some((v,j)=>v&&v.kind==='frost'&&v.branch===1&&dist(boards[s.map].sites[i],boards[s.map].sites[j])<(v.tier===3?3.75:3.15))){
  haste=true;delay*=s.towers.some((v,j)=>v&&v.kind==='frost'&&v.branch===1&&v.tier===3&&dist(boards[s.map].sites[i],boards[s.map].sites[j])<3.75)?.66:.8
 }
 if(has(6))power*=1+.06*new Set(s.towers.filter(Boolean).map(t=>t.kind)).size
 if(has(7))r+=.42
 if(s.weather===2){r-=.25;power*=1.14}
 return {power:Math.round(power),r,delay,shots,slow,hold,splash,haste}
}
// Wave plans are generated on a copied stream so a preview cannot affect the simulation.
const orders=[
 ['fish',8],['eel',10],['crab',11],['ray',13],['eel',16],['dragon',17],['crab',18],['dragon',20]
]
export const twinWave=(s,w=s.wave)=>s.mode===0&&s.map===2&&w===6
export function wavePlan(s){
 const w=s.wave+1,src={rng:(s.seed+w*9319)%2147483647||97}
 const [main,count]=orders[Math.min(7,w-1)]
 const n=count+(s.mode?2:0)+s.map+(w>8?Math.min(12,Math.ceil((w-8)*.55)):0)
 const script=[]
 let at=.08
 for(let j=0;j<n;j++){
  let kind=w<3?main:w<=5?j%3===1?main:'fish':['fish','eel','crab','fish','ray','eel'][j%6]
  if(w===2&&j%3===1)kind='fish'
  if(w>=4&&j===1)kind='ray'
  if(w===5&&j%5===0)kind='crab'
  if(w===7&&j%2===0)kind='crab'
  if(w>8)kind=['fish','eel','crab','ray'][Math.floor(rng(src)*4)]
  if((w===6||w>=8)&&j===Math.floor(n*.52))kind='dragon'
  if(twinWave(s,w)&&j===Math.floor(n*.78))kind='dragon'
  if(w>=10&&j===Math.floor(n*.73))kind='dragon'
  let route=boards[s.map].routes.length===2?((j+Math.floor(src.rng%2))%2):0
  if(twinWave(s,w)&&kind==='dragon')route=j===Math.floor(n*.52)?0:1
  script.push({at,kind,route})
  at+=(kind==='dragon'?1.15:.72+rng(src)*.41)*(w===1?1.14:1)*Math.max(.68,1-(w-1)*.048)
 }
 return script
}
export function sendWave(s){
 if(s.phase!=='ready')return false
 s.intercept=null;s.script=wavePlan(s);s.count=s.script.length;s.waveAt=0;s.wave++;s.elapsed=0;s.lost=0;s.slain=0;s.phase='run';s.armed=true
 return true
}
export function health(s,kind){
 let k=(1+.215*(s.wave-1)+.085*(s.wave-1)**2)*(1+s.map*.085)*(s.mode?1.17:1)
 if(s.weather===3)k*=1.19
 if(twinWave(s)&&kind==='dragon')k*=.55
 if(s.wave>8)k*=1.175**(s.wave-8)
 if(s.wave===8&&kind==='dragon')k*=1.12
 return Math.round(enemies[kind].hp*k)
}
function spawn(s,{route,kind}){
 const def=enemies[kind],hp=health(s,kind),path=boards[s.map].routes[route]
 const e={id:++s.uid,route,kind,hp,max:hp,d:0,remaining:path.length,
  speed:def.speed*(s.weather===1?1.13:1)*(1+.015*(s.wave-1)),chill:0,slow:0,stun:0,burn:0,flame:-1,pulse:1.9,glint:0,...path.point(0)}
 s.foes.push(e);s.events.push({kind:'spawn',e});s.total++
}
function damage(s,e,value,by){
 if(e.hp<=0)return
 const harm=Math.min(e.hp,value)
 if(by)by.damage+=harm
 e.hp-=harm;e.glint=.09
 if(e.hp<=0){
  const def=enemies[e.kind],gold=def.reward+(s.weather===1?1:0)
  s.kills++;s.slain++;s.gold+=gold;s.score+=def.reward*10+s.wave
  if(by)by.kills++
  if(by&&s.intercept&&by===s.towers[s.intercept.site]&&s.intercept.ids.includes(e.id)){
   s.intercept=null
   if(!s.savedByShift){s.savedByShift=true;s.events.push({kind:'rescue',e})}
  }
  s.events.push({kind:'drop',e,gold})
 }
}
export function storm(s,x,z){
 if(s.phase!=='run'||s.charge<1||!Number.isFinite(x+z))return -1
 const r=radius(s),list=s.foes.filter(e=>e.hp>0&&dist(e,{x,z})<=r)
 if(!list.length)return 0
 s.cast++;s.charge=0
 let killed=0
 s.struck=(s.struck||0)+list.filter(e=>e.chill>0).length
 const power=(s.blessing===2?1.45:1)*(74+13*s.wave)
 for(const e of list){
  damage(s,e,power,null);if(e.hp<=0)killed++
  e.stun=1.5
 }
 s.blast=Math.max(s.blast,killed)
 s.events.push({kind:'storm',x,z,r})
 return list.length
}
export const radius=s=>s.blessing===2?2.95:2.38
function target(t,list){
 const rank=e=>t.priority===1?-e.hp:t.priority===2?e.remaining-(e.kind==='ray'?1000:0):t.priority===3?-e.speed:e.remaining
 list.sort((a,b)=>rank(a)-rank(b))
 return list[0]
}
function attack(s,i,t,p,def){
 const list=s.foes.filter(e=>e.hp>0&&dist(e,p)<def.r)
 if(!list.length)return
 const {kind,branch,tier}=t
 const e=target(t,list)
 t.facing=Math.atan2(e.x-p.x,e.z-p.z)
 if(kind==='frost'){
  for(let v of list){
   v.slow=def.slow;v.chill=def.hold
   if(branch===0&&tier===3)v.stun=Math.max(v.stun,.28)
   damage(s,v,def.power,t)
  }
  s.events.push({kind:'frost',p,i,r:def.r})
 }else if(kind==='bow'){
  for(let j=0;j<def.shots;j++){
   const v=list[j%list.length],armor=enemies[v.kind].armor
   let power=def.power
   if(v.chill>0)power*=branch===1&&tier===3?2:1.34
   damage(s,v,Math.max(1,power-(branch===1?0:armor)),t)
   s.events.push({kind:'bow',p,i,e:v})
  }
 }else{
  let linked=false
  for(const v of s.foes)if(v.hp>0&&dist(v,e)<def.splash){
   let power=def.power*(v===e?1:.68)
   if(branch===1&&(v.kind==='crab'||v.kind==='dragon'))power*=1.45
   if(branch===1&&tier===3&&v.hp<v.max/2)power*=1.45
   if(branch===0&&tier===3){v.burn=2.1;v.flame=i}
   if(v.chill>0){power*=1.68;linked=true;s.combo=true}
   damage(s,v,power,t)
  }
  s.events.push({kind:'fire',p,i,e,r:def.splash,linked})
 }
 t.cd+=def.delay
}
function settle(s,lost){
 s.score+=lost?0:100+s.hp*10
 s.summary.push({wave:s.wave,slain:s.slain,lost:s.lost,hp:s.hp})
 if(!lost){
  if(!s.lost)s.clean++
  if(s.blessing===1)s.hp=Math.min(10,s.hp+1)
  s.gold+=18+2*s.map
 }
 s.phase=lost||s.wave===s.cap?'done':'ready'
 if(s.phase==='done'){
  s.won=!lost||s.mode===2&&s.wave>6
 }else if(s.wave%2===0)offer(s)
 s.events.push({kind:'settle'})
}
export function tick(s,dt=STEP){
 if(s.phase!=='run')return
 s.step++;s.elapsed+=dt
 if(s.foes.length)s.peak=Math.max(s.peak||1,s.towers.filter(Boolean).length)
 s.charge=Math.min(1,s.charge+dt/(s.marks.includes(3)?7:14))
 while(s.waveAt<s.count&&s.script[s.waveAt].at<=s.elapsed)spawn(s,s.script[s.waveAt++])
 const b=boards[s.map]
 for(const e of s.foes){
  if(e.hp<=0)continue
  if(e.burn>0){e.burn-=dt;damage(s,e,16*dt,e.flame<=-2?s.history?.[-2-e.flame]:s.towers[e.flame]);if(!e.hp)continue}
  e.glint=Math.max(0,e.glint-dt)
  e.chill=Math.max(0,e.chill-dt)
  e.stun=Math.max(0,e.stun-dt)
  const scale=e.stun>0?0:e.chill>0?1-e.slow*(e.kind==='dragon'?.37:1):1
  const path=b.routes[e.route]
  e.d+=dt*e.speed*scale;e.remaining=path.length-e.d
  if(e.remaining<=0){
   // Count only durability actually lost, including the final blow at low HP.
   const lost=Math.min(s.hp,enemies[e.kind].harm)
   s.gateLoss??=Object.fromEntries(Object.entries(s.leaks).map(([k,n])=>[k,n*enemies[k].harm]))
   s.gateLoss[e.kind]=(s.gateLoss[e.kind]||0)+lost
   e.hp=0;s.hp-=lost;s.lost++;s.perfect=false
   s.leaks[e.kind]=(s.leaks[e.kind]||0)+1
   s.events.push({kind:'leak',e})
   if(!s.hp){settle(s,true);return}
  }else {
   Object.assign(e,path.point(e.d))
   if(e.kind==='ray'&&(e.pulse-=dt)<=0){
    let hits=0
    for(const f of s.foes)if(f!==e&&f.hp>0&&f.hp<f.max&&dist(e,f)<2.7){
     f.hp=Math.min(f.max,f.hp+Math.min(.1*f.max,22))
     hits++
    }
    e.pulse=2.25
    if(hits)s.events.push({kind:'heal',e})
   }
  }
 }
 for(let i=0;i<s.towers.length;i++){
  const t=s.towers[i];if(!t)continue
  t.cd=Math.max(0,t.cd-dt)
  if(!t.cd)attack(s,i,t,b.sites[i],profile(s,i))
 }
 s.foes=s.foes.filter(e=>e.hp>0)
 if(!s.foes.length&&s.waveAt===s.count)settle(s,false)
}
export function stars(s){
 return !s.won?0:s.mode===2?s.wave>=12?3:s.wave>=9?2:1:s.perfect?3:s.hp>=5?2:1
}
export function pressure(s){
 const hit=k=>s.gateLoss?.[k]??(s.leaks[k]*enemies[k].harm)
 return Object.keys(s.leaks).filter(k=>enemies[k]&&s.leaks[k]>0)
  .sort((a,b)=>hit(b)-hit(a)||enemies[b].harm-enemies[a].harm)[0]
}
export function leakTip(s,k=pressure(s)){
 if(!k)return ''
 const loss=s.gateLoss?.[k]
 return enemies[k].name+'越过了防线'+(loss?'，山门因此损失 '+loss+' 点耐久。':'。')+enemies[k].tip
}
export function result(s){
 const level=stars(s),n=clearedWaves(s)
 let title=boards[s.map].name+' · '+modes[s.mode]
 const worst=pressure(s)
 const desc='守住 '+n+' 潮，击退 '+s.kills+' 只潮灵。'+(twinWave(s)&&worst==='dragon'?'两路蜃龙在星潭交错。把霜钟放在交会处，先集火一条龙，再把主力移到山门前。':worst?leakTip(s,worst):s.combo?'寒印与焰火一起绽开。':'没有一只潮灵穿过山门。')
 return {key:'pass-'+s.map+'-'+s.mode,title,desc,won:s.won,score:s.score,stars:level,difficulty:strength(s)}
}

