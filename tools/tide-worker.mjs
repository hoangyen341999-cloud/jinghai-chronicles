import {rooms} from './rooms.mjs'
import {seaLedger,digest} from './sea-ledger.mjs'

const mirror='https://hoangyen341999-cloud.github.io'
const shopOps=new Set(['account','stock','list','buy','cancel','gift','invite','accept','remove','collect','received'])
const allowed=new Set([...shopOps,'host','join','leave','pulse','arena','hammer','ignite'])
const limits=new Map()
const good=(x,re)=>typeof x==='string'&&re.test(x)
const code=/^[A-Z2-9]{6}$/
const nonce=/^[a-f0-9]{32}$/
const MAX=2600
function limited(client,enrolling){
 const now=Date.now()
 if(limits.size>10000)limits.clear()
 let b=limits.get(client)
 if(!b||b.until<now)limits.set(client,b={until:now+60000,n:0,enrolled:0})
 return ++b.n>3600||(enrolling&&++b.enrolled>30)
}
// Keep room and ledger reads consistent without an in-memory room master.
// Heartbeats look up just one room and the caller's latest market revision.
const sessionSql=`WITH room AS (SELECT * FROM atlas WHERE id=?1)
 SELECT * FROM room UNION ALL SELECT * FROM atlas WHERE id IN
 (SELECT 'p:'||json_extract(j.value,'$[1].uid') FROM room,json_each(room.data,'$.members') j WHERE json_extract(j.value,'$[0]')=?2 OR ?3=1)`
const linkedSql=`WITH mine AS (SELECT * FROM atlas WHERE token=?1),
 wanted AS (SELECT ?2 AS id UNION SELECT 'r:'||json_extract(data,'$.room') FROM mine),
 active AS (SELECT * FROM atlas WHERE id IN (SELECT id FROM wanted)),
 roster AS (
 SELECT id FROM mine UNION SELECT id FROM active
 UNION SELECT 'p:'||json_extract(j.value,'$[1].uid') FROM active,json_each(active.data,'$.members') j
 UNION SELECT 'p:'||json_extract(j.value,'$.uid') FROM mine,json_each(mine.data,'$.friends') j WHERE ?4=1
 UNION SELECT 't:'||substr(id,3)||':'||?3 FROM mine)
 SELECT * FROM atlas WHERE id IN (SELECT id FROM roster)`
