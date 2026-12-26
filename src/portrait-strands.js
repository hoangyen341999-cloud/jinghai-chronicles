// Part lines and lock guides use head-local millimetres. Dense directional
// fibres on each lock are shaded by the groom material. Loose wisps remain
// separate tapered geometry so the edges work in profile and from behind.
import * as T from 'three'
import {clamp} from './atlas.js'
const {sin,cos,PI,max,abs}=Math
export const hasSilhouette=style=>['M04','F03','N04'].includes(style?.name)
export function portraitForelocks(style,{lock,spline,noise,rng,s}){
 const sea=style.name==='M04',pearl=style.name==='F03',frost=style.name==='N04'
 const centre=style.part+(frost?3:0)
 for(const d of [-1,1]){
  // Split the roots along the sagittal part. The low row goes to the ear,
  // the high row turns back over the cranium and disappears into the bun.
  const count=pearl?15:14
  for(let j=0;j<count;j++){
   const u=j/(count-1),a=u*PI
   const h=sin(9*u+d)*2.5+4*noise(),p=3*noise()
   const lift=sea?10+5*d:pearl?4:9-9*d
   const outer=pearl?1:sea?3:8
   const width=.91+.12*sin(a)
   const z0=-110+54*u*u
   const x0=centre+d*(1.7+4*u)
   const guide=[
    [x0,91+94*u,z0],
    [centre+d*(18+11*u),105+lift+83*u+h,z0-9+p],
    [centre*.78+d*(43+17*u),107+lift+78*u+h,-126+78*u*u+p],
    [centre*.39+d*(69+14*u),86+lift+86*u+h,-112+79*u*u+p],
    [d*(94+6*u),57+lift+93*u+h,-84+86*u*u+p],
    [d*(113+5*u+outer),31+lift+104*u+h,-49+71*u*u+p],
    [d*(122+.5*outer-12*u),29+95*u+h,-6+64*u+p],
    [d*(121-27*u),40+103*u+h,49+45*u+p],
    [d*(91-30*u),84+96*u+h,99+6*u+p],
    [d*38,167+46*u,108],
    [d*9,219,64]
   ]
   const path=spline(guide),phase=rng()*6.28
   const pos=t=>{
    const v=path.getPoint(t),wave=sin(PI*t)
    v.x+=wave*(2.3*sin(13*t+phase)+.79*sin(t*29+phase))*d
    v.y+=wave*1.96*sin(15*t+phase)
    v.z+=wave*2.41*cos(16*t+phase)
    return v
   }
   const r=(7.8+4*rng())*width
   lock(pos,t=>r*(.26+.74*s(t*7))*max(.02,1-t**3)**.8,
    {m:7,n:32,spin:.32*noise(),flat:.796,value:.54+.37*rng()})
   for(let k=0;k<(j%3?1:2);k++){
    const lift=6+6*rng(),angle=1.99*noise()
    lock(t=>{
     const q=pos(.928*t),f=sin(t*PI)**.69
     q.x+=d*lift*f*(sin(t*PI)+.37*sin(19*t+angle))
     q.y+=lift*f*(.53+angle+.5*cos(11*t+phase))
     q.z-=lift*f*cos(PI*t)
     return q
    },t=>.037+.48*sin(t*PI)**.74,{m:3,n:28,value:1.13+.49*rng()})
   }
  }
  // A finer layer hugs the temple and breaks the hairline over the cheek.
  for(let j=0;j<16;j++){
   const u=j/15,flow=6*noise(),h=27*noise()
   const front=sea?82:pearl?89:frost&&d>0?71:78
   const x=front+24*u
   const sweep=(frost?23:sea?16:9)*(1-u)
   const tip=(sea?-76:pearl?-63:-132)+h+u*49
   const guide=[
    [centre+d*(3+15*u),104+21*u,-111],
    [d*(31+23*u)+centre*.64,109+22*u+flow,-121+10*u],
    [d*(55+22*u),84+27*u+flow,-119+24*u],
    [d*(x-8),57+20*u,-109+37*u],
    [d*(x+4),24+20*u,-87+39*u],
    [d*(x+11),-3+6*u,-77+45*u],
    [d*(x+8+sweep*.72),tip*.62,-67+41*u],
    [d*(x+14-sweep*.63+flow),tip,-51+38*u+flow]
   ]
   const path=spline(guide),phase=6.28*rng()
   const r=j%8===3?(pearl?2.7:4.9):j%3===0?1.32:.32+.51*rng()
   lock(t=>{
    const q=path.getPoint(t),drift=s(t*2)*(pearl?1.74:3.46)
    q.x+=drift*(sin(9*t+phase)+.41*sin(15*t+phase))
    q.z+=drift*sin(12*t+phase)
    return q
   },t=>.044+r*(.16+.84*s(8*t))*max(.001,1-t**1.5)**.82,
    {m:r>1?5:3,n:25,swing:-.112,value:.88+rng()*.47})
  }
  // The root of each short strand starts below the old continuous cap.
  for(let i=0;i<39;i++){
   const a=(i+.6*rng())/39,angle=a*1.23
   const x=d*114*sin(angle)
   const y=94+6*sin(angle*3)-66*a**3+8*noise()
   const z=-112*cos(angle)-2.9
   const lift=14+22*rng(),span=12+21*rng(),drop=4+8*rng()
   lock(t=>new T.Vector3(
     x+d*(span*t*cos(angle)-2.7*(1-t)),
     y-drop*(1-t)+lift*t-16*a*t*t,
     z+span*t*sin(angle)-sin(t*PI)*5+4*t*t),
    t=>.038+.33*sin(PI*t)**.65,{m:3,n:8,value:.94+rng()*.47})
  }
 }
}

// Four damped guide nodes transfer impulses down long strands. The same
// filter smooths sudden direction changes, plus a separate weight for lift.
export function strandInertia(){
 const nodes=Array.from({length:4},()=>new T.Vector3())
 const velocity=nodes.map(()=>new T.Vector3())
 const target=new T.Vector3()
 let last=0
 function reset(){
  for(const layer of [nodes,velocity])for(const v of layer)v.setScalar(0)
  last=0
 }
 function step(t,run,flight,pose={}){
  const cue=pose.cue
  if(pose.reduced){reset();return}
  const dt=clamp(pose.dt??.016,0,.104)
  const yaw=cue?.root?.[3]||0
  const delta=clamp((yaw-last)/max(dt,.012),-6,6)
  last=yaw
  const movement=clamp(run+.48*(cue?.speed||0)*flight),turn=cue?.bank||0
  const tail=clamp(flight+.66*(cue?.air||0))
  target.set(
   -67*turn+12*delta+movement*21*sin(2.84*t),
   33*movement+tail*157-67*(cue?.landing||0),
   119*movement+218*tail+abs(delta)*9)
  const n=Math.ceil(dt/.009),h=dt/max(1,n)
  for(let j=0;j<n;j++)for(let i=0;i<4;i++){
   const v=velocity[i],pos=nodes[i],prev=i?nodes[i-1]:target
   const k=26-i*3.2,damp=1+1.65*k*h
   const gain=k*k*h
   v.x=(v.x+(prev.x-pos.x)*gain)/damp
   v.y=(v.y+(prev.y-pos.y)*gain)/damp
   v.z=(v.z+(prev.z-pos.z)*gain)/damp
   pos.addScaledVector(v,h)
  }
 }
 return {nodes,step,reset}
}
