// One authoritative stock ledger per server. Nothing here reads the local save.
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {nickname} from '../src/identity.js'
import {ware,wares} from '../src/vault.js'

const token=n=>randomBytes(n).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const integer=(n,max)=>Number.isSafeInteger(n)&&n>0&&n<=max
class Invalid extends Error{}
function check(value,reason='请求无效'){if(!value)throw new Invalid(reason)}
const publicId=v=>typeof v==='string'&&/^[a-f0-9]{12}$/.test(v)
const fail='请在原来的浏览器和网址打开同游，或新建本机玩家'
const maxStack=99999
export function market(path=':memory:',now=Date.now){
 const db=new DatabaseSync(path)
 db.exec(`
  PRAGMA busy_timeout=2500;
  PRAGMA foreign_keys=ON;
  PRAGMA journal_mode=WAL;
  PRAGMA synchronous=FULL;
  CREATE TABLE IF NOT EXISTS players(
   uid TEXT PRIMARY KEY, secret_hash TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
   coin INTEGER NOT NULL DEFAULT 36 CHECK(coin BETWEEN 0 AND 999999999),
   revision INTEGER NOT NULL DEFAULT 0, last_award INTEGER, parcel INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE TABLE IF NOT EXISTS inventory(
   uid TEXT NOT NULL REFERENCES players, item TEXT NOT NULL,
   n INTEGER NOT NULL CHECK(n BETWEEN 0 AND 99999), PRIMARY KEY(uid,item)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS offers(
   id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES players, item TEXT NOT NULL,
   n INTEGER NOT NULL CHECK(n BETWEEN 1 AND 9), price INTEGER NOT NULL CHECK(price BETWEEN 1 AND 500),
   posted INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS owner ON offers(uid);
  CREATE TABLE IF NOT EXISTS parcels(
   uid TEXT PRIMARY KEY REFERENCES players, seq INTEGER NOT NULL, item TEXT NOT NULL, n INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS contacts(
   sender TEXT NOT NULL REFERENCES players, recipient TEXT NOT NULL REFERENCES players,
   accepted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(sender,recipient), CHECK(sender<>recipient)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS contacts_to ON contacts(recipient);
  CREATE TABLE IF NOT EXISTS ledger(
   num INTEGER PRIMARY KEY, uid TEXT NOT NULL REFERENCES players, note TEXT NOT NULL, at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS transactions_by_owner ON ledger(uid,num DESC);
  CREATE TABLE IF NOT EXISTS receipts(
   uid TEXT NOT NULL REFERENCES players, nonce TEXT NOT NULL, request TEXT NOT NULL, message TEXT NOT NULL,
   PRIMARY KEY(uid,nonce)
  ) STRICT;
 `)
 const statements=new Map()
 function sql(query){
  if(!statements.has(query))statements.set(query,db.prepare(query))
  return statements.get(query)
 }
 function transaction(job){
  db.exec('BEGIN IMMEDIATE')
  try{const result=job();db.exec('COMMIT');return result}
  catch(e){db.exec('ROLLBACK');throw e}
 }
 const player=uid=>sql('SELECT uid,name,coin,revision,last_award FROM players WHERE uid=?').get(uid)
 const auth=ticket=>typeof ticket==='string'&&/^[a-f0-9]{64}$/.test(ticket)
  ?sql('SELECT uid,name,revision FROM players WHERE secret_hash=?').get(digest(ticket)):null
 function note(uid,message){
  sql('INSERT INTO ledger(uid,note,at) VALUES(?,?,?)').run(uid,message,now())
  sql('UPDATE players SET revision=revision+1 WHERE uid=?').run(uid)
  return message
 }
 function register(name){
  const uid=token(6),ticket=token(32)
  sql('INSERT INTO players(uid,secret_hash,name) VALUES(?,?,?)').run(uid,digest(ticket),name)
  for(const {id} of wares)sql('INSERT INTO inventory(uid,item,n) VALUES(?,?,?)').run(uid,id,['wind','star'].includes(id)?2:id==='pearl'?1:0)
  note(uid,'初到集市 · 乘风符、流星砂各二，鲛人珠一，贝钱 36')
  return {uid,ticket}
 }
 function contacts(uid){
  return sql(`SELECT p.uid,p.name,c.accepted,c.sender= ? AS outgoing
   FROM contacts c JOIN players p ON p.uid=CASE WHEN sender=? THEN recipient ELSE sender END
   WHERE sender=? OR recipient=? ORDER BY c.accepted DESC,p.name`).all(uid,uid,uid,uid)
 }
 const isFriend=(uid,to)=>sql('SELECT 1 FROM contacts WHERE accepted=1 AND ((sender=? AND recipient=?) OR (sender=? AND recipient=?))').get(uid,to,to,uid)
 function snapshot(uid,peers){
  const me=player(uid),friends=contacts(uid)
  const visible=new Set([uid,...peers,...friends.filter(f=>f.accepted).map(f=>f.uid)])
  const offers=[]
  for(const id of visible){
   offers.push(...sql('SELECT o.*,p.name FROM offers o JOIN players p USING(uid) WHERE o.uid=?').all(id))
  }
  offers.sort((a,b)=>b.posted-a.posted)
  const box=Object.fromEntries(sql('SELECT item,n FROM inventory WHERE uid=?').all(uid).map(({item,n})=>[item,n]))
  const history=sql('SELECT num,note,at FROM ledger WHERE uid=? ORDER BY num DESC LIMIT 16').all(uid)
  const parcel=sql('SELECT seq,item,n FROM parcels WHERE uid=?').get(uid)||null
  return {uid,name:me.name,coin:me.coin,revision:me.revision,box,history,offers,parcel,friends}
 }
 const free=(uid,item)=>sql('SELECT n FROM inventory WHERE uid=? AND item=?').get(uid,item)?.n||0
 function roomFor(uid,item,n){
  const reserve=sql('SELECT coalesce(sum(n),0) AS n FROM offers WHERE uid=? AND item=?').get(uid,item).n
  return free(uid,item)+reserve+n<=maxStack
 }
 function move(uid,item,n){
  check(free(uid,item)+n>=0,'联机库存不足')
  if(n>0)check(roomFor(uid,item,n),'库存已满，暂不能收货')
  sql('UPDATE inventory SET n=n+? WHERE uid=? AND item=?').run(n,uid,item)
 }
 function pay(uid,amount){
  const total=player(uid).coin+amount
  check(total>=0,'联机贝钱不足，试试合铸或出售物品')
  check(total<=999999999,'对方贝钱已满')
  sql('UPDATE players SET coin=? WHERE uid=?').run(total,uid)
 }
 function meet(uid,v,peers){
  const {op,to}=v
  check(publicId(to)&&uid!==to,'请选择一位同行者')
  const other=contacts(uid).find(q=>q.uid===to)
  const me=player(uid)
  if(op==='invite'){
   check(peers.includes(to),'只能向同队玩家递交名帖')
   check(!other,'已有名帖，请先刷新名册')
   check(contacts(uid).length<36&&contacts(to).length<36,'好友名册已满，请先整理')
   sql('INSERT INTO contacts(sender,recipient) VALUES(?,?)').run(uid,to)
   note(to,me.name+' 想加你为好友')
   return note(uid,'已向 '+player(to).name+' 递交名帖')
  }
  check(other,'名帖已变更，请刷新')
  if(op==='accept'){
   check(!other.outgoing&&!other.accepted,'对方还没有递交名帖')
   sql('UPDATE contacts SET accepted=1 WHERE sender=? AND recipient=?').run(to,uid)
   note(to,me.name+' 接受了你的名帖')
   return note(uid,'与 '+other.name+' 成为好友')
  }
  sql('DELETE FROM contacts WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)').run(uid,to,to,uid)
  note(to,other.accepted?'与 '+me.name+' 已解除好友关系':'与 '+me.name+' 的名帖已收回')
  return note(uid,other.accepted?'已解除好友关系':'名帖已收回')
 }
 function change(uid,v,peers){
  const {op,item,n,price,offer,to,seq}=v
  if(['invite','accept','remove'].includes(op))return meet(uid,v,peers)
  if(op==='received'){
   check(integer(seq,Number.MAX_SAFE_INTEGER))
   check(sql('DELETE FROM parcels WHERE uid=? AND seq=?').run(uid,seq).changes,'已提货或提货号有误')
   return note(uid,'第 '+seq+' 包物品已存入本机百宝箱')
  }
  if(op==='buy'||op==='cancel'){
   check(typeof offer==='string'&&/^[a-f0-9]{24}$/.test(offer))
   const lot=sql('SELECT * FROM offers WHERE id=?').get(offer)
   check(lot,'这笔货已经成交或撤回')
   const title=ware(lot.item).name+' ×'+lot.n
   if(op==='cancel'){
    check(lot.uid===uid,'只能撤回自己的货品')
    sql('DELETE FROM offers WHERE id=?').run(offer)
    move(uid,lot.item,lot.n)
    return note(uid,'撤回 · '+title)
   }
   check(uid!==lot.uid,'自己的货品可以撤回')
   check(peers.includes(lot.uid)||isFriend(uid,lot.uid),'卖家已不在队里，请先加好友')
   // Price and size come from escrow. The buyer never dictates the debit.
   const total=lot.n*lot.price
   pay(uid,-total);pay(lot.uid,total)
   move(uid,lot.item,lot.n)
   sql('DELETE FROM offers WHERE id=?').run(offer)
   note(lot.uid,player(uid).name+' 买走'+title+' · 贝钱 +'+total)
   return note(uid,'买入 '+player(lot.uid).name+' 的'+title+' · 贝钱 −'+total)
  }
  const w=ware(item)
  check(w&&integer(n,9),'请选择物品和 1 至 9 件的数量')
  const title=w.name+' ×'+n
  if(op==='list'){
   check(integer(price,500),'单价应为 1 至 500 的整数')
   check(sql('SELECT count(*) AS n FROM offers WHERE uid=?').get(uid).n<8,'最多同时上架八笔')
   move(uid,item,-n)
   sql('INSERT INTO offers(id,uid,item,n,price,posted) VALUES(?,?,?,?,?,?)').run(token(12),uid,item,n,price,now())
   return note(uid,'上架 · '+title+' · 合计 '+price*n+' 贝钱')
  }
  if(op==='gift'){
   check(publicId(to)&&uid!==to&&(peers.includes(to)||isFriend(uid,to)),'请选择同队玩家或好友')
   move(uid,item,-n);move(to,item,n)
   note(to,player(uid).name+' 赠你 '+title)
   return note(uid,'赠予 '+player(to).name+' · '+title)
  }
  check(op==='collect','未知交易')
  check(!sql('SELECT 1 FROM parcels WHERE uid=?').get(uid),'请先领取上一包物品')
  move(uid,item,-n)
  sql('UPDATE players SET parcel=parcel+1 WHERE uid=?').run(uid)
  sql('INSERT INTO parcels SELECT uid,parcel,?,? FROM players WHERE uid=?').run(item,n,uid)
  return note(uid,'待提货 · '+title)
 }
 function operate(v,peers=[]){
  if(v.op==='account'&&v.ticket==null){
   const name=nickname(v.name)
   check(name,'请先填写玩家名')
   return transaction(()=>{
    const {uid,ticket}=register(name)
    return {ticket,account:snapshot(uid,peers)}
   })
  }
  const me=auth(v.ticket)
  check(me&&(!v.name||me.name===v.name),fail)
  const {uid}=me
  if(v.op==='account'||v.op==='stock'){
   const receipt=typeof v.check==='string'?sql('SELECT message FROM receipts WHERE uid=? AND nonce=?').get(uid,v.check):null
   return {account:snapshot(uid,peers),checked:receipt?.message||''}
  }
  const {op,nonce,item,n,price,offer,to,seq}=v
  check(typeof nonce==='string'&&/^[a-f0-9]{32}$/.test(nonce),'缺少交易流水号')
  const request=JSON.stringify([op,item,n,price,offer,to,seq])
  return transaction(()=>{
   const seen=sql('SELECT request,message FROM receipts WHERE uid=? AND nonce=?').get(uid,nonce)
   if(seen){
    check(seen.request===request,'流水号已用于其他交易，请刷新')
    return {duplicate:true,message:seen.message,account:snapshot(uid,peers)}
   }
   const message=change(uid,v,peers)
   sql('INSERT INTO receipts(uid,nonce,request,message) VALUES(?,?,?,?)').run(uid,nonce,request,message)
   return {message,account:snapshot(uid,peers)}
  })
 }
 function award(uids,sides){
  const winners=[]
  transaction(()=>{
   for(const uid of new Set(uids)){
    const p=player(uid)
    const extra=sides[uid]===0?['ink','pearl']:['wind','star']
    const items=['seal','ember',...extra]
    if(!p||p.last_award!=null&&now()-p.last_award<90000||items.some(item=>!roomFor(uid,item,1))||p.coin>999999981)continue
    sql('UPDATE players SET last_award=? WHERE uid=?').run(now(),uid)
    for(const item of items)move(uid,item,1)
    pay(uid,18)
    note(uid,'双星合铸 · '+items.map(k=>ware(k).name).join('、')+'各一，贝钱 +18')
    winners.push(uid)
   }
  })
  return winners
 }
 function handle(v,peers){
  try{return operate(v,peers)}
  catch(e){if(e instanceof Invalid)return {error:e.message};throw e}
 }
 return {handle,auth,award,revision:uid=>player(uid)?.revision,close:()=>db.close()}
}
