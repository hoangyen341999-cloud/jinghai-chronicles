import assert from 'node:assert/strict'
import test from 'node:test'
import {cursorOf,readCell,readLine,readGuide} from '../src/desk-reader.js'
import {studies} from '../src/desk-studies.js'
import {picture,capture,changeShelf,pack,snapshot,workName,titleFor,workLimit,pointLimit} from '../src/desk-works.js'
import {fresh,summary} from '../src/memory.js'
import {readBook} from '../src/haven.js'
import {allowed,lineAt,lines,hand,choose,force,range,rotate,views,seen,seeded,towerSolutions,analyze,inferTower} from '../src/desk-rules.js'
import {coverage,pieces,verses} from '../src/desk-ink.js'
import {lesson,towerLoad,locationName,session,store,undo,yourMove,theirMove,finish,trail,raise,look,advice,replay,branch,leaveReplay} from '../src/desk-session.js'

const ctx=seed=>({progress:{},seed,advance:0,discover(){return true},save(){},complete(info){this.advance++;return {xp:20}}})
test('松下弈 100 局均可合法走到、无提前胜负，首招唯一，最短胜手符合题面',()=>{
 for(let tier of studies)for(const q of tier){
  let b=[],g=lines(q.n,q.k)
  for(let [i,j] of q.moves.entries()){
   const a=hand(g,b)
   assert.ok(allowed(g,a,b.at(-1)).includes(j))
   assert.ok(!lineAt(g,a,j,1+i%2));b.push(j)
  }
  const last=b.at(-1),a=hand(g,b)
  if(q.target>1)assert.equal(force(g,a,last,1,q.target-1).length,0)
  assert.deepEqual(force(g,a,last,1,q.target,true),[q.best])
  assert.deepEqual(a,hand(g,b),'search does not mutate positions')
 }
})
test('松下弈 40 个残局连贯通关，督促完整演算，复盘不重复计分',()=>{
 const c=ctx(734)
 for(let k=0;k<40;k++){
  const s=session('li',c,k)
  let left=s.q.target
  while(!s.analysis.done){
   assert.ok(left>0,'failed '+k)
   const [cell]=force(s.g,s.analysis.board,s.analysis.last,1,left)
   assert.ok(yourMove(s,cell))
   if(!s.analysis.done)theirMove(s)
   left--
  }
  assert.equal(left,0)
  finish(s,c);finish(s,c)
  assert.ok(s.report.won);assert.equal(s.report.stars,3)
 }
 assert.equal(c.advance,40)
})
test('对弈与同屏执子、悔棋、电脑应手与中途恢复',()=>{
 for(const mode of ['ai0','ai1','ai2','duo'])for(const n of [4,5,6]){
  let c=ctx(1030),key=mode+'_'+n,s=session('li',c,key)
  const rng=seeded(18)
  const play=()=>{yourMove(s,choose(s.g,s.analysis.board,s.analysis.last,s.analysis.turn,1,rng));if(!s.q.duo)theirMove(s)}
  play();store(s,c);s=session('li',c,key)
  assert.equal(s.moves.length,s.q.duo?1:2)
  assert.ok(undo(s));assert.equal(s.moves.length,0)
  let turns=0
  while(!s.analysis.done&&turns++<n*n)play()
  assert.ok(s.analysis.done)
 }
})
test('归字帖 40 则短章共 111 个字，偏旁可区分且有满纸解，断笔回退与重画均可恢复',()=>{
 let c=ctx(482)
 assert.equal(Object.keys(pieces).length,111)
 for(let [k,[words,verse]] of verses.entries()){
  const s=session('shu',c,k)
  assert.equal(new Set(s.q.letters.filter(Boolean)).size,2*words.length)
  assert.equal(words.length,s.q.n-1)
  assert.ok(Array.from(words).every(x=>verse.includes(x)))
  assert.ok(coverage(s.q,s.q.solution).done)
  trail(s,s.q.solution[0][0],true);undo(s)
  assert.equal(s.paths[0].length,0)
  for(let path of s.q.solution)for(let [j,cell] of path.entries())trail(s,cell,j===0)
  store(s,c)
  const resumed=session('shu',c,k)
  assert.ok(resumed.analysis.done)
  finish(s,c);assert.equal(s.report.stars,2)
 }
})
test('星垣 40 题有且仅有一解，练习侧观、改高及撤回',()=>{
 const c=ctx(3603)
 for(let k=0;k<40;k++){
  const s=session('math',c,k),q=s.q
  assert.deepEqual(towerSolutions(q.n,q.start,q.clues),[q.answer])
  assert.ok(q.clues.some(Boolean))
  let i=q.clues.findIndex(Boolean)
  look(s,i);assert.deepEqual(s.axis,views(q.n)[i])
  look(s,-1)
  const first=s.active
  assert.ok(raise(s,1))
  assert.ok(undo(s));assert.equal(s.active,first)
  while(s.active!==-1&&!s.analysis.done)assert.ok(raise(s,q.answer[s.active]))
  assert.equal(seen(s.values),seen(q.answer))
  assert.equal(analyze(q.n,s.values,q.clues).conflicts.size,0)
  finish(s,c);assert.ok(s.report.won)
 }
})
test('三艺日题稳定复现，隔日轮换且抛弃旧日未完成草稿',()=>{
 for(let id of ['li','shu','math'])for(let seed=400;seed<500;seed++){
  const c=ctx(seed),s=session(id,c,'today')
  assert.deepEqual(lesson(id,'today',seed),s.q)
  assert.ok(advice(s));store(s,c)
  if(id==='li')assert.deepEqual(force(s.g,s.analysis.board,s.analysis.last,1,s.q.target,true),[s.q.best])
  if(id==='shu')assert.ok(coverage(s.q,s.q.solution).done)
  if(id==='math')assert.equal(towerSolutions(s.q.n,s.q.start,s.q.clues).length,1)
  c.seed++
  const s2=session(id,c,'today');assert.equal(s2.hints,0)
 }
})

