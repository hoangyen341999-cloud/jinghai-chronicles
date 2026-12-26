// A suspended six-sided gauze lantern. The camera crosses its path between
// paintings. All sizes, including the hanging cords, are in lantern radii.
const {sin,cos,PI,min,max,abs,sqrt}=Math
const clamp=x=>max(0,min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const mix=(a,b,t)=>a+(b-a)*t
function glow(c,x,y,r,colors){
 const gradient=c.createRadialGradient(x,y,0,x,y,r)
 colors.forEach((v,i)=>gradient.addColorStop(i/(colors.length-1),v))
 return gradient
}
function star(c,x,y,r,alpha){
 if(alpha<=.01)return
 c.globalAlpha=alpha;c.fillStyle='#fffbe8'
 c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y,x,y-1.58*r)
 c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+1.58*r)
 c.quadraticCurveTo(x,y,x-r,y);c.fill()
 c.globalAlpha=1
}
function palaceLamp(c,x,y,r,t,alpha,detail){
 if(r<.8||alpha<.01)return
 c.save()
 c.translate(x,y);c.rotate(.1*sin(t*2.2)-.06)
 const pitch=-.17+.25*sin(t*1.23),angle=t*.81+sin(t)*.22
 const project=(u,v,w)=>{
  const depth=w*cos(pitch)-v*sin(pitch),k=r*6/(6-depth)
  return [u*k,(v*cos(pitch)+w*sin(pitch))*k,depth]
 }
 const ring=(i,h,width)=>{
  const a=i*PI/3+angle
  return project(sin(a)*width,h,cos(a)*width)
 }
 const line=(points,color,width,fill)=>{
  c.beginPath()
  for(const p of points)c.lineTo(p[0],p[1])
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(width){c.strokeStyle=color;c.lineWidth=width*r;c.stroke()}
 }
 c.lineCap='round';c.lineJoin='round'
 c.globalAlpha=alpha*(.94+.06*sin(t*12))
 c.fillStyle=glow(c,0,0,r*3.7,['#fffce0','#ffb4389e','#ff882937','#ff7d1e13','#ff7d1e00'])
 c.fillRect(-4*r,-4*r,8*r,8*r)
 if(!detail){
  c.fillStyle='#ffcc5e';c.fillRect(-r,-1.15*r,2*r,2.3*r)
  c.fillStyle='#fffde5';c.fillRect(-.77*r,-.93*r,1.54*r,1.9*r)
  c.restore();return
 }
 c.globalAlpha=alpha
 const gold=c.createLinearGradient(-r,0,r,0)
 ;['#a33d11','#ffb52c','#ffeb8f','#b74913','#ffd37f'].forEach((v,i)=>gold.addColorStop(i/4,v))
 const panel=glow(c,.1*r,.18*r,r*1.74,['#fffee0','#fff882','#ffb72f','#d53711'])
 const tassel=(p,h,q)=>{
  const a=t*2.6+q
  for(let j=-3;j<=3;j++){
   const thread=seq(12,i=>{
    const v=i/11
    return [p[0]+r*h*(sin(a-1.22*v)*.13*v+j*.017*v+v*v*.14),p[1]+r*h*v*(.93+.04*sin(j))]
   })
   line(thread,j%3===0?'#ffd978':j%2?'#dc4314':'#a52611',.017)
  }
  const xx=p[0]+.024*r*h*sin(a),yy=p[1]+r*h*.17
  c.fillStyle=gold;c.beginPath();c.arc(xx,yy,r*.082,0,PI*2);c.fill()
 }
 const sides=seq(6,i=>[i,cos(angle+(i+.5)*PI/3)]).sort((a,b)=>a[1]-b[1])
 for(let i=0;i<6;i++)tassel(ring(i,1,.96),.59,i*.41)
 tassel(project(0,1.26,0),1.09,0)
 const cap=(h,a,H,b,fill)=>{
  for(const [i] of sides){
   line([ring(i,h,a),ring(i+1,h,a),ring(i+1,H,b),ring(i,H,b)],'#a23714',.012,fill)
  }
 }
 cap(1.28,.19,1,.89,'#bb3917')
 cap(1.28,.2,1.36,.18,gold)
 cap(1.1,.64,1,.95,gold)
 for(const [i,z] of sides){
  const pt=(u,h)=>{
   const a=ring(i,h,.88),b=ring(i+1,h,.88)
   return [mix(a[0],b[0],u),mix(a[1],b[1],u)]
  }
  const face=[pt(0,-1),pt(1,-1),pt(1,1),pt(0,1)]
  line(face,'#a13010',.055,panel)
  if(z<.05)continue
  if(z<.78)line(face,null,0,'#fc631642')
  for(const d of [-1,1]){
   line([pt(.06,d*.94),pt(.94,d*.94)],'#971c0f',.064)
   line([pt(.05,d*.85),pt(.95,d*.85)],'#d96c1b',.024)
   for(const side of [0,1]){
    const p=(u,v)=>pt(side?1-u:u,d*v)
    line([p(.055,.85),p(.055,.34),p(.14,.43),p(.14,.61),p(.3,.61),p(.3,.78),p(.5,.64)],'#eb7718',.023)
    line([p(.42,.81),p(.18,.81),p(.18,.7)],'#fb9c22',.021)
   }
  }
  const circle=seq(35,j=>pt(.5+.29*sin(j*PI/17),.29*cos(j*PI/17)))
  line(circle,'#ed8b21',.018)
  for(const d of [-1,1]){
   line([pt(.5,.2),pt(.5+d*.24,-.05),pt(.5+d*.12,-.04),pt(.5,-.21)],'#e78212',.019,'#ffb02c')
  }
  line([pt(0,-1),pt(0,1)],'#973011',.059)
  line([pt(.022,-1),pt(.022,1)],'#ffe58a',.012)
 }
 cap(.96,1.03,1.035,1,gold)
 cap(-1,.89,-1.055,1.06,gold)
 cap(-1.055,1.06,-1.25,.47,'#98311a')
 cap(-1.25,.47,-1.43,.14,gold)
 for(let i=0;i<6;i++){
  if(ring(i,0,1)[2]<-.42)continue
  line([ring(i,-1.43,.14),ring(i,-1.25,.47),ring(i,-1.07,1.09),ring(i,-1.14,1.18)],'#ffcd65',.029)
  const p=ring(i,-1.08,1.1)
  star(c,p[0],p[1],r*.125,alpha*(.6+.4*sin(5*t+i)))
  c.globalAlpha=alpha
 }
 const pin=project(0,-1.49,0)
 c.fillStyle=gold;c.beginPath();c.arc(pin[0],pin[1],r*.095,0,PI*2);c.fill()
 c.fillStyle=glow(c,0,0,1.65*r,['#ffffa150','#fff7932a','#fff08a00'])
 c.fillRect(-2*r,-2*r,4*r,4*r)
 c.restore()
}

