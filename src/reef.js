import * as T from 'three'
import {Batch,rail,gold,ink,ruby} from './craft.js'
import {random,TAU,clamp} from './atlas.js'
import {mapTexture} from './land.js'
const {sin,cos,hypot}=Math
// Performance budget here is shared with the main academy, which stays resident.
export function reefs(scene,env,im){
 let b=new Batch(),a=new Batch(),r=random(8754),coasts=[]
 for(const [X,Z,radius,Y] of [[0,-40,7.51,.98],[-19,-24,8.6,.87],[19,-24,8.6,.87],[-13,-16,2.56,.44],[13,-16,2.56,.44],[-8,-10,.88,.32],[8,-10,.88,.32]]){
  const n=Math.max(12,Math.ceil(radius*8))
  b.pivot(X,0,Z);a.pivot(X,0,Z)
  coasts.push([X,Z,radius])
  for(let i=0;i<n;i++){
   let t=i*TAU/n,l=radius*(1+.06*sin(9*t)+.055*r()),x=l*cos(t),z=l*sin(t)
   let w=radius<1?.4:.57+r()*.62,h=w*(.61+r()*.83)
   const c=[0x6f7976,0x405958,0x67716e,0x8d9080][i%4]
   b.ball(x,-.17,z,w,h,w*.97,c,7,5)
   if(radius<1)continue
   if(r()<.64){
    b.ball(x,h*.66-.18,z,w*.82,h*.29,w*.83,i%3?0x68854c:0x749855,7,3)
    let d=r()>.45?.5:0
    for(let m=0;m<4;m++){
     const H=r()*.56+.22,L=H*.83,t=m*TAU/4+.46
     const p=(s,u)=>[x+s*L*cos(t),h*.75-.15+u*H,z+s*L*sin(t)]
     a.tile(p(-1,0),p(1,0),p(1,1),p(-1,1),0xe3f2b3,[d+.022,.518,d+.477,.979])
    }
   }
   if(r()<.24){
    let H=.31+r()*.44
    for(let j=0;j<8;j++)b.rod([x,h*.49,z],[x+cos(j)*.28,h*.62+H*(r()*.49+.56),z+sin(j)*.26],.074,.004,j%2?0x9aa347:0xb5b655,4)
   }
  }
  if(X===0){
   b.cub(0,.989,0,13.86,.44,4.8,0x4a4740)
   b.cub(0,1.31,0,14.03,.24,4.93,0xae9e85)
   for(let j=0;j<9;j++)b.cub(0,1.26-j*.136,2.38+j*.64,5.23+j*.16,.18,.628,j%2?0xa9aca6:0x96988f)
   for(let s of [-1,1]){
    rail(b,s*2.8,2.5,s*6.85,2.5,1.39)
    for(let j of [0,3,6,9]){
     let x=s*(2.72+j*.08),y=1.2-j*.136,z=2.38+j*.64
     b.pole(x,y,z,1.42,.134,ruby,.084,7)
     b.ball(x,y+1.46,z,.139,.159,.13,gold,7,5)
    }
    b.rod([2.72*s,2.41,2.38],[3.44*s,1.15,8.14],.084,.084,ruby)
   }
  }
  if(Math.abs(X)===8){
   b.pole(0,0,0,.4,.72,ink,.58,8)
   b.pole(0,.36,0,.07,.57,gold,.54,8)
   b.pole(0,.42,0,.36,.54,0x435159,.315,8)
   for(let j of [1.1,1.48,3.71,5.4,7.9])b.pole(0,j,0,.096,.17,gold,.17,8)
  }
 }
 const cols=349,rows=371,tidal=new Uint8Array(cols*rows)
 for(let j=83;j<232;j++)for(let i=100;i<251;i++){
  let x=(i-174)*.56,z=(j-196)*.56,v=0
  for(const [u,y,rad] of coasts){
   let d=hypot(u-x,y-z)
   v=Math.max(v,clamp(.61-(d-rad-.6)*.181))
  }
  tidal[j*cols+i]=Math.round(255*v)
 }
 const shore=new T.DataTexture(tidal,cols,rows,T.RedFormat,T.UnsignedByteType)
 shore.magFilter=shore.minFilter=T.LinearFilter;shore.needsUpdate=true
 env.water.material.uniforms.shore.value=shore;env.water.userData.extraMaps=[shore]
 scene.add(b.mesh(undefined,false,false),a.mesh(new T.MeshLambertMaterial({map:mapTexture(im.bough,false),side:T.DoubleSide,vertexColors:true,alphaTest:.44}),false,false))
 // Broken, translucent bands of reflected light below the two posts.
 const refl=new Batch(),flags=[]
 for(let s of [-1,1]){
  const b=new Batch()
  b.pole(8*s,7.9,-10,2.26,.073,0x60352b,.05,9)
  b.ball(8*s,10.16,-10,.113,.19,.113,gold,8,5)
  scene.add(b.mesh(undefined,false,false))
  for(let j=0;j<55;j++){
   let y=j*.048,h=.021+r()*.023,c=j%3?0x5d1b19:0x602a1c
   refl.cub(s*(8-.289*y)+(r()-.5)*.27,.019,-10+y,.391*(1.2-y*.21),.009,h,c)
  }
  for(let band=0;band<3;band++){
   const geo=new T.PlaneGeometry(1,1,20,1),mat=new T.MeshLambertMaterial({color:band===1?0xb53113:0xffd184,side:T.DoubleSide})
   const flag=new T.Mesh(geo,mat)
   flag.frustumCulled=false
   scene.add(flag);flags.push({s,band,geo})
  }
 }
 const streak=refl.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.34,depthWrite:false}),false,false);scene.add(streak)
 return (t,wind)=>{
  const amount=clamp(Math.abs(wind)/16),dir=Math.sign(wind)
  for(let {s,band,geo} of flags){
   let a=geo.attributes.position
   for(let i=0;i<a.count;i++){
    let u=(i%21)/20,v=[0,.092,.908,1][band+Math.floor(i/21)]
    const curl=Math.sin(12*u-t*(3.65+amount*4.23)+s)*u
    const dx=(wind?dir:s)*(wind?1.29+1.81*amount:.52)*u,dy=(wind?.63-.47*amount:1.31)*u
    const x=s*8+dx+.043*curl,y=9.938-dy-.54*v+.15*curl,z=-10+.12+.22*Math.sin(9*u-t*3.9)*u
    a.setXYZ(i,x,y,z)
   }
   a.needsUpdate=true;geo.computeVertexNormals()
  }
  streak.position.x=.051*sin(t*2.6)
  streak.material.opacity=.306+.057*cos(t*3.39)
 }
}
