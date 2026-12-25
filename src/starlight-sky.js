import {TAU,random,clamp,smooth,mix} from './atlas.js'
const {min,max,sin,cos,sqrt,pow,exp,floor}=Math
const gold='#ffbe78',ice='#a3edff'

function starscape(canvas,w,h){
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 // Bake the dust lanes only when the projection changes. All positions are
 // seeded, so the same sky is still there when the adventurer returns.
 const rng=random(72481),field=Float32Array.from({length:65536},rng)
 function noise(x,y){
  const a=floor(x),b=floor(y),u=x-a,v=y-b,r=b*256+a
  const i=u*u*(3-2*u),j=v*v*(3-2*v)
  return mix(mix(field[r&65535],field[(r+1)&65535],i),mix(field[(r+256)&65535],field[(r+257)&65535],i),j)
 }
 function dust(x,y){
  let n=0,k=.52
  for(let i=0;i<7;i++){
   n+=k*noise(x,y);k*=.54
   const a=x*1.66-y*1.31
   y=y*1.66+x*1.31;x=a
  }
  return n
 }
 const nebula=document.createElement('canvas'),scale=min(1,880/w,738/h)
 const cw=nebula.width=Math.ceil(w*scale),ch=nebula.height=Math.ceil(h*scale)
 const c=nebula.getContext('2d'),pic=c.createImageData(cw,ch),data=pic.data
 let i=0
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
  const u=x/cw-.5,v=y/ch-.5
  const X=u*min(1.78,cw/ch),Y=v
  const q=noise(X*3,4+Y*3)
  const a=X*5+3+q,b=Y*5-34+q
  const n=dust(a,b)
  const d=Y+.118+.44*X-.22*(n-.5)-.066*sin(8*X+7*Y)
  const curve=1/(1+d*d*52)
  const f=dust(a*1.87+8*n,b*1.87-4*n)
  const haze=(.045+curve)*(.26+.39*q)*pow(n*.59+f*.41,2)
  const filament=.71*exp(-d*d*72)*pow(max(0,n+.4*f-.33),3)
  const warmth=clamp(.39+.76*X+.55*sin(X*8+Y*2+n*2))
  const dark=clamp(1.21-1.9*(u*u+v*v))
  const glow=exp(-5*(X*X+Y*Y))
  data[i++]=3+dark*(4+glow*5+(39+192*warmth)*haze+249*filament)
  data[i++]=5+dark*(8+glow*19+(185-88*warmth)*haze+287*filament)
  data[i++]=15+dark*(16+glow*25+232*haze+276*filament)
  data[i++]=255
 }
 c.putImageData(pic,0,0)
 ctx.drawImage(nebula,0,0,w,h)
 ctx.globalCompositeOperation='lighter'
 const n=min(24000,Math.floor(w*h*.012))
 for(let k=0;k<n;k++){
  const u=rng()-.5,v=rng()-.5,d=v+.118+.44*u*min(1.78,w/h)
  if(rng()>.17+.84*exp(-d*d*31))continue
  const hot=rng()>.72
  ctx.fillStyle=hot?'#ffcd98':'#caebff'
  const l=rng(),r=(.07+pow(l,8)*.94)*min(1.75,h/800)
  ctx.globalAlpha=.11+.67*pow(rng(),2)
  ctx.fillRect((u+.5)*w,(v+.5)*h,r+.65,r+.65)
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
}

