import {receive,vault} from './vault.js'

export const remote=()=>/^https?:$/.test(location.protocol)
const attempt=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
const isTicket=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const offline='连接暂时中断，本机百宝箱与商铺仍可使用。'
export async function post(payload){
 const mirror=location.origin==='https://hoangyen341999-cloud.github.io'&&location.pathname.startsWith('/jinghai-chronicles/')
 const locale=document.documentElement.lang.split('-')[0]
 const endpoint=mirror?'https://jinghai-chronicles.zilongchen1980.chatgpt.site/room':'/room'
 const response=await fetch(endpoint+(mirror||location.hostname.endsWith('.chatgpt.site')?'?lang='+encodeURIComponent(locale):''),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
  signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(8500):undefined,redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store',keepalive:payload.op==='leave'})
 const data=await response.json()
 if(!response.ok&&response.status>=500)throw Error(offline)
 return data
}
const fields=({op,nonce,item,n,price,offer,to,seq})=>({op,nonce,item,n,price,offer,to,seq})
const operations=['list','buy','cancel','gift','invite','accept','remove','collect','received']
// Tickets are origin-specific, outside the exported game save. Mutations are
// serialized. After a lost reply we first ask the ledger for the SAME nonce.
export function crewAccount(player,s,api,session,changed){
 const key='lingxiao-crew-'+player.key,receiptKey=key+'-pending'
 let ticket,account,reading,writing=false,pending,last='',disconnected=false
 try{
  const p=JSON.parse(sessionStorage.getItem(receiptKey))
  if(operations.includes(p?.op)&&/^[0-9a-f]{32}$/.test(p.nonce))pending=fields(p)
 }catch{}
 function remember(p){
  pending=p
  try{if(p)sessionStorage.setItem(receiptKey,JSON.stringify(p));else sessionStorage.removeItem(receiptKey)}catch{}
 }
 function status(message='',down=false){
  last=message;disconnected=down;changed()
  return false
 }
 function apply(next){
  if(!next||next.name!==player.name||!/^[a-f0-9]{12}$/.test(next.uid)||!Array.isArray(next.friends)||!Array.isArray(next.offers))throw Error()
  if(!account||next.revision>=account.revision)account=next
  disconnected=false
 }
 async function open(){
  if(!remote()||!player.name)return status('请从同一服务打开游戏并登记玩家名')
  try{
   const saved=localStorage.getItem(key)
   if(saved!==null&&!isTicket(saved))return status('无法读取联机名帖，请保留浏览器数据')
   ticket=saved||undefined
   const p=pending
   const data=await post({op:ticket?'stock':'account',ticket,name:player.name,...session(),check:p?.nonce})
   if(data.error)return status(data.error,true)
   if(!ticket){
    if(!isTicket(data.ticket))throw Error()
    try{localStorage.setItem(key,data.ticket)}
    catch{return status('无法写入本机名帖，请检查浏览器存储空间')}
    ticket=data.ticket
   }
   apply(data.account)
   if(p&&p===pending&&data.checked){remember(null);last='账本已核对 · '+data.checked}
   else if(!p)last=''
   changed()
   return true
  }catch{return status(offline,true)}
 }
 async function read(){
  if(writing)return false
  if(reading)return reading
  const start=()=>navigator.locks?navigator.locks.request(key,open):open()
  reading=(account?open():start()).finally(()=>{reading=null})
  return reading
 }
 async function dispatch(action){
  remember(action)
  const data=await post({...action,...session(),ticket})
  if(data.error){remember(null);return status(data.error)}
  apply(data.account);remember(null)
  last=data.message;changed()
  return true
 }
 async function redeem(){
  const q=account?.parcel
  if(!q)return status('没有待提的物品')
  const backup=JSON.parse(JSON.stringify(vault(s)))
  const transfer=receive(s,account.uid,q)
  if(!transfer.ok)return status(transfer.message)
  if(!api.save({inline:true})){
   s.modes.vault=backup
   return status('本机暂时无法保存。物品留在服务端，请检查存储空间和其他标签页后再提货。')
  }
  return dispatch({op:'received',seq:q.seq,nonce:attempt()})
 }
 async function write(op,params={}){
  if(writing||!account)return false
  if(pending&&op!=='retry')return status('请先核对上一笔流水')
  if(!pending&&op==='retry')return false
  writing=true;last='正在核对账本…';changed()
  try{
   if(reading)await reading
   if(op==='redeem')return await redeem()
   const action=op==='retry'?pending:fields({...params,op,nonce:attempt()})
   if(!action||!operations.includes(action.op))return false
   const ok=await dispatch(action)
   if(ok&&action.op==='collect'&&account.parcel)return await redeem()
   return ok
  }catch{return status(offline,true)}
  finally{writing=false;changed()}
 }
 return {read,write,get state(){return account},get ticket(){return ticket},get last(){return last},
  get down(){return disconnected},get pending(){return !!pending},get busy(){return writing}}
}
