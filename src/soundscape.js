import {octants} from './compass.js'
import {regions} from './regions.js'
// Near sound follows the player. Distant sources stay fixed in world space,
// including while the listener turns to locate a call on the shore.
import {clamp,rng} from './muse-sound.js'
import {listener,sourceAt,movement} from './soundscape-field.js'
import {foley,localVoice} from './foley.js'
import {waveform,sampleRate,hasVoice} from './soundscape-voices.js'
const {sin,cos,abs,min,max,floor,hypot,exp}=Math
const places={
 campus:[[0,9,24.5],[0,7,5.75],...octants.map(a=>[a.x,a.y+3,a.z])],
 trees:[[-52,10,30],[7,6,28],[-9,8,13],[13,7,6],[-24,9,1],[-11,14,-39],[23,9,-26]],
 tower:[-80,12,-7],...Object.fromEntries(regions.map(a=>[a.id,[a.x,a.y+1,a.z]]))
}
const nearest=(p,list)=>list.reduce((a,b)=>hypot(p.x-a[0],p.z-a[2])<hypot(p.x-b[0],p.z-b[2])?a:b)
const near=(p,r,theta,h=1)=>[p.x+sin(theta)*r,p.y+h,p.z+cos(theta)*r]
const gain=(ac,dest,value=1)=>{
 const node=ac.createGain();node.gain.value=value;node.connect(dest);return node
}
const filter=(ac,target,hz,q=.4)=>{
 const node=ac.createBiquadFilter()
 node.type='lowpass';node.frequency.value=hz;node.Q.value=q;node.connect(target)
 return node
}
const panner=(ac,target,pan=0)=>{
 if(!ac.createStereoPanner)return null
 const node=ac.createStereoPanner()
 node.pan.value=pan;node.connect(target);return node
}
const target=(param,n,t,tau=.086)=>param?.setTargetAtTime(n,t,tau)
const stereo=(ac,target,side)=>{
 const pos=panner(ac,target,side)
 return {node:pos||target,pan:pos?.pan}
}

// A pair of different-length reflections gives a wooden veranda a near wall.
// Water attenuates direct high frequencies, not just the total signal level.
function route(ac,out,initial){
 const gate=gain(ac,out,initial)
 const tone=filter(ac,gate,15500)
 const send=gain(ac,tone,0)
 for(const [side,time,amount] of [[-.59,.027,.53],[.67,.063,.36]]){
  const d=ac.createDelay(.25),s=stereo(ac,send,side)
  d.delayTime.value=time
  d.connect(filter(ac,gain(ac,s.node,amount),3520))
  tone.connect(d)
 }
 return {
  input:tone,
  adapt(t,p){
   const wet=p.water
   target(gate.gain,1,t,.066)
   target(tone.frequency,wet?15500*exp(-3.22*wet):15500-p.inside*5400,t,.073)
   target(send.gain,(.034+p.inside*.56)*(1-wet),t,.125)
  },
  silent(t){
   target(gate.gain,0,t,.053)
   target(send.gain,0,t,.042)
  },
  disconnect(){tone.disconnect();send.disconnect();gate.disconnect()}
 }
}

