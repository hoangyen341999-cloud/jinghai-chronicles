// Spatial sparring. The same immutable strike footprint drives both the floor
// projection and hit tests. No hit decisions are based on camera or frame rate.
import {rivals} from './sword-rules.js'
const {PI,hypot,sin,cos,atan2,max,min,abs}=Math
export const limit=5.49
export const opponents=[
 {hp:26,pace:1.1,speed:2.1,recovery:1.17,plan:['line','fan','wave','line','fan'],note:'入门 · 大开大合'},
 {hp:41,pace:.88,speed:2.66,recovery:.85,plan:['fan','line','fan','wave','line'],note:'进阶 · 快剑二连'},
 {hp:57,pace:.74,speed:2.88,recovery:.71,plan:['line','mist','fan','wave','mist','line'],note:'高手 · 霜花追身'}
]
export const styles={
 line:{name:'穿云',hint:'侧移离开剑路，或迎剑格挡',duration:.93,range:5.75,width:.79,damage:3},
 fan:{name:'拂柳',hint:'绕到身后，或迎剑格挡',duration:1.03,range:3.13,arc:1.39,damage:3},
 wave:{name:'涌潮',hint:'不可挡，闪出金圈或穿过剑浪',duration:1.18,range:3.14,damage:4,crush:true},
 mist:{name:'飞霜',hint:'不可挡，离开脚下霜花',duration:1.29,range:1.99,damage:4,crush:true}
}
export const teaching=[
 '向剑友走近，踏进他身边的光环。',
 '按住连斩，近身击中两剑。',
 '松开连斩，按住格挡接下直刺。',
 '地上起金圈时，按闪身掠出剑浪。',
 '三光已满，施展「海上生明月」。'
]
const aim=(p,e)=>atan2(e.x-p.x,e.z-p.z)
const dist=(p,e)=>hypot(e.x-p.x,e.z-p.z)
const actor=(x,z,hp)=>({x,z,hp,max:hp,yaw:0,v:0,walk:0,pose:'idle',t:0,duration:1,flash:0})
export function fight(foe=0,{slow=false,coach=false}={}){
 if(coach)foe=0
 const spec=opponents[foe]
 const p=actor(-1.34,1.96,13),e=actor(1.21,-1.87,spec.hp)
 p.yaw=aim(p,e);e.yaw=aim(e,p)
 Object.assign(p,{dashCd:0,cut:0,next:0,stepX:0,stepZ:0,guardTime:0,immune:0,parryCd:0})
 Object.assign(e,{count:0,foot:null,extra:false})
 state(e,coach?'dummy':'ready',coach?10000:1.06)
 return {mode:'field',foe,spec,p,e,slow,coach,lesson:0,queue:null,events:[],clock:0,elapsed:0,freeze:0,flash:0,
  motes:0,chain:0,best:0,combo:0,parries:0,dodges:0,backcuts:0,spells:0,hits:0,loss:0,
  title:'',notice:0,shade:'',done:false,finished:0,win:false}
}
// A sword meeting is an optional three-seat challenge. The only carried
// resources are health and light. A fresh attempt always starts at seat one.
export function meeting(slow=false){
 const g=fight(0,{slow})
 g.meeting=true
 return g
}
export function nextSeat(g,choice){
 if(!g.meeting||!g.done||!g.win||g.foe>=2||!['tea','tide'].includes(choice))return null
 const following=fight(g.foe+1,{slow:g.slow})
 following.meeting=true
 following.p.hp=min(g.p.max,g.p.hp+(choice==='tea'?6:0))
 following.motes=choice==='tide'?3:g.motes
 return following
}
function state(a,pose,duration=10000){a.pose=pose;a.t=0;a.duration=duration;a.struck=false}
function step(a,dx,dz,length){
 a.x+=dx*length;a.z+=dz*length
 const r=hypot(a.x,a.z)
 if(r>limit){a.x*=limit/r;a.z*=limit/r}
}
function toward(a,yaw,length){step(a,sin(yaw),cos(yaw),length)}
function bubble(g,text,shade='gold'){
 g.title=text;g.shade=shade;g.notice=.76
}
function signal(g,kind,a,value=1){
 if(g.events.length===32)g.events.shift()
 g.events.push({kind,x:a.x,z:a.z,yaw:a.yaw,value})
}
function pauseHit(g,strength){
 g.freeze=max(g.freeze,.029+.046*strength)
 g.flash=max(g.flash,strength)
}
function lights(g,n){g.motes=min(3,g.motes+n)}
function coachNext(g,n){
 if(g.lesson>=n)return
 g.lesson=n;g.notice=0
 g.e.foot=null
 if(n===2||n===3)state(g.e,'ready',.83)
 if(n===4){g.motes=3;state(g.e,'dummy')}
 if(n===5)finish(g,true)
}
function finish(g,win){
 g.done=true;g.win=win
 g.e.foot=null
 state(win?g.e:g.p,'kneel',1)
 state(win?g.p:g.e,'salute',1)
 g.queue=null
}
export function intent(g,key){
 if(g.done||!['dash','guard','cut','moon'].includes(key))return
 if(key==='moon'&&g.motes<3){bubble(g,'集满三光再出剑','plain');return}
 if(key==='dash'&&g.p.dashCd>.19)return
 g.queue={key,ttl:key==='moon'?.54:key==='cut'?.19:.31}
}
export function footprint(kind,e,p){
 const style=styles[kind],origin=kind==='mist'?p:e
 return {kind,x:origin.x,z:origin.z,yaw:aim(e,p),...style}
}
export function inside(f,p){
 const dx=p.x-f.x,dz=p.z-f.z
 const front=dx*sin(f.yaw)+dz*cos(f.yaw)
 if(f.width)return front>=-.1&&front<=f.range&&abs(dx*cos(f.yaw)-dz*sin(f.yaw))<=f.width
 const r=hypot(dx,dz)
 return r<=f.range&&(!f.arc||front>=cos(f.arc)*r)
}
export function distanceToRival(g){return dist(g.p,g.e)}
function hurtEnemy(g,amount,kind){
 const {e}=g
 e.flash=1;g.hits++;g.chain++;g.best=max(g.chain,g.best);g.combo=1.57
 if(!g.coach)e.hp=max(0,e.hp-amount)
 signal(g,kind,e,amount)
 pauseHit(g,kind==='moonHit'?1.19:.53)
 if(!e.hp){finish(g,true);return}
 if(g.coach&&g.lesson===1&&g.hits>=2)coachNext(g,2)
}
function connect(g){
 const {p,e}=g
 const n=p.cut
 if(g.coach&&g.lesson!==1)return
 if(dist(p,e)>[2.24,2.34,2.59][n]||cos(p.yaw-aim(p,e))<-.04){
  if(g.clock>.9)bubble(g,'再靠近一些','plain')
  return
 }
 const flank=e.pose==='wind'&&cos(e.yaw-aim(e,p))<.08
 if(e.pose==='wind'&&!flank&&e.foot.kind!=='mist'){
  signal(g,'bind',e);pauseHit(g,.23);bubble(g,e.foot.crush?'退开或闪身':'正面已封，试试绕后','plain')
  return
 }
 const bonus=e.pose==='stun'||flank
 const damage=(n===2?3:2)+Number(bonus)
 hurtEnemy(g,damage,'impact')
 if(flank){g.backcuts++;bubble(g,'绕后破势')}
 else bubble(g,e.pose==='stun'?'乘隙追击':['初弦','回锋','满月'][n])
 if(n===2||flank)lights(g,1)
 if(!g.done&&(e.pose==='open'||e.pose==='stun'))toward(e,p.yaw,.13)
}
function cast(g){
 g.spells++
 hurtEnemy(g,8,'moonHit')
 bubble(g,'海上生明月')
 if(g.coach&&g.lesson===4){coachNext(g,5);return}
 if(!g.done&&!g.coach){
  g.e.foot=null;state(g.e,'stun',1.06)
 }
}
function dodge(g){
 lights(g,1);g.dodges++
 signal(g,'evade',g.p)
 bubble(g,'踏浪 · 化险')
}
function hitPlayer(g){
 const {e,p}=g,f=e.foot
 if(g.coach&&g.lesson===3&&e.evaded){
  dodge(g);coachNext(g,4);return
 }
 if(p.pose==='moon'||p.immune>0){
  if(p.pose==='dash')dodge(g)
  return
 }
 if(!inside(f,p)&&!(g.coach&&g.lesson===2)){
  if(e.evaded)dodge(g)
  else bubble(g,'避开了','plain')
  return
 }
 if(p.pose==='guard'&&!f.crush){
  const perfect=p.guardTime<=.29&&p.parryCd<=0
  p.parryCd=.5
  signal(g,perfect?'parry':'guard',p)
  pauseHit(g,perfect?1:.57)
  if(perfect){
   g.parries++;lights(g,2);bubble(g,'弹剑 · 反击')
   e.foot=null;state(e,'stun',1.32)
  }else bubble(g,'格开')
  if(g.coach)coachNext(g,3)
  return
 }
 if(g.coach)return
 p.hp=max(0,p.hp-f.damage);g.loss+=f.damage
 g.chain=0;p.next=0;p.flash=1
 signal(g,'hurt',p,f.damage)
 pauseHit(g,.95)
 bubble(g,f.crush?'剑浪须闪避':'剑意 −'+f.damage,'rose')
 toward(p,e.yaw,.33)
 state(p,'hurt',.32);p.immune=.42
 if(!p.hp)finish(g,false)
}
function moveHero(g,dt,keys){
 const {p,e,queue}=g
 const x=keys.x||0,z=keys.z||0,len=hypot(x,z)
 const dx=x/max(1,len),dz=z/max(1,len)
 p.t+=dt;p.dashCd=max(0,p.dashCd-dt);p.immune=max(0,p.immune-dt);p.parryCd=max(0,p.parryCd-dt)
 p.v=0
 if(p.t>=p.duration)state(p,'idle')
 if(p.pose==='guard'&&!keys.guard&&p.t>(g.coach?1.23:.19))state(p,'idle')
 const free=p.pose==='idle'||p.pose==='guard'
 const cancel=free||p.pose==='cut'&&p.t>=p.duration*.49
 const q=queue?.key
 if(cancel&&q==='dash'&&p.dashCd<=0){
  const dir=aim(p,e)
  p.stepX=len>.12?x/len:cos(dir)
  p.stepZ=len>.12?z/len:-sin(dir)
  // With no input, sidestep toward open ground instead of pushing into the rail.
  if(len<=.12&&p.stepX*p.x+p.stepZ*p.z>0){p.stepX*=-1;p.stepZ*=-1}
  p.yaw=dir;p.dashCd=1.15;p.immune=.337
  if(e.pose==='wind'&&(inside(e.foot,p)||g.coach&&g.lesson===3))e.evaded=true
  state(p,'dash',.347);signal(g,'dash',p);g.queue=null
 }else if(cancel&&q==='moon'&&g.motes===3){
  p.yaw=aim(p,e);g.motes=0
  state(p,'moon',.92);signal(g,'moon',p);g.queue=null
 }else if(cancel&&(q==='guard'||keys.guard&&q!=='cut')){
  if(p.pose!=='guard'){p.guardTime=0;state(p,'guard')}
  g.queue=null
 }else if(free&&(q==='cut'||keys.cut&&!keys.guard)){
  p.yaw=aim(p,e)
  p.cut=p.next>g.clock?(p.cut+1)%3:0
  state(p,'cut',[.407,.43,.58][p.cut])
  p.next=g.clock+p.duration+.4
  p.advance=min(.52,max(0,dist(p,e)-1.36))
  signal(g,'cut',p,p.cut);g.queue=null
 }
 if(g.queue&&(g.queue.ttl-=dt)<=0)g.queue=null
 if(p.pose==='dash'){
  step(p,p.stepX,p.stepZ,dt*(4.82+9.94*(1-p.t/p.duration)**2))
 }else if(p.pose==='moon'){
  if(!p.struck&&p.t>.44){p.struck=true;cast(g)}
 }else if(p.pose==='cut'){
  const reach=p.duration*.403
  if(p.t<reach)toward(p,p.yaw,dt*p.advance/reach)
  else if(!p.struck){p.struck=true;connect(g)}
  if(p.t>reach)step(p,dx,dz,dt*1.88)
 }else if(p.pose!=='hurt'){
  const guard=p.pose==='guard'
  if(guard)p.guardTime+=dt
  const speed=guard?1.65:4.26
  p.v=min(1,len)*speed/4.26
  step(p,dx,dz,dt*speed)
  p.yaw=aim(p,e)
 }
 p.walk+=dt*p.v*12.5
}
function wind(g,kind,extra=false){
 const {e,p,spec}=g
 e.foot=footprint(kind,e,p);e.evaded=false
 e.yaw=e.foot.yaw
 e.extra=extra
 const tempo=g.coach?1.65:spec.pace*(e.hp<e.max*.4?.9:1)
 state(e,'wind',e.foot.duration*tempo*(extra?.85:1))
 signal(g,'windup',e)
}
function moveEnemy(g,dt){
 const {e,p,spec,foe}=g
 e.v=0;e.t+=dt
 const d=dist(p,e)
 if(e.pose==='dummy')return
 if(e.pose==='wind'){
  if(g.coach&&g.lesson===2&&d>5.3){e.foot=null;state(e,'advance');return}
  // The coach holds a telegraphed attack until the learner tries its answer.
  if(g.coach&&e.t>=e.duration*.91){
   const blocked=g.lesson===2&&p.pose!=='guard'
   if(blocked||g.lesson===3&&!e.evaded)e.t=e.duration*.91
   if(g.lesson===2){e.foot=footprint('line',e,p);e.yaw=e.foot.yaw}
  }
  if(e.t<e.duration)return
  const f=e.foot
  state(e,'strike',.341)
  signal(g,'sweep',e)
  hitPlayer(g)
  if(e.pose==='strike'&&f.kind==='line'){
   e.advance=min(3.88,max(.18,d-1.24))
  }
 }else if(e.pose==='strike'){
  if(e.foot.kind==='line'&&e.t<.23)toward(e,e.yaw,e.advance*dt/.23)
  if(e.t>=e.duration){
   const kind=e.foot.kind;e.foot=null
   if(!g.coach&&!e.extra&&foe===1&&kind==='fan'){wind(g,'line',true);return}
   state(e,'open',spec.recovery)
  }
 }else if(e.pose==='advance'){
  const kind=g.coach?g.lesson===2?'line':'wave':spec.plan[e.count%spec.plan.length]
  const range=kind==='line'?4.65:kind==='mist'?7.35:2.27
  const flank=foe===2&&e.t<.35&&d>1.61
  if(!flank&&(d<=range||e.t>1.91&&d<5.2)){
   const attack=d>range&&!g.coach?'line':kind
   wind(g,attack);e.count++
  }else{
   e.yaw=aim(e,p)
   const side=flank?(e.count%2?1:-1)*.91:0
   e.v=flank?1:.72;e.walk+=e.v*dt*11.7
   toward(e,e.yaw+side,(flank?4.7:spec.speed)*dt)
  }
 }else if(e.t>=e.duration)state(e,'advance')
}
function simulate(g,dt,keys){
 g.clock+=dt;g.notice=max(0,g.notice-dt);g.combo=max(0,g.combo-dt)
 if(!g.combo)g.chain=0
 const {e,p}=g
 for(const a of [e,p])a.flash=max(0,a.flash-dt*5.4)
 moveHero(g,dt,keys)
 if(g.done)return
 if(g.coach&&g.lesson===0&&dist(e,p)<2.23)coachNext(g,1)
 moveEnemy(g,dt)
 const r=dist(p,e)
 if(r<.94&&p.pose!=='dash'&&!g.done){
  const angle=aim(e,p),delta=.94-r
  const lock=e.pose==='wind'
  toward(p,angle,delta*(lock?1:.66))
  if(!lock)toward(e,angle,-delta*.34)
 }
}
export function stepFight(g,seconds,keys={}){
 if(!Number.isFinite(seconds)||seconds<=0)return
 const total=min(.2,seconds)
 g.flash=max(0,g.flash-total*4.85)
 if(g.done){g.finished+=total;return}
 g.elapsed+=total
 if(g.freeze>0){g.freeze=max(0,g.freeze-total);return}
 let dt=total*(g.slow?.71:1)
 while(dt>0&&!g.done&&!g.freeze){
  const h=min(dt,1/90)
  simulate(g,h,keys);dt-=h
 }
}
export function reportField(g){
 if(g.coach)return '现在你可以自由走位、弹剑和踏浪。'
 if(!g.win){
  if(!g.dodges)return '金色剑浪不能挡。看准成圈的一刻闪身，或先移出范围。'
  if(!g.parries)return '面对红色剑路，剑光将满时再按格挡，可以弹开剑锋。'
  if(!g.spells)return '三光已满时用「明月」，能中断剑友蓄势。'
  return '别把第三斩留在正面封剑时。绕到侧后方再出手。'
 }
 return (g.loss===0?'衣不沾尘。':'')+'与'+rivals[g.foe].name+'切磋了 '+Math.floor(g.elapsed)+' 秒。'
}

