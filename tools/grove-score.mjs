// Thirty seconds at 120 bpm. Strings, xiao, drums and bronze bells use the
// same instruments as 听潮阁. The first cue is the forest glade.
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
// A five-note call from the branches answers the same theme on the caps.
const ascent=[2,4,6,7,9],descent=[9,7,4,6,2]
function phrase(t,notes,kind,gain,d=.5,life=2.4){
 notes.forEach((n,i)=>{if(n!==null)tone(t+i*d,kind,n,gain*(i%2?.77:1),sin(i*.92)*.41,life)})
}
function wind(t,start,d){
 pad(t,start,d,.128);pad(t,start+3,d,.051)
}
noise(.08,'leaves',1.5,-.3)
noise(.64,'swallow',1.4,.53)
wind(0,-6,4.6)
tone(0,2,2,.23,-.29)
phrase(.05,ascent,0,.34,.53)
phrase(.88,[2,1,null,4,3],1,.45,.42,1.14)
rush(2.37,2.41,.66)
noise(3.42,'splash',1.34,-.45)
noise(3.66,'draw',.85,.33)
wind(3.09,-8,4.1)
for(let j=0;j<6;j++){
 tone(3.5+j*.5,3,j%2?-6:-9,.33)
 phrase(3.51+j*.5,[j+1,j+3],8,.228,.24,1.24)
}
phrase(3.64,[2,4,5,4,3,6,5,9,7,8],0,.31,.253)
rush(5.53,2.63,.66);tone(6.47,2,9,.39)
noise(6.51,'wing',1.04,.41)
wind(6.3,-6,4.42)
phrase(6.53,[7,6,5,2],1,.47,.79,2.3)
phrase(6.74,[2,3,5,7,null,6,4,6,5,2],0,.22,.27)
noise(8.44,'bell',.74,-.33)
// Three short answers for the companion.
wind(9.79,-5,3.9)
noise(10.3,'leaves',.88,.32)
phrase(10.06,[2,5,6,null,2,5,8,null,6,5,3],8,.28,.234,.78)
phrase(10.52,[5,6,null,8,7],0,.27,.47,1.73)
noise(11.64,'swallow',.89,-.33)
rush(12.2,1.67,.51)
noise(12.96,'bubble',1.63,-.21)
wind(12.74,-7,4.98)
phrase(13,descent,0,.29,.69)
phrase(14.54,[2,4,6,7,9,11,12,10,11],2,.153,.23,1.9)
noise(15.15,'eaves',.66,.52)
tone(15.6,1,5,.44,-.18,1.56)
noise(16.82,'splash',1.24,-.28)
for(let k=0;k<2;k++){
 const base=17+3*k
 wind(base-.41,k?-6:-9,4.3)
 phrase(base,[k+3,k+6,null,k+5,k+4,k+7],1,.372,.49,1.28)
 for(let j=0;j<6;j++){
  tone(base+j*.5,3,j%2?-7:-9,j%2?.29:.38)
  phrase(base+.011+j*.5,[k-1+(j%4),k+3+(j%3)],8,.183,.22,1.14)
 }
 phrase(base+.125,k?[7,6,5,3,4,5,8,5,4,3,5]:[2,3,5,4,3,4,6,5,7,8,6],0,.26,.245)
 rush(base-.48,1.93,.68)
}
noise(20.11,'wing',.9,.51);noise(21.82,'bubble',1.3,-.37)
wind(22.62,-8,4.44);wind(25.18,-4,3.48)
noise(23.04,'eaves',1.1,.33)
tone(23.03,0,-4,.42,-.13)
noise(23.66,'rein',1.4,-.22)
rush(23.78,2.17,.31)
phrase(24.43,[1,2,3,6,7,8,9],0,.276,.224)
tone(25.83,2,7,.34);tone(26.18,1,5,.44,-.3,1.59)
phrase(26.47,descent,0,.22,.24)
wind(27.58,-6,2.4)
tone(28,2,0,.51);tone(28.028,0,3,.34,-.33)
tone(28.071,0,5,.34,.38);tone(28.41,2,10,.16,.19)
for(let i=0;i<N;i++){
 const l=L[i],r=R[i],fade=min(1,i/1300,(N-i)/(rate*.93))
 if(i>7123){
  L[i]+=.162*R[i-5443]+.112*L[i-7123]+.071*L[i-3014]
  R[i]+=.168*L[i-5311]+.112*R[i-6967]+.073*R[i-3233]
 }
 L[i]=tanh(L[i]*1.54)*fade;R[i]=tanh(R[i]*1.54)*fade
}
const dest='tmp/grove/score.wav'
fs.mkdirSync('tmp/grove',{recursive:true})
fs.writeFileSync(dest,new Uint8Array(wavefile([L,R],rate)))
