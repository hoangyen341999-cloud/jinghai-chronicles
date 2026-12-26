import * as T from 'three'
import {TAU,clamp,mix,random,smooth} from './atlas.js'
import {group,sprite} from './titan-forge.js'
import {waveRadius} from './titan-rules.js'
const {cos,sin,PI,max,min,hypot}=Math
const V=T.Vector3,up=new V(0,1,0),forward=new V(0,0,-1)
const fire=0xff471c,gold=0xffdd86,ice=0x5efffc,white=0xe7ffff
const additive={depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false}

function flat(root,geo,color,opacity=1,params={}){
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({...additive,color,opacity,...params}))
 m.material.forceSinglePass=true
 root.add(m);return m
}
function ring(parent,r,w,color,alpha=1){
 const m=flat(parent,new T.RingGeometry(r-w,r,96),color,alpha)
 m.rotation.x=-PI/2;return m
}
function aligned(m,a,b,width){
 const u=m.position.subVectors(b,a)
 const len=u.length()
 m.quaternion.setFromUnitVectors(up,u.normalize())
 m.position.lerpVectors(a,b,.5)
 m.scale.set(width,len,width)
}
// Material is reused by the shock front, falling-star circle, and the
// horizontal air sweep. The red edge coincides with the damage boundary.
function warning(parent,glow){
 const disk=group(parent),beam=group(parent),flare=group(parent)
 const border=ring(disk,1,.043,fire,.97),flash=ring(disk,.948,.023,gold),clock=ring(disk,1,.024,0xffe17b)
 const glyph=group(disk)
 for(let k=0;k<12;k++){
  const a=TAU*k/12
  const bar=flat(glyph,new T.BoxGeometry(.022,.005,.166),0xff9e48,.82)
  bar.position.set(.81*sin(a),.012,.81*cos(a));bar.rotation.y=a
 }
 const fill=flat(disk,new T.CircleGeometry(1,56),0xff2915,.29)
 fill.rotation.x=-PI/2
 const wall=flat(disk,new T.CylinderGeometry(.996,.996,1,128,1,true),0xff2614,.22,{blending:T.NormalBlending})
 const tip=sprite(beam,glow,0xff2411,0,0,0,6,1.17)
 const cone=flat(beam,new T.CylinderGeometry(1,1,1,28,1,true),0xff2913,.2,{blending:T.NormalBlending})
 const shaft=flat(beam,new T.CylinderGeometry(1,1,1,18,1,true),0xff4d13,.66)
 const lance=flat(beam,new T.CylinderGeometry(1,1,1,10,1,true),0xfffa87,.58)
 const blade=flat(flare,new T.CylinderGeometry(1,1,1,128,1,true),0xff3d15,.61)
 const rim=[-1,1].map(()=>ring(flare,1,.012,0xffcc7c,.89))
 const plane=flat(flare,new T.CircleGeometry(162,84),0xff4a27,.16,{blending:T.NormalBlending})
 plane.rotation.x=-PI/2
 const ember=sprite(parent,glow,0xff3d0c,0,0,0,21,.84)
 const qi=sprite(parent,glow,0xffd575,0,0,0,6,1.76)
 const start=new V(),end=new V(),strike=new V(),muzzle=new V()
 return (g,rig,t)=>{
  const h=g.hazard
  ember.visible=qi.visible=!!h
  disk.visible=beam.visible=flare.visible=false
  if(!h)return
  const wave=h.kind==='wave',storm=h.kind==='storm',sky=h.kind==='flare'
  const cast=clamp(h.age/h.wind),burst=h.fired,age=max(0,h.age-h.wind),pulse=.55+.45*sin(t*13)
  muzzle.copy(storm||wave?rig.handPoint:rig.targets[sky?2:3])
  ember.position.copy(muzzle);qi.position.copy(muzzle)
  ember.scale.setScalar((12+21*cast)*(1+.29*pulse))
  qi.scale.setScalar(3+8*cast)
  if(wave||storm){
   disk.visible=true
   const radius=wave?waveRadius(h):h.width
   disk.position.set(wave?0:h.x,storm?max(.056,h.y-1):.057,wave?0:h.z)
   disk.scale.set(radius,1,radius)
   glyph.visible=clock.visible=fill.visible=storm
   border.scale.setScalar(1);flash.material.opacity=.47+.37*pulse
   glyph.rotation.y=t*1.68
   wall.material.opacity=(burst?.105:.105)+pulse*.045
   wall.scale.y=wave?10:burst?min(86,age*346):1.37
   wall.position.y=wave?5:0
   if(wave){
    border.material.opacity=.92
    const thickness=min(.995,2.14/radius)
    flash.scale.setScalar(1.04-thickness*.7)
   }else{
    flash.scale.setScalar(1);border.material.opacity=.9
    clock.scale.setScalar(1-cast)
    fill.material.opacity=.06+.11*cast
    beam.visible=true
    start.set(h.x,h.y+69,h.z)
    end.set(h.x,h.y+61-62*smooth(cast),h.z)
    aligned(cone,start,end,burst?1.45:.72);aligned(shaft,start,end,burst?.56:.24);aligned(lance,start,end,burst?.21:.092)
    shaft.material.opacity=burst?.28:.57;lance.material.opacity=burst?.41:.61
    tip.position.copy(end);tip.scale.setScalar(burst?3.8:2.4)
   }
  }else if(sky){
   flare.visible=true
   const r=min(159,5+h.age/h.wind*(h.r-5))
   flare.position.set(0,h.y,0)
   blade.scale.set(r,h.width*2,r)
   blade.material.opacity=.13+.083*pulse
   for(const [i,m] of rim.entries()){m.position.y=h.width*(i?1:-1);m.scale.setScalar(r)}
   plane.material.opacity=burst?.15:.06+.053*pulse
   disk.visible=true;disk.position.set(g.x,h.y,g.z);disk.scale.set(4,1,4)
   wall.position.y=0;wall.scale.y=2*h.width;wall.material.opacity=.09
   fill.visible=glyph.visible=false;clock.visible=true;clock.scale.setScalar(1-cast)
  }else{
   beam.visible=true
   start.copy(h.origin);strike.set(h.x,h.y,h.z)
   end.lerpVectors(start,strike,1.42)
   aligned(cone,start,end,h.width);aligned(shaft,start,end,burst?1.11:.27);aligned(lance,start,end,burst?.42:.13)
   shaft.material.opacity=burst?.32:.5;lance.material.opacity=burst?.47:.54
   cone.material.opacity=burst?.19:.095+.035*pulse
   tip.position.lerpVectors(start,strike,cast);tip.scale.setScalar(burst?4.6:3.7)
   disk.visible=true;disk.position.copy(strike);disk.scale.setScalar(h.width)
   disk.scale.y=1;clock.visible=fill.visible=glyph.visible=true
   glyph.rotation.y=t;clock.scale.setScalar(1-cast);wall.scale.y=1.08;wall.position.y=0
   wall.material.opacity=.21;fill.material.opacity=.09
  }
  if(storm)cone.material.opacity=burst?.23:.14
 }
}