test('逐手复盘不会重复结算，既可回到终局，也可从中间续下',()=>{
 const c=ctx(57223),s=session('li',c,'duo_4')
 const capture=[0,4,5,9,10]
 for(let i of capture)assert.ok(yourMove(s,i))
 finish(s,c);assert.equal(c.advance,1)
 replay(s,0)
 assert.ok(s.over);assert.equal(s.moves.length,0)
 replay(s,5);finish(s,c)
 assert.equal(c.advance,1);assert.equal(s.moves.length,5)
 replay(s,-1);assert.deepEqual(s.moves,capture.slice(0,-1))
 leaveReplay(s);assert.deepEqual(s.moves,capture)
 replay(s,0);replay(s,3);branch(s)
 assert.equal(s.count,3);assert.equal(s.over,false);assert.equal(s.analysis.turn,2)
 store(s,c)
 assert.deepEqual(session('li',c,'duo_4').moves,capture.slice(0,3))
 const opener=session('li',c,8)
 for(let m=2;m>=1;m--){
  const [best]=force(opener.g,opener.analysis.board,opener.analysis.last,1,m)
  assert.ok(yourMove(opener,best))
  if(m>1)theirMove(opener)
 }
 finish(opener,c);replay(opener,1);branch(opener)
 assert.ok(opener.over)
 replay(opener,1);branch(opener)
 assert.equal(opener.count,1);assert.equal(opener.analysis.turn,1)
})
test('试数可撤销、可保存，填塔后再撤销会回到先前候选',()=>{
 const c=ctx(1),s=session('math',c,39)
 const i=s.active
 s.noting=true
 for(let j of [1,2,3,1])assert.ok(raise(s,j))
 assert.equal(s.notes[i],12);assert.equal(s.values[i],0);assert.equal(s.count,0)
 store(s,c)
 const resume=session('math',c,39)
 assert.equal(resume.notes[i],12);assert.ok(resume.noting)
 resume.noting=false
 assert.ok(raise(resume,s.q.answer[i]))
 undo(resume);assert.equal(resume.values[i],0);assert.equal(resume.notes[i],12)
 undo(resume);assert.equal(resume.notes[i],14)
})

