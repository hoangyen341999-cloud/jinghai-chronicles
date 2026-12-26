// Offsets are seconds in the seven embedded recordings. Align the overlapping
// transients in each pair of handles. Only the first pass plays the intro.
export const seam={
 tide:[61.26,1.18],sky:[53.60,1.55],depth:[49.19,1.72],moon:[59.04,1.90],
 rush:[45.40,.96],army:[53.42,.93],doom:[44.73,1.08]
}
export function trackFor({mode='world',idle='',night=false,modal='',flight=false,ride='',court=false,altar=false,fallen=false,lost=false,submerged=false,quiet=''}={}){
 if(mode==='title'||mode==='studio')return 'tide'
 if(fallen||lost)return 'moon'
 if(mode==='music'||idle==='choir'||idle==='rest'&&['rain','sea'].includes(quiet))return ''
 if(idle==='rampart'||idle==='abyss')return 'doom'
 if(idle==='front'||idle==='arena'||['ward','sword','archery'].includes(mode))return 'army'
 if(mode==='show'||idle==='course')return 'rush'
 if(mode!=='world'||['verse','tree','observatory'].includes(modal)||['rest','treeWood','sky'].includes(idle))return 'moon'
 if(idle==='mushroom')return 'depth'
 if(altar||idle==='nine'||idle==='ride')return 'sky'
 if(submerged)return 'depth'
 if(ride==='horse')return 'rush'
 if(flight||court)return 'sky'
 return night?'moon':'tide'
}
// Delay brief changes such as a single jump or skimming a wave.
export function director(){
 let current='tide',pending=current,held=0
 return (state,dt)=>{
  const key=trackFor(state)
  if(key!==pending){pending=key;held=0}
  held+=dt
  const delay=!key ? 0 : !current ? .04 : key==='army'||key==='doom' ? .15 : state.idle||state.mode!=='world' ? .26 : 1.05
  if(held>=delay)current=key
  return current
 }
}
export function splice(buffer,key){
 const rate=buffer.sampleRate,[period,overlap]=seam[key]
 const n=Math.round(overlap*rate),offset=Math.round(period*rate)
 if(offset+n>=buffer.length)throw Error('配乐长度不足 '+key)
 for(let c=0;c<buffer.numberOfChannels;c++){
  const d=buffer.getChannelData(c)
  for(let i=0;i<n;i++){
   const a=i/(n-1)*Math.PI/2
   d[offset+i]=d[offset+i]*Math.cos(a)+d[i]*Math.sin(a)
  }
 }
 return {buffer,start:n/rate,period:offset/rate,end:(n+offset)/rate}
}
export function deck(ac,out){
 const cache=new Map(),saved=new Map(),sources=new Set()
 let current=null,desired='',error='',closed=false,busy=false,fade=1
 function pos(t){
  const p=t.offset+Math.max(0,ac.currentTime-t.time)
  return p<t.end?p:t.start+(p-t.start)%t.period
 }
 async function load(key){
  if(cache.has(key))return cache.get(key)
  const node=document.getElementById('score-'+key)
  if(!node)throw Error('配乐资源不可用')
  let u
  if(node.dataset.url){
   const res=await fetch(node.dataset.url)
   if(!res.ok)throw Error('配乐资源不可用')
   u=new Uint8Array(await res.arrayBuffer())
  }else{
   const bytes=atob(node.textContent)
   u=new Uint8Array(bytes.length)
   for(let i=0;i<u.length;i++)u[i]=bytes.charCodeAt(i)
  }
  const clip=splice(await ac.decodeAudioData(u.buffer),key)
  if(!closed){
   for(const k of cache.keys())if(k!==current?.key)cache.delete(k)
   cache.set(key,clip)
  }
  return clip
 }
 // Interrupted transitions follow the audible level at the interruption.
 // Automate on the audio clock so dropped graphics frames cannot stall a loop.
 function ramp(t,inward,dur){
  const p=t.strip.gain,now=ac.currentTime
  const start=inward?0:Math.sin(Math.PI*.5*Math.min(1,Math.max(0,now-t.time)/t.rise))
  p.cancelScheduledValues(now);p.setValueAtTime(start,now)
  for(let i=1;i<=32;i++){
   const a=i*Math.PI/64
   p.linearRampToValueAtTime(inward?Math.sin(a):start*Math.cos(a),now+dur*i/32)
  }
 }
 function retire(dur){
  if(!current)return
  const t=current
  saved.set(t.key,pos(t));ramp(t,false,dur)
  t.src.stop(ac.currentTime+dur+.02);current=null
 }
 function play(key,clip){
  const src=ac.createBufferSource(),strip=ac.createGain()
  const rise=current?fade:Math.min(.32,fade)
  retire(rise)
  strip.gain.value=0;src.buffer=clip.buffer;src.loop=true
  src.loopStart=clip.start;src.loopEnd=clip.end
  src.connect(strip);strip.connect(out)
  const offset=saved.get(key)||0
  const slot={...clip,key,src,strip,offset,time:ac.currentTime,rise}
  sources.add(slot)
  src.onended=()=>{src.disconnect();strip.disconnect();sources.delete(slot)}
  src.start(slot.time,offset);ramp(slot,true,rise);current=slot
 }
 async function pump(){
  if(busy||closed)return
  busy=true
  try{
   while(!closed&&desired&&desired!==current?.key){
    const key=desired
    try{
     const clip=await load(key)
     if(!closed&&key===desired)play(key,clip)
    }catch{
     if(key===desired){error='这段原声暂时无法播放';break}
    }
   }
  }finally{busy=false}
 }
 return {
  request(key,duration=1.35){
   if(closed||key===desired&&!error)return
   desired=key;fade=duration;error=''
   if(!key)retire(duration)
   else pump()
  },
  status:()=>({key:current?.key||'',next:desired,error,position:current?pos(current):0,duration:current?.end||0}),
  dispose(){
   closed=true
   for(const t of sources){t.src.stop();t.strip.disconnect()}
   sources.clear();cache.clear();current=null
  }
 }
}
