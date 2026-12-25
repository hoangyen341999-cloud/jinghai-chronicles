import * as T from 'three'
import {Batch} from './craft.js'
import {random,TAU} from './atlas.js'
import {tile} from './old-surface.js'
const {sin,cos,abs,hypot,PI}=Math
function lightShafts({scene,mat,lite}){
 const b=new Batch(),r=random(1396)
 // Full 3D light shafts are gauzy cones instead of a screen tint. Fade
 // their ends before they meet the ground or the canopy.
 function cone(x,y,z,h,w,f=1){
  const dx=h*.7,dz=-h*.41
  for(let i=0;i<9;i++){
   const a=TAU*i/9,q=TAU*(i+1)/9
   const edge=(v,t)=>[x+t*dx+w*cos(v)*(1-t*.63),y+t*h,z+t*dz+w*sin(v)*(1-t*.63)]
   b.tile(edge(a,0),edge(q,0),edge(q,1),edge(a,1),0xffffff,[i/9,0,(i+1)/9,1],f)
  }
 }
 for(let i=0;i<9;i++){
  const x=-8+i*1.54
  cone(x,-1,11+r()*2.3,20,.29+r()*.78,.34+r()*.62)
 }
 cone(-4,-1,12.2,17,3.12,.85);cone(2,-1,8,17,2.2,.92)
 for(let i=0;i<(lite?16:31);i++){
  const y=r()*82
  cone(r()*77-38,y,r()*82-41,19+r()*30,.7+r()*4.24)
 }
 const m=new T.ShaderMaterial({uniforms:{moon:mat.moon,clock:mat.clock},vertexColors:true,
  transparent:true,side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 surface;varying float lightness;
   void main(){
    surface=uv;
    lightness=color.r*smoothstep(.5,4.,distance(cameraPosition,position));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform float moon;uniform float clock;varying vec2 surface;varying float lightness;
    void main(){
     float u=surface.x,v=surface.y;
     float alpha=lightness*pow(max(0.,sin(v*3.14159)),1.18);
     float glitter=.7+.14*sin(u*44.+clock*.33)+.16*sin(u*81.-clock*.41);
     vec3 c=mix(vec3(1.,.84,.55),vec3(.12,.51,1.),moon);
     gl_FragColor=vec4(c,alpha*glitter*.109);
     #include <colorspace_fragment>
    }`
 })
 const obj=b.mesh(m,false,false)
 obj.renderOrder=3
 scene.add(obj)
}
function fireflies(ctx){
 const {scene,mat,lite}=ctx
 const r=random(187),pos=[],id=[]
 function point(x,y,z,s){
  pos.push(x,y,z);id.push(r(),s)
 }
 for(let j=0;j<(lite?480:1200);j++){
  const a=TAU*r(),d=.4+r()*36
  point(d*cos(a),.31+27*r()**2,d*sin(a),.37+r()*.91)
 }
 for(let j=0;j<220;j++)point(-7+r()*15,1+8*r(),r()*16,1.11)
 for(let p of ctx.pads)for(let j=0;j<61;j++)point(p.x+r()*10-5,p.y-3+8*r(),p.z+r()*10-5,.81+r()*.86)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('id',new T.Float32BufferAttribute(id,2))
 const m=new T.ShaderMaterial({
  uniforms:{moon:mat.moon,clock:mat.clock},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`uniform float moon;uniform float clock;attribute vec2 id;
    varying float strength;varying float n;
    void main(){
     n=id.x;
     float a=clock*.68+n*100.;
     vec3 pt=position+vec3(.7*cos(a),.5*sin(a*1.74),.87*sin(a*.74));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
     float d=distance(cameraPosition,pt);
     strength=pow(.5+.5*cos(2.6*a),2.)*smoothstep(.7,3.,d);
     gl_PointSize=clamp(117.*id.y/d*(.57+moon*.41),1.,31.);
    }`,
  fragmentShader:`uniform float moon;varying float strength;varying float n;
    void main(){
     float d=distance(gl_PointCoord,vec2(.5))*2.;
     float broad=pow(max(0.,1.-d),3.);
     vec3 c=n<.7?vec3(1.,.83,.24):vec3(.12,.91,1.);
     float alpha=smoothstep(.84,1.,1.-d)+broad*.76;
     gl_FragColor=vec4(c,(strength+.06)*(.37+moon)*alpha);
     #include <colorspace_fragment>
    }`
 })
 const o=new T.Points(g,m);o.renderOrder=5;scene.add(o)
}
function mist(ctx){
 const {scene,mat}=ctx
 const t=tile(128,(c,n)=>{
  const r=random(721)
  for(let i=0;i<28;i++){
   const x=64+r()*56-28,y=64+r()*45-22,w=18+r()*20
   const g=c.createRadialGradient(x,y,0,x,y,w)
   g.addColorStop(0,'#ffffff88');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,n,n)
  }
 })
 const r=random(834)
 const group=[]
 for(let i=0;i<23;i++){
  const m=new T.SpriteMaterial({map:t,transparent:true,depthWrite:false})
  const o=new T.Sprite(m)
  const d=i<13?0:11.6,w=3+r()*3.3
  o.scale.set(w,w*.55,1);o.renderOrder=2
  scene.add(o);group.push({o,m,x:2+(r()-.5)*10,y:d,z:d?-21:-14.05,phase:r()*TAU})
 }
 for(let i=0;i<19;i++){
  const m=new T.SpriteMaterial({map:t,color:0xefffea,transparent:true,depthWrite:false,opacity:.47})
  const o=new T.Sprite(m)
  o.position.set(61*sin(i*2.4),92+sin(i*6.1)*16,61*cos(i*2.4))
  o.scale.set(91,28,1);o.renderOrder=2;scene.add(o)
 }
 return (clock,night)=>{
  for(const {o,m,x,y,z,phase} of group){
   const a=clock*1.57+phase
   o.position.set(x+.51*sin(a*.87),y+.55+.38*cos(a),z+.52*sin(a))
   m.color.setRGB(.82-night*.77,1.-night*.7,.95-night*.42)
   m.opacity=.44+.26*sin(a)
  }
 }
}
export function forestAir(ctx){
 lightShafts(ctx)
 fireflies(ctx)
 return mist(ctx)
}
