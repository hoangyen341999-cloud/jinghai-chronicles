import {inlay,fittings as furnish,plaque as panel,seal} from './ornaments.js'
import {zoneAt,region} from './regions.js'
import {seaRidges} from './sea-ridges.js'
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
    // Coarse depressions hold a continuous film. Rough joints, flakes
    // and higher slate stay matte even beside a deep puddle.
    float basin=smoothstep(.045,.34,.12+drift*.19+.91*rock.r-.34*mB.r);
    float damp=smoothstep(.22,1.,rainLevel)*(.26+.74*basin)+.066*stoneNight;
    float moss=1.-smoothstep(.016,.081,mB.r);
    float wetness=min(1.,(damp+.035)*(1.-.9*moss))*border;
    ground*=1.-wetness*.44;
    diffuseColor.rgb*=mix(ground,vec3(.57,.472,.34)*(.83+mC.r),vBlend.z);
    `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.122+.103*rock.r,sqrt(wetness));
    roughnessFactor=mix(roughnessFactor,.53,powder);
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 seen=normalize(cameraPosition-vStone);
    float relief=(dot(mB,vec3(.3,.52,.18))-.15)*.092;
    vec3 px=dFdx(vStone),pz=dFdy(vStone);
    vec3 micro=normalize(cross(px+vec3(0.,dFdx(relief),0.),pz+vec3(0.,dFdy(relief),0.)));
    normal=normalize(mix(normal,mat3(viewMatrix)*micro,.46*border*(1.-wetness*.66)));
    float sky=pow(1.-max(.0,seen.y),3.)*wetness;
    float shade=.29+.71*basin;
    totalEmissiveRadiance+=mix(vec3(.23,.42,.59),vec3(.05,.126,.26),stoneNight)*sky*(.15+.29*shade);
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
 const g=new T.PlaneGeometry(1280,1280,1,1);g.rotateX(-PI/2)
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
     float range=length(vPos-cameraPosition);
     float fine=1.-smoothstep(18.,105.,range);
     float broad=1.-smoothstep(68.,222.,range);
     float a=noise(p*.154+vec2(.12*t,.03*t)),b=noise(p*vec2(.89,2.9)+vec2(-t*.27,a+t*.61));
     b=mix(.5,b,.11+.89*broad);
     float c=noise(p*vec2(1.84,5.7)+vec2(b+.38*t,-t*.42));

     c=mix(.49,c,.32+.68*fine);
     float fx=pow(1.-clamp(V.y,0.,1.),3.);
     vec3 deep=mix(vec3(.006,.089,.164),vec3(.026,.323,.402),a);
     deep=mix(deep,vec3(.012,.164,.242),.68*(1.-broad));
     deep=mix(deep,vec3(.32,.65,.73),fx*(.44+.28*b));
     float ripple=pow(max(0.,1.-abs(c-.47)*5.),4.)*fine;
     deep+=vec3(.057,.103,.11)*ripple*(1.-fx)*(.28+b);
     float wavelet=(noise(p*vec2(.93,10.4)+vec2(.09*t,t*.75+b))-.46)*.12*fine;
     deep+=vec3(.29,.68,.64)*wavelet;
     vec3 N=normalize(vec3((a-.5)*.089+(b-.5)*.21,1.,(c-.5)*.248));
     vec3 reflected=reflect(-V,N);
     vec3 key=normalize(mix(vec3(36.,39.,-31.),vec3(8.2,15.7,-42.),twilight));
     // A broad lobe under each tiny sun glint. Suppress off-axis
     // sparkles and unresolved ripples in the aerial view.
     float sun=max(0.,dot(reflected,key));
     float h=(pow(sun,63.)*.24+pow(sun,638.)*1.75)*(1.-.82*rain);
     float glint=smoothstep(1.38,1.74,b+c)*smoothstep(.34,.8,a)*(.11+.82*pow(sun,6.))*fine;
     deep+=vec3(1.,.92,.67)*(h+glint*.83);
     vec2 address=(p/.56+vec2(250.5,332.5))/vec2(501.,541.);
     float coast=texture2D(shore,address).r;
     float tide=coast+.029*sin(time*1.07+p.x*.35)+.02*(b-.5);
     float lace=(1.-smoothstep(.022,.066,abs(.624-tide)))*(.48+.52*b);
     float fringe=max(0.,cos(tide*46.+time*1.62+a*4.5))*.35*step(.20,coast)*smoothstep(.41,.86,b)*fine;
     deep=mix(deep,vec3(.068,.578,.448),.53*smoothstep(.04,.58,coast));
     deep+=vec3(.68,.89,.89)*(lace*.77+fringe);
     if(p.y< -116.){
      float wave=sin(p.y*3.35+2.*a+2.16*noise(p*vec2(.98,1.14))+t*1.75);
      float spume=pow(max(0.,wave),8.)*smoothstep(.41,.76,b+.24*(a-.4));
      float thread=noise(p*vec2(6.3,8.55)+vec2(t*.52,t*1.33));
      float stitch=smoothstep(.24,.65,thread+spume*.31)*spume*fine;
      deep*=vec3(.795,.88,.94)+.16*wave*broad;
      deep+=vec3(.071,.26,.219)*ripple;
      deep+=vec3(1.14,1.18,1.23)*stitch+vec3(.84,.63,.34)*glint*.88;
     }
     deep=mix(deep,vec3(.017,.058,.151)+deep*.082+vec3(.16,.48,.79)*(glint+h+ripple*.26+lace*.53+fringe*.31),twilight);
     if(mirrorStrength>.01&&mirrorHeight<.4){
      vec4 clip=mirrorVP*vec4(vPos,1.);
      vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
      float fade=smoothstep(.0,.112,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      float rip=(.13+.87*rain)*(noise(p*8.+time*2.)-.5)*fine;
      float swell=.22+.49*smoothstep(.0,.82,V.y);
      vec2 duv=vec2((b-.5)*.012,.038*(c-.5)+wavelet*.043+(a-.5)*.041)*swell;
      duv+=rip*vec2(.003,.009);
      vec3 refl=texture2D(mirrorTexture,uv+duv).rgb;
      float fresnel=(.214+.635*pow(1.-clamp(V.y,0.,1.),1.83))*(1.-.57*max(lace,fringe));
      deep=mix(deep,refl*vec3(.89,.984,1.)+mix(vec3(1.,.76,.43),vec3(.28,.47,.75),twilight)*h,fade*fresnel*mirrorStrength);
     }
     deep*=1.-rain*.25;
     float highView=smoothstep(12.,79.,cameraPosition.y);
     float fog=1.-exp(-mix(.000031,.0000058,highView)*range*range);
     // Ease into the same horizon colour as the dome before the far clip.
     fog=mix(fog,1.,smoothstep(235.,422.,range));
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
  uniforms:{rain:{value:0},veil:{value:0},haze:{value:haze},day:{value:day},night:{value:night},twilight:{value:0},time:{value:0}},
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec3 dir;
  uniform float rain,veil;uniform sampler2D day;uniform sampler2D haze;uniform sampler2D night;uniform float twilight;uniform float time;
  // Recover the ink line along clouds using the next mip as a local mean.
  // Limit contrast on bright paper to prevent a fringe around cloud edges.
  vec3 inkSky(sampler2D atlas,vec2 uv){
   // With magnification, two biased reads can both clamp to mip zero.
   // Retain a distinct low-pass sample and use the unwrapped derivative
   // at the panorama seam. The upper bound avoids ringing on white paper.
   vec2 u=dFdx(uv),v=dFdy(uv);
   // Exclude the discontinuity between the two edge samples from the
   // footprint. Its large derivative otherwise leaves a dotted seam.
   if(abs(u.x)>.5)u=vec2(.00046,0.);
   if(abs(v.x)>.5)v=vec2(0.,.00138);
   vec2 dim=vec2(textureSize(atlas,0));
   float lod=log2(max(1.,max(length(u*dim),length(v*dim))));
   vec3 base=textureGrad(atlas,uv,u*.84,v*.84).rgb;
   vec3 mean=textureLod(atlas,uv,lod+1.47).rgb;
   vec3 edge=clamp(base-mean,max(-base*.32,vec3(-.094)),vec3(.126));
   return base+edge*.83;
  }
  void main(){
   vec3 ray=normalize(dir);
   float p=atan(ray.x,-ray.z)/6.2831853;
   float horizon=asin(clamp(ray.y,-1.,1.));
   float x=fract(.5+p*2.+sin(time*.035)*.005*smoothstep(.34,.66,horizon));
   float gap=abs(x-.5);
   vec3 col=vec3(0.);
   if(twilight<.99999){
    // Match the two coast heights before feathering the last strip. The
    // peaks stay opaque all the way around, while the high clouds can drift.
    float seam=smoothstep(.48,.5,gap);
    float lift=.029*smoothstep(.433,.5,gap)*sign(.5-x)*smoothstep(.12,.34,horizon);
    float latitude=.14+horizon*.88+.113*smoothstep(.015,.24,horizon)*(1.-smoothstep(.24,.79,horizon));
    vec2 uv=vec2(.02+.96*x,clamp(latitude+lift,.015,.99));
    vec3 shore=inkSky(day,uv);
    vec3 other=inkSky(day,vec2(uv.x+.96*sign(.5-x),clamp(latitude-lift,.015,.99)));
    shore=mix(shore,other,.5*seam);
    float distanceMist=(1.-smoothstep(.24,.365,horizon))*(1.-smoothstep(.33,.77,shore.r));
    shore=mix(shore,vec3(.345,.696,.893),distanceMist*.37);
    vec3 cloud=inkSky(haze,vec2(fract(x+.5),clamp(.13+horizon*.91,.04,.99)));
    float fade=smoothstep(.293,.476,gap)*smoothstep(.383,.645,horizon);
    col=mix(shore,cloud,fade);
    // Avoid streaks at the poles when the player looks up in first person.
    float zen=smoothstep(.72,1.01,horizon);
    vec2 highUV=vec2(.5+.40*ray.x,.798+.19*ray.z);
    col=mix(col,vec3(.019,.113,.34)+.42*inkSky(haze,highUV),zen);
    vec3 light=normalize(vec3(36.,39.,-31.));
    float halo=max(0.,dot(ray,light));
    // Only the solar disc clips to white. Surrounding cloud details remain visible.
    float sun=pow(halo,47.)*.152+pow(halo,655.)*.33+smoothstep(.99972,.99986,halo)*1.43;
    col+=vec3(1.,.736,.352)*sun*(1.-.94*rain);
    if(cameraPosition.z< -118.){
     // Soft evening light breaks through the clouds off the starboard bow.
     vec3 lit=normalize(vec3(.42,.69,-.88));
     float spot=max(0.,dot(ray,lit));
     float spokes=atan((ray.x+.477*ray.z),(ray.y+.784*ray.z));
     float radiance=smoothstep(.27,.91,.52+.19*sin(spokes*57.)+.15*sin(spokes*31.)+.13*cos(spokes*13.));
     col=mix(col,col*vec3(.7,.952,.98),.83);
     col+=vec3(.98,.66,.341)*(pow(spot,18.)*.41+pow(spot,9.)*radiance*.142);
    }
   }
   if(twilight>.00001){
    vec2 domeUV=.5+ray.xz*.31;
    // The painted moon was stretched vertically by the original latitude scale.
    vec3 stars=inkSky(night,vec2(x,.244+horizon*1.013));
    vec3 fill=inkSky(night,vec2(.16+fract(x+.5)*.6,.28+horizon*.90));
    vec3 zenith=texture2D(night,vec2(.22+.54*(domeUV.x-.5),.87+.23*(domeUV.y-.5))).rgb;
    col=mix(col,mix(mix(stars,fill,smoothstep(.359,.49,abs(x-.5))),zenith,smoothstep(.56,.759,horizon)),twilight);
   }
   col*=mix(vec3(1.),vec3(.51,.62,.75),rain);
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
   hemi.intensity=1.27-.87*night;sun.intensity=3.18-1.77*night
   bounce.intensity=.48+.17*night
   hemi.groundColor.copy(warm).lerp(cold,night);sun.color.copy(sunlight).lerp(moonlight,night)
   scene.fog.color.copy(bright).lerp(dark,night)
   const rain=water.material.uniforms.rain.value
   dome.material.uniforms.rain.value=rain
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
export function crags(scene,im,sky){
 return seaRidges(scene,mapTexture(im.cliff),mapTexture(im.bough,false),sky)
}
export function campus(scene,state){
 const houses=[],beacons=[],arches=[],walklights=[],swap=[]
 const twilight={value:0}
 function put(x,y,z,angle,w,make){
  const b=new Batch();make(b)
  const g=b.mesh();g.rotation.y=angle;g.position.set(x,y,z)
  scene.add(g);g.userData.handFinish=twilight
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
  houses.push(base);panel(base,a,swap)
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
 put(0,0,0,0,1,b=>bridgeArch(b,z=>roadHeight(paths[0],1-z/30)+.06)).userData.bridgeDeck=true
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
 return {beacons,schoolBlockers,houses,arches,walklights,twilight,engraving}
}
const shadeBrown=0x763f29
