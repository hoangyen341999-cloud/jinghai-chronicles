import {inside} from './solid.js'
import {floor,clamp,smooth,random,mix,TAU} from './atlas.js'

const {sin,cos,abs,hypot,sqrt,min,max,atan2,exp,PI}=Math
const angle=(a,b)=>atan2(sin(b-a),cos(b-a))
const approach=(a,b,k,h)=>a+(b-a)*(1-exp(-k*h))
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)

// Horizontal headings match the world camera. A butterfly is an independent
// flier, except for the short intervals in which it pursues its partner.
export function meadowPlay({ground=floor,blocks=[],pairs=5,seed=4842}={}){
 const rand=random(seed)
 const cat={x:0,z:0,y:0,yaw:0,run:0,vx:0,vz:0,mode:'idle',lift:0,pitch:0,roll:0,gaze:0,tilt:0,crouch:0,reach:0,joy:0,seated:false,target:0}
 const swarm=Array.from({length:2*pairs},(_,i)=>({
  id:i,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,roll:0,flutter:rand()*TAU,
  phase:rand()*TAU,wingHz:4.91+rand()*2.19,flight:0,partner:i^1,following:false,avoid:''
 }))
 let elapsed=0,heading=0,wasActive=false,wasReduced=false,obstacles=[],away=0,recall=false
 let timer=0,duration=0,stuck=0,far=0,nextFar=0,focus=0,lead=0,turnSide=1,pounce=0
 let springX=0,springZ=0,arcHeight=.5,rememberX=0,rememberZ=0
 const centre={x:0,z:0},goal={x:0,z:0},radius=[2.78,4.5,8.1,13.5,20.2]
 const nearWall=(x,y,z,r,height=.6)=>{
  for(const b of obstacles){
   if(abs(x-b.x)>b.r+r||abs(z-b.z)>b.r+r)continue
   if(inside(b,x,y,z,b.w==null?r+.26:r,height))return true
  }
  return false
 }
 function refresh(p){
  centre.x=p.x;centre.z=p.z
  obstacles=blocks.filter(b=>(p.z-b.z)**2+(p.x-b.x)**2<(b.r+37)**2)
 }
 function perch(f,p,out){
  const j=f.id>>1,k=f.id%2,t=elapsed
  // The first two dip across the player's path. Outer pairs explore on
  // wider, slower arcs so distant wings do not orbit the player in lockstep.
  const wave=t*(.76/(1+j*.5))+j*1.94+k*.89-(j===0?1.16:0)
  const r=radius[j]*(.79+.237*cos(t*.54+j*6.9))+k*.21
  const side=j===0?cos(wave)*2.7+.42*sin(2*wave):r*cos(wave)+.63*sin(2.5*wave)
  const front=j===0?2.13+.69*sin(wave*1.78)+k*.76:j===1?1.1+2.29*sin(wave):r*sin(wave)
  const a=j<2?heading:lead
  out.x=p.x+side*cos(a)-front*sin(a)
  out.z=p.z-side*sin(a)-front*cos(a)
 }
 function spawnFly(f,p){
  perch(f,p,goal)
  const normal=ground(goal.x,goal.z,p.y)
  const y=max(normal+.72,p.y-.36)+.54*f.id%1.89
  f.x=goal.x;f.z=goal.z;f.y=y;f.vx=f.vz=f.vy=f.flight=f.roll=0
  f.avoid='';f.yaw=heading+f.phase
  // Some landings are in a narrow courtyard. Do not start inside its walls.
  for(let i=0;i<12&&nearWall(f.x,f.y-.16,f.z,.18,.34);i++){
   f.x=p.x+cos(f.phase+i)*1.6;f.z=p.z+sin(f.phase+i)*1.6
   f.y=max(ground(f.x,f.z,p.y),p.y)+1.3
  }
 }
 function sideOf(p,horse,back=0){
  const r=horse?1.41:.89,lag=.26+p.run*.44+back
  return {x:p.x+cos(p.yaw)*r+sin(p.yaw)*lag,z:p.z-sin(p.yaw)*r+cos(p.yaw)*lag}
 }
 function place(p,horse,back=0){
  let x,z,y
  const q=sideOf(p,horse,back)
  for(let i=0;i<22;i++){
   x=i?p.x+cos(p.yaw+i*2.39996)*(horse?1.46:.96):q.x
   z=i?p.z-sin(p.yaw+i*2.39996)*(horse?1.46:.96):q.z
   y=ground(x,z,p.y)
   if(y>.185&&abs(p.y-y)<1.31&&!nearWall(x,y+.04,z,.26))break
   if(i===21){x=p.x;z=p.z;y=ground(x,z,p.y)}
  }
  Object.assign(cat,{x,y,z,yaw:p.yaw,vx:0,vz:0,pitch:0,roll:0,reach:0,crouch:0,lift:0,run:0,gaze:0,tilt:0,joy:0,target:0,seated:false})
  nextFar=12+rand()*5;stuck=far=focus=away=0;recall=false
  begin('idle',.87)
 }
 function begin(mode,time){
  cat.mode=mode
  timer=duration=time
 }
 function start(p,horse,reduced){
  refresh(p)
  elapsed=0;heading=lead=p.view;wasActive=true;wasReduced=reduced
  rememberX=p.x;rememberZ=p.z
  place(p,horse)
  for(const f of swarm)spawnFly(f,p)
 }
 function flutter(f,p,h){
  if(dist(f,p)>28)spawnFly(f,p)
  const i=f.id,j=i>>1,buddy=swarm[f.partner]
  const q=f.phase,t=elapsed,cycle=t*.58+j*.81
  const d=dist(f,cat),near=dist(f,p)
  f.flight=max(0,f.flight-h)
  const startled=d<1.23&&f.y<cat.y+cat.lift+1.48&&abs(f.y-cat.y)<2
  const playerNear=near<1.11&&abs(f.y-p.y)<2.6
  if(f.flight<.15&&(startled||playerNear)){
   f.avoid=playerNear?'player':'cat'
   f.flight=.71+.14*sin(q+t)
  }
  if(!f.flight)f.avoid=''
  const flee=clamp(f.flight*2.21)
  f.following=((i%2===0)===(sin(cycle)>0))&&abs(sin(cycle))>.17&&!flee
  perch(f,p,goal)
  if(f.following){
   const w=j<2?.77:.62
   goal.x=mix(goal.x,buddy.x-.23*buddy.vx+.41*sin(q+t*2.4),w)
   goal.z=mix(goal.z,buddy.z-.23*buddy.vz+.41*cos(q+t*2.4),w)
  }
  let dx=goal.x-f.x,dz=goal.z-f.z
  const d0=hypot(dx,dz)||1,boost=min(1,d0/2)
  const pace=min(d0*1.98,2.18+.46*sin(q+t*1.51)+min(8,d0*.49))
  let vx=dx/d0*pace+.76*sin(q+t*2.83)+.23*sin(t*5.93)
  let vz=dz/d0*pace+.82*cos(q+t*2.17)
  for(const other of swarm){
   if(other===f||abs(f.x-other.x)>.77||abs(f.z-other.z)>.77)continue
   const dd=dist(f,other)||.01
   if(dd<.73){
    vx+=(f.x-other.x)/dd*(.73-dd)*4.3;vz+=(f.z-other.z)/dd*(.73-dd)*4.3
   }
  }
  if(flee){
   const hazard=f.avoid==='player'?p:cat
   const u=atan2(f.z-hazard.z,f.x-hazard.x)+.91*sin(t*4+q)
   vx=mix(vx,cos(u)*3.31,flee);vz=mix(vz,sin(u)*3.31,flee)
  }
  for(const b of obstacles){
   const cx=f.x-b.x,cz=f.z-b.z,reach=b.r+.88
   if(abs(cx)>reach||abs(cz)>reach||f.y>b.h+.24||f.y+.23<b.low)continue
   const dd=hypot(cx,cz)||.001,away=4.7*clamp((reach-dd)*1.38)
   vx+=cx/dd*away;vz+=cz/dd*away
  }
  f.vx=approach(f.vx,vx,flee?8:4.38,h);f.vz=approach(f.vz,vz,flee?8:4.38,h)
  const x=f.x+f.vx*h,z=f.z+f.vz*h
  const high=ground(x,z,p.y),ahead=ground(x+.14*f.vx,z+.14*f.vz,p.y)
  const base=max(high,p.y-2.71)
  const target=max(base+1.03+j*.249+.37*sin(q+t*3.55)+.22*sin(q+t*1.8)+flee*.86,ahead+.44)
  f.vy=approach(f.vy,clamp((target-f.y)*6,-3.78,4.39),7,h)
  const highEnough=high<f.y+.21
  const y=highEnough?max(f.y+h*f.vy,high+.32):f.y+3.3*h
  if(highEnough&&!nearWall(x,y-.16,z,.17,.34)){
   f.x=x;f.z=z;f.y=y
  }else{
   f.vx*=-.3;f.vz*=-.3
   const rise=max(f.y,y)+h*1.28
   if(rise<max(p.y+7,high+1)&&!nearWall(f.x,rise-.16,f.z,.17,.34))f.y=rise
   else f.vy=-1
  }
  const turn=angle(f.yaw,atan2(-f.vx,-f.vz))
  f.yaw+=turn*(1-exp(-h*7.3));f.roll=approach(f.roll,clamp(-turn,-.78,.78),7.8,h)
  const flutterRate=f.wingHz*(.77+flee*.41+boost*.11+.14*sin(t*6.84+q))
  f.flutter=(f.flutter+h*flutterRate*TAU)%TAU
 }
 function target(p){
  let best=Infinity,winner=cat.target
  if(focus<=0){
   if(nextFar<=0){far=6.3;nextFar=14+rand()*12}
   for(const f of swarm){
    const range=dist(f,p),d=dist(f,cat)
    if(range>21||range<.67||abs(f.y-cat.y)>4.3)continue
    const comfort=far>0?abs(range-16.5)*1.44:d+range*.35
    const score=comfort+max(0,f.y-cat.y-1.6)+.97*rand()+(f.avoid?2.4:0)
    if(score<best){best=score;winner=f.id}
   }
   focus=far>0?3.1:1.62+rand()*1.98
   cat.target=winner
  }
  return swarm[cat.target]
 }
 // Ground sweeps include the cat's shoulder width. Try progressively wider
 // tangents on the same side of a wall to avoid steering left/right chatter.
 function steer(p,dx,dz,h,horse){
  const step=hypot(dx,dz)*h
  if(step<.0001)return true
  const c=cat,a=atan2(dz,dx),clear=horse?1.24:.6
  const current=dist(c,p)
  for(const delta of [0,.48,-.48,.92,-.92,1.42,-1.42]){
   const x=c.x+step*cos(a+turnSide*delta),z=c.z+step*sin(a+turnSide*delta)
   const d=hypot(x-p.x,z-p.z)
   if(d<clear&&d<current||d>23&&d>current)continue
   if(z>5.44&&z<24.85&&abs(x)>1.73&&abs(x)<2.46)continue
   const y=ground(x,z,p.y)
   if(y<.19||abs(y-c.y)>step*.96+.026||nearWall(x,y+.015,z,.276,.62+c.lift))continue
   if(delta<-.89)turnSide*=-1
   c.x=x;c.y=y;c.z=z
   if(abs(delta)>.91)stuck+=h*.72
   return true
  }
  stuck+=2*h
  return false
 }

 function hunt(p,h,horse){
  const c=cat,gapHome=dist(c,p)
  away=gapHome>7?away+h:0
  // A scout may coax the cat a few trees away, but each excursion ends
  // with an actual run back to the player before the next game.
  if(away>4.65||gapHome>19.4)recall=true
  if(gapHome<2.1)recall=false
  if(gapHome>25||abs(c.y-p.y)>7.6||gapHome>9&&stuck>1.7)place(p,horse,6)
  nextFar-=h;focus-=h;far-=h;timer-=h
  const stepAside=dist(c,p)<(horse?1.07:.48)
  const follow=horse||p.run>.37||wasReduced||recall
  if((follow||stepAside)&&c.mode!=='jump'&&c.mode!=='land'&&c.mode!=='return'){far=focus=0;begin('return',1.2)}
  else if(!follow&&!stepAside&&c.mode==='return')begin('idle',.69)
  if(stuck>1&&c.mode!=='jump'&&c.mode!=='return'){
   focus=far=stuck=0
   c.target=0;turnSide*=-1
   begin('rest',.88)
  }
  const lock=c.mode==='jump'||c.mode==='load'||c.mode==='land'
  const q=lock?swarm[c.target]:c.mode==='return'?sideOf(p,horse):target(p)
  const gap=dist(c,q)
  let ax=q.x-c.x,az=q.z-c.z,d=hypot(ax,az)||.1
  const event=timer<=0
  if(c.mode==='idle'&&event)begin('chase',4.7+2.8*rand())
  if(c.mode==='chase'){
   if(gap<1.89&&abs(q.y-c.y)<1.9&&abs(angle(c.yaw,atan2(-ax,-az)))<1.1){
    begin('load',.21+rand()*.12)
   }else if(event){focus=0;begin('rest',1.37+1.48*rand())}
  }
  if(c.mode==='load'&&timer<=0){
   // Launch towards a short extrapolation. A last-second change of direction
   // by the butterfly cannot turn the cat in mid-air.
   const x=ax+q.vx*.14,z=az+q.vz*.14,length=hypot(x,z)||.001
   arcHeight=.42+clamp((q.y-c.y-.62)*.23,0,.39)
   begin('jump',sqrt(8*arcHeight/17.6))
   const speed=clamp(length-.31,.63,2.16)/duration
   springX=x/length*speed;springZ=z/length*speed
   pounce++;far=0
  }else if(c.mode==='jump'&&event){
   begin('land',.27)
   c.vx*=.4;c.vz*=.4
  }else if(c.mode==='land'&&event){
   focus=0
   begin('rest',pounce%3===0?2.65:.56+rand()*.62)
  }else if(c.mode==='rest'&&event){
   focus=0;begin('chase',5.2+rand()*2.8)
  }
  const u=1-clamp(timer/duration),inAir=c.mode==='jump',load=c.mode==='load'
  let speed=0
  if(inAir){
   c.vx=springX;c.vz=springZ
   c.lift=arcHeight*4*u*(1-u)
   c.pitch=.46*sin((.91-u*1.84)*PI/2)
   c.reach=sin(PI*u)**.63
   c.crouch=.76*clamp(1-5*u)
  }else{
   if(c.mode==='chase'){
    ax+=q.vx*.16;az+=q.vz*.16;d=hypot(ax,az)||1
    speed=clamp(gap*1.91,.83,far?5.31:4.39)
   }else if(c.mode==='return'){
    if(stepAside){ax=c.x-p.x;az=c.z-p.z;d=hypot(ax,az)||1}
    speed=d<.15?0:min(max(6.45,hypot(p.vx||0,p.vz||0)*1.29),d*5.1)
   }
   const acceleration=load?22:8.7
   c.vx=approach(c.vx,ax/d*speed,acceleration,h);c.vz=approach(c.vz,az/d*speed,acceleration,h)
   c.crouch=load?smooth(u):c.mode==='land'?sin(u*PI):0
   c.lift=c.reach=0
   c.pitch=c.mode==='land'?-.39*(1-u)**2:0
  }
  const oldX=c.x,oldZ=c.z
  if(steer(p,c.vx,c.vz,h,horse))stuck=max(0,stuck-h*.31)
  const speed2=hypot(c.x-oldX,c.z-oldZ)/h
  const bearing=speed2>.32?atan2(oldX-c.x,oldZ-c.z):follow?p.yaw-.29:atan2(-ax,-az)
  const turn=angle(c.yaw,bearing)
  c.yaw+=clamp(turn*(1-exp(-h*(inAir?3:load?19:8))),-h*9,h*9)
  c.roll=approach(c.roll,inAir?.13*sin(PI*u)*(pounce%2?1:-1):clamp(turn,-1,1)*-.13*c.run,12,h)
  c.gaze=approach(c.gaze,follow?0:clamp(angle(c.yaw,atan2(-ax,-az)),-.76,.76),10,h)
  c.tilt=approach(c.tilt,follow?0:clamp(atan2(q.y-c.y-.41-c.lift,d)-c.pitch,-.14,.52),13,h)
  c.run=approach(c.run,inAir?0:clamp(speed2/3.53),13,h)
  c.seated=c.mode==='rest'&&duration>1.76&&u<.9||c.mode==='return'&&gap<.33&&p.run<.1
  c.joy=c.mode==='land'?.49*sin(u*PI):0
 }
 function step(p,dt,{active=true,horse=false,reduced=false,reset=false}={}){
  if(!active){wasActive=false;return}
  if(!wasActive||reset||wasReduced!==reduced||hypot(rememberX-p.x,rememberZ-p.z)>5)start(p,horse,reduced)
  if(dist(p,centre)>4)refresh(p)
  rememberX=p.x;rememberZ=p.z
  // Bounded substeps keep the same clearance and ballistic duration on
  // touch devices and on high-refresh displays alike.
  const n=max(1,Math.ceil(dt*45)),h=dt/n
  if(dt<=0)return
  for(let i=0;i<n;i++){
   elapsed+=h
   heading+=angle(heading,p.view)*(1-exp(-h*.74))
   if(!reduced)for(const f of swarm)flutter(f,p,h)
   hunt(p,h,horse)
  }
 }
 return {cat,swarm,step,get pounces(){return pounce}}
}

