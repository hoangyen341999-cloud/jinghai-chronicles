import * as T from 'three'
import {Batch,decal} from './craft.js'
import {TAU,random,terrain,clamp} from './atlas.js'
import {mapTexture} from './land.js'
import {sanctuary as isle} from './regions.js'
import {gate,nests,animals,available} from './ling-rules.js'

const {sin,cos,hypot,PI}=Math
const brass=0xdca853,pale=0xffe6a3,stone=0x385866,bronze=0x8e6142,mint=0x7effef
const luminous=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
const y=(x,z)=>terrain(isle.x+x,isle.z+z)-isle.y
const polar=(r,t,h=0)=>[r*sin(t),h,r*cos(t)]
const group=(parent,x=0,h=0,z=0)=>{
 const g=new T.Group();g.position.set(x,h,z);parent.add(g);return g
}
export function glow(parent,halo,size,color,opacity=1){
 const m=new T.Sprite(new T.SpriteMaterial({color,map:halo,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 m.scale.setScalar(size);parent.add(m);return m
}

// The crystal consists of two crowns and a narrow girdle. Varying facet
// normals refract blue-green bands and a thin rim in view space.
function diamond(){
 const b=new Batch(),edge=new Batch()
 const rings=[[.003,-1.99,0],[.94,-.16,.2],[.94,.16,.2],[.003,1.99,0]]
 const at=(k,i)=>polar(rings[k][0],TAU*i/7+rings[k][2],rings[k][1])
 for(let i=0;i<7;i++)for(let k=0;k<3;k++){
  const a=at(k,i),b1=at(k,i+1),c=at(k+1,i+1),d=at(k+1,i)
  b.tile(a,b1,c,d,mint)
  edge.rod(a,d,.012,.012,0xa9fffb,4)
  if(k===1)edge.rod(a,b1,.014,.014,0xf3e5a8,5)
 }
 const mat=new T.ShaderMaterial({uniforms:{time:{value:0}},side:T.DoubleSide,toneMapped:false,
  vertexShader:`varying vec3 n,p,v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float time;varying vec3 n,p,v;void main(){
   vec3 ray=normalize(v),f=normalize(n),r=reflect(-ray,f);
   float fres=pow(1.-abs(dot(ray,f)),2.);
   float line=sin(p.y*3.7+time*1.7+f.x*6.+r.z*3.6);
   float c=sin((r.x+p.z*.46)*6.1+line*.7+time*.85)*.5+.5;
   vec3 col=mix(vec3(.005,.055,.26),vec3(.016,.75,.63),c);
   col=mix(col,vec3(.28,.99,.94),smoothstep(.08,1.,p.y*.32+line*.37+.43)*.7);
   col+=vec3(.6,1.,.94)*(fres*.78+pow(c,13.)*.68);
   col+=vec3(.04,.53,.47)*exp(-3.2*length(p.xz*1.6));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`})
 const crystal=b.mesh(mat,false,false)
 crystal.add(edge.mesh(luminous(),false,false))
 return crystal
}

function meridian(parent,radius,spokes,color,thick=.024){
 const b=new Batch()
 b.band(0,0,0,radius,thick,color,144)
 b.band(0,0,0,radius-.11,.008,color,144)
 for(let i=0;i<spokes*6;i++){
  const a=TAU*i/(spokes*6),major=i%6===0
  b.rod(polar(radius-.06,a),polar(radius-(major?.245:.128),a),major?.015:.008,.005,color,4)
  if(major){
   const r=radius-.212
   b.path([polar(r-.12,a),polar(r,a-.051),polar(r+.13,a),polar(r,a+.051),polar(r-.12,a)],.009,color,4)
   b.ball(...polar(r,a),.032,.034,.032,pale,7,5)
  }
 }
 const ring=b.mesh(luminous(),false,false)
 parent.add(ring);return ring
}
function carving(parent){
 const c=document.createElement('canvas');c.width=c.height=1536
 const ctx=c.getContext('2d')
 ctx.translate(768,768)
 const path=(p,w=3,col='#fbe9b2')=>{
  ctx.beginPath();ctx.lineWidth=w;ctx.strokeStyle=col
  for(const [x,y] of p)ctx.lineTo(x,y)
  ctx.stroke()
 }
 const circle=(r,w,col,arc=TAU)=>{
  ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=w
  ctx.arc(0,0,r,0,arc);ctx.stroke()
 }
 const white='#eafff0',sea='#77ffec',gold='#ffd98c'
 ctx.shadowColor='#50ffed';ctx.shadowBlur=14
 for(const r of [92,128,217,226,464,472,553,568,693,717,727])circle(r,r===693?8:3,r%2?gold:sea)
 for(let i=0;i<144;i++){
  ctx.rotate(TAU/144)
  path([[0,693],[0,i%6?673:648]],i%6?2:6,i%6?gold:white)
 }
 for(let i=0;i<12;i++){
  ctx.rotate(TAU/12)
  const s=i%2?sea:gold
  for(const d of [1,-1]){
   const p=[]
   for(let j=0;j<=48;j++){
    const f=j/48
    p.push([d*69*sin(PI*f)*(1-f*.3),127+330*f])
   }
   path(p,4,s)
   path([[0,164],[d*27,322],[0,417]],2,white)
   path([[0,470],[d*37,506],[d*15,547],[0,520]],4,gold)
  }
  path([[0,576],[41,614],[0,666],[-41,614],[0,576]],4,sea)
  path([[0,598],[14,617],[0,636],[-14,617],[0,598]],6,white)
  ctx.save();ctx.rotate(TAU/24)
  path([[0,246],[14,360],[0,434],[-14,360],[0,246]],3,s)
  path([[-51,575],[-51,630],[51,630],[51,592],[-22,592],[-22,611],[19,611]],4,gold)
  ctx.restore()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 const seal=new T.Mesh(new T.PlaneGeometry(9.6,9.6),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}))
 seal.rotation.x=-PI/2;seal.position.y=.109;parent.add(seal)
 return seal
}

function court(root,halo,blocks){
 const b=new Batch(),e=new Batch()
 b.pole(0,-.08,0,.143,4.91,0x153844,4.84,96)
 b.pole(0,.064,0,.025,4.55,0x103443,4.54,96)
 for(const r of [4.84,4.72,4.65,3.15])b.band(0,.091,0,r,.043,brass,128)
 for(let i=0;i<32;i++){
  const q=TAU*i/32
  b.tile(polar(4.63,q),polar(4.81,q),polar(4.81,q+.188),polar(4.63,q+.188),i%2?0xbfa783:0x486267)
  if(i%4===0){
   b.ball(...polar(4.76,q,.083),.106,.063,.106,bronze)
   e.ball(...polar(4.76,q,.12),.061,.05,.061,mint)
  }
 }
 const seal=carving(root)
 const frame=group(root,0,3.87)
 const crystal=diamond()
 frame.add(crystal)
 const ringA=meridian(frame,2.12,12,pale)
 const ringB=meridian(frame,2.34,8,0x63ffe5,.019)
 const crown=meridian(frame,1.51,8,pale,.02)
 const aura=glow(frame,halo,7.1,0x50ffff,.59)
 const base=glow(root,halo,4.9,0x43ffe0,.64);base.position.y=.36
 const plinth=new Batch()
 for(let i=0;i<6;i++){
  const angle=TAU*i/6
  const A=polar(.57,angle,.07),B=polar(.38,angle+.2,.64),C=polar(.14,angle+.23,.98)
  plinth.rod(A,B,.112,.068,brass)
  plinth.rod(B,C,.068,.012,pale)
  e.ball(...C,.056,.065,.056,mint)
 }
 root.add(plinth.mesh())
 // Two fluted uprights, double lintels, a circular threshold and a plaque.
 const portal=group(root,gate.x,0,gate.z)
 portal.rotation.y=-.42
 for(const d of [-1,1]){
  const x=d*2.14
  for(const [h,len,r,k] of [[-.21,.44,.67,stone],[.23,.14,.55,brass],[.37,.46,.47,stone],[.83,.16,.436,brass],[.99,4.29,.341,0x15545a],[5.28,.29,.48,brass],[5.57,.76,.53,stone]]){
   b.pivot(gate.x,0,gate.z,-.42).pole(x,h,0,len,r,k,r,8)
  }
  for(let j=0;j<8;j++)b.rod([x+.337*sin(j*PI/4),1,.337*cos(j*PI/4)],[x+.337*sin(j*PI/4),5.48,.337*cos(j*PI/4)],.022,.019,brass,5)
  b.cub(x,6.15,0,1.48,.16,1.17,0x376e6c)
  b.pole(x,6.32,0,.92,.26,brass,.021,8)
  const h=group(portal,x,6.64)
  glow(h,halo,1.83,0xffd984,.78)
  // Leave the passage between the columns open.
  blocks.push({x:isle.x+gate.x+x*cos(-.42),z:isle.z+gate.z-x*sin(-.42),r:.75,low:isle.y-.1,h:isle.y+6.54})
 }
 b.cub(0,5.36,0,6.07,.33,.81,stone)
 b.cub(0,5.54,0,6.46,.095,.94,brass)
 b.cub(0,6.11,0,6.69,.22,1.05,0x265e62)
 b.cub(0,6.25,0,6.7,.07,1.06,brass)
 b.cub(0,5.83,.46,3.41,.96,.14,brass)
 b.cub(0,5.83,.54,3.3,.85,.06,0x153543)
 b.pivot()
 const board=decal('御 兽 之 门',2.78,.72)
 board.position.set(0,5.83,.59);portal.add(board)
 const door=meridian(portal,2.13,12,pale,.066)
 const current=meridian(portal,1.77,8,mint,.043)
 for(const ring of [door,current]){ring.rotation.x=PI/2;ring.position.y=2.55}
 const mist=glow(portal,halo,5.3,0x66fbe2,1)
 mist.position.y=2.49
 const token=diamond();token.position.y=2.5;token.scale.setScalar(.39);portal.add(token)
 root.add(b.mesh(),e.mesh(luminous(),false,false))
 return (t,burst,stone)=>{
  frame.position.y=3.97+.18*sin(t*1.25)+burst*.43
  crystal.rotation.y=t*.39
  ringA.rotation.set(1.12,t*.29,.54,'ZXY')
  ringB.rotation.set(1.49,-.23*t,-.87,'ZXY')
  crown.rotation.set(.36*sin(t*.3),-.21*t,.14)
  door.rotation.y=.13*t;current.rotation.y=-.29*t
  seal.rotation.z=.033*t
  aura.material.opacity=.4+.16*sin(2.4*t)+burst*.62
  base.material.opacity=.5+.14*cos(1.76*t)+burst*.52
  crystal.material.uniforms.time.value=t
  token.rotation.y=t*.79
  token.position.y=2.53+.15*sin(t*1.6)
  token.visible=!stone;mist.material.opacity=stone?.44:1
  token.material.uniforms.time.value=t
 }
}

// An atlas of tapering leaves, fine grasses, oxalis and the bell flower
// under each egg. Layer the tufts at irregular angles on the terrain.
function herbs(){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 c.height=c.width=1024
 const rng=random(9026)
 function leaf(x,y,dx,dy,w,tone,glow,d=1){
  ctx.save();ctx.translate(x,y);ctx.rotate(atan(dx,-dy))
  const h=hypot(dx,dy),bend=h*.14*d
  const a=ctx.createLinearGradient(0,0,0,-h)
  a.addColorStop(0,'#0e392a');a.addColorStop(.55,tone);a.addColorStop(1,glow)
  ctx.fillStyle=a
  ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-w*.61,-.21*h,bend-w*1.1,-.73*h,bend,-h)
  ctx.bezierCurveTo(bend+.13*w,-.79*h,w*1.43,-.51*h,0,0);ctx.fill()
  ctx.strokeStyle='#ffffdc59';ctx.lineWidth=Math.max(1.5,w*.05);ctx.beginPath();ctx.moveTo(0,-3)
  ctx.bezierCurveTo(0,-.22*h,.1*w,-h*.62,bend,-.99*h);ctx.stroke()
  ctx.restore()
 }
 const atan=Math.atan2
 for(let n=0;n<4;n++){
  ctx.save();ctx.translate(n%2*512+256,Math.floor(n/2)*512+497)
  for(let j=0;j<56;j++){
   const d=1-j/75,t=(rng()-.5)*2,h=(1-.63*Math.abs(t))*(200+208*rng())*d
   leaf(t*108,0,t*102,-h,n===0?7+rng()*9:n===1?18+rng()*25:8+16*rng(),
    ['#398268','#26a070','#8db55a','#4b9057'][j%4],['#b9dd61','#a7cc74','#62ccb2','#77e1c5'][j%4],-t)
  }
  if(n>1)for(let j=0;j<6;j++){
   const t=(rng()-.5)*2,h=(1-.39*Math.abs(t))*(297+119*rng()),x=t*177
   ctx.strokeStyle='#92c883';ctx.lineWidth=3.8;ctx.beginPath();ctx.moveTo(x*.51,0)
   ctx.quadraticCurveTo(x*.46,-h*.83,x,-h);ctx.stroke()
   for(let k=0;k<4;k++)leaf(x*.59,-h*(k*.14+.21),(-1)**k*(67+k*6),-56,23,'#62aa78','#e1f28b',Math.sign(x))
   ctx.save();ctx.translate(x,-h)
   for(let k=0;k<5;k++){
    ctx.rotate(TAU/5)
    const arc=ctx.createLinearGradient(0,-24,0,0)
    arc.addColorStop(0,n===2?'#ffe8f3':'#fdffff');arc.addColorStop(1,n===2?'#ea6996':'#45d5cc')
    ctx.fillStyle=arc;ctx.beginPath();ctx.ellipse(0,-13,9,17,0,0,TAU);ctx.fill()
   }
   ctx.fillStyle='#ffd648';ctx.beginPath();ctx.arc(0,0,6.5,0,TAU);ctx.fill();ctx.restore()
  }
  ctx.restore()
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,alphaTest:.42,vertexColors:true,emissive:0x051209})
}
function frond(batch,p,a,h,w,d,k){
 const s=sin(a),c=cos(a)
 const at=(u,v,g=0)=>{
  const dx=(u*w+d*h*v*.67),dz=h*v*(1-v)*.83+g
  return [p[0]+c*dx+s*dz,p[1]-h*v,p[2]-s*dx+c*dz]
 }
 const t=at(0,0),l=at(-.7,.165),r=at(.7,.127),m=at(0,.35,.01),l1=at(-.67,.52),r1=at(.74,.55),e=at(0,1)
 batch.tile(t,l,l1,m,k,[0,0,1,1],.8)
 batch.tile(r,t,m,r1,k,[0,0,1,1],1.61)
 batch.tile(m,l1,e,r1,k,[0,0,1,1],1.2)
}
function herbalPatch(batch,x,z,w,h,a,n){
 const u=n%2*.5,v=n===2||n===3?0:.5,s=sin(a),c=cos(a)
 const p=(d,H)=>[x+d*w*c,y(x+d*w*c,z+d*w*s)-.08+H*h,z+d*w*s]
 batch.tile(p(-.5,0),p(.5,0),p(.5,1),p(-.5,1),0xffffff,[u+.003,v+.002,u+.498,v+.496],1.13)
}

