import * as T from 'three'
import {TAU,clamp,mix,random} from './atlas.js'
import {Batch,roof} from './craft.js'
import {finish,light,bronze,gold,gilt,coal,wine,jade,iron,spine,plate,sprite} from './titan-forge.js'
import {cloudSea} from './titan-cloud.js'
const {sin,cos,atan2,PI,abs,min,max,pow,floor,hypot}=Math

const noise=`
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 uv){
  vec2 p=floor(uv),u=fract(uv);u=u*u*(3.-2.*u);
  return mix(mix(hash(p),hash(p+vec2(1,0)),u.x),mix(hash(p+vec2(0,1)),hash(p+1.),u.x),u.y);
 }
 float layers(vec2 p){
  float v=noise(p)*.56;
  p=mat2(1.62,-1.23,1.23,1.62)*p;
  v+=.27*noise(p);
  p=mat2(1.62,-1.23,1.23,1.62)*p;
  v+=.117*noise(p)+.053*noise(p*2.2);
  return v;
 }`

function sky(scene,u){
 const dome=new T.Mesh(new T.SphereGeometry(840,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:u,
  vertexShader:`varying vec3 v;
   void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;uniform float time,rage,end;
   ${noise}
   void main(){
    vec3 d=normalize(v),sun=normalize(vec3(.713,.362,-1.));
    float h=max(d.y,0.),r=length(d-sun),sunlight=max(dot(d,sun),0.);
    vec3 zenith=mix(vec3(.009,.026,.086),vec3(.089,.023,.099),rage*.45);
    vec3 blue=mix(vec3(.039,.154,.277),vec3(.277,.087,.178),rage*.43);
    vec3 dawn=mix(vec3(1.,.531,.279),vec3(1.,.34,.17),rage*.37);
    vec3 c=mix(dawn,mix(blue,zenith,smoothstep(.21,.98,h)),smoothstep(.0,.49,h));
    c+=pow(sunlight,4.)*vec3(.36,.115,.039);
    vec2 uv=d.xz/max(.07,d.y+.03);
    float t=time*.01;
    float f=layers(uv*vec2(.82,1.67)-t*vec2(.52,.17));
    float n=layers(uv*vec2(1.46,2.35)+2.*f-t*vec2(.43,.27));
    float w=smoothstep(.453,.719,f*.61+n*.45)*smoothstep(.0,.08,h);
    vec3 cloud=mix(vec3(.655,.448,.378),vec3(.089,.135,.234),smoothstep(.14,.77,h));
    cloud+=vec3(.96,.39,.121)*pow(sunlight,8.);
    cloud*=1.84-.88*n-.56*f;
    c=mix(c,cloud,w*.86);
    float wisps=layers(uv*vec2(1.4,4.15)-t*vec2(.78,.44));
    c+=vec3(.94,.74,.62)*smoothstep(.47,.84,wisps)*smoothstep(.015,.29,h)*.27;
    c+=vec3(1.,.61,.216)*(.013/(r*r+.011))*(1.-.51*w);
    c+=vec3(1.,.79,.41)*(.8+end*.77)*(1.-smoothstep(.081,.085,r))*2.9;
    c+=vec3(.76,.41,.26)*exp(-abs(r-.117)*228.)*.76;
    c=mix(c,vec3(.43,.537,.61),(1.-smoothstep(-.27,-.007,d.y)));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 }))
 dome.renderOrder=-10;scene.add(dome)
 return dome
}

// Sharp ridges in nested rings. The independent crest heights and scree
// fans form parallax all the way around the arena as the player circles.
function ranges(scene,u,lite){
 const b=new Batch(),rnd=random(8317)
 for(let layer=0;layer<4;layer++){
  const count=[31,38,45,53][layer],n=lite?13:19,rows=lite?8:12
  for(let i=0;i<count;i++){
   const a=TAU*(i+rnd()*.72)/count,r=[215,292,411,532][layer]+rnd()*33
   const gap=clamp((1-abs(cos(a)))*3.31)
   const h=(36+pow(rnd(),1.58)*127)*(1+.27*layer)*(.39+.69*gap)
   const x=sin(a)*r,z=cos(a)*r
   const width=21+21*rnd()+layer*11
   const dx=(rnd()-.5)*18,dz=(rnd()-.5)*18
   const k=[0x213341,0x304050,0x354452,0x3f5265][layer]
   const ridges=Array.from({length:n},()=>.47+.83*rnd())
   for(let j=0;j<=rows;j++){
    const f=j/rows,base=b.pos.length/3
    for(let m=0;m<n;m++){
     const q=m*TAU/n
     const rr=width*(.102+pow(1-f,.67)*(.67+.44*pow(1-f,3)))*ridges[m]*(.83+.34*rnd())
     const y=-24+(h+24)*f+((rnd()-.5)*6+2.13*cos(q*3))*sin(PI*f)
     const l=.68+.26*ridges[m]+.23*rnd()
     b.dot(x+rr*sin(q)+dx*f,y,z+rr*cos(q)+dz*f,k,ridges[m],f,l)
     const t=base+m,e=base+(m+1)%n
     if(j)b.ix.push(t-n,e-n,t,e-n,e,t)
    }
   }
   const top=b.dot(x+dx,h+1.7,z+dz,k)
   for(let m=0;m<n;m++)b.ix.push(top-n+m,top-n+(m+1)%n,top)
  }
 }
 finish(scene,b,new T.ShaderMaterial({uniforms:u,vertexColors:true,side:T.DoubleSide,
  vertexShader:`varying vec3 p,c;varying vec2 v;
   void main(){p=position;v=uv;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 p,c;varying vec2 v;uniform float rage;
   ${noise}
   void main(){
    vec3 N=normalize(cross(dFdx(p),dFdy(p)));
    float side=max(dot(N,normalize(vec3(.79,.48,-.55))),0.);
    float dist=distance(cameraPosition,p);
    vec2 uv=vec2(p.x+p.z*.43,p.y*.29);
    float striae=layers(uv*.24+noise(uv*.07)*2.27);
    float shade=smoothstep(.01,.54,v.y);
    vec3 rock=c*(.39+striae*1.21)*(.43+shade*.88);
    rock+=vec3(.354,.168,.061)*pow(side,2.5)*striae*shade;
    float salt=smoothstep(.94,1.08,v.y+striae*.14)*smoothstep(123.,202.,p.y);
    rock+=vec3(.44,.36,.28)*salt;
    vec3 air=mix(vec3(.292,.347,.416),vec3(.62,.325,.287),rage*.25);
    float fog=1.-exp(-.00174*max(0.,dist-96.));
    fog+=.22*exp(-abs(p.y-19.)*.025);
    rock=mix(rock,air,clamp(fog,0.,.93));
    gl_FragColor=vec4(rock,1.);
    #include <colorspace_fragment>
   }`}))
}

function court(scene,u){
 const ground=new T.Mesh(new T.CircleGeometry(263,128),new T.ShaderMaterial({uniforms:u,
  vertexShader:`varying vec3 p;void main(){vec4 pos=modelMatrix*vec4(position,1.);p=pos.xyz;
   gl_Position=projectionMatrix*viewMatrix*pos;}`,
  fragmentShader:`varying vec3 p;uniform float time,rage,turn;
  ${noise}
  float line(float d,float w){float aa=max(fwidth(d),.001);return 1.-smoothstep(w,w+aa,abs(d));}
  void main(){
   vec2 q=p.xz;
   float a=atan(q.x,q.y),r=length(q),dist=distance(cameraPosition,p);
   vec2 uv=q*vec2(.42,.734);
   uv.x+=.5*mod(floor(uv.y),2.);
   float variant=hash(floor(uv));
   vec2 diff=.5-abs(fract(uv)-.5);
   float edge=min(diff.x,diff.y);
   float erode=layers(q*.43);
   float fissure=(1.-smoothstep(.001,.012+fwidth(edge),edge-.018*erode))*exp(-.021*dist);
   float grit=noise(q*21.);
   vec3 slate=mix(vec3(.016,.028,.041),vec3(.056,.086,.093),variant);
   vec3 rock=slate*(.52+.71*erode+.24*grit)*(1.-fissure*.68);
   vec3 V=normalize(cameraPosition-p);
   vec3 N=normalize(vec3((grit-.5)*.049+.027*sin(3.4*q.y+1.1*time),1.,.038*noise(q*.7)));
   float wet=clamp(.68*layers(q*.048)+.53*erode,0.,1.);
   float fresnel=pow(1.-max(dot(V,N),0.),3.);
   vec3 reflectDir=reflect(-V,N);
   float shine=pow(max(dot(reflectDir,normalize(vec3(.68,.24,-1.))),0.),29.);
   float streak=pow(max(dot(normalize(reflectDir.xz),normalize(vec2(.68,-1.))),0.),37.);
   rock+=vec3(.31,.39,.47)*wet*fresnel*.53+vec3(1.,.56,.236)*(shine*.43+streak*.23)*wet;
   float signet=mod(r+6.,24.)-6.;
   float marker=line(signet,.042)+line(signet-.41,.068)+line(signet-2.1,.046);
   float tiles=abs(fract(a*45.83662)-.5);
   marker+=step(.59,signet)*step(signet,1.92)*line(tiles-.26,.045)*smoothstep(.0,.31,abs(sin(3.*a)))*
     (1.-smoothstep(72.,160.,dist));
   marker+=line(r-151.,.21)+line(r-152.,.067)+line(r-48.-3.6*sin(a*12.),.078);
   float spokes=abs(sin(12.*a))*r/12.;
   marker+=line(spokes,.043)*step(34.,r)*step(r,148.);
   rock=mix(rock,vec3(.72,.485,.184)*(.57+erode*1.17),clamp(marker,0.,1.)*.86);
   float boss=length(q*vec2(.9,1.27));
   rock*=.34+.66*smoothstep(6.,47.,boss);
   rock+=vec3(1.,.215,.055)*.31*exp(-abs(r-36.)*.52);
   float mist=1.-exp(-max(0.,dist-14.)*.0039);
   rock=mix(rock,vec3(.165,.213,.249),mist);
   gl_FragColor=vec4(rock,1.);
   #include <colorspace_fragment>
  }`}))
 ground.rotation.x=-PI/2;scene.add(ground)
}

function shrine(b,x,y,z,scale,levels=5){
 const tower=new Batch()
 for(let j=0;j<levels;j++){
  const h=j*3.3,w=4.56-j*.48
  tower.cub(0,h+1,0,w*1.12,2.76,w*1.12,0x292b36)
  for(const d of [-1,1]){
   tower.cub(0,h+1.66,d*w*.57,w,.57,.11,0xe08131)
   tower.cub(w*.57*d,h+1.66,0,.11,.57,w,0xe08131)
  }
  roof(tower,h+2.36,w,w,2.38,0x20313b,.21)
 }
 tower.pole(0,levels*3.3,0,6.5,.65,bronze,.03,7)
 const base=b.pos.length/3
 for(let i=0;i<tower.pos.length;i+=3)b.pos.push(x+tower.pos[i]*scale,y+tower.pos[i+1]*scale,z+tower.pos[i+2]*scale)
 b.col.push(...tower.col);b.uv.push(...tower.uv)
 for(const i of tower.ix)b.ix.push(i+base)
}
function temples(scene,glow,lite){
 const b=new Batch(),lit=new Batch(),rnd=random(196)
 for(let i=0;i<28;i++){
  const a=i*TAU/28,r=158+2*rnd(),x=sin(a)*r,z=cos(a)*r
  b.pivot(x,0,z,a+PI);lit.pivot(x,0,z,a+PI)
  const h=i%3===0?20:7+rnd()*4
  b.pole(0,0,0,h,1.22,iron,.79,8)
  b.pole(0,0,0,2.03,2.34,coal,1.7,8)
  for(let j=0;j<3;j++)b.pole(0,h-.95+j*.38,0,.24,1.12+j*.14,bronze,1.14+j*.14,8)
  lit.pole(0,h,0,1.61,1.29,0xffad45,.44,6)
  b.pole(0,h+1.58,0,2.62,.92,bronze,.013,7)
  for(const d of [-1,1])spine(b,[[.4*d,h-.8,0,.28],[1.44*d,h+.23,0,.22],[1.91*d,h+2.07,0,.054]],bronze,6,4)
  if(i%3===0){
   const shine=sprite(scene,glow,0xff8736,x,h+.64,z,13.6,.94)
   shine.material.fog=true
  }
  b.pivot();lit.pivot()
  if(i%4!==1)continue
  const radius=186+(i%2)*4,px=radius*sin(a),pz=radius*cos(a),peak=18+rnd()*54
  b.pole(px,-3,pz,peak+3,18,0x253744,9.4,9)
  shrine(b,px,peak,pz,1.73,4)
 }
 // Staggered pines and mid-distance shrines provide a human scale under
 // the cloud deck without forcing invisible colliders into the combat area.
 for(let i=0;i<(lite?132:239);i++){
  const a=rnd()*TAU,r=165+rnd()*29,x=sin(a)*r,z=cos(a)*r,h=4+rnd()**2*17
  b.pole(x,0,z,h,.058*h,0x241b21,.015*h,5)
  for(let j=0;j<4;j++){
   const w=h*(.29-j*.039)
   b.pole(x,j*.168*h+.239*h,z,h*.413,w,j%2?0x1b3133:0x182932,.045,7)
  }
 }
 finish(scene,b,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 finish(scene,lit,new T.MeshBasicMaterial({vertexColors:true}))
}

function embers(scene,lite){
 const n=lite?315:584,rng=random(817),v=[],a=[]
 for(let j=0;j<n;j++){
  v.push(rng()*70-35,rng()*48-24,rng()*70-35)
  a.push(rng(),rng(),rng())
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geo.setAttribute('drift',new T.Float32BufferAttribute(a,3))
 const u={time:{value:0},origin:{value:new T.Vector3()}}
 const sparks=new T.Points(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec3 drift;uniform vec3 origin;uniform float time;varying float light;
   void main(){
    vec3 p=position+vec3(time*.94+2.7*sin(time+drift.x*6.),time*(.31+drift.x*1.47),time*.56);
    vec3 box=vec3(70.,48.,70.);
    p=origin+mod(p-origin+box*.5,box)-box*.5;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_PointSize=clamp((21.+71.*drift.y)/(-mv.z),1.,7.);
    float d=length(p-origin);
    light=(.41+.52*drift.z+.36*sin(time*2.+drift.x*11.))*smoothstep(.77,4.,d)*(1.-smoothstep(15.,31.,d));
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`varying float light;
   void main(){float k=1.-smoothstep(.08,.51,length(gl_PointCoord-.5));
    gl_FragColor=vec4(1.,.52,.113,light*k);
   }`}))
 sparks.frustumCulled=false;scene.add(sparks)
 return u
}
export function land(scene,glow,lite){
 const u={time:{value:0},rage:{value:0},turn:{value:0},end:{value:0}}
 const dome=sky(scene,u),mist=cloudSea(lite),motes=embers(scene,lite)
 scene.fog=new T.FogExp2(0x87919c,.00348)
 ranges(scene,u,lite);court(scene,u);temples(scene,glow,lite)
 const ambient=new T.HemisphereLight(0xffedd9,0x94a5bf,1.28)
 const key=new T.DirectionalLight(0xffe9d6,2.13),rim=new T.DirectionalLight(0xffba65,4.64)
 key.position.set(-3,5,4)
 rim.position.set(3,1.8,-4)
 scene.add(ambient,key,rim)
 return {
  step(g,t,cam){
   u.time.value=t;u.rage.value=g.phase;u.turn.value=g.yaw||0;u.end.value=clamp((g.fall||0)/2.2)
   dome.position.copy(cam.position);motes.origin.value.copy(cam.position);motes.time.value=t
  },
  render(renderer,camera,g){mist.draw(renderer,scene,camera,u.time.value,g)},
  dispose(){mist.dispose()}
 }
}
