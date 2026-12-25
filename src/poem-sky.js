import * as T from 'three'
import {random} from './atlas.js'
const palettes=[
 // horizon, zenith, sun, deep water, haze, slopes, highlight, glow, light height
 [0xffeac1,0x328eb0,0xffe699,0x246969,0xb1d5ce,0x155868,0x8faf6a,0xf9958c,.24],
 [0xffdaac,0x6574ad,0xffdf91,0x245874,0xbfbbda,0x293e5a,0x726798,0xbf92ca,.4],
 [0xd7e6e4,0x4d7291,0xffeac6,0x425f70,0xd3e9f3,0x3c5365,0xd5e7ea,0xed7648,.32],
 [0xffbf75,0x6b849d,0xffdf7c,0x885732,0xf5c27d,0xae5930,0xf3bf72,0xde6924,.132],
 [0xffce81,0x877993,0xffca50,0x25566b,0xdeb07e,0x474a4a,0xba633b,0xe14522,.207],
 [0xff9367,0x142049,0xffce7b,0x122849,0xa17687,0x1c3042,0x613a63,0xf59c5b,.18],
 [0x8b6580,0x071539,0xffdb96,0x141d41,0x605572,0x102135,0x333355,0xff892a,.33],
 [0xffddb0,0x2a91bd,0xffefb5,0x175d7f,0xa4cfd6,0x154651,0x689a84,0xf2743b,.245],
 [0x9bc9df,0x100d3d,0xffefbc,0x144974,0x6993c4,0x26385f,0x6383ad,0xffcc82,.27]]
