import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms} from '../tools/rooms.mjs'
import {archive,fresh,KEY} from '../src/memory.js'
import {caches,cache,closest,claim,ready,forgeState,forge,recipes,suggest,owned,made} from '../src/relics.js'
import {nickname,players,current,enroll,selectPlayer} from '../src/identity.js'
import {names,pattern,lanternRoute} from '../src/pyrography.js'
import {floor} from '../src/atlas.js'
import {readBook} from '../src/haven.js'

test('宝匣仅在可达范围内触发，水上与水下分离，奖励不重复',()=>{
 const s=fresh()
 assert.equal(lanternRoute(s),null)
 assert.equal(caches.length,9)
 assert.equal(new Set(caches.map(c=>c.id)).size,9)
 for(const c of caches){
  const water=!!c.sub
  if(!water)assert.ok(Math.abs(floor(c.x,c.z,c.y)-c.y)<.01)
  assert.equal(closest(s,c,!water),null)
  assert.equal(claim(s,c.id,{...c,y:c.y+5},water),false)
  assert.equal(claim(s,c.id,c,water),true)
  assert.equal(owned(s,c.id),true)
  assert.equal(claim(s,c.id,c,water),false)
 }
 assert.equal(s.journal.length,9)
 assert.deepEqual(lanternRoute(s),[4,1,3,6,5,0,7,8,9])
 s.found=Object.fromEntries(Object.entries(s.found).reverse())
 assert.deepEqual(lanternRoute(s),[9,8,7,0,5,6,3,1,4])
})
test('地火逐级炼器，缺材与非法火候无效，所有配方必有解且行囊可移植',()=>{
 const s=fresh()
 for(const [i,r] of recipes.entries()){
  const path=suggest(r)
  assert.equal(path.length,[2,4,4,5][i])
  assert.equal(ready(s,r),false)
  assert.equal(forge(s,r,path),false)
  assert.equal(forgeState(r,[3]),null)
  assert.equal(forgeState(r,Array(8).fill(0)),null)
  for(const id of r.need)claim(s,id,cache(id),!!cache(id).sub)
  assert.equal(ready(s,r),true)
  for(let j=0;j<path.length;j++)assert.equal(forge(s,r,path.slice(0,j)),false)
  assert.equal(forge(s,r,path),true)
  assert.equal(forge(s,r,path),false)
 }
 s.steed=2
 const book=readBook(JSON.stringify({format:'沧澜书院 2',bag:s}))
 assert.equal(book.steed,2)
 for(const r of recipes)assert.equal(made(book,r.id),true)
})
test('同游的房间边界、消息范围、同名、掉线、退队与过期回收',()=>{
 let t=5000
 const {process:send}=rooms(()=>t)
 const privateFields={wish:'不传输',cape:{drawing:'私有图样'},journal:['不传输'],hidden:'别的字段'}
 const host=send({op:'host',name:'青萍',...privateFields})
 const {id,secret}=host
 assert.ok(id&&secret)
 assert.ok(send({op:'join',id,name:'青萍'}).error)
 assert.ok(send({op:'join',id,name:'<script>'}).error)
 assert.ok(send({op:'join',id:'',name:'路人'}).error)
 assert.ok(send({op:'pulse',id,secret:'other'}).error)
 const friend=send({op:'join',name:'月下',id,x:12345678,y:2,z:-10,mode:'horse',coat:2,color:'#123afe'})
 assert.equal(friend.peers.length,1)
 assert.equal(friend.peers[0].name,'青萍')
 for(const k of [...Object.keys(privateFields),'secret'])assert.equal(k in friend.peers[0],false)
 const reply=send({op:'pulse',id,secret,wave:true})
 assert.deepEqual([reply.peers[0].x,reply.peers[0].coat],[135,2])
 assert.equal(send({op:'pulse',id,secret:friend.secret}).peers[0].wave,true)
 for(let j=0;j<4;j++)assert.ok(send({op:'join',id,name:'访客'+j}).secret)
 assert.ok(send({op:'join',id,name:'客满'}).error)
 t+=5000
 assert.equal(send({op:'pulse',id,secret:friend.secret}).peers[0].wave,false)
 assert.equal(send({op:'leave',id,secret:friend.secret}).left,true)
 assert.equal(send({op:'pulse',id,secret}).peers.length,4)
 t+=31000
 assert.ok(send({op:'join',id,name:'新访客'}).error)
})
function storage(){
 const map=new Map()
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
}
test('玩家名规范化、继承旧档、切换存档及跨页冲突',()=>{
 Object.defineProperty(globalThis,'localStorage',{value:storage(),configurable:true})
 Object.defineProperty(globalThis,'sessionStorage',{value:storage(),configurable:true})
 assert.equal(nickname('  雁Ａ  '),'雁A')
 assert.equal(nickname('<b>月</b>'),'')
 const old=archive();old.s.wish='旧留言';old.s.steed=3;assert.ok(old.save())
 const a=enroll('雁A');assert.equal(a.key,KEY)
 assert.throws(()=>enroll('雁ａ'))
 const b=enroll('山川');assert.equal(current().name,'山川')
 assert.equal(archive(b.key).s.wish,'')
 selectPlayer(a.key);assert.equal(archive(current().key).s.steed,3)
 const first=archive(a.key),second=archive(a.key)
 first.s.steed=2;assert.ok(first.save())
 assert.equal(second.checkOtherTab(),true);assert.equal(second.save(),false)
 assert.equal(archive(a.key).s.steed,2)
 assert.equal(archive(b.key).s.wish,'')
 assert.equal(players().length,2)
})
test('无法解析的本地档案和名册保留原始数据',()=>{
 Object.defineProperty(globalThis,'localStorage',{value:storage(),configurable:true})
 for(const v of ['坏档','{"v":3}']){
  localStorage.setItem(KEY,v)
  const book=archive()
  assert.equal(book.save(),false)
  assert.equal(localStorage.getItem(KEY),v)
 }
 localStorage.setItem('lingxiao-players-1','bad')
 assert.throws(()=>enroll('山川'))
 assert.equal(localStorage.getItem('lingxiao-players-1'),'bad')
})
test('鲸海灯会保留四种旧花式，六种新花式均生成可播放的独立轨迹',()=>{
 assert.deepEqual(names.slice(0,4),['花火','流萤','心愿','星座'])
 assert.equal(names.length,10)
 for(let i=4;i<10;i++){
  const paths=[]
  pattern(i,(x,y,color,delay)=>paths.push({x,y,color,delay}))
  assert.ok(paths.length>75)
  assert.ok(paths.every(p=>Number.isFinite(p.x+p.y+p.delay)&&/^#[\da-f]{6}$/i.test(p.color)))
  assert.ok(new Set(paths.map(p=>p.color)).size>1)
 }
})
