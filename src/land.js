import {inlay,fittings as furnish,plaque as panel,seal} from './ornaments.js'
import {shores as regions,zoneAt,region} from './regions.js'
import * as T from 'three'
import {Batch,bridgeArch,roof,gate,decal,lantern,lampPost,rail,tower,pavilion,gold,ink,ruby,cream,stone} from './craft.js'
import {TAU,random,sites,islands,field,poems,pigment,paths,terrain,floor,nearRoad,roadHeight,bridge,clamp,smooth,mix} from './atlas.js'
const {sin,cos,abs,hypot,atan2,min,max,PI,floor:int,pow}=Math
export const remoteHeightAt=(x,z)=>terrain(x,z)
export function mapTexture(src,repeat=true){
 const tex=new T.Texture(src);tex.needsUpdate=true;tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;tex.anisotropy=4
 return tex
}
export function groundMesh(im){
 const soil=mapTexture(im.forest),stones=mapTexture(im.slate),cliff=mapTexture(im.cliff)
 const mat=new T.MeshStandardMaterial({map:soil,side:T.DoubleSide,vertexColors:true,roughness:.84,metalness:.015})
 const weather={value:0},dusk={value:0},clock={value:0}
 mat.userData.surface={weather,dusk,clock}
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{rainLevel:weather,stoneTime:clock,stoneNight:dusk})
  shader.uniforms.slateMap={value:stones};shader.uniforms.rockMap={value:cliff}
  shader.vertexShader='attribute vec3 blend; varying vec3 vBlend; varying vec3 vStone;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBlend=blend;vStone=position;')
  shader.fragmentShader='uniform float rainLevel;uniform float stoneTime;uniform float stoneNight;uniform sampler2D slateMap;uniform sampler2D rockMap;varying vec3 vBlend;varying vec3 vStone;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 mA=texture2D(map,vMapUv).rgb;
    vec3 mC=texture2D(rockMap,vec2((vStone.x+vStone.z)*.159,vStone.y*.21)).rgb;
    vec3 mB=texture2D(slateMap,vStone.xz*.125).rgb;
    float border=smoothstep(.24,.82, vBlend.x+(mA.g-.31)*.48);
    vec3 ground=mix(mix(mA*vec3(.73,.91,1.06),mC*vec3(.67,.73,.79),smoothstep(.19,.89,vBlend.y)),mB*vec3(1.41,1.29,1.09),border);
    vec3 rock=texture2D(rockMap,vStone.xz*.132).rgb;
    float drift=sin(vStone.x*.7+sin(vStone.z*.318)*2.)*.45+cos(vStone.z*1.1)*.29;
    float north=1.-smoothstep(40.,45.,distance(vStone.xz,vec2(3.,-133.)));
    float meadow=1.-smoothstep(29.,35.,distance(vStone.xz,vec2(${region("horse").x}.,${region("horse").z}.)));
    float powder=smoothstep(5.,11.,vStone.y+drift+2.7*rock.r)*north*(1.-smoothstep(.21,.98,vBlend.y-.18*rock.g));
    vec3 snow=mix(vec3(.38,.597,.79),vec3(.85,.917,.982),.54+.21*drift+.4*rock.g);
    vec3 turf=mix(ground,mix(ground,vec3(.49,.385,.137)*(.72+mA.g),.39),meadow);
    ground=mix(mix(turf,mC*.61,north),snow,powder);
    float basalt=1.-smoothstep(25.,29.,distance(vStone.xz,vec2(${region("forge").x}.,${region("forge").z}.)));
    vec3 ore=mix(vec3(.065,.04,.054),vec3(.26,.127,.086),smoothstep(.02,.22,rock.r+.14*drift));
    ground=mix(ground,(.48+1.45*rock+.74*mC)*ore,basalt);
    vec2 tileUv=vStone.xz*.125;
    float damp=clamp(rainLevel*.64+.36*rainLevel*smoothstep(.0,.53,mB.r+drift*.43)+.22*stoneNight,0.,1.);
    float moss=1.-smoothstep(.016,.081,mB.r);
    float wetness=min(1.,(damp+.085)*(1.-.68*moss))*border;
    ground*=1.-wetness*.35;
    diffuseColor.rgb*=mix(ground,vec3(.57,.472,.34)*(.83+mC.r),vBlend.z);
    `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.14+.144*rock.r,wetness);
    roughnessFactor=mix(roughnessFactor,.53,powder);
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 seen=normalize(cameraPosition-vStone);
    float relief=(dot(mB,vec3(.3,.52,.18))-.15)*.092;
    vec3 px=dFdx(vStone),pz=dFdy(vStone);
    vec3 micro=normalize(cross(px+vec3(0.,dFdx(relief),0.),pz+vec3(0.,dFdy(relief),0.)));
    normal=normalize(mix(normal,mat3(viewMatrix)*micro,.46*border*(1.-wetness*.66)));
    float sky=pow(1.-max(.0,seen.y),3.)*wetness;
    float shade=0.5+0.5*sin(vStone.x*23.+vStone.z*12.+sin(stoneTime*2.4));
    totalEmissiveRadiance+=mix(vec3(.23,.42,.59),vec3(.05,.126,.26),stoneNight)*sky*(.45+.25*shade);
    totalEmissiveRadiance+=vec3(.04,.084,.16)*powder*(.75+.25*stoneNight);
    if(basalt>.1){
     vec2 p=vStone.xz-vec2(${region("forge").x}.,${region("forge").z-9}.);
     float r=length(p),a=atan(p.y,p.x);
     float glow=.33*rock.g+.18*sin(vStone.y*1.6+stoneTime*1.8+p.x*.8)+.14*sin(5.*r+stoneTime);
     float runnels=abs(sin(5.*a+.32*sin(r*.74)+.28*drift+.94*rock.r))*r;
     float molten=max(1.-smoothstep(3.6,5.4,r+drift), (1.-smoothstep(.28,2.4,runnels))*(1.-smoothstep(2.,7.,p.y-abs(p.x))));
     totalEmissiveRadiance+=basalt*molten*vec3(1.74,.173+.35*glow,.008)*max(.1,.82+glow+.3*sin(r*2.-stoneTime*1.4));
    }
   `)
 }
 const positions=[],colors=[],uv=[],blend=[],indices=[],rows=541,cols=501,step=.56
 const lookup=new Int32Array(rows*cols);lookup.fill(-1)
 const pathdist=new Float32Array(rows*cols)
 const gridHeight=new Float32Array(rows*cols)
 const helpers=[...sites,...islands,{x:0,z:0,r:6.4},{x:0,z:30,r:5}]
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  let x=(i-250)*step,z=(j-332)*step
  let y=zoneAt(x,z,3)?.id==='sword'?-5:terrain(x,z),q=j*cols+i
  gridHeight[q]=y
  if(y<-2.5)continue
  let {d,p}=nearRoad(x,z)
  let path=p.r-d
  for(let a of helpers)path=max(path,a.r+.15-hypot(x-a.x,z-a.z))
  const area=zoneAt(x,z,3)
  if(area)path=area.id==='sword'?7.71-hypot(x-area.x,z-area.z):-9
  pathdist[q]=path
  lookup[q]=positions.length/3
  positions.push(x,y,z)
  uv.push(x*.182,z*.182)
  let ao=1-.14*clamp(-path+.25)*(.85+.14*sin(x-z))-.25*clamp(1.3-y)
  colors.push(ao,ao,ao)
  blend.push(clamp(.51+path*.73),0,.87*smooth((1.17-y)*1.14))
 }
 for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
  let q=j*cols+i,a=lookup[q],b=lookup[q+cols],c=lookup[q+1],d=lookup[q+1+cols]
  if(a>=0&&b>=0&&c>=0)indices.push(a,b,c)
  if(c>=0&&b>=0&&d>=0)indices.push(c,b,d)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 for(let i=0;i<positions.length;i+=3){
  let up=g.attributes.normal.array[i+1],mask=clamp((.86-up)*2.3)
  blend[i+1]=mask
  blend[i]*=1-smooth((.68-up)*2.6)
 }
 g.setAttribute('blend',new T.Float32BufferAttribute(blend,3))
 const m=new T.Mesh(g,mat);m.receiveShadow=true;m.castShadow=true
 // A single-channel elevation map keeps foam attached to the shoreline.
 const tidal=new Uint8Array(cols*rows)
 for(let i=0;i<tidal.length;i++)tidal[i]=Math.round(255*clamp((gridHeight[i]+4)/6))
 const shore=new T.DataTexture(tidal,cols,rows,T.RedFormat,T.UnsignedByteType)
 shore.magFilter=shore.minFilter=T.LinearFilter;shore.needsUpdate=true
 m.userData.shore=shore;m.userData.extraMaps=[stones,cliff,shore];m.name='mountain'
 return m
}
function seaSurface(){
 // A wraparound lattice lets every wave octave use one bilinear lookup.
 // Reserve the most detailed ripples for a patch close to the eye.
 const noise=random(236546)
 const lattice=new T.DataTexture(Uint8Array.from({length:512*512},()=>noise()*256),512,512,T.RedFormat)
 lattice.wrapS=lattice.wrapT=T.RepeatWrapping
 lattice.magFilter=lattice.minFilter=T.LinearFilter;lattice.needsUpdate=true
 const g=new T.PlaneGeometry(760,760,1,1);g.rotateX(-PI/2)
 const m=new T.ShaderMaterial({
  uniforms:{lattice:{value:lattice},time:{value:0},twilight:{value:0},shore:{value:null},mirrorTexture:{value:null},mirrorVP:{value:new T.Matrix4()},mirrorStrength:{value:0},mirrorHeight:{value:0},rain:{value:0}},
  vertexShader:`varying vec3 vPos;
  void main(){ vPos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.); }`,
  fragmentShader:`varying vec3 vPos;
    uniform float time;
    uniform float twilight;
    uniform sampler2D shore;
    uniform sampler2D mirrorTexture;
    uniform mat4 mirrorVP;
    uniform float mirrorStrength,mirrorHeight,rain;
    uniform sampler2D lattice;
    float noise(vec2 p){
     vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
     return texture2D(lattice,(i+u+.5)/512.).r;
    }
    void main(){
     vec2 p=vPos.xz;
     vec3 V=normalize(cameraPosition-vPos);
     float t=time;
     float a=noise(p*.154+vec2(.12*t,.03*t)),b=noise(p*vec2(.89,2.9)+vec2(-t*.27,a+t*.61));
     float c=noise(p*vec2(1.84,5.7)+vec2(b+.38*t,-t*.42));
     float fine=1.-smoothstep(18.,110.,length(vPos-cameraPosition));
     c=mix(.49,c,.32+.68*fine);
     float fx=pow(1.-clamp(V.y,0.,1.),3.);
     vec3 deep=mix(vec3(.012,.148,.24),vec3(.041,.54,.56),a);
     deep=mix(deep,vec3(.4,.76,.76),fx*(.34+.45*b));
     float ripple=pow(max(0.,1.-abs(c-.47)*5.),4.)*fine;
     deep+=vec3(.17,.32,.32)*ripple*(1.-fx)*(.38+b);
     float wavelet=(noise(p*vec2(.93,10.4)+vec2(.09*t,t*.75+b))-.46)*.28;
     deep+=vec3(.29,.68,.64)*wavelet;
     vec3 N=normalize(vec3((a-.5)*.12+(b-.5)*.27,1.,(c-.5)*.35));
     float h=pow(max(dot(reflect(-V,N),normalize(vec3(.46,.42,-.71))),0.),96.);
     float glint=smoothstep(1.31,1.62,b+c)*smoothstep(.34,.8,a);
     deep+=vec3(1.,.95,.72)*(h*2.+glint*1.35);
     vec2 address=(p/.56+vec2(250.5,332.5))/vec2(501.,541.);
     float coast=texture2D(shore,address).r;
     float tide=coast+.029*sin(time*1.07+p.x*.35)+.02*(b-.5);
     float lace=(1.-smoothstep(.022,.066,abs(.624-tide)))*(.48+.52*b);
     float fringe=max(0.,cos(tide*46.+time*1.62+a*4.5))*.61*step(.20,coast)*smoothstep(.41,.86,b);
     deep=mix(deep,vec3(.13,.79,.61),.53*smoothstep(.04,.58,coast));
     deep+=vec3(.91,.99,.95)*(lace+fringe);
     if(p.y< -116.){
      float wave=sin(p.y*3.35+2.*a+2.16*noise(p*vec2(.98,1.14))+t*1.75);
      float spume=pow(max(0.,wave),8.)*smoothstep(.41,.76,b+.24*(a-.4));
      float thread=noise(p*vec2(6.3,8.55)+vec2(t*.52,t*1.33));
      float stitch=smoothstep(.24,.65,thread+spume*.31)*spume;
      deep*=vec3(.795,.88,.94)+.16*wave;
      deep+=vec3(.071,.26,.219)*ripple;
      deep+=vec3(1.14,1.18,1.23)*stitch+vec3(.84,.63,.34)*glint*.88;
     }
     deep=mix(deep,vec3(.017,.058,.151)+deep*.082+vec3(.16,.48,.79)*(glint+h+ripple*.26+lace*.53+fringe*.31),twilight);
     if(mirrorStrength>.01&&mirrorHeight<.4){
      vec4 clip=mirrorVP*vec4(vPos,1.);
      vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
      float fade=smoothstep(.0,.112,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      float rip=(.3+.7*rain)*noise(p*8.+time*2.);
      float swell=.29+.55*smoothstep(.0,.82,V.y);
      vec2 duv=vec2((b-.5)*.012,.038*(c-.5)+wavelet*.043+(a-.5)*.041)*swell;
      duv+=(rip-.28)*vec2(.002,.008);
      vec3 refl=texture2D(mirrorTexture,uv+duv).rgb;
      float fresnel=(.135+.724*pow(1.-clamp(V.y,0.,1.),1.79))*(1.-.57*max(lace,fringe));
      deep=mix(deep,refl*vec3(.86,.96,1.)+vec3(1.,.76,.43)*h,fade*fresnel);
     }
     deep*=1.-rain*.25;
     float highView=smoothstep(54.,116.,cameraPosition.y);
     float fog=1.-exp(-mix(.000045,.0000012,highView)*dot(vPos-cameraPosition,vPos-cameraPosition));
     deep=mix(deep,deep*vec3(.53,.71,.93)+vec3(.008,.02,.04),highView);
     deep=mix(deep,mix(vec3(.73,.86,.84),vec3(.04,.102,.21),twilight),fog);
     gl_FragColor=vec4(deep,1.);
     #include <colorspace_fragment>
    }`})
 const water=new T.Mesh(g,m);water.userData.extraMaps=[lattice];water.position.y=.01;return water
}
export function skyDome(im){
 const day=mapTexture(im.cape),night=mapTexture(im.moon),haze=mapTexture(im.azure)
 day.wrapT=night.wrapT=T.ClampToEdgeWrapping
 day.wrapS=night.wrapS=T.MirroredRepeatWrapping
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:true,
  uniforms:{veil:{value:0},haze:{value:haze},day:{value:day},night:{value:night},twilight:{value:0},time:{value:0}},
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec3 dir;
  uniform float veil;uniform sampler2D day;uniform sampler2D haze;uniform sampler2D night;uniform float twilight;uniform float time;
  void main(){
   vec3 ray=normalize(dir);
   float p=atan(ray.x,-ray.z)/6.2831853;
   float x=fract(.5+p*2.+sin(time*.035)*.005);
   float horizon=asin(clamp(ray.y,-1.,1.));
   vec2 uv=vec2(x,clamp(.14+horizon*.88,.015,.99));
   vec3 shore=texture2D(day,uv).rgb;
   vec3 cloud=texture2D(haze,vec2(fract(x+.5),clamp(.13+horizon*.84,.04,.99))).rgb;
   vec3 col=mix(shore,cloud,smoothstep(.303,.475,abs(x-.5)));
   // Avoid streaks at the poles when the player looks up in first person.
   float zen=smoothstep(.65,1.25,horizon);
   vec2 domeUV=.5+ray.xz*.31;
   col=mix(col,vec3(.076,.291,.565)+.19*texture2D(haze,vec2(domeUV.x,.62+.42*domeUV.y)).rgb,zen);
   if(cameraPosition.z< -118.){
    // Soft evening light breaks through the clouds off the starboard bow.
    vec3 lit=normalize(vec3(.42,.69,-.88));
    float spot=max(0.,dot(ray,lit));
    float spokes=atan((ray.x+.477*ray.z),(ray.y+.784*ray.z));
    float radiance=smoothstep(.27,.91,.52+.19*sin(spokes*57.)+.15*sin(spokes*31.)+.13*cos(spokes*13.));
    col=mix(col,col*vec3(.7,.952,.98),.83);
    col+=vec3(.98,.66,.341)*(pow(spot,18.)*.41+pow(spot,9.)*radiance*.142);
   }
   vec3 stars=texture2D(night,vec2(x,.25+horizon*.82)).rgb;
   vec3 fill=texture2D(night,vec2(.16+fract(x+.5)*.6,.28+horizon*.8)).rgb;
   vec3 zenith=texture2D(night,vec2(.22+.54*(domeUV.x-.5),.87+.23*(domeUV.y-.5))).rgb;
   col=mix(col,mix(mix(stars,fill,smoothstep(.359,.49,abs(x-.5))),zenith,smoothstep(.56,1.07,horizon)),twilight);
   col=mix(mix(vec3(.73,.86,.84),vec3(.04,.102,.21),twilight),col,smoothstep(-.05,.024,ray.y));
   if(veil*twilight>.001){
    float lon=atan(ray.z,ray.x),t=time*.14;
    float h=.34+.094*sin(4.*lon+t)+.043*sin(11.*lon-t*1.4)+.018*sin(29.*lon-t*1.8);
    float sheet=max(0.,ray.y-h);
    float glow=smoothstep(-.043,.019,ray.y-h)*exp(-sheet*7.);
    float streak=.64+.21*sin(lon*157.+sin(lon*37.)*5.+t*2.)+.13*cos(lon*309.-t);
    col+=veil*twilight*mix(vec3(.02,.74,.44),vec3(.59,.13,.87),smoothstep(.0,.28,sheet))*glow*streak;
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`})
 const dome=new T.Mesh(new T.SphereGeometry(330,48,24),material);dome.renderOrder=50;dome.frustumCulled=false;dome.userData.extraMaps=[day,night,haze];return dome
}
export function environment(scene,im){
 const water=seaSurface(),dome=skyDome(im)
 let hemi=new T.HemisphereLight(0xfffaff,0xe2b58b,1.65),sun=new T.DirectionalLight(0xffecd0,2.23)
 let bounce=new T.DirectionalLight(0x9cdffe,.48)
 bounce.position.set(-8,4,9);sun.position.set(33,48,-24)
 sun.castShadow=true
 const shadow=sun.shadow;shadow.mapSize.set(2048,2048)
 Object.assign(shadow.camera,{near:3,far:144,left:-34,right:34,top:34,bottom:-34});shadow.camera.updateProjectionMatrix()
 shadow.bias=-.00032;shadow.normalBias=.041;shadow.radius=2.2
 scene.fog=new T.FogExp2(0xd8eae8,.0087)
 const bright=new T.Color(0xdcf0ed),dark=new T.Color(0x37547a)
 const sunlight=new T.Color(0xffecd0),moonlight=new T.Color(0x7ab8ff),warm=new T.Color(0xe3b992),cold=new T.Color(0x584f79)
 scene.add(water,dome,hemi,sun,sun.target,bounce)
 let shadowX=-999,shadowZ=-999
 return {sun,hemi,water,dome,
  step(cam,p,t,night=0){
   dome.position.copy(cam.position)
   for(let m of [water,dome]){
    m.material.uniforms.time.value=t
    m.material.uniforms.twilight.value=night
   }
   hemi.intensity=1.57-1.17*night;sun.intensity=2.86-1.45*night
   bounce.intensity=.45+.23*night
   hemi.groundColor.copy(warm).lerp(cold,night);sun.color.copy(sunlight).lerp(moonlight,night)
   scene.fog.color.copy(bright).lerp(dark,night)
   const rain=water.material.uniforms.rain.value
   sun.intensity*=1.-.67*rain
   hemi.intensity*=1.-.14*rain
   scene.fog.density=.0069+.0036*rain
   if(abs(p.x-shadowX)>4||abs(p.z-shadowZ)>4||abs(sun.target.position.y-cam.position.y)>8){
    shadowX=p.x;shadowZ=p.z
    const base=max(2,cam.position.y-4)
    sun.target.position.set(p.x,base,p.z);sun.position.set(p.x+36,base+39,p.z-31)
    shadow.needsUpdate=true
   }
  }}
}
export function crags(scene,im){
 const r=random(326),b=new Batch(),accent=new Batch(),groves=new Batch(),seed=random(8375)
 const peak=(x,z,rad,h,n=11)=>{
  let rows=13,u=Array.from({length:n},()=>.73+r()*.54)
  let dx=(r()-.5)*rad*1.02,dz=(r()-.5)*rad*1.23,k=r()>.4?0x62818d:0x548292
  let f=(i,j)=>{
   i%=n
   const a=i*TAU/n,q=j/rows,v=rad*pow(1-q,.54)*u[i]*(1+.19*sin(j*.98+i*12.39))
   return [x+v*sin(a)+dx*q,h*q-5+sin(q*PI)*sin(i*9)*rad*.34,z+v*cos(a)+dz*q]
  }
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
   let s=i*rad/n*.32,t=j*h/rows*.1
   b.tile(f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1),k,[s,t,s+rad/n*.32,t+h/rows*.1],.53+.48*j/rows)
  }
  for(let j=0;j<100;j++){
   let i=Math.floor(n*seed()),v=Math.floor(1+seed()**.61*(rows-1))
   const pos=f(i,v),t=seed()
   let near=f(i+1,v),X=mix(pos[0],near[0],t),Z=mix(pos[2],near[2],t),Y=mix(pos[1],near[1],t)-.41
   if(Y<0)continue
   let width=1.1+seed()*1.88,hgt=width*(1.1+seed()*.85)
   let d=seed()>.77?0:.5
   for(let a of [0,PI*.49]){
    const px=width*cos(a),pz=width*sin(a)
    groves.tile([X-px,Y,Z-pz],[X+px,Y,Z+pz],[X+px,Y+hgt,Z+pz],[X-px,Y+hgt,Z-pz],0x71b7a4,[d+.012,.514,d+.486,.984],1.6)
   }
  }
  for(let j=0;j<10;j++)r()
 }
 for(let j=0;j<23;j++){
  let a=r()*TAU,d=118+r()*101
  let x=sin(a)*d,z=cos(a)*d
  const rad=10+r()*17,h=12+r()*24
  if((abs(x)>139||z>112||z< -180)&&regions.concat(islands).every(a=>hypot(x-a.x,z-a.z)>rad*1.22+(a.radius||23)))peak(x,z,rad,h)
 }
 for(let [x,z,rad,h] of [[-146,-74,17,39],[153,-54,18,41],[36,-193,23,63],[-152,65,23,48],[-138,-149,19,64],[153,49,14,46],[-52,135,17,28]])peak(x,z,rad,h)
 const rocks=b.mesh(new T.MeshLambertMaterial({map:mapTexture(im.cliff),vertexColors:true,side:T.DoubleSide}),false,true)
 scene.add(rocks,groves.mesh(new T.MeshLambertMaterial({map:mapTexture(im.bough,false),side:T.DoubleSide,alphaTest:.39,vertexColors:true}),false,false))
}
export function campus(scene,state){
 const all=[],beacons=[],arches=[],walklights=[],swap=[]
 const twilight={value:0}
 function put(x,y,z,angle,w,make){
  const b=new Batch();make(b)
  const g=b.mesh();g.rotation.y=angle;g.position.set(x,y,z)
  scene.add(g);all.push(g);g.userData.handFinish=twilight
  return g
 }
 const schoolBlockers=[]
 for(let a of sites){
  let {x,y,z,id}=a,angle=atan2(-x,-z),s=sin(angle),c=cos(angle)
  if(id==='tree'||id==='show')continue
  let off=id==='tower'?4.6:id==='rest'?3.88:3.75
  const X=x-off*s+(id==='shu'?5.3:0),Z=z-off*c
  const roofColor=[0x446c70,0x137684,0x553439,0x3c4e5d,0x547e6b,0x384669,0x356c73,0x133a38,0x3b5555,0x5c6761,0x236d75,0x3d6356,0x126e79][a.i]
  const base=put(X,y,Z,id==='shu'?atan2(x-X,z-Z):angle,6,b=>{
   b.cub(0,-.45,0,8.2,.88,6.1,stone)
   if(id==='tower')tower(b,5,1.03)
   else if(id==='math'||id==='ward')tower(b,3,.78)
   else{
    let h=id==='rest'?2.45:3.12
    pavilion(b,0,id==='rest'?2.3:3.27,2.28,h,false,roofColor,.85)
    if(id==='li'||id==='music'){
     pavilion(b,h+1.01,2.17,1.55,2.05,true,roofColor,.78)
    }
    if(id==='archery'){
     for(let i=-1;i<=1;i++){
      b.pole(i*1.78,0,-.5,1.32,.06,ruby)
      for(let j=0;j<=4;j++)b.rod([i*1.78,1.56,-.4],[i*1.78,1.56,-.33+.025*j],.65-.131*j,.65-.131*j,[cream,ruby,cream,ink,gold][j],20)
     }
    }
    if(id==='li'||id==='shu'){
     b.cub(0,.68,.59,1.75,.14,1.02,0x6f3d29)
     for(let j of [-1,1])b.cub(.6*j,.44,.59,.13,.45,.72,shadeBrown)
     for(let j=0;j<5;j++)b.cub(-.58+j*.29,.78,.59,.25,.06,.65,0xffe5ac)
    }
   }
   furnish(b,a)
   for(let i of [-1,1])lampPost(b,2.84*i,.1,3.42,1.62)
  })
  panel(base,a,swap)
  schoolBlockers.push({id,x:X,z:Z,r:id==='tower'?3.38:id==='math'||id==='ward'?2.41:1.79,h:y+7})
  let fx=x+s*.53,fz=z+c*.53
  if(a.gua){
   const glyph=put(x,y+.09,z,angle,2,b=>seal(b,a))
   swap.push(open=>{glyph.visible=open})
  }
  put(x,y+.09,z,angle,2,b=>{
   b.band(0,0,0,1.78,.081,gold,48)
   b.band(0,.001,0,1.59,.019,ink,48)
   for(let n=0;n<8;n++)b.cub(sin(n*PI/4)*1.72,.009,cos(n*PI/4)*1.72,.103,.025,.3,gold,n*PI/4)
  })
  beacons.push([fx,y+1.72,fz,a])
 }
 for(let a of islands){
  put(a.x,a.y,a.z,0,2,b=>{
   if(a.id==='west'){
    b.pivot(-4.62,0,-.52,PI*.5);tower(b,3,.57)
    b.pivot(0,0,0)
    b.pole(-1.69,0,-1.2,3,.123,shadeBrown)
    b.pole(1.69,0,-1.2,3,.123,shadeBrown)
    b.cub(0,3.04,-1.2,4,.18,.26,ruby)
    for(let i=-2;i<=2;i++){
     let x=i*.56,h=1.6+.28*abs(i)
     b.pole(x,h,-1.2,3-h,.022,ink)
     b.pole(x,h,-1.2,.4,.225,gold,.136,8)
     b.ball(x,h-.08,-1.2,.066,.066,.066,shadeBrown,6,4)
    }
   }
   else if(a.id==='south'){b.pivot(0,0,-2.85);gate(b,1.8)}
   else{
    b.pole(0,-.24,0,.29,3.12,stone,3,10)
    if(a.id==='north'){
     b.pole(0,-.36,0,.39,6.44,0xddddec,6.3,24)
     for(let i=0;i<9;i++){
      const f=i*1.75,x=5.75*cos(f),z=5.75*sin(f),h=2.9+.68*sin(i*3.4)
      if(z>2)continue
      b.pole(x,0,z,h,.136,shadeBrown,.036,7)
      for(let j=0;j<3;j++){
       b.pole(x,.73+.7*j,z,1.61,1.11-j*.18,0x2d655a,.05,9)
       b.pole(x,.92+.7*j,z,1.56,1.03-j*.17,0xe9f1ea,.047,9)
      }
     }
    }
    if(a.id==='star'){
     for(let j=0;j<3;j++){
      const phi=j*PI/3
      let f=t=>[2.68*cos(t)*cos(phi),2.68*sin(t)+2.76,2.68*cos(t)*sin(phi)]
      for(let i=0;i<42;i++){
       b.rod(f(TAU*i/42),f(TAU*(i+1)/42),.026,.026,gold,5,false)
       if(i%6===0)b.ball(...f(TAU*i/42),.083,.083,.083,cream,6,4)
      }
     }
    }
    b.band(0,.115,0,2.86,.06,gold)
    for(let j=0;j<7;j++){
     let t=TAU*j/7
     lampPost(b,2.7*cos(t),0,2.7*sin(t),.93,.81)
    }
   }
  })
 }
 for(let a of [5.75,24.49]){
  let y=roadHeight(paths[0],1-a/30)
  const e=put(0,y,a,0,4,b=>gate(b,a<6?2.6:2.83));arches.push(e)
  let plaque=decal(a<6?'太极台':'沧澜书院',1.85,.58)
  plaque.position.set(0,4.88,.327);e.add(plaque)
  if(a<6){
   const other=decal('照花台',1.85,.58)
   other.position.copy(plaque.position);e.add(other)
   swap.push(open=>{plaque.visible=open;other.visible=!open})
  }
 }
 put(0,0,0,0,1,b=>bridgeArch(b,z=>roadHeight(paths[0],1-z/30)+.06))
 const engraving=inlay(put(0,3.375,0,0,1,b=>{
  b.pole(0,-.22,0,.26,6.7,0xb1a38b,6.7,96)
  for(let n of [6.51,6.64])b.band(0,.047,0,n,.044,0xb48848,128)
 }),state,open=>swap.forEach(fn=>fn(open)))
 const decor=new Batch()
 for(let p of paths.slice(1)){
  let count=int(p.l/6.6)
  for(let i=1;i<count;i++)for(let sign of [-1,1]){
   let x=mix(p.a.x,p.b.x,i/count)+p.dz/p.l*(p.r+.41)*sign
   let z=mix(p.a.z,p.b.z,i/count)-p.dx/p.l*(p.r+.41)*sign
   let y=terrain(x,z)
   if(y>=.6&&nearRoad(x,z).d>=p.r-.1){lampPost(decor,x,y-.06,z,1.15,.84);walklights.push([x,y+.94,z])}
  }
 }
 for(let [x,z] of [[-4.4,27.9],[4.4,27.9],[-3.8,4],[3.8,4],[-4,32],[4,32]]){
  let y=terrain(x,z)
  decor.pole(x,y,z,4.4,.105,shadeBrown,.074)
  decor.rod([x-.68,y+3.88,z],[x+.68,y+3.88,z],.035,.043,gold)
  for(let i of [-1,1])lantern(decor,x+i*.55,y+3.35,z,1.03)
 }
 for(let j=0;j<24;j++){
  let z=55+j*.56
  decor.cub(0,2.44,z,3.3,.16,.53,j%2?0x9b6542:0x86553b)
  if(j%4===0)for(let sign of [-1,1])decor.pole(1.47*sign,-2,z,5.04,.113,shadeBrown,.095,8)
 }
 const fittings=decor.mesh()
 fittings.userData.handFinish=twilight
 scene.add(fittings)
 return {beacons,schoolBlockers,all,arches,walklights,twilight,engraving}
}
const shadeBrown=0x763f29
