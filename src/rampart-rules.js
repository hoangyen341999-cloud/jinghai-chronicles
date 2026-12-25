// Dimensions and timing are in world metres and seconds. No clocks or rendering here.
import {clamp} from './atlas.js'
const {sin,cos,hypot,abs,min,max,floor}=Math
export const lines={
 wall:['剑气长城','九关守夜','烽火守住的地方，就是人间。'],
 sword:['剑阁','万剑守心','藏剑出鞘，所有剑招威力提升四成。'],
 forge:['炉火','以身铸剑','炉心不灭，每秒凝聚 4 点剑意。']
}
export const signs=[
 ['照影','看破幻影，令剑气直指真身'],
 ['听雷','迎击闪避，额外积攒剑意'],
 ['燃烽','在烽台的金圈内停留，凝聚 40 点剑意'],
 ['归一','破尽魔甲后，以万剑斩断命核']
]
export const stages=['天门开','魔潮至','焚星落']
export const warnings={
 star:['陨星','离开脚下血圈'],
 claw:['裂空','避开斜向剑痕'],
 tide:['魔潮','赤浪逼近时闪避'],
 cage:['合围','去双痕之间的空隙'],
 rain:['星坠','移开，再躲一次'],
 thunder:['锁魂雷狱','去双环之间，或闪身破雷'],
 wheel:['轮刃围猎','离开轮心，躲开三刃']
}
export const limit=13.5,edge=4.15
export const hearthX=7.8
export const fitsLine=v=>Object.prototype.hasOwnProperty.call(lines,v)?v:'wall'
export function changeLine(g,line){
 line=fitsLine(line)
 if(g.line===line||g.end)return false
 g.line=line
 return true
}
export function battle(line='wall',clues=0,stage=0){
 const hp=1
 return {line:fitsLine(line),clues:clamp(floor(clues),0,4),stage,phase:0,time:0,boss:1680,total:1680,hp,health:hp,
  x:0,z:2.34,walk:0,lastX:1,lastZ:0,dash:0,evade:0,wound:0,fatal:'',dispersal:0,parries:0,stun:0,
  pulse:0,attacks:0,charge:14,combo:0,slash:0,special:0,critical:0,flash:0,lastDamage:0,kindled:0,perfect:0,
  wave:0,delay:1.52,second:false,hazard:null,hearth:[0,0],dwell:[0,0],beacons:0,broken:false,
  end:'',slain:0,events:[],hits:0}
}
function telegraph(g){
 const moves=[
  ['star','claw','tide','rain'],
  ['thunder','cage','rain','tide','claw'],
  ['wheel','tide','thunder','rain','cage','claw','star']
 ][g.phase]
 const echo=g.second
 const kind=echo?'star':moves[g.wave++%moves.length]
 const side=g.x>0?-1:1,ang=g.wave%2?-1:1
 const forms=[]
 const circle=(x,z,r)=>forms.push({x,z,r})
 const line=(x,z,r,a)=>forms.push({x,z,r,a})
 if(kind==='star'||kind==='rain'){
  circle(g.x,g.z,echo?2.05:2.36+g.phase*.18)
  if(!echo&&g.phase>0)circle(g.x+side*4.92,-g.z*.63,2.57)
  if(!echo&&g.phase===2)circle(g.x+side*9,g.z*.41,2.72)
 }else if(kind==='thunder'){
  circle(g.x,g.z,2.25)
  forms.push({x:g.x,z:g.z,r:6.55,inner:4.84})
 }else if(kind==='wheel'){
  for(let i=0;i<3;i++)line(g.x,g.z,.77,i*Math.PI/3)
 }else if(kind==='claw'){
  for(let i=-1;i<=1;i++)line(g.x+i*6.3,g.z,1.17+.075*g.phase,.48*ang)
 }else if(kind==='cage'){
  line(g.x,g.z,1.05,.85);line(g.x,g.z,1.05,-.85)
 }else forms.push({x:0,z:-5.86,r:.48,a:Math.PI/2})
 const speed=1+.025*clamp(g.stage,0,5)
 const wind=(echo?1.14:kind==='tide'?1.02:kind==='wheel'?1.76:kind==='thunder'?1.68:1.74-.115*g.phase)/speed
 g.hazard={kind,wind,forms,age:0,span:kind==='tide'?1.52:.42,hit:false,parried:false,fired:false,echo,ang}
 g.second=kind==='rain'
 g.events.push('warn')
}
export function danger(f,x,z){
 const dx=x-f.x,dz=z-f.z
 if(f.a!=null)return abs(dx*cos(f.a)+dz*sin(f.a))<=f.r
 const d=hypot(dx,dz)
 return d<=f.r&&d>=(f.inner||0)
}
export function threat(g){
 const h=g.hazard
 if(!h||h.hit)return Infinity
 return h.wind-h.age+(h.kind==='tide'?(g.z+5.86-.48)/7.75:0)
}
function strike(g,power){
 if(g.broken)return
 const d=power*(g.relic?1.35:1)*(1+(g.support||0)*.05)*(g.line==='sword'?1.4:1)*(g.clues>=1?1:.77)*(g.stun?1.44:1)
 g.lastDamage=min(g.boss-1,Math.round(d))
 g.boss=max(1,g.boss-g.lastDamage)
 g.flash=.105
 if(g.boss===1){
  g.hazard=null;g.broken=true;g.charge=100;g.second=false
  g.events.push('heart')
  if(g.clues<4)g.end='need'
  return
 }
 const phase=g.boss<g.total*.34?2:g.boss<g.total*.68?1:0
 if(g.phase!==phase){
  g.phase=phase;g.hazard=null;g.delay=1.02;g.wave=0;g.second=false
  g.events.push('phase')
 }
}
function enemy(g,dt){
 const h=g.hazard
 if(!h){
  g.delay-=dt
  if(g.delay<=0)telegraph(g)
  return
 }
 h.age+=dt
 if(h.kind==='wheel'){
  // The blade seals turn first, then stay still for the last 0.8 s.
  const t=clamp(h.age/(h.wind-.8))
  const angle=h.ang*(t*(2-t)*1.74-.32)
  h.forms.forEach((f,i)=>{f.a=angle+i*Math.PI/3})
 }
 if(h.age<h.wind)return
 if(!h.fired){h.fired=true;g.events.push('strike')}
 if(h.kind==='tide')h.forms[0].z=(h.age-h.wind)*7.75-5.86
 if(!h.hit&&h.forms.some(f=>danger(f,g.x,g.z))){
  h.hit=true
  if(g.dash>0){
   h.parried=true;g.parries++;g.perfect=.88;g.evade=.19
   g.charge=min(100,g.charge+(g.clues>=2?35:12))
   g.stun=1.4;g.events.push('parry')
   strike(g,10)
  }else{
   g.wound=.42;g.hits++;g.fatal=h.kind;g.hp=0;g.end='loss'
   g.events.push('wound')
  }
 }
 if(h===g.hazard&&h.age>=h.wind+h.span){
  g.hazard=null;g.delay=g.second?.23:.84-g.phase*.14
 }
}
function move(g,i,dt){
 let x=i.x||0,z=i.z||0,speed=hypot(x,z)
 if(i.dodge&&!g.evade){
  if(speed>.08){g.lastX=x/speed;g.lastZ=z/speed}
  else{g.lastX=g.x>0?-1:1;g.lastZ=0}
  g.dash=.4;g.evade=1.05;g.events.push('dash')
 }
 g.walk=min(1,speed)
 const k=6.7/max(1,speed)
 const force=18*g.dash/.4
 g.x=clamp(g.x+dt*(g.dash?g.lastX*force:x*k),-limit,limit)
 g.z=clamp(g.z+dt*(g.dash?g.lastZ*force:z*k),-edge,edge)
}
function kindle(g,dt){
 if(g.line==='forge')g.charge=min(100,g.charge+dt*4)
 if(g.clues<3)return
 for(let i=0;i<2;i++){
  g.hearth[i]=max(0,g.hearth[i]-dt)
  const d=hypot(g.x-(i?hearthX:-hearthX),g.z)
  if(d>1.65||g.hearth[i]||g.dash||g.charge>=100){g.dwell[i]=0;continue}
  g.dwell[i]+=dt
  if(g.dwell[i]>=.47){
   g.kindled=1.2;g.charge=min(100,g.charge+40)
   g.hearth[i]=9;g.dwell[i]=0;g.beacons++;g.events.push('kindle')
  }
 }
}
function frame(g,dt,i,walk){
 g.time+=dt
 for(const name of ['wound','perfect','dash','evade','stun','flash','kindled','slash','special','critical'])g[name]=max(0,g[name]-dt)
 if(g.broken){
  if((i.special||i.finish)&&g.clues>=4){
   g.boss=0;g.end='win';g.events.push('seal')
  }
  return
 }
 move(g,i,dt)
 if(walk)return
 // Resolve contact before any attack can erase the warning by changing phase.
 enemy(g,dt)
 if(g.end||g.broken)return
 kindle(g,dt)
 if(i.special&&g.charge===100){
  g.charge=0;g.special=.91;g.events.push('storm')
  strike(g,111)
 }else if(i.attack&&!g.slash&&!g.special&&!g.dash){
  g.combo=g.combo%3+1;g.slash=g.combo===3?.49:.335
  g.attacks++;g.pulse++;g.charge=min(100,g.charge+6)
  g.events.push('cut')
  strike(g,g.combo===3?16:9)
 }
}
export function advance(g,dt,i={},walk=false){
 g.events.length=0
 const n=max(1,Math.ceil(dt*60))
 for(let j=0;j<n&&!g.end;j++){
  const wasBroken=g.broken
  frame(g,dt/n,i,walk)
  if(!wasBroken&&g.broken)break // Resolve the final cut on a separate key press.
 }
 return g.events
}