test('星垣逐步提示能推进全部 40 题；交叉候选推理独立验证唯一答案',()=>{
 let inferred=0
 for(let i=0;i<40;i++){
  const c=ctx(177),s=session('math',c,i)
  for(let j=0;!s.analysis.done&&j<s.q.n**2;j++){
   const proposal=inferTower(s.q.n,s.values,s.q.clues)
   if(proposal){
    inferred++
    assert.equal(proposal.value,s.q.answer[proposal.i])
    assert.deepEqual(proposal.row.filter(x=>proposal.col.includes(x)),[proposal.value])
   }
   const intro=advice(s)
   assert.equal(s.active,s.hint)
   assert.ok(intro.startsWith('已选中'+locationName(s.q.n,s.hint)+'。'))
   assert.equal(s.values[s.hint],0)
   assert.ok(raise(s,s.q.answer[s.hint]))
  }
  assert.ok(s.analysis.done)
 }
 assert.ok(inferred>=250)
})
test('归字帖长笔迹可以顺着整条提示完成，直线跨格一笔能整体撤销',()=>{
 const c=ctx(5211),s=session('shu',c,39)
 assert.ok(advice(s))
 const path=s.guide
 for(let i of path.slice(0,-1)){
  trail(s,i,true)
  assert.deepEqual(s.guide,path)
 }
 assert.equal(trail(s,path.at(-1),true),'done')
 assert.equal(s.guide,null)
 const intro=session('shu',c,0)
 trail(intro,1,true);trail(intro,2,true);trail(intro,8,true)
 assert.deepEqual(intro.paths[1],[1,2,5,8])
 undo(intro);assert.deepEqual(intro.paths[1],[1,2])
})

test('松下弈在双方角逐的死局先解释悔棋，能够即胜时仍指出胜线',()=>{
 for(let orientation=0;orientation<8;orientation++){
  const board=ctx(10476)
  const turn=i=>rotate(i,4,orientation)
  const moves=[5,6,10,9].map(turn)
  board.progress.drafts={ai1_4:{moves,count:2}}
  const s=session('li',board,'ai1_4')
  assert.deepEqual(new Set(s.analysis.legal),new Set([1,8,11,13].map(turn)))
  for(const i of s.analysis.legal){
   const a=s.analysis.board.slice();a[i]=1
   assert.ok(!lineAt(s.g,a,i,1))
   assert.ok(allowed(s.g,a,i).some(j=>lineAt(s.g,a,j,2)))
  }
  const message=advice(s)
  assert.match(message,/每个青点.*下一手.*悔棋/)
  assert.equal(s.hint,-1)
  assert.equal(s.hints,0)
  assert.deepEqual(new Set(s.threats),new Set([3,12].map(turn)))
  assert.ok(undo(s));assert.ok(!s.threats);assert.ok(advice(s));assert.ok(s.hint>=0)
  const next=s.analysis.board.slice();next[s.hint]=1
  assert.ok(!allowed(s.g,next,s.hint).some(j=>lineAt(s.g,next,j,2)))
  board.progress.drafts.ai1_4={moves:[0,4,5,9].map(turn),count:2}
  const winner=session('li',board,'ai1_4')
  assert.match(advice(winner),/斜线/)
  assert.equal(winner.hint,turn(10))
 }
})

test('单草稿升级墨册，笔迹无损，不会因改画、重收或载入行囊而改变原作',()=>{
 const c=ctx(851)
 c.progress.paint={strokes:[[0,[25,1191,20,318,426,16]],[1,[1090,1079,98]]],copy:'山',width:24,signed:true,ink:1}
 const s=session('shu',c,'art')
 assert.equal(s.grid,1)
 const art={strokes:structuredClone(s.strokes),grid:1,signed:true,copy:'山'}
 const name=titleFor(s,[])
 assert.equal(name,'临「山」')
 assert.deepEqual(capture(c,s,''),{index:0,existing:false})
 assert.deepEqual(capture(c,s,'同一件'),{index:0,existing:true})
 const origin=c.progress.works[0]
 s.strokes[0][1][1]=100;s.grid=2
 assert.deepEqual(picture(origin),art)
 assert.notEqual(titleFor(s,c.progress.works),name)
 assert.equal(capture(c,s,'  晨光<山>  ').index,0)
 assert.equal(c.advance,0)
 store(s,c)
 const bag=fresh();bag.modes.shu=c.progress
 const after=readBook(JSON.stringify({format:'沧澜书院 2',bag})).modes.shu
 assert.equal(after.works.length,2)
 assert.equal(after.works[0].name,'晨光<山>')
 assert.equal(after.works[1].name,name)
 assert.deepEqual(picture(after.works[1]),art)
 assert.equal(after.paint.grid,2)
 assert.equal(after.paint.strokes[0][1][1],100)
 assert.equal(workName('山'.repeat(20)).length,18)
})
test('墨册容量保护、存储失败恢复及最大尺寸下的笔迹往返',()=>{
 const c=ctx(2)
 const s=session('shu',c,'art')
 assert.ok(capture(c,s,'').error)
 for(let k=0;k<workLimit;k++){
  s.strokes=[[k%5,[k+24,1100,24]]]
  assert.ok(!capture(c,s,'第 '+k+' 幅').error)
 }
 assert.equal(c.progress.works.length,workLimit)
 const list=c.progress.works
 s.strokes=[[2,[1244,755,47]]]
 assert.ok(capture(c,s,'第 25 幅').error)
 assert.equal(c.progress.works,list)
 c.save=()=>false
 assert.ok(changeShelf(c,list.slice(1)))
 assert.equal(c.progress.works,list)
 const big=[]
 for(let total=0;total<pointLimit;total+=3000){
  const pts=[]
  for(let i=0;i<Math.min(3000,pointLimit-total);i++)pts.push(1100,1256,116)
  big.push([1,pts])
 }
 s.strokes=big
 const latest=snapshot(s,'长卷')
 assert.equal(latest.data,pack(big))
 assert.deepEqual(picture(latest).strokes,big)
 c.save=()=>true
 store(s,c)
 assert.equal(changeShelf(c,[latest]),'')
 assert.ok(JSON.stringify(c.progress).length<350000)
 assert.ok(changeShelf(c,[latest,latest]))
 assert.equal(picture({data:'无效'}),null)
 assert.equal(picture({data:'/wABAQAAWA=='}),null)
})

