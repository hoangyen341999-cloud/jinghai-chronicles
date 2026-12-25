import * as T from 'three'
import {mix,smooth} from './atlas.js'
import {base} from './course-route.js'

// Linear-light keyframes in course metres. The same sun vector is used by the
// dome, distant ridges, tree shadows and cloud layer.
const keys=[
 // d, azimuth, elevation, light, sun, fill, sky, ground, haze, density, night, dusk
 [  0,-.29,.141,4.46,0xffe0c7,1.53,0xb6c9ef,0xc09fac,0xd5d9eb,.0082,0,.138],
 [270,-.89,.162,4.69,0xffebcc,1.75,0x9dc5f3,0x959aca,0xc3e4fa,.0084,0,0],
 [620,-.42,.326,3.83,0xfff4e8,1.77,0x96c5f2,0x67abc9,0xa9d8f5,.0089,0,0],
 [820,-.57,.231,4.38,0xffebce,1.69,0x9ccafa,0xadaec9,0xbcdffc,.0091,0,.08],
 [1130,-.25,.148,5.19,0xffdac1,1.91,0xabc6fb,0xffbfaf,0xffede5,.0126,0,.29],
 [1350,-.5,.203,4.89,0xffe2c4,1.78,0xa9cdff,0xb3acc1,0xc2e5ff,.0096,0,.16],
 [1630,-.85,.184,5.52,0xffd599,1.57,0x94baf8,0xa996bb,0xc6d3ec,.0090,0,.22],
 [1880,-.66,.148,5.44,0xffc384,1.53,0x9cb4fa,0xaa7699,0xf1b79e,.0098,0,.61],
 [2150,-.39,.104,5.78,0xff9f6a,1.47,0x8b94e8,0xc7807d,0xf89881,.0095,0,1],
 [2360,-.26,.031,4.23,0xff7d53,1.49,0x7496ef,0x9c6fa2,0x8c82ab,.0099,.46,.92],
 [2540,-.38,.188,2.78,0x91d4ff,1.41,0x5276cb,0x614f9d,0x326591,.0095,1,.02],
 [2860,-.46,.16,2.67,0x9bf6ee,1.28,0x546ec2,0x5976bd,0x266072,.0094,1,0],
 [3100,-.3,.21,2.83,0xbbb6fe,1.47,0x687dd4,0xbc6f93,0x595b94,.0098,1,.27],
 [3300,-.2,.16,2.99,0xdcc0f2,1.42,0x6471b6,0xd58463,0x62436a,.0100,1,.39]
]
const frames=keys.map(k=>k.map((n,i)=>[4,6,7,8].includes(i)?new T.Color(n):n))
export function alpineLights(context,peaks,track){
 const {sun,sky,scene,dome,state}=context
 const u={lightDir:{value:new T.Vector3()},mist:{value:scene.fog.color},dusk:{value:0},dark:{value:0},
  glow:{value:new T.Color()},clock:{value:0},cloudSea:{value:0}}
 Object.assign(dome.material.uniforms,u)
 const size=state.quality==='high'?2048:1280
 sun.shadow.mapSize.set(size,size)
 Object.assign(sun.shadow.camera,{left:-29,right:29,top:22,bottom:-22,near:.5,far:198})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00017;sun.shadow.normalBias=.046;sun.shadow.radius=1.64
 const fill=new T.DirectionalLight(0xffedd9,.45)
 // A low warm bounce on the skier and the bottom of the snow-laden branches.
 fill.position.set(.23,-.06,1)
 peaks.parent.add(fill)
 const lights={step,uniforms:u,lite:state.quality==='lite',far:new T.Group()}
 peaks.add(lights.far)
 function step(t,p){
  const lap=(track.lap||1)%2===0,d=p.z
  let i=1
  while(i<frames.length-1&&frames[i][0]<d)i++
  const a=frames[i-1],b=frames[i],v=smooth((d-a[0])/(b[0]-a[0]))
  const scalar=j=>mix(a[j],b[j],v)
  const color=(c,j)=>c.lerpColors(a[j],b[j],v)
  const early=lap?1-smooth((d-1850)/525):0
  const az=(lap?-1:1)*(scalar(1)+early*.12),elev=scalar(2)-.02*early
  u.lightDir.value.set(Math.sin(az),elev,-Math.cos(az)).normalize()
  sun.position.copy(sun.target.position).addScaledVector(u.lightDir.value,89)
  color(sun.color,4);color(sky.color,6);color(sky.groundColor,7);color(scene.fog.color,8)
  sun.intensity=scalar(3)*(1+.064*Math.sin(d*.054+t*.151))
  sky.intensity=scalar(5)
  u.dark.value=scalar(10);u.dusk.value=Math.min(1,scalar(11)+.28*early)
  u.clock.value=t;u.cloudSea.value=smooth((d-853)/182)*smooth((1470-d)/135)
  if(early){
   sun.color.g*=1-.25*early
   scene.fog.color.r+=.18*early;scene.fog.color.g*=1-.17*early
  }
  fill.intensity=.52+.11*u.dark.value
  u.glow.value.copy(sun.color)
  scene.fog.density=scalar(9)
  // Neither ring should catch the rider during the 800m vertical drop.
  peaks.position.set(p.x*.69+11*Math.sin(d*.0032),base(d)-10,-d+16*Math.sin(.0033*d))
  peaks.rotation.y=.085*Math.sin(.0029*d)+.059*Math.sin(.0133*d)
  lights.far.rotation.y=.47*Math.sin(.0024*d)+.18*Math.sin(.00441*d)
 }
 return lights
}

