import * as T from 'three'
import {paths,roadHeight,terrain} from './atlas.js'

// A local irradiance approximation for the academy, independent of camera and
// time. Fit soft footprints to the actual eaves, columns, crowns and lamps.
// Channels hold occlusion, reflected ochre, lamplight and visibility loss
// toward the sun. Only the last channel replaces direct shadows on lite.
const width=640,height=704,scale=4
export function bakeCourt(buildings,trees,lamps){
 const data=new Uint8Array(width*height*4)
 function stamp(x,z,w,d,ao,earth=0,lamp=0,sun=0){
  const u=(x+80)*scale-.5,v=(z+96)*scale-.5
  w*=scale;d*=scale
  const right=Math.min(width-1,Math.floor(u+w)),top=Math.min(height-1,Math.floor(v+d))
  for(let j=Math.max(0,Math.ceil(v-d));j<=top;j++){
   const row=1-((j-v)/d)**2
   for(let i=Math.max(0,Math.ceil(u-w));i<=right;i++){
    const q=row-((i-u)/w)**2
    if(q<=0)continue
    const k=(j*width+i)*4,a=255*q*q
    data[k]+=Math.round((255-data[k])*ao*q*q)
    data[k+1]=Math.min(255,data[k+1]+a*earth)
    data[k+2]=Math.min(255,data[k+2]+a*lamp)
    data[k+3]=Math.max(data[k+3],a*sun)
   }
  }
 }
 // Fixed key direction is shared with the sun and its dynamic shadow map.
 function cast(x,z,h,w,d,weight){
  stamp(x-36/39*h,z+31/39*h,w,d,0,0,0,weight)
 }
 for(const {x,z,h,r} of trees){
  stamp(x,z,3*r,3*r,.69)
  stamp(x,z,.62*h,.62*h,.29)
  cast(x,z,h*.8,h*.56,h*.51,.72)
 }
 for(const {x,z,r,id} of buildings.schoolBlockers){
  const span=id==='rest'?3.6:4.9
  stamp(x,z,span*1.41,span*1.28,.8,.17)
  cast(x,z,3.73,span*1.36,span*1.23,.89)
  if(r>2)stamp(x,z,r+1.51,r+1.51,.52)
 }
 for(const [z,w] of [[5.75,2.6],[24.49,2.83]]){
  stamp(0,z,6,3.52,.49,.13)
  cast(0,z,5.45,6.3,2.51,.87)
  for(const sign of [-1,1])for(const x of [sign*w,sign*w*1.82]){
   stamp(x,z,1.21,1.21,.98,.3)
   stamp(x,z,2.76,2.3,.21,.24)
   for(let h=.15;h<4;h+=.42)cast(x,z,h,.59,.59,.72)
  }
 }
 for(const [x,y,z] of buildings.walklights)stamp(x,z,.96,.96,.63,.12,.42)
 for(const [x,y,z] of lamps){
  const h=y-terrain(x,z)
  if(h<.2||h>6)continue
  stamp(x,z,1.4+h,1.4+h,0,.08,Math.min(.58,3.4/(h*h)))
 }
 // The pairs of lanterns along the entry also have slim wooden posts.
 for(const [x,z] of [[-4.4,27.9],[4.4,27.9],[-3.8,4],[3.8,4],[-4,32],[4,32]]){
  stamp(x,z,.75,.75,.93,.15)
  for(let h=.08;h<4.4;h+=.22)cast(x,z,h,.36,.36,.61)
 }
 const texture=new T.DataTexture(data,width,height,T.RGBAFormat)
 texture.magFilter=texture.minFilter=T.LinearFilter
 texture.needsUpdate=true
 return texture
}

export function illuminateCourt(ground,buildings,trees,lamps){
 const field=bakeCourt(buildings,trees,lamps)
 ground.userData.extraMaps.push(field)
 const mat=ground.material,prior=mat.onBeforeCompile
 mat.onBeforeCompile=(s,r)=>{
  prior.call(mat,s,r)
  s.uniforms.courtLight={value:field}
  s.fragmentShader='uniform sampler2D courtLight;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec2 address=(vStone.xz+vec2(80.,96.))/vec2(160.,176.);
   vec4 local=texture2D(courtLight,address);
   local*=1.-smoothstep(.472,.5,max(abs(address.x-.5),abs(address.y-.5)));
   reflectedLight.indirectDiffuse*=1.-.70*local.r;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(
      vec3(.23,.104,.042)*local.g*(1.-.86*stoneNight)*(1.-.55*rainLevel)
     +vec3(.61,.216,.048)*local.b*(.058+.942*stoneNight));
   #ifndef USE_SHADOWMAP
    reflectedLight.directDiffuse*=1.-.84*local.a;
   #endif`)
 }
}

