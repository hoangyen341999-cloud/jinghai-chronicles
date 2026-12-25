import {region} from './regions.js'
const sword=region('sword')
// Shared coordinates with the walkable ground. No camera nodes or timers
// live in the sound model, so it also works for the riding and ski courses.
import {bridge,nearRoad} from './atlas.js'
import {clamp} from './muse-sound.js'
const {abs,cos,sin,hypot,min,max,exp}=Math
const finite=x=>Number.isFinite(x)?x:0
const amount=v=>v===true?1:clamp(finite(v))
export function soundMix(mix,change){
 if(change)for(const k of ['music','effects','ambience']){
  if(Number.isFinite(change[k]))mix[k]=clamp(change[k])
 }
 return {...mix}
}

// 0 looks toward -Z, positive yaw toward -X. Rear sources are darker,
// without swapping ears when the camera crosses the ±π boundary.
export function sourceAt(p,x,y,z,radius=8){
 const dx=x-p.x,dz=z-p.z,dy=y-p.y
 const len=max(.01,hypot(dx,dz)),r=hypot(dx,dz,dy)
 const side=dx*cos(p.view)-dz*sin(p.view)
 const front=-(dx*sin(p.view)+dz*cos(p.view))
 const behind=clamp(-front/len)
 const gain=(1-.27*behind)/(1+(r/radius)**2)
 return {pan:side/max(r,1.5)*(p.first?.94:.79),gain,behind,distance:r}
}

export function listener(state,elapsed){
 const x=finite(state.x),z=finite(state.z),ground=finite(state.ground)
 const y=Number.isFinite(state.y)?state.y:ground
 const {zone='campus',mode='walk',on=true,first=false}=state
 const view=finite(state.view),night=amount(state.night),inside=amount(state.inside)
 const water=amount(state.submerged),rain=amount(state.rain)
 const altitude=max(0,y-ground)
 const drift=sin(x*.027+z*.019+elapsed*.037)
 const gust=.56+.19*sin(.41*elapsed+.01*x)+.17*sin(.73*elapsed+.051*z)+.08*drift
 const breeze=(.88+.22*gust)*(1-inside*.89)*(1-water)
 const snow=zone==='ski'||mode==='ski',boat=mode==='boat',flying=mode==='wing'||mode==='sword'
 const ocean=zone==='sea'||boat||mode==='aboard'
 const woodland=zone==='tree'||zone==='mushroom'
 const sea=(woodland?(.13+.6*exp(-.15*hypot(x-2,z+14))):mode==='aboard'?.21:ocean?1:bridge(x,z)?.35:.047+.66*exp(-max(0,ground)*.31))
   *exp(-altitude*.105)*(1-inside*.78)*(1-water)
 const high=clamp((abs(y)-4)*.018+altitude*.023)
 const canopy=exp(-.07*altitude)*(1-.75*inside)*(1-water)
 const wind=.83+drift*.29+sin(elapsed*.08)*.23
 return {x,y,z,ground,zone,mode,on,view,inside,night,water,rain,first:!!first,speed:clamp(finite(state.speed),0,60),
  edge:mode==='ski'&&on?clamp(finite(state.edge),-1,1):0,
  braking:mode==='ski'&&on?amount(state.braking):0,
  snow,boat,flying,altitude,high,gust,breeze,sea,canopy,wind,windPan:sin(wind-view)}
}

export function contact(p){
 if(p.zone==='tree'||p.zone==='mushroom')return p.y<.06?'stroke':p.zone==='tree'&&p.y>7?'plank':'grass'
 if(p.mode==='horse')return 'hoof'
 if(p.snow)return 'snow'
 if(p.inside>.46||bridge(p.x,p.z))return 'plank'
 if(p.ground<1.06)return 'sand'
 if(p.zone==='sword'&&hypot(p.x-sword.x,p.z-sword.z)<8)return 'stone'
 const {p:road,d}=nearRoad(p.x,p.z)
 return d<road.r+.2?'stone':'grass'
}

// Count actual post-collision distance, not key presses. A large discontinuity
// is a teleport. Never catch up a backlog of footsteps after a suspended tab.
export function movement(){
 let prev=null,travel=0,wait=0,foot=0,speed=0,airtime=0
 function reset(){
  prev=null;travel=wait=foot=speed=airtime=0
 }
 function advance(dt,p,play){
  const last=prev
  prev=p
  if(!last||!(dt>0)||dt>.3){
   speed=travel=airtime=0
   return 0
  }
  const d=hypot(p.x-last.x,p.z-last.z),dy=p.y-last.y
  if(d>max(2.25,dt*55)||abs(dy)>max(3.5,dt*58)){
   travel=speed=airtime=0
   return 0
  }
  const riding=p.mode==='horse',ski=p.mode==='ski'
  const airborne=p.flying||!p.on,swim=p.water>.5
  const measured=(p.flying||swim?hypot(d,dy):d)/dt
  const v=min(p.speed>.01?p.speed*1.35+.25:42,measured)
  speed+=(v-speed)*(1-exp(-dt*10))
  wait-=dt
  if((last.water>.5)!==swim)play('splash',swim?.54:.38,0)
  if(airborne)airtime+=dt
  else{
   if(airtime>.16&&p.mode!=='aboard'&&!swim&&last.water<=.5){
    play(p.boat?'splash':ski?'ski':riding?'hoof':'landing',.32+.47*clamp(airtime),0)
    travel=0;wait=.18
   }
   airtime=0
  }
  if(airborne||swim||ski||p.mode==='aboard'||last.mode!==p.mode||v<.12){
   travel=0
   return speed
  }
  if(p.boat){
   travel+=d
   if(travel>6.55+.72*sin(foot*2.49)&&wait<=0){
    play('stroke',.47+.36*clamp(speed/11),foot++%2?.41:-.41)
    travel=0;wait=.697
   }
   return speed
  }
  const stride=riding?1.37+v*.123:.78+v*.235
  const pulse=riding?[.79,.75,.88,1.58][foot%4]:1+.031*sin(foot*2.91)
  travel+=d/(stride*pulse)
  if(travel>=1&&wait<=0){
   const power=(p.first?1:.76)*(.58+.38*clamp(speed/(riding?16:9)))
   const side=foot%2?-1:1
   play(contact(p),power*(riding&&foot%4===0?1.14:.96),side*(p.first?.18:.105))
   foot++
   travel%=1;wait=riding?.093:.177
  }
  return speed
 }
 return {advance,reset}
}

