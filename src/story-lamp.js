import * as T from 'three'
import {Batch,lantern} from './craft.js'
import {islands,TAU} from './atlas.js'

// The five lights remember the answers, even after a letter is rewritten.
export function bridgeLight(scene,s){
 const group=new T.Group(),batch=new Batch()
 group.name='云起 · 朱桥还灯'
 group.position.set(-1.52,9.34,27.05)
 lantern(batch,0,-.95,0,1.38)
 batch.pole(0,-.4,0,.4,.011,0xffcf73)
 group.add(batch.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false))
 const glow=new T.Mesh(new T.PlaneGeometry(2.25,2.25),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 v; void main(){v=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;p.z+=.38;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 v; void main(){float a=1.-smoothstep(.0,.5,length(v));gl_FragColor=vec4(1.,.58,.16,.87*a*a);}'
 }))
 glow.position.y=-.95;group.add(glow)
 const gem=new T.OctahedronGeometry(.055)
 const lights=islands.map(q=>{
  const mote=new T.Mesh(gem,new T.MeshBasicMaterial())
  group.add(mote)
  return mote
 })
 scene.add(group)
 return (visible,t)=>{
  group.visible=visible
  if(!visible)return
  group.rotation.z=.06*Math.sin(t*1.4)
  for(const [i,q] of islands.entries()){
   const gem=lights[i],second=s.trip[q.id]?.n===1,a=TAU*i/5+t*.45
   gem.material.color.set(second?q.color:0xffef9b)
   gem.position.set(Math.cos(a)*.62,-.96+.15*Math.sin(2*a),Math.sin(a)*.62)
   gem.rotation.y=a*3
  }
 }
}
