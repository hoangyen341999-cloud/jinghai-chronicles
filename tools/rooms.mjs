import {randomBytes,randomInt} from 'node:crypto'
import {nickname,sameName} from '../src/identity.js'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
const clip=(x,lo,hi)=>Number.isFinite(x)?Math.max(lo,Math.min(x,hi)):0
function presence(v){
 return {x:clip(v.x,-135,135),y:clip(v.y,-15,101),z:clip(v.z,-178,112),yaw:clip(v.yaw,-10000,10000),run:clip(v.run,0,1),
  mode:['wing','sword','horse','crane','qilin','pegasus','dragon','sit','lie','side','boat','dive','away','walk'].includes(v.mode)?v.mode:'walk',
  color:typeof v.color==='string'&&/^#[a-f\d]{6}$/i.test(v.color)?v.color:'#cc4334',
  avatar:Number.isInteger(v.avatar)&&v.avatar>=16&&v.avatar<=62?v.avatar:0,
  coat:Number.isInteger(v.coat)?clip(v.coat,0,3):0}
}
// Six visitors per ephemeral room. Names are labels, never credentials.
export function rooms(now=Date.now){
 const live=new Map()
 function sweep(){
  for(const [id,room] of live){
   for(const [secret,m] of room)if(now()-m.at>30000)room.delete(secret)
   if(!room.size)live.delete(id)
  }
 }
 function process(v){
  sweep()
  if(!v||typeof v!=='object')return {error:'请求无效'}
  let {op,id,secret}=v,me
  let room=live.get(id)
  if(op==='host'||op==='join'){
   const name=nickname(v.name)
   if(!name)return {error:'请先填写玩家名'}
   if(op==='host'){
    if(live.size>=64)return {error:'房间暂时满了'}
    do{id=code()}while(live.has(id))
    room=new Map();live.set(id,room)
   }
   if(!room)return {error:'没有找到房间，请核对同游码'}
   if(room.size>=6)return {error:'小队已满，最多六人'}
   if([...room.values()].some(m=>sameName(m.name,name)))return {error:'队里已有同名玩家，请换个名字'}
   secret=randomBytes(24).toString('hex')
   me={uid:randomBytes(6).toString('hex'),name,salute:0}
   room.set(secret,me)
  }else{
   me=room?.get(secret)
   if(!me)return {error:'同游已结束，可以重新加入'}
   if(op==='leave'){
    room.delete(secret)
    if(!room.size)live.delete(id)
    return {left:true}
   }
   if(op!=='pulse')return {error:'未知请求'}
  }
  me.at=now();me.view=presence(v)
  if(v.wave===true)me.salute=me.at+4200
  return {id,secret,peers:[...room.values()].filter(m=>m!==me).map(m=>({...m.view,name:m.name,uid:m.uid,wave:m.salute>now()}))}
 }
 async function handle(req,res){
  function reply(status,data){
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
   res.end(JSON.stringify(data))
  }
  const h=req.headers
  if(req.method!=='POST'||h['content-type']!=='application/json'||(h.origin&&h.origin!=='http://'+h.host&&h.origin!=='https://'+h.host))return reply(403,{error:'请从本机或同一局域网打开游戏'})
  try{
   let buf=''
   req.setEncoding('utf8')
   for await(const piece of req){
    buf+=piece
    if(buf.length>1536)return reply(413,{error:'数据过长'})
   }
   reply(200,process(JSON.parse(buf)))
  }catch{if(!res.headersSent)reply(400,{error:'请求无效'})}
 }
 return {sweep,process,handle}
}
