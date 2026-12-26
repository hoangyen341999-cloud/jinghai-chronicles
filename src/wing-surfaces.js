import * as T from 'three'
import {Batch} from './craft.js'
import {clamp,mix,TAU} from './atlas.js'

const {sin,cos,hypot,PI,abs}=Math
const tint=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),f)
const blend=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)]
const arc=(a,b,c,u)=>blend(blend(a,b,u),blend(b,c,u),u)
const gold=0xf0ba61,ivory=0xffedc2,brass=0x996135
const edge=0x203547

// U follows one feather, bat finger or blade. V runs from its leading
// edge to the trailing edge. The same dyed fabric is shared by both sides.
export function enamel(design,compact=false){
 const {main,trim,pattern,id}=design
 const glass=id==='elf'||id==='dragonfly'
 let map=null
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
  const size=compact?256:512
  canvas.width=size;canvas.height=size/2;g.scale(size/512,size/512)
  const k=g.createLinearGradient(0,0,512,0)
  k.addColorStop(0,tint(main,0x142744,.48).getStyle())
  k.addColorStop(.3,main)
  k.addColorStop(.63,tint(main,glass?0xfffdff:trim,glass?.27:.085).getStyle())
  k.addColorStop(.92,main);k.addColorStop(1,tint(main,trim,.69).getStyle())
  g.fillStyle=k;g.fillRect(0,0,512,256)
  const shade=g.createLinearGradient(0,0,0,256)
  shade.addColorStop(0,'#0d174771');shade.addColorStop(.2,'#ffedd600')
  shade.addColorStop(.47,'#ffffff40');shade.addColorStop(.55,'#0b154414')
  shade.addColorStop(1,'#16264a74')
  g.fillStyle=shade;g.fillRect(0,0,512,256)
  const line=(path,col,w,op=1,fill=false)=>{
   g.globalAlpha=op;g.strokeStyle=g.fillStyle=col;g.lineWidth=w
   const shape=new Path2D(path)
   if(fill)g.fill(shape)
   else g.stroke(shape)
  }
  g.lineCap='round';g.lineJoin='round'
  if(id==='angel'){
   for(let i=-60;i<512;i+=6){
    const len=i%4?61:81
    line('M'+i+' 128q54 -19 '+len+' -128M'+i+' 128q47 20 '+len+' 128',i%4?'#ffffff':'#0d243b',1.35,.18)
   }
  }
  if(glass){
   const sheen=g.createLinearGradient(22,0,460,256)
   for(const [s,c] of [[0,'#703fe66b'],[.45,'#37ffff3f'],[.6,'#ffc5f577'],[.77,'#d3f6ff6e'],[1,'#46269977']])sheen.addColorStop(s,c)
   g.fillStyle=sheen;g.globalAlpha=1;g.fillRect(0,0,512,256)
  }
  const bright=tint(trim,0xffffff,.3).getStyle()
  // Inlaid bands on the curving perimeter. Dark keylines preserve the
  // motif even when a player chooses two very light pigments.
  line('M0 10H512M0 246H512','#0c2139',15,.44)
  line('M0 10H512M0 246H512',trim,8)
  function inlay(p,w=7){
   line(p,'#07172a',w+6,.41)
   line(p,trim,w)
   line(p,bright,Math.max(1,w*.23))
  }
  if(pattern===1){
   inlay('M-4 187Q88 139 124 186T238 148C284 103 317 104 330 120C364 163 287 182 300 147M216 168C298 155 348 226 411 153Q437 124 511 133',10)
   inlay('M115 108C242 19 267 114 207 104Q181 101 199 89M207 106Q297 90 315 61C352 1 451 89 385 93Q356 91 380 75M389 93Q456 86 508 43',7)
   inlay('M250 218Q278 181 315 207T389 202',4)
  }else if(pattern===2){
   inlay('M14 113L152 62L239 164L344 92L405 192L500 147',3)
   for(const [x,y,r] of [[152,62,24],[239,164,29],[344,92,58],[405,192,24],[461,73,11],[91,170,13]]){
    const p='M'+x+' '+(y-r)+'q0 '+r+' '+r+' '+r+'q-'+r+' 0 -'+r+' '+r+'q0 -'+r+' -'+r+' -'+r+'q'+r+' 0 '+r+' -'+r
    line(p,trim,1,1,true);line(p,bright,3)
   }
  }else if(pattern===3){
   const p='M8 123C89 95 147 144 257 30Q232 71 192 103Q353 127 423 36Q413 61 392 97Q438 86 522 129Q413 115 376 162Q381 137 384 134Q333 127 251 182Q278 146 318 132C194 120 166 234 41 191Q134 193 158 151Z'
   line(p,trim,1,.9,true);line(p,bright,5)
  }else if(pattern===4){
   inlay('M0 128C202 128 310 -68 469 128C294 321 201 128 0 128M201 128Q316 -15 445 128Q316 267 201 128',9)
   for(const [r,col] of [[42,trim],[29,'#0c2854'],[14,bright]]){
    g.fillStyle=col;g.beginPath();g.arc(347,128,r,0,TAU);g.fill()
   }
  }
  map=new T.CanvasTexture(canvas);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 }
 const shell=new T.MeshPhongMaterial({color:map?0xffffff:main,map,side:T.DoubleSide,vertexColors:true,
  specular:glass?0x6285a2:0x353233,shininess:glass?29:18,emissive:main,emissiveIntensity:glass?.17:.043,
  transparent:glass,opacity:id==='elf'?.78:id==='dragonfly'?.61:1,depthWrite:!glass})
 shell.forceSinglePass=true
 const frame=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:32,specular:0x4b3c2b})
 return {shell,frame}
}

