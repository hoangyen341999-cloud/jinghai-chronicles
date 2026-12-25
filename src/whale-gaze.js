import * as T from 'three'
import {clamp,random,smooth,TAU} from './atlas.js'
const {sin,cos,abs,min,max,exp,PI}=Math

// Procedural stroma, with fine radial streaks and a wavy ring of pigment.
// This is only the iris. Pupil size, tear film, lid shadows and the image of
// the sky are rendered separately in the cornea material.
export function stroma(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=960
 const g=c.getContext('2d'),r=random(272602)
 g.fillStyle='#fff';g.fillRect(0,0,1024,960)
 for(let j=0;j<2820;j++){
  g.fillStyle=j%4?'#0a2a5424':'#fff8d633'
  g.fillRect(r()*154,r()*960,r()*6,r()*4)
 }
 g.translate(568,480)
 const pigment=g.createRadialGradient(0,0,112,0,0,364)
 for(const [t,hue] of [[0,'#221819'],[.26,'#703e22'],[.411,'#dab05d'],[.49,'#888451'],[.56,'#337770'],[.68,'#24838c'],[.81,'#205971'],[.899,'#18415a'],[.957,'#0d2b45'],[1,'#011825']])pigment.addColorStop(t,hue)
 function dot(x,y,size,tint){
  g.beginPath();g.fillStyle=tint;g.arc(x,y,size,0,TAU);g.fill()
 }
 dot(0,0,384,'#07131e');dot(0,0,364,pigment)
 g.lineCap='round'
 const palette=['#0a314f69','#00202d44','#abcdbb8c','#ffefa075','#071743a2','#1beedc8c','#52efdd58']
 const scallop=(a,i)=>238+12*sin(17*a+.32)+7*cos(63*a)+3*sin(171*a)+i
 for(let j=0;j<1470;j++){
  const a=r()*TAU,ph=r()*TAU,low=152+32*r(),mid=scallop(a,0),hi=351-r()*25
  const here=(t,d)=>[cos(t)*d,sin(t)*d]
  const path=[here(a-.007,low),here(a+.043*sin(ph),mid),here(a-.019*sin(2*ph),mid+29),here(a,hi)]
  g.beginPath();g.moveTo(...path[0]);g.bezierCurveTo(...path[1],...path[2],...path[3])
  g.strokeStyle=palette[j%palette.length];g.lineWidth=.73+r()**2*3.92;g.stroke()
 }
 for(let j=0;j<620;j++){
  const a=r()*TAU,l=7+r()*18
  g.beginPath()
  for(let i=0;i<l;i++){
   const q=a+i*.004,u=scallop(q,8*sin(j*.201)+13*cos(i*.1))
   g.lineTo(cos(q)*u,sin(q)*u)
  }
  g.lineWidth=.58+r()*2;g.strokeStyle=j%3?'#ffde9638':'#2a0e105c';g.stroke()
 }
 for(let j=0;j<1360;j++){
  const a=r()*TAU,d=175+r()*165
  dot(cos(a)*d,sin(a)*d,r()**3*3.64+.42,j%7?'#28091263':'#ffdd909f')
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// The gaze follows a moving focus with a short pause, then settles. The
// diagonal counter-movement is subtle enough to keep the pupil under the lid.
export function lookResponse(){
 let x=0,y=0,lookX=0,lookY=0,ttl=0,age=9
 return {
  reset(){x=y=lookX=lookY=ttl=0;age=9},
  follow(u,v){lookX=clamp(u,-1,1);lookY=clamp(v,-1,1);ttl=2.35},
  call(){age=0},
  step(dt,time,reduced){
   age+=dt;ttl=max(0,ttl-dt)
   const following=smooth(ttl/.67),rate=1-exp(-dt*6.42)
   const up=sin(time*.871)*.016-.032*cos(time*.399),drift=sin(time*.499)*.052+.027*sin(time*1.27)
   const meet=smooth(age/.44),listening=smooth(max(0,age-1.64)/1.15)
   x+=rate*(drift+.315*lookX*following-x)
   y+=rate*(up+.19*lookY*following-y)
   const blink=smooth((age-.471)/.217)*(1-smooth((age-.838)/.447))
   const glow=smooth(age/.168)*(1-smooth((age-1.48)/1.39))
   const s=1-meet*(1-listening)
   return reduced?{x:0,y:0,blink:0,glow}:{x:x*s,y:(y+.03)*s+.088*(1-s),blink,glow}
  }
 }
}

export function lidState(t,affection,still,look){
 const phase=t%19.61
 const blink=(at,inTime,outTime)=>{
  const q=phase-at
  return smooth(1-abs(q)/(q<0?inTime:outTime))
 }
 const spontaneous=still?0:max(blink(3.61,.127,.267),blink(10.04,.143,.292),blink(10.72,.094,.136),blink(17.16,.142,.284))
 // Calling the whale widens the eye briefly, then draws up both cheeks
 // and elicits one slow blink while the smile lingers.
 const attention=look?.glow??affection
 const closing=look?.blink??0
 const response=attention*(.135-.18*cos(t*1.17))
 const shut=clamp(max(spontaneous,closing,response))
 return {shut,attention}
}

// Coordinates across a transverse section of a folded lid. The first edge
// is the waterline, the last edge slides under the cheek. The broad roll
// doubles back around a narrow recessed furrow before it joins the face.
export const lidProfile=[
 [0,0],[.026,.018],[.066,.034],[.119,.049],[.181,.043],[.218,.028],
 [.249,.029],[.29,.043],[.364,.059],[.453,.065],[.522,.054],
 [.589,.028],[.637,-.012],[.671,-.071],[.704,-.108],[.728,-.111],
 [.767,-.078],[.816,-.056],[.882,-.068],[.943,-.108],[1,-.167]
]

// Both banks use the same corner positions, meeting curve and closure
// depth. The optical surface stays convex throughout the blink. Only its
// visible patch shrinks, leaving the iris at the same scale.
export function eyeSection(u){
 const k=max(0,1-u*u),weight=k**.69,spread=k**.49
 const x=.516*u,y=.842-.019*u+.014*sin(PI*u)+.012*k
 const hi=.247*k**.94*(1+.194*u-.029*cos(8.5*u+.5)),lo=-.17*k**.93*(1-.189*u+.056*sin(u*7))
 const seam=.069*weight,smile=weight*(.055+.027*u)
 const edge=.052+.095*weight,bulge=.082*weight
 return {
  globe(f){
   const arc=lo+(hi-lo)*f,rise=bulge*sin(PI*f)
   return {x,y:y+arc,pad:edge+rise,amount:seam-arc,smile,lift:bulge-rise}
  },
  lid(upper,j){
   const [r,height]=lidProfile[j],arc=upper?hi:lo
   const slide=1-smooth(r/.91),relax=1-smooth(r)
   const spreadX=r*(.449+.051*u)
   const radius=upper?.312+.047*sin(5*u+.56)+.096*u:.254+.03*sin(4*u-.29)-.035*u
   const slope=(upper?1:-1)*spread*r*radius
   const offset=.052*r*u+.021*sin(u*5+.24)*spread*r
   const crease=height*(.81+.19*weight)
   const side=.047*(1-weight)*Math.min(1,1.74*r)
   const inner=(1-smooth(r/.39))*r*2.02
   return {
    x:x+u*spreadX,y:y+arc+slope-offset,
    pad:max(.018,edge+crease-side),amount:(seam-arc)*slide,
    smile:smile*relax,lift:bulge*slide*(1-.41*r),flex:weight*inner*(upper?.024:-.035)
   }
  }
 }
}
