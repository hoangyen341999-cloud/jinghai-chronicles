import {clamp} from './atlas.js'
import {relics,keepers,ranks,value,reward,monsterLevel} from './abyss-vault.js'
import {found} from './memory.js'

const {min,max,hypot,abs,cos,sin}=Math
const number=v=>Number.isSafeInteger(v)&&v>0?v:0
export const ambushes={
 star:['坠星','离开火圈'],
 claw:['裂地','侧移至缝隙'],
 sun:['焚轮','焰环靠近时闪避'],
 cross:['天罗','避开交叉火线'],
 ward:['移星','进入青色结界 · 闪避无效'],
 spring:['霜潮','留在青色暖泉里'],
 ice:['冰轮','冰环向内收，踏风穿过'],
 wheel:['风雷阵','等雷线停转再闪避'],
 bolt:['惊雷','移开，留心第二击'],
 echo:['回雷','离开脚下雷光'],
 moon:['蚀梦','跟随青色月光'],
 shadow:['残影','立刻离开刚才的月光'],
 fan:['千刃','穿过扇形刃隙']
}
export const stages=['苏醒','裂甲','天火']
export function recordOf(state){
 const old=state.modes.abyss
 return state.modes.abyss={
  embers:number(old?.embers),wins:number(old?.wins),best:number(old?.best),
  perfect:number(old?.perfect),runs:number(old?.runs),hard:number(old?.hard),...relics(old)
 }
}
export const rank=record=>min(6,1+Math.floor(record.embers/6))
export function begin(record,mode='normal',boss=0){
 if(!Number.isInteger(boss)||!keepers[boss])boss=0
 const tier=Math.max(0,ranks.findIndex(q=>q.id===mode)),m=ranks[tier]
 const lv=rank(record),health=m.hp+6*(lv-1)+value(record,1),total=Math.round(m.body*(1+boss*.095))
 return {
  mode:m.id,boss,tier,level:monsterLevel(boss,tier),lv,health,
  sword:1+value(record,0)/100,bonus:value(record,2),heal:value(record,3),hurt:m.hit+boss*2,
  stagger:0,cracks:0,chain:'',fallen:0,lastHit:'',damage:0,impact:0,
  hp:health,total,enemy:total,elapsed:0,phase:0,done:'',settled:false,
  x:0,z:2.5,dx:1,dz:0,stride:0,guard:0,injury:0,dash:0,reload:0,perfect:0,
  chi:20,power:0,flash:0,combo:0,cut:0,serial:0,cast:0,windows:0,
  delay:1.6,hazard:null,hits:0,parries:0,events:[],tempo:m.speed
 }
}
export function settle(g,state,record,rng){
 if(g.settled||!g.done)return
 g.settled=true
 const win=g.done==='win'
 const gain=win?ranks[g.tier].gain:Math.floor(5*(1-g.enemy/g.total))
 record.runs++;record.embers+=gain;record.perfect+=g.parries
 if(win){
  record.wins++
  if(g.tier>=2)record.hard++
  const ms=Math.round(g.elapsed*1000)
  if(g.mode==='normal'&&!g.boss&&(!record.best||ms<record.best))record.best=ms
  g.loot=reward(g,record,rng)
  const k=keepers[g.boss]
  found(state,['abyss/ember','abyss/frost','abyss/thunder','abyss/moon'][g.boss],k.name+'之心',k.end+' 获得「'+k.gem+'」。')
  if(record.defeats.every(Boolean))found(state,'abyss/all','二十境归心','在五重试炼中解开了四位守将的封印。')
 }
 return gain
}

