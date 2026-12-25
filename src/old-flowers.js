import * as T from 'three'
import {Batch} from './craft.js'
import {random,TAU} from './atlas.js'
import {tile} from './old-surface.js'
const {sin,cos,PI,abs,hypot}=Math

function orchidCluster(){
 const r=random(308)
 return tile(384,c=>{
  for(let j=0;j<11;j++){
   const x=195+(r()-.5)*226,y=28+r()*165
   c.beginPath();c.moveTo(189,392);c.quadraticCurveTo(x,300,x,y)
   c.strokeStyle=j%2?'#749137':'#9cbb3f';c.lineWidth=4;c.stroke()
   for(let i=0;i<7;i++){
    const a=i*.88+.16
    c.save();c.translate(x,y);c.rotate(a)
    const g=c.createLinearGradient(0,0,0,-32)
    g.addColorStop(1,'#fffdd9');g.addColorStop(.4,j%3===1?'#ffd475':'#ffb295');g.addColorStop(0,'#e05c55')
    c.fillStyle=g
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-14,-17,-15,-30,0,-31)
    c.bezierCurveTo(16,-22,8,-9,0,0);c.fill()
    c.restore()
   }
   c.fillStyle='#ffe34d'
   c.beginPath();c.arc(x,y,8.5,0,TAU);c.fill()
  }
 })
}
function ringMap(){
 const rand=random(131)
 return tile(768,(c,n)=>{
  c.fillStyle='#ddcca1';c.fillRect(0,0,n,n)
  c.translate(384,384)
  for(let j=8;j<382;j+=2+rand()*6){
   c.beginPath()
   const a=rand()*3
   for(let i=0;i<=158;i++){
    const q=i/158*TAU,u=j*(1+.018*sin(q*3)+.015*cos(q*7+a)+.013*sin(q*12+a))
    c.lineTo(u*cos(q),u*sin(q))
   }
   c.lineWidth=rand()*1.98+.7;c.strokeStyle=rand()>.4?'#9b5a2f8c':'#fffaea9f';c.stroke()
  }
  for(let i=0;i<7400;i++){
   c.fillStyle=i%2?'#41271856':'#fffde756';c.fillRect(rand()*768-384,rand()*768-384,rand()*4,rand()*2)
  }
  for(let a=0;a<12;a++){
   c.rotate(TAU/12);c.strokeStyle='#7d4a28';c.lineWidth=.84
   c.beginPath();c.moveTo(380,0);c.lineTo(352,4);c.lineTo(322,2);c.lineTo(303,-2);c.stroke()
  }
 })
}
function deck(ctx){
 const {pads,mat,lite,solid,add}=ctx
 const gold=new Batch(),rings=new Batch(),cord=new Batch()
 const pine=0x383838,braid=0xdb9b44,jade=0x466f69,ink=0x8b3923
 for(let j=0;j<pads.length;j++){
  const {x,y,z,r}=pads[j]
  const p=(a,R,h)=>[x+R*cos(a),y+h,z+R*sin(a)]
  for(let i=0;i<=48;i++){
   const a=i/48*TAU,k=rings.dot(...p(a,r*.929,.006),0xc09d64,.5+.5*cos(a),.5+.5*sin(a))
   if(i>=2)rings.ix.push(k-i,k,k-1)
   if(i%4||i===48)continue
   const b=a+TAU/12,m=TAU/24
   const ray=(u,v)=>p(u,r*v,.032)
   const half=[ray(a,.9),ray(a+m*.9,.859),ray(a+m,.823),ray(a+m*1.1,.859),ray(b,.9)]
   gold.path(half,.022,braid,4)
   // Wide openings alternate with short railings joined by braided rope.
   if(i%12===8)continue
   const A=p(a,r*.95,0),B=p(b,r*.95,0)
   const posts=i%12===0?[A,B]:[B]
   for(const [u,h,v] of posts){
    solid.pole(u,h,v,.64,.062,jade,.068,7)
    gold.pole(u,h+.56,v,.075,.083,braid,.083,7)
    solid.pole(u,h+.635,v,.107,.132,pine,.035,7)
    gold.pole(u,h+.735,v,.08,.046,braid,.011,6)
   }
   const q=(u,h)=>[A[0]+(B[0]-A[0])*u,y+h-.145*sin(u*PI),A[2]+(B[2]-A[2])*u]
   for(const h of [.57,.36])cord.path([q(0,h),q(.25,h),q(.5,h),q(.75,h),q(1,h)],.028,h>.5?braid:ink,5)
  }
  gold.band(x,y+.027,z,r*.67,.023,braid,48)
  if(j===10||j===1||j===0||j===4){
   for(let a=0;a<5;a++){
    const A=p(a*TAU/5+.22,r*.98,-.23)
    const [x,y,z]=A
    const h=.94+sin(a*3.3)*.45
    cord.pole(x,y-h,z,h,.024,ink,.021,5)
    gold.pole(x,y-h-.25,z,.27,.143,braid,.062,10)
    solid.pole(x,y-h-.17,z,.023,.112,pine,.107,10)
    gold.pole(x,y-h-.34,z,.079,.037,braid,.037,6)
    solid.pole(x,y-h-.85,z,.53,.045,0xca3726,.017,6)
   }
  }
 }
 add(cord,mat.solid)
 add(rings,mat.material(ringMap(),0,.17))
 add(gold,mat.material(null,0,.54))
}
export function moor(ctx){
 const {add,mat,lite,floor,track,shore,trees}=ctx
 const r=random(177)
 const dots=new Batch(),flowers=new Batch(),leaf=new Batch()
 function scatter(x,y,z,width,h){
  for(let j=0;j<2;j++){
   const a=x+z+j*1.23,u=cos(a)*width,v=sin(a)*width
   flowers.tile([x-u,y,z-v],[x+u,y,z+v],[x+u,y+h,z+v],[x-u,y+h,z-v],0xffeebe)
  }
 }
 for(let j=0;j<(lite?238:496);j++){
  const z=-23+r()*59,x=track(z)+(j%2?1:-1)*(1.62+r()*6),y=floor(x,z)
  if(y<.3||hypot(x+3.15,z-9.5)<1.89||hypot(x,z-15)<2.33)continue
  const w=.13+r()*.53
  scatter(x,y-.056,z,w*.76,w*1.37)
 }
 for(let j=0;j<(lite?35:82);j++){
  const x=r()*72-36,z=r()*72-36,y=floor(x,z)
  if(y<.3||abs(x-track(z))<3.13)continue
  for(let k=0;k<7;k++){
   const u=x+r()*3-1.5,v=z+r()*3-1.5,w=.3+r()*.62
   scatter(u,floor(u,v)-.16,v,w*.68,w*1.39)
  }
 }
 for(let j=0;j<(lite?270:678);j++){
  const z=r()*38-11,x=track(z)+r()*5-2.5,y=floor(x,z)+r()*.04
  if(y<.13)continue
  const a=r()*TAU,w=.033+r()*.092,u=cos(a)*w,v=sin(a)*w
  leaf.tile([x-u,y,z-v],[x+v*.44,y+.006,z-u*.44],[x+u,y+.035,z+v],[x-v*.44,y+.018,z+u*.44],j%3===0?0xffba45:j%3===1?0xf5b98e:0xd67f33)
 }
 // Shelf fungi with ivory margins prefer the shaded lower part of the trunk.
 for(let i=0;i<(lite?7:12);i++){
  const {x,z,r:R}=trees[i]
  for(let j=0;j<(lite?2:5);j++){
   const a=r()*TAU,y=2+11*r()
   for(let k=0;k<4;k++){
    const o=a+.16*sin(k*2.7),h=y+k*.28,u=R*(.955+.327*Math.exp(-h*.28))
    const w=.24+r()*.31,m=x+sin(o)*u,n=z+cos(o)*u
    dots.rod([x+.69*(m-x),h-.13,z+.69*(n-z)],[m,h+.04,n],w*.4,w*.43,0x8f5730,6,false)
    dots.pole(m,h,n,.1,w,0xffe3a0,w,9)
    dots.pole(m,h+.095,n,.082,w*.97,0xa34323,w*.27,9)
   }
  }
 }
 add(dots,mat.solid)
 add(leaf,mat.material(null,0,.42))
 add(flowers,mat.material(orchidCluster(),.046,.47,.47))
 deck(ctx)
}
