// Thirty seconds at 120 bpm. Strings, xiao, drums and bronze bells use the
// same instruments as the hall. Cues are in seconds from the portal shot.
import {renderVoice,hz,rng} from '../src/muse-sound.js'
import {wavefile} from '../src/muse-audiofile.js'
import {waveform,sampleRate} from '../src/soundscape-voices.js'
import fs from 'node:fs'
const rate=32000,N=rate*30,random=rng(9104),tau=Math.PI*2
const {min,max,sqrt,cos,sin,exp,tanh,floor}=Math
const L=new Float32Array(N),R=new Float32Array(N),memo=new Map()
function layer(t,data,amp,pan=0,life=5,speed=1){
 const i0=Math.round(rate*t),n=min(N-i0,floor(data.length/speed),Math.floor(life*rate))
 const a=sqrt((1-pan)*.5)*amp,b=sqrt((1+pan)*.5)*amp
 for(let i=0;i<n;i++){
  const s=data[floor(i*speed)]*min(1,(n-i)/min(n*.32,6000))
  L[i+i0]+=a*s;R[i+i0]+=b*s
 }
}
function tone(t,kind,k,amp,pan=0,life=4){
 const key=kind+'/'+k
 if(!memo.has(key))memo.set(key,renderVoice(kind,k,kind===3||kind===4?0:2))
 layer(t,memo.get(key),amp,pan,life)
}
const noise=(t,name,amp,pan=0,speed=1)=>layer(t,waveform(name,floor(random()*87)),amp,pan,5,speed*sampleRate/rate)
function pad(t,k,len,a){
 const f=hz(k,2),n=Math.floor(len*rate),j=Math.round(t*rate)
 for(let i=0;i<n&&i+j<N;i++){
  const v=i/rate,m=tau*f*v,e=sin(Math.PI*i/n)**.84*a
  const tone=sin(m+.06*sin(4*v))+.28*sin(m*2.002)+.15*sin(m*3)
  L[i+j]+=e*(tone+.52*sin(m*.9961))
  R[i+j]+=e*(tone+.52*sin(m*1.004))
 }
}
function rush(t,len,a,boom=false){
 let r=0,q=0,hi=0,spark=0
 const arr=new Float32Array(Math.round(len*rate))
 for(let i=0;i<arr.length;i++){
  const u=i/arr.length,w=random()-.5
  r+=.019*(w-r);q+=.16*(w-q);hi+=.005*(w-hi)
  if(boom){
   if(random()<.0009)spark=1;spark*=.986
   arr[i]=min(1,i/221)*(exp(-6*u)*(1.1*sin(tau*(105-40*u)*len*u)+3*r+.33*q)+spark*.51*w*(1-u))
  }else arr[i]=(1.91*r+.42*q-hi*1.8)*sin(Math.PI*u)**2
 }
 layer(t,arr,a)
}
// Through the nine rings.
tone(0,2,-1,.55,-.1);tone(.18,0,3,.36,.26)
pad(0,-6,5.7,.124);pad(0,-1,4.3,.05);rush(.85,3.77,.82)
noise(1.8,'wing',.96,.24)
for(let j=0;j<12;j++)tone(2+j*.232,0,j-2,.226+j*.009,-.66+.111*j,1.7)
tone(3.81,2,7,.21);tone(4.55,2,5,.29,-.34)
noise(4.61,'swallow',1.32,-.46);noise(6.65,'splash',.48,.55)
noise(8.9,'snow',.71,-.48);noise(12.97,'gull',1.52,.46)
noise(15.19,'bell',.86,.5)
// Each image gets a two-second phrase, starting and ending in D.
const airs=[
 [5,[2,3,5,6,5]],[3,[5,2,1,0,1]],[4,[2,1,0,-1,0]],[1,[1,3,4,6,5]],[3,[7,6,5,3,4]],[4,[5,6,8,7,6]],[5,[5,4,3,1,0]]
]
for(const [i,[root,m]] of airs.entries()){
 const t=5+i*2
 pad(t-.3,root-10,2.86,.118);pad(t-.27,root-7,2.75,.045)
 for(let j=0;j<5;j++)tone(t+[0,.5,.75,1,1.5][j],0,m[j],j===0?.36:.24,[.1,-.44,.49,-.25,.25][j],1.71)
 for(let j=0;j<4;j++)tone(t+j*.5+.012,8,root-6+[0,2,5,3][j],.163,.43,1.18)
 tone(t+.036,1,m[0]-2,.369,-.23,.85)
 tone(t+.78,1,m[2]-2,.397,-.19,1.39)
 if(i>=3){tone(t,3,-8,.39);tone(t+1.23,4,-3,.22,.47)}
}
rush(18.06,2.22,.93);noise(19,'draw',1.03)
pad(18.7,-8,5.99,.126);pad(19,-5,5.6,.097)
for(let i=0;i<11;i++){
 const t=19+i*.5
 tone(t,3,i%2?-7:-9,i%2?.36:.62,.045)
 tone(t+.238,4,-5,.29,-.45)
 for(let j=0;j<(i%3===2?4:2);j++)tone(t+j*.121,8,[0,-1,0,3,0,2,-1,0,1,3,4][i],.186,j%2?.39:-.39,.51)
}
rush(19.96,1.3,.34,true);noise(20.76,'slash',1.16,-.33)
noise(21.74,'clash',.93,.27);noise(22.06,'dodge',1.13,.49)
noise(22.83,'slash',1,-.41);noise(23.62,'parry',.77,.3)
rush(23.44,1.93,.6);tone(24.48,2,2,.42,.19)
pad(24.25,-6,2.85,.104);pad(26,-5,3.93,.122)
for(const [i,k] of [2,3,4,5,6,5,8,7,5,6,8,9,10].entries()){
 tone(24.5+i*.236,0,k,i===12?.42:.24,sin(i)*.52,2.5)
}
for(const t of [25.7,26.64,27.65,28.12])rush(t,1.39,.24,true)
tone(26.54,1,5,.38,-.11,2.8);tone(27.5,2,0,.45);tone(27.515,0,3,.33,-.35);tone(27.55,0,5,.37,.38)
tone(28.03,2,10,.15,.18)
for(let i=0;i<N;i++){
 const l=L[i],r=R[i],fade=min(1,i/1300,(N-i)/(rate*.93))
 if(i>7123){
  L[i]+=.162*R[i-5443]+.112*L[i-7123]+.071*L[i-3014]
  R[i]+=.168*L[i-5311]+.112*R[i-6967]+.073*R[i-3233]
 }
 L[i]=tanh(L[i]*1.54)*fade;R[i]=tanh(R[i]*1.54)*fade
}
const dest='tmp/nine/soundtrack.wav'
fs.mkdirSync('tmp/nine',{recursive:true})
fs.writeFileSync(dest,new Uint8Array(wavefile([L,R],rate)))
