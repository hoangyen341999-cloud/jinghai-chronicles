// Fixed-step, metre / second simulation. Both sides face along their own
// negative Z. Attacks lock direction on commitment, so sidesteps can miss.
import {drop,ware} from './vault.js'
export const schools=[
 {name:'入门',title:'四式拆招',hp:100,pace:1.13,hit:0},
 {name:'榆木',title:'初试锋芒',hp:104,pace:1,hit:11,item:'wind'},
 {name:'赤铜',title:'见招拆招',hp:146,pace:.82,hit:14,item:'ember'},
 {name:'玄青',title:'破阵夺魁',hp:186,pace:.70,hit:17,item:'seal'}
]
export const moveName={punch:'直拳',kick:'横踢',hammer:'撞钟',guard:'格挡',dodge:'闪身'}
const {min,max,hypot,exp,abs,round}=Math
const clamp=(v,a=0,b=1)=>min(b,max(a,v))
const ease=v=>(v=clamp(v),v*v*(3-2*v))
const num=(n,limit=999999)=>Number.isSafeInteger(n)?clamp(n,0,limit):0
const step=1/120
const direction=(a,b)=>{
 const x=b.x-a.x,z=b.z-a.z,r=hypot(x,z)||1
 return {x:x/r,z:z/r,r}
}
function actor(ai,hp){
 return {ai,x:ai?.592:-.592,z:0,fx:ai?-1:1,fz:0,hp,max:hp,act:null,posture:0,guard:false,guardTime:0,stun:0,
  walk:0,stride:0,turn:ai?1:-1,kx:0,kz:0,pitch:0,angular:0,roll:0,spin:0,flash:0,guardLock:0}
}
export function bout(level=0){
 const spec=schools[num(level,3)]
 const hero=actor(false,100),bot=actor(true,spec.hp)
 return {level:num(level,3),spec,hero,bot,time:0,bank:0,freeze:0,events:[],reaction:0,attackDelay:1.15,pattern:0,step:0,
  input:{x:0,z:0,guard:false},queue:null,evadeWait:0,combo:0,flow:0,best:0,total:0,defends:0,counters:0,
  previous:'',lastMove:'',repeat:0,protect:0,armor:0,alert:'',alertTime:0,final:'',settled:false}
}
export function issue(g,key){
 if(g.final||!['punch','kick','dodge'].includes(key))return false
 // A single short pre-input is accepted, including during contact freeze.
 const a=g.hero.act
 if(a&&a.t<a.duration*.26&&!a.hit)return false
 g.queue={key,ttl:.245}
 return true
}
function note(g,label,time=.52){
 g.alert=label;g.alertTime=time
}
function event(g,type,who,detail={}){
 g.events.push({type,ai:who.ai,x:who.x,z:who.z,...detail})
}
function begin(g,who,other,key){
 const ai=who.ai,dir=direction(who,other),kick=key==='kick',heavy=key==='hammer',evade=key==='dodge'
 const counter=!ai&&!evade&&g.reaction>0
 const rhythm=!ai&&!evade&&g.flow>0&&g.previous!==key
 const finish=rhythm&&g.combo>=2
 const windup=ai?(heavy?1.03:kick?.78:.64)*g.spec.pace:evade?.2:(kick?.265:.164)*(counter?.84:1)
 const recovery=ai?(heavy?.7:kick?.56:.44):(evade?.218:kick?.32:.211)+(finish?.12:0)
 const range=ai?(kick?1.105:1.065):kick?1.087:.99
 const drive=clamp(dir.r-(range-.064),0,ai?.34:counter?.52:rhythm?.45:kick?.34:.259)
 const lateral=g.input.z||((who.z>=0)?-1:1)
 const len=hypot(g.input.x,lateral)||1
 const act=who.act={key,t:0,windup,recovery,duration:windup+recovery,hit:false,side:who.turn,phase:0,finish,counter,rhythm,range,
  dx:evade?.23*g.input.x/len:dir.x*drive,dz:evade?.725*lateral/len:dir.z*drive,fx:dir.x,fz:dir.z,shift:0}
 who.turn*=-1;who.guard=false;who.fx=dir.x;who.fz=dir.z
 if(!ai){
  if(evade)g.evadeWait=.59
  else if(counter)g.reaction=0
 }
 event(g,ai?'wind':'swing',who,{key})
 return act
}
function shock(who,act,strength,side){
 // Impulse to the centre of mass and off-axis torque around the waist.
 who.kx+=act.fx*strength;who.kz+=act.fz*strength
 who.angular+=strength*2.27;who.spin+=side*strength*1.12;who.flash=.144
}
function defend(g,kind,act){
 g.reaction=g.level?.76:1.75;g.defends++
 g.bot.stun=max(g.bot.stun,.24);g.attackDelay=max(g.attackDelay,.38)
 if(!g.level&&g.step===2)g.step=3
 const guarded=kind==='block'
 note(g,guarded?'架住 · 可反击':'闪过 · 可反击',.71)
 event(g,kind,g.hero,{key:act.key,side:act.side,force:guarded?.66:.35})
 if(guarded){
  shock(g.hero,act,.68,act.side)
  g.bot.angular+=2.35
 }
}
function contact(g,actor,other){
 const a=actor.act,key=a.key,kick=key==='kick',heavy=key==='hammer',ai=actor.ai
 a.hit=true
 const x=other.x-actor.x,z=other.z-actor.z
 const front=a.fx*x+a.fz*z,side=a.fx*z-a.fz*x
 const evade=other.act?.key==='dodge'&&other.act.phase>.06&&other.act.phase<.8
 const out=front>a.range+.041||front<.26||abs(side)>(kick?.556:heavy?.318:.286)
 if(out||evade){
  if(ai&&front<a.range+.38&&abs(side)<1.3&&(!other.act||evade||other.act.key==='dodge'))defend(g,'evade',a)
  else if(!ai)note(g,front>a.range?'再近一步':'擦身而过',.41)
  return
 }
 if(ai&&other.guard&&!heavy){
  defend(g,'block',a)
  g.freeze=.05;return
 }
 if(!ai){
  // Repetition is read at higher levels. Mixing strikes opens the guard.
  g.repeat=key===g.lastMove?g.repeat+1:1;g.lastMove=key
  if(!a.counter&&!a.finish&&g.level>=2&&g.repeat>=3){
   g.protect=.28;g.attackDelay=min(g.attackDelay,.08)
   event(g,'block',other,{key,side:a.side,force:.61})
   shock(other,a,.55,a.side);g.freeze=.054;g.flow=0;g.combo=0
   note(g,'被看破 · 换招',.6)
   return
  }
 }
 let damage,force
 if(ai){
  damage=g.spec.hit+(g.level?(heavy?9:kick?4:0):0)
  force=heavy?3.55:kick?2.46:1.65
  g.flow=0;g.combo=0;g.reaction=0
  if(g.level)note(g,heavy?'撞钟破防':'受击',.45)
  else note(g,'再试一次',.55)
 }else{
  if(g.level===0&&g.step===0&&key==='punch')g.step=1
  else if(g.level===0&&g.step===1&&key==='kick'){g.step=2;g.attackDelay=.88}
  else if(g.level===0&&g.step===3&&a.counter)g.step=4
  g.combo=a.rhythm?g.combo+1:1;g.best=max(g.best,g.combo);g.total++;g.previous=key
  g.flow=a.finish?0:.888
  if(a.counter)g.counters++
  damage=(kick?13:9)+(a.rhythm?4:0)+(a.finish?11:0)+(a.counter?11:0)
  force=(kick?1.9:1.24)+(a.finish?2.1:0)+(a.counter?1.36:0)
  if(a.finish||a.counter)actor.hp=min(actor.max,actor.hp+(a.counter?5:4))
  note(g,(a.finish?'破甲':a.counter?'反击':a.rhythm?'连招':moveName[key])+'  −'+damage,a.finish||a.counter?.66:.36)
 }
 if(g.level)other.hp=max(0,other.hp-damage)
 const armor=!ai&&!a.finish&&!a.counter&&other.act&&(other.act.key==='hammer'||(g.level>=2&&g.armor>0))&&!other.act.hit
 if(!armor){
  if(!ai){
   if(other.act&&!other.act.hit)g.armor=1.75
   g.attackDelay=min(g.attackDelay,.32)
  }
  other.act=null;other.stun=ai?(heavy?.34:.22):a.finish||a.counter?.45:kick?.219:.148
  other.guard=false
 }else{
  force*=.38;note(g,'甲硬 · 快闪',.35)
 }
 shock(other,a,force,a.side)
 g.freeze=heavy||a.finish||a.counter?.099:kick?.063:.045
 event(g,'hit',other,{key,side:a.side,force,damage,finish:a.finish,counter:a.counter,fx:a.fx,fz:a.fz})
 if(!other.hp||g.step===4){
  g.final=ai?'loss':'win'
  g.queue=null
  if(g.level){other.stun=2;other.angular+=2.4}
  event(g,'end',other)
 }
}
function brain(g,dt){
 const h=g.hero,b=g.bot,dir=direction(b,h)
 if(!g.level&&g.step<2)return
 g.attackDelay=max(0,g.attackDelay-dt)
 if(b.stun||b.act||g.protect>0)return
 if(!g.attackDelay&&dir.r<1.31){
  const patterns=[['punch'],['punch','kick','punch'],['kick','punch','hammer','punch'],['punch','hammer','kick','punch','kick','hammer']]
  const plan=patterns[g.level]
  begin(g,b,h,plan[g.pattern++%plan.length])
  g.attackDelay=[1.4,1.11,.76,.56][g.level]
 }else{
  const run=dir.r>1.043?min(.95+.21*g.level,(dir.r-1.043)*8):0
  const stepAside=g.level===3&&g.attackDelay>.22&&g.pattern%2?.62*(b.z>.3?-1:1):0
  walk(b,dir.x*run,dir.z*run+stepAside,dt)
 }
}
function walk(who,x,z,dt){
 who.x+=x*dt;who.z+=z*dt
 const speed=hypot(x,z)
 who.walk=speed;who.stride+=speed*dt
}
function player(g,dt){
 const h=g.hero,ai=h.act,q=g.queue
 if(q&&(q.ttl-=dt)<=0)g.queue=null
 if(h.stun)return
 if(g.queue){
  const key=q.key,evade=key==='dodge'
  const canChain=ai?.hit&&!ai.finish&&ai.phase>.69&&ai.key!==key
  const release=ai&&ai.key==='dodge'&&g.reaction&&ai.phase>.61
  if((!ai||canChain||release)&&(!evade||!g.evadeWait)){
   begin(g,h,g.bot,key);g.queue=null
  }
 }
 if(h.act)return
 h.guard=!!g.input.guard
 h.guardTime=h.guard?h.guardTime+dt:0
 const {x,z}=g.input,speed=(h.guard?.72:1.87)/max(hypot(x,z),1)
 walk(h,x*speed,z*speed,dt)
}
function move(who,other,dt){
 const a=who.act
 if(!a){
  const dir=direction(who,other)
  who.fx=dir.x;who.fz=dir.z;return
 }
 a.t+=dt
 const phase=a.phase=clamp(a.t<a.windup?.5*a.t/a.windup:.5+.5*(a.t-a.windup)/a.recovery)
 const amount=ease(a.key==='dodge'?phase/.83:(phase-.149)/.35)
 who.x+=a.dx*(amount-a.shift);who.z+=a.dz*(amount-a.shift);a.shift=amount
 if(a.t>=a.duration)who.act=null
}
function decay(who,dt){
 who.stun=max(0,who.stun-dt);who.flash=max(0,who.flash-dt)
 who.walk=0
 who.x+=who.kx*dt;who.z+=who.kz*dt
 who.kx*=exp(-7.8*dt);who.kz*=exp(-7.8*dt)
 who.angular-=(194*who.pitch+15.4*who.angular)*dt;who.pitch+=who.angular*dt
 who.spin-=(228*who.roll+17.3*who.spin)*dt;who.roll+=who.spin*dt
}
function separate(h,b){
 const constrain=q=>{
  const x=clamp(q.x,-2.77,2.77),z=clamp(q.z,-1.35,1.35)
  if(x!==q.x)q.kx*=-.26
  if(z!==q.z)q.kz*=-.26
  q.x=x;q.z=z
 }
 constrain(h);constrain(b)
 const xgap=max(.426,sqrtGap(h.z-b.z))
 if(b.x-h.x<xgap){
  const center=clamp((b.x+h.x)*.5,-2.77+xgap*.5,2.77-xgap*.5)
  h.x=center-xgap*.5;b.x=center+xgap*.5
 }
}
function sqrtGap(z){return Math.sqrt(max(0,.806**2-z*z))}
function advance(g){
 if(g.freeze>0){g.freeze=max(0,g.freeze-step);return}
 const {hero:h,bot:b}=g
 g.time+=step
 decay(h,step);decay(b,step)
 for(const k of ['flow','reaction','evadeWait','protect','alertTime','armor'])g[k]=max(0,g[k]-step)
 if(!g.final){player(g,step);brain(g,step)}
 move(h,b,step);move(b,h,step);separate(h,b)
 if(g.final)return
 if(h.act&&!h.act.hit&&h.act.phase>=.5&&h.act.key!=='dodge')contact(g,h,b)
 if(!g.final&&b.act&&!b.act.hit&&b.act.phase>=.5)contact(g,b,h)
}
export function tick(g,seconds){
 g.bank+=clamp(seconds,0,.12)
 while(g.bank>=step-1e-9){advance(g);g.bank-=step}
}
export function guide(g){
 const h=g.hero,b=g.bot,a=b.act
 if(g.final)return ['', '', '']
 if(g.reaction)return ['趁隙反击','立刻出拳或踢腿，命中回气','punch']
 const danger=a&&!a.hit
 if(danger){
  const heavy=a.key==='hammer'
  return [heavy?'撞钟 · 破防':a.key==='kick'?'横踢将至':'直拳将至',heavy?'按闪避，撞钟能破格挡':'按住格挡，架住后立即出拳',heavy?'dodge':'guard']
 }
 if(!g.level){
  if(g.step===2||g.step===3)return ['等它抬手','按住格挡，亮起反击时出拳','guard']
  if(direction(h,b).r>1.23)return ['靠近人偶','按住右方向键，走进一臂之内','right']
  return g.step===0?['先试一拳','点出拳，击中胸甲','punch']:['接一记踢腿','出拳命中后接腿，交替三击破甲','kick']
 }
 if(g.flow&&g.combo<=2){
  const key=g.previous==='punch'?'kick':'punch'
  return [g.combo===2?'第三击 · 破甲':'换招连击','接一记'+moveName[key],key]
 }
 if(direction(h,b).r>1.32)return ['拉近距离','向右逼近，或等它走入拳程','right']
 return ['拳腿相接','交替三击能破甲回气','']
}
export function record(s){
 const old=s.modes.mech||{}
 return {trained:!!old.trained,best:num(old.best,3),wins:schools.map((_,i)=>num(old.wins?.[i])),counters:num(old.counters)}
}
export function award(s,g){
 if(g.final!=='win'||g.settled)return []
 g.settled=true
 const q=record(s),i=g.level,source='偃师擂台 · '+schools[i].name,prizes=[]
 if(!i)q.trained=true
 else{
  const first=!q.wins[i]
  q.wins[i]++;q.best=max(q.best,g.best);q.counters+=g.counters
  const coin=drop(s,'coin',(first?4:1)+2*i+min(g.counters,2),source)
  if(coin)prizes.push('贝钱 × '+coin)
  if(first&&drop(s,g.spec.item,1,source))prizes.push(ware(g.spec.item).name+' × 1')
 }
 s.modes.mech=q
 return prizes
}
