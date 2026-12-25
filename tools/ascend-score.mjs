// 30-second theme. The four-note mirror motif returns in the last reward chord.
import {renderVoice,hz,rng} from '../src/muse-sound.js'
import {wavefile} from '../src/muse-audiofile.js'
import {waveform,sampleRate} from '../src/soundscape-voices.js'
import fs from 'node:fs'
const rate=32000,N=rate*30,random=rng(90514),tau=Math.PI*2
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
function phrase(t,notes,kind,gain,d=.5,life=2.4){
 notes.forEach((n,i)=>{if(n!==null)tone(t+i*d,kind,n,gain*(i%2?.77:1),sin(i*.92)*.41,life)})
}
function wind(t,start,d){
 pad(t,start,d,.128);pad(t,start+3,d,.051)
}
const theme=[2,5,6,9,7,6,4,5]
wind(0,-6,4.4);wind(3.4,-8,4.1);wind(6.4,-6,5.6)
noise(0,'bell',1.2,0,.87)
rush(.06,1.74,.42)
phrase(.04,theme,0,.31,.375)
phrase(1.96,[2,5,6,9,7],1,.51,.58,1.62)
for(const t of [2.7,3.59,4.24,5.81,7.96,8.51])noise(t,'eaves',1.42,sin(t))
phrase(3.1,[3,0,4,7,9,11,9,7,4,2,0],8,.29,.248)
noise(4.81,'wing',.83,.38)
phrase(5.3,[5,6,7,9,12,11,9,7,6,5,3,4],0,.34,.246)
phrase(7.53,[6,7,9,11,9,7],1,.47,.5,1.52)
rush(9.4,1.96,.85);noise(10.59,'draw',1.18,-.41)
tone(10.8,3,-8,.47)
for(let i=0;i<6;i++){
 const t=11+2.5*i,root=[-9,-7,-10,-6,-8,-9][i]
 wind(t-.22,root,3.4)
 for(const [i,d] of [0,.51,.75,1.25,1.74,2.01,2.27].entries()){
  tone(t+d,3,root+i%2,i===0||i===3?.52:.27,.23*cos(d*5))
 }
 phrase(t+.018,[root+4,root+7,root+9,root+11,root+15],8,.266,.244,1.25)
 phrase(t+1.26,[2,5,6,9,11],0,.255,.241,1.42)
}
for(const [i,t] of [11,13,14.25,15.5,16.75,18,20.5,23,26].entries()){
 rush(t-.07,1.29,i===8?.75:.52,true);rush(t-.5,.93,.58);noise(t-.25,i%2?'wing':'draw',.93,.43*sin(i*8))
}
phrase(13.01,[0,2,4,5,7,6,5,9],2,.24,.615)
phrase(18.03,[5,4,6,5,9,7,6,9,11,9,7,11],1,.316,.4,1.18)
for(const [i,t] of [18.22,18.7,19.34,19.76,20.49,21.51,22.07,22.5,23.22,23.89,24.62,25.22,25.62].entries()){
 noise(t,i%3===1?'parry':'clash',i%3?.73:.44,.41*sin(2*i),.84+.09*(i%5))
}
wind(25.64,-6,4.47);noise(26,'bell',1.16,0,1)
noise(26.24,'eaves',1.37,.3)
phrase(26.16,[2,5,6,9,12,14],0,.41,.196)
phrase(27.48,[5,6,7,9,11,12],8,.32,.173)
tone(28.52,2,1,.39);tone(28.58,0,5,.37,-.26);tone(28.64,0,9,.35,.24)
for(let i=0;i<N;i++){
 const l=L[i],r=R[i],fade=min(1,i/1300,(N-i)/(rate*.93))
 if(i>7123){
  L[i]+=.162*R[i-5443]+.112*L[i-7123]+.071*L[i-3014]
  R[i]+=.168*L[i-5311]+.112*R[i-6967]+.073*R[i-3233]
 }
 L[i]=tanh(L[i]*1.54)*fade;R[i]=tanh(R[i]*1.54)*fade
}
const dest='tmp/asc/score.wav'
fs.mkdirSync('tmp/asc',{recursive:true})
fs.writeFileSync(dest,new Uint8Array(wavefile([L,R],rate)))
