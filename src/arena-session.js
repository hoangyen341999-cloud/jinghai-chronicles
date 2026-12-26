import {btn,esc} from './mark.js'
import {drop,ware} from './vault.js'
import {found} from './memory.js'
import {notices,signs as w} from './arena-words.js'

const label=p=>'<span translate="no" dir="auto">'+esc(p?.name)+'</span>'
const action=(k,caption,ic='',strong=false,disabled=false)=>btn('party-arena/'+k,caption,ic,strong?'solid':'pearl','',disabled?'disabled':'')
const turnId=/^[0-9a-f]{20}$/
const count=n=>Number.isSafeInteger(n)&&n>0?Math.min(999999,n):0

// Receipts survive browser reloads and duplicate room replies. They identify
// a completed match only and carry no account or room credentials.
export function deposit(state,uid,r){
 if(!turnId.test(r?.turn)||!['raid','duel'].includes(r.mode)||!r.loot)return null
 const old=state.modes.arena
 const receipts=(Array.isArray(old?.receipts)?old.receipts:[]).filter(x=>turnId.test(x)).slice(-23)
 if(receipts.includes(r.turn))return {duplicate:true,gifts:[]}
 const raid=r.mode==='raid',won=raid?r.winner==='team':r.winner===uid
 if(raid&&!won)return null
 const record=state.modes.arena={
  receipts:[...receipts,r.turn],raids:count(old?.raids)+Number(raid),wins:count(old?.wins)+Number(!raid&&won),
  duels:count(old?.duels)+Number(!raid),combos:count(old?.combos)+count(r.combo)
 }
 const gifts=[]
 const awards=raid?{coin:18,seal:1,ember:1}:won?{coin:9,star:1}:{coin:r.winner==='draw'?4:3}
 for(const [id,limit] of Object.entries(awards)){
  const n=drop(state,id,Math.min(limit,count(r.loot[id])),raid?w.team:w.duel)
  if(n)gifts.push([ware(id)?.name||w.coin,n])
 }
 found(state,'party/'+r.mode,raid?w.team:w.duel,raid?w.raidJournal:w.duelJournal)
 return {gifts,record}
}

export function arenaSession(state,api){
 let arena=null,uid='',seq=0,received=0,choosing=false,holding=false,view=null,receipt='',gifts=null,retry=0
 const now=()=>arena?arena.now+Math.max(0,performance.now()-received):0
 function order(cmd,extras={}){
  return {cmd,turn:arena?.turn,seq:++seq,...extras}
 }
 function send(cmd,target){
  if(api.offline())return
  api.send(order(cmd,{target,held:cmd==='attack'&&holding}))
 }
 function press(value){
  if(holding===value)return
  holding=value
  if(arena?.stage==='fight')send(value?'attack':'release')
 }
 function renew(){
  if(holding&&arena?.stage==='fight')return order('attack',{held:true})
  return null
 }
 function reset(){
  arena=gifts=null;uid=receipt='';choosing=holding=false;seq=retry=0
 }
 function sync(data,request,latency){
  uid=data.uid
  const prev=arena
  arena=data.arena||null
  received=performance.now()-Math.min(230,latency*.39)
  if(arena?.stage!=='fight'||arena.turn!==prev?.turn)holding=false
  if(arena)choosing=false
  if(arena?.turn!==prev?.turn){
   gifts=null
   if(arena?.stage==='ready'&&arena.leader!==uid&&(!arena.target||arena.target===uid)&&!view){
    api.toast(arena.mode==='raid'?w.raidCall:w.duelCall,4600)
    api.sfx('good')
   }
  }
  const r=data.arenaReceipt
  if(r&&r.turn!==receipt&&performance.now()>=retry){
   const reward=deposit(state,uid,r)
   if(reward){
    if(!reward.duplicate)gifts={turn:r.turn,items:reward.gifts}
    if(api.save())receipt=r.turn
    else {retry=performance.now()+5000;api.toast(w.save)}
   }
  }
  if(data.arenaNotice){
   const message=notices[data.arenaNotice]||notices.stale
   if(view)view.note(message)
   else api.note(message)
   return
  }
  if(arena&&['raid','duel','join','accept'].includes(request?.cmd)&&api.inMenu()&&!view)api.enter()
 }
 function markup(members,offline){
  if(offline)return ''
  const a=arena,me=a?.players.find(p=>p.uid===uid&&!p.left),leader=a?.players[0]
  const block=(title,desc,actions,extra='')=>'<div class="arPanel"><div><strong>'+title+'</strong><small>'+desc+'</small></div><div class="arPanelAct">'+actions+'</div>'+extra+'</div>'
  if(a&&a.stage!=='done'){
   const raid=a.mode==='raid',title=raid?w.team:w.duel
   if(a.stage==='fight')return block(title,a.players.map(label).join(' · '),action('open',me?w.enter:w.watch,'eye',true))
   if(me)return block(title,raid?a.players.map(label).join(' · '):w.invited,action('open',w.enter,'blade',true)+action('withdraw',a.leader===uid?w.cancel:w.withdraw))
   if(!raid&&a.target!==uid)return block(title,label(leader)+' · '+w.invited,'')
   return block(title,label(leader)+' · '+(raid?w.raidCall:w.duelCall),raid?action('join',w.join,'blade',true):action('accept',w.accept,'blade',true)+action('withdraw',w.decline))
  }
  const lock=!members.length||a&&now()<a.ended+2500
  const options=choosing&&members.length?'<div class="arPeers"><small>'+w.choose+'</small>'+members.map(m=>btn('party-challenge/'+m.uid,label(m),'blade')).join('')+'</div>':''
  const actions=action('raid',w.team,'spark',true,lock)+action('choose',w.duel,'blade',false,lock)
  const tip=members.length?w.raidTip+' '+w.duelTip:w.noOthers
  const record=state.modes.arena
  const log=record?'<small class="arHistory">'+w.record+'　'+w.team+' '+count(record.raids)+' · '+w.duel+' '+count(record.wins)+' / '+count(record.duels)+'</small>':''
  return block(w.lobby,tip,actions,options+log)
 }
 function act(k,p){
  if(k==='party-challenge'){send('duel',p);return}
  if(p==='choose'){choosing=!choosing;api.refresh();return}
  if(p==='open'){if(arena)api.enter();return}
  if(['raid','join','accept','withdraw'].includes(p))send(p)
 }
 return {
  sync,act,reset,renew,now,press,send,markup,
  attach(v){view=v;if(!v)holding=false},
  get id(){return uid},get arena(){return arena},get receipt(){return receipt},get gifts(){return gifts},
  get offline(){return api.offline()},get active(){return !!view},
  menu(){api.menu()}
 }
}
