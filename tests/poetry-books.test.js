import test from 'node:test'
import assert from 'node:assert/strict'
import {books,catalogue,shared,publicIds,textbookIds,idsFor,pageOf,suReading,recommended,locate} from '../src/poetry-books.js'
import {verses,identify,plain} from '../src/verse-book.js'
import {syllables} from '../src/poetry-sounds.js'
import {checkRecall,firstLine,makeLesson,markLesson,marks,markRecall,recalled,tilesFor} from '../src/poetry-practice.js'
import {fresh} from '../src/memory.js'
import {stock} from '../src/vault.js'

test('统编十二册逐页索引，换版重复篇共用进度',()=>{
 assert.deepEqual(books.map(b=>b.rows.length),[6,7,7,7,10,9,11,10,10,11,12,17])
 for(const [term,b] of books.entries()){
  assert.deepEqual(b.rows.map(r=>r.p),b.rows.map(r=>r.p).sort((a,b)=>a-b))
  for(const shelf of ['now','old']){
   const ids=idsFor(shelf,term)
   assert.equal(new Set(ids).size,ids.length)
   for(const id of ids)assert.deepEqual(locate(pageOf(id),shelf,term),{shelf,term})
  }
  for(const {id,p,kind} of b.rows)assert.ok(pageOf(id)&&p>0&&kind)
 }
 assert.equal(books[11].rows.filter(r=>r.kind==='古诗词诵读').length,10)
 assert.deepEqual(books[0].rows[1],{id:43,p:29,kind:'日积月累'})
 assert.equal(books[2].rows.find(r=>r.p===82).id,27)
 assert.equal(books[9].rows.find(r=>r.p===38).id,11)
 assert.equal(publicIds.length,111)
 assert.equal(textbookIds.length,108)
 assert.deepEqual(publicIds.filter(id=>shared(id).length>1).sort((a,b)=>a-b),[24,60,86,95,97,110])
 assert.equal(new Set(recommended).size,75)
 assert.equal(new Set(suReading).size,66)
 assert.ok(recommended.every(id=>pageOf(id)&&!pageOf(id).card))
 assert.equal(new Set(catalogue.map(v=>v.id)).size,149)
 assert.deepEqual(catalogue.filter(v=>v.card).map(v=>v.id),[1001,1002,1003,1004])
 for(const v of catalogue){
  const {shelf,term}=locate(v)
  assert.ok(idsFor(shelf,term).includes(v.id),v.title)
  if(v.card)assert.ok(v.note&&v.question&&v.answers.length===3&&!v.body&&!v.lines&&!v.text)
 }
})
test('每个字配一个拼音，标点不占拍，所有句子都能拼写或连背',()=>{
 for(const v of verses){
  assert.equal(v.lines.join(''),v.text,v.title)
  assert.equal(syllables[v.id].length,v.body.length,v.title)
  assert.deepEqual(checkRecall(v.lines,0,v.text),{next:v.lines.length,error:''})
  for(const [i,line] of v.lines.entries()){
   const mixed=tilesFor(line,()=>.99999)
   assert.deepEqual(mixed.slice().sort(),[...plain(line)].sort())
   if(new Set(mixed).size>1)assert.notEqual(mixed.join(''),plain(line))
   assert.deepEqual(checkRecall(v.lines,i,line),{next:i+1,error:''})
  }
 }
 for(const [c,py] of [['似','sì'],['迹','jì']])for(const v of verses){
  for(const [n,ch] of [...v.body].entries())if(ch===c)assert.equal(syllables[v.id][n],py,v.title)
 }
 assert.equal(syllables[78][verses[78].body.indexOf('阁')],'gē')
 assert.equal(syllables[14].at(-1),'xiàn')
 assert.equal(syllables[22][verses[22].body.indexOf('亡')],'wú')
 assert.equal(syllables[81][verses[81].body.indexOf('教')],'jiào')
})
test('同题诗、同名词、跨句、异文、误字与严格背诵分开处理',()=>{
 assert.deepEqual(identify('卜算子·咏梅').filter(r=>r.exact).map(r=>r.v.id),[23,1001])
 assert.deepEqual(identify('绝句').filter(r=>r.exact).map(r=>r.v.id),[8,65,143])
 assert.equal(identify('毛泽东卜算子咏梅')[0].v.id,1001)
 assert.equal(identify('潇潇暮雨子规啼')[0].v.id,41)
 assert.equal(identify('舉頭望明月')[0].v.id,0)
 assert.equal(firstLine(pageOf(0),'地上霜，举头望'),1)
 const lines=verses[0].lines
 assert.equal(identify('床前明月广')[0].cost,1)
 assert.match(checkRecall(lines,0,'床前明月广').error,/第 5 个字/)
 assert.match(checkRecall(lines,0,'床前明月光疑是').error,/第 2 句还差 3/)
 assert.match(checkRecall(lines,3,'低头思故乡乡').error,/多写/)
 assert.equal(checkRecall(lines,1,'疑是地上霜。舉頭望明月').next,3)
})
test('全篇目辨出处、接下句和导读题，三个不同选项中只含一次答案',()=>{
 for(const v of catalogue)for(const source of [false,true])for(const x of [0,.37,.99]){
  const q=makeLesson(v,source,()=>x)
  assert.equal(q.options.length,3)
  assert.equal(new Set(q.options.map(plain)).size,3)
  assert.equal(q.options.filter(a=>a===q.correct).length,1)
  assert.equal(q.correct,source?v.author:v.card?v.answers[0]:v.lines[q.i+1])
 }
})
test('保留旧双印，首次完成发墨，续背不会倒退，临时课文不记入存档',()=>{
 const s=fresh(),p=s.modes.verse={v0:3},v=pageOf(60),ink=stock(s,'ink')
 assert.equal(markLesson(s,verses[0],1).changed,false)
 assert.equal(markLesson(s,v,2).ink,0)
 assert.equal(markLesson(s,v,1).ink,1)
 assert.equal(markLesson(s,v,1).ink,0)
 assert.equal(marks(p,v.id),3)
 assert.equal(stock(s,'ink'),ink+1)
 assert.ok(markRecall(s,v,2))
 assert.ok(markRecall(s,v,v.lines.length))
 assert.equal(markRecall(s,v,1),false)
 assert.equal(recalled(p,v),v.lines.length)
 assert.ok(s.found['recited/60'])
 const before=JSON.stringify(s)
 assert.equal(markRecall(s,pageOf(1001),3),false)
 assert.equal(markRecall(s,{custom:true,card:true},3),false)
 assert.equal(JSON.stringify(s),before)
})
