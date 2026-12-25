import * as T from 'three'
import {Batch} from './craft.js'
import {clamp,random,TAU} from './atlas.js'
const {sin,cos,max,min,hypot}=Math
export function haloTexture(){
 const n=64,data=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const dx=(i+.5)*2/n-1,dy=(j+.5)*2/n-1,q=j*n+i
  const f=max(0,1-hypot(dx,dy))
  data.set([255,255,255,Math.round(255*f*f*(.76+.24*f))],q*4)
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

function dragonGate(parent){
 const b=new Batch(),outer=new Batch(),o=new T.Group()
 parent.add(o)
 for(const r of [1.613,1.663,1.731,1.934])b.band(0,0,0,r,.016,r<1.7?0x70ffeb:0xfcd988,96)
 for(let i=0;i<24;i++){
  const t=i*TAU/24,p=(v,d)=>[sin(t+v)*d,0,cos(t+v)*d]
  outer.path([p(-.09,1.814),p(0,1.908),p(.09,1.814),p(0,1.757),p(-.09,1.814)],.013,0xffe593,4)
  outer.ball(...p(0,1.819),.032,.021,.032,0x85ffec,6,4)
  if(i%3===0){
   outer.path([p(-.065,1.947),p(0,2.181),p(.065,1.947)],.017,0xffdb82,5)
   outer.ball(...p(0,2.09),.041,.025,.041,0xffe5af)
  }
 }
 const surface=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false})
 const ring=b.mesh(surface,false,false),edge=outer.mesh(surface,false,false)
 ring.rotation.x=edge.rotation.x=Math.PI/2
 o.add(ring,edge)
 return (gate,t,still)=>{
  o.visible=!!gate
  if(!gate)return
  o.position.set(gate.x,gate.y+1.41,gate.z)
  o.rotation.y=gate.yaw
  edge.rotation.z=still?0:-t*.26
  ring.scale.setScalar(still?1:1+.013*sin(t*3.2))
 }
}

// A short golden flight path points at the closest unopened surface cache.
// It constantly reorients, even after the player orbits the camera.
function guide(parent){
 const b=new Batch(),m=new T.Group(),n=16
 parent.add(m)
 for(let j=0;j<n;j++){
  const a=.16+j*.072,z=-j*1.84
  for(const d of [-1,1]){
   b.tile([0,0,z-.51],[d*.32,0,z],[d*.32,0,z+.13],[0,0,z-.248],0xffde73,undefined,a)
   b.ball(d*.047,.058,z-.381,.044,.061,.082,0xffed9e,7,4)
  }
 }
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.89,depthWrite:false})
 const path=b.mesh(mat,false,false)
 m.add(path)
 return (p,c,t,still)=>{
  m.visible=!!c
  if(!c)return
  const d=hypot(p.x-c.x,p.z-c.z,p.y-c.y)
  m.position.set(p.x,p.y+.74,p.z)
  m.lookAt(2*p.x-c.x,2*p.y-c.y+.74,2*p.z-c.z)
  const length=min(1,d/(n*1.84+2))
  path.scale.z=length;path.position.z=-length*(1.17+(still?0:t*4%1.84))
 }
}

