import {banquet,tune,courier,route,abacus,chapters} from '../src/curriculum-rules.js'
import {letters} from '../src/curriculum-brush.js'
export function moves(id,n,phase){
 const cmds=[]
 const tap=(key,i)=>cmds.push([key,i])
 if(id==='li'){
  const b=banquet(n)
  if(!phase)b.priority.forEach(k=>tap('person',k))
  if(phase===1){
   const row=b.initial.slice()
   b.answer.forEach((k,i)=>{
    if(row[i]===k)return
    const j=row.indexOf(k);tap('person',k);tap('person',row[i])
    ;[row[i],row[j]]=[row[j],row[i]]
   })
  }
  if(phase===2)b.presents.forEach((present,k)=>{tap('person',k);tap('present',present)})
 }
 if(id==='music'){
  tune(n,phase).goal.forEach(k=>tap('note',k))
  if(phase===2){tap('note',3);tap('note',0)}
 }
 if(id==='ward'){
  const map=courier(n,phase)
  let pos=map.start
  for(const to of [...map.points,map.finish]){
   for(const j of route(map,pos,to).path)tap('road',j)
   pos=to
  }
 }
 if(id==='shu'){
  for(const line of letters[chapters.shu[n-1][phase]])for(let i=1;i<line.length;i++){
   const dx=line[i][0]-line[i-1][0],dy=line[i][1]-line[i-1][1]
   tap('key',Math.abs(dx)>Math.abs(dy)?dx>0?'ArrowRight':'ArrowLeft':dy>0?'ArrowDown':'ArrowUp')
  }
 }
 if(id==='math'){
  const {initial,answer}=abacus(n,phase)
  answer.forEach((value,k)=>{
   if(initial[k]===value)return
   const j=initial.indexOf(value);tap('counter',j);tap('counter',k)
   ;[initial[j],initial[k]]=[initial[k],initial[j]]
  })
 }
 return cmds
}
