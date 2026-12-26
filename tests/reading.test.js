import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {tang} from '../src/tang-models.js'
import {checkLine,resample} from '../src/tang-writing.js'
import {advance,finishRound,modes,readRecord,replayRound,roundFor} from '../src/reading-rules.js'

test('归字帖 · 检查欧楷底模的像素、笔路、正反向和简繁标记',async()=>{
 const {data,info}=await sharp(readFileSync(new URL('../art/tang-ou.webp',import.meta.url))).greyscale().raw().toBuffer({resolveWithObject:true})
 assert.equal(info.width,1080);assert.equal(info.height,864)
 assert.equal(new Set(tang.map(t=>t.glyph)).size,20)
 assert.equal(tang.find(e=>e.glyph==='風').modern,'风')
 assert.equal(tang.reduce((n,t)=>n+t.lines.length,0),79)
 for(const entry of tang){
  let aligned=0,total=0
  for(const line of entry.lines){
   assert(line.flat().every(x=>x>=0&&x<=200))
   assert.equal(checkLine(line,line),'')
   assert(checkLine(line,line.slice().reverse()))
   assert(checkLine(line,[line[0],line[0]]))
   for(const [x,y] of resample(line,24)){
    const xx=Math.round(x*216/200)+entry.index%5*216
    const yy=Math.round(y*216/200)+Math.floor(entry.index/5)*216
    let bright=0
    for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++)bright=Math.max(bright,data[(yy+j)*info.width+xx+k])
    aligned+=Number(bright>100);total++
   }
  }
  assert(aligned/total>.79,entry.glyph+' '+aligned+'/'+total)
 }
})

for(const mode of Object.keys(modes)){
 test('归字帖 · '+modes[mode][0]+' 覆盖题库、重载、成长、误答、补星与奖励去重',()=>{
  const record=readRecord(null)
  const ids=new Set()
  for(const book of [0,1,2,3,4,5,6,0]){
   record.report=null;record.book=book
   const s=roundFor(mode,book)
   assert.equal(s.tier,Math.min(book+1,3))
   assert.equal(s.cards.length,mode==='pair'?s.count*2:0)
   const event=k=>{
    assert(advance(s,k))
    record.moves.push(k)
    const reload=readRecord(JSON.parse(JSON.stringify(record)))
    assert.deepEqual(replayRound(mode,reload),s)
   }
   if(!record.runs){
    if(mode==='pair'){
     event(0);event(s.cards.findIndex(v=>v.id!==s.cards[0].id))
    }else event(s.tasks[0].choices.findIndex(c=>c!==s.tasks[0].answer[0]))
    assert.equal(s.errors,1)
    assert(s.msg)
    event(-1)
    assert.equal(s.helps,1)
    assert(!advance(s,-1))
   }
   if(mode==='pair'){
    for(const id of new Set(s.cards.map(c=>c.id))){
     ids.add(id)
     const pair=s.cards.flatMap((c,i)=>c.id===id?[i]:[])
     assert.equal(pair.length,2)
     event(pair[0]);event(pair[1]);assert(s.waiting);event(-2)
    }
   }else for(const task of s.tasks){
    ids.add(task.id)
    assert(task.answer.length)
    assert(task.hint)
    if(task.gaps)assert.equal(task.gaps.map(i=>task.line[i]).join(''),task.answer)
    for(const v of task.answer)event(task.choices.findIndex((c,j)=>c===v&&!s.used.includes(j)))
    assert(s.waiting)
    assert(!advance(s,0))
    event(-2)
   }
   assert(s.done)
   const report=finishRound(record,s)
   assert(report.score>0)
   assert.equal(report.stars,record.runs===1?2:3)
   assert.equal(finishRound(record,s),undefined)
  }
  assert.equal(record.next,7)
  assert.deepEqual(record.stars,[3,3,3]);assert.equal(ids.size,20)
 })
}
