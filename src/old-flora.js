import * as T from 'three'
import {Batch} from './craft.js'
import {tile} from './old-surface.js'
import {random,TAU,clamp,mix} from './atlas.js'
const {sin,cos,abs,hypot,PI,sqrt,max,min}=Math

// Layer individual leaves on articulated twigs. Cards share the same shape
// in all views and get their hue, shade and movement from their position.
function leaf(c,x,y,a,s,w,col){
 c.save();c.translate(x,y);c.rotate(a)
 c.fillStyle=col;c.beginPath()
 c.moveTo(0,0);c.bezierCurveTo(-w,-s*.3,-w*.48,-s*.64,0,-s)
 c.bezierCurveTo(w*.6,-s*.64,w*.66,-s*.23,0,0);c.fill()
 if(s>8){
  c.strokeStyle='rgba(252,255,181,.55)';c.lineWidth=.48
  c.beginPath();c.moveTo(0,0);c.lineTo(0,-s*.87);c.stroke()
 }
 c.restore()
}
function bouquet(){
 const rand=random(231)
 return tile(512,(c,n)=>{
  function twig(x,y,s,a,w,depth){
   const dx=s*sin(a),dy=-s*cos(a)
   c.strokeStyle=depth>1?'#8a6955':'#899569';c.lineWidth=w
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.37,y+dy*.67,x+dx,y+dy);c.stroke()
   if(depth>0){
    const count=depth>2?6:4
    for(let j=0;j<count;j++){
     const t=j===0?1:.31+rand()*.64
     const b=a+(j===0?.16:(j%2?1:-1)*(.53+rand()*.68))
     twig(x+dx*t,y+dy*t,s*(.58+rand()*.26),b,w*.56,depth-1)
    }
   }else for(let i=0;i<15;i++){
    const u=rand(),h=10+rand()*21
    const col=['#f9fac0','#e5eeae','#d3db97','#acbf8f','#f7ffe2','#a8b494'][i%6]
    leaf(c,x+dx*u,y+dy*u,a+(i%2?1:-1)*rand()*1.55,h,h*(.28+rand()*.28),col)
   }
  }
  for(let i=-2;i<=2;i++)twig(260,500,138+i*6,i*.37,8,3)
 })
}
function lace(){
 const r=random(892)
 return tile(512,c=>{
  for(let i=0;i<9;i++){
   const a=(i-4)*.33,x=265+18*sin(a),h=280+90*r()
   const at=u=>[x+sin(a)*u*273,510-h*u*(1-.62*abs(a)+.51*(1-u))]
   c.strokeStyle='#b2c079';c.lineWidth=3.5;c.beginPath()
   for(let k=0;k<37;k++)c.lineTo(...at(k/36))
   c.stroke()
   for(let j=1;j<21;j++){
    const u=j/21
    const [x,y]=at(u),v=14+sqrt(sin(u*PI))*(1-u*.74)*57
    for(let p of [-1,1])leaf(c,x,y,a+p*(1.2-u*.65),v,v*.26,['#cedb98','#c8dc8f','#f6ffd9'][j%3])
   }
   leaf(c,...at(.92),a,44,11,'#ffffae')
  }
 })
}
function meadow(){
 const rand=random(917)
 return tile(256,(c,n)=>{
  for(let j=0;j<95;j++){
   const h=52+rand()*167
   leaf(c,16+224*rand(),258,(rand()-.5)*.94,h,2+rand()*7,['#aec886','#f0efbb','#829376','#f8ffd0','#f8e874'][j%5])
  }
 })
}
function tassel(){
 const r=random(155)
 return tile(512,c=>{
  for(let i=0;i<11;i++){
   const x=34+i*43,y=r()*108,l=(1-r()*.38)*362
   c.beginPath();c.moveTo(x,0)
   c.strokeStyle='#866f4e';c.lineWidth=2.8
   for(let j=0;j<26;j++)c.lineTo(x+6*sin(j*.28+i),j/25*(y+l))
   c.stroke()
   for(let j=0;j<50;j++){
    const u=j/50,dir=j%2?1:-1
    const sz=(32+21*r())*(1-u*.76)
    const tone=j<12?'#e2e4a2':j%2?'#f2ebce':'#eeb899'
    leaf(c,x+6*sin(j*.14+i),y+u*l,PI+dir*(.4+r()*.91),sz,sz*.48,tone)
   }
  }
 })
}
export function foliage(ctx){
 const {scene,trees,mat,add,lite,rng:r,pads,floor,bough,trunks,solid,track,shore}=ctx
 const crown=new Batch(),fern=new Batch(),blade=new Batch(),trail=new Batch(),flowers=new Batch()
 function spray(group,x,y,z,w,h,a,s,k){
  if(y<3.6&&hypot(x+19,z-11)<2.43)return
  if(group===trail&&abs(x)<1.58&&y<13&&z>1.8)return
  if((group===crown||group===trail||group===fern)&&y>9.6){
   const u=x+.37*sin(a)*h*sin(s),v=y+.42*h*cos(s),q=z-.37*cos(a)*h*sin(s)
   if(pads.some(p=>hypot(u-p.x,v-p.y-2.2,q-p.z)<3.6+w*.48))return
  }
  if(y<3&&x>-5.6&&x<-.6&&abs(z-10)<3.1)h*=.33
  const u=cos(a)*w*.5,v=sin(a)*w*.5,dx=sin(a)*h*sin(s),dy=h*cos(s),dz=-cos(a)*h*sin(s)
  group.tile([x-u,y,z-v],[x+u,y,z+v],[x+u+dx,y+dy,z+v+dz],[x-u+dx,y+dy,z-v+dz],k)
 }
 function cluster(x,y,z,w,k,density=1){
  const n=lite?4:6
  for(let j=0;j<n*density;j++){
   const a=TAU*j/n
   spray(crown,x,y,z,w*(.64+r()*.39),w*(.58+r()*.38),a+r()*.31,j%3===1?.51+r()*.5:1.12+r()*.72,k)
  }
 }
 const foliageColors=[0x719742,0x88a143,0x96b236,0x52763e,0x47885a,0x67a251,0xa3ba44,0x3f875a]
 for(let [i,t] of trees.entries()){
  const near=i<15
  if(lite&&!near&&i%2===0)continue
  const {x,z,r:R,h}=t,tint=foliageColors[i%8]
  const n=near?(lite?11:19):5
  for(let j=0;j<n;j++){
   const u=j/n,a=i*.91+j*2.399,upper=.45+.47*u
   const y=upper*h,rad=(near?18:12)*(1-u*.54)*(.72+r()*.51)
   const px=x+cos(a)*rad,pz=z+sin(a)*rad,py=y+8+r()*4
   const color=i===0&&j>=n*.72?0xffa425:i===3?0xde942a:tint
   if(near)bough(trunks,[[x,y,z],[mix(x,px,.35),y+5.1,mix(z,pz,.39)],[px,py,pz]],[R*(.43-u*.23),.32],0x735040,lite?5:7,lite?3:5)
   else trunks.rod([x,y,z],[px,py,pz],1,.14,0x826146,5,false)
   cluster(px,py,pz,(near?15:19)*(1-u*.29),color,near?1.6:1)
   if(near&&!lite)cluster(mix(x,px,.59),py-1.92,mix(z,pz,.61),9,color)
  }
  cluster(x,h-3,z,12,i?0xbace45:0xffbf25,2)
  if(!near)continue
  const low=i<5?8:5
  for(let j=0;j<low;j++){
   const a=j*2.4+i*1.94,y=9+j*(i<5?5.5:8)+r()*7,rad=R*(1.6+r()*1.5)
   const px=x+cos(a)*rad,pz=z+sin(a)*rad,py=y+r()*7+1.2
   const fork=[mix(x,px,.71),py-1.37,mix(z,pz,.6)]
   bough(trunks,[[x,y,z],fork,[px,py,pz]],[R*.29,.12],0x836140,6,6)
   cluster(px,py,pz,7+r()*5,j%4?tint:0xafbc42,1.38)
   cluster(...fork,5.6,0x679341)
   if((j%2===0||i<3)&&!(Math.abs(fork[0])<6&&fork[1]<19))spray(trail,...fork,5+r()*5,4+r()*9,a+.7,PI,0x759949)
  }
  for(let j=0;j<(lite?32:61);j++){
   const a=r()*TAU,y=4+pow2(r())*45,rad=R*(1.02-.21*y/h+.27*Math.pow(1-y/h,35))
   const px=x+sin(a)*rad,pz=z+cos(a)*rad
   const w=1+r()*3.47
   spray(fern,px,y,pz,w,w,-a,.94,0x77b343)
   if(j%3===0)spray(trail,px,y,pz,w,w*(1+r()),a,PI,0x769f50)
  }
 }
 function pow2(v){return v*v}
 // The first landing sits above a pierced root arch, decorated in orchids.
 bough(trunks,[[-8.2,5,2],[-2,9.2,3.3],[5,12.5,2.15],[11,10.2,-5]],[1.34,.83],0x66513a,11,15)
 for(let j=0;j<21;j++){
  const x=-6+j*.7,y=10+x*.37,z=3.7-.06*x*x
  cluster(x,y,z,2.1+r()*2.33,j%4?0x6f9836:0xc1ca46,.81)
  spray(trail,x,y-.3,z+.75,2.4+r(),.6+r()*(abs(x)<4?1.35:4.5),0,PI,j%5===0?0xe6859c:0x7aab55)
 }
 for(let [i,p] of pads.entries()){
  const {x,y,z,r:R}=p
  for(let j=0;j<22;j++){
   const a=TAU*j/22,u=x+cos(a)*R,v=z+sin(a)*R
   const f=i===1||j%7===0
   spray(trail,u,y,v,2.46,f?3+r()*4:1.2+r()*1.7,a-1.57,PI,f?0xff7898:0x699646)
   spray(fern,u,y-.17,v,1.28,1.29,a-1.57,.48,0xa6b544)
   if(j%4===0)cluster(u,y-.47,v,2.9,f?0xf8a624:0x84a150)
  }
 }
 for(let i=0;i<(lite?3200:8100);i++){
  const a=r()*TAU,d=4+sqrt(r())*59,x=d*cos(a),z=d*sin(a),y=floor(x,z)
  if(y<.1||abs(x-track(z))<1.6||hypot(x,z-14)<2)continue
  const w=.46+r()*1.4
  const tint=foliageColors[i%8]
  const type=i%5===0
  for(let j=0;j<(lite?2:3);j++)spray(type?fern:blade,x,y-.14,z,w*1.38,type?w*1.34:w*.64,j*1.11+a,type?-.44:.21,tint)
 }
 for(let i=0;i<2100;i++){
  const x=r()*39-20,z=r()*42-17,y=floor(x,z)
  if(y<.1||abs(x-track(z))<1.28||hypot(x,z-14)<1.46)continue
  const w=.59+r()*.95,k=r()<.38?0x99aa35:0x5ca658
  spray(blade,x,y-.11,z,w,w*.52,r()*PI,.3,k)
  if(i%5===1)spray(fern,x,y-.14,z,w*1.5,w*1.3,r()*TAU,-.96,k)
 }
 for(let j=0;j<17;j++){
  const a=j*2.398,x=-20+sin(a)*.6,z=2.45+cos(a)*.52
  spray(fern,x,floor(x,z)-.15,z,2.37,2.47+r()*1.25,a,-.32-j*.052,0x8fca45)
 }
 for(let j=0;j<5;j++){
  const x=-19+j*-.44,z=3.42,p=[[x,floor(x,z)-.12,z]]
  const h=floor(x,z)+1.3+sin(2*j)*.38
  for(let i=0;i<15;i++){
   const a=i*.48,w=.19-i*.008
   p.push([x-.19+w*cos(a),h+w*sin(a),z])
  }
  solid.path(p,.033,0xacc54d,5)
 }
 // Understory fans with folded blades and a continuous pale midrib.
 for(let j=0;j<(lite?95:205);j++){
  const x=r()*48-24,z=r()*52-22,y=floor(x,z)
  if(y<.1||abs(x-track(z))<2.48||hypot(x,z-14)<2.45)continue
  const size=(.44+r()*1.06)*(hypot(x+3,z-10)<3.29?.18:1)
  for(let i=0;i<7;i++){
   const a=i*2.4+r()*.35,h=.53+r()*.43,w=(.09+r()*.069)*size,k=i%3?0x4c9142:0x8cba4a
   const pt=(u,f)=>[x+cos(a)*u*size-f*w*sin(a)*sin(u*PI),y+size*(u*h+.35*sin(u*PI))+abs(f)*.1*size*sin(u*PI),z+sin(a)*u*size+f*w*cos(a)*sin(u*PI)]
   for(let v of [-1,1])for(let t=0;t<3;t++)flowers.tile(pt(t/3,0),pt((t+1)/3,0),pt((t+1)/3,v),pt(t/3,v),k,undefined,t*.24+.68)
  }
 }
 add(crown,mat.material(bouquet(),.26,.12,.48))
 add(fern,mat.material(lace(),.074,.11,.42))
 add(blade,mat.material(meadow(),.08,.084,.44))
 add(trail,mat.material(tassel(),.125,.1,.45))
 add(flowers,mat.solid)
}
