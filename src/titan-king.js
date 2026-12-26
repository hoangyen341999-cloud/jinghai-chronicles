import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,clamp,smooth,random} from './atlas.js'
import {gilt,gold,bronze,wine,coal,jade,iron,edge,ivory,fire,sun,shell,spine,plate,circle,finish,light,mirrored,group,seal,sprite,alloy} from './titan-forge.js'
import {mask,sunwheel} from './titan-mask.js'
const {sin,cos,PI,abs,min,max,atan2}=Math

// Vermilion battle silk in three dimensions. The two edges are split into
// torn streamers at the trailing end; the attached edge never wanders.
function banners(root,uniforms){
 const rnd=random(113)
 const b=new Batch()
 for(const d of [-1,1])for(let j=0;j<10;j++){
  const wide=j<3,w=wide?3.1:1.5*rnd()+.37
  const length=wide?38+j*3:32+rnd()*23
  const count=47
  for(let k=0;k<=count;k++){
   const t=k/count
   for(let l=0;l<6;l++){
    const v=[0,.08,.11,.67,.93,1][l],cut=t*t*t*t*(l%2?1.6:-.8)
    const x=d*(6.2+length*(t+.06*sin(4.9*t+j*.62))+cut)
    const y=31+j*.39+sin(5.9*t+j*.65)*(3+7*t)+(wide?-t*16:t*2)+(v-.5)*w*2
    const z=-5.4-t*18+cos(j*3.2+7*t)*(2+7*t)-v*w*.37
    const i=b.dot(x,y,z,l===1?gold:wide?0x9f1928:j%2?0xe63924:wine,t,v,.71+.28*sin(11*t+j))
    if(k&&l)b.ix.push(i-7,i-6,i,i-7,i,i-1)
   }
  }
 }
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexColors:true,
  vertexShader:`varying vec3 c;uniform float time;
   void main(){
    vec3 p=position;
    float u=uv.x;
    float a=u*14.-1.86*time+p.z*.18;
    p.y+=u*(3.7*sin(a)+1.2*sin(u*26.-time*3.7));
    p.z+=u*4.*cos(a);
    c=color*(.73+.31*sin(a)+.23*uv.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec3 c;void main(){
    gl_FragColor=vec4(c+vec3(.022,.008,.023),1.);
    #include <colorspace_fragment>
   }`})
 finish(root,b,mat)
}
function cuirass(parent,mat,glow){
 const b=new Batch(),lit=new Batch()
 shell(b,[[-6,9,7],[-1,10,7],[5,10.8,7.5],[10,13.4,8.8],[16,17.7,10.8],[23,20.4,10.6],[27,18.4,8],[30,8.4,6.7],[37,5.9,5]],coal,36,12,.044,.89)
 for(let j=0;j<4;j++){
  const y=2+j*3.1,z=7+j*.744,w=9+j
  shell(b,[[y-.4,w-.9,z-.3],[y,w,z],[y+1.66,w+.16,z+.4],[y+2.67,w-1,z-.75]],j%2?iron:jade,28,7,.025)
  b.band(0,y+.16,0,w,.44,bronze,32)
 }
 // A broad nine-plate girdle with a second gilt rim.
 for(let i=0;i<16;i++){
  const a=i*TAU/16
  b.pivot(11.1*sin(a),0,8.9*cos(a),a)
  plate(b,[[-2.47,1.8,-.47],[2.47,1.8,-.47],[2.44,-1.52,-.39],[0,-2.68,.64],[-2.44,-1.52,-.39]],[0,0,1],i%2?bronze:iron,gold,.14,.52)
  b.ball(0,0,1.08,.56,.53,.37,gold,8,4)
  b.pivot()
 }
 for(const side of [-1,1]){
  const p=list=>mirrored(list,side)
  const arm=(outline,centre,k,ed=gold,v=.14)=>plate(b,p(outline),[side*centre[0],centre[1],centre[2]],k,ed,v,.62)
  for(let j=0;j<4;j++){
   const y=1.5+j*3.48,w=10.57+j*1.8,z=7.76+j*1.12
   arm([[.16,y+.78,z+.43],[w-.26,y+5.6,4.84],[w,y+1.17,4.3],[w*.71,y-1.81,z-.84],[2,y-3,z]],[w*.54,y+.95,z+.87],j%2?iron:jade,j%2?bronze:gold,.11)
   b.path(p([[1.4,y-2.22,z+.29],[w*.72,y-.78,z+.12],[w-.8,y+1.33,5]]),.167,bronze,6)
  }
  arm([[.15,21,11.42],[6.33,26.55,10.9],[16.1,27.4,8.1],[22.1,24,2.11],[19.6,17.46,5.11],[12.23,12.18,9.62],[6.27,10.1,10.5],[.08,15.22,12.08]],[11.78,19.33,13.95],iron,bronze,.19)
  arm([[1.81,21.31,12.63],[8.74,25.16,11.86],[18.27,26.49,7.65],[14.36,21.57,12.59],[9.23,18.29,14.01],[4.64,15.61,13.19]],[9.81,22.01,15.1],jade,gold,.14)
  b.path(p([[4.79,19.9,14.1],[9.8,23.5,14.6],[14.47,24.79,11.6],[12.19,22.1,14.64],[9.89,21,15.28],[9,21.7,15.3]]),.204,gold,7)
  for(let j=0;j<6;j++)b.ball(side*(6.5+j*1.93),13.1+j*.9,12.59-j*.52,.33,.33,.33,gilt,8,5)
  spine(b,p([[2.3,20.8,12.27,1.3],[8.3,26.8,9.11,1.64],[15.9,29.64,4.5,1],[21,32.9,.54,.053]]),bronze,12,14,.103,.87)
  for(let j=0;j<4;j++){
   const x=3.57+j*2.14
   spine(b,p([[x,27,1,2.8],[x*1.26,32,0,2.27],[x*1.5+2,36.7-j,-2,.18]]),iron,9,8,.095,.58)
  }
  // Fan-like skirt panels keep the stance open at the knees.
  for(let j=0;j<5;j++){
   const x=(1.2+j*2.85)*side
   b.pivot(x,-1,8.45-j*2.79,side*(.08+j*.47))
   const h=18-j*.71
   const left=j===0?-2.46:-3.48,right=j===0?2.46:3.48
   plate(b,[[left,.33,0],[right,.33,0],[right*1.61,-h+1,4],[side*1.57,-h-4,6.4],[left*1.62,-h,4.3]],[0,-8.8,4.27],j%2?wine:iron,bronze,.087,.54)
   for(let k=0;k<5;k++){
    const y=-2-k*2.86,w=2.45+k*.32,z=1.67+k*.85
    plate(b,[[-w,y,z-.68],[w,y,z-.68],[w*1.07,y-2,z-.08],[0,y-3.72,z+1],[-w*1.07,y-2,z-.08]],[0,y-1.24,z+1.18],k%2?iron:jade,k%2?bronze:edge,.12,.47)
   }
   b.pivot()
  }
 }
 // Long central red sash.
 plate(b,[[-5,-1,8],[5,-1,8],[4.8,-19,14],[.02,-26,14],[-4.8,-19,14]],[0,-12,15.2],wine,gold,.076,.77)
 for(const d of [-1,1])b.path(mirrored([[.04,-4,13.5],[2.5,-11,14.6],[1.8,-16,15],[.04,-19,15]],d),.2,gold)
 circle(b,0,-1,11.72,3.63,.4,gold,26)
 b.ball(0,-1,11.48,3.54,3.64,1.5,bronze,16,6)
 lit.ball(0,-1,12.89,1,1,.7,sun,6,4)
 finish(parent,b,mat);light(parent,lit)
 return seal(parent,mat,glow,0,17.42,13.16,4.61)
}