// Continuous textures use decorrelated noise offsets, changing spectral
// width, panning and slow unequal swells. No periodic pre-rendered soundtrack.
function beds(ac,air,action,buffer){
 const layers=new Map()
 function layer(key,bus,level,hz,side,rate=1){
  let voice=layers.get(key)
  if(!voice&&level<.001)return
  const t=ac.currentTime
  if(!voice){
   const offset=(layers.size*.8843+1.427)%buffer.duration
   const s=stereo(ac,bus,side),amp=gain(ac,s.node,0),cut=filter(ac,amp,hz)
   const src=ac.createBufferSource()
   src.loop=true;src.buffer=buffer;src.playbackRate.value=rate
   src.connect(cut);src.start(t,offset)
   src.onended=()=>{src.disconnect();cut.disconnect();amp.disconnect();if(s.pan)s.node.disconnect()}
   voice={src,s,amp,cut};layers.set(key,voice)
  }
  const {src,amp,cut,s}=voice
  target(amp.gain,level,t,bus===air?.204:.085)
  target(cut.frequency,hz,t,.156)
  target(s.pan,clamp(side,-.96,.96),t,.173)
  target(src.playbackRate,rate,t,.21)
 }
 return {
  turn(p,clock,v){
   const {breeze,high,snow,windPan,first,sea,water,inside,gust}=p
   const rush=clamp(v/(p.flying?27:18)),fly=p.flying||p.mode==='aboard'
   const wind=breeze*(.04+.048*high+(snow?.043:0)+(fly?.023:0))*(.46+.69*gust)
   const crest=.5+.5*cos(clock*1.075+sin(.434*clock)+p.z*.025)
   const foam=crest*crest,airWidth=462+gust*846
   layer('gust',air,wind,airWidth+high*540,.66*windPan,.86+.064*gust)
   layer('leaf',air,wind*.62+p.canopy*(p.zone==='tree'?.061:p.zone==='campus'?.033:.004)*(1-.47*p.night),airWidth*1.69,-.71*windPan,.982+.027*gust)
   const shore=sin(Math.atan2(p.x,p.z)-p.view)
   layer('wash',air,sea*(.068+.148*foam),532+foam*1391,.49*shore+.19*sin(.333*clock),.75+.17*crest)
   layer('undertow',air,(.121+.041*sin(.86*clock))*sea+water*(.315+.111*gust),water?233+53*gust:306,-.53*shore,water?.621:.82)
   const travel=clamp(v/(p.boat?13:21)),ski=p.mode==='ski'&&p.on
   const carving=abs(p.edge)
   const trail=water?.13:p.boat?.106:ski?.092+.024*carving:fly?.097:.019
   const near=(first?1.1:.93)*(1-inside*.81)*(.92+.093*sin(1.7*clock+.5)+.091*sin(clock*3.2))
   layer('slip',action,near*trail*travel,water?365:ski?4212:p.boat?3140:1380+833*rush,.32*windPan,1+.256*travel)
   layer('scuff',action,near*travel*(ski?.097+.096*p.braking:fly?.108:p.boat?.067:0),ski?752+350*p.braking:519,-.39*windPan,.68+.26*travel)
   // The outside ski bites as the skier leans. The rush of air continues
   // during a jump while the granular edge noise falls silent.
   const bite=clamp(carving+.88*p.braking),chatter=.87+.075*sin(clock*28)+.055*sin(clock*41)
   layer('edge',action,near*travel*bite*.112*chatter,2370+1840*carving+920*p.braking,-.62*p.edge,.67+.39*travel+.16*carving)
  },
  stop(){
   for(const {src,amp} of layers.values()){
    target(amp.gain,0,ac.currentTime,.037)
    src.stop(ac.currentTime+.38)
   }
   layers.clear()
  }
 }
}

