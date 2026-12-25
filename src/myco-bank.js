import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,random} from './atlas.js'
import {botanical,crystal,rock} from './myco-paint.js'
import {flow,floor} from './myco-design.js'

const {PI,sin,cos,hypot,max,min,pow,abs}=Math

// A small baked visibility field anchors each clutch to the uneven floor.
export function contact(lite){
 const canvas=document.createElement('canvas'),w=canvas.width=canvas.height=lite?512:1024
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,w,w)
 const stamp=document.createElement('canvas')
 stamp.width=stamp.height=128
 const c=stamp.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#000e');g.addColorStop(.26,'#000b');g.addColorStop(.6,'#0004');g.addColorStop(1,'#0000')
 c.fillStyle=g;c.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(canvas)
 map.flipY=false
 return {map,spot(x,z,r,opacity=.76){
  const k=w/120
  if(hypot(x,z)>57)return
  ctx.globalAlpha=opacity
  ctx.drawImage(stamp,w*.5+(x-r)*k,w*.5+(z-r)*k,2*r*k,2*r*k)
 }}
}

export function bank(scene,paint,maps,lite,glow,stamp){
 const stone=new Batch(),green=new Batch(),fern=new Batch(),crystals=new Batch()
 const rand=random(7145),meta=[]
 const bright=[0x38f9de,0xa97ded,0x7bacff,0x7df4f9,0xf9ad72]
 function geode(x,z,hue,h,theta,lean){
  const y=floor(x,z)-.11,r=h*(.115+.07*rand()),k=bright[hue]
  const ring=(u,w,i)=>[x+lean*h*u*sin(theta)+w*r*sin(i*PI/3), y+h*u,z+lean*h*u*cos(theta)+w*r*cos(i*PI/3)]
  for(let j=0;j<6;j++){
   const a=ring(0,1,j),b=ring(0,1,j+1),c=ring(.77,.84,j+1),d=ring(.77,.84,j),peak=ring(1,0,j)
   crystals.tile(a,b,c,d,k,undefined,.56+rand()*.48)
   crystals.tile(d,c,peak,peak,k)
   for(const f of [0,0,.77,.77,.77,.77,1,1])meta.push(f,0,0)
  }
 }
 function gems(x,z,s,hue){
  for(let i=0;i<7;i++){
   const angle=i*TAU/7,q=rand()*.53*s
   geode(x+sin(angle)*q,z+cos(angle)*q,hue,(i?(.51+.42*rand()):1.23)*s,angle,i?.25+rand()*.51:.087)
  }
  stamp.spot(x,z,s*1.03)
  maps.obstacles.push({x,z,r:s*.49,top:floor(x,z)+s*1.23-.11})
  glow(x,floor(x,z)+s*.86,z,2.25*s,bright[hue],.62)
 }
 gems(-3.56,9.31,1.38,0)
 gems(4.77,8.28,1.14,1)
 gems(1.41,-1.12,1.51,3)
 gems(-9.07,-4.65,2.4,2)
 gems(14.33,4.25,2.21,0)
 for(let i=0;i<(lite?13:24);i++){
  const a=i*2.417,d=14+rand()*34
  const x=sin(a)*d,z=cos(a)*d
  if(floor(x,z)<.12||maps.fungi.some(f=>hypot(f.bx-x,f.bz-z)<f.r*.43))continue
  gems(x,z,1.35+rand()*2.82,i%4)
 }
 const crystalMesh=crystals.mesh(paint(crystal),false,false)
 crystalMesh.geometry.setAttribute('meta',new T.Float32BufferAttribute(meta,3))
 scene.add(crystalMesh)

 function mossRock(x,z,r){
  const y=floor(x,z)
  const y0=y-r*.41
  stone.ball(x,y0,z,r*rnd(.72,1.34),r*rnd(.65,1.38),r,0x71858c,6,3)
  stamp.spot(x,z,r*1.36,.74)
 }
 const rnd=(a,b)=>a+rand()*(b-a)
 for(let j=0;j<(lite?165:370);j++){
  const a=rand()*TAU,d=rand()*43
  const x=cos(a)*d,z=sin(a)*d
  const s=rand()**2
  if((s>.6&&d<13)||hypot(x,z-15)<2.2||hypot(x+12,z-4)<2)continue
  mossRock(x,z,.18+.98*s)
 }
 for(let i=0;i<60;i++){
  const z=-13+rand()*30,x=flow(z)+(rand()>.5?1:-1)*(2.+rand()*.52)
  if(floor(x,z)<-.13)continue
  mossRock(x,z,.085+rand()*.32)
 }
 for(let j=0;j<66;j++){
  const a=j/66*TAU,d=56+rand()*4
  mossRock(cos(a)*d,sin(a)*d,2+rand()*5)
 }
 scene.add(stone.mesh(paint(rock),false,false))

 // Clumps of striped, arching fronds. Shade varies along the same stem.
 function plant(x,z,size,i){
  const y=floor(x,z)-.073
  if(y<-.15||hypot(x,z-15)<1.4||hypot(x+12,z-4)<1.5)return
  const c=[0x40b285,0x279599,0x5bb3ae,0x718d59,0x428fa5][i%5]
  const m=lite?7:9
  for(let j=0;j<m;j++){
   const a=j*2.4+rand()*.21,dx=cos(a),dz=sin(a)
   const l=(.32+.68*j/m)*size
   const h=(1.-.61*j/m)*size*rnd(.7,1.25)
   const o=size*rnd(.069,.145)
   function at(u,t){
    const q=u*l,R=o*t*(sin(PI*u)*.95+.24)*(u===1?.05:1)
    return [x+dx*q-dz*R,y+h*(sin(2.3*u)+u*.3)-u*.11*l,z+dz*q+dx*R]
   }
   const n=lite?2:3
   for(let q=0;q<n;q++){
    const s=q/n,v=(q+1)/n
    fern.tile(at(s,-1),at(s,1),at(v,1),at(v,-1),c,[0,s,1,v],.3+v*.82)
   }
  }
  stamp.spot(x,z,size*.83,.58)
 }
 for(let j=0;j<(lite?92:184);j++){
  const f=maps.fungi[j%maps.fungi.length],a=rand()*TAU,d=(.27+rand()*.46)*f.r
  plant(f.bx+d*sin(a),f.bz+d*cos(a),.54+rand()*2,j)
 }
 for(let j=0;j<83;j++){
  const a=j*2.4,d=rand()*19
  plant(sin(a)*d,cos(a)*d,.42+rand()*.89,j)
 }
 for(const [x,z,s] of [[2.8,9.45,1.12],[3.34,9.2,1.25],[3.82,9.86,.94],[-4,11,.83],[-3.7,6,.77],[-2.92,12.54,.96],[5,12,1.12],[5.7,12,1.34]])plant(x,z,s,1)
 const bend=`
  float wind=.045*U.y*U.y*sin(P.x*1.54+P.z*1.12+t*1.64);
  P.x+=wind;P.z+=wind*.64;
 `
 const blade=botanical+`
  float shaft=1.-smoothstep(.016,.05,abs(U.x-.5));
  col+=.18*vec3(.62,1.,.69)*shaft;
  col+=.065*vec3(.47,.89,.7)*sin(84.*U.y-9.*abs(U.x-.5));
  col+=night*C*power(U.y,8.)*.47;
 `
 scene.add(fern.mesh(paint(blade,{vert:bend}),false,false))

 // Fine grasses are individual triangles, all submitted in one draw.
 for(let j=0;j<(lite?2050:4570);j++){
  const a=j*2.423+rand(),d=rand()**.73*54,X=sin(a)*d,Z=cos(a)*d
  if(hypot(X,Z-15)<1.67||floor(X,Z)<-.02)continue
  const c=[0x418956,0x5e9381,0x48b19e,0x689f74,0x719248][j%5]
  const base=(rand()**2*.55+.16)*(d<30?1:1.53)
  for(let i=0;i<7;i++){
   const x=X+rand()*1.16-.58,z=Z+rand()*1.16-.58,y=floor(x,z)-.067
   const ang=i*2.54,dx=sin(ang),dz=cos(ang),h=base*rnd(.48,1.2),w=h*.098
   if(y<-.12)continue
   const p=green.dot(x-dz*w,y,z+dx*w,c,0,0,.18)
   green.dot(x+dz*w,y,z-dx*w,c,1,0,.31)
   green.dot(x+dx*.29*h,y+h,z+dz*.29*h,c,.51,1,1.41)
   green.ix.push(p,p+1,p+2)
  }
 }
 scene.add(green.mesh(paint(botanical,{vert:bend}),false,false))
}