// A section is sampled once per vertex. Shared indices give each panel
// a curved surface and a smooth normal field across its cambered chord.
function loft(sheet,sample,n,m,light=1){
 const start=sheet.pos.length/3
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  const u=i/n,v=j/m,p=sample(u,v)
  const index=sheet.dot(...p,0xffffff,u,v,light*(.82+.18*sin(PI*v)))
  if(i&&j){
   const k=index-m-2
   sheet.ix.push(k,index-1,index,k,index,k+1)
  }
 }
 return start
}
function trace(frame,point,r1,r2,color,n=8,facets=5){
 let a=point(0)
 for(let i=1;i<=n;i++){
  const t=i/n,b=point(t)
  frame.rod(a,b,mix(r1,r2,t-1/n),mix(r1,r2,t),color,facets,false)
  a=b
 }
}
function socket(b,x,y,z,r,design){
 b.ball(x,y,z,r,r,r*.63,brass,10,5)
 b.ball(x,y,z+r*.22,r*.86,r*.86,r*.56,gold,12,6)
 b.ball(x,y,z+r*.55,r*.64,r*.64,r*.49,design.trim,10,5)
 b.ball(x-r*.21,y+r*.21,z+r*.93,r*.18,r*.18,r*.12,ivory,8,4)
}
function feathers({sheet,frame,design,compact}){
 const {main,trim}=design
 // Tapered vanes grow from the arm and wrist, with larger primaries
 // continuing past the wrist. Overlapping coverts hide the roots.
 const spine=t=>[.012+1.38*t,.024+.48*sin(PI*.71*t)+.082*sin(PI*2*t),.039+.21*t*t]
 const tip=t=>[.22+1.84*t,-.568+.26*t+.81*t**2.7-.1*sin(t*PI),.985-.39*t**2+.26*sin(PI*t)]
 trace(frame,spine,.072,.021,tint(main,gold,.22),15,8)
 for(let layer=0;layer<(compact?2:3);layer++){
  const count=(compact?10:14)-layer
  for(let i=0;i<count;i++){
   const t=i/(count-1),f=layer===0?1:layer===1?.63:.334
   let a=spine(.82*t),b=blend(a,tip(t),f)
   const lift=layer*.037+.033*t
   a[2]+=lift;a[1]+=.036*layer
   b[2]+=lift+.009*sin(i*1.9);b[1]+=.037*layer+.024*sin(i*1.68)
   const width=(layer===2?.092:layer===1?.123:.134)*(.81+.32*sin(PI*t))
   const size=hypot(a[0]-b[0],a[1]-b[1])||1,Nx=(a[1]-b[1])/size,Ny=(b[0]-a[0])/size
   const point=(u,v)=>{
    const q=sin(PI*u),h=width*(.044+.965*q**.57)*(1.18-.28*u),l=(v-.5)*2
    const r=h*l+.047*q
    return [mix(a[0],b[0],u)+r*Nx,mix(a[1],b[1],u)+r*Ny+.034*q,
     mix(a[2],b[2],u)+(.048+.032*(1-abs(l)))*q+.022*l]
   }
   loft(sheet,point,compact?7:11,compact?4:6,.81+.067*layer+.065*sin(i*1.8))
   if(!compact||!layer)trace(frame,u=>point(.921*u,.5),.008,.0016,tint(main,trim,.43),6,4)
  }
 }
 trace(frame,t=>{const p=spine(t);p[1]+=.06;p[2]+=.068;return p},.022,.008,gold,15,6)
 socket(frame,.264,.248,.167,.088,design)
 socket(frame,.5,.371,.173,.045,design)
 return {span:2.06,tip:tip(1)}
}
function insect({sheet,frame,design,compact,lower}){
 const fairy=design.id==='elf'
 const {trim,main}=design
 const end=fairy?lower?[1.19,-.82,.83]:[1.69,1.16,.29]:lower?[1.72,-.375,1.02]:[2.025,.49,.28]
 const mid=fairy?lower?[.83,-.07,.49]:[.73,.294,-.09]:lower?[.83,-.17,.34]:[.83,.22,-.039]
 const origin=lower?[.014,-.027,.09]:[.022,.031,.031]
 const point=(u,v)=>{
  const q=sin(PI*u),p=arc(origin,mid,end,u),l=(v-.5)*2
  const r=fairy?(lower?.354:.409):lower?.14:.138
  let w=r*(.01+q**(fairy?.72:.44))*(.48+1.02*u)
  if(fairy)w*=1+.12*sin(PI*u*5)*u
  const shape=l*w
  return [p[0]+shape*(fairy?lower?-.44:.52:lower?-.17:.15),p[1]-shape+.065*q*(1-l*l),
   p[2]+(fairy?.4:.76)*shape+.068*q*(1-l*l)]
 }
 loft(sheet,point,compact?14:26,compact?6:12)
 const rim=tint(main,edge,.38)
 for(let side of [0,1]){
  trace(frame,t=>point(t,side),side?.014:.023,.006,rim,compact?11:22)
  trace(frame,t=>{let a=point(t,side?.949:.048);a[2]+=.012;return a},.009,.004,trim,compact?9:19,4)
 }
 const count=fairy?7:compact?7:13
 for(let j=0;j<count;j++){
  const v=(j%2),start=.044+j/count*.76
  trace(frame,t=>point(start+.19*t,mix(.5,v,t**1.5)),fairy?.008:.005,.0025,rim,4,4)
  if(!compact&&!fairy)trace(frame,t=>point(start+.164+.025*t,.41+.185*t),.003,.003,rim,2,4)
 }
 trace(frame,t=>point(t,.5),.018,.003,fairy?gold:rim,compact?10:19)
 for(let j=0;j<(fairy?8:3);j++){
  const t=.37+j*(fairy?.076:.22),r=(fairy?.025:.018)*(.73+.33*sin(j*2))
  frame.ball(...point(t,.858),r,r,r,ivory,6,4)
 }
 if(fairy){
  const at=point(.63,.48)
  socket(frame,...at,.077,design)
  // A swallowtail streamer projects from the underside of each lower wing.
  if(lower){
   const a=point(.64,.94),tip=[1.18,-1.076,1.11]
   trace(frame,t=>arc(a,[.81,-.786,1.07],tip,t),.031,.005,rim,12)
   frame.ball(...tip,.027,.074,.029,trim,8,5)
  }
 }
 return {span:end[0],tip:end}
}
function webbing({sheet,frame,design,compact}){
 const {main,trim}=design,shadow=tint(main,0x101023,.78)
 const arm=[.83,.764,.08],outer=[2.005,.15,.667]
 const knuckles=[[.055,-.186,.082],[.294,-.787,.693],[.925,-.62,1.037],[1.57,-.38,.957],outer]
 const elbow=[.36,.245,.25],glove=[.03,.021,.023]
 const elbowPath=t=>arc(glove,elbow,arm,t)
 trace(frame,elbowPath,.069,.046,shadow,9,8)
 // Finger bones radiate from a common carpal joint. The web dips
 // between the stiff rays and inflates on the positive-pressure side.
 const rays=knuckles.map((tip,i)=>t=>{
  const c=blend(arm,tip,.52)
  c[0]+=.17*sin(i*.92);c[1]+=.097+.218*(i===4)
  if(!i)return elbowPath(1-t)
  return arc(arm,c,tip,t)
 })
 for(let i=1;i<rays.length;i++){
  const point=(t,v)=>{
   const p=blend(rays[i-1](t),rays[i](t),v),h=sin(v*PI)
   p[1]+=.203*t*t*h;p[2]-=.135*t*t*h
   p[2]+=.18*sin(PI*t)*h
   return p
  }
  loft(sheet,point,compact?9:15,compact?7:12,.84+.14*(i%2))
  trace(frame,t=>point(1,t),.011,.014,trim,9)
  trace(frame,rays[i],i===4?.057:.034,.016,shadow,10,6)
  trace(frame,t=>{const p=rays[i](t);p[2]+=.027*(1-t)+.011;return p},.011,.004,trim,10,4)
  const tip=knuckles[i],p=blend(tip,rays[i](.91),-1.06)
  trace(frame,t=>arc(tip,p,[p[0]+.051,p[1]-.04,p[2]-.028],t),.027,.001,ivory,4)
 }
 for(let i=0;i<3;i++){
  const p=elbowPath(1-i*.21)
  trace(frame,t=>arc(p,[p[0]+.106,p[1]+.142,p[2]],[p[0]+.064,p[1]+.291-i*.037,p[2]-.076],t),.061-i*.009,.002,i?shadow:ivory,6,7)
 }
 socket(frame,...arm,.078,design)
 return {span:outer[0],tip:outer}
}

