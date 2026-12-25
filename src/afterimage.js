import * as T from 'three'
import {random,TAU} from './atlas.js'
const {sin,cos}=Math
// The very same articulated character is drawn once in a separate depth layer.
// Resolve depth into one colour texture before compositing. A soft outline in
// screen space keeps the translucent figure visible against roofs and water.
export function wanderingSoul(scene,hero,renderer){
 const ghosts=new T.Scene(),stars=new T.Scene(),trail=[],root=hero.group
 let layer=null
 const size=new T.Vector2(),back=new T.Color(),stage=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const finish=new T.ShaderMaterial({uniforms:{image:{value:null},dp:{value:new T.Vector2()}},
  depthTest:false,depthWrite:false,transparent:true,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v;uniform vec2 dp;uniform sampler2D image;
   void main(){
    vec4 core=texture2D(image,v);
    float rim=0.;float glow=0.;
    for(int i=0;i<8;i++){
     float f=float(i)*.785398;
     vec2 off=vec2(sin(f),cos(f))*dp;
     rim+=texture2D(image,v+off*1.8).a;
     glow+=texture2D(image,v+off*7.6).a+texture2D(image,v+off*13.7).a;
    }
    float edge=clamp(rim*.19+.048*glow,0.,1.);
    vec3 col=mix(vec3(.19,.83,1.),core.rgb,clamp(core.a*1.8,0.,1.));
    gl_FragColor=vec4(col,core.a+(1.-smoothstep(0.,.54,core.a))*.55*edge);
    #include <colorspace_fragment>
   }`})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),finish)
 stage.add(quad)
 const time={value:0},foot={value:0}
 const light=new T.ShaderMaterial({uniforms:{t:time,base:foot},transparent:false,blending:T.NoBlending,side:T.DoubleSide,depthWrite:true,
  vertexShader:`varying vec3 n,v,pt;
   void main(){vec4 w=modelMatrix*vec4(position,1.);
    pt=w.xyz;n=normalize(normalMatrix*normal);v=(viewMatrix*w).xyz;
    gl_Position=projectionMatrix*vec4(v,1.);
   }`,
  fragmentShader:`varying vec3 n,v,pt;uniform float t,base;
   void main(){
    vec3 N=normalize(n);
    float edge=pow(1.-abs(dot(N,normalize(v))),2.);
    float h=pt.y-base;
    float wave=sin(h*13.+t*2.1+pt.z*2.+pt.x*3.);
    float fleck=pow(max(0.,wave),18.);
    float l=.48+.48*dot(N,normalize(vec3(.31,.62,.73)));
    vec3 c=mix(vec3(.009,.093,.31),vec3(.07,.52,.73),l);
    c=mix(c,vec3(.25,.95,1.),smoothstep(1.1,1.9,h)*.58);
    c+=vec3(.37,1.3,1.4)*(edge+.13*fleck);
    c+=vec3(.62,.45,.2)*pow(max(0.,sin(7.*h+t*1.5)),8.)*.17;
    gl_FragColor=vec4(c,(.65+.27*edge+.06*l)*smoothstep(-.1,.66,h));
    #include <colorspace_fragment>
   }`})
 const aura=new T.Group();stars.add(aura)
 const rng=random(711),N=154,points=new T.BufferGeometry(),buf=new Float32Array(N*3),shades=new Float32Array(N*3)
 const bits=Array.from({length:N},(_,i)=>{
  shades.set(i%7?[.42,1,1]:[1,.76,.32],3*i)
  return [rng()*TAU,rng(),.21+.44*rng(),.12+.44*rng()]
 })
 points.setAttribute('color',new T.BufferAttribute(shades,3))
 points.setAttribute('position',new T.BufferAttribute(buf,3))
 const dotMat=new T.PointsMaterial({size:.023,transparent:true,opacity:.84,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true})
 const dust=new T.Points(points,dotMat)
 dust.frustumCulled=false;aura.add(dust)
 const threadMat=new T.LineBasicMaterial({color:0x80f1ff,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false})
 for(let k=0;k<4;k++){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(65*3),3))
  const line=new T.Line(geo,threadMat)
  line.frustumCulled=false;aura.add(line);trail.push(geo)
 }
 let bound=false,active=false,twist=0
 function release(){
  if(bound){scene.add(root);bound=false;root.visible=true}
  active=false
  if(layer){layer.dispose();layer=null;finish.uniforms.image.value=null}
 }
 function place(camera,q,t,still){
  if(!q){release();return}
  if(!bound){ghosts.add(root);bound=true;twist=q.yaw}
  active=true
  const u=still?0:t,{x,y,z,pitch,yaw,zoom}=q
  const dist=zoom*cos(pitch)
  camera.position.set(x+sin(yaw)*dist,Math.max(.6,y+.93-zoom*sin(pitch)),z+cos(yaw)*dist)
  camera.lookAt(x,y+1.04,z)
  twist+=.19*Math.atan2(sin(yaw-twist),cos(yaw-twist))
  root.visible=true
  root.position.set(x,y+.062*sin(u*1.91),z)
  root.rotation.set(-.13,twist+.075*sin(u*.6),.05*sin(u*1.58),'YXZ')
  time.value=u;foot.value=root.position.y
  aura.position.copy(root.position)
  const pos=points.attributes.position
  for(let i=0;i<N;i++){
   const [a,b,r,v]=bits[i],f=(b+u*v)%1,A=a+1.4*f
   pos.setXYZ(i,cos(A)*r*f,f*2.1-.13,sin(A)*r*f)
  }
  pos.needsUpdate=true
  for(let k=0;k<4;k++){
   const a=trail[k].attributes.position
   for(let j=0;j<=64;j++){
    const f=j/64,angle=2.4*f+k*1.57+u*.74
    const r=.053+.294*sin(f*2.88)+.04*cos(f*14.+u)
    a.setXYZ(j,cos(angle)*r,-.22+1.45*f+.07*cos(u+k),sin(angle)*r)
   }
   a.needsUpdate=true
  }
 }
 function draw(cam,wide){
  if(!active||wide)return
  const old=renderer.autoClear,transparency=renderer.getClearAlpha()
  renderer.getClearColor(back);renderer.getDrawingBufferSize(size)
  const scale=Math.min(1,1350/Math.max(size.x,size.y))
  const width=Math.round(size.x*scale),height=Math.round(size.y*scale)
  if(!layer||layer.width!==width||layer.height!==height){
   layer?.dispose();layer=new T.WebGLRenderTarget(width,height)
   finish.uniforms.image.value=layer.texture
   finish.uniforms.dp.value.set(1/width,1/height)
  }
  renderer.setRenderTarget(layer)
  renderer.setClearColor(0,0)
  ghosts.overrideMaterial=light;renderer.render(ghosts,cam)
  renderer.setRenderTarget(null)
  renderer.setClearColor(back,transparency)
  renderer.autoClear=false
  renderer.render(stage,flat)
  renderer.clearDepth();renderer.render(stars,cam)
  renderer.autoClear=old
 }
 function dispose(){
  release();for(const item of [points,light,quad.geometry,finish,dotMat,threadMat,...trail])item.dispose()
 }
 return {place,draw,dispose}
}
