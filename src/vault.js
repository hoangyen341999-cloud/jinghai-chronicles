// The travelling chest lives in the local save. The server imports the item list
// only. It never accepts a chest, character sheet or balance from a client.
export const wares=[
 {id:'wind',name:'乘风符',cost:12,hue:'#7ff0d6',use:'疾行',text:'步行、骑马或凌空时，自动疾行 45 秒。可叠加。'},
 {id:'star',name:'流星砂',cost:16,hue:'#ffd88b',use:'唤星',text:'唤出绕身星雨，沿金线找最近的一只陆上宝匣。持续 90 秒。'},
 {id:'pearl',name:'鲛人珠',cost:18,hue:'#9fdfff',use:'化晶',text:'就地化成一枚召唤晶石，去御灵岛缔结或孵化灵兽。'},
 {id:'ink',name:'云纹墨',cost:24,hue:'#c0abff',use:'染衣',text:'把一色云纹染上衣袂，可从千色坞重新选用。'},
 {id:'ember',name:'炉心火',cost:22,hue:'#ff916b',use:'分火',text:'从掌心一分为二，炼得乘风符、流星砂各一份。'},
 {id:'seal',name:'同心结',cost:48,hue:'#ff98aa',use:'结灯',text:'放出两盏红金莲灯，跟随三分钟。同游伙伴也能看见。'}
]
export const dyes=[
 {name:'绯霞',color:'#e56c83'},{name:'落星',color:'#e7a43c'},{name:'汀兰',color:'#259ba7'},{name:'夜藤',color:'#8766d6'}
]
export const ware=id=>wares.find(w=>id===w.id)
export const handLimit=6
export const limit=999999
const valid=new WeakSet()
const units=(n,cap=limit)=>Number.isSafeInteger(n)?Math.min(Math.max(0,n),cap):0
const text=s=>typeof s==='string'?s.replace(/[<>\u0000-\u001f]/g,'').slice(0,72):''
const stamp=(s,n)=>Number.isFinite(n)?Math.max(0,Math.min((s.time||0)+3600,n)):0
const clear=()=>Object.fromEntries(wares.map(({id})=>[id,0]))
export const handCount=q=>wares.reduce((sum,{id})=>sum+q.hand[id],0)
export function vault(s){
 const old=s.modes.vault
 if(valid.has(old))return old
 const initial=!old||typeof old!=='object'||Array.isArray(old)
 const q={box:clear(),hand:clear(),coin:initial?60:units(old.coin),history:[],wind:stamp(s,old?.wind),star:stamp(s,old?.star),seal:stamp(s,old?.seal),ink:[],receipts:{}}
 if(initial){
  Object.assign(q.box,{wind:2,star:2,pearl:1,ink:1,ember:1})
  q.hand.wind=1
  q.history.push('启程礼 · 随身乘风符一张，箱中七件，贝钱 60')
 }else{
  for(const {id} of wares){
   q.hand[id]=units(old.hand?.[id],handLimit-handCount(q))
   q.box[id]=units(old.box?.[id],limit-q.hand[id])
  }
  if(Array.isArray(old.ink))q.ink=dyes.map((_,i)=>i).filter(i=>old.ink.includes(i))
  if(Array.isArray(old.history))q.history=old.history.slice(0,18).map(text).filter(Boolean)
  // Only sequential parcel numbers travel in the save, never login credentials.
  for(const [uid,seq] of Object.entries(old.receipts||{})){
   if(/^[0-9a-f]{12}$/.test(uid)&&Number.isSafeInteger(seq)&&seq>0)q.receipts[uid]=seq
  }
 }
 valid.add(q);s.modes.vault=q
 return q
}
function note(q,entry){
 q.history.unshift(text(entry));if(q.history.length>18)q.history.length=18
 return {ok:true,message:q.history[0]}
}
const fail=message=>({ok:false,message})
export function stock(s,id){
 if(id==='coin')return vault(s).coin
 return ware(id)?vault(s).box[id]:0
}
// Return how much actually fit. The caller owns the save/commit boundary.
export function drop(s,id,n=1,source='山海奇遇'){
 const w=ware(id)
 if((!w&&id!=='coin')||!Number.isSafeInteger(n)||n<=0)return 0
 const q=vault(s),count=Math.min(n,limit-(w?q.box[id]+q.hand[id]:q.coin))
 if(!count)return 0
 if(w)q.box[id]+=count
 else q.coin+=count
 note(q,text(source).slice(0,28)+' · '+(w?w.name:'贝钱')+' +'+count)
 return count
}
export function rewardTrial(s,art,first,stars){
 const id={li:'pearl',archery:'wind',music:'star',ward:'ember',shu:'ink',math:'star'}[art]
 if(!ware(id))return
 const source='六艺'+(first?'初破':'精进')
 drop(s,'coin',(first?6:2)+units(stars,3),source)
 if(first||stars===3)drop(s,id,1,source)
}
export function tradeLocal(s,op,id,n=1){
 const w=ware(id),q=vault(s)
 if(!w||!Number.isSafeInteger(n)||n<1||n>99)return fail('请选择物品和数量')
 if(op==='carry'){
  if(q.box[id]<n)return fail('箱内数量不足')
  if(handCount(q)+n>handLimit)return fail('随身已满，请先存回一件')
  q.box[id]-=n;q.hand[id]+=n
  return note(q,'取出 · '+w.name+' ×'+n+' 随身持有')
 }
 if(op==='store'){
  if(q.hand[id]<n)return fail('随身数量不足')
  q.hand[id]-=n;q.box[id]+=n
  return note(q,'存入百宝箱 · '+w.name+' ×'+n)
 }
 if(op==='buy'){
  if(q.coin<w.cost*n)return fail('贝钱不足，可出售闲置物品或挑战六艺')
  if(q.box[id]+q.hand[id]+n>limit)return fail('箱内已满')
  q.coin-=w.cost*n;q.box[id]+=n
  return note(q,'买入 · '+w.name+' ×'+n+'　贝钱 −'+w.cost*n)
 }
 if(op==='sell'){
  if(q.box[id]<n)return fail('箱内不足，随身物品须先存入')
  if(q.coin+w.cost/2*n>limit)return fail('贝钱已满')
  q.coin+=w.cost/2*n;q.box[id]-=n
  return note(q,'卖出 · '+w.name+' ×'+n+'　贝钱 +'+w.cost/2*n)
 }
 return fail('未执行操作')
}
export function consume(s,id,shade=0){
 const q=vault(s),w=ware(id)
 if(!w||!q.hand[id])return fail('先从箱中取出一件，放在随身格里')
 let message=''
 if(id==='wind'||id==='star'||id==='seal'){
  const duration=id==='wind'?45:id==='star'?90:180
  const t=s.time||0,until=Math.max(t,q[id])+duration
  if(until>t+3600)return fail('效果时间已满，请稍后再用')
  q[id]=until
  message=w.use+' · '+Math.ceil(until-t)+' 秒'
 }else if(id==='ink'){
  if(!Number.isInteger(shade)||!dyes[shade])return fail('请选择衣色')
  if(q.ink.includes(shade))return fail('千色坞已有此色，可直接换上')
  q.ink.push(shade);s.color=dyes[shade].color
  message='染得「'+dyes[shade].name+'」· 千色坞已收录'
 }else if(id==='ember'){
  if(['wind','star'].some(k=>q.box[k]+q.hand[k]>=limit))return fail('箱内已满')
  q.box.wind++;q.box.star++
  message='乘风符与流星砂各一份已入箱'
 }else if(id==='pearl'){
  if(s.modes.ling?.stone===1)return fail('已有一枚晶石，用尽再化晶')
  const ling=s.modes.ling
  if(!ling||typeof ling!=='object'||Array.isArray(ling))s.modes.ling={}
  s.modes.ling.stone=1
  message='召唤晶石 +1 · 可去御灵岛使用'
 }
 q.hand[id]--
 return note(q,w.name+' −1　'+message)
}
// A lost acknowledgement must not duplicate a parcel on the next reconnect.
export function receive(s,uid,parcel){
 const {seq,item,n}=parcel||{}
 if(!/^[a-f0-9]{12}$/.test(uid)||!Number.isSafeInteger(seq)||seq<=0||!ware(item)||!Number.isInteger(n)||n<1||n>9)return fail('提货凭据无效')
 const q=vault(s)
 if(q.receipts[uid]>=seq)return {ok:true,duplicate:true}
 if(q.box[item]+q.hand[item]+n>limit)return fail('箱内已满，请先清理，再领取')
 drop(s,item,n,'好友集市提货')
 q.receipts[uid]=seq
 return {ok:true,message:q.history[0]}
}
