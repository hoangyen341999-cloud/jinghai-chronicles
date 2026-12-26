import * as T from 'three'
import {Batch,lantern} from './craft.js'
import {haloTexture} from './beastLight.js'
import {TAU} from './atlas.js'
import {closest} from './relics.js'
import {pads,furnace} from './twin-flame.js'
const {cos,sin}=Math
const luminous=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
function halo(parent,texture,size,color,opacity=.8){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
 sprite.scale.setScalar(size);parent.add(sprite)
 return sprite
}
// Two folded lanterns sit in open lotus cups, with fine wire stems and tassels.
export function lotusLights(parent){
 const frame=new T.Group(),map=haloTexture()
 parent.add(frame);frame.name='同心结 · 双莲'
 const lamps=[0xff7048,0xffc45c].map((tint,k)=>{
  const body=new T.Group(),b=new Batch()
  frame.add(body)
  lantern(b,0,.06,0,1)
  b.pole(0,-.31,0,.12,.29,0xb75030,.26,12)
  b.band(0,-.24,0,.31,.052,0xffdf92)
  for(let i=0;i<9;i++){
   const a=i*TAU/9
   const pt=(d,r,h)=>[r*cos(a+d),h,r*sin(a+d)]
   b.tile(pt(0,.12,-.3),pt(-.36,.34,-.16),pt(0,.39,.05),pt(.36,.34,-.16),i%2?tint:0xffaf87)
   b.rod(pt(-.36,.34,-.16),pt(0,.39,.05),.012,.008,0xffe6b0,4)
   b.rod(pt(.36,.34,-.16),pt(0,.39,.05),.012,.008,0xffe6b0,4)
  }
  b.rod([0,-.26,0],[0,-.64,0],.018,.051,0xe66736)
  b.ball(0,-.46,0,.045,.05,.045,0xffde8d)
  body.add(b.mesh(luminous(),false,false))
  halo(body,map,2.93,k?0xffca4f:0xff6231)
  body.scale.setScalar(.48)
  return body
 })
 return (p,t,on)=>{
  frame.visible=on
  if(!on)return
  if(p)frame.position.set(p.x,p.y,p.z)
  lamps.forEach((lamp,i)=>{
   const a=t*.93+i*Math.PI+.26
   lamp.position.set(1.03*cos(a),1.35+.33*sin(t*2+i*3.1),1.03*sin(a))
   lamp.rotation.set(.09*sin(3*a),-a,.16*cos(t*2.58+i))
  })
 }
}
function stardust(scene){
 const g=new T.Group(),map=haloTexture()
 scene.add(g)
 const count=110,geometry=new T.BufferGeometry()
 const pos=new T.Float32BufferAttribute(new Float32Array(3*count),3)
 geometry.setAttribute('position',pos)
 const points=new T.Points(geometry,new T.PointsMaterial({map,size:.24,color:0xffdc6f,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 points.frustumCulled=false;g.add(points)
 const path=new T.Group(),b=new Batch()
 for(let i=0;i<12;i++){
  const z=i*1.18+1.13
  for(const d of [-1,1])b.tile([0,0,z+.36],[d*.195,0,z],[d*.097,0,z-.014],[0,0,z+.18],0xffd674)
  b.ball(0,0,z+.41,.039,.052,.039,0xfffcaa)
 }
 path.add(b.mesh(luminous(),false,false));g.add(path)
 return (p,t,on,target)=>{
  g.visible=on
  if(!on)return
  g.position.set(p.x,p.y,p.z)
  for(let i=0;i<count;i++){
   const a=i*.117-t*1.5,r=.88+.21*cos(t*.42+i*1.7)
   pos.setXYZ(i,r*cos(a),.4+1.8*((i/count+t*.21)%1)+.22*sin(a),r*sin(a))
  }
  pos.needsUpdate=true
  path.visible=!!target
  if(target){
   path.position.y=.79
   path.lookAt(target.x,target.y+.79,target.z)
   path.scale.z=Math.min(1,Math.hypot(target.x-p.x,target.y-p.y,target.z-p.z)/15.2)
  }
 }
}
function forgePads(scene){
 const group=new T.Group(),map=haloTexture()
 group.name='双星合铸 · 霜焰双阵';scene.add(group)
 const circles=pads.map(({x,y,z,color},i)=>{
  const root=new T.Group(),b=new Batch(),jewel=new Batch()
  root.position.set(x,y+.096,z);group.add(root)
  b.band(0,0,0,1.24,.032,color,66);b.band(0,0,0,1.11,.021,0xffe4a8,66)
  for(let j=0;j<12;j++){
   const a=j*TAU/12
   const at=(d,r)=>[r*cos(a+d),.02,r*sin(a+d)]
   b.path([at(-.19,.77),at(0,1.01),at(.19,.77),at(0,.42),at(-.19,.77)],.016,color,4)
   b.ball(...at(0,1.176),.034,.019,.034,0xffe2a0)
  }
  for(let j=0;j<4;j++){
   const a=j*TAU/4
   const p=[.152*cos(a),0,.152*sin(a)]
   jewel.rod([0,-.275,0],p,.006,.019,color,4)
   jewel.rod(p,[0,.275,0],.019,.006,color,4)
  }
  jewel.ball(0,0,0,.065,.113,.065,0xffedbd,8,5)
  const rune=b.mesh(luminous(),false,false),gem=jewel.mesh(luminous(),false,false)
  const glow=halo(root,map,2.17,color,.82)
  const pool=new T.Mesh(new T.CircleGeometry(1.22,52),new T.MeshBasicMaterial({color,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}))
  pool.rotation.x=-Math.PI*.5;root.add(pool,rune,gem)
  return (t,held,lit)=>{
   gem.position.set(0,(held?2.33:1.37)+.119*sin(2.3*t+i),0)
   gem.rotation.y=t*1.62
   glow.position.copy(gem.position)
   rune.rotation.y=t*(lit?1.17:.26)*(i?1:-1)
   pool.material.opacity=lit?.51:held?.34:.16
   glow.material.opacity=lit?1.2:held?.92:.66
   gem.scale.setScalar(lit?1.43:1)
  }
 })
 const bridge=new Batch()
 for(const offset of [-1,1]){
  const points=Array.from({length:41},(_,i)=>{
   const x=i/20-1
   return [x*2.82,2.3+(1-x*x)*(1.39+offset*.076),.32+offset*.08]
  })
  bridge.path(points,.022,offset===1?0xffc257:0x70ebff,5)
 }
 const arc=bridge.mesh(luminous(),false,false)
 arc.position.set(furnace.x,furnace.y,furnace.z);group.add(arc)
 return (p,t,f,uid,members)=>{
  group.visible=!!f&&Math.hypot(p.x-furnace.x,p.z-furnace.z)<70
  if(!group.visible)return
  const occupants=[{...p,uid},...members]
  circles.forEach((step,i)=>{
   const q=pads[i],held=occupants.some(m=>Math.hypot(m.x-q.x,m.z-q.z)<1.24&&Math.abs(m.y-q.y)<.91)
   step(t,held,Object.values(f.hits).includes(i)||f.stage===3)
  })
  arc.visible=f.stage===3||f.ready.length>=2
 }
}
export function vaultField(scene,s){
 let lights,stars,pedestals
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 return (p,clock,f,uid,members,hidden)=>{
  const q=s.modes.vault,t=still.matches?0:clock
  if(q?.wind>s.time&&!hidden)p.boost=Math.max(.3,p.boost)
  if(q?.seal>s.time||lights){
   lights??=lotusLights(scene);lights(p,t,!hidden&&q?.seal>s.time)
  }
  if(q?.star>s.time||stars){
   const active=!hidden&&q?.star>s.time
   stars??=stardust(scene);stars(p,t,active,active&&closest(s,p,false,Infinity))
  }
  if(f||pedestals){
   pedestals??=forgePads(scene);pedestals(p,t,hidden?null:f,uid,members)
  }
 }
}