export function playLights(canvas,reduced){
 const c=canvas.getContext('2d'),root=canvas.parentNode
 const sky=root.querySelector('.yunSky'),logo=root.querySelector('.yunLogo'),line=root.querySelector('.yunLine')
 let seed=51055,staticFrame
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const sparks=seq(224,()=>[random(),random(),random(),random()*6.28])
 const dust=document.createElement('canvas')
 dust.width=dust.height=48
 const dot=dust.getContext('2d')
 dot.fillStyle=glow(dot,24,24,24,['#ffffff','#fff0acbb','#ffb12a52','#ff8a1825','#ff800000'])
 dot.fillRect(0,0,48,48)
 const heat=document.createElement('canvas')
 heat.width=heat.height=48;const fire=heat.getContext('2d')
 fire.fillStyle=glow(fire,24,24,24,['#fff6b5','#ffa21a','#fd48145c','#ff3b0020','#ff3b0000'])
 fire.fillRect(0,0,48,48)
 const aura=(x,y,r,a=1,burn=false)=>{
  c.globalAlpha=clamp(a);c.drawImage(burn?heat:dust,x-r,y-r,2*r,2*r);c.globalAlpha=1
 }
 const lampPoint=(t,w,h,phone)=>{
  const u=ease((t-4.15)/5.8),v=(t-4.45)/4.85
  const x=mix(phone?.42:.31,phone?.57:.74,u)+u*.06*sin(v*5.4)
  const y=mix(.53,.34,u)-.09*sin(v*4.1)
  const z=mix(8.5,.95,1-(1-clamp(v))**2)
  return [w*x,h*y,min(w*.12,h*.084)/z]
 }
 function cinema(w,h,t,phone){
  const sky1=ease((t-4.02)/.9),sky2=ease((t-8.73)/.92)
  const title=(1-ease((t-3.6)/.85))*(.15+.85*ease(t/.82))
  const a=1-ease((t-13.55)/.85)
  const still=reduced
  const [day,night,war]=sky.children
  const b=still?0:ease(t/5.35)
  day.style.transform='scale('+(1.16-.16*b)+')'
  day.style.transformOrigin=phone?'37% 57%':'63% 51%'
  night.style.opacity=sky1
  night.style.transform='scale('+(1+(still?0:.275*ease((t-3.94)/5.9)))+')'
  night.style.transformOrigin=phone?'38% 56%':'40% 49%'
  war.style.opacity=sky2
  war.style.transform='scale('+(1+(still?0:.22*(1-ease((t-8.6)/6))))+')'
  war.style.transformOrigin='65% 48%'
  const scene=root.querySelector('.yunCinema')
  scene.style.setProperty('--y-brand',title)
  scene.style.opacity=a
  logo.style.opacity=title
  logo.style.transform='translate(-50%,-50%) scale('+(still?1:.94+.075*ease(t/2.35))+')'
  const cap= t<4.45?ease((t-.45)/.68)*(1-ease((t-3.63)/.65)):t<9.15?ease((t-4.68)/.63)*(1-ease((t-8.5)/.6)):ease((t-9.57)/.82)
  line.style.opacity=cap
  line.style.transform='translateY('+(still?0:8-8*cap)+'px)'
  if(still)return
  if(t<4.93){
   const u=ease(t/4.8)
   const k=1.16-.16*b
   // Track the constellations on the whale's brow through the lens pull.
   const aspect=phone?941/1672:1672/941,sw=max(w,h*aspect),sh=sw/aspect
   const cx=phone?.37:.63,cy=phone?.57:.51
   const point=(x,y)=>[cx*w+((w-sw)*.5+x*sw-cx*w)*k,cy*h+((h-sh)*.5+y*sh-cy*h)*k]
   const chain=phone?[[.15,.468],[.24,.484],[.32,.465],[.4,.478],[.48,.506],[.59,.523]]:[[.329,.365],[.407,.321],[.48,.336],[.526,.39],[.589,.438],[.646,.407],[.712,.452]]
   for(const [j,p] of chain.entries()){
    const [x,y]=point(...p),q=clamp(1-abs(t*.44-j*.235-.36)*3.7)*(1-sky1)
    aura(x,y,37,q*.6);star(c,x,y,17*q,q)
   }
   const [x,y]=point(...(phone?[.38,.51]:[.57,.388]))
   aura(x,y,h*.068,clamp(1-abs(t-3.85)*1.24)*.7)
   // Gulls bank over the sea on different depth planes.
   c.strokeStyle='#fffcee';c.lineCap='round'
   for(let i=0;i<7;i++){
    const f=i/7,r=h*(.005+.006*f)
    const x=w*(-.04+.19*f+.21*u),y=h*((phone?.69:.715)+.03*sin(i*7.4)-.113*u)
    const lift=r*(.64*cos(t*4.7+i*2)-.21)
    c.lineWidth=max(1,r*.21);c.globalAlpha=(1-sky1)*.85
    c.beginPath();c.moveTo(x-r,y+lift);c.quadraticCurveTo(x-r*.47,y+lift*.92,x,y)
    c.quadraticCurveTo(x+r*.58,y+lift*.7,x+r,y+lift*.9);c.stroke()
   }
   c.globalAlpha=1
  }
  if(t>4&&t<9.7){
   const opacity=sky1*(1-sky2)
   for(let i=0;i<28;i++){
    const [x,y,z,ph]=sparks[i]
    const v=(y*1.2+((t-4)*.07+.06*sin(ph))*(z+.3))%1.3
    palaceLamp(c,w*(x+.035*sin(t+ph)),h*(.77-v),h*(.0015+.005*z),t+ph,opacity*ease(v*6)*.81,false)
   }
   for(let j=0;j<70;j++){
    const [,y,z,ph]=sparks[j],q=t-y*1.6
    const [x,h0,r]=lampPoint(q,w,h,phone)
    aura(x+sin(q*4+ph)*r*.67,h0+cos(q*5+ph)*r*.8,2+5*z,(1-y)*opacity)
   }
   const [x,y,r]=lampPoint(t,w,h,phone)
   palaceLamp(c,x,y,r,t-4.45,opacity,true)
  }
  if(t>8.4&&t<10.2){
   const f=clamp(1-abs(t-9.17)*1.46)
   c.fillStyle=glow(c,w*.64,h*.42,max(w,h)*(.1+f*.68),['#fffbf1e6','#ffda9679','#ffac461d','#f8883000'])
   c.globalAlpha=f;c.fillRect(0,0,w,h);c.globalAlpha=1
  }
  if(t>9){
   for(let i=0;i<13;i++){
    const [x,y,z,ph]=sparks[i],s=(t-9-y*3.4)*1.6
    if(s<0||s>1)continue
    const px=w*(.94-.68*s+x*.24),py=h*(s*.65+.2*z-.17),q=sin(s*PI)*a
    const streak=c.createLinearGradient(px,py,px+w*.17,py-h*.1625)
    streak.addColorStop(0,'#fffded');streak.addColorStop(.18,'#ffd686bd');streak.addColorStop(1,'#ff905500')
    c.strokeStyle=streak;c.lineWidth=1.4+z;c.globalAlpha=q;c.beginPath();c.moveTo(px,py);c.lineTo(px+w*.17,py-h*.1625);c.stroke()
    aura(px,py,16+ph,q,true)
   }
  }
 }
 return (step,time,mode)=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const stamp=[step,mode,w,h].join()
  if(reduced&&step!=='intro'&&staticFrame===stamp)return
  staticFrame=stamp
  const scale=min(devicePixelRatio,1.6,sqrt(2200000/(w*h)))
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
   c.setTransform(scale,0,0,scale,0,0)
  }
  c.clearRect(0,0,w,h)
  const film=step==='intro',cast=step==='cast',phone=w/h<=.9
  if(film)cinema(w,h,time,phone)
  const t=reduced?2.3:time,tk=film?1-ease((t-13.6)/.8):1
  const night=film&&t>=4.5&&t<=9.2
  const count=film?200:100
  for(let i=0;i<count;i++){
   const [x,y,z,ph]=sparks[i]
   const siege=film?t>9.2:!cast&&(phone?y>.5:x>.5)
   const rate=siege?.107:film?.046:.018
   const v=1-((1-y+t*rate*(z+.3))%1)
   const px=(x+.021*sin(t+ph+v*4))*w
   const py=(film||cast||!phone?v:((y>.5?.5:0)+v*.5))*h
   if(cast&&(phone?py>.44*h||abs(px/w-.5)<.2:px>w*.52||abs(px/w-.3)<.12&&v<.6))continue
   const flicker=.5+.5*sin(t*(1+2*z)+ph)
   const a=tk*(.16+flicker*.84)*sin(v*PI)
   if(siege){
    c.fillStyle=i%3?'#ffb34e':'#ffef89';c.globalAlpha=a
    c.beginPath();c.ellipse(px,py,.5+z,1+z*z*3,ph+t,0,2*PI);c.fill()
   }
   aura(px,py,1.3+z*z*(siege?9:6),a,siege)
   if(i%11===0)star(c,px,py,z*(night?9:6),a)
  }
 }
}
