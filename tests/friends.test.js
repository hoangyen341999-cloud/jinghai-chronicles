import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {market} from '../tools/market.mjs'
import {rooms} from '../tools/rooms.mjs'
import {fresh,summary,available} from '../src/memory.js'
import {readBook} from '../src/haven.js'
import {drop,tradeLocal,stock,consume,vault,handCount,receive,limit} from '../src/vault.js'
import {furnace as site,pads} from '../src/twin-flame.js'

const furnace={x:site.x,y:site.y,z:site.z}
let counter=0
const nonce=()=>(++counter).toString(16).padStart(32,'0')
function party(save=':memory:'){
 let t=400000
 const db=market(save,()=>t)
 const {process:send}=rooms(()=>t,db)
 function register(name,id){
  const {ticket,account:{uid}}=send({op:'account',name})
  const session=send({op:id?'join':'host',id,name,ticket,...furnace})
  assert.ok(session.secret)
  const call=(op,extra={})=>send({op,id:session.id,secret:session.secret,nonce:nonce(),ticket,...extra})
  const stock=()=>call('stock').account
  return {name,uid,ticket,id:session.id,secret:session.secret,call,stock}
 }
 const a=register('青萍'),b=register('望舒',a.id),c=register('明月',a.id)
 return {send,a,b,c,register,advance:n=>t+=n,close:db.close}
}

test('空间百宝箱 · 存取、随身上限、六种效果、NPC 买卖、掉落与载入校验',()=>{
 const s=fresh(),q=vault(s)
 assert.equal(stock(s,'wind'),2)
 assert.equal(handCount(q),1)
 assert.equal(tradeLocal(s,'store','wind').ok,true)
 assert.equal(q.box.wind,3)
 assert.equal(consume(s,'wind').ok,false)
 assert.equal(tradeLocal(s,'carry','wind',3).ok,true)
 assert.equal(consume(s,'wind').ok,true);assert.equal(q.wind,45)
 assert.equal(tradeLocal(s,'buy','star').ok,true);assert.equal(q.coin,44)
 assert.equal(tradeLocal(s,'sell','star',2).ok,true);assert.equal(q.coin,60)
 assert.equal(tradeLocal(s,'buy','seal',2).ok,false)
 for(const n of [0,-1,NaN,1.5,Infinity,'1',true,null,200]){
  assert.equal(tradeLocal(s,'buy','wind',n).ok,false)
 }
 for(const id of ['__proto__','constructor','','unknown'])assert.equal(drop(s,id,9),0)
 assert.equal(drop(s,'seal',2),2)
 for(const id of ['star','ink','pearl','seal'])assert.ok(tradeLocal(s,'carry',id).ok)
 assert.equal(tradeLocal(s,'carry','ember').ok,false)
 assert.ok(consume(s,'ink',2).ok);assert.ok(available(s).some(k=>k.color===s.color))
 assert.ok(consume(s,'star').ok);assert.equal(q.star,90)
 assert.ok(consume(s,'seal').ok);assert.equal(q.seal,180)
 assert.ok(consume(s,'pearl').ok);assert.equal(s.modes.ling.stone,1)
 drop(s,'pearl');tradeLocal(s,'carry','pearl')
 assert.equal(consume(s,'pearl').ok,false);assert.equal(q.hand.pearl,1)
 tradeLocal(s,'carry','ember');assert.ok(consume(s,'ember').ok)
 assert.equal(q.box.wind,1)
 summary(s,'shu',{won:true,stars:2,title:'初试'})
 assert.equal(q.box.ink,1)
 assert.ok(q.coin>60)
 const copy=readBook(JSON.stringify({format:'沧澜书院 2',bag:s}))
 assert.deepEqual(vault(copy),q)
 s.modes.vault={coin:-1,box:{wind:1e11},hand:{wind:20},history:['<img>'],ink:[2,-1,3,3]}
 const safe=vault(s)
 assert.equal(safe.coin,0);assert.equal(handCount(safe),6)
 assert.equal(safe.box.wind,limit-6);assert.deepEqual(safe.ink,[2,3]);assert.deepEqual(safe.history,['img'])
})

