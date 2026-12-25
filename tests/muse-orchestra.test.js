import {test} from 'node:test'
import assert from 'node:assert/strict'
import {phrase,course,nextBeat,maskFor,drumLeft,drumRight,drumBoth,lessons} from '../src/muse-orchestra.js'
import {modify,countVoice,transcribe,duetPlayed} from '../src/muse-score.js'
import {chord,renderVoice,hz} from '../src/muse-sound.js'
import {pick} from '../src/muse-hall.js'

test('五器各有可完成的短句，错音停留原位，鼓面允许等价键',()=>{
 assert.equal(course.length,5)
 for(let i=0;i<5;i++){
  const notes=phrase(i)
  assert.equal(lessons(undefined,i),0)
  assert.ok(notes.length>=6&&notes.every(n=>n>=0&&n<7))
  assert.equal(nextBeat(i,notes,0,notes[0]===0||i===4?6:0),0)
  assert.equal(notes.reduce((step,k)=>nextBeat(i,notes,step,k),0),notes.length)
  assert.ok(course[i].source)
 }
 assert.equal(nextBeat(4,[1,5,3],0,0),1)
 assert.equal(nextBeat(4,[1,5,3],1,6),2)
 assert.equal(nextBeat(4,[1,5,3],2,3),3)
 assert.equal(hz(5),hz(0)*2)
})

test('旧曲的 21 个音位及自动鼓点保持原位，新增琵琶、鼓面互不占位',()=>{
 let legacy=1<<21
 for(let v=0;v<3;v++)for(let k=0;k<7;k++){
  assert.equal(maskFor(v,k),1<<(v*7+k))
  legacy|=maskFor(v,k)
 }
 assert.equal(legacy,0x3fffff)
 assert.equal(countVoice([legacy],3),0)
 assert.equal(countVoice([legacy],4),0)
 assert.equal(duetPlayed([legacy,legacy]),true)
 let bits=legacy
 for(let k=0;k<7;k++){
  const mask=maskFor(3,k)
  assert.equal(bits&mask,0)
  bits|=mask
 }
 assert.equal(maskFor(4,1),drumLeft)
 assert.equal(maskFor(4,5),drumRight)
 assert.equal(maskFor(4,3),drumBoth)
 assert.equal(bits&drumBoth,0)
 const all=bits|drumBoth
 assert.equal(all,0x7fffffff)
 assert.equal(JSON.parse(JSON.stringify([all]))[0],all)
 assert.equal(countVoice([all],4),1)
 assert.deepEqual(modify([legacy,all],2,0,0,false,'reverse'),[all,legacy])
 assert.deepEqual(modify([legacy,all],2,0,0,false,'clear'),[0,0])
 assert.deepEqual(modify([legacy,all],2,0,1,true,'clear'),[legacy&~16256,all&~16256])
})

test('跨器拾音、对齐同拍、分声部与导出使用同一份曲谱',()=>{
 const song=transcribe([0,1,2,3,4].map(voice=>({voice,k:voice===4?3:2,t:0})))
 assert.deepEqual([0,1,2,3,4].map(i=>countVoice(song.notes,i)),[1,1,1,1,1])
 const played=[]
 const ch={tone:(...args)=>played.push(args.slice(0,2))}
 chord(ch,song,0,0)
 assert.deepEqual(played,[[3,-6],[4,-3],[0,2],[1,2],[2,7],[8,2]])
 played.length=0
 chord(ch,{beat:72,notes:[1<<21]},0,0)
 assert.deepEqual(played,[[3,-8]])
})

test('琵琶拨片声、两侧鼓面可稳定合成，有独立的音色与衰减',()=>{
 const a=renderVoice(8,2),left=renderVoice(3,-6),right=renderVoice(4,-3)
 assert.deepEqual(renderVoice(8,2),a)
 assert.notDeepEqual(a.slice(0,1200),renderVoice(0,2).slice(0,1200))
 assert.notDeepEqual(left.slice(0,1200),right.slice(0,1200))
 for(const sound of [a,left,right]){
  assert.ok(sound.every(x=>Number.isFinite(x)&&Math.abs(x)<=1.01))
  const rms=xs=>Math.sqrt(xs.reduce((s,v)=>s+v*v,0)/xs.length)
  assert.ok(rms(sound.slice(0,3200))>10*rms(sound.slice(-3200)))
 }
})

test('音孔、琴弦、钟腹与音名都可点，远处留给镜头',()=>{
 for(let v of [1,2,3,4])for(let tall of [true,false]){
  const marks=Array.from({length:7},(_,k)=>{
   const col=v===3?k<4?1:k:k
   const row=v===3&&k<4?k:1
   const x=100+col*64,y=130+row*52
   return tall&&(v===3||v===1)?{x:y,y:x,badge:{x:y+14,y:x}}:{x,y,badge:{x,y:y+20}}
  })
  for(const k of v===4?[1,3,5]:[0,1,2,3,4,5,6]){
   for(const p of [marks[k],marks[k].badge])assert.equal(pick(v,marks,p.x,p.y,600,650,40,tall).k,k)
  }
  assert.equal(pick(v,marks,0,0,600,650,40,tall).k,-1)
 }
})
