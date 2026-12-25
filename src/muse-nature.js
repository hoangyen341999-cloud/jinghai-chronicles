// The rain is made of individual drops exciting different leaves, plus a
// darker, diffuse hiss. The other pair of loops combines gusts, the wash of
// a breaker and a slower, lower undertow. The regular sea bus continues below
// both. Nothing here depends on frame rate or the timing of JS callbacks.
import {rng} from './muse-sound.js'
const rate=22050,tau=Math.PI*2
const {floor,min,sin,cos,exp}=Math

function rain(x,rand){
 let air=0,body=0,edge=0,seed=(rand()*0xffffffff)|0
 for(let n=0;n<x.length;n++){
  seed=(Math.imul(1664525,seed)+1013904223)|0
  const white=seed/4294967296
  air+=.45*(white-air)
  body+=.087*(air-body)
  edge+=.43*(air-edge)
  x[n]=(edge-.48*body)*.118
 }
 let when=0
 while(when<x.length){
  // Many small drops, a few larger drops and a wet resonance that decays
  // earlier in the high-frequency band. Separate pressure and impact noise.
  const size=rand(),large=size*size*size
  const life=.004+.011*rand()+.015*large
  const hz=245+720*rand()*(1-.37*large)
  const step=tau*hz/rate
  const radius=exp(-1/(rate*life*.72))
  const k=2*cos(step)*radius,l=-radius*radius
  let a=sin(step),b=0
  const damp=exp(-1/(rate*life))
  const amp=.019+.175*large,lp=.19+.49*rand()
  let v=1,hi=0,lo=0
  const length=floor(4*rate*life)
  for(let j=0;j<length;j++){
   seed=(Math.imul(1664525,seed)+1013904223)|0
   hi+=lp*(seed/4294967296-hi);lo+=.105*(hi-lo)
   const off=when+j,i=off>=x.length?off-x.length:off
   x[i]+=amp*min(1,j/34)*(.119*a+v*(hi-.71*lo))
   const out=k*a+l*b
   b=a;a=out;v*=damp
  }
  // Allow clusters and small gaps in the patter.
  when+=floor(rate*(.002+rand()**2*.060))
 }
 // Two very slow fluctuations differ in period between the channels.
 for(let j=0;j<x.length;j+=128){
  const p=j/x.length*tau,g=.89+.16*sin(3*p+.5)+.12*sin(7*p+.3)
  const to=min(x.length,j+128)
  for(let i=j;i<to;i++)x[i]*=g
 }
}
function headland(x,rand){
 let foam=0,water=0,rumble=0,wind=0,air=0
 const n=x.length,p=rand()*tau
 const land=rand()>.5?2:3
 let seed=(rand()*0xffffffff)|0
 // Swells occasionally coincide. The wave builds more quickly than it
 // retreats, and the water grows brighter as the crest reaches the shore.
 const cells=4096
 for(let m=0;m<cells;m++){
  const from=floor(n*m/cells),to=floor(n*(m+1)/cells)
  const u=tau*m/cells
  const gust=.56+.21*sin(u*4+p)+.13*sin(u*7-.5)+.1*sin(u*11+1.44)
  const phase=u*land+p+.29*sin(u*2)
  const breaker=.5-.5*cos(phase+.69*sin(phase-1.3))
  const wash=breaker*breaker
  const cutoff=.12+.27*wash,beach=.047+.172*wash
  for(let i=from;i<to;i++){
   seed=(Math.imul(1664525,seed)+1013904223)|0
   const w=seed/4294967296
   foam+=cutoff*(w-foam)
   water+=.132*(foam-water)
   rumble+=.024*(water-rumble)
   seed=(Math.imul(1664525,seed)+1013904223)|0
   wind+=.041*(seed/4294967296-wind)
   air+=.006*(wind-air)
   x[i]=beach*(foam-.39*water)+.21*water+.19*rumble+.53*gust*(wind-.62*air)
  }
 }
}

// Frequencies above 4 kHz are deliberately attenuated, including the
// transients of drop impacts. Each channel has its own loop length and phase.
export function createAtmosphere(ac,destination){
 const cached=new Map()
 const choices={rain:[13.17,17.63],sea:[15.91,19.37]}
 function create(name){
  const near=name==='rain'
  const top=ac.createBiquadFilter(),floorCut=ac.createBiquadFilter()
  top.type='lowpass';top.frequency.value=near?3810:3150;top.Q.value=.55
  floorCut.type='highpass';floorCut.frequency.value=near?150:48;floorCut.Q.value=.54
  top.connect(floorCut);floorCut.connect(destination)
  const data=choices[name].map((duration,i)=>{
   const length=floor(rate*duration),pad=floor(rate*.73)
   const x=new Float32Array(length+pad),b=ac.createBuffer(1,length,rate)
   const rand=rng((near?11:157)+i*369)
   if(near)rain(x,rand);else headland(x,rand)
   // Overlap with equal power so neither side briefly dips at the seam.
   for(let j=0;j<pad;j++){
    const phase=j/pad*tau*.25
    x[j]=x[j]*sin(phase)+x[length+j]*cos(phase)
   }
   b.copyToChannel(x.subarray(0,length),0)
   const p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain()
   if(p.pan)p.pan.value=(i?1:-1)*(near?.68:.51)
   p.connect(top)
   return {b,p}
  })
  let sources=[]
  function fade(show){
   const t=ac.currentTime
   if(show){
    sources=data.map(({b,p},i)=>{
     // Independent fades prevent a rapid return to a soundscape from
     // bringing up the tail of its previous pair as well.
     const o=ac.createBufferSource(),g=ac.createGain()
     g.gain.value=0;g.gain.setTargetAtTime(near?1.06:.77,t,.54)
     o.buffer=b;o.loop=true;o.connect(g);g.connect(p)
     o.onended=()=>{o.disconnect();g.disconnect()}
     o.start(t,(t+(i?10.39:4.78))%b.duration)
     return {o,g}
    })
   }else{
    for(const {o,g} of sources){
     g.gain.setTargetAtTime(0,t,.31)
     o.stop(t+2.47)
    }
    sources=[]
   }
  }
  return {fade,stop(){for(const {o} of sources)o.stop();floorCut.disconnect()}}
 }
 let active=''
 return {
  set(name){
   if(!Object.prototype.hasOwnProperty.call(choices,name))name=''
   if(name===active)return
   if(active)cached.get(active).fade(false)
   active=name
   if(!name)return
   if(!cached.has(name))cached.set(name,create(name))
   cached.get(name).fade(true)
  },
  stop(){
   for(const voice of cached.values())voice.stop()
   cached.clear();active=''
  }
 }
}
