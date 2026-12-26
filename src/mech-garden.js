// Moonlit training court. Static architecture is batched. Silk pennants,
// contact shade, the chest light and impact debris remain independent.
import * as T from 'three'
import {Batch,rail,roof,lantern,tower} from './craft.js'
const {sin,cos,PI,abs,max,min,sqrt,random}=Math
const TAU=2*PI
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}
function haze(){
 return paint(96,96,c=>{
  const glow=c.createRadialGradient(48,48,0,48,48,48)
  for(const [n,a] of [[0,1],[.23,.707],[.493,.302],[.81,.071],[1,0]])glow.addColorStop(n,'rgba(255,255,255,'+a+')')
  c.fillStyle=glow;c.fillRect(0,0,96,96)
 })
}
function floorTexture(image,size){
 const tex=paint(size,size,(c,w)=>{
  c.scale(size/1200,size/1200)
  c.fillStyle='#3f5668';c.fillRect(0,0,1200,1200)
  c.globalAlpha=.238;c.globalCompositeOperation='soft-light'
  if(image?.naturalWidth)c.drawImage(image,0,0,1200,1200)
  c.globalCompositeOperation='source-over';c.globalAlpha=1
  for(let z=0;z<14;z++){
   for(let i=-1;i<9;i++){
    const x=i*150+(z%2)*75,y=z*86
    c.fillStyle='rgba(10,23,37,'+(.04+.107*(1+sin(i*213.7+z*1.71)))+')';c.fillRect(x,y,150,86)
    c.strokeStyle='#19243395';c.lineWidth=1.64;c.strokeRect(x+.75,y+.75,148.5,84.5)
    c.strokeStyle='#e7d89e33';c.lineWidth=.8;c.strokeRect(x+1.75,y+1.75,146.5,82.5)
   }
  }
  c.translate(600,600)
  const ring=(r,col,line=1)=>{c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=line;c.strokeStyle=col;c.stroke()}
  const gold='#f5be72',light='#ffedaf'
  for(const [r,col,width] of [[366,'#1c353e',54],[398,gold,2],[391,'#a48356',4],[383,light,1],[342,light,2],[334,gold,3],[287,'#e4bb7673',1],[244,'#eed38d88',2],[182,gold,4],[170,light,1],[88,'#e6bd77',8],[72,light,1],[29,gold,3]])ring(r,col,width)
  for(let j=0;j<24;j++){
   c.rotate(TAU/24);c.save();c.translate(0,-364)
   c.strokeStyle=j%3?'#c8975c':'#ffe1a0';c.lineWidth=2.1
   c.beginPath()
   for(const sign of [-1,1]){
    c.moveTo(0,-12);c.lineTo(sign*22,0);c.lineTo(0,12)
    c.moveTo(sign*10,0);c.lineTo(sign*34,-13);c.lineTo(sign*40,-7);c.lineTo(sign*34,-2);c.lineTo(sign*31,-5)
    c.moveTo(sign*22,13);c.lineTo(sign*37,6);c.lineTo(sign*42,13)
   }
   c.stroke();c.restore()
   if(j%2)continue
   c.strokeStyle='#9eb6ad6a'
   c.beginPath();c.moveTo(0,-88);c.quadraticCurveTo(86,-144,0,-244);c.quadraticCurveTo(-86,-144,0,-88);c.stroke()
   c.beginPath();c.moveTo(0,-128);c.lineTo(13,-171);c.lineTo(0,-201);c.lineTo(-13,-171);c.closePath();c.fillStyle='#e8bb708e';c.fill()
  }
  for(let i=0;i<96;i++){
   c.rotate(TAU/96);c.fillStyle=i%4===0?'#ffdd95':'#dfa76796';c.fillRect(-1.2,301,2.4,i%4===0?26:12)
  }
  c.font='500 42px "Kaiti SC",serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffd998'
  for(const ch of '乾坎艮震巽离坤兑'){
   c.fillText(ch,0,-273);c.rotate(PI/4)
  }
  for(let i=0;i<8;i++){
   c.rotate(PI/4);c.fillStyle='#d8af73';c.beginPath();c.moveTo(0,-70);c.lineTo(9,-39);c.lineTo(-9,-39);c.fill()
  }
 })
 tex.anisotropy=4
 return tex
}
function pennantTexture(){
 return paint(256,640,c=>{
  const g=c.createLinearGradient(0,0,256,0)
  for(const [x,color] of [[0,'#8b3929'],[.18,'#ce5434'],[.35,'#9c2b22'],[.72,'#be432e'],[1,'#732225']])g.addColorStop(x,color)
  c.fillStyle=g;c.fillRect(0,0,256,640)
  c.strokeStyle='#ffd483';c.lineWidth=6;c.strokeRect(13,14,230,606)
  c.lineWidth=2;c.strokeRect(23,24,210,586)
  c.fillStyle='#ffe6a6';c.textAlign='center';c.textBaseline='middle';c.font='134px Brush,"Kaiti SC",serif'
  c.fillText('偃',128,235);c.fillText('师',128,398)
  for(const y of [92,543]){
   c.save();c.translate(128,y)
   for(let i=0;i<8;i++){
    c.rotate(PI/4);c.fillRect(-3,-39,6,18);c.fillRect(-5,-59,10,9)
   }
   c.beginPath();c.arc(0,0,39,0,TAU);c.stroke();c.restore()
  }
 })
}
function pine(b,x,y,z,seed){
 const wood=0x594342
 const tilt=seed>0?1:-1
 b.path([[x,y,z],[x+.73*tilt,y+1.12,z],[x+.31*tilt,y+1.93,z+.11],[x+.99*tilt,y+2.76,z]],.108,wood,6)
 for(let i=0;i<11;i++){
  const a=i*2.4+seed,h=y+1.32+.159*i,r=2.25-.135*i
  const cx=x+tilt*.54+sin(a)*r,cz=z+cos(a)*r
  b.rod([x+.56*tilt,h-.21,z],[cx,h+.29,cz],.074,.017,wood,6)
  for(let k=0;k<4;k++){
   const v=i*23+k*2.61
   b.ball(cx+.36*sin(v),h+.36+.15*cos(v),cz+.331*cos(v),.67,.191,.556,[0x153235,0x144948,0x265a59,0x173f43][k],7,4)
  }
 }
}
export function court(scene,im,low){
 const glow=haze()
 const colors={wood:0x5e2423,red:0xa33024,gold:0xe1ae6b,stone:0x4c535e,blue:0x203647,teal:0x286361}
 const b=new Batch(),silk=[],flags=pennantTexture()
 const plane=new T.PlaneGeometry(11.7,11.7)
 const map=floorTexture(im?.slate,low?1024:2048)
 const mat=new T.MeshPhongMaterial({map,shininess:38,specular:0x213443,emissive:0x040915})
 const floor=new T.Mesh(plane,mat);floor.rotation.x=-PI/2;floor.position.y=-.004;floor.receiveShadow=true;scene.add(floor)
 function halo(x,y,z,r,c,opacity=.59){
  const light=new T.Sprite(new T.SpriteMaterial({map:glow,color:c,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending}))
  light.position.set(x,y,z);light.scale.set(r,r,1);scene.add(light)
  return light
 }
 function silkPanel(x,y,z,width,height,sign){
  const geo=new T.PlaneGeometry(width,height,6,12)
  const m=new T.MeshLambertMaterial({map:flags,side:T.DoubleSide,emissive:0x1d0c07})
  const mesh=new T.Mesh(geo,m);mesh.position.set(x,y-height/2,z);scene.add(mesh)
  silk.push({mesh,width,height,sign})
 }
 function lamp(x,y,z,scale){
  lantern(b,x,y,z,scale);halo(x,y,z+.12,scale*1.53,0xff7735,.93)
  halo(x,y,z+.13,scale*.62,0xffc54a,.56)
 }
 function cairn(x,z,h){
  b.cub(x,.114,z,.39,.224,.39,colors.stone)
  b.cub(x,.218,z,.444,.081,.444,colors.gold)
  b.pole(x,0,z,h,.103,colors.wood,.086,12)
  for(const p of [.28,.61,h-.103])b.pole(x,p,z,.06,.124,colors.gold,.117,10)
  b.pole(x,h,z,.164,.079,colors.gold,.038,8)
  b.ball(x,h+.08,z,.091,.078,.091,colors.gold,8,4)
 }
 rail(b,-4.45,-3.12,4.45,-3.12,0,.78)
 for(let i=-5;i<=5;i++){
  const x=i*.79
  cairn(x,-3.12,.886)
  if(i<5){
   b.rod([x,.84,-3.12],[x+.79,.84,-3.12],.055,.055,colors.wood,8)
   b.rod([x,.89,-3.09],[x+.79,.89,-3.09],.011,.011,colors.gold,6)
   for(let j=1;j<=4;j++)b.cub(x+j*.158,.41,-3.12,.026,.512,.035,colors.wood)
   b.path([[x+.19,.377,-3.063],[x+.395,.565,-3.063],[x+.585,.377,-3.063],[x+.395,.188,-3.063],[x+.19,.377,-3.063]],.015,colors.gold)
  }
  if(i%3===0&&i)lamp(x,1.195,-3.12,.647)
 }
 for(const sign of [-1,1]){
  rail(b,sign*4.45,-3.12,sign*4.45,3.26,0,.76)
  for(const j of [-2,-1,0,1,2]){
   const z=1.41*j
   cairn(sign*4.45,z,.932);if(j%2)lamp(sign*4.45,1.23,z,.79)
  }
  // Pavilion wings flank an open, readable central silhouette.
  const x=3.42*sign,z=-3.56
  for(const u of [x,x+sign*1.49]){
   b.pole(u,-.37,z,4.97,.169,colors.red,.141,12)
   for(const y of [.1,.22,.88,3.6,3.76,4.2])b.pole(u,y,z,.065,.199,colors.gold,.204,12)
   for(let j=0;j<3;j++)b.cub(u,3.82+j*.136,z,.54+j*.154,.131,.46+j*.176,j===1?colors.teal:colors.wood)
  }
  b.cub(x+sign*.86,4.13,z,3.36,.18,.41,colors.wood)
  b.rod([x,3.46,z],[x-sign*.784,4.09,z],.061,.061,colors.gold,7)
  b.pivot(x+sign*.764,0,z)
  roof(b,4.25,2.34,1.61,1.47,colors.teal,.77);b.pivot()
  const pole=x-sign*.061
  b.cub(pole,3.68,z+.39,1.03,.06,.091,colors.gold)
  silkPanel(pole,3.65,z+.41,.778,2.29,sign)
  for(const offset of [1.142,-1.026]){
   const p=x+sign*offset
   b.pole(p,2.931,z+.055,1.33,.014,colors.gold)
   lamp(p,2.865,z+.055,1.107)
  }
  pine(b,4.8*sign,-1.49,-6.33,sign*3.7)
  pine(b,6.41*sign,.21,-10.29,sign*1.24)
  const pag=new Batch()
  tower(pag,3,.59)
  const m=pag.mesh();m.position.set(9.86*sign,-4.52,-21.24-(sign+1)*3);m.rotation.y=-sign*.321
  scene.add(m)
 }
 // Distant ridges at three depths. A broken crest leaves room for moonlight.
 const ridge=new Batch()
 for(let k=0;k<3;k++){
  const z=-16-k*7.5
  const peak=x=>{
   const v=x*.467+k*2.95
   return -2.49+.976*k+.844*sin(v)+.35*sin(v*2.63)+.192*sin(7.48*v)+.163*sin(11.28*v)+.068*sin(v*55.1)+.067*abs(x)
  }
  for(let i=-340;i<340;i++){
   const x=i*.22,u=x+.22,h=peak(x),v=peak(u)
   const color=[0x1a374a,0x365871,0x70a6bb][k]
   ridge.tile([x,-16,z],[u,-16,z],[u,v,z],[x,h,z],color)
   if(i%3===0)ridge.rod([x,h-.08,z],[x,h+.217+.16*sin(i),z],.139,.001,color,4)
  }
 }
 scene.add(ridge.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false))
 scene.add(b.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:0xc3c9da}),false,false))
 const swarm=new Float32Array(84*3)
 for(let i=0;i<84;i++){
  swarm[i*3]=15*sin(i*21.4);swarm[i*3+1]=2+3.22*cos(i*2.98);swarm[i*3+2]=-7-(i%15)*.48
 }
 const sparkGeo=new T.BufferGeometry()
 sparkGeo.setAttribute('position',new T.BufferAttribute(swarm,3))
 const lanterns=new T.Points(sparkGeo,new T.PointsMaterial({size:.114,color:0xffba6a,map:glow,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 scene.add(lanterns)
 const shade=[]
 for(let j=0;j<2;j++){
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glow,color:0x030511,transparent:true,opacity:.87,depthWrite:false}))
  mesh.rotation.x=-PI/2;scene.add(mesh);shade.push(mesh)
 }
 function update(g,time,menu){
  lanterns.position.y=.23*sin(time*.53);lanterns.position.x=.5*cos(.26*time)
  for(const {mesh,height,width,sign} of silk){
   const p=mesh.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    const v=.5-p.getY(i)/height,u=i%7/6
    p.setZ(i,v*(.157*sin(4*u+3.14*v-time*2+sign)+.044*sin(u*15+3.1*time)))
    p.setX(i,(u-.5)*width+.125*v*v*sin(time*1.4+sign))
   }
   p.needsUpdate=true
  }
  for(const i of [0,1]){
   const who=i?g.bot:g.hero
   shade[i].visible=!!i||!menu
   shade[i].position.set(who.x+.062,.003,who.z-.069)
   shade[i].scale.set(1.62,.858,1)
  }
 }
 return {glow,halo,update}
}