function haze(ctx,x,y,r,color,alpha){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(.22,color+'68');g.addColorStop(.58,color+'1c');g.addColorStop(1,color+'00')
 ctx.globalAlpha=clamp(alpha);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function star(ctx,x,y,len,color,alpha){
 ctx.save();ctx.translate(x,y)
 haze(ctx,0,0,len*1.13,color,.49*alpha)
 ctx.fillStyle=color;ctx.globalAlpha=clamp(alpha)
 for(let i=0;i<4;i++){
  let r=len*(i%2?.87:1)
  ctx.beginPath();ctx.moveTo(-.093*r,0)
  ctx.quadraticCurveTo(-.019*r,.093*r,0,r)
  ctx.quadraticCurveTo(.019*r,.093*r,.093*r,0)
  ctx.fill()
  ctx.rotate(Math.PI/2)
 }
 ctx.fillStyle='#fff9db';ctx.beginPath()
 ctx.arc(0,0,.089*len,0,TAU);ctx.fill();ctx.restore()
}

export function firmament(bg,fx,still){
 const rng=random(579),stars=Array.from({length:234},()=>[rng(),rng(),rng()*TAU,rng(),rng()])
 const ctx=fx.getContext('2d')
 let home=[.5,.485]
 const path=(u,w,h)=>{
  const a=clamp(u),drift=min(w,h)*sin(a*Math.PI)
  const spread=still?.1:1
  return [w*mix(home[0],.5,a)+drift*spread*(-.188*cos(a*4.7)-.063),
   h*mix(home[1],.286,a)+spread*drift*.114*cos(6.28*a)]
 }
 function draw(t,w,h,pin){
  if(bg.width!==w||bg.height!==h){
   starscape(bg,w,h)
   fx.width=w;fx.height=h
  }
  const size=min(h,w*1.25),unit=max(.54,size/880)
  ctx.clearRect(0,0,w,h)
  ctx.globalCompositeOperation='lighter'
  for(const [x,y,p,a,b] of stars){
   const r=.6+pow(b,8)*2.56,ty=still?0:t
   const glow=.55+.31*sin(p+ty*(.6+1.85*a))
   const px=x*w,py=(y+max(0,ty-11)*.005*(1-smooth((ty-12)/6))*(a+.2))*h
   if(b>.947)star(ctx,px,py,r*unit*3,a>.2?ice:gold,glow)
   else {ctx.globalAlpha=glow;ctx.fillStyle=a>.2?ice:gold;ctx.beginPath();ctx.arc(px,py,r*unit,0,TAU);ctx.fill()}
  }
  if(pin){
   // The outline stays legible while the last light passes the open palms,
   // the breast and finally the brow. Each mark follows its actual joint.
   const pulse=(points,time,r)=>{
    const value=exp(-(((time-t)/.26)**2))
    if(value<.015)return
    for(const [x,y] of points){
     haze(ctx,x*w,y*h,r*size,'#ff9442',.64*value)
     star(ctx,x*w,y*h,r*.39*size,'#fffacf',value)
    }
   }
   pulse(pin.hands,8.28,.079)
   pulse([pin.heart],9.08,.099)
   if(t<11.88)home=[pin.brow[0],pin.brow[1]+.102*smooth((t-10.76)/1.12)]
  }
  const rise=smooth((t-12.16)/3.06),awake=smooth((t-10.53)/1.16)
  if(!awake)return
  const light=still?.86:.84+.16*sin(t*3.13)
  const [x,y]=path(rise,w,h)
  if(!still&&t<12.4){
   const fold=smooth((t-10.53)/1.66)
   for(const [a,b,p,s] of stars){
    const angle=p+fold*3.9
    const rad=size*(.13+.36*a)*(1-fold)
    const xx=x+rad*Math.sin(angle),yy=y+rad*(Math.cos(angle)-.54)
    ctx.fillStyle=s>.62?ice:gold;ctx.globalAlpha=clamp(awake*smooth((1-fold)*6)*(.28+.7*b))
    ctx.beginPath();ctx.arc(xx,yy,(.45+1.28*s)*unit,0,TAU);ctx.fill()
   }
  }
  if(!still&&t>12&&t<16.5){
   for(let j=0;j<141;j++){
    const f=j/140,tail=smooth((t-12.16-f*.86)/3.06),dist=(rise-tail)*size
    const [a,b]=path(tail,w,h)
    const r=(.28+.82*sin(f*399)**2)*(1-f)*unit
    ctx.globalAlpha=.83*(1-f)*smooth(dist/6);ctx.fillStyle=j%3?'#ffd199':'#b3f7ff'
    ctx.beginPath();ctx.arc(a+sin(j*4.78)*dist*f*.16,b+cos(j*7.11)*dist*f*.073,1.85*r,0,TAU);ctx.fill()
   }
   for(let i=1;i<29;i++){
    const a=smooth((t-12.16-i*.016)/3.06),[xx,yy]=path(a,w,h)
    haze(ctx,xx,yy,size*.026,'#f88a39',.29*(1-i/29)*smooth((rise-a)*18))
   }
  }
  const burst=still?0:exp(-(((t-15.19)/.39)**2))
  const r=(.055+.036*burst)*size*light
  haze(ctx,x,y,size*(.15+.13*burst),gold,awake*(.35+.4*burst))
  haze(ctx,x,y,r*2,'#ff872c',.59*awake*light)
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4)
  star(ctx,0,0,.57*r,gold,awake*.85)
  ctx.restore()
  star(ctx,x,y,r,'#fff5ca',awake)
  const group=smooth((t-15.2)/1.05)
  if(group>0){
   const points=[[-.315,.06],[-.241,-.067],[-.127,-.04],[0,0],[.072,.101],[.195,.026],[.245,-.092]]
   const w0=min(w,size*1.32)
   ctx.globalAlpha=group*.19;ctx.strokeStyle='#ffdec2';ctx.lineWidth=.79*unit;ctx.beginPath()
   points.forEach(([a,b])=>ctx.lineTo(x+a*w0,y+b*size))
   ctx.stroke()
   points.forEach(([a,b],i)=>{if(a)star(ctx,x+a*w0,y+b*size,size*(.006+.013*(i%3)*.5),'#ffe3b0',group*(.75+.17*sin(i+(still?1:t))))})
  }
 }
 return {draw}
}

