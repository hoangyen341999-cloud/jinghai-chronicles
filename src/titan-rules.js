import {clamp} from './atlas.js'
import {drop,ware} from './vault.js'

const {sin,cos,hypot,atan2,abs,exp,max,min,round}=Math
export const ranks=[
 {name:'初探',life:1790,hurt:21,wind:1.63,rest:2.09,tip:'慢招留隙，适合第一次御剑。'},
 {name:'问锋',life:2780,hurt:26,wind:1.31,rest:1.52,tip:'出手更快，第三阵会追击两次。'},
 {name:'天劫',life:4130,hurt:37,wind:1.04,rest:1.08,tip:'破甲窗口短，留闪身应付追击。'}
]
export const phases=['山醒','焚云','天裂']
export const marks=['胫甲','臂铠','心轮','眉心']
export const altitudes=[14,46,64,88]
export const moves={
 wave:['裂地潮','升到十步以上，或迎浪闪身'],
 storm:['落星狱','横移出红圈，或闪身'],
 flare:['焚云横扫','上升或下降十二步，或闪身'],
 beam:['天眼贯虹','离开红线，或闪身']
}
export const signs=[
 ['ground','踏石','全程不离地取胜','ink'],
 ['aerial','摘星','在七十步以上击破眉心','star'],
 ['sniper','百步','百步外击出最后一剑','wind'],
 ['shatter','四印','一战尽破四处护甲','ember'],
 ['flawless','无尘','全程不受伤取胜','seal']
]
export const skyLimit=120,reach=153
const num=(v,cap=999999)=>Number.isSafeInteger(v)?clamp(v,0,cap):0
export function recordOf(state){
 const old=state.modes.titan
 const array=(k,cap)=>ranks.map((_,i)=>num(old?.[k]?.[i],cap))
 return state.modes.titan={
  wins:array('wins'),times:array('times',3600000),losses:array('losses'),
  seals:signs.map((_,i)=>old?.seals?.[i]===true),tier:num(old?.tier,2),
  craft:old?.craft==='wing'?'wing':'sword'
 }
}
export function begin({tier=0,craft='sword',wing,qualified=false,air=false}={}){
 tier=num(tier,2)
 const total=ranks[tier].life,armour=[143,137,178,152].map(v=>round(v*(1+.19*tier)))
 const y=air?77:0
 return {
  tier,wing,qualified:!!qualified,craft:craft==='wing'?'wing':'sword',
  x:0,z:air?103:119,y,yaw:0,vx:0,vy:0,vz:0,dashX:0,dashY:0,dashZ:0,
  target:air?3:0,manual:false,hp:100,chi:0,armour:[...armour],maxArmour:armour,
  total,enemy:total,phase:0,delay:1.96,hazard:null,cast:0,follow:false,
  elapsed:0,done:'',lastHit:'',damage:0,stagger:0,injury:0,blink:0,guard:0,
  dash:0,cooldown:0,hurt:0,swift:0,perfect:0,dodges:0,shotDelay:0,pending:null,
  motion:null,chain:0,hits:0,skill:0,shots:[],serial:0,fall:0,settled:false,
  airborne:air,highest:y,brow:false,lastRange:0,far:0,injuries:0,markHit:0
 }
}
export function autoMark(g){
 return g.y<26?0:g.y<54?1:g.y<73?2:3
}
export function selectMark(g,i){
 g.manual=i!==-1;g.target=g.manual?clamp(i,0,3):autoMark(g)
}
// Renderers pass the current joint positions. The same fallback is used in
// simulations and for the first frame before a scene has updated its matrices.
export function aimedAt(g,i=g.target,anchors){
 if(anchors?.[i])return anchors[i]
 const x=[-12.7,28,0,0][i],z=[13,14,16,14][i]
 return {x:x*cos(g.yaw)+z*sin(g.yaw),y:altitudes[i],z:z*cos(g.yaw)-x*sin(g.yaw)}
}
export function distance(g,q){
 return hypot(q.x-g.x,q.y-g.y-1,q.z-g.z)
}
export function bonus(g,i,range){
 const high=g.y>=70&&i===3,mid=g.y>=44&&i===2
 return (high?1.48:mid?1.24:1)*(range<=46?1.24:1)
}
const angle=(a,b)=>atan2(sin(a-b),cos(a-b))
function move(g,dt,input,events){
 const mx=clamp(input.x||0,-1,1),mz=clamp(input.z||0,-1,1),my=clamp(input.y||0,-1,1)
 const k=1/max(1,hypot(mx,mz)),a=input.bearing??atan2(g.x,g.z)
 const x=(mx*cos(a)+mz*sin(a))*k,z=(mz*cos(a)-mx*sin(a))*k
 const grounded=g.y===0,wing=g.craft==='wing',flight=!grounded||my>0
 const speed=flight?wing?(g.wing?.speed||11.5)*1.85:24.5:8.05
 const lift=wing?(g.wing?.lift||9.8)*2.22:25.3
 const rate=1-exp(-dt*(flight?wing?(g.wing?.control||9):11:16))
 if(input.dodge&&!g.cooldown){
  const side=mx<0?-1:1,vert=my<0&&grounded?0:my
  const len=hypot(x,vert,z)
  g.dashX=len?x/len:side*cos(a);g.dashZ=len?z/len:-side*sin(a);g.dashY=len?vert/len:0
  g.dash=.32;g.guard=max(g.guard,.38);g.cooldown=1.18;g.dodges++
  g.motion={action:'dodge',side,duration:.44,age:0}
  events.push({type:'dodge'})
 }
 if(g.dash>0){
  const v=37+36*g.dash/.32
  g.vx=g.dashX*v;g.vy=g.dashY*v;g.vz=g.dashZ*v
 }else{
  g.vx+=(x*speed-g.vx)*rate;g.vz+=(z*speed-g.vz)*rate
  g.vy+=(my*lift-g.vy)*rate
 }
 g.x+=g.vx*dt;g.z+=g.vz*dt
 const r=hypot(g.x,g.z),low=35+8*clamp((g.y-22)/13)*clamp((72-g.y)/13)
 const correct=clamp(r,low,149)/(r||1)
 g.x*=correct;g.z*=correct
 g.y=clamp(g.y+g.vy*dt,0,skyLimit)
 if(g.y===0||g.y===skyLimit)g.vy=0
 if(grounded&&g.y>0){
  g.airborne=true
  events.push({type:'takeoff'})
  if(!g.dash)g.motion={action:'takeoff',side:1,age:0,duration:.39}
 }else if(!grounded&&g.y===0){
  events.push({type:'land'})
  if(!g.dash)g.motion={action:'land',side:1,age:0,duration:.33}
 }
 g.highest=max(g.highest,g.y)
 if(!g.manual)g.target=autoMark(g)
 const speedLimit=g.stagger?.37:1.25
 const delta=angle(atan2(g.x,g.z),g.yaw)*(1-exp(-dt*(g.stagger?1:4.4)))
 g.yaw+=clamp(delta,-speedLimit*dt,speedLimit*dt)
}