function greave(parent,d,mat,glow){
 const leg=group(parent,d*11.7,0,d>0?-2:3.3)
 const b=new Batch()
 shell(b,[[.5,5,8,2,2*d],[5,5.7,5.9,0,1.55*d],[9,4.8,4.5,0,1.35*d],[16,5.7,5.4,0,1.11*d],[21,5.2,5.2],[28,5.4,5.2],[39,7.87,6.63,-.41,-3*d],[47,7.88,6.18,-1.23,-5*d]],coal,24,6,.037,.77)
 shell(b,[[.08,6.6,9.17,3.2,2*d],[1.16,6.77,9.3,3.2,2*d],[3.7,6.43,8.11,3.27,2*d],[6.31,5.43,6.04,.93,2*d]],iron,24,6,.041,.69)
 for(let i=0;i<4;i++){
  const x=(i-1.5)*2.92+d*2
  spine(b,[[x,3.4,8,1.98,bronze],[x,2.6,11,1.6],[x+(i-1.5)*.51,.36,14.22-.28*i,.18]],edge,10,7,.102,.67)
 }
 for(let j=0;j<5;j++){
  const y=5.7+j*3.42,w=5.37+j*.38
  shell(b,[[y,w-.22,w-.4,0,d],[y+.5,w,w,0,d],[y+3.1,w+.51,w+.48,0,d],[y+3.36,w+.56,w+.53,0,d],[y+3.67,w-.67,w-1,0,d]],j%2?jade:iron,24,6,.064,.86)
  shell(b,[[y+.39,w+.12,w+.12,0,d],[y+.73,w+.21,w+.21,0,d]],bronze,24,6,.064,.86)
 }
 const p=list=>mirrored(list,d)
 plate(b,p([[-5.39,17.6,5.18],[1,25.63,7.2],[7.59,18.5,5.28],[4.84,7.21,5.66],[.77,3.22,7.68],[-3.53,7.37,5.88]]),[.86*d,14.9,9.11],iron,gold,.115,.66)
 for(let i=0;i<3;i++){
  const y=12+i*4.1
  spine(b,p([[5,y,-1,1.84],[8.4,y+.51,-1,1.4],[10.54,y+4.21,-1.02,.035]]),bronze,10,9)
 }
 for(let i=0;i<2;i++){
  const y=22.13+i*2.1
  shell(b,[[y,6.3,6.03],[y+.7,6.68,6.27],[y+1.26,6.45,6.21]],i?bronze:wine,22)
 }
 finish(leg,b,mat)
 return {leg,mark:seal(leg,mat,glow,d,14.38,8.6,2.93,1.21)}
}
function hand(parent,d,mat){
 const palm=group(parent,0,-15.3,0),b=new Batch(),fingers=[]
 shell(b,[[-8,3.1,1.6,.41],[-6.3,5.03,3.1,.31],[-2.4,4.61,3.23],[.33,3.79,3.08],[1.5,3.42,3.1]],coal,20,5,.06,.81)
 plate(b,[[-4,0,2.26],[4,0,2.26],[4.46,-4.17,2.44],[0,-6.81,3.46],[-4.46,-4.17,2.44]],[0,-3,4.23],iron,gold,.15,.48)
 for(let i=-1;i<=1;i++)b.rod([i*1.2,-1.5,3.3],[i*2.2,-5.6,3.38],.3,.14,bronze,6)
 finish(palm,b,mat)
 for(let i=0;i<5;i++){
  const thumb=i===4,x=thumb?-4.13*d:(i-1.5)*2.34
  const knuckle=group(palm,x,thumb?-2.88:-6,thumb?.82:.15)
  const bone=new Batch(),length=thumb?6.61:8.2-abs(i-1.5)*1.04
  spine(bone,[[0,1,.1,1.31],[0,-1.5,.2,1.39,bronze],[0,-2.05,.11,1.18],[0,-length*.68,-.44,1.07],[0,-length*.76,-.84,.81]],iron,10,10,.064)
  spine(bone,[[0,-length*.7,-.69,.92,bronze],[0,-length*.83,-1.52,.76],[0,-length,-3.6,.051]],ivory,10,6,.061,.74)
  bone.ball(0,-1.13,1.08,.8,.9,.47,gold,7,4)
  finish(knuckle,bone,mat)
  knuckle.rotation.z=thumb?-d*.73:(i-1.5)*.17
  fingers.push(knuckle)
 }
 return {palm,fingers}
}
function arm(parent,d,mat,glow){
 const shoulder=group(parent,d*19.1,23.73,0),elbow=group(shoulder,d*1.8,-16.74,-.5)
 const b=new Batch(),cuff=new Batch(),p=list=>mirrored(list,d)
 shell(b,[[-19.7,3.4,3,0,d*2],[-14,5.15,4.85,0,d*1.8],[-9,6.33,5.51,0,d*1.58],[-4,7.4,6.27],[3,6.68,6.56],[7,.68,.59]],coal,21,7,.054)
 for(let j=0;j<4;j++){
  const y=4.1-j*3.08,w=8.75-j*.68
  shell(b,[[y-3.65,w+1,w+.5,0,d],[y-3.4,w+.9,w+.57,0,d],[y-.23,w,w-.43,0,d],[y+1.74,w*.73,w*.67,0,d]],j%2?iron:jade,24,6,.047,.76)
  shell(b,[[y-3.91,w+.72,w+.42,0,d],[y-3.63,w+1.02,w+.59,0,d],[y-3.28,w+1.12,w+.71,0,d]],j%2?bronze:gold,24,6,.047,.76)
 }
 for(let i=0;i<5;i++){
  const offset=i*2.27-4.54,x=7-abs(i-2),y=11+5*(i%2)
  spine(b,p([[x*.32,2.24,offset,2.5,bronze],[x,4,offset,2.37],[x+4.57,8,offset,.96,gold],[x+7.86,y,offset+.8,.04]]),iron,12,16,.11,.91,true)
 }
 plate(b,p([[-6,4.37,4.48],[0,8.1,6.16],[10.43,5.48,3.67],[10,-1.35,4.17],[3.5,-7.67,6.57],[-4.3,-4.45,6.37]]),[3.21*d,1.65,10.11],iron,gold,.135,.7)
 for(let i=0;i<3;i++){
  const x=1.16+i*2.4
  b.path(p([[x-2.24,4.41,8.03],[x,1.81,9.83],[x-.41,-2.39,8.47],[x-1.21,-3.37,8.41]]),.24,gold)
 }
 shell(cuff,[[-17,3.73,3.79],[-14,4.5,4.35],[-9,5.6,5.31],[-4,6.56,6.67],[-1,6.17,6.2],[1,4.57,4.51]],iron,24,6,.052)
 for(let j=0;j<3;j++){
  const y=-15.81+j*5.81,w=4.49+j*.97
  shell(cuff,[[y,w-.27,w-.27],[y+.41,w+.21,w+.21],[y+1.41,w+.31,w+.31],[y+1.86,w-.04,w-.04]],j===1?wine:bronze,24,6,.052)
 }
 plate(cuff,p([[-5.19,-3.21,4.56],[1,3.67,6.74],[6.61,-2.64,4.49],[4.61,-11.23,3.97],[.07,-16.07,5.61],[-4.42,-11.9,4.04]]),[0,-7.5,7.66],jade,gold,.14,.74)
 for(let k=0;k<3;k++){
  const y=-11.4+k*4.22
  spine(cuff,p([[4.21,y,0,1.66],[7.91,y+.47,.1,1.23],[11+k,y+4.8,-.63,.043]]),bronze,9,8)
 }
 const mark=seal(elbow,mat,glow,0,-7.41,7.22,2.67,1.08)
 finish(shoulder,b,mat);finish(elbow,cuff,mat)
 const limb=hand(elbow,d,mat)
 return {d,shoulder,elbow,mark,...limb}
}

