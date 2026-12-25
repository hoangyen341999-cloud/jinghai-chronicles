import {test} from 'node:test'
import assert from 'node:assert/strict'
import {repertoire,scoreFor,newTake,pass,hit,results,echoFor,answer,duetPlayed,modify,idea,transcribe} from '../src/muse-score.js'
import {renderVoice} from '../src/muse-sound.js'
import {wavefile} from '../src/muse-audiofile.js'

test('十曲四式均可完奏，听记每句三至八个音',()=>{
 for(const track of repertoire(991))for(let tier=0;tier<4;tier++){
  const sheet=scoreFor(track,tier),r=newTake(sheet)
  assert.ok(Number.isFinite(sheet.unit))
  if(tier===3){
   for(let j=0;j<sheet.rounds.length;j++){
    const line=echoFor(r)
    r.echo.listening=false
    assert.ok(line.length>=3&&line.length<=8)
    for(const k of line)assert.ok(!answer(r,k).miss)
    r.echo.index++;r.echo.said=[]
   }
  }else{
   for(let n of sheet.notes){
    assert.ok(n.k>=0&&n.k<7)
    const h=hit(r,n.at,tier?n.k:(n.k+2)%7)
    assert.equal(h.quality,1)
   }
   assert.equal(r.high,sheet.notes.length)
  }
  assert.equal(results(r).score,10000,track.name+' · '+tier)
  assert.equal(results(r).stars,3)
 }
})
test('慢练放宽节奏与判定，乱按、挂机和少数键连奏不能满星',()=>{
 for(const track of repertoire(821))for(let tier=0;tier<3;tier++){
  const a=scoreFor(track,tier),b=scoreFor(track,tier,true)
  assert.ok(a.unit<b.unit);assert.ok(a.tight<b.tight)
  const idle=newTake(a)
  pass(idle,a.duration)
  assert.equal(results(idle).stars,0)
  const spam=newTake(a)
  for(let t=0;t<a.duration;t+=.008)hit(spam,t,2)
  assert.equal(results(spam).stars,0)
  const fixed=newTake(a)
  for(let n of a.notes)hit(fixed,n.at,0)
  if(tier)assert.ok(results(fixed).stars<3)
 }
})
test('八小节摘谱、倒序和移拍可逆，合写变奏不触及伙伴声部',()=>{
 for(let track of repertoire(138)){
  const d=idea(track)
  assert.equal(d.notes.length%16,0);assert.ok(d.notes.length<=64)
  let a=d.notes.slice()
  a[0]|=1<<8;a[1]|=1<<10
  assert.ok(duetPlayed(a))
  let b=modify(a,8,0,0,true,'clear')
  assert.ok(b[0]&(1<<8));assert.ok(b[1]&(1<<10));assert.ok(b[0]&(1<<21))
  b=modify(a,16,0,0,false,'reverse')
  assert.deepEqual(modify(b,16,0,0,false,'reverse'),a)
  for(let j=0;j<8;j++)a=modify(a,8,0,1,true,'delay')
  assert.ok(a[1]&(1<<10))
 }
})
test('日曲随日期变化可复现，旋律符合琴台音域',()=>{
 const pool=new Set()
 for(let seed=1;seed<400;seed++){
  const a=repertoire(seed)[9],b=repertoire(seed)[9]
  assert.deepEqual(a,b);pool.add(a.phrase)
  assert.match(a.phrase,/^[0-6.]{64}$/)
 }
 assert.ok(pool.size>180)
})
test('七弦模拟音色动态有效，双声道 PCM 存为 WAV',()=>{
 const a=renderVoice(0,0),b=renderVoice(0,6)
 for(let v=0;v<8;v++){
  let s=renderVoice(v,2)
  assert.ok(s.every(x=>Number.isFinite(x)&&Math.abs(x)<1))
  assert.ok(s.some(x=>Math.abs(x)>.23))
 }
 const file=wavefile([a,b],32000)
 const header=new DataView(file)
 assert.equal(header.getUint16(22,true),2)
 assert.equal(header.getUint32(24,true),32000)
 assert.equal(header.getUint32(40,true),a.length*4)
})

test('拾音保留停顿、滑奏和双声部，固定格数不会越界',()=>{
 const events=[{k:0,voice:0,t:.1},{k:1,voice:1,t:.15},{k:2,voice:2,t:.17,slide:true},{k:2,voice:0,t:1.87}]
 const natural=transcribe(events),even=transcribe(events,true)
 assert.equal(natural.notes[0],1|(1<<8))
 assert.equal(natural.notes[1],1<<16)
 assert.equal(natural.notes[2],0)
 assert.equal(even.notes[1],1<<8)
 const run=transcribe(Array.from({length:100},(_,i)=>({k:i%7,t:i,voice:i%3})))
 assert.equal(run.notes.length,64)
 assert.equal(run.notes[63],2)
})


test('部分命中仍保留已挣得的分数，额外点击不会把本次努力清零',()=>{
 const sheet=scoreFor(repertoire(432)[0],0)
 const r=newTake(sheet)
 for(let [j,n] of sheet.notes.slice(0,3).entries())hit(r,n.at+(j?.141:0),3)
 for(let j=0;j<10;j++)hit(r,sheet.notes[2].at+.241+.1*j,1)
 pass(r,sheet.duration)
 const out=results(r)
 assert.equal(out.perfect,1)
 assert.equal(out.correct,3)
 assert.equal(r.extra,10)
 assert.equal(out.raw,out.score+out.deduction)
 assert.ok(out.score>0)
 assert.equal(out.stars,0)
 r.extra=900
 assert.ok(results(r).score>0)
 const barrage=newTake(sheet)
 for(let n of sheet.notes)hit(barrage,n.at,n.k)
 barrage.extra=sheet.notes.length*3
 assert.equal(results(barrage).stars,0)
})

