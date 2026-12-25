import {clamp,islands,random} from './atlas.js'
import {regions} from './regions.js'

const {abs,sin,cos,atan2,hypot,min,max,floor}=Math
const sq=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const facing=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const form=[
 ['snow','白羽营',26,1.04,'巨魔踏雪而来，先破它的重甲。'],
 ['maple','丹骑卫',27,.85,'骑军步战，守住两侧枫林。'],
 ['snow','霜刃营',20,1.25,'雪雾掩住双翼，举弓先断飞军。'],
 ['fire','执炉卫',28,1,'守住地火，别让邪焰漫过熔炉。'],
 ['sea','听涛军',23,.88,'鲸群还在浅海，替它们拦住魔潮。'],
 ['maple','归帆营',21,1.2,'渡船尚未离岸，守住最后一条石阶。'],
 ['night','鸣钟卫',24,.96,'远钟三声，提防魔潮从西侧突入。'],
 ['jade','登云军',22,1.07,'云阶险窄，别让魔血落在阵前。'],
 ['night','拱辰卫',20,1.32,'妖星低垂，翼魔正在海雾中聚集。'],
 ['jade','守卷人',32,.76,'为身后的书卷和山河，再向前一步。']
]
export const fronts=[...regions,...islands,{id:'plaza',name:'沧澜书院',x:0,y:3.3,z:0}].map((q,i)=>{
 const [theme,unit,count,risk,line]=form[i]
 return {...q,i,theme,unit,count,risk,line,color:({jade:'#77edcb',snow:'#b0e4ff',fire:'#ff9872',sea:'#7cefff',maple:'#ffc17f',night:'#d6bbff'})[theme]}
})
export const front=id=>fronts.find(q=>q.id===id)
export const exposed=q=>![0,3,9].includes(q.i)
export const boundary=q=>q.radius?q.radius*.92:q.i===9?25:10
export const consumed=(s,id)=>{
 const q=front(id)
 return !!q&&exposed(q)&&s.modes.siege?.outcome==='active'&&s.modes.fronts?.sites[q.i]?.result==='lost'
}
const num=(v,lo,hi)=>Number.isFinite(v)?clamp(v,lo,hi):lo
function unit(id,x,z,hp,kind='guard'){
 return {id,x,z,a:kind==='guard'?Math.PI:0,kind,hp,max:hp,hit:0,attack:0,move:false,cd:(id%9)*.09}
}
export const total=144
const army=site=>Array.from({length:site.count},(_,i)=>unit(i+1,((i%10)-4.5)*2.17+floor(i/10)*.2,2.8+floor(i/10)*1.45,100))
function newField(q){
 return {t:0,taint:0,result:'',allied:0,kills:0,spawn:0,breach:0,next:0,guards:army(q),enemies:[],pools:[],bombs:[],shots:[],fx:[],target:0}
}
export function newWar(cycle=1){
 return {v:1,cycle,relic:false,hp:100,rest:0,weapon:'sword',pulse:0,sites:fronts.map(newField)}
}
export function restoreWar(s,watch){
 const prev=s.modes.fronts,w=newWar(watch.cycle)
 if(prev?.v===1&&prev.cycle===w.cycle){
  w.relic=prev.relic===true;w.hp=!watch.fallen&&!(prev.hp>0)?100:num(prev.hp,0,100);w.weapon=prev.weapon==='bow'?'bow':'sword'
  w.pulse=num(prev.pulse,0,12);w.rest=num(prev.rest,0,6)
  for(const q of fronts){
   const a=prev.sites?.[q.i],g=w.sites[q.i]
   if(!Array.isArray(a?.guards))continue
   for(const k of ['t','taint','allied','kills','spawn','breach','next'])g[k]=num(a[k],0,k==='taint'?1:k==='t'?9999:total)
   g.reported=!!a.reported;g.ruin=num(a.ruin,0,1);g.lag=num(a.lag,0,.1)
   g.result=['lost','saved'].includes(a.result)?a.result:''
   const list=(k,n)=>Array.isArray(a[k])?a[k].slice(0,n).filter(b=>b&&Number.isFinite(b.x)&&Number.isFinite(b.z)):[]
   const actor=b=>{
    const u=unit(num(b.id,0,400),num(b.x,-12,12),num(b.z,-13,12),num(b.max,1,250),['wing','horn','brute'].includes(b.kind)?b.kind:'guard')
    u.hp=num(b.hp,0,u.max);u.a=num(b.a,-7,7);u.cd=num(b.cd,0,3)
    return u
   }
   g.guards=list('guards',q.count).map(actor);g.enemies=list('enemies',96).map(actor)
   for(const k of ['bombs','pools'])g[k]=list(k,96).map(b=>({x:b.x,z:b.z,r:num(b.r,.1,4),f:num(b.f,0,1)}))
  }
 }
 return s.modes.fronts=w
}
export function enlist(w,site){
 const g=w.sites[site.i]
 g.p={...unit(0,0,6,100,'hero'),hp:w.hp,a:Math.PI,weapon:w.weapon,dash:0,roll:0,ward:1.6}
 g.relic=w.relic;g.target=0;g.fx=[];g.shots=[]
 return g
}
export function withdraw(g){delete g.p;g.fx=[];g.shots=[];g.target=0}
const effect=(g,kind,b,r=1,a=0)=>{if(g.fx.length<150)g.fx.push({kind,x:b.x,z:b.z,r,f:0,a})}
function spawn(g,q,n){
 const rnd=random((q.i+5)*47717+g.spawn*1307)
 for(let j=0;j<n&&g.spawn<total;j++){
  const k=g.spawn++,big=k%15===6||q.i===0&&k%11===7,flying=!big&&k%(q.i===2||q.i===8?3:6)===0
  const b=unit(100+k,(j%12-5.5)*1.91+rnd()*.6-.3,k<60?-3.1-floor(j/12)*1.82-rnd()*1.27:-10-rnd()*2,big?157:flying?43:59,big?'brute':flying?'wing':'horn')
  g.enemies.push(b)
 }
}
function nearest(a,group,lim=1e4){
 let best
 for(const b of group){
  if(b.hp<=0)continue
  const d=sq(a,b)
  if(d<lim){best=b;lim=d}
 }
 return best
}
function hit(g,u,n){
 if(!u||u.hp<=0||u.ward>0||u.dash>0)return
 if(u.kind==='hero'&&n>=1){
  // Adjacent corpses can detonate on the same frame. Resolve the first
  // contact and let the player move before taking further blast damage.
  u.ward=g.relic?.64:.44
  if(u.weapon==='sword')n*=.72
  if(g.relic)n*=.68
 }
 u.hp=max(0,u.hp-n);u.hit=1
}
function hurt(g,b,n,hero){
 if(b.hp<=0)return
 hit(g,b,n)
 if(b.hp>0)return
 const r=b.kind==='brute'?2.65:1.67
 g.bombs.push({x:b.x,z:b.z,f:0,r})
 g[hero?'kills':'allied']++
 if(hero&&g.p?.weapon==='sword'&&g.p.hp>0)g.p.hp=min(100,g.p.hp+(g.relic?1.8:1.05))
}
function animate(u,dt){
 u.move=false;u.cd=max(0,u.cd-dt)
 u.hit=max(0,u.hit-dt*4);u.attack=max(0,u.attack-dt*2.7)
}
function advance(u,d){
 u.x=clamp(u.x+d*sin(u.a),-11.84,11.84)
 u.z=clamp(u.z+d*cos(u.a),-12,11.8);u.move=true
}
function roll(g,dt,cmd,w){
 const p=g.p
 animate(p,dt);p.ward=max(0,p.ward-dt);p.roll=max(0,p.roll-dt);p.dash=max(0,p.dash-4.15*dt)
 const {x=0,z=0}=cmd,moving=hypot(x,z)>.08
 if(cmd.weapon){p.weapon=w.weapon=cmd.weapon}
 if(cmd.dash&&!p.roll){
  p.roll=1.5;p.dash=1;p.rollA=moving?atan2(x,z):p.a+Math.PI
 }
 if(p.dash){p.a=p.rollA;advance(p,dt*21);return}
 if(moving){p.a=atan2(x,z);advance(p,dt*7.65)}
 const bow=p.weapon==='bow'
 let b=cmd.aim&&nearest(cmd.aim,g.enemies,12)||nearest(p,g.enemies)
 g.target=b?.id||0
 const relic=g.relic
 if(cmd.power&&!w.pulse){
  const r=relic?13.6:5.6
  w.pulse=relic?8:7
  const far=b=>sq(b,p)>r*r
  const n=g.pools.length+g.bombs.length
  g.pools=g.pools.filter(far);g.bombs=g.bombs.filter(far)
  g.taint=max(0,g.taint-(n-g.pools.length-g.bombs.length)*.007-(relic?.1:.024))
  effect(g,'clean',p,r);p.ward=1.1
  if(relic){
   effect(g,'star',p,r)
   for(const a of g.enemies)if(!far(a)){
    effect(g,'star',a,1.3);hurt(g,a,225,true)
   }
  }
 }
 if(!cmd.attack||!b)return
 if(!moving&&!bow&&sq(p,b)>(relic?21:12.3)){p.a=facing(p,b);advance(p,dt*6.25)}
 if(p.cd>0)return
 p.a=facing(p,b);p.attack=1
 if(!bow){
  p.cd=relic?.245:.34
  const r=relic?5.9:4.35
  effect(g,'slash',p,r,p.a)
  for(const a of g.enemies)if(sq(a,p)<r*r&&(sq(a,p)<2.1||cos(facing(p,a)-p.a)>-.21))hurt(g,a,relic?130:71,true)
 }else{
  p.cd=relic?.19:.3
  for(const d of (relic?[-.135,0,.135]:[0])){
   const angle=p.a+d
   g.shots.push({x:p.x,z:p.z,a:angle,n:relic?4:1,hit:[]})
  }
 }
}
function blasts(g,dt){
 const p=g.p
 for(const b of g.bombs){
  b.f+=dt/(b.r>2?1.53:1.12)
  if(b.f<1)continue
  effect(g,'blast',b,b.r)
  if(p&&sq(b,p)<b.r*b.r)hit(g,p,b.r>2?23:12)
  for(const a of g.guards)if(sq(a,b)<b.r*b.r)hit(g,a,9)
  g.taint+=b.r>2?.009:.0038
  if(g.pools.length>=68)g.pools.shift()
  g.pools.push({x:b.x,z:b.z,r:b.r*.72})
 }
 g.bombs=g.bombs.filter(b=>b.f<1)
 if(p&&g.pools.some(b=>sq(p,b)<b.r**2))hit(g,p,6*dt)
}
export function tickField(g,q,dt,cmd,w){
 if(g.result)return
 const p=g.p
 g.t+=dt
 if(!g.enemies.length)g.next=Math.min(.74,g.next)
 if(g.spawn<total&&g.enemies.length<67&&(g.next-=dt)<=0){
  spawn(g,q,g.spawn===0?60:12);g.next=(g.spawn===60?9:5.3)/q.risk
 }
 for(const f of g.fx)f.f+=dt/(f.kind==='star'||f.kind==='clean'?.88:f.kind==='blast'?.65:.35)
 g.fx=g.fx.filter(f=>f.f<1)
 for(const a of g.enemies)animate(a,dt)
 if(p)roll(g,dt,cmd,w)
 for(const s of g.shots){
  // Sample the swept segment so a fast arrow can't tunnel through a rank.
  for(let i=0;i<3&&s.n;i++){
   s.x+=sin(s.a)*dt*10;s.z+=cos(s.a)*dt*10
   for(const b of g.enemies)if(b.hp>0&&sq(s,b)<.67&&!s.hit.includes(b.id)){
    s.n--;s.hit.push(b.id);effect(g,'hit',b,.8);hurt(g,b,g.relic?118:66,true)
    if(!s.n)break
   }
  }
 }
 g.shots=g.shots.filter(b=>b.n&&abs(b.x)<13&&abs(b.z)<13)
 for(const a of g.guards){
  animate(a,dt)
  const b=nearest(a,g.enemies)
  if(!b)continue
  a.a=facing(a,b)
  if(sq(a,b)>2.9){if(a.z>-.7||b.z>a.z)advance(a,dt*1.91)}
  else if(!a.cd){a.cd=1.13;a.attack=1;hurt(g,b,20,false)}
 }
 for(const b of g.enemies){
  if(b.hp<=0)continue
  const big=b.kind==='brute',fly=b.kind==='wing'
  const a=nearest(b,g.guards,fly?6:40)
  const u=p&&sq(p,b)<min(a?sq(a,b):25,25)?p:a
  b.a=u?facing(b,u):0
  if(u&&sq(u,b)<(big?4.41:2.16)){
   if(!b.cd){b.attack=1;b.cd=big?1.78:1.31;hit(g,u,(big?15:7)*(u===p?.78:1))}
  }else advance(b,(big?1.25:fly?2.77:1.65)*dt)
  if(b.z>11){b.hp=0;g.breach++;g.taint+=big?.095:.046;effect(g,'blast',b,2.25)}
 }
 for(const row of [g.enemies,g.guards]){
  for(let i=0;i<row.length;i++){
   const a=row[i]
   for(let j=i+1;j<row.length;j++){
    const b=row[j],d=sq(a,b)
    if(d>.99)continue
    const r=(1-Math.sqrt(d))*.43/(Math.sqrt(d)||1)
    const dx=(a.x-b.x)*r,dz=(a.z-b.z)*r
    a.x+=dx;a.z+=dz;b.x-=dx;b.z-=dz
   }
   a.x=clamp(a.x,-11.97,11.97);a.z=clamp(a.z,-12,11.6)
  }
 }
 blasts(g,dt)
 g.taint=clamp(g.taint+dt*(.00065+g.pools.length*.000035)*q.risk)
 g.enemies=g.enemies.filter(b=>b.hp>0);g.guards=g.guards.filter(a=>a.hp>0)
 if(p)w.hp=p.hp
 if(g.taint>=1)g.result='lost'
 else if(!g.enemies.length&&!g.bombs.length&&g.spawn===total)g.result='saved'
 if(g.result==='saved'){g.taint=0;g.pools=[]}
}
// Distant siege is advanced in formation time. The original roster, wound
// points, craters and live ordnance persist when a player changes fronts.
export function tickWar(w,elapsed,active,dt){
 if(!active){w.rest=min(6.1,w.rest+dt);if(w.rest>6&&w.hp>0)w.hp=min(100,w.hp+dt*2)}
 else w.rest=0
 w.pulse=max(0,w.pulse-dt)
 for(const q of fronts){
  const g=w.sites[q.i]
  if(g.result==='lost')g.ruin=min(1,(g.ruin||0)+dt/7)
  if(active===q.id||g.result)continue
  g.lag=(g.lag||0)+dt*q.risk/19
  const step=.1
  while(g.lag>=step&&!g.result){g.lag-=step;tickField(g,q,step,{},w)}
  if(g.result==='lost'&&g.lag>0)g.ruin=min(1,g.lag*19/q.risk/7)
 }
}

