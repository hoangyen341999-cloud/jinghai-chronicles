import {deck,director,seam} from './recordings.js'
import {prelude as fiveVoices,duration} from './prelude.js'
import {chain,chord,clamp,rng} from './muse-sound.js'
import {createAtmosphere} from './muse-nature.js'
import {createSoundscape} from './soundscape.js'
import {soundMix} from './soundscape-field.js'
const shores={title:.043,world:.063,night:.06,rest:.117,show:.025,study:.011,battle:.012,music:0}
let stageVolume=.86,stageMusic=1
export const getVolume=()=>stageVolume*stageMusic
function surf(ac,destination){
 const input=ac.createGain();input.gain.value=0
 let sources=[]
 for(let pan of [-.59,.59]){
  const buffer=ac.createBuffer(1,Math.floor((pan<0?8.89:12.5)*22050),22050)
  const a=buffer.getChannelData(0),rand=rng(pan>0?137:271)
  let fast=0,slow=0
  for(let i=0;i<a.length;i++){
   const u=i/a.length,b=rand()-.5,swell=Math.sin(u*Math.PI)**4
   fast+=(.06+.18*swell)*(b-fast);slow+=.017*(fast-slow)
   a[i]=(.17+.74*swell)*(fast-.65*slow)*Math.min(1,i/1000,(a.length-i)/1000)
  }
  const source=ac.createBufferSource();source.buffer=buffer;source.loop=true
  if(ac.createStereoPanner){
   const p=ac.createStereoPanner();p.pan.value=pan;source.connect(p);p.connect(input)
  }else source.connect(input)
  source.start(0,pan<0?1.2:7.4)
  sources.push(source)
 }
 input.connect(destination)
 return {change(n){input.gain.setTargetAtTime(n,ac.currentTime,.88)},stop(){for(const o of sources)o.stop()}}
}
const validSong=song=>song&&Array.isArray(song.notes)&&song.notes.length>0&&song.notes.length<=64&&song.notes.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=0x7fffffff)&&song.beat>=40&&song.beat<=220
export function seaSound(clips){
 let ac,room,waves,mode='title',muted=false,incoming=null,step=0,at=0,timeout=0
 let concert=null,score,choice=null,bed='tide',lastHit=-1,effectBus
 const decide=director()
 function sync(){
  if(!score||closed)return
  const manual=concert||incoming||mode==='music'||natural()
  const key=choice!==null?choice:manual?'':bed
  const fade=!key ? .17 : choice!==null ? .68 : key==='doom'||key==='army' ? .88 : 1.55
  score.request(key,fade)
 }
 function adapt(state,dt){
  if(closed)return
  const key=decide({...state,quiet:weather},dt)
  if(bed!==key){bed=key;sync()}
 }
 function audition(key){
  if(key&&!Object.prototype.hasOwnProperty.call(seam,key))return
  choice=key
  if(key)enable()
  sync()
 }
 function status(){
  return {key:'',next:'',position:0,duration:0,error:'',...score?.status(),muted:muted||volume===0||levels.music===0}
 }
 let master,fxRoom,landscape,positioned=false,submersion=0,musicTone,musicSpace
 let weatherBus,drizzle=0
 const levels={music:1,effects:1,ambience:1},buses={}
 function mixer(){
  const gain=(dest,v)=>{const g=ac.createGain();g.gain.value=v;g.connect(dest);return g}
  const limiter=ac.createDynamicsCompressor()
  limiter.threshold.value=-5;limiter.knee.value=5;limiter.ratio.value=6
  limiter.attack.value=.004;limiter.release.value=.19;limiter.connect(ac.destination)
  master=gain(limiter,0)
  for(const type in levels)buses[type]=gain(master,levels[type])
  weatherBus=gain(buses.ambience,0)
  effectBus=gain(buses.effects,.57)
  score=deck(ac,gain(buses.music,.93))
  musicTone=ac.createBiquadFilter();musicTone.type='lowpass'
  musicTone.Q.value=-2;musicTone.frequency.value=18700;musicTone.connect(buses.music)
  musicSpace=gain(musicTone,1)
 }
 function mix(change){
  const result=soundMix(levels,change)
  if(change&&!closed){
   stageMusic=levels.music
   syncEffects()
   if(ac)for(const type in levels)buses[type].gain.setTargetAtTime(levels[type],ac.currentTime,.035)
  }
  return result
 }
 let sleeping=false,closed=false,weather='',nature
 const natural=()=>weather==='rain'||weather==='sea'
 // A saved choice can arrive immediately after entering the rest scene.
 // Wait until the end of the event to build only the sound that will play.
 const listen=()=>{
  if(!ac||closed)return
  nature.set(natural()?weather:drizzle?'rain':'')
  weatherBus.gain.setTargetAtTime(natural()?1:drizzle,ac.currentTime,.246)
  waves.change(positioned?0:weather==='rain'?.078:shores[mode])
 }
 let lastTap=-100,volume=stageVolume
 const syncEffects=()=>landscape?.setEffects(!sleeping&&!muted&&volume>0&&levels.effects>0)
 const update=()=>{
  if(!master||closed)return
  syncEffects()
  master.gain.setTargetAtTime(sleeping||muted?0:volume,ac.currentTime,.022)
 }
 function spatial(dt,state){
  if(!ac||sleeping||closed||state&&(mode==='rest'||mode==='music'))return
  const p=landscape.step(dt,state)
  if(p&&!positioned){positioned=true;waves.change(0)}
  // The rain heard under eaves is the same drop field as at the resting
  // stone, heard through shelter and softened as snow takes over at altitude.
  const rain=p?.rain?p.rain*.42*(1-p.inside*.64)*(1-p.water)*(1-p.high*.67)*(p.snow?.21:1):0
  if(Math.abs(rain-drizzle)>.011||!!rain!==!!drizzle){
   drizzle=rain
   if(!natural()){
    nature.set(drizzle?'rain':'')
    weatherBus.gain.setTargetAtTime(drizzle,ac.currentTime,.238)
   }
  }
  if(!p&&positioned){
   positioned=false
   // During a world pause leave open water still. Other scenes bring
   // their own atmosphere back in listen() on the next microtask.
   if(mode!=='world'&&mode!=='night')listen()
  }
  const wet=p?.water||0
  if(Math.abs(wet-submersion)>.008||wet===0&&submersion){
   submersion=wet
   musicTone.frequency.setTargetAtTime(18700*Math.exp(-3.15*wet),ac.currentTime,.093)
   musicSpace.gain.setTargetAtTime(1-.37*wet,ac.currentTime,.148)
  }
 }
 const pause=()=>{
  sleeping=document.hidden;update()
  if(!ac)return
  if(sleeping){landscape.pause();ac.suspend().catch(()=>{})}
  else{ac.resume().catch(()=>{})}
 }
 const reset=(done=false)=>{
  if(concert){concert=null;room?.stop('prelude',.17)}
  at=(ac?.currentTime||0)+.1
  if(!done)room?.stop('song',.14)
  step=0
  if(done)sync()
 }
 const tick=()=>{
  if(!incoming&&!concert||closed||!ac||ac.state!=='running'||sleeping||mode==='music'||natural())return
  const now=ac.currentTime
  if(concert){
   const {notes,start}=concert
   while(notes.length&&start+notes[0].time<=now+.21){
    const v=notes.shift()
    room.tone(v.id,v.k,start+v.time,v.g*.87,v.pan,v.len,2,'prelude',v.bend)
   }
   if(now<start+duration)return
   concert=null;sync()
  }
  if(at<now-.1)at=now+.038
  while(incoming&&at<=now+.22){
   chord(room,incoming,step++,at)
   at+=30/incoming.beat
   if(step===incoming.notes.length){incoming=null;reset(true)}
  }
 }
 function enable(){
  if(closed)return
  const AC=window.AudioContext||window.webkitAudioContext
  if(!AC)return
  if(!ac){
   try{ac=new AC({latencyHint:'interactive'})}catch{return}
   mixer()
   room=chain(ac,musicSpace);waves=surf(ac,buses.ambience)
   nature=createAtmosphere(ac,weatherBus)
   landscape=createSoundscape(ac,buses.ambience,effectBus,clips)
   sleeping=document.hidden
   listen()
   update();sync();at=ac.currentTime+.126
   timeout=setInterval(tick,45)
   document.addEventListener('visibilitychange',pause)
  }
  if(ac.state==='suspended'||ac.state==='interrupted')ac.resume().catch(()=>{})
 }
 function sfx(name,n){
  if(muted||sleeping||closed)return
  if(!ac)enable()
  if(!ac)return
  if(name==='hit'){
   if(ac.currentTime-lastHit<.085)return
   lastHit=ac.currentTime
  }
  if(landscape.sfx(name,n))return
  fxRoom??=chain(ac,effectBus)
  const t=ac.currentTime+.008
  if(name==='tap'&&t-lastTap<.045)return
  const play=(v,k,vol=.28,wait=0,d=1.25,pan=0)=>fxRoom.tone(v,k,t+wait,vol,pan,d,0,'fx')
  if(name==='tap'){lastTap=t;play(4,3,.135,0,.176,.05);play(0,5,.084,.004,.28)}
  else if(name==='hit'){play(3,-4,.32,0,.42);play(4,0,.21,.035,.126)}
  else if(name==='win'){
   for(let [i,k] of [0,3,4,7,8,10].entries())play(i>3?2:0,k,.31-i*.024,i*.115,2.4,i*.12-.29)
   play(1,3,.219,.33,1.36,.33)
  }else if(name==='fail'){
   play(0,3,.215,0,1.1);play(0,1,.232,.165,1.2)
  }else if(name==='good'||name==='happy'){
   play(0,4,.254,0,.91,-.2);play(0,5,.28,.091,1.23,.19)
   play(2,10,.115,.13,1.65,.28)
  }else if(name==='leafPick'||name==='leafSet'){
   const pitch=4+(n%4)*2
   const up=name==='leafPick'
   play(2,pitch,.13,0,1.27,up?-.26:.12)
   play(3,pitch+(up?2:-2),.078,up?.097:.22,1.83,up?.24:-.29)
  }else if(name==='wind'){
   play(6,0,.377,0,1.5,-.35);play(6,1,.282,.228,1.4,.46)
  }else if(name==='whale'){
   play(5,-6,.38,0,2.7,-.28);play(5,-3,.18,.66,2.47,.41)
  }else if(name==='lute'){
   play(8,n?5:0,n?.38:.56,0,1.17,n?.14:-.14)
  }else if(name==='inlay'){
   // A spare eight-note theme gains a second instrument as each wing lights.
   const pan=.52*Math.sin(n.i*Math.PI/4)
   play(0,n.pitch,.22,0,1.75,pan)
   if(n.count)play(2,n.pitch-5,.2,.016,2.4,pan)
   if(n.count>1)play(3,n.pitch+2,.12,.264,1.6,-pan)
   if(n.full)play(1,n.pitch+5,.17,.14,2.1,-pan)
   if(n.stars>=20)play(0,n.pitch+7,.094,.38,1.39,pan)
  }else if(name==='bayTone'){
   play(3,n,.35,0,3.34,-.21+n*.04)
   play(2,n-5,.19,.011,2.67,.25)
   play(3,n-7,.098,.36,2.78,-.36)
  }else if(name==='note'){
   const k=clamp(Math.round(n)||0,0,14)
   play(0,k,.41,0,1.78,k*.05-.34)
  }else play(0,4,.185,0,.49)
 }
 function play(song){
  if(!validSong(song))return false
  if(!ac)enable()
  if(!ac||closed||mode==='music'||natural())return false
  reset();incoming={beat:song.beat,notes:song.notes.slice()}
  sync();at=ac.currentTime+.102
  return true
 }
 function stop(){incoming=null;reset();sync()}
 function tideSong(){
  if(concert){stop();return false}
  if(!ac)enable()
  if(!ac||closed||muted||natural()||mode==='music')return false
  incoming=null;reset()
  concert={notes:fiveVoices(),start:ac.currentTime+.11};sync()
  return true
 }
 function scene(v){
  if(mode===v||!Object.prototype.hasOwnProperty.call(shores,v))return
  if(v!=='world'&&v!=='night')spatial(0,null)
  mode=v;weather=mode==='rest'?'rain':''
  stop();queueMicrotask(listen)
 }
 function quiet(name='rain'){
  if(mode!=='rest'||weather===name||!['rain','sea','flute',''].includes(name))return
  const wasNatural=natural()
  weather=name
  if(wasNatural!==natural())stop()
  queueMicrotask(listen)
 }
 function mute(b){muted=!!b;if(muted&&concert)stop();update()}
 function dispose(){
  closed=true;clearInterval(timeout);score?.dispose()
  document.removeEventListener('visibilitychange',pause)
  room?.stop();fxRoom?.stop();landscape?.dispose();waves?.stop();nature?.stop();ac?.close().catch(()=>{})
 }
 return {adapt,audition,status,enable,sfx,scene,quiet,play,stop,mute,dispose,tideSong,spatial,mix,get performing(){return !!concert},beat(){return ac&&incoming?step+(ac.currentTime-at)*incoming.beat/30:null},volume(v){stageVolume=volume=Number.isFinite(v)?clamp(v):.85;update()}}
}