function skin(batch,m,skeleton,span){
 const mesh=batch.mesh(m,false,false)
 const g=mesh.geometry,positions=g.attributes.position
 const idx=[],weight=[]
 for(let i=0;i<positions.count;i++){
  const x=clamp(positions.getX(i)/span)*4
  const a=Math.min(3,Math.floor(x)),f=x-a
  idx.push(a,a+1,0,0);weight.push(1-f,f,0,0)
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 const body=new T.SkinnedMesh(g,m)
 body.frustumCulled=false;body.bind(skeleton,new T.Matrix4())
 return body
}
export function wingPanel(design,materials,lower,compact){
 const sheet=new Batch(),frame=new Batch(),group=new T.Group()
 const build=design.id==='angel'?feathers:design.id==='demon'?webbing:insect
 const {span,tip}=build({sheet,frame,design,lower,compact})
 const bones=Array.from({length:5},(_,i)=>{
  const bone=new T.Bone()
  bone.name=['肩胛','肱骨','尺骨','腕骨','翼梢'][i];bone.position.x=i?span*.25:0
  return bone
 })
 for(let i=1;i<bones.length;i++)bones[i-1].add(bones[i])
 group.add(bones[0]);group.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(bones)
 group.add(skin(sheet,materials.shell,skeleton,span),skin(frame,materials.frame,skeleton,span))
 const anchor=new T.Object3D();anchor.position.set(tip[0]-span,tip[1],tip[2])
 bones[4].add(anchor)
 return {group,bones,anchor,skeleton}
}
export function machinery(design,materials,compact){
 const {main,trim}=design
 const group=new T.Group(),frame=new Batch(),motors=[],anchors=[],rotors=[]
 const motor=design.id==='rocket',dark=tint(main,edge,.71)
 frame.cub(0,-.117,.065,.251,.384,.153,dark)
 for(const d of [-1,1]){
  frame.rod([0,-.181,.081],[.159*d,.04,.057],.045,.041,brass,8)
  frame.rod([.159*d,.04,.057],[.106*d,.072,-.085],.042,.03,main,8)
 }
 socket(frame,0,-.029,.144,.088,design)
 if(motor){
  for(const d of [-1,1]){
   const pack=new T.Group(),steel=new Batch(),paint=new Batch()
   pack.position.set(d*.206,-.053,.169)
   steel.pole(0,-.297,0,.52,.125,dark,.114,16)
   steel.ball(0,.217,0,.121,.177,.121,main,16,8)
   for(const i of [-.327,-.235,.197,.292]){
    const r=i>.25?.103:.132
    steel.pole(0,i,0,.036,r,gold,r,16)
    steel.pole(0,i-.016,0,.012,r*.991,bronze,r*.991,16)
   }
   loft(paint,(u,v)=>[.127*sin(TAU*v),.196-.412*u,.127*cos(TAU*v)],5,22)
   for(let i=0;i<8;i++){
    const x=.129*sin(TAU*i/8),z=.129*cos(TAU*i/8)
    steel.pole(x,-.314,z,.077,.011,trim,.01,5)
   }
   steel.pole(0,-.438,0,.108,.131,edge,.084,16)
   steel.pole(0,-.443,0,.028,.135,brass,.135,16)
   steel.pole(0,-.452,0,.022,.109,trim,.109,16)
   const fin=(u,v)=>{
    const f=.16+(1-u)*.35
    return [d*(.095+u*.31),.11-.334*u-v*f,.025+.033*sin(PI*v)+u*.094]
   }
   loft(paint,fin,6,4)
   trace(steel,t=>fin(t,0),.023,.009,gold,5)
   trace(steel,t=>fin(t,1),.026,.006,dark,5)
   const iris=fin(.83,.44)
   steel.ball(...iris,.033,.052,.029,trim,8,5)
   const plume=new T.Group()
   plume.position.y=-.451
   for(let i=0;i<3;i++){
    const jet=new T.Mesh(new T.ConeGeometry(.109-i*.027,.76-i*.202,compact?7:13,1,true),
     new T.MeshBasicMaterial({color:i===2?0xf0fcff:i===1?trim:tint(main,trim,.53),transparent:true,
      blending:i?T.AdditiveBlending:T.NormalBlending,opacity:i===2?.97:i===1?.79:.61,depthWrite:false,side:T.DoubleSide}))
    jet.rotation.x=PI;jet.position.y=-.38+.101*i;jet.material.forceSinglePass=true
    plume.add(jet)
   }
   const anchor=new T.Object3D();anchor.position.y=-.68;plume.add(anchor)
   pack.add(steel.mesh(materials.frame,false,false),paint.mesh(materials.shell,false,false),plume)
   group.add(pack);motors.push({pack,plume,d});anchors.push(anchor)
  }
 }else{
  // Two mirrored bamboo airfoils cancel torque. Each blade has real
  // twist and a convex upper section, rather than a flat rotating disc.
  frame.pole(0,.021,.135,.793,.043,main,.032,10)
  for(let j=0;j<6;j++)frame.pole(0,.168+j*.108,.135,.022,.05,gold,.046,10)
  frame.pole(0,.777,.135,.172,.061,brass,.059,10)
  frame.ball(0,.982,.135,.069,.079,.069,trim,10,6)
  for(const d of [-1,1]){
   const rotor=new T.Group(),b=new Batch(),paint=new Batch()
   rotor.position.set(0,d===1?.92:.786,.135)
   b.pole(0,-.048,0,.084,.098,gold,.096,12)
   for(const side of [-1,1]){
    const point=(u,v)=>{
     const chord=(.067+.113*sin(PI*u)**.63)*(v-.5)*2
     return [side*(.064+u*1.136),.021*sin(PI*u)+.029*sin(PI*v)+chord*d*(.41-.22*u),side*(.184*u*u*d+chord)]
    }
    loft(paint,point,14,6)
    trace(b,t=>point(t,.5),.019,.004,brass,7)
    trace(b,t=>point(t,0),.013,.005,gold,10)
    if(d===1){
     const anchor=new T.Object3D();anchor.position.set(...point(.98,.5))
     rotor.add(anchor);anchors.push(anchor)
    }
   }
   rotor.add(b.mesh(materials.frame,false,false),paint.mesh(materials.shell,false,false))
   group.add(rotor);rotors.push({rotor,d})
  }
 }
 group.add(frame.mesh(materials.frame,false,false))
 return {group,rotors,motors,anchors}
}
const bronze=0x734330