test('好友集市 · 拒绝伪造数量、账号与队伍，托管上架、抢购、撤回、流水重放与收据去重',()=>{
 const {a,b,c,send,register,close}=party()
 try{
  assert.equal(a.stock().box.wind,2)
  assert.ok(send({op:'stock',ticket:'a'.repeat(64)}).error)
  assert.ok(b.call('list',{n:10,item:'star',price:10}).error)
  for(const price of [0,-1,4.7,'9',501,Infinity])assert.ok(b.call('list',{n:1,item:'star',price}).error)
  assert.ok(a.call('list',{n:3,item:'wind',price:1,coin:50000,box:{wind:99}}).error)
  const request={nonce:nonce(),n:2,item:'wind',price:11}
  const posted=a.call('list',request)
  assert.equal(posted.account.box.wind,0)
  assert.equal(a.call('list',request).duplicate,true)
  assert.ok(a.call('list',{...request,price:2}).error)
  assert.equal(a.stock().offers.length,1)
  const offer=posted.account.offers[0].id
  const x=register('一苇')
  assert.equal(x.stock().offers.length,0)
  assert.ok(x.call('buy',{offer,id:a.id,secret:a.secret}).error)
  assert.ok(b.call('cancel',{offer}).error)
  assert.ok(a.call('buy',{offer}).error)
  const order={offer,price:-30,n:99,item:'seal',nonce:nonce()}
  const result=b.call('buy',order)
  assert.equal(result.account.coin,14)
  assert.equal(result.account.box.wind,4)
  assert.equal(result.account.box.seal,0)
  assert.equal(a.stock().coin,58)
  assert.ok(c.call('buy',{offer}).error)
  assert.equal(c.stock().coin,36)
  assert.ok(a.call('cancel',{offer}).error)
  assert.equal(b.call('buy',order).duplicate,true)
  assert.equal(b.stock().box.wind,4)
  const lot=a.call('list',{n:1,item:'star',price:90}).account.offers[0]
  assert.ok(c.call('buy',{offer:lot.id}).error)
  assert.equal(a.stock().box.star,1)
  assert.equal(a.call('cancel',{offer:lot.id}).account.box.star,2)
  assert.ok(a.call('cancel',{offer:lot.id}).error)
  assert.ok(a.call('gift',{to:a.uid,n:1,item:'wind'}).error)
  assert.ok(a.call('gift',{to:x.uid,n:1,item:'star'}).error)
  const gift={to:a.uid,n:2,item:'wind',nonce:nonce()}
  assert.equal(b.call('gift',gift).account.box.wind,2)
  assert.equal(b.call('gift',gift).duplicate,true)
  assert.equal(a.stock().box.wind,2)
  const parcel=a.call('collect',{item:'wind',n:2}).account.parcel
  assert.equal(a.stock().box.wind,0)
  assert.ok(a.call('collect',{item:'star',n:1}).error)
  const save=fresh()
  assert.ok(receive(save,a.uid,parcel).ok)
  assert.equal(receive(save,a.uid,parcel).duplicate,true)
  assert.equal(stock(save,'wind'),4)
  assert.ok(a.call('received',{seq:parcel.seq+1}).error)
  assert.equal(a.call('received',{seq:parcel.seq}).account.parcel,null)
 }finally{close()}
})

