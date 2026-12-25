// All instruments are generated locally. Voices use a string loop, a blown
// tone with turbulent breath, a nonharmonic bronze bell and a membrane.
import {melodyStart,drumLeft,drumRight} from './muse-orchestra.js'
const rate=32000, tau=Math.PI*2
const {sin,cos,PI,exp,floor,abs,pow,min,max}=Math
export function hz(k,key=0){
 return 261.625565*pow(2,floor(k/5)+([0,2,4,7,9][((k%5)+5)%5]+key)/12)
}
export function rng(n){
 n=((n|0)>>>0)+37
 return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
}
export const clamp=(v,a=0,b=1)=>max(a,min(b,v))
const duration=[3.1,4.03,4.2,1.26,1.1,2.7,1.5,1.58,2.2]
function finish(a,peak=.8){
 let top=0,dc=0
 for(let i=0;i<a.length;i++){
  dc+=.002*(a[i]-dc)
  a[i]=(a[i]-dc)*min(1,i/(rate*.0014),(a.length-i)/(rate*.095))
  top=max(top,abs(a[i]))
 }
 let gain=peak/max(.00001,top)
 for(let i=0;i<a.length;i++)a[i]*=gain
 return a
}
// Complex-pole resonant body response, independently tuned for the two
// boards. Avoids a bright synthetic sine tone after the pick decays.
function bridge(a,f,life,gain){
 const r=exp(-1/(rate*life)),b=2*cos(tau*f/rate)*r,c=-r*r,amp=gain*(1-r)
 let y=0,x=0
 for(let i=0;i<a.length;i++){
  const v=amp*a[i]+b*y+c*x
  a[i]+=v;x=y;y=v
 }
}
function string(a,f,rand){
 const pos=.084+rand()*.073
 const stiffness=.00017*(220/f)**.47
 // Modal ringing of the steel-wound string and sympathetic pitches
 // exchanged through the soundboard. Recurrence avoids one sine per sample.
 function partial(freq,gain,loss,phase=0){
  if(freq>=rate*.47)return
  const q=exp(-loss/rate),step=tau*freq/rate,b=2*cos(step)*q,c=-q*q
  let u=gain*sin(phase),v=gain*sin(phase-step)/q
  const cap=min(a.length,floor(rate*9/loss))
  for(let i=0;i<cap;i++){
   a[i]+=u
   const w=u*b+v*c
   v=u;u=w
  }
 }
 for(let n=1;n<=20;n++){
  let freq=f*n*Math.sqrt(1+stiffness*(n*n-1))
  let gain=Math.sin(PI*n*pos)/(n**1.41)*(.69+.43*rand())
  if(n===1)gain*=.87
  partial(freq,gain,1.82+n*.38+n*n*.041,rand()*.21)
  if(n<=8)partial(freq*1.00361,gain*.29,1.18+n*.54,rand()*.7)
 }
 partial(f*.995,.102,1.34);partial(f*.5,.021,4.2)
 partial(f*1.499,.048,2.4);partial(f*3.011,.031,1.13)
 // Fractional-delay loop with variable finger position, pick rasp, natural
 // high-frequency damping and a quiet secondary course ringing sympathetically.
 for(let cord=0;cord<2;cord++){
  let p=rate/f*(cord?.99845:1),n=floor(p-.5),frac=p-.5-n
  const wire=new Float32Array(n+2)
  let old=0,s=0,at=0,weight=cord?.235:1
  const pos=.151+rand()*.091
  for(let i=0;i<n+2;i++){
   const u=i/n
   s=s*.48+(rand()-.5)*.78
   wire[i]=.62*(u<pos?u/pos:(1-u)/(1-pos))-.29+s*.52
  }
  const atten=pow(.032,1/(f*2.45))
  for(let i=0;i<a.length;i++){
   let j=at-n
   if(j<0)j+=wire.length
   let sample=(1-frac)*wire[j]+frac*wire[j===0?wire.length-1:j-1]
   const avg=(sample+old)*.5
   old=sample
   wire[at]=avg*atten
   if(++at===wire.length)at=0
   a[i]+=sample*weight*.37
  }
 }
 // Soundboard resonances. A small inharmonic harmonic adds a metallic edge.
 let ph=0,colour=1,decay=exp(-14/rate),plectrum=0,high=0
 for(let i=0;i<a.length;i++){
  const t=i/rate
  ph+=tau*f/rate*(1.0+.016*colour)
  plectrum=.7*plectrum+.3*(rand()-.5)
  high=.18*high+.82*(rand()-.5)
  a[i]+=(.056*sin(ph*2.003)+.045*sin(ph*4.012)+.044*sin(ph*6.046))*colour
  if(t<.055)a[i]+=(high*.23+plectrum*.31)*exp(-t*126)
  colour*=decay
 }
 bridge(a,190,.012,.14);bridge(a,466,.006,.22);bridge(a,1072,.0028,.55)
}
// Render only on first use; subsequent notes are cheap WebAudio sources.
export function renderVoice(kind,k,key=0){
 const f=hz(k,key),a=new Float32Array(Math.floor(duration[kind]*rate)),rand=rng(7977+kind*311+Math.round(f*7))
 if(kind===0)string(a,f,rand)
 if(kind===1){
  let v=0,b=0,ph=0,noise=0,nf=0
  for(let i=0;i<a.length;i++){
   const t=i/rate
   b+=.013*(rand()-.5-b)
   noise+=.42*(rand()-.5-noise);nf+=.12*(noise-nf)
   const sw=min(1,t*3),on=min(1,t*13),off=clamp((3.99-t)/.39)
   const tongue=exp(-t*36)
   v=sin(tau*(4.9*t+.031*sin(18*t)))
   ph+=tau*f/rate*(1-.031*tongue+.0046*v*sw+.009*b+.0034*sin(t*6))
   const env=on*off*(.78+.09*sin(t*5)+v*.042)
   const breath=(noise-nf)*(.147*env+.564*tongue)
   a[i]=env*(sin(ph)+.23*sin(2*ph+.06*sin(t*8))+.111*sin(3*ph+.13)+.04*sin(4*ph))* (1+.7*b)+breath
  }
 }
 if(kind===2){
  const ratios=[[1,1,1.1],[1.004,.34,1.1],[1.992,.43,1.92],[2.736,.12,3.3],[3.569,.17,3.9],[4.324,.079,7],[5.12,.115,9],[6.476,.095,16]]
  for(const [q,v,d] of ratios){
   let amp=v,decay=exp(-d/rate),ph=0,r=q*f*tau/rate
   if(r>PI*.93)continue
   for(let i=0;i<a.length;i++){ph+=r;a[i]+=sin(ph)*amp;amp*=decay}
  }
 }
 if(kind===3||kind===4){
  let ph=0,noise=0
  for(let i=0;i<a.length;i++){
   const t=i/rate,hit=exp(-t*74)
   ph+=tau*f/rate*(1+.63*hit+.17*exp(-t*15))
   noise+=.26*(rand()-.5-noise)
   a[i]=(sin(ph)*.86+.27*sin(1.47*ph)+.16*sin(2.42*ph))*exp(-(kind===3?6:24)*t)
          +noise*(hit*2.77+.24*exp(-t*24))
  }
 }
 if(kind===5){
  let p=0
  for(let i=0;i<a.length;i++){
   const t=i/rate,h=sin(t*PI/duration[kind])
   p+=tau*f/rate*(.76+.38*h+.035*sin(12*t))
   a[i]=(sin(p)*.83+sin(2*p)*.18+sin(3*p)*.1)*h*h
  }
 }
 if(kind===6||kind===7){
  let n=0,n2=0,ph=0
  for(let i=0;i<a.length;i++){
   const t=i/rate,v=rand()-.5
   n+=.08*(v-n);n2+=.03*(n-n2)
   ph+=tau*f/rate*(.69+.24*sin(t*3.2))
   const env=sin(t*PI/duration[kind])
   a[i]=kind===6?(n-n2)*env*env:(sin(ph)+.13*sin(ph*2)+.28*n)*min(1,t*4)*exp(-t*2)
  }
 }
 // A hard plectrum, a short inharmonic decay and small reflection from
 // the bridge distinguish the lute from the sustained sounding board.
 if(kind===8){
  for(let n=1;n<=22;n++){
   const v=n*f*Math.sqrt(1+.00019*n*n)
   if(v>rate*.465)break
   const phase=rand()*.35,delta=tau*v/rate,r=exp(-(3.08+n*.91+.032*n*n)/rate)
   const b=2*cos(delta)*r,c=-r*r
   const gain=sin(n*.347)*(.63+.37*rand())/pow(n,.97)
   let u=gain*sin(phase),q=gain*sin(phase-delta)/r
   for(let j=0;j<a.length;j++){
    a[j]+=u
    const next=u*b+q*c
    q=u;u=next
   }
  }
  let noise=0
  for(let j=0;j<a.length;j++){
   const t=j/rate
   noise=.33*noise+.67*(rand()-.5)
   const scrape=exp(-t*79)*(noise*.33+.079*sin(tau*f*t*2.94))
   a[j]+=scrape+.047*sin(tau*f*t*.996)*exp(-t*2.59)
  }
  bridge(a,376,.0065,.38);bridge(a,724,.009,.48);bridge(a,1669,.0031,.69)
 }
 return finish(a,[.94,.38,.67,.9,.85,.44,.69,.45,.97][kind])
}
export function room(ac){
 const rate=ac.sampleRate,len=2.91,ir=ac.createBuffer(2,Math.floor(rate*len),rate)
 for(let ch=0;ch<2;ch++){
  const a=ir.getChannelData(ch),rand=rng(377+ch*933)
  let lp=0
  for(let i=0;i<a.length;i++){
   const t=i/rate
   lp+=(.52-.39*t/len)*(rand()*2-1-lp)
   a[i]=lp*min(1,max(0,(t-.015)*45))*exp(-2.33*t)
  }
  for(const [d,v] of [[.018,.66],[.037,.45],[.056,.32],[.079,.3]])a[floor((d+.007*rand())*rate)]+=v*4
 }
 return ir
}
const samples=new Map()
export function sample(ac,kind,k,key=0){
 const id=[kind,k,key].join(':')
 if(samples.has(id))return samples.get(id)
 const a=renderVoice(kind,k,key),b=ac.createBuffer(1,a.length,rate)
 b.copyToChannel(a,0)
 if(samples.size>88)samples.delete(samples.keys().next().value)
 samples.set(id,b)
 return b
}
export function chain(ac,destination=ac.destination){
 const gain=(n,target)=>{const x=ac.createGain();x.gain.value=n;x.connect(target);return x}
 const master=gain(1,destination)
 const compressor=ac.createDynamicsCompressor()
 Object.assign(compressor.threshold,{value:-13})
 compressor.ratio.value=4.5
 compressor.attack.value=.009
 compressor.release.value=.17
 compressor.knee.value=9
 compressor.connect(master)
 const dry=gain(1,compressor)
 const verb=ac.createConvolver()
 verb.buffer=room(ac)
 verb.connect(gain(.46,compressor))
 const send=gain(.82,verb)
 const echo=ac.createDelay(.9);echo.delayTime.value=.37
 const low=ac.createBiquadFilter();low.frequency.value=2750;low.type='lowpass'
 echo.connect(low)
 const trail=gain(.153,dry)
 low.connect(trail);trail.connect(echo)
 send.connect(echo)
 const sources=new Set()
 function tone(kind,k,t=ac.currentTime,amount=.51,pan=0,hold=3.3,key=0,group='',bend=0){
  if(!Number.isFinite(k)||!Number.isFinite(amount)||!Number.isFinite(hold))return
  if(sources.size>=72&&!('startRendering' in ac)){
   const first=sources.values().next().value
   sources.delete(first)
   first.amp.gain.setTargetAtTime(0,ac.currentTime,.01)
   try{first.src.stop(ac.currentTime+.04)}catch{}
  }
  const src=ac.createBufferSource(),amp=ac.createGain()
  const pos=ac.createStereoPanner?ac.createStereoPanner():ac.createGain()
  if(pos.pan)pos.pan.value=clamp(pan,-1,1)
  src.buffer=sample(ac,kind,k,key)
  const start=max(t,ac.currentTime)
  if(bend){src.detune.setTargetAtTime(bend,start+.115,.082);src.detune.setTargetAtTime(0,start+.34,.097)}
  const end=start+max(.09,min(hold,src.buffer.duration)),v=clamp(amount,0,1.5)
  // A scene may fade away before this scheduled note begins. Its
  // pre-attack gain must be silent when cancelAndHoldAtTime runs.
  amp.gain.value=0
  amp.gain.setValueAtTime(v,start);amp.gain.setValueAtTime(v,max(start,end-(kind===1?.22:.13)))
  amp.gain.linearRampToValueAtTime(0,end)
  src.connect(amp);amp.connect(pos);pos.connect(dry);pos.connect(send)
  src.start(start);src.stop(end+.015)
  const ref={amp,src,group}
  sources.add(ref)
  src.onended=()=>{sources.delete(ref);src.disconnect();amp.disconnect();pos.disconnect()}
  return ref
 }
 function stop(group='',fade=.085){
  const t=ac.currentTime
  for(const v of sources)if(!group||v.group===group){
   const g=v.amp.gain
   if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
   else{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)}
   g.linearRampToValueAtTime(0,t+fade)
   try{v.src.stop(t+fade+.01)}catch{}
  }
 }
 return {ac,tone,stop,master,set(v){master.gain.setTargetAtTime(clamp(v),ac.currentTime,.022)}}
}
export function chord(ch,song,j,t,group='song'){
 const mask=song.notes[j]||0,step=30/song.beat
 if(mask&(1<<21))ch.tone(3,-8,t,.22,-.11,.88,0,group)
 if(mask&drumLeft)ch.tone(3,-6,t,.45,-.27,.89,0,group)
 if(mask&drumRight)ch.tone(4,-3,t+.009,.41,.27,.47,0,group)
 for(let v=0;v<melodyStart.length;v++){
  const a=(mask>>>melodyStart[v])&127
  if(!a)continue
  let count=0
  for(let k=0;k<7;k++)if(a&(1<<k))count++
  let order=0
  for(let k=0;k<7;k++)if(a&(1<<k)){
   let hold=1.91
   if(v===1){
    let gap=1
    while(j+gap<song.notes.length&&gap<4&&!(song.notes[j+gap]&16256))gap++
    hold=min(1.56,step*gap+.14)
   }
   ch.tone(v===3?8:v,k+(v===2?5:0),t+(order++)*.015,[.62,.43,.28,.487][v]/Math.sqrt(count),[.01,.29,-.32,-.17][v]+(k-3)*.055,hold,0,group)
  }
 }
}

