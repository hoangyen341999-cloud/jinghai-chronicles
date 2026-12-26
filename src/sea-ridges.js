// World-space granite outcrops outside the navigable sea. Each group shares a
// rock and a foliage mesh, so a turn culls whole headlands in two draw calls.
import * as T from 'three'
import {Batch} from './craft.js'
import {random,TAU} from './atlas.js'

const {sin,cos}=Math
// x, z, footprint, summit, ridge direction. Leave open water off the gate
// and the moonlit northern passage. The landable islands keep their own mesh.
const sectors=[
 [[-193,69,21,71,.9],[-198,-22,29,127,1.85],[-186,-68,15,63,.32]],
 [[-189,-114,22,91,1.27],[-218,-138,20,115,-.87],[-178,-172,13,51,.35]],
 [[-67,-226,19,78,-.43],[51,-235,23,75,.48]],
 [[202,-143,25,98,.48],[184,-80,18,74,1.79]],
 [[202,-37,26,111,.87],[185,32,16,68,1.73],[208,70,24,93,-.97]],
 [[80,161,14,57,.92],[-69,168,26,76,-.46]]
]

function surface(map,sky,foliage){
 const mat=new T.ShaderMaterial({
  side:foliage?T.DoubleSide:T.FrontSide,vertexColors:true,
  defines:foliage?{PINE:1}:{},
  uniforms:{atlas:{value:map},dusk:sky.twilight,rain:sky.rain},
  vertexShader:`
   varying vec3 summit,face,tint;
   varying vec2 address;
   void main(){
    summit=position;face=normal;tint=color;address=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform sampler2D atlas;
   uniform float dusk,rain;
   varying vec3 summit,face,tint;
   varying vec2 address;
   void main(){
    vec3 N=normalize(face);
    vec3 light=normalize(vec3(36.,39.,-31.));
    float direct=max(0.,dot(light,N));
    float range=length(cameraPosition-summit);
    vec3 col;
    #ifdef PINE
     vec4 leaf=texture2D(atlas,address,-.32);
     if(leaf.a<.37)discard;
     // A pale rim catches the light on the outer needles. The lower
     // branches sit in blue shade, in the same air as the granite.
     col=(leaf.rgb*vec3(.86,1.38,1.52)+vec3(.004,.034,.031))*tint;
     col*=.77+.32*abs(dot(N,light))+.15*smoothstep(.64,.98,address.y);
    #else
     // Project the rock on three planes. UV density stays constant up
     // vertical faces, over a lip and across the flat summit.
     vec3 v=abs(N);v*=v;v*=v;v/=max(dot(v,vec3(1.)),.001);
     vec3 p=summit*vec3(.043,.025,.043);
     vec3 bed=texture2D(atlas,p.zy).rgb*v.x+texture2D(atlas,p.xz).rgb*v.y+texture2D(atlas,p.xy).rgb*v.z;
     float grit=texture2D(atlas,(p.xy+p.zy)*1.94).g;
     float ribs=clamp(.29+1.75*bed.g+.57*grit,.41,1.48);
     float sun=smoothstep(.27,.85,direct+(bed.g-.24)*.62);
     vec3 stone=mix(vec3(.015,.122,.207),vec3(1.04,.84,.55),sun);
     float moss=smoothstep(.26,.71,N.y+address.y*.68+(grit-.28)*1.05);
     vec3 canopy=mix(vec3(.004,.105,.113),vec3(.15,.405,.125),sun);
     col=mix(stone,canopy,moss)*ribs*tint;
    #endif
    col*=mix(vec3(1.),vec3(.159,.241,.47),dusk)*(1.-.34*rain);
    // Optical depth increases toward the waterline. Use the real eye for
    // the reflected pass as well so the horizon stays attached to the sea.
    float haze=1.-exp(-range*range*(.000009+.000016*rain));
    vec3 air=mix(vec3(.092,.446,.757),vec3(.028,.091,.195),dusk);
    float ledge=summit.y+2.3*sin(summit.x*.064+cos(summit.z*.08))+1.7*sin(summit.z*.149);
    float foot=1.-smoothstep(1.,min(98.,25.+.37*range),ledge);
    float mist=foot*(.31+.64*smoothstep(26.,174.,range));
    // Above the cloud deck, the camera sees through the mist down to
    // the tide line. Keep a cool, dark contact band where the rock is wet.
    float overhead=smoothstep(12.,69.,abs(cameraPosition.y))*(1.-smoothstep(140.,310.,range));
    float coast=1.-smoothstep(0.,25.,summit.y);
    mist*=1.-overhead*(.28+.67*coast);
    col=mix(col,vec3(.012,.121,.164)*(1.-.74*dusk),overhead*coast*.69);
    col=mix(col,air,haze);
    col=mix(col,mix(vec3(.722,.876,.887),vec3(.04,.102,.21),dusk),mist*(.81+.18*rain));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 return mat
}

function headland(chain,seed){
 const random01=random(seed)
 const rocks=new Batch(),pines=new Batch()
 const tone=new T.Color(1,1,1)
 const rnd=(a,b)=>a+(b-a)*random01()
 function crown(x,y,z,r,h,a){
  // Intersect offset planes through the individual bough, never through a
  // whole tree. Distinct limbs and needles survive a side-on flyby.
  const color=random01()<.14?0x86dca4:0x8fc7cd
  for(let k=0;k<2;k++){
   const heading=a+k*1.56,u=cos(heading),v=sin(heading)
   const dx=u*r,dz=v*r,lean=rnd(-.46,.46)*r,tilt=.16*r*sin(3.1*x+z+heading)
   pines.tile([x-dx,y-tilt,z-dz],[x+dx,y+tilt,z+dz],[x+dx-v*lean,y+h+tilt,z+dz+u*lean],[x-dx-v*lean,y+h-tilt,z-dz+u*lean],
    color,[.502,.608,.999,.998],rnd(.86,1.32))
  }
 }
 function pine(x,y,z,h,a){
  const dx=cos(a)*h,dz=sin(a)*h
  const root=[x-.28*dx,y-.17*h,z-.28*dz],knee=[x+.23*dx,y+h*.29,z+.23*dz],tip=[x+.35*dx,y+h*.73,z+.35*dz]
  // The rod begins inside the slope even on the edge of a projecting lip.
  const bark=0x795644
  rocks.rod(root,knee,h*.061,h*.043,bark,5,false)
  rocks.rod(knee,tip,h*.046,h*.018,bark,4,false)
  for(let i=0;i<3;i++){
   const t=a+i*2.57,l=rnd(.22,.5)*h
   const joint=i?tip:knee
   const b=[joint[0]+cos(t)*l,y+h*(.46+i*.157),joint[2]+sin(t)*l]
   rocks.rod(joint,b,.025*h,.014*h,bark,4,false)
   crown(...b,h*rnd(.41,.64),h*rnd(.33,.49),t+.78)
  }
  crown(...tip,.56*h,.4*h,a)
 }
 function shaft(x,z,r,h,a,main){
  const n=main?38:17,rows=main?20:13,phase=rnd(0,TAU)
  const lean=r*rnd(.17,.62),width=rnd(.69,.98),cap=rnd(.25,.49)
  const rim=[]
  for(let i=0;i<n;i++){
   const t=i*TAU/n
   const tooth=.94+.097*sin(3*t+phase)+.089*sin(7*t-phase)+rnd(-.17,.16)
   rim.push({t,tooth,shade:rnd(.68,1.09),terrace:rnd(-.022,.019)})
  }
  const points=[]
  for(let j=0;j<=rows;j++){
   const u=1-(1-j/rows)**1.49
   // Wide scree below, interrupted vertical ribs, then a broken shoulder.
   const core=1.2-.54*Math.sin(u*1.43)**.75-.28*u**3
   const top=j===rows?0:core*(1-u**7)**cap
   const cx=x+lean*u*cos(a),cz=z+lean*u*sin(a)
   const at=[]
   for(let i=0;i<n;i++){
    const {t,tooth,shade,terrace}=rim[i]
    const angular=t+.042*sin(u*4+t*3+phase)
    const spine=1+.047*sin(2.1*j+phase+sin(t*3))+.087*sin(9*u+3*t+phase)+rnd(-.04,.04)
    const radius=top*r*tooth*spine
    const run=radius*cos(angular),cross=radius*sin(angular)*width
    const height=j===rows?h:(h+4)*(u+(terrace+.03*sin(t*3+u*5+phase))*(1-u**8))-4
    const p=[cx+run*cos(a)-cross*sin(a),height,cz+run*sin(a)+cross*cos(a)]
    const face=j===rows?.5:shade*(.72+.26*tooth)*(.92+.1*u)
    tone.setRGB(face,face,face)
    const ix=rocks.dot(...p,tone,0,u**4)
    if(j){
     const next=ix+(i===n-1?1-n:1)
     rocks.ix.push(ix-n,ix,next-n)
     if(j<rows)rocks.ix.push(next-n,ix,next)
    }
    at.push(p)
   }
   points.push(at)
  }
  // Low scrub follows the shoulder. Use the actual ring positions so that
  // groups of foliage sit on the broken skyline at every view angle.
  const spotCount=main?55:15
  for(let i=0;i<spotCount;i++){
   const j=rows-1-Math.floor(random01()**1.6*(rows*.64))
   const t=Math.floor(random01()*n),p=points[j][t]
   const f=Math.min(6,rnd(.088,.217)*r)
   const heading=rim[t].t+a
   if(i<2&&j>=rows-4||random01()<.04)pine(...p,f*rnd(1.1,1.8),heading)
   else crown(p[0],p[1]-f*.35,p[2],f*1.26,f*rnd(.86,1.26),heading+.7)
  }
 }
 for(const [x,z,r,h,a] of chain){
  shaft(x,z,r,h,a,true)
  // Unequal satellites share a geological grain, without a regular cone
  // or a line of evenly spaced peaks when seen from the opposite shore.
  for(let i=0;i<5;i++){
   const t=a+i*2.399+seed*.018
   const d=r*rnd(.59,1.08),s=rnd(.24,.56)
   shaft(x+cos(t)*d,z+sin(t)*d,s*r,h*rnd(.39,.88),a+rnd(-.56,.56),false)
  }
 }
 return {rocks,pines}
}

export function seaRidges(scene,cliff,bough,sky){
 const rock=surface(cliff,sky,false),pine=surface(bough,sky,true),group=new T.Group()
 group.name='sea-ridges'
 for(let i=0;i<sectors.length;i++){
  const {rocks,pines}=headland(sectors[i],4431+i*229)
  const face=rocks.mesh(rock,false,false),leaves=pines.mesh(pine,false,false)
  face.userData.extraMaps=i===0?[cliff,bough]:[]
  group.add(face,leaves)
 }
 scene.add(group)
 return group
}
