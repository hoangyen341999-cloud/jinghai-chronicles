import {portraitId} from './portrait-atlas.js'
import {faceGroups,facePresets,cleanFace} from './visage.js'

export const faceFields=faceGroups.flatMap(g=>g.fields)
const sameHead=(a,b)=>a.personal===b.personal&&portraitId(a)===portraitId(b)&&a.animal===b.animal&&faceFields.every(({key})=>a[key]===b[key])&&
 JSON.stringify(a.clay)===JSON.stringify(b.clay)&&JSON.stringify(a.tress)===JSON.stringify(b.tress)
export const same=(a,b)=>sameHead(a,b)&&JSON.stringify(a.body)===JSON.stringify(b.body)
export const caption=name=>typeof name==='string'?Array.from(name.replace(/[\x00-\x1f\x7f\u202a-\u202e]/g,'').trim()).slice(0,10).join(''):''
export const presetOf=f=>facePresets.findIndex(p=>sameHead(f,p.face))
const cleanSlot=x=>x?.face&&typeof x.face==='object'&&!Array.isArray(x.face)?{name:caption(x.name)||'旧影',face:cleanFace(x.face)}:null
export function mirrorSheet(saved){
 const original=cleanFace(saved?.face)
 const id=portraitId(original)
 if(id!==-1)original.likeness=id
 const slots=Array.from({length:6},(_,i)=>cleanSlot(saved?.slots?.[i]))
 let current={face:original,slots},stack=[current],at=0
 const samePage=(a,b)=>same(a.face,b.face)&&a.slots.every((p,i)=>{
  const q=b.slots[i]
  return p===q||!!(p&&q&&p.name===q.name&&same(p.face,q.face))
 })
 const changed=()=>!samePage(current,{face:original,slots})
 function commit(){
  if(samePage(current,stack[at]))return
  stack.splice(at+1);stack.push(current)
  if(stack.length>65)stack.shift()
  at=stack.length-1
 }
 function set(f,preview=false){
  current={...current,face:cleanFace(f)}
  if(!preview)commit()
 }
 function store(i,name){
  const cells=[...current.slots]
  cells[i]=name===null?null:{name:caption(name)||'小像 '+(i+1),face:current.face}
  current={...current,slots:cells};commit()
 }
 function travel(direction){
  commit();at=Math.max(0,Math.min(at+direction,stack.length-1))
  current=stack[at]
 }
 function inspire(group,rng=Math.random){
  const pick=list=>list[Math.floor(rng()*list.length)]
  const face=group?{...current.face}:{...pick(facePresets).face,body:current.face.body}
  for(const f of group?.fields||faceFields){
   if(f.type==='range')face[f.key]+=Math.round((rng()+rng()-1)*(group?38:25))
   else if(group||rng()<.23){
    face[f.key]=f.type==='color'?pick(f.options):Math.floor(rng()*f.options.length)
   }
  }
  set(face)
 }
 function reset(group){
  if(!group){set(original);return}
  const face={...current.face}
  for(const f of group.fields)face[f.key]=original[f.key]
  set(face)
 }
 return {
  get face(){return current.face},get slots(){return current.slots},get undo(){return at>0||!samePage(current,stack[at])},
  get redo(){return at<stack.length-1&&samePage(current,stack[at])},get dirty(){return changed()},
  original,set,store,travel,commit,inspire,reset,
  save(s,api){
   commit()
   const previous=s.modes.visage
   s.modes.visage={face:cleanFace(current.face),slots:current.slots.map(cleanSlot)}
   try{if(api.save()!==false)return true}catch{}
   if(previous===undefined)delete s.modes.visage
   else s.modes.visage=previous
   return false
  }
 }
}
