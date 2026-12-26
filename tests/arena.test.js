import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms} from '../tools/rooms.mjs'
import {market} from '../tools/market.mjs'
import {canOpen} from '../src/arena-rules.js'
import {pads} from '../src/twin-flame.js'

// Recreate the room manager from the JSON wire between every operation, as on
// stateless hosts. No shared references, including the clock returned to peers.
function fixture(count=2){
 let now=400000,saved,seq=0
 const users=[]
 function call(i,op='pulse',args={}){
  const server=rooms(()=>now,null,'',saved)
  const response=server.process({op,name:'剑客'+i,id:users[0]?.id,secret:users[i]?.secret,...args})
  saved=JSON.parse(JSON.stringify(server.snapshot()))
  return JSON.parse(JSON.stringify(response))
 }
 const join=i=>users[i]=call(i,i?'join':'host',{color:'#927645',avatar:18+i})
 for(let i=0;i<count;i++)join(i)
 const duel=()=>call(0,'arena',{cmd:'duel',target:users[1].uid}).arena
 const send=(i,a,cmd,args={})=>call(i,'arena',{turn:a.turn,seq:++seq,cmd,...args})
 function raid(){
  let a=call(0,'arena',{cmd:'raid'}).arena
  for(let i=1;i<count;i++)a=send(i,a,'join').arena
  return send(0,a,'start').arena
 }
 return {users,call,duel,send,raid,join,advance:n=>now+=n,get now(){return now}}
}

test('演武 · 指名邀战须本人接受，撤回和失效邀约不可重放，第三人仅能旁观',()=>{
 const f=fixture(3),{call,send,duel,users}=f
 let a=duel()
 assert.equal(a.target,users[1].uid)
 assert.equal(send(2,a,'accept').arenaNotice,'target')
 assert.equal(send(0,a,'accept').arenaNotice,'target')
 assert.equal(send(1,a,'join').arenaNotice,'target')
 assert.equal(send(1,a,'withdraw').arena,null)
 const next=duel()
 assert.notEqual(next.turn,a.turn)
 assert.equal(send(1,a,'accept').arenaNotice,'stale')
 assert.equal(call(0,'arena',{cmd:'raid'}).arenaNotice,'busy')
 a=send(1,next,'accept').arena
 assert.equal(a.stage,'fight')
 assert.equal(send(2,a,'attack',{target:users[0].uid,damage:999999}).arenaNotice,'spectator')
 assert.equal(call(2,'arena',{secret:'invalid',turn:a.turn,cmd:'withdraw'}).code,'expired')
 const wire=JSON.stringify(call(2))
 for(const m of users.slice(0,2))assert.ok(!wire.includes(m.secret))
 assert.equal(call(0,'leave').left,true)
 a=call(1).arena
 assert.equal(a.stage,'done')
 assert.equal(a.winner,users[1].uid)
 assert.equal(a.reason,'withdraw')
 assert.ok(a.players.every(p=>!p.loot))
 assert.equal(canOpen(a,f.now),false)
 f.advance(2600)
 assert.equal(canOpen(a,f.now),true)
})

test('演武 · 组队人数、发起权、撤离、倒计时和攻击时钟均由服务器裁定',()=>{
 const f=fixture(3),{call,send}=f
 let a=call(0,'arena',{cmd:'raid',hp:1,enemy:0,winner:'team',loot:{coin:999}}).arena
 assert.equal(send(0,a,'start').arenaNotice,'friends')
 a=send(1,a,'join').arena
 assert.equal(send(1,a,'join').arena.players.length,2)
 assert.equal(send(1,a,'start').arenaNotice,'leader')
 a=send(1,a,'withdraw').arena
 assert.equal(a.players.length,1)
 send(1,a,'join')
 a=send(0,a,'start').arena
 assert.equal(a.players.length,2)
 assert.equal(send(2,a,'join').arenaNotice,'spectator')
 assert.equal(send(0,a,'burst',{chi:100,now:f.now+5000}).arenaNotice,'countdown')
 f.advance(4000)
 assert.equal(send(0,a,'burst').arenaNotice,'charge')
 a=send(0,a,'attack',{seq:1000,at:f.now-45000,power:99999,target:'king'}).arena
 assert.equal(a.players[0].damage,0)
 const first=a.players[0].cast
 f.advance(1200)
 a=send(0,a,'attack',{seq:1000}).arena
 assert.ok(first.to>first.from)
 assert.equal(a.players[0].hits,1)
 assert.equal(a.players[0].damage,16)
 assert.equal(a.players[0].cast,null)
 assert.equal(a.enemy,a.total-16)
 assert.equal(send(0,a,'dodge',{seq:1001}).arena.players[0].action.kind,'dodge')
 assert.equal(send(0,a,'dodge',{seq:1002}).arenaNotice,'wait')
})

