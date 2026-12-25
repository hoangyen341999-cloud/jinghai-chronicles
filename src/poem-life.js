
import * as T from 'three'
import {Batch} from './craft.js'
import {random,TAU} from './atlas.js'
import {boat,cranes,dwellings} from './poem-architecture.js'
const {sin,cos}=Math
const unlit=()=>new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
function veil(scene,kind,seed,light=false){
 const b=new Batch(),falls=kind===1,cloud=kind===8
 const size=84,cv=document.createElement('canvas');cv.width=cv.height=128
 const g=cv.getContext('2d')
 for(let j=0;j<138;j++){
  const x=22+seed()*84,y=47+seed()*34,r=8+seed()*19
  const c=g.createRadialGradient(x,y,0,x,y,r)
  c.addColorStop(0,'rgba(255,255,255,.3)');c.addColorStop(.65,'rgba(247,247,255,.17)');c.addColorStop(1,'rgba(220,224,249,0)')
  g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r)
 }
 const tex=new T.CanvasTexture(cv)
 for(let i=0;i<(cloud?144:60);i++){
  const x=(seed()-.5)*172,z=32-seed()*147,y=cloud?seed()*5-1:seed()*2.2,w=14+seed()*31,h=cloud?8+seed()*14:3+seed()*6
  b.tile([x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],light?0x8194bf:0xfffafa)
 }
 if(kind===3&&!light)for(let k=0;k<32;k++){
  const x=-3+sin(k*.39)*k*.035,y=10+k*.73,z=-31,w=2+k*.118
  b.tile([x-w,y-4,z],[x+w,y-4,z],[x+w,y+4,z],[x-w,y+4,z],0x65515b)
 }
 const m=b.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,map:tex,opacity:cloud?.57:kind===3?.26:.153,side:T.DoubleSide,depthWrite:false}),false,false)
 scene.add(m)
 return t=>{m.position.x=sin(t*.089)*2.68}
}
function cascade(scene,seed){
 const b=new Batch(),spray=new Batch()
 for(const [x,z,w,Y] of [[2,-42,12,45],[-16,-52,4,56],[15,-46,2,34]]){
  b.pole(x,-1,z-6,Y+1,10.6,0x5e5274,7.6,11)
  for(let i=0;i<115;i++){
   const X=x+(seed()-.5)*w,H=Y+seed()*.28
   let old=[X,H,z-2]
   for(let k=1;k<=14;k++){
    const a=k/14,p=[X+sin(a*7+i)*.24,H-H*a*a,z-2+5.5*a+.4*sin(i)]
    const r=w*(.004+.011*seed())*(.81+a*.26)
    b.rod(old,p,r*.8,r,[0x9fc9ec,0xe4ecf7,0xfff4ee,0x967bb1][i%4],3,false)
    old=p
   }
  }
  for(let k=0;k<130;k++){
   const s=seed()*2
   spray.ball(x+(seed()-.5)*(w+6),.06+seed()**3*2,z+2+seed()*5,s,.35*s,s,0xfafaff,6,4)
  }
 }
 const veil=b.mesh(new T.MeshBasicMaterial({transparent:true,vertexColors:true,opacity:.82,depthWrite:false})),foam=spray.mesh(new T.MeshBasicMaterial({transparent:true,vertexColors:true,opacity:.36,depthWrite:false}))
 scene.add(veil,foam)
 return t=>{veil.scale.x=1+.003*sin(t*3);veil.position.y=.16*sin(t*9);foam.position.y=sin(t*4)*.22}
}
function particles(scene,tone,seed,lite){
 const {land,id,dark,bloom}=tone,rain=id===35||id===36||id===21
 const n=lite?560:1530,snow=land===2,fall=land===1,lights=land===6
 const offset=new Float32Array(n*3)
 const coords=Array.from({length:n},()=>[seed(),seed(),seed(),seed()])
 const geom=new T.BufferGeometry(),data=new T.BufferAttribute(offset,3)
 geom.setAttribute('position',data)
 const glow=lights||dark||land===3
 const cv=document.createElement('canvas');cv.width=cv.height=64
 const ctx=cv.getContext('2d')
 if(glow||snow||fall){
  const g=ctx.createRadialGradient(32,32,1,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.23,'#ffffffdf');g.addColorStop(.5,'#ffffff44');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 }else{ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(32,32,rain?2:13,31,rain?.17:.81,0,TAU);ctx.fill()}
 const map=new T.CanvasTexture(cv)
 const m=new T.PointsMaterial({transparent:true,size:fall?.39:snow?.44:rain?.53:glow?.42:.18,opacity:rain?.45:.85,depthWrite:false,map,color:rain||fall||snow?0xffffff:glow?0xffd991:bloom,blending:glow||fall?T.AdditiveBlending:T.NormalBlending})
 const points=new T.Points(geom,m);points.frustumCulled=false;scene.add(points)
 return (t,progress,z)=>{
  for(let j=0;j<n;j++){
   const [u,v,w,s]=coords[j],k=3*j
   if(fall&&j%2){
    const phase=(w+t*(.217+u*.075))%1
    offset[k]=(u-.5)*(12+2*phase)+2;offset[k+1]=45-45*phase**2;offset[k+2]=-43+5.7*phase
   }else{
    offset[k]=(u-.5)*74+sin(t*.46+w*13)*2
    const h=rain?9:glow?.88:snow?1.1:1.6
    const phase=(v+500+(glow&&!rain?1:-1)*t*h*(.59+s)*.03125)%1
    offset[k+1]=.35+phase*32
    offset[k+2]=w*125-76+cos(t*.6+u*21)
   }
  }
  data.needsUpdate=true
 }
}
function lanterns(scene,seed){
 const shapes=new Batch()
 for(let i=0;i<146;i++){
  const x=(seed()-.5)*105,y=seed()*53,z=-90+seed()*115,w=.18+seed()*.36
  shapes.pole(x,y,z,2.41*w,w*.69,0xfb4d14,w,8)
  shapes.pole(x,y+.11,z,1.24*w,w*.78,0xffcc63,w*.88,8)
  shapes.pole(x,y+2.4*w,z,.07,w,0xfeaa53,w*.91,8)
 }
 const m=shapes.mesh(unlit());scene.add(m)
 return t=>{m.position.y=sin(t*.19)*3+6;m.position.x=cos(t*.23)*4}
}
function lilies(scene,seed){
 const b=new Batch()
 for(let j=0;j<167;j++){
  const x=(j%2?1:-1)*(3+seed()*14),z=seed()*62-9,w=.29+.51*seed()
  const h=seed()*.36+.057
  b.pole(x,0,z,h,.019,0x2a6c49)
  b.pole(x,h,z,.05,w,0x4c8553,w*1.09,12)
  if(j%4)continue
  b.pole(x,h,z,.35,.026,0x397354)
  for(let k=0;k<9;k++){
   const u=sin(k*2.4),v=cos(k*2.4),Y=h+.33
   b.tile([x,Y,z],[x+.22*u+.13*v,Y+.12,z+.22*v-.13*u],[x+.33*u,Y+.23+k*.02,z+.33*v],[x+.22*u-.13*v,Y+.12,z+.22*v+.13*u],k%2?0xff85ab:0xfad0be)
  }
 }
 const m=b.mesh();scene.add(m)
 return t=>{m.position.y=.042*sin(t*2.29)}
}
export function story(scene,tone,lite){
 const {land,id,dark}=tone,seed=random(391+id)
 const updates=[particles(scene,tone,seed,lite),veil(scene,land,seed,dark||id===27)]
 dwellings(scene,tone,seed)
 if(land===1)updates.push(cascade(scene,seed))
 if(land===0)updates.push(lilies(scene,seed))
 if(land===6)updates.push(lanterns(scene,seed))
 if(![2,6].includes(land))updates.push(cranes(scene,land))
 if(![1,3,8].includes(land)){
  const count=land===7||land===6?3:1
  for(let i=0;i<count;i++){
   const sail=[5,7].includes(land)||land===6&&i===2
   const vessel=boat(scene,sail,dark)
   const sign=id%2===1?-1:1
   updates.push((t,k)=>{
    vessel.position.set(sign*(i%2?-1:1)*(5.65+1.35*sin(t*.25+i)),.1+.078*sin(t*1.67+i),17-26*i-sin(t*.105)*3.1)
    vessel.rotation.set(sin(t*.86)*.043,.81+sign*.33+.17*cos(t*.22+i),.058*cos(t*1.66+i))
   })
  }
 }
 return (t,k,z)=>{for(const update of updates)update(t,k,z)}
}
