// Pure market rules. The worker stores each player separately. A D1 batch
// commits both sides of an exchange, its receipt and any shared room change.
import {nickname} from '../src/identity.js'
import {ware,wares} from '../src/vault.js'
export const token=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('')
export async function digest(key){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
const validId=id=>typeof id==='string'&&/^[a-f0-9]{12}$/.test(id)
const qty=(x,limit)=>Number.isSafeInteger(x)&&x>0&&x<=limit
class Invalid extends Error {}
function check(ok,reason='请求无效'){if(!ok)throw new Invalid(reason)}
const newPlayer=(name)=>({uid:token(6),name,revision:0,coin:36,history:[],offers:[],friends:[],parcel:null,seq:0,room:'',
 box:Object.fromEntries(wares.map(({id})=>[id,['wind','star'].includes(id)?2:id==='pearl'?1:0]))})
const space=(p,item,n)=>p.box[item]+p.offers.filter(o=>o.item===item).reduce((sum,o)=>sum+o.n,0)+n<=99999
function move(p,item,n){
 check(p.box[item]+n>=0,'联机库存不足')
 check(n<0||space(p,item,n),'库存已满，暂不能收货')
 p.box[item]+=n
}
function pay(p,n){
 check(p.coin+n>=0,'联机贝钱不足，试试合铸或出售物品')
 check(p.coin+n<=999999999,'对方贝钱已满')
 p.coin+=n
}
export function seaLedger({players,me,ticket,receipt,time}){
 const dirty=new Set()
 const auth=value=>value&&ticket===value?me:null
 function note(p,text){
  p.history.unshift({num:++p.revision,note:text,at:time})
  p.history.length=Math.min(p.history.length,16)
  dirty.add(p.uid)
  return text
 }
 function snapshot(p,peers){
  const {uid,name,coin,revision,box,parcel,history,friends}=p
  const visible=new Set([uid,...peers,...friends.filter(f=>f.accepted).map(f=>f.uid)])
  const offers=[...visible].flatMap(id=>players.get(id)?.offers||[]).sort((a,b)=>b.posted-a.posted)
  return {uid,name,coin,revision,box,history,offers,parcel,friends}
 }
 function trade(p,v,peers){
  const {op,n,item,price,to,seq,offer}=v
  const visible=id=>peers.includes(id)||p.friends.some(f=>f.uid===id&&f.accepted)
  const other=players.get(to)
  if(['invite','accept','remove'].includes(op)){
   check(validId(to)&&other&&to!==p.uid,'请选择一位同行者')
   const link=p.friends.find(c=>c.uid===to),back=other.friends.find(c=>c.uid===p.uid)
   if(op==='invite'){
    check(peers.includes(to),'只能向同队玩家递交名帖')
    check(!link&&!back,'已有名帖，请先刷新名册')
    check(p.friends.length<36&&other.friends.length<36,'好友名册已满，请先整理')
    p.friends.push({uid:to,name:other.name,accepted:0,outgoing:1})
    other.friends.push({uid:p.uid,name:p.name,accepted:0,outgoing:0})
    note(other,p.name+' 想加你为好友')
    return note(p,'已向 '+other.name+' 递交名帖')
   }
   check(link&&back,'名帖已变更，请刷新')
   if(op==='accept'){
    check(!link.accepted&&!link.outgoing,'对方还没有递交名帖')
    link.accepted=back.accepted=1
    note(other,p.name+' 接受了你的名帖')
    return note(p,'与 '+other.name+' 成为好友')
   }
   p.friends=p.friends.filter(x=>x!==link)
   other.friends=other.friends.filter(x=>x!==back)
   note(other,link.accepted?'与 '+p.name+' 已解除好友关系':'与 '+p.name+' 的名帖已收回')
   return note(p,link.accepted?'已解除好友关系':'名帖已收回')
  }
  if(op==='received'){
   check(qty(seq,Number.MAX_SAFE_INTEGER)&&p.parcel?.seq===seq,'已提货或提货号有误')
   p.parcel=null
   return note(p,'第 '+seq+' 包物品已存入本机百宝箱')
  }
  if(op==='buy'||op==='cancel'){
   check(typeof offer==='string'&&/^[a-f0-9]{24}$/.test(offer))
   const seller=[...players.values()].find(q=>q.offers.some(o=>o.id===offer))
   check(seller,'这笔货已经成交或撤回')
   const lot=seller.offers.find(o=>o.id===offer)
   const title=ware(lot.item).name+' ×'+lot.n
   if(op==='cancel'){
    check(seller===p,'只能撤回自己的货品')
    p.offers=p.offers.filter(o=>o!==lot)
    move(p,lot.item,lot.n)
    return note(p,'撤回 · '+title)
   }
   check(p!==seller,'自己的货品可以撤回')
   check(visible(seller.uid),'卖家已不在队里，请先加好友')
   const total=lot.n*lot.price
   pay(p,-total);pay(seller,total);move(p,lot.item,lot.n)
   seller.offers=seller.offers.filter(o=>o!==lot)
   note(seller,p.name+' 买走'+title+' · 贝钱 +'+total)
   return note(p,'买入 '+seller.name+' 的'+title+' · 贝钱 −'+total)
  }
  const w=ware(item)
  check(w&&qty(n,9),'请选择物品和 1 至 9 件的数量')
  const title=w.name+' ×'+n
  if(op==='list'){
   check(qty(price,500),'单价应为 1 至 500 的整数')
   check(p.offers.length<8,'最多同时上架八笔')
   move(p,item,-n)
   p.offers.push({id:token(12),uid:p.uid,name:p.name,item,n,price,posted:time})
   return note(p,'上架 · '+title+' · 合计 '+price*n+' 贝钱')
  }
  if(op==='gift'){
   check(validId(to)&&to!==p.uid&&other&&visible(to),'请选择同队玩家或好友')
   move(p,item,-n);move(other,item,n)
   note(other,p.name+' 赠你 '+title)
   return note(p,'赠予 '+other.name+' · '+title)
  }
  check(op==='collect','未知交易')
  check(!p.parcel,'请先领取上一包物品')
  move(p,item,-n)
  p.parcel={seq:++p.seq,item,n}
  return note(p,'待提货 · '+title)
 }
 function handle(v,peers){
  try{
   if(v.op==='account'&&v.ticket==null){
    const name=nickname(v.name)
    check(name,'请先填写玩家名')
    const p=newPlayer(name)
    players.set(p.uid,p)
    note(p,'初到集市 · 乘风符、流星砂各二，鲛人珠一，贝钱 36')
    return {ticket:token(32),account:snapshot(p,[])}
   }
   const p=auth(v.ticket)
   check(p&&(!v.name||p.name===v.name),'请在原来的浏览器和网址打开同游，或新建本机玩家')
   if(v.op==='account'||v.op==='stock')return {account:snapshot(p,peers),checked:receipt?.message||''}
   check(typeof v.nonce==='string'&&/^[a-f0-9]{32}$/.test(v.nonce),'缺少交易流水号')
   const {op,item,n,price,offer,to,seq}=v
   const request=JSON.stringify([op,item,n,price,offer,to,seq])
   if(receipt){
    check(receipt.request===request,'流水号已用于其他交易，请刷新')
    return {duplicate:true,message:receipt.message,account:snapshot(p,peers)}
   }
   const message=trade(p,v,peers)
   ledger.record={request,message}
   return {message,account:snapshot(p,peers)}
  }catch(e){if(e instanceof Invalid)return {error:e.message};throw e}
 }
 function award(uids,sides){
  const winners=[]
  for(const uid of new Set(uids)){
   const p=players.get(uid)
   const items=['seal','ember',...(sides[uid]===0?['ink','pearl']:['wind','star'])]
   if(!p||time-p.lastAward<90000||p.coin>999999981||items.some(x=>!space(p,x,1)))continue
   p.lastAward=time
   for(const k of items)move(p,k,1)
   pay(p,18)
   note(p,'双星合铸 · '+items.map(k=>ware(k).name).join('、')+'各一，贝钱 +18')
   winners.push(uid)
  }
  return winners
 }
 const ledger={handle,award,auth,revision:id=>players.get(id)?.revision,dirty,record:null}
 return ledger
}