test('只给对弈满盘和棋单列修习，首和松亭另有记录，残局和满盘胜负除外',()=>{
 const c=ctx(1),book=fresh(),trials=[]
 c.complete=info=>{trials.push(info);return summary(book,'li',info)}
 function play(key,moves){
  const s=session('li',c,key),number=trials.length
  for(const i of moves)assert.ok(yourMove(s,i))
  assert.ok(s.analysis.done)
  if(!s.q.duo)s.count=Math.ceil(s.count/2)
  assert.equal(s.moves.length,s.q.n*s.q.n)
  finish(s,c);finish(s,c)
  assert.equal(trials.length,number+1)
  return trials.at(-1)
 }
 const line4=[0,1,2,3,7,4,5,6,14,10,9,8,11,15,12,13]
 const line5=[0,1,2,3,4,9,5,6,7,8,13,10,11,12,14,19,15,16,17,22,20,21,24,23,18]
 const line6=[0,1,2,3,4,5,11,6,7,8,9,10,16,12,13,14,15,17,29,23,18,19,20,21,22,28,24,25,26,27,33,30,31,32,35,34]
 for(const key of ['ai0_4','ai1_4','duo_4']){
  const t=play(key,line4)
  assert.equal(t.draw,true);assert.equal('hardDraw' in t,false)
  assert.equal(t.stars,0);assert.equal(t.won,false)
 }
 const b=book.milestones.li
 assert.equal(b.draws,3);assert.equal(b.xp,3*15);assert.equal(b.firstStand,undefined)
 const t=play('ai2_5',line5)
 assert.equal(t.draw,true);assert.equal(t.hardDraw,true)
 assert.equal(b.firstStand,true);assert.ok(book.found['li/firstStand'])
 assert.match(t.desc,/第 21 手，你在左下格挡住了对方的斜线/)
 assert.equal(play('ai2_6',line6).hardDraw,true)
 assert.equal(b.draws,5);assert.equal(b.xp,3*15+42+24)
 // This last legal move wins on a full board.
 const decided=[0,1,2,3,7,4,5,6,14,10,9,8,12,13,15,11]
 for(const t of [play('ai2_4',decided),play('duo_4',decided),play(4,[12,4,0,3,7,15,11,8,14,1]),play('today',[7,6,14,10,9,8,11,15,12,13])]){
  assert.equal('draw' in t,false)
  assert.equal('hardDraw' in t,false)
 }
 assert.equal(b.draws,5)
 assert.equal(b.victory,1)
})