function landscape(root,im,blocks){
 const scrolls=new Batch(),groundCover=new Batch()
 const randomAt=random(5132),rng=randomAt,brush=new Batch(),rock=new Batch(),foliage=new Batch(),ivy=new Batch(),runes=new Batch()
 const obstacles=[]
 function block(x,z,r,h){
  blocks.push({x:isle.x+x,z:isle.z+z,r,h:isle.y+h,low:isle.y-3})
  obstacles.push({x,z,r})
 }
 function pillar(x,z,h,r,carved){
  const base=y(x,z)-.44,t=rng()*TAU
  block(x,z,r+.23,base+h+.6)
  rock.pivot(x,base,z,t)
  if(carved){
   rock.pole(0,-.34,0,1.11,r*1.36,stone,r*1.04,8)
   rock.pole(0,.71,0,.21,r*1.1,brass,r*1.09,8)
  }
  for(let i=0;i<8;i++){
   const f=TAU*i/8
   rock.pivot(x,base,z,t+f)
   rock.tile([-.41*r,0,r],[.41*r,0,r],[.324*r,h,.8*r],[-.324*r,h,.8*r],
    [0x365260,0x48696b,0x6c8a84,0x849992][Math.floor(rng()*4)])
   if(carved){
    rock.cub(.286*r,h*.51,r*.92,.035,h*.87,.094,brass)
    runes.pivot(x,base,z,t+f)
    runes.path([[0,h*.59,.935*r],[r*.134,h*.68,.894*r],[0,h*.84,.87*r],[-r*.134,h*.68,.894*r],[0,h*.59,.935*r]],.016,mint)
   }
  }
  rock.pivot(x,base,z,t)
  rock.pole(0,h-.48,0,.54,r*.9,carved?brass:0x4b6752,r*1.12,8)
  scrolls.pivot(x,base,z,t)
  for(const [v,w,len,color] of [[-.95,.891,.08,bronze],[-.87,.907,.16,stone],[-.73,.961,.077,brass],[-.64,.97,.42,0x204b4e],[-.23,1.107,.11,brass],[-.12,1.124,.27,0x407478],[.15,1.14,.048,pale]])scrolls.pole(0,h+v,0,len,r*w,color,r*(w+.032),8)
  for(let j=0;j<8;j++){
   const angle=t+TAU*(j+.5)/8
   scrolls.pivot(x,base+h,z,angle)
   scrolls.path([[-.36*r,-.27,r*.925],[-.23*r,-.44,r*.935],[0,-.27,r*.925],[.23*r,-.44,r*.935],[.36*r,-.27,r*.925]],.021,brass)
   scrolls.path([[-.19*r,-.52,r*.935],[0,-.39,r*.945],[.19*r,-.52,r*.935],[0,-.625,r*.925],[-.19*r,-.52,r*.935]],.016,pale)
   scrolls.ball(0,-.508,r*.935,.069,.06,.065,0x61dbcd,7,4)
  }
  rock.pole(0,h+.06,0,.23,r*1.05,stone,r*.9,8)
  rock.pole(0,h+.29,0,.12,r*.91,0x498360,r*.84,8)
  if(carved)rock.pole(0,h+.37,0,r*.85,r*.41,0x5ab9a7,.04,8)
  rock.pivot();runes.pivot()
  for(let i=0;i<8;i++){
   const a=rng()*TAU,l=Math.min(5,h*.19+rng()*h*.48),n=Math.ceil(l*4)
   const at=j=>[x+sin(a+.18*sin(j*.43))*(r*.98+.18),base+h+.38-j*l/n,z+cos(a+.18*sin(j*.43))*(r*.98+.18)]
   for(let k=0;k<n;k++){
    const p=at(k)
    ivy.rod(p,at(k+1),.017,.012,0x37654e,4)
    const angle=a+.18*sin(k*.43)
    for(const d of [-1,1])frond(ivy,p,angle,.25+.062*sin(k),.12+.041*cos(k),d,[0x409579,0x65b879,0x268f70,0x93d069][(k+2*d+8)%4])
    if(k%5===4){
     const bloom=rng()<.5?0xffdcb9:0xf2c8e9
     const x=p[0]+.09*sin(angle),z=p[2]+.09*cos(angle)
     for(let k=0;k<4;k++)ivy.ball(x+.04*sin(k*PI/2),p[1]-.11,z+.04*cos(k*PI/2),.037,.065,.036,bloom,5,3)
    }
   }
  }
 }
 // Broken basalt colonnade. The central axis stays open to the sea.
 for(let i=0;i<23;i++){
  const a=i*TAU/23+.032*rng(),r=20+rng()*3.5
  if(i===0||i===1||i===22||i===12)continue
  pillar(sin(a)*r,cos(a)*r,4.5+rng()*10.4,.63+rng()*.97,i%3===0)
 }
 for(const [x,z,h,r] of [[-7,-5.2,8.4,.82],[6,-5.7,7.3,.78],[-11,4.6,5.6,.72],[12,1.8,8.4,.93],[-13,12.6,5.7,.85],[6.7,15.9,4.6,.8]])pillar(x,z,h,r,true)
 for(let i=0;i<37;i++){
  const a=i*2.399,r=14+rng()*9.5,x=sin(a)*r,z=cos(a)*r,h=3.45+5*rng(),base=y(x,z)-.16
  if(Math.abs(x)<5.3&&z>0||[...animals,...nests].some(q=>hypot(x-q.x,z-q.z)<3.6)||obstacles.some(q=>hypot(x-q.x,z-q.z)<q.r+1.3))continue
  block(x,z,.46,base+h*.73)
  const color=i%5===0?0xff86af:i%3===0?0xb3ec83:0x52d3ad
  const trunk=[x+.44*sin(i),base+h*.45,z+.43*cos(i)]
  brush.rod([x,base-.2,z],trunk,h*.05,h*.026,0x4b3832,8)
  for(let j=0;j<8;j++){
   const turn=a+j*2.4,r=h*(.34-j*.032)
   const tx=trunk[0]+r*sin(turn),ty=base+h*(.54+j*.06),tz=trunk[2]+r*cos(turn)
   brush.rod(trunk,[tx,ty,tz],h*.016,h*.004,0x633932,6)
   for(let k=0;k<6;k++){
    const theta=turn+k*2.09,m=h*(.24+.095*rng()),dx=sin(theta)*m,dz=cos(theta)*m
    const yy=ty+(k>2?.09:-.1)*h
    foliage.tile([tx-dx,yy,tz-dz],[tx+dx,yy,tz+dz],[tx+dx+dz,yy+m*1.43,tz+dz-dx],[tx-dx+dz,yy+m*1.43,tz-dz-dx],
     color,[.505,.516,.99,.99],1.2+j*.08)
   }
  }
 }
 // Leaf clusters share a texture and draw call. Shorter tufts border
 // the court. Flowering bells grow along the low points of the hollow.
 for(let j=0;j<1590;j++){
  const a=rng()*TAU,r=5.01+rng()*18.9,x=r*sin(a),z=r*cos(a)
  if(z>0&&Math.abs(x)<2.23||hypot(x-gate.x,z-gate.z)<2.57||animals.some(q=>hypot(x-q.x,z-q.z)<1.62))continue
  const h=.26+rng()**2*.72*(r<10?.73:1.14),w=.64+h*.81
  for(let k=0;k<3;k++)herbalPatch(groundCover,x,z,w,h,a+k*1.047,(j%9===2?2:j%12===1?3:k%2))
 }
 for(const n of nests){
  for(let i=0;i<44;i++){
   const a=i*2.399,r=.62+rng()*.82,c=cos(a)
   herbalPatch(groundCover,n.x+sin(a)*r,n.z+c*r,1.13,(.78+.29*rng())*(c>.25?.52:.92),-a,i%2?3:1)
  }
  for(let k=0;k<19;k++){
   const a=k*2.399,x=n.x+1.06*sin(a),z=n.z+1.06*cos(a)
   const h=y(x,z)+(cos(a)>.46?.4:.76)+.14*sin(k*4)
   brush.rod([x,h-.99,z],[x,h,z],.013,.008,0x308c80,5)
   for(let j=0;j<3;j++){
    const dx=.042*sin(j*TAU/3),dz=.042*cos(j*TAU/3)
    runes.rod([x,h-.048,z],[x+dx,h+.072,z+dz],.041,.009,k%2?0xc3ffef:0xffd3ae,6)
   }
  }
 }
 const material=new T.MeshLambertMaterial({map:mapTexture(im.bough,false),vertexColors:true,alphaTest:.41,side:T.DoubleSide})
 const stoneMat=new T.MeshLambertMaterial({map:mapTexture(im.slate),vertexColors:true,side:T.DoubleSide})
 stoneMat.map.repeat.set(1.5,6)
 const rocks=rock.mesh(stoneMat)
 const garden=[rocks,scrolls.mesh(),brush.mesh(null,false,true),groundCover.mesh(herbs(),false,true),foliage.mesh(material),ivy.mesh(null,false,true),runes.mesh(luminous(),false,false)]
 const crop={value:1.89}
 // Cut away foreground foliage and pillar faces only when the close-up
 // camera looks through them. Tall background colonnades remain intact.
 for(const plant of garden){
  const m=plant.material
  m.onBeforeCompile=shader=>{
   shader.uniforms.crop=crop
   shader.vertexShader='varying float depthZ;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n depthZ=-mvPosition.z;')
   shader.fragmentShader='varying float depthZ;uniform float crop;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(depthZ<crop)discard;')
  }
  root.add(plant)
 }
 return crop
}
export function opal(){
 const b=new Batch()
 const egg=new T.SphereGeometry(.34,30,22)
 const pos=egg.attributes.position
 for(let i=0;i<pos.count;i++){
  const h=pos.getY(i)
  pos.setXYZ(i,pos.getX(i)*(1-.53*h),h*1.38,pos.getZ(i)*(1-.53*h))
 }
 egg.computeVertexNormals()
 const m=new T.Mesh(egg,new T.MeshStandardMaterial({color:0xc8ffe6,emissive:0x287869,metalness:.31,roughness:.13}))
 for(let i=0;i<8;i++){
  const a=i*TAU/8
  b.path([polar(.17,a,-.43),polar(.331,a-.32,-.241),polar(.35,a,-.06),polar(.327,a+.32,-.24),polar(.17,a,-.43)],.014,pale,6)
  b.ball(...polar(.238,a,.29),.037,.07,.038,brass,10,6)
 }
 b.band(0,-.01,0,.355,.029,brass)
 m.add(b.mesh(luminous(),false,false));return m
}
export function shrine(scene,im,halo,s,blocks){
 const root=group(scene,isle.x,isle.y,isle.z)
 root.name='御灵岛'
 const crop=landscape(root,im,blocks)
 const clock=court(root,halo,blocks)
 const eggs=nests.map(n=>{
  const g=group(root,n.x,y(n.x,n.z)+.61,n.z)
  g.add(opal());glow(g,halo,2.4,0x82ffe5,.93)
  return g
 })
 const dust=new T.BufferGeometry(),p=new Float32Array(170*3),rng=random(7433)
 const field=Array.from({length:p.length/3},()=>[TAU*rng(),rng()<.57?4.65*rng():5+rng()*14,10*rng()])
 dust.setAttribute('position',new T.BufferAttribute(p,3))
 const motes=new T.Points(dust,new T.PointsMaterial({map:halo,color:0xffeda3,size:.31,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 motes.frustumCulled=false;root.add(motes)
 return {root,crop,draw(t,pulse,stone){
  clock(t,pulse,stone)
  eggs.forEach((obj,i)=>{
   obj.visible=available(s,nests[i]);obj.rotation.y=.81*t+i;obj.rotation.z=.088*sin(t+i)
  })
  let k=0
  for(const [a,r,b] of field){
   const w=a+t*(.81/(r+1))
   p[k++]=r*sin(w);p[k++]=.17+((b+.42*t)%6.5);p[k++]=r*cos(w)
  }
  dust.attributes.position.needsUpdate=true
 }}
}