export function impacts(scene,glow,reduced){
 const count=reduced?42:156
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),count)
 sparks.frustumCulled=false;sparks.count=0;scene.add(sparks)
 const pieces=[],clouds=[],dummy=new T.Object3D(),motion=new T.Vector3(),up=new T.Vector3(0,1,0)
 const points=[0xfff9c3,0xffac39,0xff6c21,0xffd251].map(c=>new T.Color(c).multiplyScalar(1.73))
 const cold=new T.Color(0x82eaff).multiplyScalar(1.9)
 const flash=new T.Sprite(new T.SpriteMaterial({color:0xffb030,map:glow,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 flash.visible=false;scene.add(flash)
 const dustMap=paint(128,128,c=>{
  for(let i=0;i<96;i++){
   const r=random()*.86,a=random()*TAU,x=64+sin(a)*r*48,y=64+cos(a)*r*48
   const g=c.createRadialGradient(x,y,0,x,y,21)
   g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)')
   c.fillStyle=g;c.fillRect(x-21,y-21,42,42)
  }
 })
 for(let i=0;i<(reduced?5:24);i++){
  const obj=new T.Sprite(new T.SpriteMaterial({map:dustMap,color:0xf2c991,transparent:true,depthWrite:false}))
  obj.visible=false;scene.add(obj);clouds.push({obj,life:0})
 }
 let next=0,pulse=0
 function dust(x,z,amount=1,dir=1){
  for(let i=0;i<max(1,(reduced?1:3)*amount);i++){
   const cl=clouds[next++%clouds.length]
   Object.assign(cl,{life:1,dx:(random()-.27)*dir*1.4*amount,dz:(random()-.5)*.957,dy:.145+random()*.248,r:.279+amount*.216})
   cl.obj.position.set(x+(random()-.5)*.29,.042,z+(random()-.5)*.273)
   cl.obj.material.rotation=random()*TAU;cl.obj.visible=true
  }
 }
 function contact(e,pt){
  if(e.type==='evade')return
  const block=e.type==='block',size=min(1.5,.78+e.force*.19)
  const n=Math.round((reduced?6:27)*size)
  for(let j=0;j<n;j++){
   const a=random()*TAU,y=2*random()-1,k=sqrt(1-y*y),v=(1.17+random()*3.86)*size
   pieces.push({x:pt.x,y:pt.y,z:pt.z,vx:(cos(a)*k+.21*(e.ai?1:-1))*v,vy:y*v+1.1,vz:sin(a)*k*v*.62,c:block?cold:points[j%4],life:1,size:.012+random()*.017,rate:2.19+random()*2.83})
  }
  while(pieces.length>count)pieces.shift()
  flash.position.copy(pt);flash.position.z+=.09
  flash.material.color.set(block?0x74eaff:0xffc454)
  flash.scale.setScalar((reduced?.38:1.081)*size)
  pulse=.148
  dust(e.x,e.z,size,e.ai?1:-1)
 }
 function update(dt){
  pulse=max(0,pulse-dt);flash.visible=pulse>0;flash.material.opacity=min(1,pulse*9.2)
  for(const c of clouds){
   if(c.life<=0)continue
   c.life=max(0,c.life-dt*1.27)
   c.dx*=Math.exp(-dt*2);c.dz*=Math.exp(-dt*2)
   c.obj.position.x+=dt*c.dx;c.obj.position.z+=dt*c.dz;c.obj.position.y+=dt*c.dy
   const r=c.r*(1.8-c.life)
   c.obj.scale.set(r*1.6,r,1);c.obj.material.opacity=c.life*.474;c.obj.visible=c.life>0
  }
  let n=0
  for(const q of pieces){
   q.life-=dt*q.rate;if(q.life<=0)continue
   q.vy-=dt*8.7;q.x+=dt*q.vx;q.y+=dt*q.vy;q.z+=dt*q.vz
   if(q.y<.02){q.y=.02;q.vy=abs(q.vy)*.38;q.vx*=.6}
   dummy.position.set(q.x,q.y,q.z)
   motion.set(q.vx,q.vy,q.vz)
   const r=q.size*q.life
   dummy.scale.set(r,r*(3.32+motion.length()*.492),r)
   dummy.quaternion.setFromUnitVectors(up,motion.normalize())
   dummy.updateMatrix();sparks.setMatrixAt(n,dummy.matrix);sparks.setColorAt(n,q.c);pieces[n++]=q
  }
  pieces.length=n;sparks.count=n
  sparks.instanceMatrix.needsUpdate=true
  if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true
 }
 return {update,contact,dust}
}