test('星垣选题显示实际空位、草稿剩余数和提示落点，错误满盘仍可修改',()=>{
 const c=ctx(273)
 for(const k of [...range(40),'today']){
  const q=lesson('math',k,c.seed),empty=q.start.filter(x=>!x).length
  assert.deepEqual(towerLoad(k,c),{total:empty,left:empty})
 }
 assert.equal(towerLoad(37,c).total,25)
 assert.equal(towerLoad(38,c).total,25)
 const s=session('math',c,39)
 for(let i=0;i<5;i++)assert.ok(raise(s,s.q.answer[s.active]))
 store(s,c)
 assert.deepEqual(towerLoad(39,c),{total:24,left:19})
 assert.deepEqual(towerLoad(39,ctx(273)),{total:24,left:24})
 const focus=session('math',c,31)
 assert.equal(focus.active,0)
 assert.match(advice(focus),/^已选中右上格。.*近处填 4。/)
 assert.equal(focus.active,3)
 assert.ok(raise(focus,4));assert.equal(focus.values[3],4)
 const end=session('math',c,0)
 assert.ok(raise(end,end.q.answer[end.active]))
 const at=end.active
 assert.ok(raise(end,end.q.answer[at]%3+1))
 store(end,c)
 assert.deepEqual(towerLoad(0,c),{total:2,left:0})
 assert.match(advice(end),/^已选中.*这里与其他线索不合/)
 assert.ok(raise(end,end.q.answer[at]))
 finish(end,c)
 assert.deepEqual(towerLoad(0,c),{total:2,left:2})
})

test('三艺 120 题的可读棋盘逐格有行列和可见线索，不读取隐藏答案',()=>{
 for(const id of ['math','li','shu'])for(const k of range(40)){
  const s=session(id,ctx(18),k),n=s.q.n
  s.q=new Proxy(s.q,{get(target,key){
   if(['answer','solution','best'].includes(key))throw Error('泄露答案 '+key)
   return target[key]
  }})
  assert.equal(readGuide(s),'')
  assert.ok(readCell(s,cursorOf(s)))
  for(let i=0;i<n*n;i++){
   const line=readCell(s,i),r=Math.floor(i/n),c=i%n
   assert.ok(line.startsWith('第'+(r+1)+'行第'+(c+1)+'列。'))
   assert.ok(readLine(s,i,true).startsWith('第'+(c+1)+'列'))
   assert.ok(readLine(s,i,false).startsWith('第'+(r+1)+'行'))
   assert.doesNotMatch(line,/undefined|null|NaN/)
   if(id==='math'){
    for(const [j,side] of [[r,'左'],[n+c,'上'],[2*n+r,'右'],[3*n+c,'下']])assert.ok(line.includes(side+(s.q.clues[j]||'无')))
   }
  }
 }
})
test('方向键读到金塔、候选、冲突、偏旁和已走墨线，只有主动提示才读虚线路径',()=>{
 const a=session('math',ctx(15),0)
 assert.match(readCell(a,0),/固定3层/)
 a.noting=true;raise(a,1);raise(a,2);assert.match(readCell(a,3),/空位，试数1、2/)
 a.noting=false;raise(a,3);assert.match(readCell(a,3),/已填3层，高度重复/)
 const b=session('shu',ctx(15),0)
 assert.equal(readCell(b,0),'第1行第1列。「明」的日，另一端月在第2行第2列。')
 advice(b);assert.equal(readGuide(b),'虚线从第1行第1列起，向下1格，向右1格。')
 for(const i of [0,3,4])trail(b,i,true)
 assert.match(readCell(b,3),/「明」的墨线，已接通/)
 assert.equal(readGuide(b),'')
 const c=session('li',ctx(30),'ai1_4')
 for(const i of [5,6,10,9])yourMove(c,i)
 advice(c)
 assert.match(readCell(c,9),/墨玉，上一手/)
 assert.match(readCell(c,3),/墨玉胜位/)
 assert.match(readGuide(c),/墨玉的胜位/)
})
test('打开今日题时保留开局日，读盘跨午夜仍按原日期结算，下一题使用新日期',()=>{
 const c=ctx(931);c.calendarDay=20261221
 let result
 c.complete=trial=>{result=trial}
 const s=session('math',c,'today')
 c.seed=932;c.calendarDay=20261222
 while(!s.analysis.done){
  assert.ok(readCell(s,s.active));assert.ok(raise(s,s.q.answer[s.active]))
 }
 finish(s,c)
 assert.equal(result.key,'daily-931')
 assert.equal(result.day,20261221)
 const next=session('math',c,'today')
 assert.equal(next.seed,932);assert.equal(next.calendarDay,20261222)
 assert.equal(c.progress.day,932);assert.equal(c.progress.stars.today,undefined)
})