// Exposed separately from the music sequencer so offline tests can render a
// complete journey through the actual native Web Audio graph.
export function createSoundscape(ac,ambience,effects,recordings){
 const bank=foley(ac,recordings)
 let actionsEnabled=true
 const random=rng(76631),walk=movement()
 const actions=route(ac,effects,0),air=route(ac,ambience,0)
 const clips=new Map(),sources=new Set(),last=new Map()
 let noise,loop,p,elapsed=0,since=0,sinceLife=0,sinceLandmark=0,sinceGear=0,closed=false,side=1
 function sample(name){
  const variant=['hoof','stone','plank','grass','sand','snow','stroke','bubble','leaves'].includes(name)?floor(random()*4):0
  const id=name+variant
  if(!clips.has(id)){
   const a=waveform(name,variant),b=ac.createBuffer(1,a.length,sampleRate)
   b.copyToChannel(a,0)
   clips.set(id,b)
  }
  return clips.get(id)
 }
 function noiseBed(){
  if(!noise){
   const r=rng(5371)
   noise=ac.createBuffer(1,Math.floor(sampleRate*4.781),sampleRate)
   const a=noise.getChannelData(0)
   let dc=0,pink=0
   for(let i=0;i<a.length;i++){
    const white=r()-.5
    pink+=.067*(white-pink)
    dc+=.0072*(pink-dc);a[i]=.634*(white-dc)+.652*(pink-dc)
   }
  }
  return beds(ac,air.input,actions.input,noise)
 }
 const at=(anchor)=>sourceAt(p,...anchor)
 function emit(name,vol,pan=0,anchor=null,direct=false){
  const now=ac.currentTime
  if(closed||vol<.005||sources.size>=26)return
  if(!anchor&&!actionsEnabled)return
  if(!anchor&&last.has(name)&&now-last.get(name)<(name==='hoof'?.066:.046))return
  last.set(name,now)
  const take=!anchor?bank.take(name,now):null
  if(take===false)return
  if(take){
   sound(name,vol*take.gain,pan,null,direct,take)
   vol*=take.layer
   if(vol<.005)return
  }
  sound(localVoice(name),vol,pan,anchor,direct)
 }
 function sound(name,vol,pan,anchor,direct,take){
  const now=ac.currentTime
  const b=take?.buffer||sample(name)
  const where=anchor?at(anchor):null
  const bus=direct?effects:anchor?air.input:actions.input
  const s=stereo(ac,bus,where?where.pan:pan)
  const base=vol*(.93+.11*random())
  const amp=gain(ac,s.node,base*(where?where.gain:1))
  const src=ac.createBufferSource()
  const tonal=name==='bell'||name==='eaves'
  src.buffer=b
  src.playbackRate.value=take?take.rate*(.969+random()*.062):tonal?1:.917+random()*.16
  const cut=where&&filter(ac,amp,13600-where.behind*7840)
  src.connect(cut||amp)
  if(s.pan&&(name==='slash'||name==='dodge'||name==='whoosh'))s.pan.linearRampToValueAtTime(-pan,now+.204)
  const voice={src,amp,s,anchor,cut,base,direct}
  sources.add(voice)
  src.onended=()=>{
   sources.delete(voice);src.disconnect();amp.disconnect();cut?.disconnect()
   if(s.pan)s.node.disconnect()
  }
  src.start(now+.004,take?.offset||0)
 }
 function setEffects(enabled){
  if(actionsEnabled===enabled||closed)return
  actionsEnabled=enabled
  bank.reset()
  if(enabled)return
  for(const voice of sources)if(!voice.anchor){
   target(voice.amp.gain,0,ac.currentTime,.008)
   voice.src.stop(ac.currentTime+.04)
  }
 }
 // Atmosphere moves continuously with the listener. Trigger infrequent
 // details around one specific source, then keep tracking its world position.
 function follow(){
  const now=ac.currentTime
  for(const v of sources)if(v.anchor){
   const w=at(v.anchor)
   target(v.s.pan,w.pan,now,.079)
   target(v.amp.gain,w.gain*v.base,now,.101)
   target(v.cut.frequency,13600-w.behind*7840,now,.124)
  }
 }
 function nature(){
  const {night,zone,water,canopy,inside}=p
  const here=(r,h)=>near(p,r,random()*2*Math.PI,h)
  if(water>.48){
   emit('bubble',.72,0,here(1,-.3))
   return 1.2+random()*2.8
  }
  if(p.mode==='aboard'){
   emit('breath',1.08,0,near(p,3,p.view+Math.PI+.06,-1))
   return 6.6+random()*7.4
  }
  if(canopy<.085)return 3+random()*4
  const n=canopy*(1-inside*.54)
  if(zone==='tree'){
   emit(random()<.34?'leaves':night>.53?'cicada':'swallow',1.36*n,0,here(4,2))
   return 2.15+random()*3.89
  }
  if(zone==='mushroom'){
   emit(random()<.5?'bubble':'splash',.42*n,0,here(2,-.42))
   return 1.8+random()*4.2
  }
  if(zone==='campus'){
   const tree=nearest(p,places.trees)
   const perch=hypot(p.x-tree[0],p.z-tree[2])<11?tree:here(5,1.9)
   if(random()<.32+p.rain*.45)emit('leaves',.93*n,0,perch)
   else emit(random()<night?'cicada':'swallow',.92*n,0,perch)
  }else if(zone==='horse')emit(random()<.41?'snort':night>.53?'cicada':'swallow',.72*n,0,here(5,1))
  else if(zone==='ski')emit(random()<.65?'pennant':'snow',.71*n,0,here(7,1))
  else if(zone==='sword')emit(random()<.63?'pennant':'blade',.88*n,0,here(6,2))
  else if(night<.65&&random()<.66)emit('gull',.82*n,0,here(6,4))
  else emit('stroke',.42*n,0,here(5,-.48))
  return 4.56+random()*6.1
 }
 function landmark(){
  if(p.water>.5)return 3
  if(p.zone==='tree'||p.zone==='mushroom'){
   emit(p.zone==='tree'?'leaves':'bell',p.zone==='tree'?.82:.34,0,near(p,5,p.view+1.1,3))
   return 6+random()*6
  }
  const tower=at(places.tower)
  if(tower.distance<23)emit('bell',.86,0,places.tower)
  else if(p.zone==='campus'){
   const eave=nearest(p,places.campus)
   if(at(eave).distance<14)emit('eaves',.81,0,eave)
  }else if(p.zone==='horse')emit('rein',.61,0,places.horse)
  else if(p.zone==='sword')emit('bell',.53,0,places.sword)
  else if(p.zone==='ski')emit('eaves',.66,0,places.ski)
  else if(p.boat)emit('rail',.81,0,near(p,1.06,p.view,-.24))
  else if(p.zone==='sea'&&hypot(p.x-83,p.z-18)<15)emit('breath',.86,0,[83,4.1,18])
  return 9.1+random()*8.71
 }
 function halt(alsoDirect=false){
  if(!p&&!alsoDirect)return
  const t=ac.currentTime
  for(const v of sources)if(!v.direct||alsoDirect){
   target(v.amp.gain,0,t,.024);v.anchor=null
   try{v.src.stop(t+.186)}catch{}
  }
  actions.silent(t);air.silent(t)
  loop?.stop();loop=null;p=null
  since=0;walk.reset()
 }
 function step(dt,state){
  if(closed)return
  if(!state){halt();return}
  dt=Number.isFinite(dt)?clamp(dt,0,.31):0
  elapsed+=dt
  const prev=p
  p=listener(state,elapsed)
  const v=walk.advance(dt,p,emit)
  const change=!prev||prev.zone!==p.zone||prev.mode!==p.mode
  if(change){
   sinceLife=.92+random()*1.85;sinceLandmark=3.41+random()*1.6;sinceGear=.58+random()*.23
  }
  since+=dt;sinceLife-=dt;sinceLandmark-=dt;sinceGear-=dt
  if(change||since>.048||abs(p.water-prev.water)>.06){
   since=0
   const t=ac.currentTime
   actions.adapt(t,p);air.adapt(t,p)
   loop??=noiseBed()
   loop.turn(p,elapsed,v)
   follow()
  }
  if(sinceLife<=0)sinceLife=nature()
  if(sinceLandmark<=0)sinceLandmark=landmark()
  if(sinceGear<=0){
   if(p.water<.45){
    if(p.flying&&v>2)emit(p.mode==='sword'?'blade':'wing',.55+.29*clamp(v/22),.19*p.windPan)
    if(p.mode==='horse'&&v>4)emit('rein',.41,.24)
   }
   sinceGear=p.mode==='wing'?1.43+random()*.53:2.34+random()*2.06
  }
  return p
 }
 function sfx(name,strength){
  if(!hasVoice(localVoice(name)))return false
  const power=Number.isFinite(strength)?clamp(strength):1
  const sweep=name==='slash'||name==='dodge'||name==='whoosh'
  if(sweep)side*=-1
  emit(name,power,sweep?side*.46:random()*.31-.155,null,!p)
  return true
 }
 function dispose(){
  if(closed)return
  halt(true);closed=true
  actions.disconnect();air.disconnect()
  clips.clear();bank.dispose()
 }
 return {step,sfx,dispose,setEffects,pause(){halt(true)}}
}

