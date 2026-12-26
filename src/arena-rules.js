// A room contains one voluntary challenge. Everything between requests is
// JSON. Resolve the same scheduled impacts irrespective of who polled first.
// In particular, no browser clock, hit report, target damage or save enters
// the simulation. Both the portable server and the Worker run this module.
const {min,max,round}=Math
const turnId=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>n.toString(16).padStart(2,'0')).join('')
const living=p=>!p.left&&p.hp>0
const find=(list,uid)=>list.find(p=>p.uid===uid)
const gain=(p,n)=>{p.chi=min(100,p.chi+n)}
const player=m=>({
 uid:m.uid,name:m.name,color:m.view.color,avatar:m.view.avatar,
 hp:100,chi:30,damage:0,blocked:0,healing:0,escapes:0,revives:0,hits:0,
 left:false,seq:0,swing:0,chain:0,hold:0,next:0,guard:0,dodge:0,
 guardReady:0,dodgeReady:0,healReady:0,hurt:0,healed:0,cast:null,action:null,charged:false
})
export const guardMs=1930,dodgeMs=1280,guardCd=3650,dodgeCd=4550,healCd=8300,linkMs=3000
export const canOpen=(a,t)=>!a||a.stage==='done'&&t>=a.ended+2500
const advanceChi=(p,n)=>{if(living(p))gain(p,n)}
function event(a,t,kind,from='',to='',amount=0){
 a.events.push({n:++a.serial,t,kind,from,to,amount})
 if(a.events.length>24)a.events.shift()
}
function open(m,mode,target,t){
 return {turn:turnId(),mode,stage:'ready',leader:m.uid,target,until:t+90000,
  players:[player(m)],serial:0,events:[],phase:0,enemy:0,total:0,combo:0,link:null,stagger:0,
  cast:0,hazard:null,nextCast:0,started:0,ended:0,winner:'',reason:''}
}
function begin(a,t){
 const raid=a.mode==='raid'
 a.stage='fight';a.started=t+3900;a.until=a.started+(raid?110000:75000)
 a.nextCast=a.started+1880
 a.total=a.enemy=raid?a.players.length*1120:0
 for(const p of a.players)p.next=a.started
}
function finish(a,t,winner,reason){
 a.stage='done';a.winner=winner;a.reason=reason;a.ended=t;a.until=t+90000
 a.hazard=a.link=null
 for(const p of a.players){
  p.hold=p.guard=p.dodge=0;p.cast=null
  const won=winner==='team'||winner===p.uid
  // Quitting or an idle slot cannot produce loot. The local chest receives a
  // receipt by turn id. No item in this mode can be spent in the online shop.
  if(p.left||reason==='withdraw'||!(p.hits||p.healing||p.escapes||p.blocked))continue
  if(a.mode==='raid'){
   if(won)p.loot={coin:18,seal:1,ember:1}
  }else p.loot=won?{coin:9,star:1}:{coin:winner==='draw'?4:3}
 }
}
function checkEnd(a,t){
 const live=a.players.filter(living),expired=t>=a.until
 if(a.mode==='raid'){
  if(!a.enemy||!live.length||expired)finish(a,t,!a.enemy?'team':'king',expired?'time':'combat')
 }else if(live.length<2||expired){
  const [x,y]=a.players
  const victor=live.length<2?live[0]:x.hp>y.hp?x:y.hp>x.hp?y:null
  finish(a,t,victor?.uid||'draw',expired?'time':'combat')
 }
}
function withdraw(a,p,t){
 if(p.left)return
 p.left=true;p.hp=0;p.cast=null;p.hold=0
 event(a,t,'left',p.uid)
 const active=a.players.filter(living)
 if(a.mode==='duel'||!active.length)finish(a,t,a.mode==='duel'?active[0]?.uid||'draw':'king','withdraw')
}
function prepare(a,t){
 const cycle=['storm','beam','flare','storm','flare','beam']
 const kind=cycle[a.cast%cycle.length],live=a.players.filter(living)
 const focus=live[(a.cast+Math.floor(a.cast/3))%live.length]
 const target=kind==='beam'?focus.uid:''
 a.hazard={kind,target,from:t,to:t+2430-a.phase*240}
 a.cast++
 event(a,t,'warn','',target)
}
function take(a,p,t,from,power,pierce=false){
 if(!living(p))return 0
 if(p.dodge>t){
  p.escapes++;gain(p,25)
  event(a,t,'evade',p.uid)
  return 0
 }
 const shield=p.guard>t&&!pierce
 if(shield){
  p.blocked++;gain(p,18)
  if(a.mode==='raid')for(const ally of a.players)if(ally!==p)advanceChi(ally,6)
  event(a,t,'block',p.uid)
 }
 const harm=min(p.hp,shield?max(1,round(power*.17)):power)
 p.hp-=harm
 if(!shield)p.hurt=t
 if(!p.hp){p.hold=0;p.charged=false}
 event(a,t,shield?'chip':'hurt',from,p.uid,harm)
 return harm
}
function crush(a,t){
 const h=a.hazard
 for(const p of a.players)if(!h.target||p.uid===h.target){
  take(a,p,t,'king',({beam:41,storm:22,flare:26})[h.kind]+3*a.phase,h.kind==='beam')
 }
 a.nextCast=t+2600-a.phase*440;a.hazard=null
 event(a,t,'fire')
}
function mend(a,p,t){
 const ally=a.players.filter(q=>!q.left&&q.hp<100).sort((x,y)=>x.hp-y.hp)[0]
 if(!ally)return 'healthy'
 p.chi-=50;p.healReady=t+healCd
 const n=min(100-ally.hp,36),revive=!ally.hp
 if(revive){p.revives++;ally.guard=t+1850;ally.cast=null}
 ally.hp+=n;p.healing+=n;ally.healed=t
 p.action={kind:'heal',from:t,to:t+860,target:ally.uid}
 p.next=max(p.next,t+880)
 event(a,t,revive?'revive':'heal',p.uid,ally.uid,n)
 return ''
}
function shoot(a,p,t,burst){
 const raid=a.mode==='raid'
 p.swing++
 p.chain=burst?0:(p.chain+1)%3
 const heavy=p.chain===0&&!burst
 const kind=burst?'burst':heavy?'heavy':'attack'
 if(burst)p.chi=0
 const delay=raid?burst?1050:heavy?790:640:burst?1640:heavy?1350:1100
 const cast={kind,from:t,to:t+delay,side:p.swing%2?1:-1}
 p.action=p.cast=cast
 p.next=cast.to+(raid?260:310)
}
function impact(a,p,c,t){
 const burst=c.kind==='burst',heavy=c.kind==='heavy'
 p.cast=null;p.hits++
 if(!burst)gain(p,heavy?14:11)
 if(a.mode==='duel'){
  const target=a.players.find(q=>q!==p)
  p.damage+=take(a,target,t,p.uid,burst?31:heavy?15:9,burst)
  return
 }
 let amount=burst?111:heavy?30:16
 if(burst){
  if(a.link&&a.link.uid!==p.uid&&a.link.until>=t){
   // A pair of bursts interrupts the wind-up and opens a damage window
   // for everybody. Each burst can join at most one pair.
   a.combo++;amount+=84;a.stagger=t+2300
   a.hazard=null;a.nextCast=max(a.nextCast,a.stagger+490)
   for(const ally of a.players)if(living(ally)){
    ally.hp=min(100,ally.hp+8);ally.healed=t
   }
   event(a,t,'combo',a.link.uid,p.uid)
   a.link=null
  }else a.link={uid:p.uid,until:t+linkMs}
 }
 if(a.stagger>t&&!burst)amount=round(amount*1.45)
 amount=min(amount,a.enemy);p.damage+=amount;a.enemy-=amount
 const phase=a.enemy<=a.total*.32?2:a.enemy<=a.total*.68?1:0
 if(phase!==a.phase){a.phase=phase;event(a,t,'phase')}
 event(a,t,burst?'nova':heavy?'smash':'hit',p.uid,'king',amount)
}
function attackAt(p){
 return max(p.next,p.guard,p.dodge)
}
// Jump directly between game events. A held button has a short renewable
// lease, so a vanished client cannot keep attacking unattended. Equal-time
// sword strikes are both resolved before declaring a winner.
function advance(a,now){
 while(a.stage==='fight'&&now>=a.started){
  let t=a.until
  if(a.mode==='raid')t=min(t,a.hazard?.to??a.nextCast)
  for(const p of a.players)if(living(p)){
   if(p.cast)t=min(t,p.cast.to)
   else if(p.hold>=attackAt(p))t=min(t,attackAt(p))
  }
  if(t>now)break
  const due=a.players.filter(p=>living(p)&&p.cast?.to===t)
  for(const p of due)impact(a,p,p.cast,t)
  if(a.mode==='raid'&&a.enemy){
   if(a.hazard?.to===t)crush(a,t)
   else if(!a.hazard&&a.nextCast<=t)prepare(a,t)
  }
  checkEnd(a,t)
  if(a.stage==='done')break
  for(const p of a.players){
   if(living(p)&&p.charged&&!p.cast){
    p.charged=false;shoot(a,p,t,true)
   }
   if(living(p)&&!p.cast&&p.hold>=t&&attackAt(p)<=t)shoot(a,p,t,false)
  }
 }
}
function move(a,p,v,t){
 const k=v.cmd
 if(!['attack','guard','dodge','burst','heal','release'].includes(k))return 'stale'
 if(!Number.isSafeInteger(v.seq)||v.seq<1)return 'stale'
 if(p.seq>=v.seq)return ''
 p.seq=v.seq
 if(!living(p))return 'down'
 if(k==='release'){p.hold=0;return ''}
 if(k==='attack'){
  // No retroactive attacks if a long pause exceeded the hold lease.
  p.next=max(p.next,t)
  p.hold=v.held===true?t+1400:0
  if(t>=a.started&&t>=attackAt(p)&&!p.cast)shoot(a,p,t,false)
  return ''
 }
 if(t<a.started)return 'countdown'
 if(k==='guard'||k==='dodge'){
  const dash=k==='dodge'
  if((dash?p.dodgeReady:p.guardReady)>t||p.dodge>t)return 'wait'
  if(dash){
   p.dodge=t+dodgeMs;p.dodgeReady=t+dodgeCd;p.guard=0
  }else{
   p.guard=t+guardMs;p.guardReady=t+guardCd
  }
  p.action={kind:k,from:t,to:dash?p.dodge:p.guard,side:p.swing%2?1:-1}
  return ''
 }
 if(k==='heal'){
  if(a.mode!=='raid')return 'stale'
  if(p.healReady>t||p.charged)return 'wait'
  if(p.chi<50)return 'charge'
  return mend(a,p,t)
 }
 if(p.chi<100)return 'charge'
 if(p.cast){
  // Reserve a full burst behind the sword already in flight. A later
  // defensive input can still protect the caster during its approach.
  p.charged=true
 }else shoot(a,p,t,true)
 return ''
}
function lobby(room,team,a,uid,v,t){
 const me=find(team,uid),p=find(a?.players||[],uid),k=v.cmd
 if(!me)return 'stale'
 if(k==='raid'||k==='duel'){
  if(!canOpen(a,t))return 'busy'
  const target=k==='duel'?find(team,v.target):null
  if(k==='duel'&&(!target||target.uid===uid))return 'target'
  if(team.length<2)return 'friends'
  room.arena=open(me,k,target?.uid||'',t)
  return ''
 }
 if(!a||v.turn!==a.turn)return 'stale'
 if(a.stage==='done')return p&&['attack','release'].includes(k)?'':'stale'
 if(k==='withdraw'){
  if(a.stage==='fight'){
   if(!p)return 'spectator'
   withdraw(a,p,t)
  }else if(a.leader===uid||a.target===uid)room.arena=null
  else if(p)a.players=a.players.filter(q=>q!==p)
  return ''
 }
 if(a.stage==='fight')return p?move(a,p,v,t):'spectator'
 if(a.mode==='duel'){
  if(k!=='accept'||a.target!==uid||p)return 'target'
  a.players.push(player(me));begin(a,t)
 }else if(k==='join'){
  if(!p)a.players.push(player(me))
 }else if(k==='start'){
  if(uid!==a.leader)return 'leader'
  if(a.players.length<2)return 'friends'
  begin(a,t)
 }else return 'stale'
 return ''
}
export function arenaStep(room,team,uid,v,now){
 let a=room.arena
 if(a?.stage==='fight'){
  advance(a,now)
  if(a.stage==='fight')for(const p of a.players){
   const m=find(team,p.uid)
   if(!p.left&&(!m||now-m.at>15500))withdraw(a,p,now)
   if(a.stage==='done')break
  }
 }
 if(a?.stage==='ready'){
  a.players=a.players.filter(p=>find(team,p.uid))
  if(!find(team,a.leader)||a.target&&!find(team,a.target))a=room.arena=null
 }
 if(a&&a.stage!=='fight'&&a.until<=now)a=room.arena=null
 const arenaNotice=v.op==='arena'?lobby(room,team,a,uid,v,now):''
 a=room.arena
 if(a?.stage==='done')for(const p of a.players){
  const m=find(team,p.uid)
  if(!m||!p.loot||m.rewardTurn===a.turn)continue
  m.rewardTurn=a.turn
  m.arenaReceipt={turn:a.turn,mode:a.mode,winner:a.winner,loot:p.loot,combo:a.combo}
 }
 const me=find(team,uid)
 if(me?.arenaReceipt&&v.receipt===me.arenaReceipt.turn)delete me.arenaReceipt
 return {arena:a?{...a,now}:null,arenaNotice,arenaReceipt:me?.arenaReceipt||null}
}
