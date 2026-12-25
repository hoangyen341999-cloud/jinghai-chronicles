// Eight cells of the player's score become a call. Preserve rests and never
// mutate a source song. The three responses share the music room's pitch set.
export const patterns=[
 ['回澜','从最后一格往回唱，空拍也跟着翻转。'],
 ['倒影','沿中间的徵音上下翻转。越高的音，回声越低。'],
 ['逐浪','把开头两格挪到末尾，同一段旋律换个起点。']
]
export function lead(mask){
 for(const start of [0,7,14,22]){
  const a=(mask>>>start)&127
  if(a)return 31-Math.clz32(a)
 }
 return -1
}
export function respond(q,method){
 if(method===1)return q.map(p=>p<0?-1:6-p)
 if(method===2)return q.slice(2).concat(q.slice(0,2))
 return [...q].reverse()
}
export function verses(songs){
 const list=[]
 for(const song of songs||[]){
  if(!Array.isArray(song?.notes))continue
  for(let i=0;i<Math.min(64,song.notes.length);i+=8){
   const notes=Array.from({length:8},(_,n)=>lead(song.notes[i+n]))
   if(!notes.some(n=>n>=0))continue
   list.push({name:String(song.name||'无题'),line:1+i/8,notes,beat:[60,72,84,96,108,120].includes(song.beat)?song.beat:84})
  }
 }
 list.push({name:'闻川的短歌',line:1,notes:[0,3,4,-1,6,-1,3,2],beat:84})
 return list
}
export function duet(q,method,beat){
 const a=respond(q,method)
 const voice=(p,v=0)=>p<0?0:1<<(p+7*v)
 const call=q.map(p=>voice(p)),reply=a.map(p=>voice(p,1))
 const melody=q.filter(n=>n>=0)
 const root=melody[0]??0
 // Four phrases. Bare zither, flute, counterpoint, then a staggered return.
 const join=call.map((n,i)=>n|reply[i]|(i===0?voice(root,2):0))
 const ending=call.map((n,i)=>{
  if(i===7)return 0
  if(i===6)return voice(root)|voice(root,2)
  return n|(i>=2?reply[i-2]:0)
 })
 return {notes:[...call,...reply,...join,...ending],beat,duet:false}
}
