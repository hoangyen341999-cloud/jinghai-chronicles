import {bridgePath,choices,count,isJump,play,source,target,where} from './pine-rules.js'
import {lines} from './desk-rules.js'

const four=lines(6,4)
const value=[0,2,10,70,999]
const flips=[
 92,-19,12,12,-19,92,
 -19,-36,-4,-4,-36,-19,
 12,-4,4,4,-4,12,
 12,-4,4,4,-4,12,
 -19,-36,-4,-4,-36,-19,
 92,-19,12,12,-19,92
]
export function freeSnow(p,who){
 const {board,n}=p,start=board.indexOf(who),seen=new Set([start])
 for(const i of seen){
  for(const j of [i+1,i-1,i+n,i-n]){
   if(board[j]===0&&Math.abs(j%n-i%n)<=1)seen.add(j)
  }
 }
 return seen.size-1
}
function evaluate(p,who){
 const {board,n,kind}=p,foe=3-who
 if(kind==='drop'){
  let result=0
  for(const line of four.all){
   let a=0,b=0
   for(const j of line){if(board[j]===who)a++;else if(board[j])b++}
   if(!b)result+=value[a]
   if(!a)result-=value[b]
  }
  return result
 }
 const can=color=>color===p.turn?p.moves.length:choices(p,color).length
 if(kind==='trail')return 8*(can(who)-can(foe))+12*(freeSnow(p,who)-freeSnow(p,foe))
 if(kind==='bridge'){
  let center=0
  for(let i=0;i<n*n;i++)if(board[i]){
   const x=i%n-2,y=Math.floor(i/n)-2
   center+=(6-Math.max(Math.abs(x),Math.abs(y),Math.abs(x+y)))*(board[i]===who?1:-1)
  }
  return 80*(bridgePath(p,foe).left-bridgePath(p,who).left)+center
 }
 if(kind==='flip'){
  const late=board.filter(x=>!x).length<=8
  let score=0
  for(let i=0;i<board.length;i++)if(board[i])score+=(flips[i]+(late?14:0))*(board[i]===who?1:-1)
  return score+(late?2:7)*(can(who)-can(foe))
 }
 let score=0
 for(let i=0;i<n*n;i++)if(board[i]){
  const r=Math.floor(i/n),steps=board[i]===1?n-1-r:r
  score+=(28+steps*steps*3+(i%n===0||i%n===n-1?4:0))*(board[i]===who?1:-1)
 }
 return score+2*(can(who)-can(foe))
}
const depths={drop:5,flip:4,bridge:3,trail:5,jump:5}
const victory=100000
function search(p,who,depth,lo,hi){
 if(p.winner!==null)return p.winner===0?0:(p.winner===who?1:-1)*(victory+depth)
 if(!depth)return evaluate(p,who)
 // A pass in 夹玉翻色 may allow the same player to move twice.
 const max=p.turn===who
 let best=max?-Infinity:Infinity
 for(const m of p.moves){
  const v=search(play(p,m),who,depth-1,lo,hi)
  if(max){best=Math.max(best,v);lo=Math.max(lo,v)}
  else{best=Math.min(best,v);hi=Math.min(hi,v)}
  if(lo>=hi)break
 }
 return best
}
export function plan(p,rank=2,random=Math.random){
 if(!p.moves.length)return null
 const pick=pool=>pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]
 const options=p.moves.map(move=>({move,after:play(p,move)}))
 const wins=options.filter(o=>o.after.winner===p.turn)
 if(wins.length)return pick(wins)
 if(rank===0&&random()<.72)return pick(options)
 const depth=rank===2?depths[p.kind]:rank===1?2:1
 let best=-Infinity,final=[]
 for(const option of options){
  // Keep the lower bound just below the best score so true ties remain
  // available without treating cut-off positions as tied.
  const score=search(option.after,p.turn,depth-1,best-1,Infinity)
  if(score>best){best=score;final=[]}
  if(score===best)final.push({...option,score})
 }
 return pick(final)
}
export function explain(p,option){
 const {n,kind,turn}=p,{move,after:q,score}=option
 const point=where(n,q.last),won=q.winner===turn
 if(kind==='drop'){
  const slot='第'+(move%n+1)+'列'
  if(won)return slot+'落到底，正好连成四子。'
  if(score<=-victory)return '试试'+slot+'。对手已有连续攻势，也可悔棋。'
  if(play({...p,turn:3-turn},move).winner===3-turn)return slot+'能堵住对手的四连。'
  return slot+'会落在第'+(1+Math.floor(move/n))+'行。留心上方的空位。'
 }
 if(kind==='flip'){
  const corner=(move%n===0||move%n===n-1)&&(move<n||move>=n*(n-1))
  return point+'翻 '+q.changed.length+' 子。'+(q.passed?'对方无处可下，你还能再走。':corner?'占下此角，往后不会再被翻走。':q.winner!==null?'双方无处可翻，收盘数子。':'对方还剩 '+q.moves.length+' 处可下。')
 }
 if(kind==='bridge'){
  if(won)return point+'接上两岸，整座桥就通了。'
  if(!bridgePath(play({...p,turn:3-turn},move),3-turn).left)return point+'正是对手最后一处桥缺。'
  const left=bridgePath(q,turn).left
  return point+'。若对方不拦，最少再补 '+left+' 子就能连通。'
 }
 if(kind==='trail')return point+'封住 '+q.changed.length+' 格，'+(won?'对手无路可走。':'对手只剩 '+q.moves.length+' 个落点。')
 return '从'+where(n,source(move))+(isJump(move)?'跳吃到':'走到')+point+'。'+(won?'这一手能取胜。':q.moves.some(isJump)?'对手须跳吃。':'')
}
