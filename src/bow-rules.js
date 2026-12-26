import {random,clamp,TAU} from './atlas.js'
const {sin,cos,abs,hypot,min,max}=Math
export const chapters=[
 ['听弦','看准靶心，点击就能射出一箭。看见金环代表正中。'],
 ['逐风','风会带偏箭路。看风旗，往靶子移动的前方和上风处瞄。'],
 ['破影','影卫蓄势时会亮起红环。射中可打断，迎击可弹回。'],
 ['问潮','靶阵和风同时变化。先拆最急迫的招，再追求满环。']
]
export const titles=['初鸣','回雁','并蒂','鼓声','落花','百步','风起','云横','听松','星罗','双鱼','扶摇','迎客','叩关','雷鸣','照影','孤峰','金甲','拂晓','横流','折羽','三关','破浪','惊澜']
export function createRound(index=0,seed=1,aspect=1.66){
 const daily=index===24,free=index===25
 const level=daily?12+seed%12:free?3:index,chapter=Math.floor(level/6),n=level%6
 let rand=random((daily?seed*73:7+(level+1)*31)>>>0)
 let units=[],count=free?3:level===0?1:level<3?2:n===5?1:3
 let total=free?1000:level===0?3:chapter===0?4+n:6+chapter*2+n
 if(chapter>=2&&n===5)total+=2
 const g={index,seed,level,chapter,n,free,daily,units,rand,count,total,remaining:total,defeated:0,points:0,shots:0,combo:0,chain:0,perfect:0,parries:0,strikes:[],arrows:[],time:0,focus:1,slow:0,shield:0,cool:0,inv:0,life:4,done:false,autoguide:level<7,delay:0,events:[],aspect:clamp(aspect,.5,2.2),drift:0,serial:0}
 g.quiver=free?1e6:Math.ceil(total*(chapter===0?3:chapter===1?2.5:2.4))
 g.wind=level<=3?0:(rand()>.5?1:-1)*(chapter===0?3:4+rand()*9)
 for(let i=0;i<count;i++)spawn(g,i)
 return g
}
function spawn(g,slot,fade=0){
 const {rand,count,chapter,n,level}=g
 const boss=count===1&&chapter>0
 let depth=boss?19:level===0?12+g.defeated*3:11+rand()*(chapter*3+7)
 let spread=count===1?0:count===2?.41:.555
 const x=spread*(slot-(count-1)*.5)*(count===2?2:1)
 const y=level===0?.13:count===3?[.12,.31,-.07][slot]:.075+(rand()-.5)*.26
 const guard=chapter>=2&&(slot===0||n>2||chapter===3)
 const low=level===0?0:level===1?.06:.09+chapter*.037
 const unit={id:++g.serial,slot,boss,depth,u:x,v:y,phase:rand()*TAU,guard,hit:0,fade,x:0,y:0,offset:0,
  speed:level<2?.55:.46+rand()*.43+level*.029,amp:count===1?low*2:low,
  attackAt:g.time+max(2.1,4.8-chapter*.65)+slot*1.31+rand()*.8,
  radius:level===0?.154:boss?.156:(.112-chapter*.011)}
 g.units.push(unit);updateUnit(g,unit)
}
export const fovTangent=.48
export function updateUnit(g,u){
 let t=g.time*u.speed+u.phase
 u.x=u.u+sin(t)*u.amp
 u.y=u.v+(u.boss?.23:.12)*sin(t*1.13)*min(1,u.amp*10)
 u.r=u.radius*min(1,Math.max(.79,g.aspect))
 u.sx=u.x*g.aspect
 if(g.aspect<.9&&g.count===3){
  u.y+=u.slot===0?-.09:u.slot===1?.09:.035
 }
}
export function loose(g,x,y,charge=.6,origin=null){
 if(g.done||g.delay>.01||g.quiver<1)return false
 const v=41+clamp(charge)*24
 const a={x:x*g.aspect,y,age:0,v,d:0,old:0,charge,origin}
 g.arrows.push(a);g.delay=.228;g.quiver--;g.shots++
 return true
}
export function forecast(g,a,d){
 const t=d/a.v
 return {x:(a.x+g.drift*t*t*.5/(d*fovTangent))/g.aspect,y:a.y-(g.level===0?0:6.2*t*t)/(d*fovTangent)}
}
// Bridge the camera's off-axis arrow rest to the sight line before the
// nearest possible target. From 11 m onward, draw exactly what hit tests use.
export function flightPoint(g,a,d){
 const q=forecast(g,a,Math.max(.001,d))
 if(!a.origin||d>=11)return q
 const t=clamp(d/11),lead=(1-t)**2
 return {x:q.x+(a.origin.x-q.x)*lead,y:q.y+(a.origin.y-q.y)*lead}
}
export function absorb(g){
 if(g.done||g.cool>0||g.chapter<2)return false
 g.shield=.53;g.cool=1.37;return true
}
export function focus(g){
 if(g.done||g.focus<.5||g.slow>0)return false
 g.focus-=.5;g.slow=1.26;return true
}
function hit(g,u,ratio,parry=false,contact=u){
 let pts=ratio<.24?10:ratio<.49?8:ratio<.72?6:4
 let bonus=1+Math.min(g.combo,7)*.1
 g.points+=Math.round(pts*10*bonus)
 if(pts===10)g.perfect++
 if(!parry)g.focus=Math.min(1,g.focus+(pts>=8?.2:.1))
 g.defeated++;g.remaining--;g.combo++;g.chain=max(g.chain,g.combo)
 const old={x:contact.x,y:contact.y,depth:u.depth,pts,combo:g.combo,parry}
 g.events.push({kind:'hit',...old})
 g.units.splice(g.units.indexOf(u),1)
 if(parry)g.parries++
 if(g.remaining<=0)return end(g,true)
 if(g.remaining>g.units.length){
  if(g.free)g.remaining++
  spawn(g,u.slot,.28)
 }
}
function end(g,won){
 if(g.done)return
 g.done=true;g.won=won;g.events.push({kind:'end'})
}
export function tick(g,dt){
 if(g.done)return
 const delta=g.slow>0?dt*.34:dt
 g.time+=delta
 g.delay=max(0,g.delay-dt);g.slow=max(0,g.slow-delta)
 g.cool=max(0,g.cool-delta);g.shield=max(0,g.shield-delta);g.inv=max(0,g.inv-delta)
 g.focus=min(1,g.focus+delta*.016)
 g.drift=g.wind*(g.chapter>0?.91+.68*sin(g.time*.67):1)
 for(let u of g.units){
  u.fade=max(0,u.fade-delta);updateUnit(g,u)
  if(u.guard&&g.time>=u.attackAt){
   g.strikes.push({id:u.id,x:u.x,y:u.y,depth:u.depth,start:g.time,duration:max(.93,1.55-.021*g.level)})
   u.attackAt=g.time+max(2.97,5.55-g.level*.079)+g.rand()*.81
   g.events.push({kind:'attack'})
  }
 }
 for(let j=g.arrows.length-1;j>=0;j--){
  let a=g.arrows[j];a.age+=delta;a.old=a.d;a.d=a.v*a.age
  let ok=false
  for(let u of g.units){
   if(u.depth>a.d||u.depth<a.old||u.fade>.095)continue
   const d=forecast(g,a,u.depth)
   const ratio=hypot((d.x-u.x)*g.aspect,d.y-u.y)/u.r
   if(ratio<1.08){hit(g,u,ratio,false,d);ok=true;break}
   if(!a.closest||ratio<a.closest.ratio)a.closest={...d,ratio,dx:d.x-u.x,dy:d.y-u.y}
  }
  if(ok||a.d>35){
   g.arrows.splice(j,1)
   if(!ok){g.combo=0;g.events.push({kind:'miss',fall:a.closest})}
  }
  if(g.done)return
 }
 for(let j=g.strikes.length-1;j>=0;j--){
  let a=g.strikes[j],u=g.units.find(v=>v.id===a.id)
  if(!u){g.strikes.splice(j,1);continue}
  if(g.time-a.start<a.duration)continue
  g.strikes.splice(j,1)
  if(g.shield>0){
   hit(g,u,.09,true);g.focus=min(1,g.focus+.45)
   if(g.done)return
  }else if(g.inv<=0){
   g.inv=.63;g.life--;g.combo=0;g.events.push({kind:'hurt'})
   if(!g.life){end(g,false);return}
  }
 }
 if(g.quiver===0&&!g.arrows.length&&!g.free)end(g,false)
}
export function tally(g){
 let hitRate=(g.defeated-g.parries)/Math.max(1,g.shots),stars=g.won?(hitRate>=.75&&(g.perfect>=g.total*.25||g.parries>=3)?3:hitRate>=.53?2:1):0
 return {title:'逐风台 · '+(g.daily?'今日风阵':titles[g.index]||'试弓'),desc:'命中 '+g.defeated+' 次，'+g.perfect+' 次正中靶心。最长连中 '+g.chain+' 次。'+(g.parries?'迎击 '+g.parries+' 次。':''),won:g.won,stars,score:g.points,difficulty:1+g.chapter+(g.n===5?1:0),key:'bow-'+(g.daily?g.seed:g.index)}
}
