import {petal,shades} from './feast-petal.js'
import {school,clamp} from './atlas.js'
const {PI,sin,cos,exp,random,min,max,round}=Math,tau=PI*2
const colors=['#ffce68','#63fff9','#ff93bb','#e7cdff','#ddfa88']
const sparkles=Array.from({length:122},()=>[random(),random(),random()*6,random()*1.65+.25])
const flares=new Map()
function radiant(color){
 if(flares.has(color))return flares.get(color)
 const brush=document.createElement('canvas');brush.width=brush.height=40
 const c=brush.getContext('2d'),g=c.createRadialGradient(20,20,0,20,20,20)
 g.addColorStop(0,'#ffffee');g.addColorStop(.09,'#fffdd7');g.addColorStop(.2,color);g.addColorStop(.54,color+'40');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(0,0,40,40);if(flares.size>88)flares.clear();flares.set(color,brush);return brush
}
// The three stretches of open sea are separated by the bow, the whale and headlands.
// Use the same image-space coordinates for landscape, portrait and the exported postcard.
const shoreline=[[0,.79],[.287,.745],[.416,.715],[.44,.672],[.8,.672],[.845,.733],[1,.82],[1,1],[.627,1],[.565,.879],[.535,.788],[.5,.728],[.471,.768],[.452,.852],[.422,.829],[.426,.755],[.402,.783],[.393,.91],[.34,1],[0,1]]
export const flight=.53
export function stage(canvas,s,art,callers,reduced){
 const c=canvas.getContext('2d'),mirror=document.createElement('canvas'),mc=mirror.getContext('2d')
 const guests=school.filter(site=>s.milestones[site.id]?.victory)
 const custom=guests.length>=2?{pts:guests.map(a=>[.5+.43*cos(a.i*tau/6),.5+.43*sin(a.i*tau/6)]),lines:guests.slice(1).map((a,i)=>[i,i+1])}:null
 let w,h,rw,rh,left,top,horizon,sea,lamps,dpi,particles=[],connections=[],rockets=[],clock=0
 const dye=/^#[0-9a-f]{6}$/i.test(s.color)&&s.color
 const paint=p=>p.b===0&&dye||p.b>=4&&shades[p.b]||colors[p.c]||colors[0]
 function resize(){
  w=innerWidth;h=innerHeight;dpi=min(2,devicePixelRatio)
  canvas.width=w*dpi;canvas.height=h*dpi;c.setTransform(dpi,0,0,dpi,0,0)
  const k=max(w/art.width,h/art.height)
  rw=art.width*k;rh=art.height*k;left=(w-rw)*(w<h?.34:.5);top=(h-rh)*.5
  horizon=top+.672*rh
  sea=new Path2D()
  for(const [x,y] of shoreline)sea.lineTo(left+x*rw,top+y*rh)
  sea.closePath()
  lamps=new Path2D()
  lamps.rect(0,0,w,h)
  for(const [x,y,r] of [[.103,.91,.024],[.211,.803,.012],[.303,.753,.007],[.69,.738,.009],[.762,.78,.011],[.808,.836,.015]]){
   lamps.moveTo(left+rw*(x+r),top+rh*y)
   lamps.ellipse(left+rw*x,top+rh*y,rw*r,rh*r*1.9,0,0,tau)
  }
  mirror.width=min(1024,w);mirror.height=round(mirror.width*horizon/w)
  canvas.parentNode.style.backgroundPosition=w<h?'34% center':'center'
 }
 function photo(){
  const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height
  const ctx=out.getContext('2d')
  ctx.drawImage(art,left*dpi,top*dpi,rw*dpi,rh*dpi);ctx.drawImage(canvas,0,0)
  return out.toDataURL('image/jpeg',.96)
 }
 function flash(x,y,r,color){
  let g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(.35,color+'50');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function bloom(p,lag){
  const type=p.b,color=paint(p)
  const unit=clamp(min(w,h)/765,.43,1.25)
  const r=clamp(min(w,h)*.156,42,187)*(type===1?.76:1)
  const put=(u,v,tint,delay=0,size=1,g=4,friction=3.75,life=2.28,spin=0,ink=true)=>{
   particles.push({p,age:lag-delay,vx:r*u,vy:r*v,t:life+random()*.26,friction,g:g*unit,color:tint,r:size*unit*(.86+.66*random()),ink,spin})
  }
  if(type>=4)petal(type,put)
  if(type>=2)for(let j=0;j<32;j++){
   const a=tau*j/32,r=.43+random()*.84
   put(r*cos(a),r*sin(a),j%3?color:'#ffdda1',0,.78,47,2.44,.84)
  }
  if(type===3){
   const figure=custom||{pts:[[.03,.35],[.24,.18],[.36,.58],[.58,.38],[.76,.46],[.92,.2],[.87,.74]],lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,4]]}
   const pts=figure.pts.map(([xx,yy])=>[(xx-.5)*r*2.2,(yy-.5)*r*1.65])
   connections.push({age:lag,pts,lines:figure.lines,p})
  }
  const n=type>=4?0:[124,48,89,20][type]
  for(let j=0;j<n;j++){
   let a=tau*j/n,v=(j%3===1?.56+random()*.13:1)*(.82+random()*.21),vx=cos(a)*v,vy=sin(a)*v
   if(type===2){vx=sin(a)**3;vy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16}
   if(type===1){vx*=.62;vy=random()-.77}
   put(vx,vy,j%5?color:'#ffffca',0,.86+random()*.91,type===1?33:type===2?13:26,type===1?.84:2.75,1.63+random()*.7,0,false)
  }
 }
 function launch(p,wait=flight){
  const offset=(p.x-.5)*.38+(p.x>.5?-.05:.05)
  rockets.push({p,age:-wait,color:paint(p),offset,trail:random()*6})
 }
 function firework(f){
  const {p,age,color,offset,trail}=f,x=p.x*w,y=p.y*h
  const t=1+age/flight,glide=t=>1-(1-t)**1.54
  const dx=t=>x-(1-t)*offset*w+sin(t*PI)*cos(trail)*min(26,w*.04)
  const dy=t=>horizon+(y-horizon)*glide(t)
  if(!reduced&&age<.48){
   const u=clamp(t,0,1)
   for(let i=0;i<34;i++){
    const a=u-i*.029
    if(a<=0)break
    const fade=max(0,1-(t-a)/.94)**1.46
    c.globalAlpha=fade;c.lineWidth=i<4?2.25:1.55;c.strokeStyle=i<9?'#fff4ac':color
    c.beginPath();c.moveTo(dx(a),dy(a));c.lineTo(dx(max(0,a-.03)),dy(max(0,a-.03)));c.stroke()
    const z=i*8+trail,sz=3+5*fade
    c.globalAlpha=fade*(.64+.34*cos(clock*18+z))
    c.drawImage(radiant(color),dx(a)-8,dy(a)-8,16,16)
    c.drawImage(radiant(color),dx(a)+sin(z)*10-sz/2,dy(a)+cos(z*3)*14-sz/2,sz,sz)
   }
   if(age<0){
    c.globalAlpha=.87;flash(dx(u),dy(u),24,color)
    c.drawImage(radiant('#ffe587'),dx(u)-13,dy(u)-13,26,26)
   }
  }
  if(age>=0){
   c.globalAlpha=(reduced?.14:.32)*max(0,1-age/1.2)
   flash(x,y,min(w,h)*(.16+.15*age),color)
   if(!reduced&&age<.25)c.drawImage(radiant('#ffedaf'),x-47,y-47,94,94)
  }
 }
 function reflections(){
  if(!rockets.length&&!particles.length&&!connections.length||horizon>=h)return
  const mw=mirror.width,mh=mirror.height,depth=h-horizon
  mc.clearRect(0,0,mw,mh)
  mc.drawImage(canvas,0,0,canvas.width,horizon*dpi,0,0,mw,mh)
  c.save();c.clip(sea);c.clip(lamps,'evenodd')
  c.globalCompositeOperation='source-over';c.globalAlpha=.12*clamp(particles.length/180)
  c.fillStyle='#00113b';c.fillRect(0,horizon,w,depth)
  c.globalCompositeOperation='lighter'
  // Reflect the sky in short horizontal facets. The farther from the horizon,
  // the wider the ripples and the longer the broken bands of coloured light.
  const t=reduced?0:clock,step=max(1.75,depth/105)
  for(let v=0;v<depth;v+=step){
   const z=v/depth,phase=sin(v*.194-t*2.3)+sin(v*2.031+t*1.9)+sin(v*.89+t*1.6)
   const shift=(.8+z*3.8)*phase,rough=.5+.5*sin(v*5.31+t*2.8)
   const sample=clamp((1-z)*mh+phase*(1.8+3*z),0,mh-3)
   c.globalAlpha=.48+.51*rough
   c.drawImage(mirror,0,sample,mw,3,shift,horizon+v,w,step+.4)
   c.globalAlpha=.58
   c.drawImage(mirror,0,sample,mw,3,shift+3*rough,horizon+v,w,step+1.5)
  }
  for(const f of rockets){
   const a=f.age
   if(a<0)continue
   const fade=max(0,min(a*3,1,1.62-a)),x=f.p.x*w
   c.globalAlpha=fade*.4
   flash(x,horizon+depth*.47,depth*.78,f.color)
   for(let i=0;i<52;i++){
    const s=i*3.792+f.trail,v=.99*i/52,off=sin(s+t*1.68)+cos(s*3-t)
    const k=(5+v*16)*(.63+.32*sin(3*s+t))
    c.globalAlpha=fade*(.1+.65*(1+cos(s*2+t*2.5))*.5)
    c.fillStyle=i%5?f.color:'#ffeabc'
    c.fillRect(x+off*(3+27*v)-k,horizon+depth*v,k*2,i%3?1:2)
   }
  }
  c.restore()
 }
 function draw(dt){
  clock+=dt
  c.clearRect(0,0,w,h);c.save()
  const time=reduced?0:clock
  for(let [x,y,a,r] of sparkles){
   c.globalAlpha=.5+.42*sin(time*1.8+a)
   c.fillStyle='#fff3be';c.beginPath();c.arc(x*w,y*h*.63,r*.7,0,tau);c.fill()
  }
  c.globalAlpha=1
  const rad=clamp(w*.028,19,33)
  for(let i=0;i<callers.length;i++){
   const f=callers[i],x=w*(.074+i*.21),y=h*(.5+.062*cos(i*1.4+time*.43))
   flash(x,y,rad*1.27,f.color)
   c.fillStyle='#ffde9a';c.beginPath();c.moveTo(x,y-rad*.6);c.lineTo(x+rad*.39,y);c.lineTo(x,y+rad*.6);c.lineTo(x-rad*.39,y);c.fill()
  }
  guests.forEach((id,j)=>{
   const x=w*(.5+(j-(guests.length-1)*.5)*min(.128,93/w)),y=h*.655+sin(time*1.34+j*1.3)*6
   flash(x,y,rad*1.87,'#ffc370')
   c.fillStyle='#ffd694';c.beginPath();c.ellipse(x,y,rad*.87,rad*1.06,0,0,tau);c.fill()
   c.fillStyle='#863d21';c.font='bold '+rad+'px serif';c.textAlign='center';c.fillText(id.sign,x,y+rad*.35)
   for(let d of [-1,1])c.fillRect(x-rad*.45,y+d*rad-rad*.11,rad*.9,.19*rad)
  })
  c.globalCompositeOperation='lighter';c.lineCap='round'
  particles=particles.filter(p=>(p.age+=dt)<p.t)
  for(let f of rockets){
   f.age+=dt
   if(f.age< -flight)continue
   if(f.age>=0&&!f.burst){bloom(f.p,f.age);f.burst=true}
   firework(f)
  }
  rockets=rockets.filter(f=>f.age<1.62)
  for(let b of connections){
   b.age+=dt;c.globalAlpha=clamp(min(b.age*3,2.5-b.age),0,1)
   c.strokeStyle='#ffe7a6';c.lineWidth=1.7;c.beginPath()
   c.save();c.translate(b.p.x*w,b.p.y*h)
   for(let [i,j] of b.lines){c.moveTo(...b.pts[i]);c.lineTo(...b.pts[j])}
   c.stroke()
   for(let [x,y] of b.pts)flash(x,y,12,'#fff1a6')
   c.restore()
  }
  connections=connections.filter(b=>b.age<2.5)
  // Thin older shells first during dense 4-part chords. Do not clip the newest design.
  const budget=w<550?1800:2800
  if(particles.length>budget)particles.splice(0,particles.length-budget)
  for(let p of particles){
   const a=p.age,fade=max(0,1-a/p.t)
   if(a<0)continue
   const stop=(1-exp(-a*p.friction))*(reduced?(p.ink?.8:.54):1)
   const twist=reduced?0:p.spin*a,cs=cos(twist),sn=sin(twist)
   const x=p.p.x*w+stop*(p.vx*cs-p.vy*sn),y=p.p.y*h+stop*(p.vy*cs+p.vx*sn)+a*a*p.g
   let spread=min(stop,(.16+.07*sin(p.vx))*fade*exp(-a*.98))
   if(p.ink)spread*=.28
   const size=p.r*(p.ink?7+2.6*fade:6.4+3.3*fade)
   c.globalAlpha=min(1,fade*1.55)**1.68*(reduced?.88:.82+.18*cos(18*a+p.vx))*(p.ink?clamp(a*3.6,.07,1):1)
   c.drawImage(radiant(p.color),x-size/2,y-size/2,size,size)
   if(p.ink&&!reduced&&sin(p.vx*13+p.vy*61)>.91){
    const shine=sin(a*4.9+p.vy)**10,size=p.r*(1+shine*6)
    c.globalAlpha*=shine
    c.fillStyle='#fff9c8';c.fillRect(x-size,y-.47,2*size,.94);c.fillRect(x-.47,y-size,.94,2*size)
   }
   if((!p.ink||a<.65||p.g>30)&&!reduced){
    c.strokeStyle=p.color;c.lineWidth=p.r*.87;c.globalAlpha=fade*(p.ink?.64:.91)
    c.beginPath();c.moveTo(x,y);c.lineTo(x-p.vx*spread,y-p.vy*spread-p.g*a*.09);c.stroke()
   }
   if(!reduced&&p.friction>1&&(!p.ink||p.g>30)){
    c.fillStyle='#ffedaf'
    for(let k=1;k<=3;k++){
     const step=spread*k*.37
     c.globalAlpha=fade*(1-k*.18)*(.48+.4*cos(a*8+k*p.vy))
     c.fillRect(x-step*p.vx+2*cos(k+p.vy),y-step*p.vy-p.g*a*.035*k,1.6,1.6)
    }
   }
  }
  reflections();c.restore()
 }
 resize()
 return {launch,draw,resize,photo,paint,custom,reset(){rockets=[];particles=[];connections=[]}}
}
