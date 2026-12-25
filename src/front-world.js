import * as T from 'three'
import {makeFlocks} from './front-flock.js'
import {fronts} from './front-rules.js'
import {blade,paint} from './sword-garden.js'
import {TAU,random,floor} from './atlas.js'
const {cos,sin}=Math
// World-space contagion on existing terrain, independent of the battle camera.
export function wardSky(scene,state){
 const fly=makeFlocks(scene,state),shrine=new T.Group(),halo=new T.Group(),auras=[]
 scene.add(shrine)
 const glow=paint(128,128,c=>{
  const gr=c.createRadialGradient(64,64,0,64,64,64)
  for(const [d,v] of [[0,'#fff'],[.07,'#fffce7'],[.3,'#ffd4776b'],[1,'#da7a2300']])gr.addColorStop(d,v)
  c.fillStyle=gr;c.fillRect(0,0,128,128)
 })
 const beam=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 beam.scale.setScalar(4.6);shrine.add(halo,beam)
 shrine.position.set(88,71.45,-100)
 const seal=blade(shrine,false,glow).base
 seal.rotation.z=Math.PI;seal.scale.setScalar(1.57);seal.position.y=.74
 for(let i=0;i<5;i++){
  const r=1.33+i*.072
  const ring=new T.Mesh(new T.TorusGeometry(r,i===0?.022:.008,6,100,TAU*(i? .795:1)),new T.MeshBasicMaterial({color:i%2?0xdcffff:0xffbe47,transparent:true,opacity:.77,depthWrite:false}))
  if(i>2)ring.rotation.y=1.15
  halo.add(ring)
 }
 const rng=random(56),pts=new T.BufferGeometry()
 pts.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:250},()=>{
  const a=TAU*rng(),r=.94+rng()*.95
  return [r*sin(a),r*cos(a),rng()*.9-.5]
 }).flat(),3))
 shrine.add(new T.Points(pts,new T.PointsMaterial({color:0xffec98,size:.045,transparent:true,depthWrite:false})))
 for(const q of fronts){
  const root=new T.Group();scene.add(root);auras.push(root)
  const y=floor(q.x,q.z,q.y),r=q.radius?Math.min(19,q.radius*.64):q.i===9?14:7
  root.position.set(q.x,y,q.z)
  const parts=[]
  for(let i=0;i<110;i++){
   const a=TAU*rng(),d=r*(.35+.65*rng())
   parts.push([sin(a)*d,rng()*11,cos(a)*d])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(parts.flat(),3))
  const ash=new T.Points(g,new T.PointsMaterial({size:.23,color:0xff6731,transparent:true,opacity:.87,depthWrite:false}))
  const lava=new T.Mesh(new T.CylinderGeometry(r*.55,r,15,36,1,true),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
   uniforms:{time:{value:0},f:{value:0}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform float time,f;
   void main(){float x=v.x*6.28318;float y=v.y;float j=.5+.5*sin(x*12.+time+2.*sin(27.*x-3.*time+y*12.));
   float a=(1.-smoothstep(.1,.27+.42*j,y))*(.1+.42*j);gl_FragColor=vec4(1.,.062,.11+f*.34,a*(f*.9+.19));}`}))
  lava.position.y=6.84
  root.add(ash,lava)
 }
 return (cam,w,t,view)=>{
  fly(cam,w,t,view)
  const war=state.modes.fronts
  shrine.visible=!!war&&w.outcome==='active'&&w.elapsed<1440&&!war.relic&&!w.fallen
  if(shrine.visible){
   shrine.position.y=71.49+.11*sin(t*1.7)
   seal.rotation.y=t*.92;halo.rotation.z=.5*t
   halo.children.forEach((m,i)=>m.rotation.z=i*2+t*(i%2?1:-.7))
   if(view?.altar){
    const tall=cam.aspect<1
    cam.position.set(88+.64*sin(.27*t),71.3,tall?-93.4:-94.7)
    cam.lookAt(tall?88:89.76,tall?70.34:71.55,-100)
   }
  }
  auras.forEach((a,i)=>{
   const g=war?.sites[i]
   a.visible=!!g&&w.outcome==='active'&&g.result!=='saved'&&w.elapsed<1504
   if(!a.visible)return
   const [flame,rim]=a.children,uni=rim.material.uniforms
   uni.f.value=g.taint;uni.time.value=t
   rim.rotation.y=sin(t*.17)*.27
   flame.rotation.y=t*.19
   flame.material.opacity=.49+.26*sin(i+t*1.9)
   a.scale.y=.45+g.taint*1.3
  })
 }
}