const {sin,cos}=Math
const rgb=c=>new T.Color(c).convertLinearToSRGB()
export function season(land,id){
 const [mist,sky,sun,water,fog,base,top,bloom,elevation]=palettes[land]
 const dark=[5,6,8].includes(land)||[9,11,36,38,39].includes(id)
 return {mist:dark&&land<5?0x58728d:mist,sky:dark&&land<5?0x0b1538:sky,sun,water,fog:dark&&land<5?0x617895:fog,base,top,bloom,elevation,land,id,dark}
}
function noise(){
 const n=256,r=random(331)
 const map=new T.DataTexture(Uint8Array.from({length:n*n},()=>r()*256),n,n,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
const clouds=`
float n(vec2 p){return texture2D(rnd,p*.00390625).r;}
float fb(vec2 p){
 mat2 m=mat2(1.58,1.19,-1.19,1.58);
 float a=.52*n(p);
 p=m*p;a+=.265*n(p);
 p=m*p;a+=.13*n(p);
 p=m*p;a+=.068*n(p);
 p=m*p;a+=.036*n(p);
 return a;
}
`
const atmosphere=`
uniform float time,night,globe,starfield;
uniform vec3 mist,sky,light,star;
uniform sampler2D rnd;
varying vec3 v;
${clouds}
float spark(vec2 p,float scale){
 vec2 u=p*scale,id=floor(u),delta=fract(u)-.5;
 float seed=n(id*3.6);
 delta+=vec2(n(id),n(id+7.4))*.54-.27;
 return smoothstep(.75,.925,seed)*exp(-dot(delta,delta)*225.)*(.68+.32*sin(17.*seed+time*.76));
}
void main(){
 vec3 d=normalize(v);
 float y=max(d.y,0.);
 vec2 screen=d.xy/(.64+abs(d.z)*.52);
 float h=pow(clamp(y*1.47,0.,1.),.68);
 vec3 col=mix(mist,sky,h);
 float l=distance(d,star);
 vec2 m=vec2(d.x-star.x,d.y-star.y);
 float haze=exp(-l*5.0);
 col+=light*(.32*haze+.20*exp(-l*12.));
 vec2 celestial=screen*mat2(.86,.51,-.51,.86);
 float band=exp(-abs(celestial.y-.34)*6.);
 vec3 gas=mix(vec3(.41,.22,.43),vec3(.13,.44,.49),fb(celestial*8.));
 float starry=smoothstep(.03,.5,y)*starfield;
 col+=starry*(gas*band*(.42+.65*fb(celestial*17.))+vec3(.98,.89,.81)*(spark(screen,116.)+spark(screen,60.)*.83));
 float crater=fb(m*65.)*.24+.76;
 float inDisk=1.-smoothstep(globe-.001,globe+.001,l);
 float crescent=smoothstep(-.2,1.,(m.x+m.y)/globe);
 vec3 orb=mix(light*1.33,vec3(1.,.964,.793)*(crater+.09*crescent)+.05,night);
 col=mix(col,orb,inDisk);
 col+=vec3(1.,.83,.58)*.39*exp(-abs(l-globe)*88.);
 float fade=smoothstep(0.,.085,y);
 vec2 p=d.xz/(.055+y)*1.87;
 p.x+=.014*time;
 float field=fb(p+vec2(.28,0.)*fb(p*3.));
 float cover=smoothstep(.47,.71,field)*fade;
 vec3 lit=mix(vec3(.99,.962,.888),mist*.83+.125,night);
 vec3 cloud=mix(lit,mist*.56+sky*.3,smoothstep(.51,.78,field));
 cloud+=light*(.22*haze+.26*(1.-smoothstep(.48,.54,field)));
 col=mix(col,cloud,cover*(.79-.29*night));
 col=mix(mist,col,smoothstep(-.07,.08,d.y));
 gl_FragColor=vec4(col,1.);
}`
const waterFrag=`
uniform vec3 water,light,star,mist;
uniform float t,rough,night;
uniform sampler2D reflection,rnd;
varying vec4 rc;
varying vec3 world;
${clouds}
void main(){
 vec3 eye=normalize(cameraPosition-world);
 float dist=length(cameraPosition-world);
 vec2 q=world.xz*vec2(.43,1.7);
 float ripple=n(q*3.+vec2(t*.25,-t*1.46))*.6+.27*n(q*7.+t)+.13*n(q*15.-t*1.7);
 float wave=fb(q*.73+vec2(.2*t,-.83*t))-.5;
 vec2 uv=rc.xy/rc.w*.5+.5;
 uv+=vec2((ripple-.5)*.011,(wave*.03+(ripple-.5)*.054))*rough*clamp(25./dist,.38,1.55);
 vec3 mirror=texture2D(reflection,clamp(uv,.002,.998)).rgb;
 float facing=clamp(eye.y,0.,1.);
 float fresnel=.88-.66*sqrt(facing);
 vec3 col=mix(water,mirror,fresnel)+vec3(.095,.185,.20)*(wave+ripple*.22);
 float s=max(.001,dot(reflect(-eye,normalize(vec3(wave*.32,1.,(ripple-.5)*.42)*vec3(rough,1.,rough))),star));
 float path=pow(max(.001,dot(normalize(-eye.xz),normalize(star.xz))),72./rough);
 float glint=pow(s,360.)+.94*smoothstep(.714,.9,ripple)*path;
 col+=light*(glint+.13*path+pow(s,15.)*.12);
 col=mix(col,mist,smoothstep(96.,270.,dist));
 gl_FragColor=vec4(col,1.);
}`
export function firmament(renderer,scene,tone,lite){
 const {land,id,dark}=tone
 const rnd=noise(),night=+dark
 const star=new T.Vector3([-.27,-.28,-.23,.21,-.13,.12,.24,-.22,-.123][land]+(id%5-2)*.043,tone.elevation,-1).normalize()
 const common={rnd:{value:rnd},star:{value:star},light:{value:rgb(tone.sun)},mist:{value:rgb(tone.mist)},night:{value:night}}
 const u={...common,time:{value:0},starfield:{value:dark?land===8||land===5?1.85:1.31:0},globe:{value:[.057,.056,.071,.098,.079,.107,.066,.059,.15][land]},sky:{value:rgb(tone.sky)}}
 const sky=new T.Mesh(new T.SphereGeometry(350,48,28),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:atmosphere}))
 sky.renderOrder=-15;scene.add(sky)
 const mirror=new T.WebGLRenderTarget(512,320,{depthBuffer:true})
 const cam=new T.PerspectiveCamera(),matrix=new T.Matrix4(),dir=new T.Vector3(),up=new T.Vector3()
 const props={...common,mirror:{value:matrix},reflection:{value:mirror.texture},water:{value:rgb(tone.water)},rough:{value:[.79,1.04,.58,.92,.86,2.12,1.05,1.28,.89][land]},t:u.time}
 const lake=new T.Mesh(new T.PlaneGeometry(525,525,1,1),new T.ShaderMaterial({
  uniforms:props,vertexShader:`uniform mat4 mirror;varying vec4 rc;varying vec3 world;
  void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;rc=mirror*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:waterFrag
 }))
 lake.rotation.x=-Math.PI/2;lake.position.z=-30;lake.renderOrder=3;scene.add(lake)
 scene.fog=new T.FogExp2(tone.fog,[.0094,.0087,.013,.008,.009,.0075,.0098,.0078,.009][land])
 scene.add(new T.HemisphereLight(dark?0x91afff:0xfffaf1,dark?0x5a4563:0x91a2b9,dark?1.37:1.94))
 const sun=new T.DirectionalLight(dark?0xfddcb6:tone.sun,dark?1.67:2.26)
 sun.position.set(-45,52,21);scene.add(sun)
 let last=-1
 function draw(camera,t){
  u.time.value=t;camera.updateMatrixWorld()
  if(!lite||t-last>.047||last<0){
   const size=lite?410:840
   mirror.setSize(Math.round(size*Math.min(1,camera.aspect)),Math.round(size*Math.min(1,1/camera.aspect)))
   cam.projectionMatrix.copy(camera.projectionMatrix)
   cam.position.copy(camera.position);cam.position.y*=-1
   camera.getWorldDirection(dir);dir.y*=-1
   up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
   cam.up.copy(up);cam.lookAt(dir.add(cam.position));cam.updateMatrixWorld()
   matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   lake.visible=false;sky.position.copy(cam.position)
   renderer.setRenderTarget(mirror);renderer.render(scene,cam)
   renderer.setRenderTarget(null);lake.visible=true;last=t
  }
  sky.position.copy(camera.position)
  renderer.render(scene,camera)
 }
 return {draw,dispose(){mirror.dispose();rnd.dispose()}}
}