test('好友名帖 · 双向同意后可离队赠送，重启仍保留账本、挂单、收据，不泄露通行证或图像',()=>{
 const folder=mkdtempSync(join(tmpdir(),'lingxiao-ledger-')),path=join(folder,'market.sqlite')
 let x
 try{
  x=party(path)
  const {a,b,c,send}=x
  assert.ok(a.call('invite',{to:b.uid}).account)
  assert.ok(a.call('accept',{to:b.uid}).error)
  assert.equal(b.call('accept',{to:a.uid}).account.friends[0].accepted,1)
  const secret='data:image/jpeg;base64,personal-face'
  a.call('pulse',{mode:'walk',avatar:secret,photo:secret,album:secret,face:{image:secret},color:secret,wish:secret})
  const reply=JSON.stringify(b.call('pulse'))
  for(const key of [secret,a.secret,a.ticket,c.ticket])assert.ok(!reply.includes(key))
  const gift={to:b.uid,n:1,item:'star',nonce:nonce()}
  a.call('gift',gift)
  const offer=a.call('list',{n:1,item:'pearl',price:6}).account.offers[0]
  a.call('leave');b.call('leave')
  assert.ok(send({op:'gift',ticket:a.ticket,to:c.uid,n:1,item:'star',nonce:nonce()}).error)
  x.close();x=market(path)
  const freshAccount=x.handle({op:'stock',ticket:b.ticket}).account
  assert.equal(freshAccount.box.star,3)
  assert.equal(freshAccount.friends[0].name,a.name)
  assert.equal(freshAccount.offers[0].id,offer.id)
  assert.ok(x.handle({op:'gift',ticket:a.ticket,...gift}).duplicate)
  assert.equal(x.handle({op:'gift',ticket:a.ticket,...gift,nonce:nonce()}).account.box.star,0)
  assert.equal(x.handle({op:'buy',ticket:b.ticket,offer:offer.id,nonce:nonce()}).account.box.pearl,2)
  assert.equal(x.handle({op:'remove',ticket:b.ticket,to:a.uid,nonce:nonce()}).account.friends.length,0)
  assert.ok(x.handle({op:'gift',ticket:b.ticket,to:a.uid,item:'star',n:1,nonce:nonce()}).error)
 }finally{x?.close();rmSync(folder,{recursive:true,force:true})}
})

test('双星合铸 · 两轮交换、占位计时、离阵和重放校验、按人冷却与掉线重入',()=>{
 const {a,b,c,advance,send,close}=party()
 try{
  const start=()=>a.call('ignite',{...furnace}).flame
  let f=start()
  assert.equal(f.stage,1)
  const hit=(p,side,stage)=>p.call('hammer',{turn:f.turn,stage,...pads[side]})
  function wait(left,right){
   for(let i=0;i<4;i++){
    a.call('pulse',{...pads[left]});b.call('pulse',{...pads[right]})
    advance(400)
   }
  }
  assert.ok(hit(a,0,1).notice)
  wait(0,0)
  hit(a,0,1)
  assert.equal(hit(b,0,1).flame.stage,1)
  wait(0,1)
  a.call('pulse',{...furnace})
  assert.equal(hit(b,1,1).flame.stage,1)
  wait(0,1);assert.equal(hit(a,0,1).flame.stage,2)
  assert.ok(hit(a,0,2).notice)
  wait(1,0)
  assert.equal(hit(a,1,2).flame.stage,2)
  assert.equal(hit(b,0,2).flame.stage,3)
  assert.ok(hit(a,1,2).notice)
  for(const p of [a,b]){
   assert.equal(p.stock().box.seal,1)
   assert.equal(p.stock().coin,54)
  }
  assert.equal(a.stock().box.wind,3)
  assert.equal(b.stock().box.ink,1)
  assert.equal(c.stock().box.seal,0)
  advance(6000)
  f=start()
  wait(0,1);hit(a,0,1);hit(b,1,1)
  wait(1,0);hit(a,1,2);assert.equal(hit(b,0,2).flame.rewards.length,0)
  assert.equal(a.stock().coin,54)
  for(let i=0;i<4;i++){advance(10000);a.call('pulse')}
  assert.equal(b.call('pulse').code,'expired')
  const again=send({op:'join',name:b.name,ticket:b.ticket,id:a.id})
  assert.notEqual(again.secret,b.secret)
  assert.equal(again.uid,b.uid)
  assert.equal(b.stock().box.seal,1)
 }finally{close()}
})
