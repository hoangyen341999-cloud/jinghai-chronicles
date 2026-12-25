import * as T from 'three'
import {stroke} from './whale-motion.js'
import {Batch,ink,gold,cream,lantern} from './craft.js'
import {mapTexture} from './land.js'
import {terrain,random,TAU} from './atlas.js'
const {cos,sin,PI}=Math
// A separate camera and lookout keep the seating pose clear of the pavilion.
export function ledge(scene,images,whale){
 const g=new T.Group(),a=new Batch(),stone=new Batch(),r=random(4545)
 for(let i=0;i<23;i++){
  let t=TAU*r(),w=2.5*r()+.4
  stone.ball(w*cos(t),-3.1+r(),sin(t)*w,1.5+r(),2.01,1+r(),0x839699,8,5)
 }
 stone.pole(0,-1.88,0,1.9,3.1,0xb4aaa4,2.49,10)
 const texture=mapTexture(images.cliff)
 g.add(stone.mesh(new T.MeshLambertMaterial({map:texture,vertexColors:true,side:T.DoubleSide})))
 a.pole(0,-.08,0,.16,1.17,0xad815a,1.16,38)
 a.pole(0,.08,0,.048,1.13,0xdbb57a,1.1,38)
 a.band(0,.129,0,1.04,.025,ink,48)
 for(let j=0;j<4;j++)a.band(0,.132,0,.78+j*.055,.007,0x886442)
 for(let s of [-1,1]){
  a.pole(s*1.83,0,.08,.24,.32,0x846944,.3,10)
  lantern(a,s*1.83,.67,.08,1.4)
 }
 let reeds=new Batch()
 for(let j=0;j<95;j++){
  let side=j%2===0?-1:1,x=(2+r()*.65)*side,z=r()*3-1.22,h=.24+r()*.89
  let top=x+.13+sin(z*2.6)*.12
  reeds.rod([x,-.4,z],[top,h,z+.2],.014,.009,0xc5af62,4)
  reeds.rod([top,h,z+.2],[top+.23,h+.32,z+.27],.047,.003,0xffefbd,5)
  reeds.rod([x,-.11,z],[x-.27,h*.54,z+.45],.067,.004,0x838343,4)
 }
 g.add(a.mesh(),reeds.mesh())
 const traveler=whale.group.clone()
 traveler.scale.setScalar(.83)
 g.add(traveler)
 const pool=new T.PointLight(0xffad5a,0,7,1.9)
 pool.position.set(0,1.56,.43);g.add(pool)
 const rain=new T.BufferGeometry(),pos=new Float32Array(3*2*540)
 for(let j=0;j<540;j++){
  let x=r()*18-9,z=r()*18-9,y=r()*13-2
  pos.set([x,y,z,x-.046,y+.24,z],6*j)
 }
 rain.setAttribute('position',new T.BufferAttribute(pos,3))
 const lines=new T.LineSegments(rain,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`uniform float time;
 void main(){
  vec3 a=position;
  a.y=mod(a.y-time*6.6+2.,13.)-2.;
  a.x+=sin(a.z+time)*.38;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
 }`,fragmentShader:`void main(){gl_FragColor=vec4(.79,.93,1.,.31);}`}))
 lines.frustumCulled=false
 g.add(lines);scene.add(g);g.visible=false
 return {group:g,step(t,rest,weather,night){
  g.visible=!!rest
  if(!rest)return
  if(g.position.y===0)g.position.set(83,1.81,41)
  g.rotation.y=-2.48
  lines.visible=weather==='rain'&&!matchMedia('(prefers-reduced-motion:reduce)').matches
  lines.material.uniforms.time.value=t
  const age=t-rest,a=age*.039+1.29
  traveler.position.set(36*cos(a),1.37+2.57*sin(age*.097+.4),-34-9.6*sin(a))
  traveler.rotation.set(.03*cos(t*.27),Math.atan2(-9.6*cos(a),36*sin(a)),-.074*cos(age*.097+.4),'YZX')
  stroke(traveler,t,0,1.7)
  pool.intensity=3.5+3.92*night
  reeds.position?.set(0,0,0)
 }}
}