export function king(scene,glow){
 const root=group(scene),torso=group(root,0,46.8,0)
 const uniforms={time:{value:0},fury:{value:0},blink:{value:0},fall:{value:0}},mat=alloy(uniforms)
 const legs=[-1,1].map(d=>greave(root,d,mat,glow))
 const core=cuirass(torso,mat,glow),arms=[-1,1].map(d=>arm(torso,d,mat,glow))
 const head=mask(torso,mat,glow),wheel=sunwheel(torso,mat,glow)
 banners(torso,uniforms)
 const seals=[[legs[0].mark,legs[1].mark],[arms[1].mark,arms[0].mark],[core],[head.brow]]
 const targets=seals.map(()=>new T.Vector3()),handPoint=new T.Vector3()
 function step(g,t,still=false){
  const {hazard:h,phase,blink=0,fall=0}=g
  const a=still?0:t,wind=h?smooth(h.age/h.wind):0
  const smash=h?1-smooth((h.age-h.wind)/.8):0
  const sweep=wind*smash
  const attack=h?h.kind:'',high=attack==='flare'||attack==='beam'
  const recoil=g.stagger?sin(PI*clamp(g.stagger/1.26)):0
  const sink=smooth(fall/2.44)
  uniforms.time.value=a;uniforms.fury.value=phase;uniforms.blink.value=blink;uniforms.fall.value=sink
  root.rotation.y=g.yaw||0
  root.position.y=-86*sink*sink
  torso.position.y=46.8+.53*sin(a*1.54)-1.7*recoil-7*sink
  torso.rotation.set(.036*sin(a*1.2)-.126*recoil+.045*sweep+sink*.53,.047*sin(.63*a)+sweep*(high?0:.13),-.018*sin(a*.84)+sink*.26)
  head.root.rotation.set(.32*clamp((86-g.y)/83)-.14*recoil-.18*wind*smash+.041*sin(a*1.7),.047*sin(a*.84),.038*sin(.92*a))
  head.jaw.rotation.x=.074+.044*sin(a*2.1)+.42*sweep+.22*recoil
  wheel.rotation.z=-a*(.037+.013*phase)
  for(const e of head.eyes){
   e.shine.material.opacity=1.54+.37*sin(5.6*a)+sweep
   e.ray.scale.x=16+15*sweep
  }
  for(const {shoulder,elbow,palm,fingers,d} of arms){
   const raise=(d===1||attack==='flare'||attack==='storm'?sweep:0)
   const thrust=h?wind*smooth((h.age-h.wind+.16)/.24)*smash:0
   shoulder.rotation.set(-.03-.114*sin(a*.84+d)-.84*raise-.25*thrust+.4*recoil,-d*.16,d*(.355+.061*sin(a*.88+d)+.39*raise+.12*recoil))
   elbow.rotation.set(-.42-.16*cos(a*.91+d)-.72*raise+.31*thrust,0,-d*(.46+.13*sin(a*.76+d)+.35*raise))
   palm.rotation.set(-.064-.087*sin(a*1.26)+raise*.64,.13*d,d*.21)
   for(const [j,m] of fingers.entries())m.rotation.x=.31+.21*sin(a*1.74+d+j*.59)+raise*.71
  }
  for(const [i,list] of seals.entries())for(const q of list){
   const broken=g.armour?.[i]<=0
   q.armour.visible=!broken
   q.flare.material.opacity=(broken?1.17:.56)+.19*sin(a*3.4+i)+(g.target===i?blink*.69:0)
  }
  root.updateMatrixWorld(true)
  for(const [i,q] of seals.entries())targets[i].copy(q[0].point).applyMatrix4(q[0].joint.matrixWorld)
  handPoint.set(0,-4,3).applyMatrix4(arms[1].palm.matrixWorld)
 }
 return {root,targets,handPoint,step}
}
