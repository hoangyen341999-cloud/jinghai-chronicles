import {names as originals,shades as inks,pattern} from './pyrography.js'
const {sin,cos,PI,random}=Math,tau=PI*2
export const names=[...originals,'双鱼','桂月','雪晶','雀屏','绣球','彩瀑']
export const shades=[...inks,'#ff8b56','#fff1a2','#92e9ff','#5bffd1','#ffaa88','#ff91bd']
const prism=['#ff735b','#ffaf36','#ffec8c','#69ffbf','#4ae8ff','#ac89ff','#ff6bdd']
export function petal(type,put){
 if(type<=9)return pattern(type,put)
 switch(type){
 case 10: // Paired koi, fins and forked tails, rotating about a common centre.
  for(let d of [-1,1]){
   const fish=(t,v,c,z=1)=>{
    const a=-2.31+t*2.38,r=.68+v
    put(d*cos(a)*r,d*sin(a)*r,c,.07+t*.26,z,2,4.2,2.5,-.37)
   }
   const col=d===1?'#ff8041':'#57efff'
   for(let j=0;j<72;j++){
    const s=j/72,r=.229*Math.sqrt(sin(PI*s))*(1.35-s)
    for(let k of [-1,1])fish(s,k*r,j%3?col:'#ffe995')
    if(j%2)fish(s,0,j%6===1?'#ffefcb':col,.75)
   }
   for(let k of [-1,1])for(let j=0;j<18;j++){
    const f=j/17
    fish(.94+.16*f,k*(.035+.218*f*f),col)
    fish(.31+.22*f,k*(.217+.082*sin(f*PI)),col,.83)
   }
   fish(.137,.06,'#fff6a8',2.15)
  }
  break
 case 11: // A gilded crescent and four scintillating stars.
  for(let j=0;j<=90;j++){
   const a=PI*(.42+j/90*1.35)
   const x=.88*cos(a),y=.88*sin(a),f=sin(PI*j/90)
   for(let k=0;k<3;k++)put(x+.332*f*k,y-.083*f*k,k===1?'#ff9847':'#ffed96',.004*j,.94,4,4,2.4)
  }
  for(let [x,y,r] of [[.47,-.2,.36],[.93,.08,.14],[.24,.36,.09],[.05,-.74,.12]]){
   for(let j=0;j<44;j++){
    const a=tau*j/44
    put(x+r*cos(a)**3,y+r*sin(a)**3,'#ffe4bd',.46,.92,3)
   }
   put(x,y,'#fffecd',.47,2.37)
  }
  break
 case 12:
  for(let j=0;j<6;j++){
   const a=tau*j/6+PI/6
   const frost=(x,y,col,z=1)=>put(x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),col,.35*x,z,9,4.5,2.54,.21)
   for(let i=1;i<=25;i++)frost(i/25,0,i%2?'#affaff':'#599eff',i===25?1.56:.88)
   for(let s of [-1,1])for(let k of [.34,.62])for(let i=0;i<8;i++)frost(k+.032*i,s*.031*i,k===.34?'#cbabff':'#b1ffff',.91)
   for(let i=0;i<6;i++)frost(.48+.04*i,.28+i*.022,'#dadaff',.9)
  }
  break
 case 13:
  for(let j=-7;j<=7;j++){
   const a=j*.193,wait=.05*Math.abs(j)
   const fan=(r,w,c,size=1,extra=0)=>put(1.12*r*sin(a)+w*cos(a),.63-1.54*r*cos(a)+w*sin(a),c,wait+extra,size,5,3.7,2.5)
   for(let i=0;i<14;i++)fan(.13+.055*i,0,i%3?'#32defa':'#73ff99',.65,.009*i)
   for(let i=0;i<14;i++)fan(.94+.087*cos(i*tau/14),.08*sin(i*tau/14),i%4?'#66ffca':'#ffe990',.79,.24)
   fan(.94,0,'#ffac31',1.6,.36)
  }
  break
 case 14:
  for(let j=0;j<8;j++){
   const a=j*tau/8
   for(let i=0;i<41;i++){
    const b=i*tau/41,x=.57+.5*cos(b),y=.245*sin(b)
    put(x*cos(a)+y*sin(a),x*sin(a)-y*cos(a),j%2?'#ff7661':'#ffce63',i*.0035,.99,4,4,2.45,.32)
   }
  }
  for(let i=0;i<72;i++)put(.64*cos(tau*i/72),.64*sin(tau*i/72),'#ff9fcb',.39,.87,3,4,2.36,-.33)
  break
 case 15:
  for(let j=-10;j<=10;j++){
   const a=.14*j,r=.94+random()*.18
   for(let i=0;i<12;i++)put(r*sin(a)*(1-i*.026),-r*cos(a)*.81-.11+i*.028,
    i===0?'#fffbac':prism[Math.floor((10+j)/3)],.03*Math.abs(j)+.046*i,1.24-.045*i,43+1.9*i,2.5,2.3)
  }
 }
}
// Palette swatches are drawn from the actual shell geometry.
export function swatch(type,color){
 const tile=document.createElement('canvas');tile.width=tile.height=96
 const c=tile.getContext('2d');c.translate(48,48);c.globalCompositeOperation='lighter'
 const spark=(x,y,ink=color,_,size=1)=>{
  c.fillStyle=ink;c.beginPath();c.arc(x*32,y*32,size*1.8,0,tau);c.fill()
 }
 if(type>3)petal(type,spark)
 else if(type===3){
  c.strokeStyle=color;c.lineWidth=3;c.beginPath()
  for(const [x,y] of [[-1,.25],[-.61,-.46],[0,.17],[.55,-.65],[.91,.73],[.1,.53],[0,.17]]){
   c.lineTo(x*32,y*32)
  }
  c.stroke()
  for(const [x,y] of [[-1,.25],[-.61,-.46],[0,.17],[.55,-.65],[.91,.73],[.1,.53]])spark(x,y,color,0,3)
 }else for(let i=0;i<64;i++){
  const a=tau*i/64
  if(type===2)spark(sin(a)**3,-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16,color,0,1.8)
  if(type===1&&!(i%4))spark(cos(a*7)*.82,sin(a)*.97,color,0,2)
  if(!type&&!(i%4))for(let r of [.43,.68,.96])spark(r*cos(a),r*sin(a),color,0,r*2.1)
 }
 return tile.toDataURL()
}