test('演武 · 六人同场，互相接应可打断蓄势，战果同局去重并可重开',()=>{
 const f=fixture(6),{send,call,users}=f
 let a=f.raid()
 assert.equal(a.players.length,6)
 assert.equal(a.total,6*1120)
 for(let tick=0;tick<200&&a.stage==='fight';tick++){
  f.advance(380)
  for(let i=0;i<6;i++){
   a=call(i).arena
   if(a.stage!=='fight')break
   const p=a.players[i],h=a.hazard
   if(h&&h.to-f.now<970&&(!h.target||h.target===p.uid)&&p.dodgeReady<=f.now)a=send(i,a,'dodge').arena
   else if(p.chi===100&&!p.charged)a=send(i,a,'burst').arena
   else a=send(i,a,'attack',{held:true}).arena
  }
 }
 assert.equal(a.winner,'team')
 assert.ok(a.combo>1)
 assert.equal(a.players.reduce((n,p)=>n+p.damage,0),a.total)
 for(let i=0;i<6;i++){
  assert.equal(a.players[i].uid,users[i].uid)
  assert.ok(a.players[i].damage>0)
  const r=call(i).arenaReceipt
  assert.equal(r.turn,a.turn)
  assert.deepEqual(r.loot,{coin:18,seal:1,ember:1})
  assert.deepEqual(call(i).arenaReceipt,r)
  assert.equal(call(i,'pulse',{receipt:r.turn}).arenaReceipt,null)
  assert.equal(call(i).arenaReceipt,null)
 }
 f.advance(3000)
 const second=call(0,'arena',{cmd:'raid'}).arena
 assert.equal(second.players.length,1)
 assert.equal(second.stage,'ready')
 assert.notEqual(second.turn,a.turn)
 assert.equal(send(1,a,'join').arenaNotice,'stale')
})

test('演武 · 单按攻击会败，回春优先救起同伴，掉线超时不能继续出剑',()=>{
 const f=fixture(),{send,call}=f
 let a=f.raid(),rescued=false
 for(let tick=0;tick<200&&a.stage==='fight';tick++){
  f.advance(360)
  for(let i=0;i<2;i++){
   a=call(i).arena
   if(a.stage!=='fight')break
   const p=a.players[i],h=a.hazard
   if(i===0&&!a.players[1].hp&&!rescued&&p.chi>=50){
    a=send(i,a,'heal').arena
    assert.equal(a.players[1].hp,36)
    assert.equal(a.players[0].revives,1)
    rescued=true
   }else if(i===0&&h&&h.to-f.now<=920&&!rescued){
    if(p.dodgeReady<=f.now)a=send(i,a,'dodge').arena
    else if(p.guardReady<=f.now)a=send(i,a,'guard').arena
   }else a=send(i,a,'attack',{held:true}).arena
  }
 }
 assert.equal(rescued,true)
 assert.equal(a.winner,'king')
 assert.equal(call(0).arenaReceipt,null)
 f.advance(3000)
 a=f.raid()
 f.advance(4000)
 send(1,a,'attack',{held:true})
 f.advance(9500);call(0)
 f.advance(7000)
 a=call(0).arena
 assert.ok(a.players[1].left)
 assert.ok(a.players[1].hits<=2)
})

