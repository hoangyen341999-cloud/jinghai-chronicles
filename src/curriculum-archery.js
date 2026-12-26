import {volleys,targetAt,shot,aimPoint} from './curriculum-rules.js'
import {clamp} from './atlas.js'
import {touchSight} from './bow-sight.js'

const tau=2*Math.PI
const range=(c,x,y,r,color,edge,width=1)=>{
 c.beginPath();c.arc(x,y,r,0,tau)
 if(color){c.fillStyle=color;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function path(c,d,ink,w=1,paint){
 const curve=new Path2D(d)
 if(paint){c.fillStyle=paint;c.fill(curve)}
 if(ink){c.lineWidth=w;c.strokeStyle=ink;c.stroke(curve)}
}
function target(c,t,r,lit){
 c.save();c.translate(t.x,t.y)
 path(c,'M-13 8L-22 365 M13 8L22 365','#4e3830',11)
 path(c,'M-15 8L-24 365 M11 8L20 365','#ca9461',3)
 c.shadowColor='#15234694';c.shadowBlur=18;c.shadowOffsetY=7
 range(c,0,0,r+6,'#502e22','#d49249',3)
 c.shadowColor='transparent'
 for(const [i,col] of ['#eac68b','#faf4cd','#346379','#8ba9aa','#fff4c6','#bf4637','#ffe399'].entries()){
  range(c,0,0,r*(1-i*.15),col,i%2?'#362f33aa':'#472d2e',1)
 }
 for(let j=0;j<16;j++){
  c.rotate(tau/16);range(c,0,-r-3,1.6,'#fff3ba')
 }
 range(c,0,0,3,'#963a27')
 if(lit)range(c,0,0,r+16,null,'#ffeb94bd',5)
 c.restore()
}
// Construct the sight line once so string, shaft and first flight frame agree.
export function courseRig(x,y,draw){
 const angle=Math.atan2(x-360,Math.max(35,383-y))
 const tilt=angle*.092,pull=draw?43:21
 const reach=Math.min(99-pull,Math.max(25,Math.hypot(x-360,y-383)-50))
 const at=d=>({x:360+Math.sin(angle)*d,y:383-Math.cos(angle)*d})
 return {angle,tilt,pull,reach,tail:at(-pull),tip:at(reach)}
}
function bow(c,rig,draw,loaded){
 const {angle,tilt,pull,tail,reach}=rig
 const flex=draw?.89:1
 c.save();c.translate(360,383);c.rotate(tilt);c.scale(flex,1);c.translate(0,72)
 const limb='M-275 -83Q-258 -62 -229 -81Q-154 -133 -61 -82Q-32 -69 0 -72Q32 -69 61 -82Q154 -133 229 -81Q258 -62 275 -83'
 const mx=-Math.sin(angle-tilt)*pull/flex,my=-72+Math.cos(angle-tilt)*pull
 const string=`M-274 -83L${mx} ${my}L274 -83`
 path(c,string,'#281d25aa',3)
 path(c,string,'#fff1c4',1.3)
 path(c,limb,'#42222a',19)
 path(c,limb,'#e8b656',15)
 path(c,limb,'#a64826',10)
 path(c,limb,'#592324',6)
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  path(c,'M139 -103Q167 -103 185 -97','#e0ad59',14)
  for(let j=0;j<4;j++)path(c,`M${143+10*j} -96l2 -12`,'#f9e8b2',2)
  path(c,'M221 -86 Q246 -71 264 -79','#285251',9)
  path(c,'M264 -71L281 -92L257 -85Z','#391e25',2,'#f5c86d')
  c.restore()
 }
 path(c,'M-46 -76 Q0 -67 46 -76','#133537',19)
 for(let j=-4;j<=4;j++)path(c,`M${j*10-3} -81l4 17`,'#c9aa76',3)
 c.restore()
 if(loaded)arrow(c,tail.x,tail.y,angle,pull+reach)
}
function arrow(c,x,y,angle,length){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(length/110,length/110)
 path(c,'M0 1V-97','#2b2620',8);path(c,'M-1 1V-97','#dfb974',4)
 path(c,'M0 -110L-9 -86L0 -90L9 -86Z','#212a30',2,'#b4e8e1')
 for(let i=0;i<3;i++)path(c,`M-9 ${1-i*5}l9 -6l9 6`,'#922d27',4)
 c.restore()
}
function cross(c,x,y,color){
 c.save();c.translate(x,y);c.shadowColor='#051b2c';c.shadowBlur=4
 for(const [ink,w] of [['#14313b',5],[color,2]]){
  range(c,0,0,17,null,ink,w)
  path(c,'M-29 0H-11M29 0H11M0 -29V-11M0 29V11',ink,w)
 }
 range(c,0,0,3,color)
 c.restore()
}

export function firing(ctx){
 const {field,phase,n,brief,tell,done,images,play,fail,reduced}=ctx
 const shots=volleys(n,phase)
 if(reduced)for(const a of shots){a.span=0;a.tilt=0}
 let i=0,bulls=0,time=0,misses=0,clock=0,loop=0,stamp=0,pointer=null,flight=null,feedback=null,freeze=false,finished=false
 let magnifier=0
 const aim={x:360,y:212}
 brief(['开弓定准','读旗换风','追上靶影'][phase],'在画面中拖动准星，松手放箭。向上补偿坠落，迎风偏一点。'+(shots[0].span?'移动靶要瞄在前方。':''))
 field.innerHTML=`<div class="cu-shoot"><div class="cu-readout"><span></span><b></b><span></span></div>
 <canvas width="1440" height="880" tabindex="0" aria-label="射场。方向键瞄准，空格放箭"></canvas>
 <div class="cu-shoot-info"><span>刻度每格 20　·　方向键微调，空格发射</span><b></b></div></div>`
 const canvas=field.querySelector('canvas'),c=canvas.getContext('2d')
 function resize(){
  const ratio=clamp(canvas.clientWidth*devicePixelRatio/720,2,3)
  canvas.width=Math.round(720*ratio);canvas.height=Math.round(440*ratio)
  c.setTransform(canvas.width/720,0,0,canvas.height/440,0,0)
  c.lineCap=c.lineJoin='round'
  frame.redraw=true
 }
 const observer=new ResizeObserver(resize)
 observer.observe(canvas)
 resize()
 const q=()=>shots[i]
 const estimate=()=>aimPoint(q(),time)
 function update(){
  const {wind,drop}=q()
  const [windEl,count,fall]=field.querySelector('.cu-readout').children
  windEl.textContent=wind?(wind>0?'风偏 → ':'风偏 ← ')+Math.abs(wind):'无风'
  count.textContent='命中 '+i+' / '+shots.length
  fall.textContent='下坠 ↓ '+drop
  field.querySelector('.cu-shoot-info b').textContent='靶心 '+bulls
  canvas.style.cursor=flight?'wait':'crosshair'
 }
 function paint(){
  const current=q(),t=flight?.t??time,centre=targetAt(current,t)
  const bg=images?.cape
  if(bg?.naturalWidth){
   const width=bg.naturalHeight*720/440
   c.drawImage(bg,(bg.naturalWidth-width)/2,0,width,bg.naturalHeight,0,-36,720,440)
  }
  else{c.fillStyle='#A5CCE0';c.fillRect(0,0,720,440)}
  const shade=c.createLinearGradient(0,0,0,440)
  shade.addColorStop(0,'#0a3a5936');shade.addColorStop(.6,'#9beaf130');shade.addColorStop(1,'#104e69d5')
  c.fillStyle=shade;c.fillRect(0,0,720,440)
  path(c,'M0 364Q115 338 311 354Q502 371 720 339V440H0Z',null,0,'#1f564c')
  path(c,'M0 377Q327 353 720 369V440H0Z',null,0,'#4b8061')
  for(let x of [46,674]){
   path(c,`M${x} 61V387`,'#753b25',8);path(c,`M${x-2} 61V387`,'#ffd079',2)
   range(c,x,60,6,'#f4c474','#945b26',2)
   const flow=clamp(current.wind*(1.12+Math.sin(t*3)*.08),-34,39)||5,dy=current.wind?Math.cos(3*t)*7:42
   path(c,`M${x} 70q${flow*.4} ${dy*.63} ${flow} ${dy}l-8 10l8 6q${-flow*.5} ${-dy*.4} ${-flow} ${-dy+7}Z`,'#ffd68b',1,'#c44f30')
  }
  if(current.span){
   c.save();c.setLineDash([6,6])
   c.beginPath();c.strokeStyle='#faffddd0';c.lineWidth=3
   for(let a=0;a<=80;a++){
    const sample=targetAt(current,a/80*tau/current.speed)
    c.lineTo(sample.x,sample.y)
   }
   c.stroke();c.restore()
  }
  target(c,centre,current.radius,!!feedback?.hit)
  if(!flight){
   const a=estimate()
   if(freeze){
    cross(c,a.x,a.y,'#8ffff0')
    range(c,a.x,a.y,22,null,'#16a998',3)
   }
   if(current.wind||current.drop){
    path(c,`M${aim.x-60} ${aim.y}h120 M${aim.x} ${aim.y-60}v120`,'#172b3cba',1.4)
    for(let d=-60;d<=60;d+=20){
     if(d===0)continue
     path(c,`M${aim.x-4} ${aim.y+d}h8 M${aim.x+d} ${aim.y-4}v8`,'#fffed9',2)
    }
   }
   const draw=pointer!==null
   bow(c,courseRig(aim.x,aim.y,draw),draw,true)
   if(magnifier&&draw)touchSight(c,canvas,aim.x,aim.y,720,440,magnifier)
   cross(c,aim.x,aim.y,'#fff2a8')
  }else{
   const end=flight.result
   const fraction=Math.min(1,(flight.t-flight.start)/current.flight)
   bow(c,courseRig(aim.x,aim.y,false),false,false)
   const tip=flight.tip
   const trail=new Path2D()
   trail.moveTo(tip.x,tip.y)
   let x,y
   for(let k=1;k<=36;k++){
    const p=k*fraction/36
    x=tip.x*(1-p)+aim.x*p+current.wind*p*p
    y=tip.y*(1-p)+aim.y*p+current.drop*p*p-48*p*(1-p)
    trail.lineTo(x,y)
   }
   c.strokeStyle='#fce9aeaf';c.lineWidth=3;c.stroke(trail)
   if(!feedback){
    const dx=aim.x-tip.x+2*current.wind*fraction
    const dy=aim.y-tip.y+(2*current.drop+96)*fraction-48
    const angle=Math.atan2(dx,-dy),length=flight.length*(1-fraction*.75)
    arrow(c,x-length*Math.sin(angle),y+length*Math.cos(angle),angle,length)
   }else{
    path(c,`M${end.x} ${end.y}l-13 29`,'#582619',4)
    path(c,`M${end.x-7} ${end.y+31}l-5 -6l-9 2`,'#ba532f',5)
   }
  }
  if(feedback){
   const {x,y,hit}=feedback
   range(c,x,y,10,null,hit?'#fff58f':'#bd351d',4)
  }
 }
 function fire(){
  if(flight||finished)return
  const {tip,reach,pull}=courseRig(aim.x,aim.y,pointer!==null)
  flight={t:time,start:time,result:shot(q(),time,aim),tip,length:reach+pull}
  feedback=null;update();play('arrow',.86)
 }
 function landed(){
  feedback=flight.result
  if(feedback.hit){
   play('impact',.78)
   if(feedback.bull)play('good')
   if(feedback.bull)bulls++
   tell(feedback.bull?'正中靶心！':'穿靶，留心下一阵风。','good')
  }else{
   misses++
   const dx=feedback.x-feedback.centre.x,dy=feedback.y-feedback.centre.y
   const direction=Math.abs(dx)>Math.abs(dy)?dx>0?'左':'右':dy>0?'上':'下'
   fail('落点偏了，准星往'+direction+'调约 '+Math.round(Math.max(Math.abs(dx),Math.abs(dy))/20)+' 格。'+(misses>=3?'已为你定住靶影，瞄青圈。':''))
  }
  stamp=clock
 }
 function frame(ms){
  const dt=Math.min(.05,Math.max(0,(ms-(frame.now||ms))/1000))
  frame.now=ms;clock+=dt
  if(flight){
   if(feedback){
    if(clock-stamp>.47){
     if(feedback.hit){
      if(i===shots.length-1){
       finished=true
       done('击中 '+shots.length+' 靶，其中 '+bulls+' 箭正中靶心。'+(phase===2?'你已能在箭飞行时预判靶位。':'下一阵风会带来新的落差。'));return
      }
      i++;freeze=false;time=0;misses=0
     }else{time=flight.t;freeze=freeze||misses>=3}
     flight=null;feedback=null;frame.redraw=true;update()
    }
   }else{
    flight.t=Math.min(flight.start+q().flight,flight.t+(reduced?1:dt))
    if(flight.t>=flight.start+q().flight)landed()
   }
  }else if(!freeze)time+=dt
  if((q().span||q().wind)&&!reduced&&!freeze||flight||frame.redraw){paint();frame.redraw=false}
  loop=requestAnimationFrame(frame)
 }
 function move(e){
  const bounds=canvas.getBoundingClientRect()
  aim.x=clamp((e.clientX-bounds.left)*720/bounds.width,5,715)
  aim.y=clamp((e.clientY-bounds.top)*440/bounds.height,5,435)
  frame.redraw=true
 }
 canvas.onpointerdown=e=>{
  if(flight||pointer!==null||e.button!==0||!e.isPrimary)return
  magnifier=e.pointerType==='touch'?720/canvas.getBoundingClientRect().width:0
  pointer=e.pointerId;canvas.setPointerCapture(pointer);move(e)
 }
 canvas.onpointermove=e=>{if(!flight&&(e.pointerId===pointer||e.pointerType==='mouse'&&pointer===null))move(e)}
 canvas.onpointerup=e=>{if(pointer===e.pointerId){move(e);fire();pointer=null;magnifier=0}}
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;magnifier=0;frame.redraw=true}}
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
 frame.redraw=true
 tell('按住可调整，松开发射。'+(q().drop?'准星四周有刻度，偏一格就是 20。':'第一轮不计风和下坠，直接瞄靶心。'))
 update()
 loop=requestAnimationFrame(frame)
 return {hint(){
  if(flight)return false
  freeze=true;frame.redraw=true
  tell('已定住靶影，瞄准青圈。'+(q().span?'箭飞出去时，靶会继续前进。':''),'help')
 },key(e){
  if(flight||pointer!==null)return false
  if(directions[e.key]){
   const [x,y]=directions[e.key]
   aim.x=clamp(aim.x+8*x,5,715);aim.y=clamp(aim.y+8*y,5,435);frame.redraw=true;canvas.focus();return true
  }
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){fire();return true}
 },close(){observer.disconnect();cancelAnimationFrame(loop)}}
}