const collision=/generation|UNIQUE constraint failed: atlas.id|SQLITE_BUSY|database is locked/i
const conflict='操作过于频繁，请稍后重试'
async function exchange(db,v,share,hash){
 const time=Date.now(),shop=shopOps.has(v.op),joining=['host','join'].includes(v.op)
 const id=good(v.id,code)&&v.op!=='host'?'r:'+v.id:'r:_'
 const pin=good(v.secret,/^[a-f0-9]{48}$/)?v.secret:''
 const receiptKey=good(v.nonce,nonce)?v.nonce:good(v.check,nonce)?v.check:''
 const found=shop||joining
  ? await db.prepare(linkedSql).bind(hash,id,receiptKey,shop?1:0).all()
  : await db.prepare(sessionSql).bind(id,pin,v.op==='hammer'?1:0).all()
 const players=new Map(),rows=new Map(),snapshot={rooms:[]}
 let me,receipt
 for(const row of found.results){
  rows.set(row.id,row)
  const value=JSON.parse(row.data)
  if(row.id.startsWith('r:'))snapshot.rooms.push(value)
  else if(row.id.startsWith('p:')){
   players.set(value.uid,value)
   if(hash&&row.token===hash)me=value
  }else receipt=value
 }
 const ledger=seaLedger({players,me,ticket:hash?v.ticket:null,receipt,time})
 const server=rooms(()=>time,ledger,share,snapshot)
 const result=server.process(v)
 if(result.error)return result
 const batch=[]
 function write(key,value,token=null){
  const data=JSON.stringify(value)
  const row=rows.get(key)
  if(row){
   // Violating this CHECK aborts ALL writes, including receipts and rewards.
   batch.push(db.prepare('UPDATE atlas SET data=?,stamp=?,rev=CASE WHEN rev=? THEN rev+1 ELSE -1 END WHERE id=?').bind(data,time,row.rev,key))
  }else{
   batch.push(db.prepare('INSERT INTO atlas(id,rev,data,stamp,token) VALUES(?,0,?,?,?)').bind(key,data,time,token))
  }
 }
 if(!shop){
  const rid=result.id||v.id
  const live=server.snapshot().rooms.find(r=>r.id===rid)
  write('r:'+rid,live||{id:rid,members:[]})
  if(joining&&me){me.room=rid;ledger.dirty.add(me.uid)}
  if(v.op==='leave'){
   const p=players.values().next().value
   if(p&&p.room===rid){p.room='';ledger.dirty.add(p.uid)}
  }
 }
 for(const uid of ledger.dirty)write('p:'+uid,players.get(uid),result.ticket?await digest(result.ticket):null)
 if(ledger.record)write('t:'+me.uid+':'+receiptKey,ledger.record)
 if(v.op==='host')batch.push(db.prepare("DELETE FROM atlas WHERE id IN (SELECT id FROM atlas WHERE id>='r:' AND id<'s:' AND stamp<? LIMIT 24)").bind(time-3600000))
 if(batch.length)await db.batch(batch)
 return result
}
export async function run(db,v,share){
 if(!v||!allowed.has(v.op)||typeof v!=='object'||Array.isArray(v))return {error:'请求无效'}
 const hash=good(v.ticket,/^[a-f0-9]{64}$/)?await digest(v.ticket):''
 for(let n=0;n<9;n++){
  try{return await exchange(db,v,share,hash)}
  catch(e){
   if(!collision.test(e.message))throw e
   await new Promise(done=>setTimeout(done,Math.floor(Math.random()*(10+12*n))))
  }
 }
 return {error:conflict}
}
export async function endpoint(request,db){
 const url=new URL(request.url),origin=request.headers.get('origin')
 const head={'cache-control':'no-store','content-type':'application/json; charset=utf-8','x-content-type-options':'nosniff','vary':'Origin'}
 const reply=(status,payload)=>new Response(payload?JSON.stringify(payload):null,{status,headers:head})
 if(origin&&origin!==url.origin&&origin!==mirror)return reply(403,{error:'请从同一个游戏服务进入'})
 if(origin===mirror)Object.assign(head,{'access-control-allow-origin':mirror,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'Content-Type','access-control-max-age':'3600'})
 if(request.method==='OPTIONS')return reply(204)
 if(request.method!=='POST'||request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(403,{error:'请求无效'})
 if(Number(request.headers.get('content-length'))>MAX)return reply(413,{error:'数据过长'})
 let v
 try{
  const reader=request.body.getReader(),decoder=new TextDecoder()
  let body='',size=0
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   if((size+=value.length)>MAX){await reader.cancel();return reply(413,{error:'数据过长'})}
   body+=decoder.decode(value,{stream:true})
  }
  v=JSON.parse(body+decoder.decode())
 }catch{return reply(400,{error:'请求无效'})}
 if(limited(request.headers.get('CF-Connecting-IP')||'local',v?.op==='account'&&v.ticket==null))return reply(429,{error:conflict})
 const locale=url.searchParams.get('lang')
 const language=/^(en|zh|ko|ja|es|pt|fr|de|it|ru|ar|hi|id|vi|th)$/.test(locale)?locale:'zh'
 const share=(origin===mirror?mirror+'/jinghai-chronicles':url.origin)+(language==='zh'?'/cn/':'/en/')+'?lang='+language
 try{return reply(200,await run(db,v,share))}
 catch(error){
  console.error('Tide service:',String(error.message).split(' at ')[0].slice(0,110))
  return reply(503,{error:'暂时无法核对账本，请稍后重试'})
 }
}
