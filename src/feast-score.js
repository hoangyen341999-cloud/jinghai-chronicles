// Keep the old score array live. Edits replace individual notes so history is immutable.
export const beats=12,capacity=4
// Imported bags can contain partial scores. Bound the list before allocating history.
export function restoreNotes(notes,kinds){
 if(!Array.isArray(notes))return []
 const counts=Array(beats).fill(0),safe=[]
 for(const p of notes){
  if(!p||!Number.isInteger(p.i)||p.i<0||p.i>=beats||counts[p.i]>=capacity)continue
  if(!Number.isInteger(p.b)||p.b<0||p.b>=kinds)continue
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)continue
  safe.push(Number.isInteger(p.c)&&p.c>=0&&p.c<5?p:{...p,c:0});counts[p.i]++
  if(safe.length===beats*capacity)break
 }
 return safe
}
export function arranger(score){
 const past=score.map((_,i)=>score.slice(0,i)),future=[]
 const at=i=>score.filter(p=>p.i===i)
 function swap(notes){
  past.push(score.slice());if(past.length>64)past.shift()
  future.length=0;score.splice(0,score.length,...notes)
  return true
 }
 function step(from,to){
  if(!from.length)return false
  to.push(score.slice());score.splice(0,score.length,...from.pop())
  return true
 }
 return {
  at,
  add:p=>at(p.i).length<capacity&&swap([...score,p]),
  update:(p,patch)=>score.includes(p)&&swap(score.map(n=>n===p?{...n,...patch}:n)),
  remove:p=>score.includes(p)&&swap(score.filter(n=>n!==p)),
  clear:i=>at(i).length>0&&swap(score.filter(p=>p.i!==i)),
  copy:(from,to)=>from!==to&&at(from).length>0&&swap([...score.filter(p=>p.i!==to),...at(from).map(n=>({...n,i:to}))]),
  borrow:notes=>!score.length&&swap(notes.slice()),
  undo:()=>step(past,future),
  redo:()=>step(future,past),
  get hasRedo(){return !!future.length},
  get hasUndo(){return !!(past.length||score.length)}
 }
}
// The preview is read-only until explicitly borrowed.
export function overture(dragon){
 return [
  [[.53,.245,14]], [[.22,.29,12],[.79,.28,12]], [[.51,.32,8]],
  [[.29,.25,5],[.74,.24,0]], [[.52,.3,10]], [[.21,.31,6],[.8,.25,11]],
  [[.47,.24,4]], [[.27,.28,1],[.72,.32,7]], [[.53,.265,dragon?9:15]],
  [[.226,.32,2],[.76,.24,3]], [[.52,.29,13]], [[.18,.23,5],[.8,.28,5]]
 ].flatMap((notes,i)=>notes.map(([x,y,b],c)=>({i,x,y,c,b})))
}
export function treasures(route){
 return route.map((b,i)=>({i,b,c:i%5,x:[.29,.71,.49,.24,.69,.38,.74,.27,.53][i],y:[.3,.27,.21,.42,.32,.26,.38,.29,.22][i]}))
 .concat([.22,.5,.78].map((x,i)=>({x,y:x===.5?.215:.36,b:i+7,c:2,i:10})))
}
