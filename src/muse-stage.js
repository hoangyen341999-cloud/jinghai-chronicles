import * as T from 'three'
import {orchestra,landmarks,pick,flatInstrument} from './muse-hall.js'
import {course} from './muse-orchestra.js'
import {furniture,surface} from './muse-craft.js'
import {clamp,rng} from './muse-sound.js'
import {names,keys} from './muse-score.js'
import stageImage from './muse-stage.webp'
import {starlight,smoke} from './muse-wisp.js'
const {min,max,floor,round,sin,cos,PI,abs,exp,hypot}=Math,tau=2*PI
const canvas=(root,n)=>{const e=document.createElement('canvas');e.setAttribute('aria-hidden','true');e.className=n;root.append(e);return e}
const sz=(x,y)=>({x,y})
export function dot(c,x,y,r,col){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
export function ring(c,x,y,r,col,weight=1.4,amount=1){
 c.strokeStyle=col;c.lineWidth=weight;c.beginPath();c.arc(x,y,r,-PI/2,tau*amount-PI/2);c.stroke()
}
export function stroke(c,x,y,u,v,col,line=1.3){
 c.beginPath();c.strokeStyle=col;c.lineWidth=line;c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
export function type(c,label,x,y,size,col='#ffe9ad',weight=680,serif=true){
 c.save();c.textAlign='center';c.textBaseline='middle'
 c.font=weight+' '+size+'px '+(serif?'"Songti SC","STSong",serif':'"PingFang SC",sans-serif')
 c.fillStyle=col;c.shadowBlur=4;c.shadowColor='#071523e6';c.fillText(label,x,y+.5);c.restore()
}
export function halo(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function diamond(c,x,y,r,col){
 c.fillStyle=col;c.beginPath();c.moveTo(x,y-r)
 c.quadraticCurveTo(x+1,y-1,x+r*.82,y);c.quadraticCurveTo(x+1,y+1,x,y+r)
 c.quadraticCurveTo(x-1,y+1,x-r*.82,y);c.quadraticCurveTo(x-1,y-1,x,y-r);c.fill()
}
const seq=(n,fn)=>Array.from({length:n},(_,j)=>fn(j))
function silks(root){
 const group=new T.Group();root.add(group)
 const wires=seq(7,k=>{
  const g=new T.PlaneGeometry(12.1,.024+(6-k)*.0037,44,1)
  g.rotateX(-PI*.5)
  const material=new T.MeshStandardMaterial({color:k===0?0xfec674:0xd7bd93,metalness:.28,roughness:.36,emissive:0xffbd4d,emissiveIntensity:.15,side:T.DoubleSide})
  const mesh=new T.Mesh(g,material)
  mesh.position.z=(3-k)*.6;group.add(mesh)
  const shadow=new T.Mesh(g,new T.MeshBasicMaterial({color:0x0e0406,opacity:.68,transparent:true,side:T.DoubleSide}))
  shadow.position.set(.02,-.144-.029*((3-k)*.6)**2,(3-k)*.6+.104)
  group.add(shadow)
  return {g,material}
 })
 return (k,ph,strength,ratio)=>{
  const {g,material}=wires[k]
  material.emissiveIntensity=.16+strength*2.3
  material.opacity=.8
  const a=g.attributes.position
  let base=(.024+(6-k)*.0037)*ratio
  for(let j=0;j<a.count;j++){
   const u=(j%45)/44
   a.setZ(j,(j>=45?.5:-.5)*base+strength*(.064*sin(ph*88)*sin(PI*u)+.031*sin(ph*116)*sin(3*PI*u)))
  }
  a.needsUpdate=true
 }
}
function stage3D(dom){
 const gl=dom.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true})
 if(!gl)return
 const renderer=new T.WebGLRenderer({canvas:dom,context:gl,alpha:true,antialias:true})
 renderer.setClearColor(0x000000,0)
 renderer.outputColorSpace=T.SRGBColorSpace
 const scene=new T.Scene()
 const cam=new T.PerspectiveCamera(28,1,.1,260)
 const {origin,lamps,rescale,finish,zither,shade}=furniture(scene,innerWidth<800)
 const wire=silks(zither),hall=orchestra(origin)
 const ambient=new T.HemisphereLight(0xfff3df,0x415087,1.31)
 const moon=new T.DirectionalLight(0x98e0fd,1.52);moon.position.set(1,5,-7)
 const sunset=new T.DirectionalLight(0xffd5a2,1.22);sunset.position.set(-5,5,1)
 scene.add(ambient,moon,sunset)
 const reflect=lamps.map(([x,y,z])=>{
  const light=new T.PointLight(0xffab4c,15,6.5,1.64);light.position.set(x,y+.64,z+.54);origin.add(light);return light
 })
 const fov=(d,w,h,cy)=>{cam.aspect=w/h;cam.fov=2*Math.atan(.5*h/d)*180/PI;cam.setViewOffset(w,h,0,h*.5-cy,w,h);cam.updateProjectionMatrix()}
 function size(w,h,d,cy,ratio){
  renderer.setPixelRatio(min(ratio,1.72));renderer.setSize(w,h,false)
  fov(d,w,h,cy)
 }
 const point=new T.Vector3()
 function place(x,y,z,w,h){
  point.set(x,y,z).applyMatrix4(origin.matrixWorld).project(cam)
  return sz((point.x+1)*.5*w,(1-point.y)*.5*h)
 }
 function position(a,D,z,y,rx,ry,t,glow){
  origin.scale.set(1,y,z);rescale(y,z)
  cam.position.set(D*cos(a)*sin(rx),D*sin(a),D*cos(a)*cos(rx))
  cam.lookAt(0,0,0);cam.rotateZ(ry)
  scene.updateMatrixWorld();cam.updateMatrixWorld()
  for(let i=0;i<reflect.length;i++)reflect[i].intensity=14+.87*sin(2*t+i)+glow*7
 }
 function dispose(){
  scene.traverse(m=>{
   if(!m.isMesh)return
   m.material.map?.dispose();m.material.dispose();m.geometry.dispose()
  })
  renderer.dispose()
  renderer.forceContextLoss?.()
 }
 return {position,size,wire,lamps,place,dispose,finish,hall,zither,shade,draw(){renderer.render(scene,cam)}}
}
export function theater(root){
 const bg=document.createElement('div');bg.className='mu-horizon'
 bg.style.backgroundImage='url("'+stageImage+'")';root.append(bg)
 const dom=canvas(root,'mu-stage')
 let stage
 try{stage=stage3D(dom)}catch(err){console.warn('听潮阁使用平面琴台',err)}
 const overlay=canvas(root,'mu-overlay')
 overlay.removeAttribute('aria-hidden')
 overlay.setAttribute('aria-label','筝 · 七弦谱面，点击琴弦或弹奏 A S D F G H J')
 const c=overlay.getContext('2d'),r=rng(1238)
 const dust=seq(78,()=>[r(),r(),r(),r()]),buds=seq(11,()=>[r(),r(),r()])
 const whale=starlight()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const stringT=Array(7).fill(-10),notes=[],bursts=[]
 let mode='solo',time=0,lookX=0,lookY=0,rx=0,ry=0,span,cy,unit,tilt,f,zs,ys,distance
 let hover=-1,hot=-1,flare=-1,dirty=true,lastDraw=-1
 let matte,model=0,instrument=0,marks=[],anchors=[],upright=false
 const view={c,w:1,h:1,overlay,stage:!!stage,lanes:[],ratio:1,tt:0}
 function resize(top,bottom,kind){
  mode=kind
  const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight
  view.w=w;view.h=h;view.top=top;view.bottom=bottom
  const compact=w<680,short=h<500
  const available=max(100,bottom-top)
  const coding=mode==='edit',challenge=mode==='trial'
  span=min(available*(coding?.659:challenge?.633:.545),h*(compact?.41:short?.445:coding?.408:challenge?.385:.352))
  tilt=compact?.95:.734
  f=h*2.34;unit=min(w*(compact?.0668:.0588),h*.133)
  distance=f/unit
  cy=top+(available-span)*(!compact&&!short?.694:.62)+span*.5-span*span/(4*f*Math.tan(tilt))
  zs=span/(3.6*unit*sin(tilt))
  ys=clamp(zs,.73,1.52)
  view.ratio=min(devicePixelRatio||1,2,Math.sqrt(3840000/(w*h)))
  overlay.width=round(w*view.ratio);overlay.height=round(h*view.ratio)
  c.setTransform(view.ratio,0,0,view.ratio,0,0)
  stage?.size(w,h,f,cy,view.ratio)
  upright=!!stage&&(instrument===1||instrument===3)&&h>w*1.24&&zs>2.22
  if(instrument)anchors=stage?stage.hall.pose(instrument,upright,ys,zs):landmarks(instrument)
  bg.style.height=(h*(w/h<.75?.304:.59))+'px'
  bg.style.backgroundPosition=(w/h<.75?'17%':'50%')+' '+(w/h>1.89?'41%':w/h>1.36?'34%':'30%')
  if(!stage&&!matte)matte=surface(700,480,(d,w,h)=>{
    let gradient=d.createLinearGradient(0,0,0,h)
    ;['#100812','#63291d','#391318','#703022','#120713'].forEach((v,i)=>gradient.addColorStop(i*.25,v))
    d.fillStyle=gradient;d.fillRect(0,0,w,h);d.strokeStyle='#d6a85d';d.lineWidth=3;d.strokeRect(4,4,w-8,h-8)
    for(let i=0;i<200;i++)d.fillStyle=i%2?'#f9e7bd09':'#1b0b1230',d.fillRect(10,r()*h,w-20,1)
  })
  view.compact=compact;view.short=short;dirty=true
  rx=ry=lookX=lookY=0
  transform()
 }
 function transform(){
  const {w,h}=view
  stage?.position(tilt+ry*.1,distance,zs,ys,rx*.16,rx*.024,time,Math.max(0,.5-(time-flare)))
  view.lanes=seq(7,k=>{
   const z=(3-k)*.6
   let l=stage?.place(-6.03,0,z,w,h),b=stage?.place(6.03,0,z,w,h)
   if(!stage){l=sz(w*.052,cy+(3-k)*span/6);b=sz(w*.948,l.y)}
   return {k,l,b}
  })
  view.gap=span/6;view.r=clamp(span/18,6,19)
  if(instrument){
   marks=anchors.map(([x,y,z],k)=>{
    const p=stage?stage.place(x,y,z,w,h):sz(w*(.5+x*.071),cy+(z-y)*span/4.36)
    const row=instrument===3&&k<4
    const d=instrument===1?max(27,min(unit*1.05,view.gap*1.4)):instrument===2?max(24,min(unit*2.01,view.gap*1.68)):instrument===4?0:row?w*.112:max(24,min(unit*.79,view.gap*1.22))
    const o=upright?d*(row?1.28:1.412):d
    p.badge=sz(p.x+(upright?(row?0:o):row?-o:0),p.y+(upright?(row?o:0):row?0:o))
    return p
   })
  }
 }
 function point(k,u){
  if(instrument)return marks[k]
  const {l,b}=view.lanes[k]
  return sz(l.x+(b.x-l.x)*u,l.y+(b.y-l.y)*u)
 }
 function project(x,y){
  if(instrument)return pick(instrument,marks,x,y,view.w,view.h,view.gap,upright)
  let nearest=Infinity,j=-1,v=.5
  for(const {k,l,b} of view.lanes){
   const u=(x-l.x)/(b.x-l.x),d=abs(y-(l.y+(b.y-l.y)*u))
   if(d<nearest){nearest=d;j=k;v=u}
  }
  return {k:nearest<view.gap*.62?j:-1,u:v,d:nearest}
 }
 function tone(k,col='#ffe49b',u=.5,loud=true,tag=''){
  if(!Number.isInteger(k)||k<0||k>6)return
  stringT[k]=time
  flare=time;dirty=true
  let {x,y}=point(k,clamp(u,.03,.98))
  if(instrument===3&&k<4&&!upright)x=clamp(u*view.w,x-view.w*.13,x+view.w*.13)
  notes.push({x,y,t:time,col,tag})
  if(!loud||reduce)return
  for(let i=0;i<13;i++){
   let a=tau*r(),m=14+r()*78
   bursts.push({x,y,dx:m*cos(a),dy:m*sin(a)-33,t:time,n:r()*4+1,col})
  }
 }
 function render(dt){
  time+=dt;view.tt=time
  const {w,h,gap}=view
  const wait=reduce?0:1-exp(-7*dt)
  const old=rx,oldY=ry
  rx+=(lookX-rx)*wait;ry+=(lookY-ry)*wait
  if(mode!=='solo'||reduce)rx=ry=0
  const moving=abs(old-rx)+abs(oldY-ry)>.000028
  if(moving)dirty=true
  const vibrates=time-flare<(instrument?1.12:.5)
  if(stage&&(dirty||vibrates||!reduce&&time-lastDraw>.11)){
   transform()
   if(instrument)stage.hall.step(time,stringT.map(t=>reduce?11:time-t))
   else for(let k=0;k<7;k++){
    const ph=time-stringT[k],v=reduce?0:exp(-10*ph)
    stage.wire(k,ph,v,clamp(55/(zs*unit),1,2.7))
   }
   stage.draw();lastDraw=time;dirty=false
  }
  c.clearRect(0,0,w,h)
  if(!stage){
   c.drawImage(matte.image,w*.023,cy-span*.683,w*.954,span*1.366)
   if(model){
    c.globalCompositeOperation='color';c.fillStyle=model===1?'#13615a':'#4b3a78'
    c.fillRect(w*.023,cy-span*.683,w*.954,span*1.366);c.globalCompositeOperation='source-over'
   }
   if(instrument)flatInstrument(instrument,view,marks)
   else for(const {l,b} of view.lanes)stroke(c,l.x,l.y,b.x,b.y,'#deb877',1.67)
  }
  const t=reduce?1:time
  for(let [x,y,n,m] of dust){
   let v=.5+.4*sin(t*(1.17+n)+y*261)
   c.globalAlpha=v
   if(n>.68)diamond(c,x*w+sin(t*.21+m*4)*27,(y*h*.52-t*(n+2)*4%(h*.54)+h*.54)%(h*.54),2.25*m+1,'#ffda81')
   else dot(c,x*w+9*sin(t*.53+x*8),y*h*.43+3*sin(t+n),1.86*m+.7,'#caf9fc')
  }
  c.globalAlpha=1
  if(stage)for(const [x,y,z] of stage.lamps){
   const p=stage.place(x,-.76+(y+.76)*clamp(Math.sqrt(ys),1,1.32)/ys,z,w,h)
   c.globalCompositeOperation='lighter'
   halo(c,p.x,p.y,unit*(1.52+.11*sin(t*3+x)),'#ff9f4378')
   c.globalCompositeOperation='source-over'
  }
  if(stage){
   const scale=clamp(Math.sqrt(ys),1,1.32)
   for(const a of [0,1.43]){
    const p=stage.place(5.23+.17*sin(a)*scale,-.76+1.05*scale/ys,-2.873-.117*scale/zs,w,h)
    smoke(c,p,t+a,unit,reduce)
   }
  }
  if(!reduce&&mode==='solo')whale.draw(view)
  if(instrument){
   const drum=instrument===4,wide=w>650
   const ringSize=clamp(min(gap*.48,w*.031),11,22)
   const indexes=drum?[1,3,5]:[0,1,2,3,4,5,6]
   for(let k of indexes){
    const p=marks[k],lit=k===hot||k===hover||time-stringT[k]<.33
    const row=instrument===3&&k<4
    const radius=drum?min(w*.051,28):upright?min(w*.037,20):ringSize
    const x=clamp(p.badge.x,radius+2,w-radius-2)
    const y=clamp(p.badge.y,view.top+radius,view.bottom-radius-(wide?19:2))
    p.badge.x=x;p.badge.y=y
    const text=drum?k===1?'左':k===3?'合':'右':names[k].at(-1)
    const key=drum?k===1?'A':k===3?'F':'J':keys[k]
    if(lit){
     halo(c,p.x,p.y,radius*2.86,'#ffe798d5')
     ring(c,p.x,p.y,radius*1.13,'#fffad2',2)
    }
    if(!row&&!drum)stroke(c,x,y,p.x,p.y,'#ffe4a9a6',1.35)
    if(hot===k)ring(c,x,y,radius+6+2.6*sin(t*5),'#9cfff3',2.3)
    dot(c,x,y,radius,lit?'#f7cf78':'#102d39ed')
    ring(c,x,y,radius,lit?'#fff5c2':'#efc27c',1.42)
    type(c,text,x,y,radius*1.025,lit?'#3f201c':'#fff5d9')
    if(!drum&&k>=5)dot(c,x,y-radius*.77,1.6,lit?'#482a20':'#ffdf81')
    if(wide&&(!row||gap>23))type(c,key,x+(row?-radius-11:0),y+(row?0:radius+12),13,'#ffe1a4',730,false)
   }
  }else for(const {k,l,b} of view.lanes){
   const ph=time-stringT[k],bloom=exp(-ph*4.4)
   if(bloom>.02||k===hover||k===hot){
    c.globalAlpha=clamp(.16+bloom*.78)
    stroke(c,l.x,l.y,b.x,b.y,'#ffd878',3.16)
    c.globalAlpha*=.22;stroke(c,l.x,l.y,b.x,b.y,'#ffd697',8)
    c.globalAlpha=1
   }
   const {x,y}=point(k,view.compact?.055:.041)
   const sz=clamp(gap*.335,8,18),showCode=w>650&&mode!=='edit'
   dot(c,x,y,sz+2.2,'#2b1616')
   ring(c,x,y,sz+1.7,'#bb8f5f',1.05)
   dot(c,x,y,sz,k===hot||bloom>.58?'#e7b16b':'#173637')
   type(c,names[k].at(-1),x,y,clamp(sz*1.02,10,17),k===hot||bloom>.58?'#37261a':'#fff4c9')
   if(k>=5)dot(c,x,y-sz*.77,1.27,'#ffcf73')
   if(showCode){
    const p=point(k,.082)
    dot(c,p.x,p.y,clamp(gap*.221,7,13),'#301713da')
    type(c,keys[k],p.x,p.y,clamp(gap*.34,11,16),'#eac880',650,false)
   }
  }
  for(let i=notes.length-1;i>=0;i--){
   const {x,y,t,col,tag}=notes[i],u=time-t
   if(u>.71){notes.splice(i,1);continue}
   c.globalAlpha=clamp(1-u*1.42)
   ring(c,x,y,3+u*48,col,1.5)
   halo(c,x,y,51*(1-u),col+'ad')
   diamond(c,x,y,18*(1-u),col)
   if(tag)type(c,tag,x+28,y-14-u*44,clamp(gap*.492,14,23),col)
  }
  for(let i=bursts.length-1;i>=0;i--){
   const {x,y,t,n,col,dx,dy}=bursts[i],u=time-t
   if(u>.77){bursts.splice(i,1);continue}
   c.globalAlpha=clamp(1-u/.77);diamond(c,x+dx*u,y+dy*u+43*u*u,n,col)
  }
  if(!reduce){
   for(const [x0,y0,n] of buds){
    const x=((x0+t*.034)%(1.13))*w-w*.05+24*sin(t*.74+y0*36)
    const y=((y0+t*(.062+n*.015))%1.1)*h-h*.1
    if(y>h*.38&&y<h*.82&&x>w*.09&&x<w*.91)continue
    c.globalAlpha=.67;c.fillStyle='#ffd7c6';c.beginPath();c.ellipse(x,y,5.2,.84+abs(sin(t*1.64+y0*4))*1.8,t+n*25,0,tau);c.fill()
   }
  }
  c.globalAlpha=1
 }
 return Object.assign(view,{resize,render,point,project,tone,
  instrument(i){
   if(i===instrument)return
   instrument=i
   if(stage){stage.zither.visible=!i;stage.shade.material.opacity=i?.38:1;stage.hall.choose(i)}
   overlay.setAttribute('aria-label',course[i].name+' · '+course[i].touch+' · '+(i===4?'按 A F J 击鼓':'按 A S D F G H J 演奏'))
   this.clean();dirty=true
  },
  summon(){return whale.summon(time)},
  finish(i){model=i;stage?.finish(i);dirty=true},
  clean(){whale.clear();notes.length=0;bursts.length=0;flare=-1;dirty=true;stringT.fill(-10);hot=-1},
  look(x,y){lookX=x;lookY=y},
  hover(i){hover=i},hot(i){hot=i},
  dispose(){stage?.dispose();matte?.dispose()}
 })
}
