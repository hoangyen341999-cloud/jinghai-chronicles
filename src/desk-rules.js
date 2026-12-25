// Simulation code is independent of camera, WebGL and UI.
export const range=n=>Array.from({length:n},(_,i)=>i)
export function seeded(n){
 let s=(n>>>0)||73
 return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
}
export function mix(seq,rnd){
 const a=seq.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(rnd()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
export const row=(x,n)=>Math.floor(x/n)
export const col=(x,n)=>x%n
export const distance=(a,b,n)=>Math.abs(row(a,n)-row(b,n))+Math.abs(col(a,n)-col(b,n))
export function rotate(cell,n,r){
 let x=cell%n,y=row(cell,n)
 if(r&4)x=n-1-x
 for(let i=0;i<(r&3);i++)[x,y]=[n-1-y,x]
 return x+y*n
}

// 礼 · The reply must meet the last stone along its rank or file.
// A board has no renderer references and only its chronological history is saved.
const memo=new Map()
export function lines(n,k){
 let id=n*10+k,g=memo.get(id)
 if(g)return g
 let all=[],each=range(n*n).map(()=>[]),axis=[]
 for(let i=0;i<n*n;i++){
  const x=i%n,y=row(i,n)
  axis.push(range(n*n).filter(j=>j!==i&&(j%n===x||row(j,n)===y)))
  for(let [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
   const a=x+(k-1)*dx,b=y+(k-1)*dy
   if(a<0||a>=n||b>=n)continue
   const line=range(k).map(t=>i+t*(dx+n*dy))
   all.push(line)
   for(let j of line)each[j].push(line)
  }
 }
 g={all,each,axis,n,k,center:range(n*n).map(i=>n-Math.abs(i%n-(n-1)*.5)-Math.abs(row(i,n)-(n-1)*.5))}
 memo.set(id,g)
 return g
}
export function hand(g,moves){
 const a=new Int8Array(g.n*g.n)
 for(let i=0;i<moves.length;i++)a[moves[i]]=1+i%2
 return a
}
export function allowed(g,a,last){
 if(last!=null){
  const v=g.axis[last].filter(j=>!a[j])
  if(v.length)return v
 }
 const v=[]
 for(let i=0;i<a.length;i++)if(!a[i])v.push(i)
 return v
}
export function lineAt(g,a,cell,who){
 if(cell==null)return
 return g.each[cell].find(line=>line.every(j=>j===cell||a[j]===who))
}
function order(g,a,moves,who){
 return moves.map(i=>{
  let s=g.center[i]
  for(let line of g.each[i]){
   let good=0,bad=0
   for(const m of line)if(a[m]===who)good++;else if(a[m])bad++
   if(!bad)s+=good===g.k-1?1e6:pow[good]
   if(!good)s+=bad===g.k-1?120:.79*pow[bad]
  }
  return [s,i]
 }).sort((a,b)=>b[0]-a[0]).map(x=>x[1])
}
const pow=[1,5,32,180,500]
// Exact proof of a forced mate in at most k own moves. All legal replies
// are considered. A single counterexample suffices to reject a candidate.
export function force(g,a,last,who,k,all=false){
 const result=[]
 function solve(from,depth){
  const moves=allowed(g,a,from)
  if(!moves.length)return false
  const root=depth===k
  for(const i of depth===1?moves:order(g,a,moves,who)){
   let ok=!!lineAt(g,a,i,who)
   if(!ok&&depth>1){
    a[i]=who
    const replies=allowed(g,a,i)
    ok=replies.length>0
    for(let j of replies)if(lineAt(g,a,j,3-who)){ok=false;break}
    if(ok)for(let j of replies){
     a[j]=3-who
     const res=solve(j,depth-1)
     a[j]=0
     if(!res){ok=false;break}
    }
    a[i]=0
   }
   if(ok){
    if(root)result.push(i)
    if(!root||!all)return true
   }
  }
  return false
 }
 solve(last,k)
 return result
}
function positional(g,a,last,side){
 let score=0
 for(let line of g.all){
  let positive=0,negative=0
  for(let m of line)if(a[m]===side)positive++;else if(a[m])negative++
  if(!negative)score+=pow[positive]
  if(!positive)score-=pow[negative]
 }
 let now=0
 for(const i of allowed(g,a,last))if(lineAt(g,a,i,side))now++
 return now>0?2600+score:score
}
// The response AI uses a fixed node budget and no timers or online service.
export function choose(g,a,last,player,rank,rnd=Math.random){
 const legal=allowed(g,a,last)
 if(!legal.length)return -1
 for(const i of legal)if(lineAt(g,a,i,player))return i
 if(rank===0&&rnd()<.65)return legal[Math.floor(rnd()*legal.length)]
 const depth=[1,3,5,6][rank]||3,cap=[150,1100,5100,10000][rank]||900
 let visits=0
 function search(previous,side,ply,alpha,beta){
  if(ply<=0||visits++>cap)return positional(g,a,previous,side)
  const moves=allowed(g,a,previous)
  if(!moves.length)return 0
  for(let i of moves)if(lineAt(g,a,i,side))return 100000+ply
  let best=-1e7
  for(const i of order(g,a,moves,side)){
   a[i]=side
   const v=-search(i,3-side,ply-1,-beta,-alpha)
   a[i]=0
   best=Math.max(v,best)
   alpha=Math.max(alpha,best)
   if(alpha>=beta)break
  }
  return best
 }
 let best=-1e7,choice=legal[0]
 for(const i of order(g,a,legal,player)){
  a[i]=player
  const v=-search(i,3-player,depth-1,-1e7,-best+1)+rnd()*(rank<2?8:.15)
  a[i]=0
  if(v>best){best=v;choice=i}
 }
 return choice
}

// 数 · Sight-lines are ordered west, north, east and south. Each line is
// stored in the order encountered by the eye when standing at its clue.
export function views(n){
 const axes=[]
 for(let j=0;j<n;j++)axes.push(range(n).map(x=>j*n+x))
 for(let i=0;i<n;i++)axes.push(range(n).map(y=>y*n+i))
 return [...axes,...axes.map(line=>line.slice().reverse())]
}
export function skyline(values){
 let h=0
 return values.map(v=>v>h?(h=v,true):false)
}
export function seen(values){
 let count=0,h=0
 for(let v of values)if(v>h){h=v;count++}
 return count
}
export function analyze(n,a,clues){
 const scope=views(n),conflicts=new Set(),mistakes=[]
 for(let line of scope.slice(0,2*n))for(let j of line){
  if(a[j]&&line.some(x=>x!==j&&a[x]===a[j]))conflicts.add(j)
 }
 let count=0
 const checks=scope.map((line,k)=>{
  if(!clues[k])return null
  const values=line.map(j=>a[j]),filled=values.every(Boolean)
  const right=filled&&seen(values)===clues[k]
  if(filled&&!right)mistakes.push(k)
  if(right)count++
  return right?1:filled?-1:0
 })
 return {checks,conflicts,mistakes,count,done:!mistakes.length&&!conflicts.size&&a.every(Boolean)}
}
const perms={}
function permutations(n){
 if(!perms[n]){
  function perm(all){
   if(!all.length)return [[]]
   return all.flatMap(x=>perm(all.filter(v=>v!==x)).map(p=>[x,...p]))
  }
  perms[n]=perm(range(n).map(i=>i+1)).map(v=>({v,l:seen(v),r:seen(v.slice().reverse())}))
 }
 return perms[n]
}
// Full row permutations guarantee Latin uniqueness. While filling a column,
// a wrong visible count on a partial prefix also prunes its whole branch.
export function towerSolutions(n,start,clues,limit=2){
 const output=[],a=start.slice(),pool=permutations(n)
 const options=range(n).map(y=>pool.filter(({v,l,r})=>{
  if(clues[y]&&l!==clues[y]||clues[y+n*2]&&r!==clues[y+n*2])return false
  return v.every((h,x)=>!start[y*n+x]||start[y*n+x]===h)
 }))
 const masks=range(n).map(()=>0)
 function solve(y){
  if(y===n){
   for(let x=0;x<n;x++)if(clues[n*3+x]&&seen(range(n).map(r=>a[(n-1-r)*n+x]))!==clues[n*3+x])return
   output.push(a.slice());return
  }
  for(let {v} of options[y]){
   let ok=true
   for(let x=0;x<n;x++){
    if(masks[x]&(1<<v[x])){ok=false;break}
    a[y*n+x]=v[x]
    let c=clues[n+x]
    if(c){
     let h=0,m=0
     for(let j=0;j<=y;j++)if(a[j*n+x]>h){h=a[j*n+x];m++}
     if(m>c||(y===n-1||h===n)&&m!==c||m+n-h<c){ok=false;break}
    }
   }
   if(!ok)continue
   for(let x=0;x<n;x++)masks[x]|=1<<v[x]
   solve(y+1)
   for(let x=0;x<n;x++)masks[x]^=1<<v[x]
   if(output.length>=limit)return
  }
 }
 solve(0);return output
}
export function tower(seed,tier,slot){
 const rnd=seeded(seed),n=[3,3,4,4,5][tier]
 const transform=mix(range(n),rnd),X=mix(range(n),rnd),Y=mix(range(n),rnd)
 const answer=range(n*n).map(i=>transform[(X[col(i,n)]+Y[row(i,n)])%n]+1)
 const clues=views(n).map(v=>seen(v.map(j=>answer[j])))
 const start=answer.slice()
 let hiding=[2+slot,7+(slot>>2),9+slot,14+slot,21+slot][tier]
 for(let j of mix(range(n*n),rnd)){
  if(!hiding)break
  const prev=start[j]
  start[j]=0
  if(towerSolutions(n,start,clues).length>1)start[j]=prev
  else hiding--
 }
 let erase=[1,3,4,7,10][tier]+slot%4
 for(let j of mix(range(clues.length),rnd)){
  if(!erase)break
  const prev=clues[j]
  clues[j]=0
  if(towerSolutions(n,start,clues).length>1)clues[j]=prev
  else erase--
 }
 return {n,clues,start,answer}
}


// Teaching aid. Project all line permutations onto one empty tile, then
// intersect the heights allowed by its row and column. Works independently
// of the stored solution and supplies reasons that can be checked by hand.
export function inferTower(n,values,clues){
 const axes=views(n),pool=permutations(n)
 const candidates=axes.slice(0,2*n).map((axis,k)=>{
  const left=clues[k],right=clues[k+2*n]
  const legal=pool.filter(({l,r,v})=>
    (!left||left===l)&&(!right||right===r)&&
    axis.every((i,j)=>!values[i]||values[i]===v[j]))
  return axis.map((_,j)=>[...new Set(legal.map(p=>p.v[j]))].sort())
 })
 // All direct single-cell implications are helpful. Prefer short and
 // concrete explanations, because two five-value lists are hard to read.
 let best=null
 for(let i=0;i<values.length;i++){
  if(values[i])continue
  const x=i%n,y=Math.floor(i/n),row=candidates[y][x],col=candidates[n+x][y]
  const match=row.filter(v=>col.includes(v))
  if(match.length!==1)continue
  const value=match[0],size=row.length+col.length
  if(!best||size<best.size)best={i,row,col,value,size}
 }
 return best
}
