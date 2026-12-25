// A point-cloud whale visits after a complete glissando. The outline, ventral
// grooves, fins and spray are plotted in local 3-D, then pitched, rolled and
// projected across the sky. No images are involved in the movement.
import {rng,clamp} from './muse-sound.js'
const {PI,min,max,sin,cos,exp,sqrt,pow}=Math
const tau=PI*2
function glow(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function pod(){
 const r=rng(731),points=[]
 function add(x,y,z,size,hue,wave=0){
  points.push({x,y,z,size,hue,wave,phase:r()*tau,shine:r()})
 }
 function half(u){
  return .213*pow(max(0,sin(PI*pow(u,.656))),.553)*(1-.77*u)
 }
 // Crown and tailstock with a narrow leading edge and a rounded jaw.
 function rib(u,a,s,hue){
  const y=-.014-.02*sin(PI*u)
  add(u-.5,y+sin(a)*half(u),cos(a)*half(u)*.78,s,hue)
 }
 for(let j=0;j<=95;j++){
  const u=j/95
  rib(u,PI/2,.83,2);rib(u,-PI/2,1.2,3)
  if(j<71){
   for(let i=0;i<4;i++)rib(u,PI*(.059+i*.108),.73,1)
  }
  for(let l=0;l<7;l++)rib(u,r()*tau,.68+r()*.487,r()<.76?0:2)
 }
 for(let v of [-1,1]){
  add(-.31,-.008,v*.127,2.25,3)
  for(let i=0;i<=34;i++){
   const u=i/34,m=sin(PI*u)
   // Half-moon flukes tilted toward the camera.
   for(let j=0;j<=5;j++){
    add(.46+.116*u+m*(.101*j/5-.082),.039*u,v*(.017+.174*u),j%5?1:1.27,j%5?0:2,1)
   }
   // Long, slightly drooped pectoral fins.
   for(let j=0;j<=4;j++){
    add(-.24+.249*u+m*(.085*j/4+.009),.042+.145*u,v*(.067+.109*u),j%4?.89:1.16,j%4?1:3,-1)
   }
  }
 }
 for(let j=0;j<14;j++){
  const u=j/14
  add(.043+u*.103,-half(.54+u*.103)-.03-sin(PI*u)*.038,0,1.24,3)
 }
 return points
}
export function starlight(){
 let began=-100,shape
 const colours=['#75dce9','#a9d8c4','#fce2a7','#fff9d9']
 function summon(t){
  if(t-began<4.4)return false
  began=t;shape??=pod()
  return true
 }
 function draw({w,h,c,tt:time,short}){
  const t=time-began
  if(t<0||t>5.9)return
  const u=t/5.9,m=sin(u*PI)
  const span=min(w*.36,h*.441)*(short?.89:1)
  const z0=span*(.69+m*.31)
  const x0=w*(.696-.415*u),y0=h*(.213+cos(t*1.29)*.009-m*.049)
  const glowIn=clamp(u*7)*clamp((1-u)*5.7)
  const brightness=clamp(u*3.8)*clamp((1-u)*4.9)
  const pitch=.24*cos(PI*u)+.044*cos(t*2.93)
  const roll=.598+.235*sin(t*1.6-.7)
  const yaw=.19*cos(t*1.12)
  const cr=cos(roll),sr=sin(roll),cy=cos(yaw),sy=sin(yaw)
  const cp=cos(pitch),sp=sin(pitch)
  const dot=clamp(span/211,.66,1.75)
  c.save();c.globalCompositeOperation='lighter'
  c.globalAlpha=.8*glowIn
  glow(c,x0-span*.23,y0,span*.32,'#6eedfb3d')
  glow(c,x0+span*.3,y0,span*.21,'#fbd68632')
  for(const p of shape){
   const bend=max(0,p.x+.151)
   const flap=sin(2.62*t-bend*4.3)
   const height=p.y+.364*bend*bend*flap+(p.wave<0?.33*p.z*sin(t*1.89):p.wave>0?.026*flap:0)
   const depth=p.z*cr+height*sr
   const fall=height*cr-p.z*sr
   const z=depth*cy+sy*p.x
   const size=z0/(1-z*.55)
   const x=p.x*cy-depth*sy
   const scatter=1-clamp((u*6.13-p.shine*.17))*clamp((1-u)*5.13-p.shine*.17)
   const px=x0+size*(x*cp-fall*sp)+scatter*size*(p.shine-.27)*.84
   const py=y0+size*(fall*cp+x*sp)+scatter*size*sin(p.phase)*.376
   const lum=(.64+.36*sin(t*2.2+p.phase))*(.75+z*.79)
   const rad=dot*p.size*(1+z*.52)
   c.fillStyle=colours[p.hue];c.globalAlpha=clamp(brightness*lum*(p.hue===3?1.48:1.09))
   c.fillRect(px-rad*.5,py-rad*.5,rad,rad)
   if(p.shine>.962){
    c.fillRect(px-rad*1.6,py-.31,rad*3.2,.62)
    c.fillRect(px-.31,py-rad*1.6,.62,rad*3.2)
   }
  }
  c.restore()
 }
 function clear(){began=-100}
 return {draw,summon,clear}
}
export function smoke(c,p,t,unit,reduce){
 const h=min(142,unit*1.6),w=h*.197
 c.save();c.globalCompositeOperation='lighter'
 const path=c.createLinearGradient(0,p.y,0,p.y-h)
 path.addColorStop(0,'#ffdfa962');path.addColorStop(.29,'#fbefd550')
 path.addColorStop(.76,'#dcf5ff24');path.addColorStop(1,'#c3efff00')
 c.strokeStyle=path
 for(let k=0;k<5;k++){
  c.globalAlpha=k===0?.41:.24
  c.lineWidth=(k===0?.026:.058)*h
  c.beginPath();c.moveTo(p.x,p.y)
  for(let j=1;j<=28;j++){
   const u=j/28
   c.lineTo(p.x+w*u*(-.697+.61*sin(7.3*u+2.16*t+k*.253)+.27*sin(15*u+t)),p.y-u*h)
  }
  c.stroke()
 }
 c.globalAlpha=.85
 glow(c,p.x,p.y,min(9,unit*.087),'#ff6735cb')
 c.fillStyle='#ffae59';c.fillRect(p.x-1.04,p.y-1.4,2.08,2.8)
 c.restore()
}