const scripts=[
 [['star','claw','sun'],['claw','sun','star','cross'],['sun','cross','star','claw']],
 [['spring','ice','claw'],['ice','cross','spring','ice'],['spring','claw','ice','cross']],
 [['wheel','bolt','cross'],['bolt','wheel','fan','bolt'],['wheel','bolt','sun','fan']],
 [['moon','fan','cross'],['fan','moon','ice','wheel'],['moon','wheel','bolt','ice','fan']]
]
export const stageNames=[stages,['初霜','封海','冰崩'],['惊蛰','雷鸣','万钧'],['弦月','望月','月食']]
function warn(g){
 const order=scripts[g.boss][g.phase]
 const follow=g.chain
 let kind=follow||order[g.windows++%order.length]
 g.chain=''
 if(!follow&&g.tier>2){
  if(g.windows%(g.tier===4?3:4)===2)kind='ward'
  else if(g.windows%5===0)kind=['fan','wheel','moon','spring'][g.boss]
 }
 const shapes=[]
 const star=(x,z,r)=>shapes.push({type:'circle',x,z,r})
 const strip=(x,z,a,r)=>shapes.push({type:'line',x,z,a,r})
 if(kind==='star'){
  star(g.x,g.z,2.08+g.phase*.24)
  if(g.phase){
   star(g.x>0?-3:3,g.z>0?-1.8:1.8,2.14)
   if(g.phase===2)star(g.x>0?-3:3,g.z>0?1.8:-1.8,2.14)
  }
 }else if(kind==='claw'){
  const a=(g.windows%2?-.22:.22),w=1+g.phase*.1
  for(const i of [-1,0,1])strip(g.x+i*4,0,a,w)
 }else if(kind==='cross'){
  for(const i of [-1,1])strip(g.x,g.z,.82*i,.87)
 }else if(kind==='ward'){
  // The sanctuary always changes sides. Even at maximum tempo the farthest
  // possible starts have time to reach its edge walking at normal speed.
  const x=g.x>.3?-3.45:3.45,z=g.z>0?-.95:.95
  shapes.push({type:'haven',x,z,r:g.tier===4?1.66:2.06})
 }else if(kind==='spring'||kind==='moon'){
  const sign=g.windows%2?1:-1
  const x=clamp(g.x,-2,2)*.45-sign,z=clamp(g.z,-2,2)*.54
  shapes.push({type:'haven',x,z,r:2.4-g.tier*.16,x0:x,z0:z,sign})
  if(kind==='moon')g.chain='shadow'
 }else if(kind==='wheel'){
  const a=g.windows*.72
  for(const i of [-1,1])strip(g.x*.32,g.z*.32,a+i*.78,.85+.055*g.tier)
  for(const s of shapes)s.a0=s.a
 }else if(kind==='fan'){
  for(const i of [-1,0,1])strip(0,-4,.46*i+g.x*.06,.61+g.phase*.06)
 }else if(['bolt','echo','shadow'].includes(kind)){
  if(kind==='shadow'&&g.lastMoon)star(g.lastMoon.x,g.lastMoon.z,2.66)
  else star(g.x,g.z,kind==='bolt'?2.47:2.04)
  if(kind==='bolt'||(kind==='shadow'&&g.tier===4))g.chain='echo'
 }else if(kind==='ice')shapes.push({type:'ring',x:0,z:0,r:7.7})
 else shapes.push({type:'ring',x:0,z:-6,r:0})
 let wind=(kind==='sun'?1.12:1.53)-g.phase*.14
 if(['spring','moon','wheel'].includes(kind))wind+=.54
 if(kind==='ward')wind=g.tempo*(g.tier===4?1.87:2.24)
 if(follow)wind=kind==='shadow'?1.08:.93
 g.hazard={kind,shapes,wind,age:0,fired:false,span:kind==='sun'?1.68:kind==='ice'?1.34:.31,resolved:false}
 g.events.push('warn')
}
export function danger(q,x,z){
 const dx=x-q.x,dz=z-q.z
 if(q.type==='haven')return hypot(dx,dz)>q.r
 if(q.type==='line')return abs(dx*cos(q.a)-dz*sin(q.a))<=q.r
 if(q.type==='ring')return abs(hypot(dx,dz)-q.r)<.44
 return hypot(dx,dz)<=q.r
}
function strike(g,d){
 if(g.tier===4&&g.z>=-1.8&&!g.stagger&&!g.power)d*=.74
 if(g.stagger)d*=1.65
 g.damage=Math.round(min(g.enemy,d));g.impact=.42
 g.enemy=max(0,g.enemy-d)
 g.flash=.115
 if(g.enemy===0){g.done='win';g.hazard=null;return}
 const phase=g.enemy<g.total*.33?2:g.enemy<g.total*.68?1:0
 if(phase>g.phase){
  g.phase=phase;g.windows=0;g.hazard=null;g.chain='';g.delay=1.38;g.events.push('phase')
 }
}
function contact(g,h){
 if(h.resolved||!h.shapes.some(q=>danger(q,g.x,g.z)))return
 h.resolved=true
 if(g.dash>0&&h.kind!=='ward'){
  g.parries++;g.chi=min(100,g.chi+33);g.perfect=.8;g.reload=.18
  g.events.push('parry')
  g.hp=min(g.health,g.hp+g.heal)
  if((g.tier>=2||g.boss)&&++g.cracks>=3){
   g.cracks=0;g.stagger=3.2;g.events.push('break')
   g.hazard=null;g.chain='';g.delay=3.2*g.tempo
  }
 }else if(!g.guard||h.kind==='ward'){
  g.lastHit=h.kind
  g.hp=max(0,g.hp-g.hurt)
  g.guard=.82;g.injury=.39;g.hits++;g.events.push('hit')
  if(!g.hp)g.done='loss'
 }
}
function one(g,dt,input){
 g.elapsed+=dt
 for(const name of ['cut','power','flash','reload','dash','injury','guard','perfect','stagger','impact'])g[name]=max(0,g[name]-dt)
 const u=input.x||0,v=input.z||0,d=hypot(u,v)
 if(input.dodge&&!g.reload){
  if(d>.08){g.dx=u/d;g.dz=v/d}
  else {g.dx=g.x>0?-1:1;g.dz=0}
  g.dash=.37;g.reload=1.02;g.events.push('dodge')
 }
 const k=d>.04?min(d,1)/d:0
 g.stride=k*d
 g.x+=(g.dash?g.dx*12.4*g.dash/.37:u*k*5.9)*dt
 g.z+=(g.dash?g.dz*12.4*g.dash/.37:v*k*5.9)*dt
 const boundary=max(1,hypot(g.x/6.15,g.z/4.35))
 g.x/=boundary;g.z/=boundary
 if(input.special&&g.chi>=100){
  g.chi=0;g.hp=min(g.health,g.hp+16);g.power=.81;g.guard=1.03
  g.events.push('burst');strike(g,66+4*g.lv)
 }else if(input.attack&&!g.cut&&!g.power&&!g.dash){
  g.combo=(g.combo%3)+1
  g.serial++;g.cut=g.combo===3?.52:.36
  g.chi=min(100,g.chi+4+g.bonus)
  g.events.push('slash')
  strike(g,(g.combo===3?14:8)*g.sword*(1+(g.lv-1)*.06)*(g.z<-1.8?1.3:1))
 }
 if(g.done)return
 const h=g.hazard
 if(!h){
  g.delay-=dt*g.tempo
  if(g.delay<=0)warn(g)
 }else{
  h.age+=dt*g.tempo
  const spin=clamp(h.age/h.wind/.78)
  if(h.kind==='wheel')for(const s of h.shapes)s.a=s.a0+spin*1.48
  if(h.kind==='moon'){
   const p=h.shapes[0]
   p.x=p.x0+2.25*p.sign*spin;p.z=p.z0+1.13*sin(spin*3.14)
   g.lastMoon={x:p.x,z:p.z}
  }
  if(h.age>=h.wind){
   if(!h.fired){h.fired=true;g.events.push('fire')}
   if(h.kind==='sun')h.shapes[0].r=(h.age-h.wind)*7.72
   if(h.kind==='ice')h.shapes[0].r=max(0,7.7-(h.age-h.wind)*6.05)
   contact(g,h)
   if(h.kind==='ward'&&!h.resolved){
    h.resolved=true;g.chi=min(100,g.chi+28)
    g.events.push('shelter')
   }
   if(h===g.hazard&&h.age>h.wind+h.span){g.hazard=null;g.delay=g.chain?.12:1.06-g.phase*.19-(g.tier>=3?.14:0)}
  }
 }
}
export function advance(g,dt,input={}){
 g.events.length=0
 const n=max(1,Math.ceil(dt*60))
 for(let i=0;i<n&&!g.done;i++)one(g,dt/n,input)
 return g.events
}
