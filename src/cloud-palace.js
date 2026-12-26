import * as T from 'three'
import {Batch,roof,lantern,decal} from './craft.js'
import {random,clamp,smooth,TAU} from './atlas.js'
import {court,terraces,unlocked} from './cloud-map.js'
import {box} from './solid.js'
const {sin,cos,abs,hypot,PI}=Math
const gold=0xf3bd5b,jade=0x296969,teal=0x155060,cinnabar=0x963122,ivory=0xfff3d9,stone=0xe1d9c4,bronze=0x89582f

function mist(root,seed){
 // Two different scales of shaded billows keep a broken rim on the horizon.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256
 const g=canvas.getContext('2d')
 for(let k=0;k<330;k++){
  const r=seed()*29+12,x=52+408*seed(),y=83+seed()*84+88*Math.pow((x-260)/265,2)
  const u=256-y,v=clamp((x-62)/80)*clamp((452-x)/90)
  const c=g.createRadialGradient(x-r*.28,u-r*.4,2,x,u,r)
  const a=String((.63*v).toFixed(2))
  c.addColorStop(0,'rgba(255,255,255,'+a+')');c.addColorStop(.59,'rgba(238,245,253,'+a+')')
  c.addColorStop(1,'rgba(142,169,199,0)')
  g.fillStyle=c;g.fillRect(x-r,u-r,2*r,2*r)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const group=new T.Group(),planes=[]
 root.add(group)
 // Put the cloud bank *under* the terraces. A large facing sprite near
 // the lens used to cover both the horizon and the moon while taking off.
 const cloudMaterial=()=>{
  const mat=new T.SpriteMaterial({map,transparent:true,depthWrite:false})
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying float cloudFade;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    cloudFade=smoothstep(10.,42.,length(modelViewMatrix[3].xyz));`)
   shader.fragmentShader='varying float cloudFade;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`diffuseColor.a*=cloudFade;
    #include <alphatest_fragment>`)
  }
  return mat
 }
 const materials=[0,1,2].map(cloudMaterial)
 // Small, anchored wisps cradle the island. Their angular size shrinks
 // with distance instead of blanketing the player's entire flight line.
 const skirts=cloudMaterial()
 for(let i=0;i<11;i++){
  const a=i*TAU/11,s=new T.Sprite(skirts)
  s.position.set(cos(a)*27,-8.3+sin(a*4)*2.1,sin(a)*29-3)
  s.scale.set(42+11*cos(a*3),12+4*sin(a*2),1)
  group.add(s)
 }
 for(let i=0;i<126;i++){
  const a=i*2.399,d=i<32?25+seed()*32:38+Math.sqrt(seed())*78
  const l=i%3,s=new T.Sprite(materials[l]),w=(d>65?50:22)+seed()*48
  s.scale.set(w,w*(.26+seed()*.17),1)
  s.position.set(d*cos(a),-9+seed()*4-(d<40?1.7:0)-l*1.35+(d>65?3:0),d*sin(a))
  if(i>=32&&i%3!==0)continue
  s.position.y-=2.4+Math.max(0,d-52)*.089
  s.scale.multiplyScalar(d>65?.61:.81)
  s.userData.center=s.position.x;group.add(s);planes.push(s)
 }
 // A second, cooler bank fades the seam between the sky and the water.
 const band=cloudMaterial()
 for(let i=0;i<32;i++){
  const a=i*2.4,d=125+seed()*39,s=new T.Sprite(band)
  s.position.set(d*cos(a),-1+seed()*8,d*sin(a))
  s.scale.set(69+seed()*56,14+seed()*8,1)
  if(i%3!==0)continue
  s.position.y-=18
  group.add(s)
 }
 const sun=new T.Color(0xfff5de),moon=new T.Color(0x6e88c0)
 return (t,night,alt,distance)=>{
  group.visible=alt>18
  if(!group.visible)return
  band.color.copy(sun).lerp(moon,night)
  const vicinity=smooth((218-distance)/104)
  band.opacity=.26*smooth((alt-34)/32)*vicinity
  skirts.color.copy(sun).lerp(moon,night)
  skirts.opacity=.79*smooth((alt-18)/31)*smooth((218-distance)/21)
  for(let i=0;i<3;i++){
   const mat=materials[i];mat.color.copy(sun).lerp(moon,night).multiplyScalar(1.35-.22*i);mat.opacity=smooth((alt-18)/32)*(.63-i*.09)*vicinity
  }
  for(const s of planes)s.position.x=s.userData.center+2.8*sin(t*.088+s.position.z)
 }
}