// Keep geometry-dependent bounce separate from view-dependent wet lacquer.
// The gate heights come from the same road profile as the deck and lanterns.
const south=roadHeight(paths[0],1-24.49/30)+3.51
const north=roadHeight(paths[0],1-5.75/30)+3.51
export function lacquerLight(s,mesh,rain){
 const timber=mesh.userData.bridgeDeck
 s.uniforms.wetLacquer=rain
 s.fragmentShader='uniform float wetLacquer;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float grain=sin(8.4*cypress.x+17.2*cypress.y+3.*sin(cypress.z*1.21));
  float grain2=sin(cypress.x*93.+cypress.z*81.7+3.56*grain);
  float wear=fract(sin(dot(floor(cypress*134.),vec3(13.72,7.31,28.27)))*2578.295);
  float nearby=1.-smoothstep(9.,37.,length(vViewPosition));
  diffuseColor.rgb*=1.026+nearby*(grain*.035+grain2*.031+(wear-.5)*.12);
  float lamp=step(.96,vColor.r)*step(.52,vColor.g)*step(vColor.g,.75)*step(vColor.b,.26);
  float paper=step(.72,vColor.r)*step(vColor.g,.105)*step(.039,vColor.g)*step(vColor.b,.057);
  totalEmissiveRadiance+=vec3(1.,.59,.14)*lamp*(.12+1.49*litNight)+vec3(.92,.113,.018)*paper*(.113+.76*litNight);
  ${timber?`
   float plank=floor((cypress.z-5.)*2.6+.5);
   float line=(cypress.z-5.)*2.6-plank;
   float curl=sin(cypress.x*1.7+plank*4.1)+.46*cos(cypress.x*3.01+line*8.+plank);
   float fibre=sin(line*58.+curl*1.9+sin(plank*9.7+line*22.)*2.);
   float grainMask=(1.-smoothstep(.016,.08,fwidth(line)))*nearby;
   float bevel=smoothstep(.405,.49,abs(line));
   diffuseColor.rgb*=1.+grainMask*(.076*fibre+.062*curl-.29*bevel);
   diffuseColor.rgb*=1.-.31*wetLacquer;
  `:''}`)
 s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   vec3 V=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
   float facing=clamp(dot(N,V),0.,1.);
   float rim=pow(1.-facing,4.);
   float gilded=step(.61,vColor.r)*step(.28,vColor.g)*step(vColor.b,.28);
   vec3 R=reflect(-V,N);
   float sun=pow(max(0.,dot(R,normalize(vec3(36.,39.,-31.)))),64.);
   totalEmissiveRadiance+=nearby*gilded*vec3(1.,.664,.25)*(.029+.153*rim+.42*sun)*(1.-.63*litNight);
   ${timber?`
    float rail=smoothstep(1.43,2.19,abs(cypress.x));
    float top=smoothstep(.64,.93,N.y);
    float occlusion=top*rail*.49+(1.-top)*.21;
    reflectedLight.indirectDiffuse*=1.-occlusion;
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(vec3(.028,.097,.123),vec3(.071,.04,.02),top)*(1.-.7*litNight);
    float wet=top*wetLacquer*(1.-bevel*.86)*nearby;
    vec3 reflection=mix(vec3(.157,.333,.52),vec3(.028,.086,.207),litNight);
    float gateZ=R.z>0.?24.62:5.88;
    float lampY=R.z>0.?${south.toFixed(4)}:${north.toFixed(4)};
    float lampX=R.z>0.?1.981:1.82;
    vec3 light=vec3(lampX,lampY,gateZ)-cypress;
    // Brushed wood spreads the highlight along the plank grain.
    vec3 left=normalize(light-vec3(lampX*2.,0.,0.)),right=normalize(light);
    vec3 delta=(dot(R,left)>dot(R,right)?left:right)-R;
    float streak=exp(-dot(delta*delta,vec3(167.,14.,39.))*(.88+.33*fibre));
    reflection+=vec3(1.,.36,.068)*(.083+.917*litNight)*(.21+1.12*wetLacquer)*streak;
    totalEmissiveRadiance+=reflection*(wet*(.087+.59*rim))*(.79+.19*fibre);
   `:`
    float base=1.-smoothstep(.04,1.24,cypress.y);
    float eave=clamp(-N.y+.19,0.,1.);
    reflectedLight.indirectDiffuse*=1.-.49*base-.23*eave;
    vec3 bounce=mix(vec3(.153,.085,.041),vec3(.044,.093,.111),base);
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce*(.28+.72*eave)*(1.-.72*litNight);
   `}`)
}