function boltPool(root,glow){
 // One dynamic ribbon per sword; resampling analytically keeps the arc
 // continuous even when the next frame is a tenth of a second later.
 const rows=21
 const entries=Array.from({length:14},()=>{
  const obj=group(root)
  const pos=new T.BufferAttribute(new Float32Array((rows+1)*6),3).setUsage(T.DynamicDrawUsage)
  const rgba=new T.BufferAttribute(new Float32Array((rows+1)*8),4),ix=[]
  const out=new T.BufferGeometry()
  for(let j=0;j<=rows;j++){
   const i=j*2
   if(j)ix.push(i-2,i-1,i,i,i-1,i+1)
  }
  out.setAttribute('position',pos);out.setAttribute('color',rgba);out.setIndex(ix)
  const ribbon=flat(obj,out,0xffffff,.94,{vertexColors:true})
  ribbon.frustumCulled=false
  const shaft=flat(obj,new T.OctahedronGeometry(1),white)
  const light=sprite(obj,glow,ice,0,0,0,4,1.31)
  const wave=flat(obj,new T.RingGeometry(.93,1,35,1,-1.11,2.22),ice,.92)
  const echo=flat(obj,new T.RingGeometry(.967,1,35,1,-.87,1.74),white,.82)
  return {obj,pos,rgba,shaft,light,wave,echo,id:-1}
 })
 const p=new V(),previous=new V(),d=new V(),v=new V(),w=new V(),c=new T.Color()
 function sample(b,s,aim,u){
  const r=hypot(s.x,s.z)||1,m=sin(u*PI)
  const θ=s.burst?s.number*TAU/9:s.side*.8
  const spread=s.burst?11.32:2.9
  const sx=(s.burst?cos(θ):s.side)*spread,sy=s.burst?8.47+11.22*sin(θ):1.45+s.side*1.18
  b.set(
   mix(s.x,aim.x,u)+m*sx*s.z/r,
   mix(s.y,aim.y,u)+m*sy,
   mix(s.z,aim.z,u)-m*sx*s.x/r
  )
 }
 return (g,rig,camera)=>{
  for(const m of entries)m.obj.visible=false
  for(const [i,s] of g.shots.entries()){
   if(i>=entries.length)break
   const e=entries[i],aim=rig.targets[s.target]
   const u=clamp(s.age/s.duration),width=(s.burst?.63:s.heavy?1.55:1.03)*(1+u*1.62)
   const colour=s.burst?gold:s.heavy?0xbcffff:ice
   e.obj.visible=true;e.light.material.color.set(colour)
   const tail=min(u,27/s.range)
   c.set(colour)
   for(let j=0;j<=rows;j++){
    const a=j/rows,k=u-tail*(1-a)
    sample(p,s,aim,k);sample(previous,s,aim,k-.01)
    d.subVectors(p,previous).normalize();v.subVectors(camera.position,p).normalize()
    w.crossVectors(d,v).normalize()
    const widthHere=.77*width*(.1+.9*a)*sin(PI*.88*a)
    e.pos.setXYZ(j*2,p.x-widthHere*w.x,p.y-widthHere*w.y,p.z-widthHere*w.z)
    e.pos.setXYZ(j*2+1,p.x+widthHere*w.x,p.y+widthHere*w.y,p.z+widthHere*w.z)
    e.rgba.setXYZW(j*2,c.r,c.g,c.b,a*.91)
    e.rgba.setXYZW(j*2+1,c.r,c.g,c.b,a*.28)
   }
   e.rgba.needsUpdate=e.pos.needsUpdate=true
   e.light.position.copy(p);e.light.scale.setScalar(width*4.1)
   e.shaft.position.copy(p);e.shaft.scale.set(.14*width,.14*width,width*2.3)
   e.shaft.quaternion.setFromUnitVectors(forward,d)
   for(const [j,m] of [e.wave,e.echo].entries()){
    m.visible=!s.burst
    if(!m.visible)continue
    m.position.copy(p);m.quaternion.copy(camera.quaternion);m.rotateZ(s.side*(.83+u)+j*.094)
    m.scale.set(width*(j?.91:1.24),width*(j?1.74:1.91),1)
   }
  }
 }
}