test('演武 · 格挡、闪避和九剑可逆转切磋，完全同拍的一剑可平局',()=>{
 for(const defense of [false,true]){
  const f=fixture(),{call,send}=f
  let a=send(1,f.duel(),'accept').arena
  for(let tick=0;tick<200&&a.stage==='fight';tick++){
   f.advance(350)
   for(let i=0;i<2;i++){
    a=call(i).arena
    if(a.stage!=='fight')break
    const p=a.players[i],h=a.players[1-i].cast
    if(defense&&!i&&h&&h.to-f.now<920&&p.guard<=f.now&&p.dodge<=f.now){
     if(p.dodgeReady<=f.now)a=send(i,a,'dodge').arena
     else if(p.guardReady<=f.now)a=send(i,a,'guard').arena
    }else if(defense&&!i&&p.chi===100&&!p.charged)a=send(i,a,'burst').arena
    else a=send(i,a,'attack',{held:true}).arena
   }
  }
  assert.equal(a.winner,defense?f.users[0].uid:'draw')
  if(defense){
   assert.ok(a.players[0].blocked&&a.players[0].escapes)
   assert.equal(call(0).arenaReceipt.loot.star,1)
   assert.equal(call(1).arenaReceipt.loot.coin,3)
  }else assert.equal(call(0).arenaReceipt.loot.coin,4)
 }
})

test('同游 · JSON 跨请求保存联机身份和双星合铸，过期房间可清理',()=>{
 let now=400000,snapshot
 const db=market(':memory:',()=>now)
 function run(v){
  const r=rooms(()=>now,db,'https://example.com/cn/',snapshot)
  const data=r.process(v)
  snapshot=JSON.parse(JSON.stringify(r.snapshot()))
  return data
 }
 try{
  const users=[]
  for(const [i,name] of ['阿离','星辰'].entries()){
   const {ticket}=run({op:'account',name})
   const {id,secret,uid}=run({op:i?'join':'host',...pads[i],name,ticket,id:users[0]?.id})
   users.push({id,secret,uid,ticket,name})
  }
  const call=(i,op='pulse',x={})=>run({...users[i],op,...pads[i],...x})
  const {flame}=call(0,'ignite')
  assert.ok(flame.turn)
  for(let i=0;i<4;i++){now+=390;call(0);call(1)}
  const hit={turn:flame.turn,stage:1}
  call(0,'hammer',hit)
  assert.equal(call(1,'hammer',hit).flame.stage,2)
  assert.equal(call(0).share,'https://example.com/cn/')
  assert.equal(call(0).peers[0].uid,users[1].uid)
  now+=31000
  assert.equal(call(0).code,'expired')
  assert.equal(snapshot.rooms.length,0)
 }finally{db.close()}
})

test('联机邀请 · 本机根路径、网页版、镜像和语言参数均保留，其他参数与非网页链接不接收',async()=>{
 const {serviceAddress}=await import('../src/fellowship.js')
 for(const url of [
  'http://127.0.0.1:4266/#crew=ABCD23',
  'https://example.org/cn/?lang=zh#crew=ABCD23',
  'https://example.org/en/?lang=it#crew=ABCD23',
  'https://example.org/jinghai-chronicles/cn/?lang=zh#crew=ABCD23',
  'https://example.org/jinghai-chronicles/en/?lang=fr#crew=ABCD23'
 ])assert.equal(serviceAddress(url),url)
 for(const url of ['file:///local','https://user:pass@example.org/','https://example.org/path/','https://example.org/en/?lang=it&ticket=fake','https://example.org/room'])assert.equal(serviceAddress(url),'')
})

test('同游战录 · 刷新重放战果不会二次入账，礼品有上限且本机档不含联机密钥',async()=>{
 const {deposit}=await import('../src/arena-session.js')
 const {fresh}=await import('../src/memory.js')
 const {stock}=await import('../src/vault.js')
 const s=fresh(),uid='afdc27891092'
 const receipt={turn:'7a'.repeat(10),mode:'raid',winner:'team',loot:{coin:999,seal:3,ember:5,ink:9},combo:2,secret:'do-not-save'}
 const before=stock(s,'coin')
 assert.equal(deposit(s,uid,receipt).gifts.length,3)
 assert.equal(stock(s,'coin'),before+18)
 assert.equal(stock(s,'seal'),1)
 const copy=JSON.parse(JSON.stringify(s))
 assert.equal(deposit(copy,uid,receipt).duplicate,true)
 assert.equal(copy.modes.arena.raids,1)
 assert.equal(copy.modes.arena.combos,2)
 assert.equal(stock(copy,'coin'),before+18)
 assert.ok(!JSON.stringify(copy).includes('do-not-save'))
 assert.ok(!JSON.stringify(copy).includes(uid))
 assert.equal(deposit(copy,uid,{...receipt,turn:'bad'}),null)
})
