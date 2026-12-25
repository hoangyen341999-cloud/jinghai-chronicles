import {smooth} from './atlas.js'
const {PI,sin,cos,min,max}=Math

// The joints, shoulder and sword share one pose curve. A sweep leads with
// the sword arm, passes through the target, then relaxes into the next cut.
export function bodyMotion(g,a,enemy,reduced){
 const m={arm:.78,elbow:.67,angle:.47,rise:0,lean:.074,side:.34,braced:.34,attack:0,light:0,glare:0,twist:.22,roll:0,face:a.yaw}
 const q=min(1,a.t/a.duration),wave=sin(q*PI),leg=sin(a.walk)*a.v
 m.lean+=a.v*.16;m.arm+=leg*.18
 m.rise=-.027*a.v*absSin(a.walk);m.side+=leg*.079
 if(a.flash>0){m.glare=a.flash;m.lean-=a.flash*.07}
 switch(a.pose){
  case 'cut':{
   const s=a.cut===1?-1:1,pass=smooth((q-.067)/.65),weight=a.cut===2?1.19:1
   const curve=1-smooth((q-.71)/.29)
   m.side=s*(1.27-2.49*pass)*curve
   m.angle=.22+s*(.57-1.19*pass)*curve
   m.arm+=wave*.97;m.elbow-=wave*.5;m.attack=wave;m.twist+=m.side*.46
   m.light=reduced?0:wave;m.glare=wave;m.lean+=.26*wave*weight;m.braced+=.37*wave
   m.roll=s*.21*wave
   break
  }
  case 'guard':m.angle=1.18;m.arm+=.19;m.elbow+=.21;m.side=-.63;m.braced=.71;m.glare=.65;m.lean=-.03;break
  case 'dash':
   m.lean=.61;m.rise+=.22*wave;m.angle=-.48;m.side=1.94;m.arm=.36;m.braced=.87
   m.attack=wave;m.glare=wave;m.light=reduced?0:wave;m.face=Math.atan2(a.stepX,a.stepZ)
   break
  case 'moon':{
   const arc=smooth((q-.07)/.81)
   m.lean=.1+.26*wave;m.rise+=wave*(reduced?.24:1.03);m.angle=1.3-1.77*arc
   m.face+=reduced?0:2*PI*arc
   m.side=.71;m.arm+=.96*wave;m.elbow-=.56*wave;m.light=reduced?0:wave;m.attack=wave;m.glare=1;m.braced=.8
   break
  }
  case 'wind':{
   const d=smooth(q*4)
   m.arm+=d*(a.foot.kind==='line'?.52:1.29)
   m.angle+=d*(a.foot.kind==='line'?-.42:a.foot.kind==='fan'?-.24:1.23)
   m.side+=d*(a.foot.kind==='fan'?1.34:0)
   m.elbow-=d*.57;m.braced+=d*.39;m.lean=.18;m.glare=d*(.5+q*.71)
   break
  }
  case 'strike':{
   const straight=a.foot.kind==='line'
   m.lean+=wave*.43;m.side=straight?0:1.35-smooth(q)*2.81;m.angle=.01
   m.arm+=wave*1.02;m.elbow-=wave*.59;m.light=reduced?0:wave;m.attack=wave;m.glare=wave;m.braced=.92
   break
  }
  case 'hurt':m.lean=-.32*wave;m.angle=-.41;m.side=1.09;m.braced=.54;break
  case 'stun':m.lean=-.22*wave;m.arm=.24;m.angle=-.68;m.side=1.17;m.braced=.81;break
  case 'open':m.angle=-.4;m.arm=.32;m.lean=.29;m.side=.91;m.braced=.52;break
  case 'kneel':{
   const fade=smooth(g.finished*2.4)
   m.lean=.61*fade;m.arm=.66;m.angle=-.51;m.braced+=1.63*fade;m.side=.17
   break
  }
  case 'salute':m.angle=1.16;m.side=.26;m.glare=.75;break
 }
 return m
}
function absSin(v){return Math.abs(sin(v))}

export function cameraRig(cam,api){
 let followX=0,followZ=0,zoom=0,session=null
 return (g,t,dt,w,h)=>{
  const aspect=w/h,live=g?.mode==='field',portrait=aspect<.82
  if(!live){
   session=null
   const range=max(8.63,9.36/aspect),xo=.47*sin(t*.34)
   const menu=!g,orbit=menu?sin(t*.29)*.59:0
   const y=.99+(portrait?-.16:h<545?-.21:.03)
   cam.position.set(xo+orbit,y+range*.077+(menu?.018:.09),range)
   cam.lookAt(0,y,0)
   return
  }
  const {p,e}=g
  // Center the pair, allowing a small lead in the player's direction while
  // keeping screen-space axes stable for WASD and for the touch stick.
  const gapX=Math.abs(p.x-e.x),gapZ=Math.abs(p.z-e.z)
  const targetX=p.x*.54+e.x*.46,targetZ=p.z*.543+e.z*.457
  const easeIn=api.reduced?1:smooth(g.clock/.75)
  const tilt=(portrait?.82:.668+min(.174,gapZ*.023))*(.61+.39*easeIn)
  const span=max(6.55,5.47+gapZ*.87,((portrait?3.59:4.38)+gapX*1.16+gapZ*.087)/aspect)
  const distance=span/(2*Math.tan(cam.fov*PI/360))
  if(session!==g||api.reduced){followX=targetX;followZ=targetZ;zoom=distance;session=g}
  const k=1-Math.exp(-dt*9.8)
  followX+=(targetX-followX)*k;followZ+=(targetZ-followZ)*k
  zoom+=(distance-zoom)*(1-Math.exp(-dt*(distance>zoom?9.8:3.82)))
  const shock=api.reduced?0:g.flash
  const range=zoom*(1+.095*(1-easeIn)-.018*shock-(g.done&&!api.reduced?.076*smooth(g.finished):0))
  const x=followX+.036*sin(t*137)*shock,z=followZ
  const targetY=portrait?.58:h<457?.58:.6
  cam.position.set(x,targetY+range*sin(tilt)+.045*shock*cos(t*97),z+range*cos(tilt))
  cam.lookAt(x,targetY,z)
 }
}
