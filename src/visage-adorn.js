import * as T from 'three'
import {wuxiaHair} from './visage-warrior.js'
import {Batch} from './craft.js'
import {TAU,clamp,random} from './atlas.js'
const {cos,sin,PI,abs,min,max,pow}=Math

// A fine combed sheen on the existing locks. In the distance, taper the
// high-frequency fibres out before they become narrower than a pixel.
function silkLight(shader){
 shader.vertexShader='varying vec3 silkPt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsilkPt=position;')
 shader.fragmentShader='varying vec3 silkPt;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eyeRay=normalize(vViewPosition);
   float lightness=dot(diffuseColor.rgb,vec3(.24,.62,.14));
   float shade=mix(.65,1.,smoothstep(.01,.18,length(outgoingLight)));
   float fiber=1.-smoothstep(.087,.24,lightness);
   float turn=atan(silkPt.x,-silkPt.z+.01);
   float dist=length(silkPt.xz);
   float y=silkPt.y;
   float arc=turn-.15*sin(10.*y)*sin(2.*turn)+.036*sin(15.*y+3.*turn);
   float nearStrands=1.-smoothstep(.55,3.7,fwidth(arc)*114.);
   float grain=.36*sin(114.*arc+.85*sin(19.*turn+58.*y))+.29*sin(203.*arc+3.*sin(34.*y))+.31*sin(79.*arc);
   float ripple=1.+.4*nearStrands*grain;
   float rim=pow(max(0.,1.-abs(dot(normal,eyeRay))),3.);
   float band=sin(y*44.+1.22*dist+.49*sin(3.*turn)+.45*eyeRay.y);
   float flare=pow(.5+.5*band,11.)*(.4+.6*abs(normal.z));
   vec3 lightDir=normalize(vec3(.53,.51,.89));
   float spark=pow(max(0.,dot(normal,lightDir)),19.);
   vec3 shell=vec3(.66,.74,.88)*(.028*rim+.035*flare+.029*spark)*ripple;
   float crown=pow(.5+.5*sin(y*37.+.93*dist+sin(3.*turn)-4.8),8.);
   shell+=vec3(1.,.87,.71)*(.018*crown+.052*rim)*smoothstep(.02,.2,y)*ripple;
   vec3 wire=vec3(1.,.94,.79)*(.7*spark+.12*rim);
   outgoingLight=outgoingLight*mix(1.,.72+.28*ripple,fiber)+shade*mix(wire,shell,fiber);
   #include <opaque_fragment>`)
}

// Preserve the original vertex shading and embroidery. Keep immutable colour
// values so repeated changes and undo operations never compound earlier dyes.
export function painter(mesh,mode='hair',until=Infinity){
 if(mode!=='skin'&&mesh.material?.isMeshLambertMaterial)mesh.material.onBeforeCompile=silkLight
 const {position,color:a}=mesh.geometry.attributes,source=a.array.slice(),end=min(until,a.count)
 let key=''
 const k=new T.Color(),metal=new T.Color(),gem=new T.Color()
 return face=>{
  const next=mode==='skin'?face.tone:face.dye+face.metal+face.ear
  if(key===next)return
  key=next
  k.set(mode==='skin'?face.tone:face.dye);metal.set(face.metal)
  gem.set(face.ear===2?0xffebd3:face.ear===3?0xd0323c:0x279797)
  for(let i=0;i<end;i++){
   const r=source[3*i],g=source[3*i+1],b=source[3*i+2]
   if(mode==='skin'){
    // Original clay colour is ff c2 98. Ears and fingernails retain their warmth.
    const y=position.getY(i)
    const ao=y>.39?.43+.65*clamp((.533-y)*15):1
    a.setXYZ(i,r*k.r*.96*ao,g*k.g*1.64*ao,b*k.b*2.58*ao)
   }else if(mode==='ear'&&g>r*1.17){
    const q=(r+g+b)/.395
    a.setXYZ(i,gem.r*q,gem.g*q,gem.b*q)
   }else if(mode==='hair'&&r+g+b<.41&&b>.92*g){
    const q=clamp(pow((r+g+b)/.058,.745),.15,3.18)
    const lift=max(0,q-1)*.008
    a.setXYZ(i,k.r*q+lift,k.g*q+lift,k.b*q+lift)
   }else if(r>g*1.16&&g>b*1.24&&r>.09&&b<g*.79){
    const l=r*.57+g*.91
    a.setXYZ(i,metal.r*l,metal.g*l,metal.b*l)
   }
  }
  a.needsUpdate=true
 }
}

