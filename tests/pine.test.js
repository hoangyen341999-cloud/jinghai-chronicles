import test from 'node:test'
import assert from 'node:assert/strict'
import {games,opening,play,choices,reconstruct,position,bridgePath,bridgeEdges,count,flips,isJump} from '../src/pine-rules.js'
import {seeded} from '../src/desk-rules.js'
import {plan,explain} from '../src/pine-ai.js'
import {seat,remember,place,takeBack,select,moveAt,guide,reviewTo,prompt,validKey,currentStars,tryLine,original} from '../src/pine-session.js'
import {fresh,summary,found} from '../src/memory.js'
import {ready} from '../src/letters.js'

const win={
 drop:[32,30,31,25,34,35,33],
 flip:[26,25,19,27,22,16,30,18,28,23,9,2,12,10,24,32,4,33,31,5,11,29,34,17,13,3],
 bridge:[4,0,8,1,12,2,16,3,20],
 trail:[23,0,24,20,4,21,3,11,18,6,17,7,12],
 jump:[2722,813,2217,308,1703]
}
const draw=[32,31,26,25,30,24,20,35,18,12,33,6,0,29,19,14,23,27,8,2,13,17,7,21,15,1,34,11,5,9,28,22,16,10,4,3]
function context(){
 const s=fresh()
 s.trip.west={n:0}
 const old={at:13,stars:{0:3,13:1,today:2},drafts:{ai1_5:{count:1,moves:[4,9]}}}
 const ctx={s,progress:s.modes.li=structuredClone(old),save(){},complete:r=>summary(s,'li',r),discover:(key,title,desc)=>found(s,'li/'+key,title,desc,'li')}
 return {ctx,s,old}
}
function finish(ctx,key,moves){
 const s=seat(ctx,key)
 for(const m of moves)assert(place(s,m,ctx))
 assert(s.over)
 return s
}
test('落珠落在最低空格，满列不能再落，四子先胜或满盘和棋',()=>{
 const {ctx}=context(),s=seat(ctx,'drop3')
 assert.deepEqual(s.legal,[30,31,32,33,34,35])
 for(const m of [30,24,18,12,6,0]){
  assert.equal(moveAt(s,0),m);assert(place(s,m,ctx))
 }
 assert.equal(moveAt(s,30),undefined);assert(!place(s,0,ctx))
 for(const seq of [win.drop,[30,31,24,25,18,19,12],[30,31,25,32,34,26,20,33,27,21,15]]){
  const q=reconstruct('drop',seq)
  assert(q)
  assert.equal(q.at(-1).winner,1);assert.equal(q.at(-1).win.length,4)
 }
 const t=finish(ctx,'drop1',draw)
 assert(t.report.draw);assert.equal(t.report.stars,0)
 assert.equal(ctx.s.milestones.li.draws,1);assert.equal(ctx.s.milestones.li.firstStand,undefined)
})
test('夹玉沿八向夹翻且不跨空格，双方都无子可翻时提前收盘',()=>{
 const p=opening('flip')
 assert.deepEqual(p.moves,[9,16,19,26]);assert.deepEqual(flips(p,0),[])
 const m=reconstruct('flip',[16,10,19,13,12]).at(-1)
 assert.equal(m.changed.length,3)
 const ring=Array(36).fill(0)
 for(const i of [7,8,9,13,15,19,20,21])ring[i]=2
 for(const i of [0,2,4,12,16,24,26,28])ring[i]=1
 assert.equal(flips(position('flip',ring,1),14).length,8)
 const q=reconstruct('flip',win.flip).at(-1)
 assert.equal(q.winner,1);assert.equal(q.moves.length,0)
 assert.ok(q.board.includes(0));assert.equal(choices(q,1).length,0)
 assert(count(q,1)>count(q,2))
})
test('连续让手、离开与续局均保留真实执子方，悔棋回到人的上次决策',()=>{
 const {ctx}=context(),s=seat(ctx,'flip2')
 const line=[19,13,9,27,7,22,23,17,33,8,16,26,31,0,1,12,18,6,29,25,24,2,11,28,34,30,32]
 for(const m of line)assert(place(s,m,ctx))
 assert.equal(s.states[26].passed,1)
 assert.equal(s.analysis.passed,1)
 assert.equal(s.analysis.turn,2)
 remember(s,ctx)
 const re=seat(ctx,'flip2')
 assert.deepEqual(re.analysis.board,s.analysis.board)
 assert.match(prompt(re),/白玉无处可翻/)
 assert(takeBack(re));assert.equal(re.analysis.turn,1)
 assert.deepEqual(re.moves,line.slice(0,24))
})
test('连桥走刻线，不能越过边界，胜路与木盘上的 56 条线一致',()=>{
 assert.equal(bridgeEdges.length,56)
 for(const [i,j] of bridgeEdges)assert([1,4,5].includes(j-i)&&Math.abs(j%5-i%5)<=1)
 const excluded=Array(25).fill(0)
 for(const i of [0,6,12,18,24])excluded[i]=1
 assert(bridgePath(position('bridge',excluded,1),1).left>0)
 for(const seq of [win.bridge,[16,8,3,10,13,11,22,12,20,9]]){
  const end=reconstruct('bridge',seq).at(-1),route=end.win
  assert(end.winner);assert(route.length>=5)
  for(const [k,i] of route.entries())if(k)assert(bridgeEdges.some(([a,b])=>a===Math.min(i,route[k-1])&&b===Math.max(i,route[k-1])))
 }
})
test('踏雪直行封掉起点和中间每一格，不能跳过红印或穿过敌子',()=>{
 const p=opening('trail')
 assert(!p.moves.includes(2));assert(!p.moves.includes(18))
 const q=play(p,7)
 assert.deepEqual(q.changed,[22,17,12])
 assert.equal(count(q,-1),3);assert.equal(q.board[7],1)
 assert(!q.moves.includes(12));assert(!q.moves.includes(7))
 const end=reconstruct('trail',[20,0,5]).at(-1)
 assert.equal(end.winner,1);assert.equal(end.moves.length,0)
})
test('跃阵须先选子，能吃必吃，也能回跳，单子触底立即胜',()=>{
 const {ctx}=context(),s=seat(ctx,'jump3')
 assert.deepEqual(s.origins,[25,27,29])
 assert.equal(moveAt(s,20),undefined)
 assert(select(s,25));assert.equal(moveAt(s,20),2520)
 assert(select(s,27));assert.equal(moveAt(s,20),2720)
 for(const m of [2720,613,2006,813])assert(place(s,m,ctx))
 assert.deepEqual(s.analysis.moves,[620]);assert.equal(s.selected,6)
 assert(isJump(620));assert.equal(moveAt(s,20),620);assert(place(s,620,ctx))
 assert.equal(s.analysis.board[13],0);assert.equal(s.analysis.board[20],1)
 const end=reconstruct('jump',win.jump).at(-1)
 assert.equal(end.winner,1);assert.equal(end.last,3)
})
test('提示包含可执行的行动，能取胜时优先取胜，所有棋友给出合法应手',()=>{
 const {ctx}=context(),rng=seeded(675)
 for(const [kind,seq] of Object.entries(win)){
  const s=seat(ctx,kind+'3')
  guide(s)
  const m=moveAt(s,s.hint)
  assert(s.analysis.moves.includes(m));assert.match(s.comment,/第/)
  guide(s);assert.equal(s.hints,1)
  // In win.flip the last move actually loses on count. Use a different
  // endgame here where the player on turn really has a winning move.
  const before=kind==='flip'?[16,10,9,8,3,17,19,13,11,24,12,7,0,6,2,18,30,4,26,1,23,27,25,31,5,22,28,34,33,32,35]:seq.slice(0,-1)
  const p=reconstruct(kind,before).at(-1)
  for(const rank of [0,1,2]){
   const q=plan(p,rank,rng)
   assert.equal(q.after.winner,p.turn)
   assert(explain(p,q).length>2)
  }
 }
 const danger=reconstruct('drop',[30,35,31,29,32]).at(-1)
 for(const rank of [1,2])assert.equal(plan(danger,rank,rng).move,33)
})
test('旧局、日题与二十张棋桌互不覆盖，读入只认合法棋谱',()=>{
 const {old,ctx}=context()
 for(const kind of Object.keys(games))for(let rank=0;rank<4;rank++){
  const s=seat(ctx,kind+rank);assert(place(s,s.analysis.moves[0],ctx));remember(s,ctx)
 }
 const {pine,...classic}=ctx.progress
 assert.deepEqual(classic,old);assert.equal(Object.keys(pine.slots).length,20)
 for(const key of Object.keys(pine.slots))assert.equal(seat(ctx,key).moves.length,1)
 assert(!validKey('constructor'));assert(!validKey('jump4'));assert(validKey('jump0'))
 pine.slots.drop1={moves:[1,25]}
 assert.equal(seat(ctx,'drop1').moves.length,0)
 assert.equal(reconstruct('drop',[...win.drop,12]),null)
 assert.equal(reconstruct('trail',Array(300).fill(0)),null)
})
test('新棋推进迟叟支线，败局也算走完，复盘和读档不重复记账',()=>{
 const {ctx,s}=context()
 assert(!ready(s,'west'))
 const game=finish(ctx,'drop0',[35,30,29,31,23,32,34,33])
 assert(ready(s,'west'));assert(!game.report.won)
 const after=JSON.stringify(s)
 for(let i=0;i<=game.moves.length;i++){reviewTo(game,i);assert(!place(game,0,ctx))}
 reviewTo(game,null);remember(game,ctx)
 const archive=seat(ctx,'drop0',{review:true})
 assert(archive.review);assert(archive.over)
 assert.equal(JSON.stringify(s),after)
})
test('五印走通后留下一项发现，星数取最好；看旧棋谱不清空新草稿',()=>{
 const {ctx,s}=context()
 for(const [kind,seq] of Object.entries(win))assert.equal(finish(ctx,kind+'3',seq).report.stars,3)
 assert.equal(s.found['li/pine-five'].title,'松下五印')
 assert.equal(s.milestones.li.count,5)
 const game=seat(ctx,'trail3')
 guide(game);place(game,20,ctx);takeBack(game)
 assert(place(game,20,ctx));remember(game,ctx)
 const replay=seat(ctx,'trail3',{review:true});reviewTo(replay,1);remember(replay,ctx)
 assert.deepEqual(ctx.progress.pine.slots.trail3.moves,[20])
 for(const m of [0,5])assert(place(game,m,ctx))
 assert.equal(game.report.stars,1);assert(!game.report.seal)
 assert.equal(currentStars(ctx.progress.pine,'trail'),3)
 assert.equal(s.milestones.li.count,6)
})
test('五种棋各 400 局随机演算，所有终局均可重建，换边、让手和步数有界',()=>{
 const rng=seeded(597)
 for(const kind of Object.keys(games))for(let i=0;i<400;i++){
  let p=opening(kind)
  const seq=[]
  while(p.winner===null){
   assert(p.moves.length>0&&seq.length<160)
   const m=p.moves[Math.floor(rng()*p.moves.length)]
   const q=play(p,m)
   assert.equal(q.turn,q.passed?p.turn:3-p.turn)
   if(q.passed)assert(kind==='flip'&&!choices(q,q.passed).length)
   seq.push(m);p=q
  }
  assert.deepEqual(reconstruct(kind,seq).at(-1),p)
 }
})

test('复盘试招能换路线、退回原谱，演算到胜局仍不加分',()=>{
 const {ctx,s}=context()
 const end=finish(ctx,'trail3',win.trail)
 const snapshot=JSON.stringify(s)
 reviewTo(end,0)
 assert(tryLine(end))
 for(const m of [20,0,5])assert(place(end,m,ctx))
 assert(end.over);assert.equal(end.analysis.winner,1)
 remember(end,ctx);assert.equal(JSON.stringify(s),snapshot)
 assert(original(end));assert.equal(end.index,0);assert.deepEqual(end.moves,win.trail)
 reviewTo(end,2);assert(tryLine(end));assert(!takeBack(end))
 assert(place(end,win.trail[2],ctx));assert(takeBack(end));assert(!takeBack(end))
 assert(original(end));assert.equal(end.index,2)
 const game=finish(ctx,'drop1',win.drop)
 reviewTo(game,1);assert(!tryLine(game))
 reviewTo(game,2);assert(tryLine(game));assert(original(game))
})
