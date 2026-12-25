// Sword play uses simulated seconds. Only the controller advances the clock.
export const stances=[
 {name:'直刺',move:'格挡',verb:'格',key:'J',color:'#8cf3ee',read:'剑尖平举，正面来势',hint:'举剑格开直刺，等对方露出空隙。'},
 {name:'蓄势',move:'突刺',verb:'刺',key:'K',color:'#ffd685',read:'长剑高举，正聚剑意',hint:'向前踏一步，在对方蓄满前打断。'},
 {name:'横扫',move:'跃起',verb:'跃',key:'L',color:'#ffbca3',read:'剑锋压低，扫向足下',hint:'跃过剑风，落地的一瞬可以还击。'}
]
export const rivals=[
 {name:'照溪',motto:'慢拍 · 亮招提示',hp:10,me:6,speed:2.04,pattern:[0,2,0,1,1,2],hue:'#3e9793'},
 {name:'惊弦',motto:'快慢交替 · 连续直刺',hp:14,me:5,speed:1.48,pattern:[1,0,0,2,1,0,2,2],hue:'#79529d'},
 {name:'流霜',motto:'虚实变化 · 二拍变招',hp:16,me:5,speed:1.26,pattern:[0,2,1,2,0,0,2,1],hue:'#4770b7'}
]
export const names={lesson:'学剑',drill:'练习',exam:'出师考核',duel:'对战'}
const pick=(array,rng)=>array[Math.floor(rng()*array.length)]
export function begin(mode,{foe=0,focus=-1,slow=false,rng=Math.random}={}){
 const rival=rivals[foe]
 const g={mode,foe,focus,slow,rng,sequence:[],n:0,phase:'ready',seconds:1.16,time:0,enemy:rival.hp,me:rival.me,
  next:0,event:'',pose:'',hits:0,perfect:0,chain:0,best:0,counters:0,charge:0,mistakes:[0,0,0],log:[],done:false,win:false}
 if(mode==='exam'){
  // The test always includes two of each, so there are four openings for a follow-up.
  const a=[0,1,2]
  for(let i=0;i<2;i++){
   const bag=a.slice()
   while(bag.length)g.sequence.push(bag.splice(Math.floor(rng()*bag.length),1)[0])
  }
 }else if(mode==='lesson')g.sequence=[0,2,1]
 return g
}
function phase(g,key,seconds,event=''){
 g.time=0;g.seconds=seconds;g.phase=key;g.event=event
}
function choose(g){
 const {mode,n,foe}=g,ai=rivals[foe]
 let d
 g.pose=''
 g.precise=false;g.loss=0;g.feint=false;g.bonus=false
 if(mode==='drill'){
  g.next=g.focus===-1?pick([0,1,2],g.rng):g.focus
  d=2.2
 }else if(mode==='duel'){
  const stage=g.enemy<=ai.hp/2
  const idx=n%ai.pattern.length
  g.next=g.foe&&idx===ai.pattern.length-1?pick([0,1,2],g.rng):ai.pattern[idx]
  d=ai.speed*(stage?.84:1)*(foe>0&&n%2===0?1.18:1)
  if(foe===2&&(idx%3===1||stage&&idx===3)){
   g.feint=true
   g.fake=(g.next+1)%3
   phase(g,'feint',.6,'虚招')
   return
  }
 }else{
  g.next=g.sequence[g.n]
  d=mode==='lesson'?1.6:2.35
 }
 phase(g,'tell',d*(g.slow?1.6:1))
}
function deal(g,n){
 g.loss=n
 if(g.mode==='duel')g.enemy=Math.max(0,g.enemy-n)
}
function record(g,mark){
 if(g.mode==='lesson'&&mark==='miss')return
 g.log.push({type:g.next,mark})
 if(g.log.length>12)g.log.shift()
}
// The controls commit one action per signal. Early safe play and late perfect
// timing both work. A patterned opponent can be anticipated but not button-mashed.
export function answer(g,action){
 if(g.done||!Number.isInteger(action)||action<0||action>2)return false
 if(g.phase==='opening'){
  // In combat the player can trade a follow-up for healing or spend two
  // lights on a vault. The novice lesson has no costs or hidden rules.
  if(g.mode==='duel'&&action!==1){
   const ready=action===0?g.charge>=1&&g.me<rivals[g.foe].me:g.charge>=2
   if(!ready)return false
   if(action===0){
    g.me++
    g.charge--
    g.pose='heal'
    phase(g,'resolve',.79,'回气')
   }else{
    g.charge-=2
    deal(g,4)
    g.counters++
    g.pose='vault'
    if(g.log.length)g.log.at(-1).counter=true
    phase(g,'resolve',.88,'飞星')
   }
   return true
  }
  if(action!==1){
   if(g.mode==='lesson'){g.event='再按一次「突刺」';return true}
   phase(g,'recover',.57,'错过还击')
   return true
  }
  g.counters++
  g.pose='counter'
  deal(g,1)
  if(g.log.length)g.log.at(-1).counter=true
  phase(g,'resolve',.76,'追击命中')
  return true
 }
 if(g.phase!=='tell')return false
 const right=g.next===action
 if(!right){miss(g,action);return true}
 const crisp=g.time/g.seconds>=.66&&g.mode!=='lesson'
 g.hits++
 g.chain++
 g.best=Math.max(g.chain,g.best)
 if(crisp){g.perfect++;g.charge++}
 if(g.charge>=3){g.charge=0;g.bonus=true}
 g.precise=crisp
 g.pose=['block','pierce','jump'][action]
 deal(g,(action===1?2:1)+(g.bonus?2:0))
 record(g,crisp?'perfect':'ok')
 phase(g,'resolve',.78,g.bonus?'三光合璧':crisp?'恰到好处':['格开','破势','凌空'][action])
 return true
}
function miss(g,action){
 g.chain=0
 g.pose='stagger'
 g.mistakes[g.next]++
 if(g.mode==='duel')g.me=Math.max(0,g.me-1)
 record(g,'miss')
 phase(g,'resolve',g.mode==='lesson'?1.25:.97,action===-1?'慢了一步':'换一招试试')
}
function next(g){
 if(g.mode==='lesson'&&g.pose==='stagger'){choose(g);return}
 g.n++
 const done=g.mode==='exam'&&g.n>=6||g.mode==='lesson'&&g.n>=3||g.mode==='duel'&&(!g.me||!g.enemy)
 if(!done){choose(g);return}
 g.done=true
 g.win=g.mode==='exam'?g.hits>=5&&g.counters>=1:g.mode==='duel'?g.enemy===0:true
 phase(g,'done',1)
}
export function advance(g,dt){
 if(g.done||!Number.isFinite(dt)||dt<0)return
 g.time=Math.min(g.time+dt,g.seconds)
 if(g.time<g.seconds)return
 switch(g.phase){
  case 'ready':choose(g);break
  case 'feint':phase(g,'tell',g.slow?1.72:1.16);break
  case 'tell':if(g.mode!=='lesson')miss(g,-1);break
  case 'resolve':
   if((g.pose==='block'||g.pose==='jump')&&!(g.mode==='duel'&&!g.enemy)){
    phase(g,'opening',(g.mode==='duel'?.95:1.44)*(g.slow?1.45:1))
   }else next(g)
   break
  case 'opening':
   if(g.mode!=='lesson')phase(g,'recover',.39,'收势')
   break
  case 'recover':next(g);break
 }
}
export function feedback(g){
 const m=Math.max(...g.mistakes)
 if(g.mode==='exam'&&!g.counters)return '格挡或跃起后，看到「追击」再点突刺。'
 if(!m)return g.counters?'来势、空隙和收势，你都看见了。':'等光点进入金区再应对，试着连得三次金光。'
 const stance=stances[g.mistakes.indexOf(m)]
 return '再练「'+stance.name+'」'+m+' 次。'+stance.hint
}
