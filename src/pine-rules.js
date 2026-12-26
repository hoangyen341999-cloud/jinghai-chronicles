// The five guest boards of 松下弈. A saved game consists only of a key
// and legal moves. Replaying the moves reconstructs passes, captures and wins.
import {lines,lineAt,range} from './desk-rules.js'

export const games={
 drop:{name:'落珠四连',n:6,verb:'点一列，玉珠落到底',goal:'横、竖或斜连四子',
  rules:'点一列的任意位置，棋子会落到这一列最低的空位。横、竖或斜线先连成四子就赢，满盘未连成则和棋。',
  tip:'别急着堵高处的缺口。你垫下的那一子，也许正好让对手踩上去成线。'},
 flip:{name:'夹玉翻色',n:6,verb:'夹住一排，翻成己色',goal:'收盘时子多者胜',
  rules:'点青点落子，与己方旧子在横、竖或斜线上夹住一串对方的棋子，中间的子全部翻色。一手能翻好几路，至少要翻一枚。',
  tip:'无处可翻就自动让对方再走，双方都不能翻时数子，多者胜，等数和棋。角上的棋子永远翻不走。'},
 bridge:{name:'两岸连桥',n:5,verb:'沿刻线相连，可拐弯',goal:'白通上下，墨通左右',
  rules:'任选空点落子。相邻的同色棋子沿横线、竖线或盘上刻出的右上斜线相连，可以转弯。白玉先接通上下两条白岸就赢，墨玉要接通左右两条墨岸。',
  tip:'只有刻着线的方向能相接。给同一座桥留两个缺口，对手往往只能堵住一处。'},
 trail:{name:'踏雪封路',n:5,verb:'直走几格，来路封住',goal:'让对手无路可走',
  rules:'双方各有一子。点青点横走或竖走任意格，不能穿过棋子或封印。离开的格和途中走过的格都会盖上红印，往后谁都不能再走。',
  tip:'谁先无路可走谁输。把路切成两半前，先数数留给自己的空格。'},
 jump:{name:'跃阵夺关',n:6,verb:'选一子，斜走或跳吃',goal:'先到对岸或困住对手',
  rules:'白玉向上，墨玉向下。先点带青环的己子，再点青点，沿斜线前进一步。若任一己子能跳过相邻敌子落在其后的空格，必须选一次跳吃，也可以向后跳。',
  tip:'每手最多跳一次。先有一子抵达对面底线就赢，吃光敌子或让对方无子能动也赢。'}
}
export const jade=['','白玉','墨玉']
export const where=(n,i)=>'第'+(1+Math.floor(i/n))+'行第'+(i%n+1)+'列'
const boardInfo={}
const four=lines(games.drop.n,4)
const rays=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1],[1,1],[-1,-1]]
function grid(n){
 if(boardInfo[n])return boardInfo[n]
 const all=range(n*n)
 const paths=all.map(i=>rays.map(([dx,dy])=>{
  const path=[]
  for(let x=i%n+dx,y=Math.floor(i/n)+dy;x>=0&&x<n&&y>=0&&y<n;x+=dx,y+=dy)path.push(y*n+x)
  return path
 }))
 const adj=paths.map(list=>list.slice(0,6).map(path=>path[0]).filter(i=>i!=null))
 return boardInfo[n]={all,paths,adj}
}
export function opening(kind){
 const n=games[kind].n,board=Array(n*n).fill(0)
 if(kind==='flip'){
  const nw=(n/2-1)*(n+1)
  board[nw]=board[nw+n+1]=1;board[nw+1]=board[nw+n]=2
 }
 if(kind==='trail'){board[2]=2;board[n*n-3]=1}
 if(kind==='jump'){
  for(let i=0;i<2*n;i++)if((i%n+Math.floor(i/n))%2){
   board[i]=2;board[n*n-1-i]=1
  }
 }
 return position(kind,board,1)
}
export function position(kind,board,turn){
 const p={kind,n:games[kind].n,board,turn,last:-1,from:-1,changed:[],passed:0,win:[],winner:null,moves:[]}
 p.moves=choices(p)
 return p
}
export function count(p,who){let n=0;for(const x of p.board)if(x===who)n++;return n}
export function flips(p,to,turn=p.turn){
 const {board,n}=p,result=[]
 if(board[to]!==0)return result
 for(const path of grid(n).paths[to]){
  let length=0
  for(const i of path){
   if(board[i]===3-turn){length++;continue}
   if(length&&board[i]===turn)for(let k=0;k<length;k++)result.push(path[k])
   break
  }
 }
 return result
}
// A jump may land at the same place from two different starts. Encode the
// start in the hundreds in this game only so that a move is unambiguous.
export const source=m=>Math.floor(m/100)
export const target=m=>m%100
export const isJump=m=>Math.abs(target(m)-source(m))>games.jump.n+1
export function choices(p,turn=p.turn){
 const {board,kind,n}=p,{all,paths}=grid(n),list=[]
 if(kind==='drop'){
  for(let x=0;x<n;x++)for(let i=x+n*(n-1);i>=0;i-=n)if(!board[i]){list.push(i);break}
 }else if(kind==='flip'){
  for(const i of all)if(!board[i]&&flips(p,i,turn).length)list.push(i)
 }else if(kind==='bridge'){
  for(const i of all)if(!board[i])list.push(i)
 }else if(kind==='trail'){
  const from=board.indexOf(turn)
  for(let d=0;d<4;d++)for(const i of paths[from][d]){
   if(board[i])break
   list.push(i)
  }
 }else{
  const forced=[]
  for(const i of all)if(board[i]===turn){
   for(let d=4;d<8;d++){
    const [near,far]=paths[i][d]
    if(board[near]===3-turn&&board[far]===0)forced.push(100*i+far)
    if(board[near]===0&&(turn===1?near<i:near>i))list.push(100*i+near)
   }
  }
  if(forced.length)return forced
 }
 return list
}
// A path through one's own pieces costs zero. Each empty crossing costs one.
// Search returns an actual border-to-border route, also used for the win glow.
export function bridgePath(p,who){
 const {n,board}=p,{adj}=grid(n),d=Array(n*n).fill(Infinity),parent=[],queue=[]
 for(let k=0;k<n;k++){
  const i=who===1?k:n*k
  if(board[i]===3-who)continue
  d[i]=board[i]?0:1;queue.push(i)
 }
 let edge=-1
 for(let k=0;k<queue.length;k++){
  const i=queue[k]
  if(who===1?i>=n*n-n:i%n===n-1){
   if(edge<0||d[i]<d[edge])edge=i
   continue
  }
  for(const j of adj[i]){
   if(board[j]===3-who)continue
   const alt=d[i]+Number(!board[j])
   if(alt<d[j]){d[j]=alt;parent[j]=i;queue.push(j)}
  }
 }
 const cells=[]
 for(let i=edge;i>=0;i=parent[i])cells.push(i)
 return {left:edge<0?n*n+1:d[edge],cells}
}
// Painting and path finding share the same set of edges, including the
// short descending diagonals at the lower right of the wooden lattice.
export const bridgeEdges=grid(games.bridge.n).adj.flatMap((links,i)=>links.filter(j=>j>i).map(j=>[i,j]))
// The UI and replay loader supply legal moves. Search uses this same function.
export function play(p,m){
 const {kind,n,turn}=p,board=p.board.slice(),other=3-turn,to=target(m)
 const q={kind,n,board,last:to,from:-1,turn:other,changed:[],passed:0,win:[],winner:null,moves:[]}
 if(kind==='flip'){
  q.changed=flips(p,to)
  for(const i of q.changed)board[i]=turn
 }else if(kind==='trail'){
  q.from=board.indexOf(turn)
  const step=(q.from% n===to%n?n:1)*Math.sign(to-q.from)
  for(let k=q.from;k!==to;k+=step){board[k]=-1;q.changed.push(k)}
 }else if(kind==='jump'){
  q.from=source(m);board[q.from]=0
  if(isJump(m)){
   const captured=(q.from+to)/2
   q.changed.push(captured);board[captured]=0
  }
 }
 board[to]=turn
 if(kind==='drop')q.win=lineAt(four,board,to,turn)||[]
 if(kind==='bridge'){
  const path=bridgePath(q,turn)
  if(!path.left)q.win=path.cells
 }
 if(kind==='jump'&&(turn===1?to<n:to>=n*(n-1)))q.win=[to]
 if(q.win.length){q.winner=turn;return q}
 q.moves=choices(q)
 if(!q.moves.length){
  if(kind==='flip'){
   q.moves=choices(q,turn)
   if(q.moves.length){q.turn=turn;q.passed=other}
   else{
    const a=count(q,1),b=count(q,2)
    q.winner=a===b?0:a>b?1:2
   }
  }else if(kind==='trail'||kind==='jump'){
   q.winner=turn;q.win=[to]
  }else q.winner=0
 }
 return q
}
export function reconstruct(kind,history){
 if(!Array.isArray(history)||history.length>160)return null
 const states=[opening(kind)]
 for(const m of history){
  const p=states.at(-1)
  if(!p.moves.includes(m))return null
  states.push(play(p,m))
 }
 return states
}
