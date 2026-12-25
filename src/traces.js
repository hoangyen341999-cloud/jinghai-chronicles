import * as T from 'three'
import {floor,random,clamp,TAU} from './atlas.js'
import {zoneAt} from './regions.js'
const {sin,cos,hypot,abs}=Math
// Each mark gets thirteen seconds and a small patch following the local
// slope. Stamp a pair at a time for a mounted traveller. One transparent draw.
export function footprints(scene){
 const map=document.createElement('canvas')
 map.width=512;map.height=256
 const c=map.getContext('2d')
 c.scale(2,2)
 function tread(x,y,rx,ry){
  c.shadowBlur=6;c.shadowColor='#2c506c'
  c.fillStyle='#ebfcff';c.beginPath();c.ellipse(x+2,y+2,rx+1,ry+1,0,0,TAU);c.fill()
  let g=c.createRadialGradient(x+1,y+3,4,x,y,ry)
  g.addColorStop(0,'#748fad');g.addColorStop(1,'#36638a')
  c.fillStyle=g;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()
 }
 tread(64,46,25,30);tread(64,94,21,15)
 c.lineCap='round';c.lineWidth=14;c.strokeStyle='#567997'
 c.beginPath();c.arc(192,65,34,2.39,7.05);c.stroke()
 const tex=new T.CanvasTexture(map)
 tex.colorSpace=T.SRGBColorSpace
 const cap=72,geo=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(cap*12),3)
 const uv=new T.BufferAttribute(new Float32Array(cap*8),2),born=new T.BufferAttribute(new Float32Array(cap*4).fill(-99),1)
 const indices=[]
 for(let i=0;i<cap;i++){let j=i*4;indices.push(j,j+1,j+2,j+2,j+3,j)}
 geo.setIndex(indices);geo.setAttribute('position',coords);geo.setAttribute('uv',uv);geo.setAttribute('stamp',born)
 const mat=new T.MeshBasicMaterial({map:tex,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide})
 const age={value:0},light={value:1}
 mat.onBeforeCompile=s=>{
  s.uniforms.trailAge=age;s.uniforms.sunlight=light
  s.vertexShader='attribute float stamp;uniform float trailAge;varying float fade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfade=1.-smoothstep(4.,13.,trailAge-stamp);')
  s.fragmentShader='varying float fade;uniform float sunlight;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=fade*.61;diffuseColor.rgb*=sunlight;')
 }
 const print=new T.Mesh(geo,mat);print.frustumCulled=false;print.renderOrder=2;scene.add(print)
 let step=0,x=0,z=0,index=0,last=-17
 function stamp(p,dx,dz,hoof,now){
  const C=cos(p.yaw),S=sin(p.yaw),R=hoof?.175:.194,D=hoof?.18:.21
  const center=[p.x+C*dx+S*dz,p.z-S*dx+C*dz]
  let y=floor(...center)
  if(abs(y-p.y)>1.1)return
  const n=index*4;index=(index+1)%cap
  for(let j=0;j<4;j++){
   const u=Number(j===1||j===2),v=Number(j>=2),m=(u*2-1)*R,b=(v*2-1)*D
   const X=center[0]+m*C+b*S,Z=center[1]-m*S+b*C
   coords.setXYZ(n+j,X,floor(X,Z)+.028,Z)
   uv.setXY(n+j,(u+Number(hoof))*.5,1-v);born.setX(n+j,now)
  }
  coords.needsUpdate=born.needsUpdate=uv.needsUpdate=true;last=now
 }
 return (t,p,mode,night,enabled)=>{
  age.value=t;light.value=1-.82*night
  let snow=enabled&&p.y>8.5&&zoneAt(p.x,p.z)?.id==='ski'
  print.visible=snow&&t-last<=13
  const distance=hypot(p.x-x,p.z-z),hoof=mode==='horse'
  if(snow&&p.on&&p.run>.08&&distance<(hoof?2.43:1.51)&&distance>(hoof?.91:.43)){
   const s=(step++%2)*2-1
   if(hoof){stamp(p,s*.22,-.54,true,t);stamp(p,-s*.22,.56,true,t)}
   else stamp(p,s*.137,.03,false,t)
  }else if(snow&&distance<1.41)return
  x=p.x;z=p.z
 }
}
// Fine brocade, a seal and embroidery woven into the outer panels.
export function bannerCloth(sign){
 const cloth=document.createElement('canvas');cloth.width=384;cloth.height=768
 const c=cloth.getContext('2d'),r=random(174)
 c.fillStyle='#fff';c.fillRect(0,0,384,768)
 for(let i=0;i<384;i++){
  c.fillStyle='rgba(6,28,52,'+(.07+r()*.042+.1*sin(i*.063)+.013*cos(i*.24))+')'
  c.fillRect(i,0,1,768)
 }
 c.strokeStyle='#9f814d';c.lineWidth=7;c.strokeRect(17,21,350,728)
 c.lineWidth=3;c.strokeRect(28,31,328,705)
 c.strokeStyle='#9c8359'
 for(let j=0;j<9;j++)for(let h=0;h<2;h++){
  c.beginPath();c.arc(51+j*35,h?660:105,27,0,TAU);c.stroke()
 }
 c.beginPath();c.arc(194,363,133,0,TAU);c.stroke()
 c.lineWidth=7;c.beginPath();c.arc(194,363,122,0,TAU);c.stroke()
 c.font='700 166px "Kaiti SC","Songti SC",serif';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle='#332013';c.fillText(sign,194,367)
 const t=new T.CanvasTexture(cloth);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
