import * as T from 'three'
import {random,mix} from './atlas.js'
const {sin,cos,PI}=Math
export function tile(size,draw){
 const c=document.createElement('canvas')
 c.width=c.height=size
 draw(c.getContext('2d'),size)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=4
 return tex
}
export function treeSkin(){
 const r=random(519)
 return tile(768,(c,n)=>{
  c.fillStyle='#cbbfa2';c.fillRect(0,0,n,n)
  function streak(x,y,width,h,k){
   const b=8*(r()-.5),m=15*(r()-.5)
   c.fillStyle=k
   c.beginPath();c.moveTo(x,y)
   c.bezierCurveTo(x+b,y+h*.2,x+m,y+h*.7,x,y+h)
   c.bezierCurveTo(x+m-width,y+h*.7,x+b-width,y+h*.2,x,y)
   c.fill()
  }
  for(let i=0;i<18000;i++){
   const x=r()*n,y=r()*n,w=i<330?4+r()*18:r()*3+.6,h=12+r()*(w>5?312:77)
   const k=r()<.46?'rgba(51,16,24,'+(.12+r()*.54)+')':'rgba(255,247,205,'+(.12+r()*.57)+')'
   streak(x,y,w,h,k)
   if(y+h>n)streak(x,y-n,w,h,k)
   if(x<20)streak(x+n,y,w,h,k)
  }
  for(let i=0;i<14000;i++){
   const x=r()*n,y=r()*n
   if(sin(x*.053+cos(y*.02))*.48+sin(y*.051+x*.043)+r()*.9>1.61){
    c.fillStyle=r()<.5?'#91994988':'#c3c37266';c.fillRect(x,y,r()*6,r()*8)
   }
  }
 })
}
function earthSkin(){
 const r=random(3166)
 return tile(512,(c,n)=>{
  c.fillStyle='#d4cebb';c.fillRect(0,0,n,n)
  for(let i=0;i<21000;i++){
   const x=r()*n,y=r()*n
   c.fillStyle=['#63493950','#fffcd669','#fffeb172','#2c323330','#826a5662'][i%5]
   c.beginPath()
   const d=i<500?r()*20+4:1+r()*3
   c.ellipse(x,y,d,d*r(),r()*PI,0,2*PI);c.fill()
  }
 })
}
function irradiance(){
 const r=random(4111)
 const tileMap=tile(256,(c,n)=>{
  c.fillStyle='#fff';c.fillRect(0,0,n,n)
  c.fillStyle='#0007'
  for(let i=0;i<1260;i++){
   const a=r()*n,b=r()*n
   if(sin(a*PI/64+1)+cos(b*PI/32)>.61&&r()<.83)continue
   const w=r()*7+3
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    const x=a+u*n,y=b+v*n
    if(x< -13||y< -13||x>n+13||y>n+13)continue
    c.beginPath();c.ellipse(x,y,w,w*.71,a+b,0,PI*2);c.fill()
   }
  }
 })
 tileMap.colorSpace=T.NoColorSpace
 return tileMap
}
export function createSun(scene,camera,lite){
 const clock={value:0},moon={value:0},cutout={value:irradiance()}
 const fog=new T.FogExp2(0xa3c9af,.023)
 scene.fog=fog
 const day=new T.Color(0x8ec5c2),night=new T.Color(0x234575)
 const ambient=new T.HemisphereLight(0xffecd1,0x5a7776,1.65),light=new T.DirectionalLight(0xffe6ae,2.22)
 light.position.set(36,71,-21)
 scene.add(light,ambient)
 const dusk=new T.Color(0x7298e3)
 const sky=new T.Mesh(new T.SphereGeometry(241,28,17),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{dark:moon,fog:{value:fog.color}},
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`varying vec3 ray;uniform float dark;uniform vec3 fog;
   float ridge(float a,float b,float f){
    return sin(a*8.+f)*.034+sin(a*20.+f*2.4)*.041+abs(sin(a*36.-f))*.029+sin(a*6.+f)*.041+b+cos(a*95.)*.011+cos(a*233.)*.004;
   }
   void main(){
    vec3 v=normalize(ray);float h=smoothstep(-.12,.55,v.y);
    vec3 col=mix(fog,mix(vec3(.118,.486,.704),vec3(.003,.012,.081),dark),h);
    float peak=smoothstep(68.,125.,cameraPosition.y);
    if(peak>0.&&v.y<.42){
     float angle=atan(v.z,v.x);
     float y=v.y+(cameraPosition.y-135.)*.00081;
     vec3 tint=mix(vec3(.89,.777,.49),vec3(.076,.131,.316),dark);
     vec3 panorama=mix(tint,col,smoothstep(-.055,.42,y));
     float distant=ridge(angle,.071,2.);
     float near=ridge(angle,-.033,3.);
     vec3 stone=mix(vec3(.116,.252,.271),vec3(.011,.036,.077),dark);
     panorama=mix(panorama,mix(tint,stone,.35),(1.-smoothstep(distant-.001,distant+.001,y))*smoothstep(-.18,.1,y));
     panorama=mix(panorama,mix(tint,stone,.77),(1.-smoothstep(near-.002,near+.001,y))*smoothstep(-.16,.043,y));
     float blanket=sin(angle*28.+y*26.)*.028+sin(angle*68.-y*13.)*.011-.13;
     panorama=mix(panorama,mix(fog,tint,.72),.84*(1.-smoothstep(blanket-.09,blanket+.04,y)));
     col=mix(col,panorama,peak*smoothstep(-.54,-.15,y));
    }
    float s=max(0.,dot(v,normalize(vec3(.56,.82,-.53))));
    col+=mix(vec3(.63,.47,.22),vec3(.087,.111,.216),dark)*pow(s,13.);
    col+=vec3(1.,.96,.81)*(1.1*smoothstep(.9983,.9987,s)+.8*pow(s,173.));
    vec2 ij=floor(v.xy*422.);
    float val=fract(sin(dot(ij,vec2(43.65,95.13)))*1371.46);
    col+=dark*h*pow(val,400.)*.93;
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.frustumCulled=false;sky.renderOrder=-12
 scene.add(sky)
 // One projected, moving shadow field is sampled by trunks, forest floor and canopy.
 function material(map=null,wind=0,light=0,alpha=0){
  const m=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:alpha})
  m.customProgramCacheKey=()=>['forest',wind,light,alpha].join('-')
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{clock,moon,cutout})
   s.vertexShader=`uniform float clock; varying vec3 vp;varying vec3 vn;
   `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vp=(modelMatrix*vec4(position,1.)).xyz;vn=mat3(modelMatrix)*normal;
     transformed.x+=${wind.toFixed(4)}*uv.y*(.53*sin(clock*1.57+vp.y*.45+vp.x*.27)+.44*cos(vp.z*.81+clock*2.11));
    `)
   s.fragmentShader=`uniform float clock;uniform float moon;uniform sampler2D cutout;varying vec3 vp;varying vec3 vn;
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    ${alpha?'float guard=distance(vp,cameraPosition); if(guard<mix(.75,3.9,smoothstep(2.1,7.3,vp.y)))discard;':''}
    vec2 a=vp.xz-vp.y*vec2(.59,-.56);
    float leaf=texture2D(cutout,a*.039+sin(clock*.49+vp.z*.41)*.003).r;
    float beam=texture2D(cutout,a*.009).r;
    float sun=smoothstep(.25,.92,leaf*.7+beam*.47);
    float path=1.-smoothstep(.0,4.7,length(vp.xz-vec2(-2.4,9.)));
    sun=max(sun,.29*path);
    float edge=clamp(dot(normalize(vn),normalize(vec3(.55,.74,-.52)))*.5+.5,.08,1.);
    float high=smoothstep(45.,142.,vp.y);
    vec3 shade=mix(vec3(.065,.158,.25),vec3(.011,.047,.123),moon);
    vec3 morning=mix(vec3(1.38,1.12,.63),vec3(.092,.24,.62),moon);
    vec3 bounce=vec3(.12,.25,.38)*max(0.,1.-max(vp.y,0.)*.13);
    vec3 illum=shade*(.54+.85*edge)+bounce*(1.-edge)*.65+morning*(.014+sun*.95+high*.15)*(.29+.93*edge);
    diffuseColor.rgb*=illum*${(map?(alpha?.86:1.64):.89).toFixed(3)}+${light.toFixed(3)}*(.28+moon*.38);
   `)
  }
  return m
 }
 const mat={clock,moon,material,bark:material(treeSkin()),earth:material(earthSkin()),solid:material()}
 function tick(t,f){
  clock.value=t;moon.value=f
  sky.position.copy(camera.position)
  ambient.intensity=mix(1.8,1.14,f)
  ambient.color.setHex(0xfff4df).lerp(dusk,f)
  light.intensity=mix(2.16,1.14,f)
  light.color.setHex(0xffe5ad).lerp(dusk,f)
  const elevated=Math.min(1,Math.max(0,camera.position.y/105))
  fog.density=mix(.022,.011,elevated)
  fog.color.copy(day).lerp(night,f)
  scene.background=fog.color
 }
 return {mat,tick,dispose(){cutout.value.dispose()}}
}