function debris(root,glow){
 const rnd=random(199),n=260
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({fog:false}),n)
 const particles=Array.from({length:n},()=>({age:-1,pos:new V(),velocity:new V(),roll:0}))
 let index=0,last=0
 const dummy=new T.Object3D(),c=new T.Color()
 mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh)
 const flashes=Array.from({length:9},()=>{
  const spriteObj=sprite(root,glow,ice,0,0,0,6,.82)
  const shock=flat(root,new T.RingGeometry(.928,1,52),ice)
  return {spriteObj,shock,age:4}
 })
 function emit(q,count,power,broken,hot){
  for(let j=0;j<count;j++){
   const p=particles[index]
   const a=rnd()*TAU,speed=power*(.32+.76*rnd())
   p.age=0;p.life=(broken?.78:.22)*(.62+rnd()*.88)
   p.pos.copy(q);p.velocity.set(sin(a)*speed,(rnd()-.16)*speed*1.14,cos(a)*speed)
   p.size=(broken?.56:.115)*(.4+.87*rnd());p.roll=rnd()*PI;p.broken=broken
   c.set(broken&&j%3===0?0x574735:j%2?hot?gold:ice:0xfff6a1)
   mesh.setColorAt(index,c)
   index=(index+1)%n
  }
  const f=flashes[last]
  last=(last+1)%flashes.length
  f.age=0;f.size=broken?15:power*.52
  f.shock.position.copy(q);f.spriteObj.position.copy(q)
  f.shock.material.color.set(hot?gold:ice);f.spriteObj.material.color.set(hot?0xff8140:ice)
 }
 function tick(dt,camera){
  for(const [i,p] of particles.entries()){
   if(p.age<0){dummy.scale.setScalar(0)}
   else{
    p.age+=dt
    if(p.age>=p.life)p.age=-1
    p.velocity.y-=dt*(p.broken?45:21);p.pos.addScaledVector(p.velocity,dt)
    dummy.position.copy(p.pos)
    const size=p.age<0?0:p.size*(1-p.age/p.life)
    dummy.scale.set(size,size*(p.broken?2.3:4.74),size)
    dummy.rotation.set(p.roll+p.age*7,p.age*4,p.roll*4+p.age*3.7)
   }
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  for(const f of flashes){
   f.age+=dt
   f.shock.visible=f.spriteObj.visible=f.age<.32
   if(!f.shock.visible)continue
   const t=clamp(f.age/.32)
   f.shock.scale.setScalar(f.size*(.21+.74*t))
   f.shock.material.opacity=.82*(1-t)
   f.shock.quaternion.copy(camera.quaternion)
   f.spriteObj.scale.setScalar(f.size*(2.8-t));f.spriteObj.material.opacity=1.91*(1-t)
  }
 }
 return {emit,tick,dispose(){mesh.dispose()}}
}