// Two indexed ribbons follow the actual wing tips or tail across frames.
// Spawn coordinates remain in world space when the mount banks or turns.
function slipstream(parent){
 const n=24,geom=new T.BufferGeometry(),ix=[]
 const positions=new T.BufferAttribute(new Float32Array(n*4*3),3)
 const colors=new T.BufferAttribute(new Float32Array(n*4*4),4)
 for(let k=0;k<2;k++)for(let j=0;j<n-1;j++){
  const i=k*n*2+j*2
  ix.push(i,i+1,i+2,i+1,i+3,i+2)
 }
 geom.setAttribute('position',positions);geom.setAttribute('color',colors);geom.setIndex(ix)
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending,forceSinglePass:true})
 const mesh=new T.Mesh(geom,material)
 mesh.frustumCulled=false;parent.add(mesh)
 const trails=[[],[]],prev=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),color=new T.Color()
 let last=''
 return (root,id,wings,dt,speed,pulse,still)=>{
  const run=id!==last||prev.distanceToSquared(root.position)>64
  last=id;prev.copy(root.position)
  mesh.visible=!still&&speed>.037
  for(let k=0;k<2;k++){
   const trail=trails[k],sign=k?1:-1
   if(run||!mesh.visible)trail.length=0
   if(!mesh.visible)continue
   if(wings){
    // Coordinates relative to the moving carpal joint, not to the torso.
    a.set(.724*sign,-.242,.223)
    wings[k].userData.wrist.localToWorld(a)
   }else{
    a.set(sign*(id==='qilin'?.26:.48),id==='qilin'?.132:1.147,.602)
    root.localToWorld(a)
   }
   b.set(-sign*(.052+.071*pulse),.046+.043*pulse,.008).applyQuaternion(root.quaternion)
   const point=trail.length===n?trail.pop():{p:new T.Vector3(),w:new T.Vector3(),time:0}
   point.p.copy(a);point.w.copy(b);point.time=0
   trail.unshift(point)
   const life=.27+.23*pulse
   for(let j=0;j<n;j++){
    const q=trail[min(j,trail.length-1)],decay=clamp(1-q.time/life)*(1-j/n)**.53
    color.set(id==='qilin'?0x6fffd8:id==='dragon'?0x45ecff:id==='crane'?0xf5e2be:0xffaf32)
    for(let h=0;h<2;h++){
     const idx=(k*n+j)*2+h
     const w=(2*h-1)*decay
     positions.setXYZ(idx,q.p.x+q.w.x*w,q.p.y+q.w.y*w,q.p.z+q.w.z*w)
     colors.setXYZW(idx,color.r,color.g,color.b,(.22+.68*pulse)*speed*decay*(h?.91:.3))
    }
    if(j<trail.length)q.time+=dt
   }
  }
  positions.needsUpdate=colors.needsUpdate=true
 }
}
export function beastLight(scene,halo){
 const root=new T.Group()
 scene.add(root)
 const trails=slipstream(root),gate=dragonGate(root),trail=guide(root)
 const n=152,rnd=random(425132),geometry=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(n*3),3),col=new T.BufferAttribute(new Float32Array(n*3),3)
 geometry.setAttribute('position',pos);geometry.setAttribute('color',col)
 const m=new T.PointsMaterial({map:halo,vertexColors:true,transparent:true,opacity:.88,depthWrite:false,blending:T.AdditiveBlending,size:.294})
 const points=new T.Points(geometry,m)
 points.frustumCulled=false;root.add(points)
 const seeds=Array.from({length:n},()=>[rnd(),rnd(),rnd()])
 const v=new T.Vector3(),tint=new T.Color()
 const glyphs=[]
 for(let k=0;k<6;k++){
  const ring=new T.Mesh(new T.RingGeometry(.981,1,42),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false}))
  glyphs.push(ring);root.add(ring)
 }
 return (id,model,p,trek,t,dt,still)=>{
  root.visible=!!model
  if(!model)return
  const pulse=trek.pulse,active=still?0:pulse
  const mount=model.root
  trails(mount,id,model.wings,dt,p.run,active,still)
  gate(id==='dragon'&&trek.gate,t,still)
  trail(p,id==='qilin'&&trek.scent,t,still)
  const trailRun=id==='qilin'&&trek.onTrail
  const crane=id==='crane',steed=id==='pegasus'
  const color=crane?0xffdd97:trailRun?0x61f7b8:steed?0xffb740:0x6deffa
  points.visible=!still
  if(!still){
   for(let i=0;i<n;i++){
    const [a,b,c]=seeds[i],u=(t*(.42+.19*c+.76*active)+a)%1
    const angle=TAU*b+u*1.69
    const r=(.54+.86*c)*(1-.42*u)+.39*active
    v.set(r*sin(angle),trailRun?.06+u**2*.33:1.07+r*cos(angle),.24+u*(.76+p.run*3.82))
    if(crane&&pulse>0)v.set(1.53*sin(angle+u*5),1.78-u*4,1.54*cos(angle+u*5))
    v.applyQuaternion(mount.quaternion).add(mount.position)
    pos.setXYZ(i,v.x,v.y,v.z)
    tint.set(i%4?color:0xfffee1).multiplyScalar((1-u)*(.61+.29*p.run+active*.81))
    col.setXYZ(i,tint.r,tint.g,tint.b)
   }
   pos.needsUpdate=col.needsUpdate=true
  }
  for(let k=0;k<glyphs.length;k++){
   const m=glyphs[k],u=(1-pulse+k/6)%1
   m.visible=!!active
   if(!active)continue
   m.material.color.set(color)
   m.material.opacity=.95*(1-u)**2
   m.quaternion.copy(mount.quaternion)
   if(steed||id==='dragon'){
    m.position.set(0,1.49,.22+u*6.2).applyQuaternion(mount.quaternion).add(mount.position)
    m.scale.setScalar(.73+u*2.1)
   }else{
    m.rotation.x=-Math.PI/2
    m.position.set(p.x,p.y+(crane?.44-u*5.83:.102),p.z)
    m.scale.setScalar((crane?.94:.34)+u*(crane?1.67:4.78))
   }
  }
 }
}
