import assert from 'node:assert/strict'
import {token} from '../tools/sea-ledger.mjs'
import {setTimeout as wait} from 'node:timers/promises'
const host=process.argv[2]||'http://127.0.0.1:4275'
const mirror='https://hoangyen341999-cloud.github.io'
const started=Date.now(),users=[]
const check=(v,m)=>{if(!v)throw new Error(m)}
const note=s=>console.info(Math.round((Date.now()-started)/100)/10,s)
async function api(i,payload,raw=false){
 const r=await fetch(host+'/room?lang='+(i===1?'en':'zh'),{method:'POST',headers:{Origin:i===1?mirror:host,'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(20000)})
 if(i===1)assert.equal(r.headers.get('access-control-allow-origin'),mirror)
 if(!r.ok)throw Error('HTTP '+r.status)
 const a=await r.json()
 if(!raw&&a.error)throw Error(a.error)
 return a
}
const call=(i,op,v={},raw=false)=>api(i,{op,...users[i],nonce:token(16),...v},raw)
let seq=0
async function arena(i,cmd,v={}){
 const a=await call(i,'arena',{cmd,seq:++seq,...v})
 check(!a.arenaNotice,'arena: '+a.arenaNotice)
 return a.arena
}
try{
 const pre=await fetch(host+'/room',{method:'OPTIONS',headers:{Origin:mirror,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}})
 assert.equal(pre.headers.get('access-control-allow-origin'),mirror)
 const suffix=token(2)
 for(const [i,n] of ['青岚','Vale','明河'].entries()){
  const name=n+suffix
  const {account,ticket}=await api(i,{op:'account',name})
  assert.equal(account.coin,36)
  users.push({ticket,name})
  const {id,secret,share,peers}=await call(i,i?'join':'host',{id:users[0]?.id||''})
  check(share.startsWith(i===1?mirror+'/jinghai-chronicles/en/':host+'/cn/'),'Unexpected invitation '+share)
  check(peers.length===i&&peers.every(m=>!m.secret&&!m.ticket),'Roster')
  Object.assign(users[i],{id,secret})
 }
 note('Three accounts, two origins, private invite with no room credentials on peers')
 const roster=await call(0,'pulse')
 assert.equal(roster.peers.length,2)
 const first=roster.peers[0].uid
 await call(0,'invite',{to:first})
 await call(1,'accept',{to:roster.uid})
 assert.equal((await call(1,'stock')).account.friends[0].accepted,1)
 const lot=(await call(0,'list',{item:'pearl',n:1,price:17})).account.offers[0]
 const buys=[{offer:lot.id,nonce:token(16)},{offer:lot.id,nonce:token(16)}]
 const sale=await Promise.all(buys.map((v,i)=>call(i+1,'buy',v,true)))
 assert.equal(sale.filter(s=>!s.error).length,1)
 const buyer=sale.findIndex(s=>!s.error)
 assert.equal((await call(buyer+1,'buy',buys[buyer])).duplicate,true)
 assert.equal((await call(buyer+1,'stock',{nonce:undefined,check:buys[buyer].nonce})).checked,sale[buyer].message)
 assert.equal((await call(0,'stock')).account.coin,53)
 assert.equal((await call(buyer+1,'stock')).account.coin,19)
 const {account:{parcel}}=await call(buyer+1,'collect',{item:'pearl',n:1})
 await call(buyer+1,'received',{seq:parcel.seq})
 note('Friend acceptance, concurrent checkout, retry, balance and delivery passed')
 await Promise.all(users.map((_,i)=>call(i,'pulse',{x:8*i})))
 let a=await arena(0,'duel',{target:first})
 let turn=a.turn
 a=await arena(1,'accept',{turn})
 assert.equal(a.players.length,2)
 await wait(4100)
 await arena(0,'attack',{turn})
 await wait(1750)
 a=(await call(1,'pulse')).arena
 check(a.players[0].damage>0,'duel strike')
 await arena(1,'withdraw',{turn})
 await wait(2900)
 note('Consensual duel and shared impact passed')
 turn=(await arena(0,'raid')).turn
 await arena(1,'join',{turn})
 await arena(0,'start',{turn})
 await wait(4100)
 await Promise.all([arena(0,'attack',{turn}),arena(1,'attack',{turn})])
 await wait(1400)
 a=(await call(2,'pulse')).arena
 check(a.players.length===2&&a.enemy<a.total&&a.players.every(p=>p.damage>0),'raid damage')
 note('Two raiders and a spectator share boss HP '+a.enemy+'/'+a.total)
 if(process.argv.includes('--victory')){
  for(let i=0;i<145&&a.stage!=='done';i++){
   const states=await Promise.all([0,1].map(j=>{
    const p=a.players[j],hazard=a.hazard,atRisk=hazard&&(!hazard.target||hazard.target===p.uid)&&hazard.to-a.now<1900
    const cmd=atRisk&&p.guardReady<=a.now?'guard':atRisk&&p.dodgeReady<=a.now?'dodge':p.chi>=100?'burst':'attack'
    return call(j,'arena',{turn,seq:++seq,held:true,cmd})
   }))
   a=states.map(x=>x.arena).filter(Boolean).sort((a,b)=>b.now-a.now)[0]||a
   await wait(360)
  }
  note('Raid winner '+a.winner+' HP '+a.enemy)
  check(a.enemy===0,'Raid failed')
 }
}finally{
 await Promise.allSettled(users.map((q,i)=>q.id&&call(i,'leave')))
}