function cast(g,events){
 const rank=ranks[g.tier],indexed=g.cast++,flying=g.y>=11
 const patterns=[
  ['wave','storm','beam','wave','storm'],
  ['storm','beam','wave','flare'],
  ['beam','storm','flare','wave']
 ]
 const pattern=patterns[g.phase]
 const second=g.follow
 let kind=second?'storm':pattern[indexed%pattern.length]
 if(flying&&kind==='wave')kind='flare'
 if(!flying&&kind==='flare')kind='wave'
 let wind=(rank.wind-g.phase*.089)*(second?.84:1)
 const r=hypot(g.x,g.z)
 if(kind==='wave')wind=max(.84,wind*(.66+r/225))
 const h=g.hazard={kind,wind,x:g.x,y:g.y+1,z:g.z,r,age:0,second,locked:false,fired:false,resolved:false,
  width:kind==='flare'?10:kind==='beam'?5.7:kind==='wave'?10:7.5,origin:{x:0,y:84,z:0}}
 g.follow=!second&&g.phase===2&&g.tier>0&&indexed%3===1
 events.push({type:'warn',kind})
}
export function waveRadius(h){return 7+(h.r-7)*h.age/h.wind}
export function untilHit(g,h=g.hazard){
 if(!h)return 0
 return h.kind==='wave'?h.wind*(hypot(g.x,g.z)-7)/(h.r-7)-h.age:h.wind-h.age
}
export function unsafe(g,h){
 if(h.kind==='wave')return g.y<h.width
 if(h.kind==='flare')return abs(g.y+1-h.y)<h.width
 if(h.kind==='storm')return hypot(g.x-h.x,g.z-h.z)<h.width
 const o=h.origin,x=h.x-o.x,y=h.y-o.y,z=h.z-o.z
 const a=g.x-o.x,b=g.y+1-o.y,c=g.z-o.z
 const t=max(0,(a*x+b*y+c*z)/(x*x+y*y+z*z||1))
 return hypot(a-x*t,b-y*t,c-z*t)<h.width
}
function hazard(g,dt,events,anchors){
 const h=g.hazard
 if(!h){
  g.delay-=dt
  if(g.delay<=0&&!g.stagger)cast(g,events)
  return
 }
 h.age+=dt
 if(h.kind==='beam'&&!h.locked){
  const eye=aimedAt(g,3,anchors)
  h.origin={x:eye.x,y:eye.y,z:eye.z}
  if(h.age>=h.wind*.17)h.locked=true
 }
 const ready=untilHit(g,h)<=0
 if(!h.fired&&(ready||h.age>=h.wind)){
  h.fired=true
  events.push({type:'fire',kind:h.kind})
 }
 if(ready&&!h.resolved){
  h.resolved=true;h.resolvedAt=h.age
  const rolled=g.guard>0&&g.dash>0
  if(rolled||g.guard||g.hurt||!unsafe(g,h)){
   if(rolled){
    g.perfect++;g.swift=.6;g.chi=min(100,g.chi+31)
    events.push({type:'perfect'})
   }else if(!g.guard&&!g.hurt){
    g.chi=min(100,g.chi+7)
    events.push({type:'avoid'})
   }
  }else{
   g.damage=round(ranks[g.tier].hurt*(1+g.phase*.072)*(g.y>=70?1.18:1))
   g.hp=max(0,g.hp-g.damage);g.injuries++;g.injury=.46;g.hurt=.62;g.lastHit=h.kind
   g.motion={action:'guard',side:1,duration:.34,age:0}
   events.push({type:'hurt',amount:g.damage})
   if(!g.hp)g.done='loss'
  }
 }
 if(h.resolved&&h.age-h.resolvedAt>(g.follow?.21:.42)){
  g.hazard=null
  g.delay=g.follow?.07:ranks[g.tier].rest*(1-.134*g.phase)
 }
}