export function effects(scene,glow){
 const warn=warning(scene,glow),bolts=boltPool(scene,glow),sparks=debris(scene,glow)
 const shield=flat(scene,new T.SphereGeometry(1.11,20,14),0x65eaff,.22)
 const halo=ring(scene,.91,.052,ice,.68)
 const pos=new V(),trail=Array.from({length:10},()=>sprite(scene,glow,ice,0,0,0,1,0))
 let trailAt=0,finishAt=0
 return {
  draw(g,rig,cam,t,dt,events,still){
   warn(g,rig,t);bolts(g,rig,cam)
   pos.set(g.x,g.y+.92,g.z)
   shield.position.copy(pos);shield.visible=g.guard>0
   halo.position.set(g.x,g.y+.064,g.z);halo.visible=g.guard>0||g.skill>0
   halo.scale.setScalar(1+g.skill*1.25)
   if(g.dash&&!still){
    const m=trail[trailAt];trailAt=(trailAt+1)%trail.length;m.position.copy(pos);m.material.opacity=.61
   }
   for(const m of trail){
    m.material.opacity=max(0,m.material.opacity-dt*2.58);m.visible=m.material.opacity>0
    m.scale.setScalar(.42+4.22*m.material.opacity)
   }
   for(const e of events){
    if(e.type==='hit')sparks.emit(rig.targets[e.target],e.broken?46:e.heavy?16:8,e.broken?29:e.heavy?16:11,e.broken,e.broken||e.burst)
    if(e.type==='land')sparks.emit(pos,10,2.4,false,false)
    if(e.type==='hurt')sparks.emit(pos,19,4.4,false,true)
    if(e.type==='perfect')sparks.emit(pos,18,5,false,false)
   }
   if(g.fall>0&&g.fall>finishAt){
    sparks.emit(rig.targets[Math.floor(g.fall*10)%4],35,41,true,true)
    finishAt=g.fall+.16
   }
   if(!g.fall)finishAt=0
   sparks.tick(dt,cam)
  },
  dispose(){sparks.dispose()}
 }
}