// An optical projection of the working armillary. Its constellation
// follows the outer limb without turning the solid temple behind it.
function meridian(parent,halo){
 const ring=new T.Group(),face=new Batch()
 const at=(a,r)=>[r*sin(a),r*cos(a),0]
 for(const [r,w,color] of [[16.3,.055,0xffd783],[15.62,.18,0xffbb58],[15.22,.052,0xfff5d7],[13.8,.086,0xffcf79]]){
  for(let i=0;i<192;i++){
   const a=i*TAU/192,b=(i+1)*TAU/192
   face.tile(at(a,r),at(a,r+w),at(b,r+w),at(b,r),color)
   if(r===15.62){
    const l=i%16===0?1.7:i%4===0?.93:.36
    face.rod(at(a,r),at(a,r-l),i%4?.025:.069,.018,i%4?0xffe5a0:0xf7b85e,4,false)
   }
  }
 }
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false})
 const ray=new T.SpriteMaterial({map:halo,color:0xffc963,depthWrite:false,blending:T.AdditiveBlending,transparent:true})
 for(let i=0;i<12;i++){
  const a=i*TAU/12,[x,y]=at(a,15.71),scale=i%3?.5:1
  for(const side of [-1,1]){
   const tip=at(a+side*.045*scale,15.71)
   for(const R of [15.7-1.5*scale,15.7+2*scale])face.rod(tip,at(a,R),.068,.027,0xffcc6e,5,false)
  }
  face.ball(x,y,0,.29*scale,.29*scale,.29*scale,0xfff7dc,9,6)
  const light=new T.Sprite(ray);light.position.set(x,y,.12);light.scale.setScalar(scale*6);ring.add(light)
 }
 ring.add(face.mesh(mat,false,false));ring.position.set(0,11.9,-17.6);parent.add(ring)
 return (t,night)=>{ring.rotation.z=t*.014;mat.opacity=.88+.12*night;ray.opacity=.81+.16*sin(t*.9)}
}
export function cloudPalace(scene,bough,state,halo){
 const root=new T.Group()
 root.position.set(court.x,court.y,court.z);scene.add(root)
 const far=new Batch(),b=new Batch(),glint=new Batch(),flooring=new Batch(),leaves=new Batch(),seed=random(776),bounds=[]
 const stop=(x,z,w,d,base,cap)=>bounds.push(box(court.x+x,court.z+z,w,d,court.y+base,court.y+cap))
 const solid=(x,z,r,base,cap)=>bounds.push({x:court.x+x,z:court.z+z,r,low:court.y+base,h:court.y+cap})
 // Silhouette and lamp slits for the distant palace. Each roof uses
 // two strips per face and shares the masonry draw call.
 function skyline(x,y,z,w,d,h,tint){
  for(let j=0;j<4;j++){
   const a=j*PI*.5,co=cos(a),si=sin(a),W=j%2?d:w,D=j%2?w:d
   const edge=(t,v,lift=0)=>{
    const u=W*t*(1.-v*.65),b=D*(1.-v*.65)
    return [x+co*u+si*b,y+h*(v+.29*t*t*(1.-v))+lift,z+co*b-si*u]
   }
   for(let i=-2;i<2;i++){
    const u=i*.5,v=u+.5
    far.tile(edge(u,0),edge(v,0),edge(v,1),edge(u,1),tint)
    far.tile(edge(u,0,-.145),edge(v,0,-.145),edge(v,0),edge(u,0),gold)
   }
  }
  far.cub(x,y+h,z,w*.72,.092,d*.72,gold)
 }
 const star=new T.Group(),water=new T.Group()
 const mesh=(g)=>{root.add(g);return g}
 function tower(x,z,y,w,n,k=1){
  b.pivot(x,y,z);glint.pivot(x,y,z)
  let r=w,h=0
  for(let i=0;i<n;i++){
   const H=(i?2.59:3.65)*k
   far.cub(x,y+h+H*.5,z,1.57*r,H,1.57*r,0x783929)
   for(let side=0;side<4;side++){
    const a=side*PI/2,co=cos(a),si=sin(a)
    for(let j=-1;j<=1;j++){
     const u=j*r*.46,b=r*.796
     far.cub(x+co*u+si*b,y+h+H*.54,z+co*b-si*u,r*.29,H*.56,.051,0xffcc7a,a)
    }
   }
   skyline(x,y+h+H,z,r*1.24,r*1.24,i===n-1?r*.91:r*.42,i%2?teal:jade)
   b.cub(0,h+H*.47,0,r*1.53,H,r*1.53,0x683328)
   for(let j=0;j<4;j++)for(let u=-1;u<=1;u++){
    const a=j*PI/2,co=cos(a),si=sin(a)
    const X=u*r*.47*co+si*r*.783,Z=co*r*.783-u*r*.47*si
    glint.cub(X,h+H*.52,Z,r*.37,H*.59,.085,0xffca76,a)
    for(let m of [-1,0,1])b.cub(X+co*m*.09*r,h+H*.54,Z-si*m*.09*r,.039,H*.7,.143,teal,a)
   }
   for(const q of [-1,1])for(const s of [-1,1])b.pole(q*r*.83,h,s*r*.83,H,.154*k,cinnabar,.116*k,7)
   b.cub(0,h+H-.18,0,r*1.95,.33,r*1.95,teal)
   b.cub(0,h+H-.06,0,r*2.03,.085,r*2.03,gold)
   roof(b,h+H,r*1.19,r*1.19,r*(i===n-1?.91:.57),i%2?teal:jade,.33)
   h+=H+(i===n-1?r*.91:.7*k);r*=.88
  }
  far.pole(x,y+h-.05,z,2.4*k,.26,bronze,.013,6)
  b.pole(0,h-.05,0,2.4*k,.23,bronze,.013,9)
  for(let j=0;j<4;j++)glint.ball(0,h+.47*j*k,0,(.48-j*.1)*k,.19*k,(.48-j*.1)*k,gold,9,5)
  stop(x,z,w*.91,w*.91,y-.5,y+h+1.88)
  b.pivot();glint.pivot()
 }
 function post(x,y,z,H,r=.25){
  b.pole(x,y,z,H,r,cinnabar,r*.88,14)
  for(let [h,L,R,c] of [[0,.29,1.63,teal],[.27,.14,1.42,gold],[.42,.11,1.26,bronze],[H-.81,.15,1.28,gold],[H-.52,.27,1.35,jade]])b.pole(x,y+h,z,L,r*R,c,r*R,12)
  for(let i=0;i<3;i++){
   const w=.69+i*.44
   b.cub(x,y+H-.27+i*.15,z,w,.168,.55,i===1?gold:teal)
   b.cub(x,y+H-.22+i*.15,z,.55,.168,w,i===1?ivory:cinnabar)
  }
  solid(x,z,r+.4,y-.55,y+H)
 }
 function gallery(x,z,Y,w,d,h,main){
  for(const s of [-1,1]){
   for(const j of [-1,1]){
    post(x+w*j,Y,z+d*s,h,main?.324:.228)
    lantern(b,x+(w-.75)*j,Y+h-1.08,z+d*s,.84)
    if(main)post(x+4.07*j,Y,z+d*s,h,.28)
   }
   for(let i=0;i<4;i++)b.cub(x,Y+h+.11+i*.144,z+s*d,2*w+.84,.145,.53,[gold,teal,cinnabar,gold][i])
   b.cub(x+w*s,Y+h+.18,z,.48,.51,2*d,teal)
   if(main){
    post(x+w*s,Y,z,h,.32)
    for(let i=-6;i<=6;i++){
     b.cub(x+i*1.29,Y+h+.39,z+d*s,.23,.75,.74,teal)
     b.cub(x+i*1.29,Y+h+.67,z+d*s,.93,.14,.85,ivory)
    }
   }
  }
  b.pivot(x,Y,z);roof(b,h+.8,w+1.93,d+1.68,main?4.7:2.84,main?0x1e6674:0x378079,main?.81:.71)
  if(main){
   b.cub(0,h+2.54,0,14.15,2.84,7.3,cinnabar)
   for(let j=-6;j<=6;j++){
    b.cub(j,h+3.38,3.68,.8,1.19,.11,0xffdd9a)
    for(let i=-1;i<=1;i++)b.cub(j+i*.22,h+3.39,3.75,.041,1.24,.059,teal)
   }
   roof(b,h+4.27,8.45,4.92,4.16,0x295b64,.75)
   for(let j of [-1,1])for(let u of [-1,1]){
    let P=[10.47*j,h+2.1,6.93*u]
    for(let i=1;i<=8;i++){
     const Q=[j*(10.47+i*.12),h+2.1+i*i*.025,u*(6.93+i*.069)]
     b.rod(P,Q,.17-i*.013,.157-i*.013,gold,7);P=Q
    }
   }
   const plate=decal('觀 星 閣',3.52,1.05,{color:'#ffe497'})
   b.cub(0,h-.36,d+.24,4.2,1.53,.16,gold);b.cub(0,h-.36,d+.36,4,1.36,.16,0x093c46)
   plate.position.set(x,Y+h-.36,z+d+.47);root.add(plate)
  }
  b.pivot()
  stop(x,z,w+1.49,d+1.24,Y+h-.48,Y+h+(main?8.7:3.45))
 }
 for(const [x,z,y,w,d,depth] of terraces){
  const slab=y-.06
  b.cub(x,slab-depth*.5,z,w*2,depth,d*2,0xcac6ae)
  for(const [h,e,c] of [[.2,.07,gold],[.33,.22,jade],[.68,.04,bronze]])b.cub(x,y-h,z,2*(w+e),.095,2*(d+e),c)
  b.cub(x,y-.79*depth,z,w*1.87,depth*.73,d*1.86,0x557681)
  far.cub(x,y-depth*.5,z,2*w,depth,2*d,0x839ba1)
  far.cub(x,y-.25,z,2*w+.24,.38,2*d+.24,jade)
  far.cub(x,y-.033,z,2*w+.32,.116,2*d+.32,gold)
  if(depth>2.2){
   const S=Math.min(w,d),length=S*1.65
   b.pole(x,y-depth-length,z,length,.59,0x526e77,S*1.06,11)
   far.pole(x,y-depth-length,z,length,.59,0x526e77,S*1.06,9)
   solid(x,z,S*.75,y-depth-length,y-depth)
   for(let k=0;k<11;k++){
    const t=k*2.4,X=x+.56*w*cos(t),Z=z+.55*d*sin(t),L=length*(.36+.51*(.5+.5*sin(k*98)))
    b.pole(X,y-depth-L,Z,L+.36,.021,k%2?0x627d79:0x819294,S*.389,6)
    b.pole(X,y-depth-L-.54,Z,.66,.01,gold,.195,6)
    far.pole(X,y-depth-L,Z,L+.56,.038,k%2?0x576e76:0x849894,S*.435,6)
    solid(X,Z,S*.235,y-depth-L-.42,y-depth)
   }
   for(let k=0;k<3;k++)b.cub(x,y-depth*(1-.17*k),z,w*(1.9+.056*k),k===1?.23:.105,d*(1.9+.056*k),k===1?jade:gold)
  }
  const X=x-w,Z=z-d
  flooring.tile([X,y,Z],[X,y,z+d],[x+w,y,z+d],[x+w,y,Z],0xfff4d5,[0,0,d*.73,w*.73],1.54)
  for(const s of [-1,1])for(let j=0;j<=1;j++)b.cub(x+s*(w-.15-j*.109),y+.015,z,.044,.026,2*d,j?jade:gold)
  stop(x,z,w,d,y-depth*1.16,y-.39)
 }
 function fence(x,z,a,c,h){
  const l=hypot(a-x,c-z),N=Math.ceil(l/1.93)
  const at=(t,v)=>[x+(a-x)*t,h+v,z+(c-z)*t]
  for(let i=0;i<=N;i++){
   const [X,Y,Z]=at(i/N,0)
   b.cub(X,Y+.54,Z,.224,1.16,.224,ivory);b.cub(X,Y+.91,Z,.29,.105,.29,gold)
   b.ball(X,Y+1.18,Z,.157,.2,.157,gold,6,4)
   if(i<N)for(const H of [.22,.67,.94])b.rod(at(i/N,H),at((i+1)/N,H),H===.22?.097:.069,H===.22?.097:.069,H===.67?gold:ivory,6)
  }
  stop((x+a)/2,(z+c)/2,abs(x-a)*.5+.081,abs(z-c)*.5+.081,h-.16,h+1.13)
 }
 for(let j=0;j<16;j++){
  const h=(j+1)*3/16,z=8.5-(j+.5)*3.5/16
  b.cub(0,h*.5,z,11,h,.227,stone)
  b.cub(0,h-.022,z+.11,10.96,.042,.035,gold)
  for(let d of [-1,1])b.cub(d*1.55,h+.01,z,.077,.022,.226,teal)
 }
 for(const d of [-1,1]){
  fence(d*3.53,13.62,d*3.53,22.77,0);fence(d*3,-23,d*3,-13,3)
  fence(d*7,22.85,d*7,35.13,0)
  fence(d*5.62,8.61,d*12.78,8.61,0)
  fence(d*4,13.55,d*12.78,13.55,0)
  for(const s of [-1,1])fence(d*13,s*2.27,d*23.56,s*2.27,3)
  for(let j=0;j<3;j++){
   post(3.45*d,0,14.3+j*3.87,4.21,.186)
   lantern(b,3.11*d,3.29,14.21+j*3.87,.66)
  }
  b.cub(3.45*d,4.3,18.2,.38,.38,10.46,teal)
  b.cub(3.45*d,4.53,18.2,.42,.084,10.64,gold)
  tower(20*d,13,0,3.25,3,.91)
  gallery(30*d,0,3,3.66,3.38,4.62,false)
  tower(27*d,-23,1.5,4.65,5,1.04)
  tower(14*d,-35,-2,3.96,4,1)
  for(const [x,z] of [[27*d,-23],[14*d,-35]]){
   b.pole(x,-19,z,20,2.3,0x566975,6.6,12)
   b.pole(x,.7,z,.88,6.8,ivory,6.8,12)
   solid(x,z,6.84,-19,1.57)
  }
 }
 stop(0,0,5.5,0.2,-1,-.63)
 gallery(0,-5,3,8.52,5.22,6.18,true)
 tower(0,-32,3,4.18,5,1.17)
 // The first threshold frames the central observatory.
 for(const s of [-1,1]){
  post(s*4.55,0,25.3,5.81,.255)
  b.rod([s*4.55,4.72,25.3],[s*3.32,6.08,25.3],.108,.101,gold,7)
  lantern(b,s*3.58,4.56,25.32,1.04)
 }
 for(const y of [5.76,6.11,6.37])b.cub(0,y,25.3,10.2,.22,.57,y===6.11?cinnabar:gold)
 b.pivot(0,0,25.3);roof(b,6.55,6.32,1.64,2.43,teal,.84);b.pivot()
 stop(0,25.3,6.25,1.6,5.55,8.91)
 for(const [x,z,y,w] of [[0,-5,3,3.16],[0,29,0,2.23],[0,11,0,2.31],[-30,0,3,2.8],[30,0,3,2.8]]){
  b.pivot(x,y,z)
  for(const r of [w,w-.2,w*.59])b.band(0,.04,0,r,.048,gold,90)
  for(let j=0;j<24;j++)b.cub((w-.36)*sin(TAU*j/24),.045,(w-.36)*cos(TAU*j/24),.052,.029,.27,j%3?teal:gold,TAU*j/24)
  b.pivot()
 }

 // Wind-pruned pines. Branch cards share the school's painted foliage atlas.
 for(const [x,z,Y,s] of [[-5.7,31,0,1],[6.2,24.6,0,.72],[-10,9.75,0,1.17],[11,-10,3,1],[32,5,3,1.14],[-32,-5,3,1.1]]){
  let line=[[x,Y,z],[x-.59*s,Y+1.37*s,z],[x+.43*s,Y+3.15*s,z+.32],[x+.22,Y+5.63*s,z]]
  for(let j=0;j<3;j++)b.rod(line[j],line[j+1],(.42-j*.105)*s,(.33-j*.11)*s,0x4f3429,9)
  solid(x,z,.94,Y,Y+4.74*s)
  for(let j=0;j<15;j++){
   const a=j*2.41,h=2.51+j*.198,r=(1-j/24)*(1.3+seed()*2),X=x+cos(a)*r*s,Z=z+sin(a)*r*s,H=Y+h*s
   b.rod(line[j<7?1:2],[X,H,Z],.14*s,.064,0x51352a,6)
   for(let k=0;k<8;k++){
    const t=k*2.4,u=cos(t)*1.46*s,v=sin(t)*1.46*s
    const A=X-v*.43,B=Z+u*.43
    leaves.tile([X-u,H-.4,Z-v],[X+u,H-.4,Z+v],[A+u,H+1.38*s,B+v],[A-u,H+1.38*s,B-v],0xadc59d,[.51,.51,.99,.99])
   }
  }
 }
 // A turning armillary with distinct axial planes and small bronze graduations.
 for(let j=0;j<3;j++){
  const circle=new Batch(),rad=1.32+j*.39
  circle.band(0,0,0,rad,.083,gold,96)
  for(let i=0;i<56;i++){
   const a=TAU*i/56,X=rad*sin(a),Z=rad*cos(a)
   if(i%7===0)circle.ball(X,0,Z,.097,.097,.097,i?0xfff1cb:0xff6537,9,5)
   else circle.cub(X,0,Z,.027,.077,.13,gold,a)
  }
  const m=circle.mesh(new T.MeshStandardMaterial({vertexColors:true,emissive:0x543207,metalness:.22,roughness:.46,side:T.DoubleSide}))
  star.add(m)
 }
 const core=new T.Mesh(new T.IcosahedronGeometry(.5,3),new T.MeshBasicMaterial({color:0xffefaa}))
 const aura=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffc552,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));aura.scale.set(6,6,1)
 star.add(core,aura);star.position.set(0,6,-5);root.add(star)
 solid(0,-5,2.38,3,8.3)
 b.pole(0,3,-5,.42,1.52,teal,1.36,32)
 b.pole(0,3.42,-5,.15,1.43,gold,1.36,32)
 b.pole(0,3.55,-5,.63,.91,bronze,.43,18)
 far.cub(0,9,-5,19,.77,12,teal)
 far.cub(0,11.6,-5,14,4,7.3,cinnabar)
 skyline(0,9.2,-5,10.42,6.9,3.13,teal)
 skyline(0,13.3,-5,8.5,5.23,3.59,jade)
 for(let j=-5;j<=5;j++)far.cub(j,12.47,-1.318,.74,1.25,.09,0xffcc7a)
 for(let side of [-1,1])for(let j of [-1,1])far.pole(side*8.35,3,-5+j*4.87,6.2,.31,cinnabar,.29,5)
 for(const s of [-1,1]){
  skyline(s*30,7.8,0,6.1,5.68,2.7,teal)
  for(let u of [-1,1])for(let v of [-1,1])far.pole(s*30+u*4.45,3,v*3.9,4.81,.22,cinnabar,.19,5)
  for(const [x,z] of [[27*s,-23],[14*s,-35]])far.pole(x,-19,z,20,2.3,0x566975,6.6,9)
 }
 const mistStep=mist(root,seed)
 const skyDial=meridian(root,halo)
 const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const rock=scene.getObjectByName('mountain')
 const pave=mesh(flooring.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:rock.userData.extraMaps[0],roughness:.49}),false,true))
 const canopy=mesh(leaves.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:bough,alphaTest:.4}),false,true))
 const windows=mesh(glint.mesh(lit,false,false))
 const walls=mesh(b.mesh(new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.62,metalness:.065,emissive:0x0b0704})))
 const stream=new Batch()
 for(const side of [-1,1])for(let j=0;j<52;j++){
  const x=side*(24+seed()*8),z=7.86+seed()*.16,y=3.08,L=8+seed()*13
  for(let k=0;k<8;k++){
   const f=t=>[x+.53*t*t*sin(j),y-L*t,z+1.25*Math.sqrt(t)+.17*sin(5*t+j)]
   stream.rod(f(k/8),f((k+1)/8),.031+.049*seed(),.032,k>4?0x7fbaca:0xbdffff,3,false)
  }
 }
 const spray=new T.MeshBasicMaterial({transparent:true,opacity:.63,depthWrite:false,vertexColors:true,side:T.DoubleSide})
 water.add(stream.mesh(spray,false,false));root.add(water)
 const low=mesh(far.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false,false))
 const windowLight={value:0}
 low.material.onBeforeCompile=shader=>{
  shader.uniforms.palaceNight=windowLight
  shader.fragmentShader='uniform float palaceNight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   totalEmissiveRadiance+=step(.98,vColor.r)*step(.56,vColor.g)*vec3(1.,.49,.125)*(.19+.99*palaceNight);`)
 }
 const details=[walls,pave,windows,canopy,water,star,...root.children.filter(q=>q.isSprite)]
 return {bounds,pave,root,step(p,t,night,hidden){
  root.visible=!hidden&&hypot(p.x-court.x,p.z-court.z)<218
  if(!root.visible)return
  const close=hypot(p.x-court.x,p.z-court.z,p.y-court.y)<118
  low.visible=!close;windowLight.value=night
  for(const obj of details)obj.visible=close
  mistStep(t,night,p.y,hypot(p.x-court.x,p.z-court.z));skyDial(t,night)
  if(!close)return
  walls.material.emissive.setHex(night>.63?0x13172c:0x090605)
  lit.color.setScalar(.7+night*.96)
  for(let j=0;j<3;j++)star.children[j].rotation.set(.4+j*.89,t*.32+j*.57,.71*sin(t*.57+j))
  core.material.color.setHex(unlocked(state)?0x88ffff:0xffefaa)
  water.position.z=.067*sin(t*4);spray.opacity=.61+.091*sin(t*6)
 }}
}