export function alpineSky(dome){
 dome.material.fragmentShader=`varying vec3 dir;
 uniform sampler2D haze;
 uniform float clock,dusk,dark;
 uniform vec3 lightDir,mist,glow;
 void main(){
  vec3 v=normalize(dir);
  float x=atan(v.x,-v.z);
  float h=asin(clamp(v.y,-1.,1.));
  vec3 day=texture2D(haze,vec2(.269+x*.14+clock*.00074,clamp(.212+h*.86,.03,.993))).rgb;
  day=mix(day,vec3(.066,.119,.221)+day*.29,.54);
  float l=dot(day,vec3(.28,.61,.11));
  vec3 sky=mix(day,vec3(.122,.087,.235)+vec3(1.16,.383,.149)*l,dusk);
  float proximity=max(0.,dot(v,lightDir));
  float air=1.-smoothstep(.007,.257,h);
  sky=mix(sky,mist,.32*air);
  if(dark>.001){
   vec3 night=mix(vec3(.006,.011,.065),mist*.68,air);
   vec2 grid=vec2(x,h)*89.;
   float star=fract(sin(dot(floor(grid),vec2(17.13,27.918)))*2327.279);
   night+=step(.976,star)*(1.-smoothstep(.0,.198,length(fract(grid)-.5)))*(.63+.27*sin(31.*star+clock*1.3));
   // Two folded, drifting curtains, with brighter fine rays near the lower edge.
   for(int i=0;i<2;i++){
    float q=x+float(i)*1.74+clock*.031;
    float u=q+.029*sin(q*19.+clock*.043)+.005*sin(39.*q);
    float d=h-.088-.09*float(i)-.051*sin(6.*u)-.043*sin(11.*u+.34*clock)-.025*x;
    float striae=.68+.079*sin(u*137.)+.168*sin(u*61.)+.039*sin(u*373.);
    float f=exp(-max(d,0.)*13.7)*smoothstep(-.019,.008,d)*striae;
    vec3 teal=mix(vec3(.042,.76,.51),vec3(.382,.118,.842),smoothstep(.006,.161,d));
    night+=teal*f*(.72+.28*cos(q*6.))*(1.-dusk);
   }
   sky=mix(sky,night,dark);
  }
  float sun=pow(proximity,34.)*.142+pow(proximity,228.)*.289+pow(proximity,1270.)*.42;
  float disk=1.-smoothstep(.014,.0155,distance(v,lightDir));
  vec2 toSun=vec2(x-atan(lightDir.x,-lightDir.z),h-asin(lightDir.y));
  float rays=pow(abs(cos(atan(toSun.x,toSun.y)*5.)),32.)*exp(-14.*length(toSun));
  sky+=glow*((sun+1.77*rays)*(1.-.93*dark)+disk*2.);
  sky=mix(mist,sky,smoothstep(-.081,.071,h));
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
 }`
}

// A displaced layer between the two rings. Fine creases inherit the lighting
// of the billows beneath them. A very slow crosswind removes texture swimming.
export function cloudBasin(group,map,lights){
 const m=new T.ShaderMaterial({
  uniforms:{...lights.uniforms,noiseField:{value:map}},
  vertexShader:`uniform sampler2D noiseField;
   uniform float clock,cloudSea;
   varying vec2 pt;
   varying vec3 hills;
   void main(){
    vec3 p=vec3(position.x,0.,-position.y-381.);
    pt=(p.xz+vec2(clock*1.34,clock*-.89))*.0027;
    vec4 billow=texture2D(noiseField,pt);
    p.y=-23.+10.*cloudSea+10.*billow.r+3.2*billow.g+.61*billow.b;
    hills=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`uniform sampler2D noiseField;
   uniform float dark,clock,dusk;
   uniform vec3 lightDir,mist,glow;
   varying vec2 pt;
   varying vec3 hills;
   void main(){
    vec4 bump=texture2D(noiseField,pt);
    vec4 ripple=texture2D(noiseField,pt*3.82+bump.rg*.114);
    vec3 p=hills;
    p.y+=ripple.r*2.58+ripple.g*.82+ripple.b*.35+bump.b*.69;
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    if(n.y<0.)n=-n;
    float sun=dot(n,lightDir);
    float density=.48*bump.r+.27*bump.g+.25*ripple.g;
    vec3 color=mix(vec3(.28,.393,.65)*(1.-.35*dusk),1.07*glow,smoothstep(-.26,.529,sun+density*.76-.25));
    color*=mix(vec3(1.),vec3(.061,.156,.28),dark);
    color=mix(color,mist,.117+.66*smoothstep(150.,459.,length(p)));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 })
 const sea=new T.Mesh(new T.PlaneGeometry(950,576,lights.lite?108:176,lights.lite?65:112),m)
 sea.frustumCulled=false;group.add(sea)
}
