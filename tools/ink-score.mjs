// Thirty seconds at 120 bpm. Strings, xiao, drums and bronze bells use the
// same instruments as 听潮阁. The first cue is the approaching whale.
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
// Open water. A low call with independent vibrato and a rising harmonic.
const call=new Float32Array(rate*4)
let phase=0
for(let j=0;j<call.length;j++){
 const t=j/rate,p=t/4
 phase+=tau/rate*(87+40*sin(1.07*t)+11*p+1.91*sin(13*t))
 call[j]=(.084*sin(phase)+.056*sin(phase*2.012)+.028*sin(phase*3))*sin(p*Math.PI)**1.5
}
layer(.21,call,1,-.12)
tone(0,2,2,.45,.28);tone(.56,0,-1,.4,-.36)
pad(0,-6,6.3,.128);pad(0,-1,4.7,.064)
rush(.32,3.87,.71);noise(2.6,'splash',.6,.4,.85)
for(let j=0;j<7;j++)tone(3.21+j*.235,0,[2,3,4,7,8,7,5][j],.24,-.48+j*.15,1.7)
tone(4.9,2,5,.23,.32)
// From carving to calligraphy. Light percussion marks the brush touching paper.
const airs=[[5,[2,3,5,6,5]],[3,[5,2,1,0,1]],[4,[2,1,0,-1,0]],[1,[1,3,4,6,5]]]
for(const [i,[root,m]] of airs.entries()){
 const t=5+i*2
 pad(t-.3,root-10,2.86,.118);pad(t-.27,root-7,2.75,.045)
 for(let j=0;j<5;j++)tone(t+[0,.5,.75,1,1.5][j],0,m[j],j===0?.36:.24,[.1,-.44,.49,-.25,.25][j],1.71)
 for(let j=0;j<4;j++)tone(t+j*.5+.012,8,root-6+[0,2,5,3][j],.163,.43,1.18)
 tone(t+.036,1,m[0]-2,.32,-.23,.85)
 tone(t+.78,1,m[2]-2,.32,-.19,1.39)
}
for(const t of [9.25,10.54,11.63,12.38]){
 rush(t,.51,.33);tone(t,4,-3,.16,.14,.37)
}
tone(13.39,2,5,.44,.25)
noise(13.83,'splash',.83,-.5);noise(15.31,'swallow',1.16,.32)
pad(12.9,-5,5.56,.13);pad(13.66,-1,4.57,.084)
for(const [i,k] of [7,5,6,3,4,3,1,2].entries()){
 tone(13.97+i*.5,0,k,.26,sin(i)*.44,2.3)
 if(i%2===0)tone(14+i*.5,1,k-2,.45,-.2,1.35)
}
rush(16.67,2.14,.88);noise(17.88,'draw',1.07)
// Two flying passages resolve into the fireworks.
for(const [j,root] of [-7,-9,-6,-8].entries()){
 const t=18+j*2
 pad(t-.44,root,3.4,.144);pad(t-.46,root+3,3.22,.063)
 for(let i=0;i<4;i++){
  tone(t+i*.5,3,i%2?-7:-9,i%2?.34:.58,.08)
  tone(t+i*.5+.24,4,-5,.24,-.46)
  for(let k=0;k<2;k++)tone(t+i*.5+k*.122,8,root+6+[0,3,5,2][i]+k,.22,k?.38:-.4,.62)
  tone(t+i*.49,0,root+10+[0,2,1,3][i],.28,.23,1.6)
 }
 tone(t+.05,1,root+11,.29,-.26,1.62)
}
noise(18.9,'wing',.84,.21);noise(21.88,'bell',1,-.34)
rush(20.55,2.41,.74);rush(24.7,1.96,.84)
pad(25.55,-6,4.4,.16);pad(26,-1,3.87,.072)
for(const [i,k] of [2,3,4,5,8,7,5,6,8,10].entries())tone(25.49+i*.225,0,k,.24,sin(i)*.51,2.53)
for(const t of [26.15,26.72,27.62,28.13])rush(t,1.41,.33,true)
tone(26.54,1,5,.4,-.1,2.69);tone(27.5,2,0,.51);tone(27.55,0,5,.37,.38)
tone(28.03,2,10,.15,.18)
for(let i=0;i<N;i++){
 const l=L[i],r=R[i],fade=min(1,i/1300,(N-i)/(rate*.93))
 if(i>7123){
  L[i]+=.162*R[i-5443]+.112*L[i-7123]+.071*L[i-3014]
  R[i]+=.168*L[i-5311]+.112*R[i-6967]+.073*R[i-3233]
 }
 L[i]=tanh(L[i]*1.54)*fade;R[i]=tanh(R[i]*1.54)*fade
}
const dest='tmp/ink/score.wav'
fs.mkdirSync('tmp/ink',{recursive:true})
fs.writeFileSync(dest,new Uint8Array(wavefile([L,R],rate)))