function launch(g,anchors,events,burst,heavy,number=0){
 const target=g.target,distanceTo=distance(g,aimedAt(g,target,anchors))
 if(distanceTo>reach){g.far=.83;return}
 const shot={
  id:++g.serial,target,x:g.x,y:g.y+1.05,z:g.z,age:0,range:distanceTo,burst,heavy,number,
  duration:clamp(distanceTo/(burst?194:164),.18,1)+number*.035,
  factor:bonus(g,target,distanceTo),high:g.y>=70,side:burst?(number%2?1:-1):g.chain%2?-1:1
 }
 g.shots.push(shot)
 if(!burst||!number)events.push({type:burst?'burst':'release',shot})
}
function strike(g,s,events){
 const i=s.target
 const open=!g.armour[i]
 const power=(s.burst?19:s.heavy?32:19)*(g.qualified?1.07:1)
 let damage=round(power*s.factor*(open?1.13:.91)*(g.stagger?1.41:1))
 let broken=false
 if(!open){
  g.armour[i]=max(0,g.armour[i]-round(power*(s.heavy?1.25:1)))
  if(!g.armour[i]){
   broken=true;g.stagger=g.tier===2?.93:1.26
   g.chi=min(100,g.chi+23);damage+=round(g.total*.041)
   if(i===3&&s.high)g.brow=true
   // An interrupted wind-up is cancelled. An already released shockwave
   // or beam still reaches its original destination.
   if(g.hazard&&!g.hazard.fired&&!g.hazard.second){g.hazard=null;g.delay=.58;g.follow=false}
   events.push({type:'break',target:i})
  }
 }
 g.enemy=max(0,g.enemy-damage);g.blink=broken?1:.55;g.hits++;g.markHit=i
 if(!s.burst)g.chi=min(100,g.chi+(s.heavy?9:5))
 g.lastRange=s.range
 events.push({type:'hit',target:i,amount:damage,heavy:broken||s.heavy||s.burst,broken,burst:s.burst})
 const phase=g.enemy<=g.total*.32?2:g.enemy<=g.total*.68?1:0
 if(phase!==g.phase){g.phase=phase;events.push({type:'phase',phase})}
 if(!g.enemy){g.done='win';g.hazard=null}
}
function attack(g,dt,input,anchors,events){
 if(input.special&&g.chi===100&&!g.skill){
  if(distance(g,aimedAt(g,g.target,anchors))>reach){g.far=.91;return}
  g.chi=0;g.guard=max(g.guard,.68);g.skill=.87;g.hp=min(100,g.hp+12)
  g.motion={action:'thrust',side:1,duration:.64,age:0}
  for(let i=0;i<9;i++)launch(g,anchors,events,true,true,i)
 }
 if(g.pending){
  g.pending.time-=dt
  if(g.pending.time<=0){
   launch(g,anchors,events,false,g.pending.heavy)
   g.pending=null
  }
 }
 if(input.attack&&!g.dash&&!g.shotDelay&&g.skill<.38&&!g.pending){
  g.chain=(g.chain+1)%3
  const heavy=g.chain===0
  g.shotDelay=heavy?.41:.32
  g.motion={action:heavy?'thrust':'slash',side:g.chain===2?-1:1,age:0,duration:g.shotDelay}
  g.pending={heavy,time:g.shotDelay*.42}
 }
 for(let j=g.shots.length-1;j>=0;j--){
  const s=g.shots[j]
  s.age+=dt
  if(s.age>=s.duration){
   g.shots.splice(j,1);strike(g,s,events)
   if(g.done)return
  }
 }
}
// Integrate input and collision in short steps, including on a missed frame.
// Single presses are consumed once, holds persist until explicitly released.
export function advance(g,dt,input={},anchors){
 const events=[]
 let left=clamp(Number.isFinite(dt)?dt:0,0,.21)
 while(left>1e-8&&!g.done){
  const step=min(left,1/90);left-=step
  g.elapsed+=step
  for(const key of ['stagger','injury','guard','dash','cooldown','hurt','swift','shotDelay','skill','far'])g[key]=max(0,g[key]-step)
  g.blink=max(0,g.blink-4.3*step)
  if(g.motion){g.motion.age+=step;if(g.motion.age>g.motion.duration)g.motion=null}
  move(g,step,input,events)
  attack(g,step,input,anchors,events)
  if(!g.done)hazard(g,step,events,anchors)
  if(input.dodge||input.special)input={...input,dodge:false,special:false}
 }
 return events
}
export function settle(g,state,record){
 if(!g.done||g.settled)return null
 g.settled=true
 const i=g.tier
 if(g.done==='loss'){
  record.losses[i]=min(999999,record.losses[i]+1);return null
 }
 const ms=max(1,round(g.elapsed*1e3)),first=!record.wins[i],best=!record.times[i]||ms<record.times[i]
 record.wins[i]=min(999999,record.wins[i]+1)
 if(best)record.times[i]=ms
 const gifts=[],earned=[]
 function grant(k,n){
  const added=drop(state,k,n,'镇岳天隙 · '+ranks[i].name)
  if(added)gifts.push([ware(k)?.name||'贝钱',added])
 }
 grant('coin',4+i*4+(first?9:0))
 if(first)grant(['wind','pearl','seal'][i],1)
 if(i>0)grant('ember',i)
 const achievements=[!g.airborne,g.brow,g.lastRange>=100,g.armour.every(v=>v===0),g.injuries===0]
 for(const [j,yes] of achievements.entries()){
  if(yes&&!record.seals[j]){
   const [,name,,item]=signs[j]
   record.seals[j]=true;earned.push(name);grant(item,1)
  }
 }
 return g.loot={first,best,ms,gifts,earned}
}
