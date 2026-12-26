import {nickname,sameName} from '../src/identity.js'
import {inForge,padAt,canStrike} from '../src/twin-flame.js'
import {cleanWings} from '../src/wing-rules.js'
import {arenaStep} from '../src/arena-rules.js'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const bytes=n=>globalThis.crypto.getRandomValues(new Uint8Array(n))
const token=n=>Array.from(bytes(n),x=>x.toString(16).padStart(2,'0')).join('')
const code=()=>Array.from(bytes(6),x=>alphabet[x&31]).join('')
const encoder=new TextEncoder()
const clip=(x,lo,hi)=>Number.isFinite(x)?Math.max(lo,Math.min(x,hi)):0
const shopOps=['account','stock','list','buy','cancel','gift','invite','accept','remove','collect','received']
function presence(v){
 return {x:clip(v.x,-135,135),y:clip(v.y,-15,101),z:clip(v.z,-178,112),yaw:clip(v.yaw,-10000,10000),run:clip(v.run,0,1),
  mode:['wing','sword','horse','crane','qilin','pegasus','dragon','sit','lie','side','boat','dive','away','walk'].includes(v.mode)?v.mode:'walk',
  ...(v.mode==='wing'?{wing:cleanWings(v.wing)}:{}),
  color:typeof v.color==='string'&&/^#[a-f\d]{6}$/i.test(v.color)?v.color:'#cc4334',
  avatar:Number.isInteger(v.avatar)&&v.avatar>=16&&v.avatar<=62?v.avatar:0,
  lantern:v.lantern===true,coat:Number.isInteger(v.coat)?clip(v.coat,0,3):0}
}
// The server decides who stepped on each pad, how long they stayed, which
// previous participants may swap sides, and who receives a reward. Clock,
// pad id, completion, item balances and other arbitrary client fields are ignored.
function watchStep(me,t){
 const side=['walk','sit'].includes(me.view.mode)?padAt(me.view):-1
 if(me.side!==side||t-me.at>4000){me.since=t;me.samples=0}
 me.side=side;me.samples++
 me.at=t
}
const steady=(m,t)=>m.side>=0&&m.samples>=3&&t-m.since>=1000&&t-m.at<4000
function twin(room,me,op,v,t,shop){
 let f=room.flame
 const team=[...room.values()]
 if(f){
  if(f.end<=t||room.size<2&&f.stage<3)f=room.flame=null
  else if(f.stage<3){
   for(const id of Object.keys(f.hits)){
    const ally=team.find(m=>m.uid===id)
    if(!ally||!steady(ally,t)||ally.side!==f.hits[id]||t-f.beats[id]>10000)delete f.hits[id]
   }
   if(f.stage===2&&Object.keys(f.first).some(id=>!team.some(m=>m.uid===id))){
    f.stage=1;f.first={};f.hits={};f.beats={}
   }
  }
 }
 let notice=''
 if(op==='ignite'){
  if(room.size<2)notice='需要至少两位在同一队的玩家'
  else if(f&&f.stage<3)notice='炉火已经点亮，走上阵位吧'
  else if(!inForge(me.view)||!['walk','sit'].includes(me.view.mode))notice='请先到赤霄炉前落地'
  else if(!f||t-f.done>5000){
   f=room.flame={stage:1,turn:token(8),end:t+150000,hits:{},beats:{},first:{},rewards:[]}
  }else notice='合铸刚刚完成，请稍候'
 }
 if(op==='hammer'){
  const uid=me.uid
  if(!f||f.stage===3||v.turn!==f.turn||v.stage!==f.stage)notice='炉火已变化，看看当前阵位'
  else if(!steady(me,t))notice='请在阵中站稳一秒'
  else if(!canStrike(f,uid,me.side))notice='第二轮要交换彼此的阵位'
  else{
   f.hits[uid]=me.side;f.beats[uid]=t
   const sides=Object.values(f.hits)
   if(sides.includes(0)&&sides.includes(1)){
    if(f.stage===1){
     f.stage=2;f.first=f.hits;f.hits={};f.beats={}
    }else{
     const ids=Object.keys(f.hits)
     f.rewards=shop?shop.award(ids,f.hits):[]
     f.stage=3;f.end=t+15000;f.done=t
    }
   }
  }
 }
 return {notice,flame:f?{turn:f.turn,stage:f.stage,hits:{...f.hits},first:{...f.first},
  ready:team.filter(m=>steady(m,t)).map(m=>m.uid),rewards:f.rewards,remaining:Math.ceil((f.end-t)/1000),
  beat:f.hits[me.uid]==null?0:Math.ceil((f.beats[me.uid]+10000-t)/1000)}:null}
}
// Six visitors per room. Account tickets and ephemeral room secrets never
// appear in a peer view or public invitation link.
export function rooms(now=Date.now,shop=null,share='',saved=null){
 const live=new Map(),rates=new Map()
 // Only a trusted server store may hydrate this private snapshot. It holds
 // membership secrets, unlike the filtered view sent to a room member.
 for(const {id,members,flame,arena} of saved?.rooms||[]){
  const room=new Map(members)
  room.flame=flame;room.arena=arena
  live.set(id,room)
 }
 function snapshot(){
  return {rooms:Array.from(live,([id,r])=>({id,members:[...r],flame:r.flame||null,arena:r.arena||null}))}
 }
 function sweep(){
  const t=now()
  for(const [id,room] of live){
   for(const [secret,m] of room)if(t-m.at>30000)room.delete(secret)
   if(!room.size)live.delete(id)
  }
  for(const [address,bucket] of rates)if(t-bucket.at>60000)rates.delete(address)
 }
 function process(v){
  sweep()
  if(!v||typeof v!=='object'||Array.isArray(v))return {error:'请求无效'}
  let {op,id,secret}=v,me
  let room=live.get(id)
  if(shop&&shopOps.includes(op)){
   const member=room?.get(secret)
   // A leaked room code alone cannot authorize a trade on behalf of a teammate.
   const peers=member&&shop.auth(v.ticket)?.uid===member.uid?[...room.values()].map(m=>m.uid):[]
   return shop.handle(v,peers)
  }
  if(op==='host'||op==='join'){
   const name=nickname(v.name)
   if(!name)return {error:'请先填写玩家名'}
   const account=shop?.auth(v.ticket)
   if(shop&&(!account||account.name!==name))return {error:'请先连接个人联机名册'}
   if(account)for(const active of live.values()){
    if([...active.values()].some(m=>m.uid===account.uid))return {error:'这位玩家已在队中，请在原页面离队，或等 30 秒后再试。'}
   }
   if(op==='host'){
    if(live.size>=64)return {error:'房间暂时满了'}
    do{id=code()}while(live.has(id))
    room=new Map();live.set(id,room)
   }
   if(!room)return {error:'没有找到房间，请核对同游码'}
   if(room.size>=6)return {error:'小队已满，最多六人'}
   if([...room.values()].some(m=>sameName(m.name,name)))return {error:'队里已有同名玩家，请换个名字'}
   secret=token(24)
   me={uid:account?.uid||token(6),name,salute:0}
   room.set(secret,me)
  }else{
   me=room?.get(secret)
   if(!me)return {error:'同游已结束，可以重新加入',code:'expired'}
   if(op==='leave'){
    room.delete(secret)
    if(!room.size)live.delete(id)
    else arenaStep(room,[...room.values()],me.uid,v,now())
    return {left:true}
   }
   if(!['pulse','ignite','hammer','arena'].includes(op))return {error:'未知请求'}
  }
  const t=now()
  me.view=presence(v)
  watchStep(me,t)
  if(v.wave===true)me.salute=t+4200
  const match=twin(room,me,op,v,t,shop)
  const combat=arenaStep(room,[...room.values()],me.uid,v,t)
  return {id,secret,uid:me.uid,share,revision:shop?.revision(me.uid),...match,...combat,
   peers:[...room.values()].filter(m=>m!==me).map(m=>({...m.view,name:m.name,uid:m.uid,wave:m.salute>t}))}
 }
 async function handle(req,res){
  function reply(status,data){
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
   res.end(JSON.stringify(data))
  }
  const h=req.headers
  if(req.method!=='POST'||h['content-type']!=='application/json'||(h.origin&&h.origin!=='http://'+h.host&&h.origin!=='https://'+h.host))return reply(403,{error:'请从同一个游戏服务进入'})
  if(Number(h['content-length'])>2048)return reply(413,{error:'数据过长'})
  const address=req.socket.remoteAddress,t=now()
  let bucket=rates.get(address)
  if(!bucket||t-bucket.at>60000){bucket={at:t,requests:0,enrollments:0};rates.set(address,bucket)}
  if(++bucket.requests>6000)return reply(429,{error:'操作过于频繁，请稍后重试'})
  let v
  try{
   let buf=''
   req.setEncoding('utf8')
   for await(const piece of req){
    buf+=piece
    if(encoder.encode(buf).byteLength>2048)return reply(413,{error:'数据过长'})
   }
   v=JSON.parse(buf)
  }catch{return reply(400,{error:'请求无效'})}
  if(v?.op==='account'&&v.ticket==null&&++bucket.enrollments>24)return reply(429,{error:'本分钟名帖已发完，请稍后再来'})
  try{reply(200,process(v))}
  catch{if(!res.headersSent)reply(503,{error:'暂时无法核对账本，请稍后重试'})}
 }
 return {sweep,process,handle,snapshot}
}
