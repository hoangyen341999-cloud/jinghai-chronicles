// The material of the floor and the soles of both boots share a contact.
// Keep a little of the original surface tone beneath the recorded step.
const surfaces=['plank','stone','grass','sand','snow','landing']
const kinds={...Object.fromEntries(surfaces.map(key=>[key,'steps'])),
 step:'steps',impact:'impact',motor:'motor',clang:'clang',parry:'clang',clash:'clang',
 whoosh:'whoosh',slash:'whoosh',dodge:'whoosh',arrow:'whoosh'}
const cues={
 // Minimum interval, level, start offset in the trimmed recording.
 steps:[.135,.54,.018],impact:[.074,.90,.044],motor:[.165,.80,.012],
 clang:[.108,.72,.043],whoosh:[.086,.88,.043]
}
const fallback={step:'stone',impact:'landing',motor:'blade',clang:'clash',whoosh:'slash',arrow:'slash'}
export const localVoice=name=>Object.hasOwn(fallback,name)?fallback[name]:name

async function decode(ac,url){
 // Data URLs work under file:// and offline, with no fetch or extra context.
 if(!url.startsWith('data:')){
  const res=await fetch(url,{priority:'low'})
  if(!res.ok)throw Error('声音加载失败')
  return ac.decodeAudioData(await res.arrayBuffer())
 }
 const binary=atob(url.slice(url.indexOf(',')+1))
 const bytes=new Uint8Array(binary.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
 return ac.decodeAudioData(bytes.buffer)
}
export function foley(ac,clips){
 const groups=new Map()
 for(const [kind,urls] of Object.entries(clips||{})){
  if(!Object.hasOwn(cues,kind))continue
  const slots=[],group={slots,next:0,last:-Infinity}
  groups.set(kind,group)
  // A missing clip cannot delay a gesture, nor play it later in another scene.
  urls.forEach((url,index)=>decode(ac,url).then(buffer=>{slots[index]=buffer}).catch(()=>{}))
 }
 return {
  take(name,t){
   const kind=kinds[name],group=groups.get(kind)
   if(!group?.slots.length)return
   const [interval,gain,offset]=cues[kind]
   if(t-group.last<interval)return false
   const {slots}=group
   let buffer
   for(let i=0;i<slots.length&&!buffer;i++){
    buffer=slots[group.next]
    group.next=(group.next+1)%slots.length
   }
   if(!buffer)return
   group.last=t
   const layer=surfaces.includes(name)?.51:name==='parry'?.56:name==='dodge'?.32:0
   const rate=name==='arrow'?1.61:name==='parry'?1.16:name==='dodge'?.86:name==='landing'?.82:1
   return {buffer,gain,rate,layer,offset}
  },
  reset(){for(const g of groups.values())g.last=-Infinity},
  dispose(){groups.clear()}
 }
}