export function extraHair(pivot,stroke3,jewel,rings){
 const jet=0x221d2a,black=0x171421,silk=0x3e3546,gold=0xe6b669,cream=0xffe6a4,jade=0x237579
 const rng=random(624)
 const dyes=[]
 const part=(b,name)=>{
  const m=b.mesh();m.name=name;m.visible=false
  dyes.push(painter(m));pivot.add(m);return m
 }
 const b=new Batch()
 // A pair of knotted loops threaded with wire. Cross the strands at the
 // bottom, under the two carved sockets, rather than using round buns.
 for(const s of [-1,1]){
  for(let j=0;j<9;j++){
   const pts=[]
   const o=(j-4)*.0036
   for(let i=0;i<=23;i++){
    const f=i/23,t=TAU*f
    const x=.10+.035*sin(t)+.019*(1-cos(t))
    const y=.175+.059*(1-cos(t))-.01*sin(t)
    pts.push([(x+o*sin(t)*.94+.006*cos(t*1.72))*s,y-o*cos(t),.008+.042*sin(t-.4)+.007*sin(j*2+t)])
   }
   stroke3(b,pts,j===0||j===8?.004:.014,j%3?jet:black,6)
   stroke3(b,pts.map(([x,y,z])=>[x,y,z-.0135]),.00086,j%2?0x574455:silk,4)
  }
  for(let i=0;i<12;i++){
   const t=(.1+i/12)*TAU
   const x=(.114+.016*cos(t))*s,z=-.055,y=.19+.018*sin(t)
   b.ball(x,y,z,.0067,.0067,.005,i%2?gold:cream,7,6)
   if(i%3===0)stroke3(b,[[x,y,z],[x+.012*cos(t),y+.013*sin(t),z+.01],[x+.019*cos(t),y+.02*sin(t),z+.012]],[.0013,.0034,.0005],gold,6)
  }
  jewel(b,.114*s,.19,-.058,.016)
 }
 const twin=part(b,'发髻 · 双鬟')
 const cap=new Batch()
 // Crown for a swordsman. Raised chevrons alternately catch the key light.
 rings(cap,[[.204,.075,.079,.029],[.235,.067,.072,.035],[.269,.058,.06,.041],[.281,.048,.05,.042],[.285,.004,.009,.044]],jet,44)
 for(let i=0;i<20;i++){
  const a=i*TAU/20
  const tip=.268+.024*max(0,cos(a))**8+.008*(i%2)
  const path=[[.074,.20,.028],[.071,.23,.032],[.061,.256,.04],[.061,tip,.041]]
   .map(([r,y,z])=>[r*sin(a),y,z-r*cos(a)])
  stroke3(cap,path,[.0114,.010,.008,.0015],i%2?0x705022:gold,7)
  cap.ball(...path[3],.003,.003,.003,cream,6,5)
 }
 for(const y of [.212,.223,.248,.254]){
  const r=.081-.25*(y-.211)
  rings(cap,[[y,r,r,.029],[y+.004,r+.001,r+.001,.029]],y===.223?jade:gold,40)
 }
 for(const d of [-1,1]){
  const x=.033*d
  stroke3(cap,[[0,.24,-.046],[x,.27,-.034],[.029*d,.292,-.017],[0,.303,-.018]],[.003,.003,.0025,.0017],gold,6)
  stroke3(cap,[[0,.221,-.052],[d*.032,.243,-.043],[d*.091,.269,-.012],[d*.071,.246,-.021],[d*.054,.245,-.023]],[.006,.01,.0007,.007,.0005],gold,6)
  stroke3(cap,[[0,.231,-.05],[d*.031,.252,-.041],[d*.059,.29,-.023]],[.002,.0045,.0004],cream,6)
 }
 cap.ball(0,.289,-.018,.008,.014,.005,jade,11,7)
 cap.rod([-.113,.231,.068],[.121,.237,.04],.001,.0045,gold,9)
 cap.ball(.12,.237,.04,.009,.01,.01,jade)
 jewel(cap,0,.236,-.053,.017)
 const crown=part(cap,'发髻 · 金冠')
 const bangs=new Batch(),locks=new Batch()
 // Fine staggered flyaways in front of the forehead. Shape each lock from
 // a cubic curve so that the brow is still readable from three quarters.
 const strand=(b,a,h,j)=>{
  const path=new T.CubicBezierCurve3(...a.map(v=>new T.Vector3(...v))).getPoints(15).map(v=>v.toArray())
  const radius=path.map((_,i)=>(.1+sin(PI*i/16)**.72)*h*(1-.8*(i/15)**4))
  stroke3(b,path,radius,j%4?jet:black,5,.69)
  if(j%2)stroke3(b,path.map(([x,y,z],i)=>[x,y,z-radius[i]*.83]),radius.map(r=>r*.1),j%3?silk:0x5a4852,3)
 }
 for(let j=-16;j<=16;j++){
  const t=j/16,u=abs(t),v=t+.086*cos(t*9)
  strand(bangs,[[.042*t,.194,-.094],[t*.067,.152,-.169],[t*.105,.073,-.169+u*.039],[.111*v,.044-.023*u+.018*rng(),-.128+.065*u*u]],
   .004+.003*rng(),abs(j))
 }
 for(let j=0;j<18;j++){
  const t=j/17
  strand(locks,[[-.071+.035*t,.156,-.105],[-.078+.05*t,.063+.058*t,-.198],[.074+.026*t,.106+.03*t,-.162],[.119-.012*t,.034-.029*t,-.053-.034*t]],.004+.003*rng(),j)
 }
 const fringe=part(bangs,'额发 · 碎刘海'),side=part(locks,'额发 · 斜绺')
 const loose=new Batch()
 for(const d of [-1,1]){
  for(let i=0;i<10;i++){
   const t=i/9,u=rng()
   strand(loose,[
    [d*(.025+.06*t),.158,-.115],
    [d*(.081+.08*t),.104-.063*t,-.152+.053*t],
    [d*(.13-.024*t),-.044,-.121+.04*t],
    [d*(.097+.038*t+.009*sin(3*i)),-.063-.085*u,-.115+.046*u]
   ],.00066+.0012*rng(),i)
  }
 }
 const silkSide=part(loose,'鬓丝 · 风拂')
 let warrior
 return {setFace(face){
  if(!warrior&&(face.coif>=4||face.fringe>=4||face.beard===3||face.pin===4))warrior=wuxiaHair(part,stroke3,jewel,rings)
  for(const dye of dyes)dye(face)
 },pose(face,covered,t,run){
  warrior?.(face,covered,t,run)
  silkSide.visible=!covered&&face.coif<4&&!face.tress&&face.fringe<4
  twin.visible=!covered&&face.coif===3;crown.visible=!covered&&face.coif===4
  fringe.visible=!covered&&face.fringe===3;side.visible=!covered&&face.fringe===2
 }}
}

