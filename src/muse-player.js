import {chain,chord,clamp,sample} from './muse-sound.js'
import {getVolume} from './muse-sea.js'
const bed=[-5,-6,-8,-7,-4,-6,-7,-5]
const seconds=()=>performance.now()*.001
export function player(ctx){
 let ac,mix,job=null,ended=false,token=0
 const pending=[]
 let target=0,awake=true
 function update(){
  const v=ctx.muted||!awake?0:getVolume()
  if(mix&&target!==v)mix.set(target=v)
 }
 function enable(){
  if(ended)return
  if(!ac){
   const AC=window.AudioContext||window.webkitAudioContext
   if(!AC)return
   try{ac=new AC({latencyHint:'interactive'})}catch{return}
   mix=chain(ac);mix.master.gain.value=target=ctx.muted?0:getVolume()
   // One sample at a time. Cold starts must not block a gesture.
   for(let k of [0,3,5,1,2,4,6])pending.push([0,k])
   for(let k of [-6,-5,-4,-7,-8,-3,-2,7,8])pending.push([0,k])
   for(let k=0;k<7;k++)pending.push([1,k],[2,k+5])
   function prime(){
    if(ended||!ac||!pending.length)return
    const [v,k]=pending.shift()
    sample(ac,v,k)
    token=setTimeout(prime,60)
   }
   token=setTimeout(prime,200)
  }
  if(ac.state==='suspended'||ac.state==='interrupted')ac.resume().catch(()=>{})
 }
 function strike(v,k,vol=1,drift=0,sustain=false){
  if(ended||ctx.muted||!awake)return
  enable()
  if(!mix)return
  const kind=v===3?8:(v<0||v>2)?0:v
  const shift=kind===2?5:0
  const now=ac.currentTime+.002
  if(v===4){
   if(k<=3)mix.tone(3,-6,now,.58*vol,-.27,.89,0,'hand')
   if(k>=3)mix.tone(4,-3,now+.009,.54*vol,.27,.47,0,'hand')
   return
  }
  const ref=mix.tone(kind,k+shift,now,(v===3?.528:[.568,.428,.282][kind])*vol,clamp((k-3)*.092,-.6,.6),v===3?1.79:[2.8,sustain?3.84:1.13,3.46][kind],0,'hand',drift)
  if(ref&&sustain)return {ref,kind,now}
 }
 function bend(note,offset){
  if(!note||!ac||note.kind===2||note.kind===8)return
  const amount=clamp(offset*1340,-198,198)
  const detune=note.ref.src.detune,t=ac.currentTime
  detune.cancelScheduledValues(t)
  detune.setTargetAtTime(amount,t,.038)
 }
 function lift(note){
  if(!note||!ac||note.ended)return
  note.ended=true
  const {ref,kind,now}=note
  const t=ac.currentTime
  if(kind===1&&t<now+3.53){
   const until=Math.max(t,now+.26)
   ref.amp.gain.cancelScheduledValues(until)
   ref.amp.gain.setTargetAtTime(0,until,.083)
   try{ref.src.stop(until+.45)}catch{}
  }else if(kind===0&&t<now+2.29){
   ref.src.detune.setTargetAtTime(0,t,.081)
  }
 }
 function ring(kind){
  if(ended||ctx.muted||!awake)return
  enable()
  if(!mix)return
  if(kind==='whale'){
   mix.tone(5,-6,ac.currentTime+.28,.335,-.31,2.69,0,'hand')
   for(let [i,k] of [7,9,11,13].entries())mix.tone(2,k,ac.currentTime+.46+i*.265,.119-i*.019,.31-i*.17,2.14,0,'hand')
   return
  }
  const chord=kind==='win'?[2,4,5,7,8]:kind==='save'?[0,3,5,8]:[3,5,4]
  chord.forEach((k,i)=>mix.tone(i===chord.length-1?2:0,k+(i===chord.length-1?5:0),ac.currentTime+.052+i*.128,i===chord.length-1?.152:.288,(i-2)*.18,2.77,0,'hand'))
 }
 function beat(i,t){
  const tone=(v,k,vol,pan=0,hold=2,dt=0)=>mix.tone(v,k,t+dt,vol,pan,hold,0,'score')
  const {kind,sheet,song}=job
  if(kind==='echo'){if(i>=0&&i<sheet.line.length)tone(0,sheet.line[i],.556,.029,1.59);return}
  if(kind==='song'){chord(mix,song,i%song.notes.length,t,'score');return}
  const unit=sheet?.unit||job.unit
  if(i<0){
   if(i%2===0){tone(4,1,.173,-.13,.26);tone(2,10,.044,.22,.47)}
   return
  }
  if(sheet&&i>=sheet.phrase.length)return
  const j=i%8,bar=Math.floor(i/8),root=bed[bar%8]
  const ambient=kind==='accompany'
  if(!j){
   tone(0,root,.244,-.31,2.62)
   tone(0,root+3,.229,-.21,2,.046)
   tone(7,root-3,.154,.06,1.44)
   if(ambient)tone(1,root+7,.117,.29,1.36,.171)
  }
  if(j===4){tone(0,root+1,.195,.15,1.8);tone(4,-1,.104,.14,.22)}
  if(j===0||j===4)tone(3,-8,ambient?.121:.207,.05,.86)
  else if(j%2===0)tone(4,0,ambient?.104:.129,-.13,.27)
  if(ambient&&(j===2||j===6))tone(0,root+5,.139,.01)
  if(sheet&&sheet.tier>0){
   if(j===3||j===7)tone(0,root+6,.124,.26,unit+.13,.008)
   if(j===6&&bar%2===0)tone(1,root+7,.091,.47,1,.06)
  }
  // In listening and slow rehearsal the target melody can be heard even
  // before the player learns the fingering. Live runs leave it to the hands.
  if(sheet&&sheet.phrase[i]!=='.'&&(kind==='preview'||sheet.slow)){
   const k=Number(sheet.phrase[i])
   tone(kind==='preview'?0:2,k+(kind==='preview'?0:5),kind==='preview'?.45:.083,.21,2.28)
  }
 }
 function tick(){
  update()
  if(ended||!job||job.paused||!ac||ac.state!=='running'||!awake)return
  const done=seconds()-job.origin
  // Anchor to monotonic time to keep animation, score and missed-beat counts
  // aligned even if a tab is briefly backgrounded or the audio clock starts late.
  while(job.next*job.unit<=done+.165){
   const i=job.next++,delta=i*job.unit-done
   if(delta>-.064&&!ctx.muted&&Number.isFinite(i))beat(i,ac.currentTime+Math.max(.003,delta))
  }
 }
 const interval=setInterval(tick,48)
 function pause(){
  if(!job||job.paused)return
  job.paused=true;job.at=seconds()-job.origin
  mix?.stop('score',.043)
 }
 function resume(){
  if(!job?.paused)return
  enable()
  job.paused=false;job.origin=seconds()-job.at
  job.next=Math.ceil(job.at/job.unit);tick()
 }
 function stop(){
  mix?.stop('score',.109);job=null
 }
 function start(kind,{sheet,song,at=0}={}){
  if(ended)return
  enable();stop()
  const unit=sheet?.unit||30/(song?.beat||84)
  const offset=(kind==='trial'?-sheet.lead:kind==='echo'?-.5:at*unit)-.092
  job={kind,unit,sheet,song,origin:seconds()-offset,next:Math.ceil(offset/unit),paused:false,at:0}
  tick()
 }
 function time(){
  return !job?0:(job.paused?job.at:seconds()-job.origin)+(job.kind==='trial'?job.sheet.lead:0)
 }
 function hide(){
  awake=!document.hidden
  if(!awake)mix?.stop('',.042)
  update()
 }
 document.addEventListener('visibilitychange',hide)
 function clear(){
  if(ended)return
  ended=true
  document.removeEventListener('visibilitychange',hide)
  clearTimeout(token);clearInterval(interval)
  mix?.stop('',.039)
  if(ac)ac.close().catch(()=>{})
 }
 return {enable,strike,bend,lift,ring,start,pause,resume,stop,time,clear,
  get progress(){return job?(job.paused?job.at:seconds()-job.origin)/job.unit:0},
  get kind(){return job?.kind||''},
  get paused(){return job?.paused}}
}
