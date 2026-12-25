import {clamp,mix,smooth} from './atlas.js'

const {sin,cos,abs,max,min,exp}=Math
export const skiForks=[[172,370],[588,810],[1100,1350],[1490,1720],[2010,2270],[2640,2950]].map(([start,end])=>({start,end}))
export const snowZones=[
 {start:0,name:'雪照松原'},{start:460,name:'晴岚冰峡'},{start:990,name:'云海叠瀑'},
 {start:1430,name:'霜林古道'},{start:1870,name:'夕照丹崖'},
 {start:2420,name:'月隐星谷'},{start:3000,name:'万灯归港'}
]
export function snowZone(d){
 for(let i=snowZones.length-1;i>0;i--)if(d>=snowZones[i].start)return snowZones[i]
 return snowZones[0]
}
export function forkWidth(d){
 for(const {start,end} of skiForks){
  if(d<=start)return 0
  if(d<end)return 13*smooth(min(d-start,end-d)/69)
 }
 return 0
}
// Course coordinates are (east, distance from the start), in metres.
// Geometry, gate placement, ski tracks and physics use the same surface.
export const bend=(d,ski)=>ski?mix(5.4*sin(.029*d)+2.5*sin(.053*d),13.2*sin(.018*d-.81)+5.6*sin(.031*d),smooth((d-975)/155)):2.7*sin(.031*d)+1.19*sin(.071*d)
export const coast=(d,side)=>11.7+9.7*smooth(side*(.51*sin(.036*d-1.2)+.37*sin(.094*d))+.31)
export const shoulder=(d,ski)=>ski?max(22+4.1*sin(.03*d)+2.6*cos(.081*d),forkWidth(d)+13):9.28
const ridgeD=i=>52+i*91
const ridgeX=i=>bend(ridgeD(i),true)+(i%2===1?11.4:-11.4)
function lip(x,d){
 const i=Math.round((d-52)/91),t=d-ridgeD(i)
 if(i<0||t< -8||t>5)return 0
 const w=abs(x-ridgeX(i))
 return 1.31*smooth((4.85-w)/2.5)*smooth((t+8)/8)*smooth((5-t)/5)
}
export const base=d=>-.265*d+1.34*sin(.057*d)+.45*sin(.131*d)+.36*sin(.193*d)+smooth((d-975)/126)*(4.96*sin(.027*d)+1.65*cos(.052*d))
export function height(x,d,ski){
 const u=x-bend(d,ski),r=abs(u)
 if(!ski){
  const drop=smooth((r-coast(d,Math.sign(u))+2.24)*.235)
  return .119*sin(d*.141+.24*x)+.135*cos(.076*d-.28*x)-3.5*drop
 }
 const banks=max(0,r-shoulder(d,true))
 const ripples=sin(.24*x+.06*d)*.29+.154*cos(.339*x-.178*d)
 const bowl=.72*sin(d*.093+x*.18)+.56*sin(.109*d-.147*x)
 const ridge=1.93*smooth((forkWidth(d)-5)*.125)*smooth((6.7-r)*.175)*smooth((d-975)/70)
 return base(d)+ridge+lip(x,d)+ripples+.004*u*u+smooth((r-2)*.11)*bowl+banks*(.36+.171*sin(d*.091+x*.03))
}
// Soft snow veers with the wind across the slope. The material uses this same
// field for powder and wind-packed bands.
export function surface(x,d,ski){
 const u=x-bend(d,ski)
 if(!ski)return abs(u)>7.5?'滩草':abs(u)<2.5?'沙土':'草甸'
 const f=.57*sin(.242*x+.077*d)+.46*cos(.156*x-.149*d)+.17*sin(.051*d)
 return f>.43?'粉雪':f<-.58?'硬雪':'新雪'
}
// Both traverses share a mountain. On each fork the broad route keeps up
// speed. The narrower golden arch trades that speed for extra marks.
function traverse(free){
 const length=free?3200:1800,space=free?89:45,width=free?4.12:3.22
 const checkpoints=[],pads=[]
 for(let i=0,d=free?70:38;d<length-29;i++,d+=space){
  const center=bend(d,true),lane=forkWidth(d),side=i%2?1:-1
  const fork=lane>4.3,outer=fork?max(7,lane):0
  const x=center+(fork?outer:sin(i*1.31+.68)*(free?8:4))
  const branch=fork?{d,x:center-outer,width:width*.87,side:-1,hop:true,rare:true}:null
  checkpoints.push({d,x,width,side,hop:!fork&&i%4===2,branch,glide:fork})
 }
 for(let i=0;ridgeD(i)<length-23;i++)pads.push({x:ridgeX(i),d:ridgeD(i),width:2.96})
 return {kind:'ski',ski:true,free,level:3,long:true,length,space,width,checkpoints,pads,n:checkpoints.length}
}
export function courseLayout(kind,level=0,free=false){
 if(kind==='ski'&&level===3)return traverse(free)
 const ski=kind==='ski',n=free?17:10+level*3
 const space=free?(ski?55:38):(ski?36:30)-level*2
 const width=free?(ski?3.65:2.64):2.58-.37*level
 const checkpoints=Array.from({length:n},(_,i)=>{
  const d=(free?40:29)+space*i
  const hop=ski&&(free?i%2===1:i%4===2||level===2&&i%5===4)
  const mid=bend(d,ski)
  const span=free?(ski?13:5.2):(2.8+.76*level)
  const offset=sin(i*1.65+level*2+.24)*span
  const x=mid+offset,side=i%2?1:-1
  const choice=!free&&level>0&&i%3===1
  const branch=choice?{d,x:mid-(Math.sign(offset)||1)*(ski?8.5:5.35),width:width*.76,side:-side,hop,rare:true}:null
  return {d,x,width,hop,side,branch}
 })
 const length=checkpoints[n-1].d+space
 const pads=[]
 // The wider outside line has independent features, equally available in
 // competition and on a free run. They never count as gate hits.
 for(let i=0;;i++){
  const d=ski?ridgeD(i):44+61*i
  if(d>length-23)break
  const x=ski?ridgeX(i):bend(d,false)+(i%2?6.74:-6.74)
  pads.push({x,d,width:ski?2.57:1.46})
 }
 return {kind,ski,free,level,n,space,width,checkpoints,pads,length}
}
export function createRide(track,sound=()=>{}){
 const {ski,level,length,checkpoints,free,long}=track
 const rider={x:0,z:0,v:0,vx:0,h:0,vy:0,k:0,hits:0,bonus:0,points:0,combo:0,best:0,elapsed:0,action:0,side:1,
  note:'',hold:0,spin:0,arc:0,edge:0,landing:0,boost:0,airtime:0,turn:0,topSpeed:0,doubles:0,tricks:0,features:0,rush:0,finished:false,
  jumps:0,flip:0,somersault:0,charge:0,low:0,braking:0,lane:0,carves:0,streak:0,clean:0,
  floor:surface(0,0,ski),fire,step,next,hint,status,windUp,release,cancel}
 let jump=0,hang=0,turned=false,drive=0,padIndex=0
 let held=false,lastEdge=0,chainTime=0
 function next(){
  const q=checkpoints[rider.k]
  if(!q?.branch)return q
  if(long&&rider.lane)return rider.lane<0?q.branch:q
  const dx=a=>abs(a.x-rider.x)
  return dx(q.branch)+.24<dx(q)?q.branch:q
 }
 function windUp(){
  if(!ski||rider.finished||rider.action>0||rider.h>0)return
  held=true
 }
 function cancel(){held=false;rider.charge=0}
 function release(){if(held)fire();cancel()}
 function fire(launch=false){
  if(rider.finished||rider.action>.015)return
  if(ski){
   if(rider.h>.02)return
   jump=0;hang=launch?1.42:mix(.874+min(.226,rider.v*.007),1.42,smooth(rider.charge))
   cancel()
   rider.jumps++;rider.vy=hang*9
   rider.action=.49;turned=false;rider.arc=rider.somersault=0
   sound('jump',.7)
  }else{
   rider.action=.64
   rider.side=next()?.side||1
   sound('wind',.64)
  }
 }
 function announce(text,duration=.84){rider.note=text;rider.hold=duration}
 function score(q){
  const ok=abs(rider.x-q.x)<q.width
  const extra=ok&&(ski?q.hop&&rider.h>.35:rider.action>.015&&rider.side===q.side&&abs(rider.x-q.x-q.side*.91)<2.18)
  if(ok){
   rider.hits++;rider.combo++
   rider.best=max(rider.best,rider.combo)
   if(extra){rider.bonus++;q.struck=rider.elapsed}
   q.passed=rider.elapsed
   if(q.rare)rider.doubles++
   if(q.glide)rider.rush=max(rider.rush,1.68)
   const gain=100+min(8,rider.combo)*8+(extra?140:0)+(q.rare?128:0)
   rider.points+=gain
   announce((q.rare?'金门 · ':q.glide?'乘风 · ':'')+(extra?(ski?'凌空':'击中'):free?'穿环':rider.combo>1?'连过 '+rider.combo+' 门':'过门')+' +'+gain)
   sound(q.rare?'bell':'note',q.rare?.8:min(13,rider.combo+3))
   if(q.hop&&!extra&&!free)rider.v*=.79
  }else if(!free){
   rider.combo=0;rider.v*=.77
   announce('错过一道 · 下一门再来',.7);sound('tap',.52)
  }
  rider.k++
 }
 function advance(dt,axis,brake,fast){
  const p=rider,d=p.z,x=p.x
  p.elapsed+=dt
  p.action=max(0,p.action-dt)
  p.hold=max(0,p.hold-dt)
  p.rush=max(0,p.rush-dt)
  p.landing=max(0,p.landing-dt*3.3)
  if(held)p.charge=min(1,p.charge+dt/.64)
  if(ski){
   p.low=mix(p.low,max(p.charge,fast&&!brake?.78:0,p.landing),1-exp(-dt*11))
   p.braking=mix(p.braking,brake&&p.h<.1?1:0,1-exp(-dt*7))
  }
  const trail=x-bend(d,ski),bank=shoulder(d,ski)
  const outer=smooth((abs(trail)-bank+2.9)/2.9)
  p.floor=surface(x,d,ski)
  p.boost=mix(p.boost,fast&&!brake?1:0,1-exp(-3.21*dt))
  const grade=(height(x,d-.7,ski)-height(x,d+1.8,ski))/2.5
  const terrain=ski?(p.floor==='粉雪'?.92:p.floor==='硬雪'?1.09:1):p.floor==='滩草'?.82:1
  const top=long?(free?22.1:23.9):(ski?18.4:14.5)+level*2.4+(free?1.5:0)
  const tilt=ski?clamp(1+.56*(grade-.25),.81,1.25):1
  const dive=brake?(long?.18:.39):1+p.boost*.32+.39*min(1,p.rush)
  // The fastest straight tuck cannot also be the sharpest turn. Setting
  // the edges scrubs speed and tightens the arc, especially on soft snow.
  const drag=long?1-.16*p.turn*p.turn-.04*p.charge:1
  const speed=min(39,top*terrain*tilt*dive*(1-.38*outer)*drag)
  p.v=mix(p.v,speed,1-exp(-dt*(p.h>.1?.45:brake?3.35:p.v<6?2.05:1.2)))
  p.topSpeed=max(p.v,p.topSpeed)
  const limit=ski?12.55:8.65
  // Damp sideslip when the skier sets an edge. The bank turns them back
  // gently before the hard limit, even at the widest shoulder.
  const grip=ski?p.floor==='硬雪'?6.41:8.39:11.2
  const steer=long?(brake?.74:1.08-.28*p.boost):brake?.79:1
  const target=axis*steer*(1-outer*.83)-Math.sign(trail)*outer*.68
  p.vx=mix(p.vx,target*limit,1-exp(-dt*(p.h>.12?(long?2.64:4):brake?15:grip)))
  p.turn=clamp(p.vx/limit,-1,1)
  p.edge=mix(p.edge,abs(p.turn)*(brake?1.44:1),1-exp(-11*dt))
  p.z=min(length,d+p.v*dt)
  const center=bend(p.z,ski),fence=shoulder(p.z,ski)
  const drift=long?(center-bend(d,true))*.54:0
  p.x=clamp(x+p.vx*dt+drift,center-fence,center+fence)
  if(long){
   // Enter the side chosen at the fork. The soft bank grows gradually
   // from zero and recedes before the two lanes merge.
   const w=forkWidth(p.z)
   if(w<=2)p.lane=0
   else{
    if(!p.lane)p.lane=Math.sign(p.x-center)||Math.sign(axis)||1
    const edge=5.4*smooth((w-2)/10)
    if(p.lane*(p.x-center)<edge){
     p.x=center+edge*p.lane
     p.vx=p.lane*max(0,p.lane*p.vx)
    }
   }
  }
  const pad=track.pads[padIndex]
  if(pad&&p.z>=pad.d){
   padIndex++
   if(abs(p.x-pad.x)<pad.width&&p.h<=.02&&!brake&&p.v>9){
    p.points+=96;p.features++
    if(ski)fire(true)
    else {p.rush=2.48;sound('rein',.83)}
    announce(ski?'借坡腾飞 +96':'临海疾驰 +96',.95)
   }
  }
  if(p.vy>0||p.h>0){
   jump+=dt;p.airtime+=dt
   p.vy-=18*dt;p.h=max(0,p.h+dt*p.vy)
   if(!turned&&jump<hang*.29&&abs(axis)>.63){p.arc=Math.sign(axis);turned=true}
   if(!p.somersault&&jump<hang*.29&&(fast||brake))p.somersault=brake?1:-1
   const twist=smooth((jump-hang*.23)/(hang*.69))
   p.spin=p.arc*twist;p.flip=p.somersault*twist
   if(p.h<=0){
    p.vy=0;p.landing=1
    if(turned||p.somersault){
     const ok=abs(axis)<.4&&!brake&&!outer
     const style=(p.somersault>0?'后空翻':p.somersault<0?'前空翻':'')+(turned?'回旋':'')
     const gain=(turned?86:0)+(p.somersault?110:0)+(ok?54:0)
     p.tricks++;p.points+=gain
     if(ok){p.clean++;p.rush=max(p.rush,.83)}
     else if(long)p.v*=.86
     announce(style+(ok?' · 稳落':'')+' +'+gain,1.14)
    }
    p.spin=p.arc=p.flip=p.somersault=0
    sound('landing',.7)
   }
  }
  const q=next()
  if(!ski&&!p.action&&q)p.side=q.side
  if(q&&p.z>=q.d)score(q)
  // Reward deliberate sustained turns in untimed free runs without requiring
  // checkpoints. Straight-line motion or pushing against the boundary earns zero.
  if(free&&long){
   chainTime=max(0,chainTime-dt)
   if(!chainTime){p.streak=lastEdge=0}
   const side=Math.sign(p.turn)
   const carving=p.h===0&&abs(p.turn)>.56&&!outer&&side!==lastEdge&&p.v>6
   drive=carving?drive+dt:0
   if(drive>.4){
    lastEdge=side;chainTime=2.75;drive=0
    p.carves++;p.streak++
    const gain=25+min(8,p.streak)*10
    p.points+=gain
    if(!p.hold)announce((p.streak>1?'连弯 × '+p.streak:'刻滑')+' +'+gain,.87)
   }
  }else if(free){
   drive=abs(p.turn)>.59&&!outer&&p.h===0?drive+dt:0
   if(drive>.56){
    drive=0;p.points+=35
    if(!p.hold)announce(ski?'刻滑 +35':'长弯 +35',.62)
   }
  }
  if(p.z>=length){
   p.finished=true;cancel();p.flip=p.somersault=p.arc=p.braking=p.low=0
   p.v=p.vx=p.turn=p.h=p.vy=p.action=p.spin=p.edge=0
   if(!free)p.points+=Math.round(max(0,length/10-p.elapsed)*13)
  }
 }
 function step(dt,axis=0,brake=false,fast=false,observe){
  for(let left=dt;left>0&&!rider.finished;left-=.012){
   advance(min(left,.012),clamp(axis,-1,1),brake,fast)
   observe?.(rider)
  }
 }
 function hint(){
  const q=next(),p=rider
  if(held)return p.charge>=1?'蓄满 · 松开腾跃':'蓄力 '+Math.round(100*p.charge)+'%'
  if(ski&&p.h>.15&&(turned||p.somersault))return p.vy>0?(p.somersault>0?'后空翻':p.somersault<0?'前空翻':'')+(turned?'回旋':''):'松开方向，稳稳落地'
  if(long&&!p.lane&&skiForks.some(f=>f.start-p.z<42&&f.start+17>p.z))return '左 · 金门腾跃　右 · 顺风加速'
  if(q){
   const gap=q.d-p.z
   if(p.h<.1&&gap<max(2.1,p.v*(ski?.6:.5))&&(q.hop||!ski)&&(!free||abs(q.x-p.x)<4.4))return ski?'起跳！':'挥杖！'
   if(p.hold>0)return p.note
   const dir=abs(q.x-p.x)<q.width?'直行':q.x>p.x?'向右':'向左'
   const pad=track.pads[padIndex]
   if(pad&&pad.d-p.z<20&&abs(p.x-pad.x)<pad.width+1.36)return ski?'迎坡加速':'踏入疾驰带'
   if(!free||gap<29&&(!long||abs(q.x-p.x)<q.width+1.7))return (q.rare?'金门 · ':'')+dir+'　'+Math.ceil(gap)+' m'
  }
  return p.hold>0?p.note:long&&free?'':q?'自在随行':'穿过终点'
 }
 function status(){
  const {z,x,h,v,k,hits,bonus,points,turn,floor,tricks,topSpeed,airtime,features,rush}=rider
  const pad=track.pads[padIndex]
  const {lane,charge,low,braking,carves,clean,streak,spin,flip,elapsed,jumps}=rider
  return {z,x,h,v,k,length,jumps,lane,charge,low,braking,carves,clean,streak,spin,flip,elapsed,
   zone:ski?snowZone(z).name:'',fork:long?forkWidth(z):0,next:next()?.x,hits,bonus,points,turn,floor,tricks,topSpeed,airtime,level,free,features,rush,
   featureX:pad?.x,featureD:pad?.d,branch:next()?.rare===true}
 }
 return rider
}
