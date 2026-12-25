import * as T from 'three'
import {TAU,mix,random} from './atlas.js'
import {Batch,roof,lantern} from './craft.js'
import {paint} from './sword-garden.js'
const {sin,cos,PI,hypot,max,min,floor,abs,pow}=Math
const gold=0xd8ab65,steel=0x495675,obsidian=0x132039,red=0xb02b27
const vapor=`
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 c=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(c),hash(c+vec2(1,0)),f.x),mix(hash(c+vec2(0,1)),hash(c+vec2(1)),f.x),f.y);
}
float fb(vec2 p){
 mat2 m=mat2(1.33,-1.68,1.68,1.33);
 float a=.54*noise(p);
 p=m*p+7.81;a+=.27*noise(p);
 p=m*p+9.32;a+=.13*noise(p);
 return a+.06*noise(m*p+3.);
}
`
function sky(scene,t){
 const collapse={value:0},line={value:0},victory={value:0}
 const geometry=new T.SphereGeometry(330,32,22)
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:t,collapse,line,victory},vertexShader:`varying vec3 pos;void main(){
   pos=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,fragmentShader:`
 varying vec3 pos;
 uniform float time,collapse,line,victory;
 ${vapor}
 void main(){
  vec3 v=normalize(pos);
  vec2 u=v.xy/(.45+.55*abs(v.z));
  vec2 p=u*vec2(4.8,11.6);
  p.x+=time*.041;
  float y=smoothstep(-.085,.51,v.y);
  vec3 low=mix(vec3(.64,.213,.145),vec3(.23,.086,.17),collapse);
  vec3 hi=vec3(.011,.019,.088);
  if(line==1.){low=vec3(.35,.347,.55);hi=vec3(.007,.07,.17);}
  if(line==2.){low=vec3(.99,.224,.037);hi=vec3(.178,.011,.016);}
  low=mix(low,vec3(1.,.704,.327),victory);
  hi=mix(hi,vec3(.037,.332,.67),victory);
  float n=fb(p+fb(p*.83+7.3+time*.04)*1.43);
  float c=smoothstep(.405,.73,n);
  vec3 sky=mix(low,hi,y);
  vec3 fog=mix(vec3(.93,.433,.225),vec3(.23,.151,.31),y);
  sky=mix(sky,fog*(1.-1.13*max(n-.48,0.)),c*.68);
  sky+=vec3(.64,.18,.06)*smoothstep(.4,.47,n)*(1.-smoothstep(.47,.59,n))*(1.-y)*.28;
  float star=hash(floor(u*521.));
  sky+=vec3(.84,.9,1.)*smoothstep(.996,.9999,star)*(.4+.4*sin(star*361.+time*2.4))*y;
  vec2 q=u-vec2(0.,.189);
  float r=length(q);
  float a=atan(q.y,q.x);
  float f=fb(vec2(r*31.-time*.25,a*1.81+r*6.+time*.08));
  float edge=.284+.013*f;
  float d=abs(r-edge);
  float corona=exp(-d*(14.+43.*(1.-f)))+exp(-d*510.)*1.3;
  vec3 rim=mix(vec3(1.,.24,.043),vec3(1.,.048,.097),collapse);
  if(line==1.)rim=vec3(.18,.86,1.);
  if(line==2.)rim=vec3(1.,.44,.027);
  vec3 gate=mix(sky,vec3(.013,.006,.054)+vec3(.216,.018,.113)*f,smoothstep(0.,.012,edge-r));
  gate+=rim*corona*(.68+f*.81)+vec3(1.9,1.31,.48)*exp(-d*430.);
  gate+=rim*pow(max(.0,.5+.5*cos(a*69.+sin(a*13.))),22.)*exp(-d*11.)*f*.94;
  if(v.z<0.)sky=mix(gate,sky+vec3(1.,.77,.32)*exp(-r*6.4),victory);
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
 }`})
 const shell=new T.Mesh(geometry,m);shell.renderOrder=-10;scene.add(shell)
 return (g,fall)=>{collapse.value=min(1,g.stage*.17);line.value=g.line==='wall'?0:g.line==='forge'?2:1;victory.value=fall}
}
function summits(scene){
 const b=new Batch(),rng=random(1550)
 for(let layer=0;layer<4;layer++){
  const n=132,depth=55+layer*37
  let last
  const hue=[0x414369,0x674d6f,0x916379,0xac747e][layer]
  const color=new T.Color(hue)
  for(let i=0;i<=n;i++){
   const x=depth*(i/n*5-2.5),z=-depth-rng()*6
   const s=.08+.078*layer
   const y=depth*(.06+s*(.43*sin(x*.114+layer)+.26*sin(x*.31)+.13*sin(x*.59)+rng()*.47)+min(.54,abs(x)/depth)*.22-.11)
   const column=[]
   for(let j=0;j<6;j++){
    const p=[x*(1+j*.027)+2*rng(),y-j*depth*.067*(j===5?2:1),z+depth*.04*j+rng()*3]
    column.push(p)
    if(last&&j>0){
     const base=color.clone().multiplyScalar((.45+rng()*.38)*(j===1?1.5:1))
     b.tile(last[j],p,column[j-1],last[j-1],base)
     if(j===1&&y>2){
      const a=last[0],c=column[0],e=column[1],h=.07+rng()*.49
      b.tile(a,c,[mix(c[0],e[0],h),mix(c[1],e[1],h),mix(c[2],e[2],h)+.14],a,0xd5b4b2)
     }
    }
   }
   last=column
  }
 }
 scene.add(b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}
function watchtower(b,l,x,y,z,q=1,rot=0,close=false){
 b.pivot(x,y,z,rot);l.pivot(x,y,z,rot)
 b.cub(0,-5*q,0,5.5*q,10*q,5.5*q,0x424961)
 for(const h of [0,.19,2.85]){
  b.cub(0,h*q,0,5.9*q,.16*q,5.9*q,h===.19?gold:steel)
 }
 b.cub(0,1.45*q,0,4.54*q,2.88*q,4.5*q,0x4c2533)
 for(const d of [-1,1])for(const e of [-1,1]){
  b.pole(2.43*q*d,.24*q,2.41*q*e,2.71*q,.18*q,red,.15*q,6)
  b.cub(2.44*q*d,2.53*q,2.42*q*e,1.06*q,.2*q,.92*q,gold)
 }
 for(const side of [-1,1]){
  for(let i=-2;i<=2;i++){
   l.cub(i*.795*q,1.63*q,side*2.263*q,.51*q,1.28*q,.05*q,0xffc577)
   l.cub(side*2.282*q,1.56*q,i*.795*q,.05*q,1.17*q,.44*q,0xff9351)
  }
  if(close)lantern(b,side*2.11*q,2.17*q,2.97*q,1.1)
 }
 roof(b,2.78*q,3.81*q,3.51*q,2.11*q,0x283654,close?.73:.28)
 if(close){
  b.cub(0,4.46*q,0,3.44*q,2.92*q,3.21*q,0x672e38)
  for(const side of [-1,1])for(const k of [-1,0,1])l.cub(k*.78*q,5.34*q,side*1.634*q,.48*q,.73*q,.07*q,0xffc577)
  roof(b,5.91*q,2.97*q,2.71*q,1.87*q,0x2c4563,.65)
 }
 b.pole(0,(close?7.6:4.8)*q,0,1.46*q,.096*q,gold,.015*q,6)
 b.pivot();l.pivot()
}
// Brickwork follows the masonry in world space so joins stay continuous across batches.
function masonry(){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 rPlace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrPlace=position;')
  shader.fragmentShader='varying vec3 rPlace;\n'+vapor+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 coord=vec2((rPlace.x+rPlace.z)*.88,rPlace.y*2.18);
   coord.x+=.5*mod(floor(coord.y),2.);
   vec2 interval=abs(fract(coord)-.5);
   float seam=max(interval.x,interval.y);
   float upper=.43+.64*smoothstep(-16.,6.,rPlace.y);
   float ao=.41+hash(floor(coord))*.23+.41*noise(coord*.23)+.23*noise(coord*4.);
   ao+=.15*smoothstep(.414,.48,seam);
   ao-=.59*smoothstep(.46,.5,seam);
   diffuseColor.rgb*=ao*upper;
  `)
 }
 return mat
}
function wall(scene){
 const b=new Batch(),m=new Batch(),l=new Batch(),r=random(550)
 for(const sign of [-1,1]){
  // Snaking masonry tracks the ridgeline into the cleft.
  const spine=t=>[sign*(18.6+sin(t*10.9)*8.9+sin(t*4.1)*10.1+27*t),2.8+sin(t*10.6)*3.72+t*27,-2.1-t*105]
  for(let j=0;j<66;j++){
   const [x,y,z]=spine(j/66),[X,Y,Z]=spine((j+1)/66)
   const angle=Math.atan2(X-x,Z-z),d=hypot(X-x,Z-z)+.31
   b.pivot((x+X)/2,(y+Y)/2,(z+Z)/2,angle)
   m.pivot((x+X)/2,(y+Y)/2,(z+Z)/2,angle)
   m.cub(0,-32,0,4.62,64,d,0x48526a)
   b.cub(0,-.89,0,4.84,.29,d,0x727482)
   if(j%4===2){
    m.cub(0,-20.35,0,5.17,38,.91,0x3f4963)
    b.cub(0,-1.28,0,5.24,.52,1.1,0x5a616e)
   }
   for(const i of [-1,1]){
    b.cub(i*2.25,0,0,.47,.67,d,0x939597)
    b.cub(i*2.25,.39,0,.52,.41,d*.49,0x50576a)
   }
   if(j%11===0)watchtower(b,l,x,y,z,1.02,angle)
  }
  for(let j=0;j<57;j++){
   const t=r()*.65,p=spine(t)
   const v=[p[0]+sign*(2.8+r()*4.9),p[1]-.23,p[2]]
   b.pivot(...v);b.pole(0,-1,0,3.4,.14,0x553935,.055,5)
   for(let i=0;i<3;i++)b.pole(0,i*.56,0,1.48,1.04-i*.21,0x25445e,.01,6)
  }
  b.pivot();m.pivot()
  watchtower(b,l,sign*18.73,0,-2.66,1.33,-sign*.06,true)
  for(let i=0;i<31;i++){
   const x=(.52+i)*.51*sign
   if(i%4===0){
    m.cub(x,.69,-5.58,1.05,.92,.81,0x5e6371)
    b.cub(x,.49,-5.58,1.15,.138,.86,0x303c50)
   }
   b.cub(x,.21,-5.58,.51,.51,.78,i%2?0x5b657a:0x4a556a)
   if(i%4===0)b.cub(x,1.17,-5.58,1.16,.123,.93,0x909298)
   if(i%4===0&&i%3!==0){
    b.cub(x,.846,-5.156,.351,.479,.038,0x201732)
    for(const s of [-1,1]){
     b.cub(x+s*.166,.846,-5.126,.013,.47,.018,gold)
     l.rod([x,.764,-5.118],[x+s*.119,.812,-5.118],.021,.011,0xffbc62,4)
    }
    l.pole(x,.806,-5.118,.233,.041,0xffdf8e,.001,4)
    l.pole(x,.656,-5.118,.154,.016,0xffcf7c,.019,4)
   }
  }
  for(let j=0;j<6;j++){
   const x=(j+.51)*2.58*sign
   b.cub(x,-.43,-5.16,2.56,.84,1.1,0x4a5167)
   m.cub(x,-.14,5.2,2.56,.66,.82,0x354360)
   b.cub(x,.18,5.2,2.56,.07,.82,0x49536a)
   for(const side of [-1,1])b.cub(x,.22,5.2+side*.34,2.53,.022,.021,gold)
   for(const side of [-1,1])b.cub(x+side*1.16,.228,5.2,.022,.012,.65,gold)
   b.cub(x,-6.82,5.22,2.46,12,.74,0x44465c)
  }
 }
 b.cub(0,-9,0,34,17.93,10.6,0x2b3549)
 scene.add(b.mesh(),m.mesh(masonry()),l.mesh(new T.MeshBasicMaterial({vertexColors:true})))
}
function guards(scene){
 const b=new Batch(),l=new Batch()
 for(const s of [-1,1]){
  for(const pos of [[3.4,-4.95],[10.55,-4.95],[14.73,-1.03],[14.7,2.5]]){
   const [x,z]=pos
   b.pivot(x*s,0,z,-s*.13);l.pivot(x*s,0,z,-s*.13)
   b.pole(0,.4,0,.75,.315,0x87232b,.19)
   b.pole(0,.82,0,.65,.23,obsidian,.34,8)
   for(const i of [-1,1]){
    b.pole(i*.156,0,0,.64,.088,steel,.11,6)
    b.ball(i*.33,1.29,0,.168,.14,.185,0x544d5a)
    b.rod([i*.34,1.32,0],[i*.43,.87,-.12],.121,.088,obsidian)
    b.rod([i*.44,.87,-.12],[i*.41,1.11,-.26],.092,.09,0x8c4645)
    b.cub(i*.13,.055,-.055,.177,.121,.31,obsidian)
    for(let j=0;j<3;j++)b.rod([i*.19,1.02+j*.14,.14],[i*.31,1.36,.11],.022,.019,gold)
   }
   b.pole(0,.794,0,.097,.297,gold,.294,8)
   b.ball(0,1.57,0,.18,.196,.184,0x573a37)
   b.ball(0,1.68,.02,.221,.196,.207,steel)
   b.pole(0,1.615,0,.042,.227,gold,.221,12)
   b.pole(0,1.8,0,.24,.066,gold,.028)
   b.rod([0,2,0],[.29,1.882,.11],.078,.026,red)
   b.rod([.36,.036,.05],[.59,2.53,-.74],.035,.026,0x462e39)
   l.rod([.59,2.53,-.74],[.631,2.96,-.882],.08,.001,0xa4edff)
  }
 }
 scene.add(b.mesh(),l.mesh(new T.MeshBasicMaterial({vertexColors:true})))
}
function stones(scene,t){
 const g=new T.PlaneGeometry(32,10.8),land={value:0}
 const mat=new T.ShaderMaterial({uniforms:{time:t,land},vertexShader:`varying vec3 v;void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  v=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,fragmentShader:`varying vec3 v;uniform float time,land;
 ${vapor}
 void main(){
  vec2 p=v.xz;
  vec2 uv=p*vec2(.59,1.12);
  uv.x+=.5*mod(floor(uv.y),2.);
  vec2 cell=floor(uv);
  float lum=hash(cell);
  float grain=fb(p*2.67)+.3*noise(p*46.);
  vec2 m=abs(fract(uv)-.5);
  float seam=max(m.x,m.y);
  float edge=1.-smoothstep(.482,.499,seam);
  float lip=smoothstep(.46,.49,seam);
  vec3 base=mix(vec3(.022,.032,.066),vec3(.134,.152,.21),lum*.39+grain*.62);
  float wet=pow(max(.01,grain),3.);
  base+=vec3(.29,.071,.065)*exp(-abs(p.x+grain*1.21-1.))*wet*.46*max(.0,1.-p.y*.09);
  base*=.3+.74*edge;
  base+=vec3(.14,.138,.135)*lip*edge;
  float f=abs(p.y);
  base+=vec3(.36,.192,.05)*smoothstep(4.69,4.72,f)*(1.-smoothstep(4.8,4.815,f));
  base+=vec3(.36,.224,.06)*smoothstep(4.89,4.91,f)*(1.-smoothstep(4.93,4.95,f));
  float a=atan(p.x,p.y),r=length(p);
  float arc=abs(r-3.45);
  float blossom=smoothstep(.875,1.,cos(a*34.))*step(3.12,r)*step(r,3.34);
  base+=vec3(.27,.157,.052)*(blossom+exp(-arc*51.)+exp(-abs(arc-.18)*85.));
  float rim=smoothstep(4.11,5.01,f);
  float shade=smoothstep(.27,.72,sin(p.x*3.065));
  base*=1.-rim*(.43+.19*shade);
  base*=1.-smoothstep(11.,16.,abs(p.x))*.47;
  if(land==1.){
   base*=vec3(.61,1.18,1.56);
   base+=vec3(.07,.5,.67)*max(0.,1.-5.2*arc)*(.54+.41*sin(a*6.+time*2.1));
   base+=vec3(.07,.46,.58)*exp(-18.*abs(f-4.27))*(.54+.41*sin(p.x*2.+time));
  }else if(land==2.){
   float heat=.71+.32*sin(time*2.2+grain*12.);
   base*=vec3(1.05,.52,.31);
   base+=vec3(.53,.064,.003)*heat*(smoothstep(.46,.5,seam)+.43*rim);
   base+=vec3(.91,.147,.01)*heat*exp(-12.*arc);
  }
  gl_FragColor=vec4(base,1.);
  #include <colorspace_fragment>
 }`})
 const m=new T.Mesh(g,mat)
 m.rotation.x=-PI/2;scene.add(m)
 return land
}
function silks(scene,t){
 const cloth=paint(256,400,c=>{
  c.fillStyle='#ac2426';c.fillRect(0,0,256,400)
  c.lineWidth=4;c.strokeStyle='#fab458';c.strokeRect(9,9,238,380)
  c.lineWidth=2;c.strokeRect(17,16,222,368)
  c.beginPath();c.arc(127,189,100,0,TAU);c.stroke()
  c.fillStyle='#ffe4ad';c.font='700 164px "Kaiti SC","Songti SC",serif';c.textAlign='center';c.fillText('剑',126,242)
  c.fillRect(126,30,4,39);c.fillRect(126,312,4,39)
 });cloth.anisotropy=4
 const flags=[]
 const b=new Batch()
 for(const d of [-1,1])for(const j of [0,1]){
  const x=d*(12.38+j*3.31),z=j?2.83:-5.41
  b.pole(x,0,z,5.35,.067,obsidian,.043)
  b.pole(x,5.28,z,.56,.143,gold,.001,6)
  const clothMesh=new T.Mesh(new T.PlaneGeometry(1.47,2.34,10,14),new T.MeshLambertMaterial({map:cloth,side:T.DoubleSide}))
  clothMesh.position.set(x+d*.805,3.99,z)
  scene.add(clothMesh)
  flags.push([clothMesh,d,j])
 }
 scene.add(b.mesh())
 return ()=>{
  for(const [m,d,k] of flags){
   const pos=m.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    const u=(i%11)/10,v=floor(i/11)/14,tick=t.value*4.1-4.3*u*d+k
    const f=d===1?u:1-u
    pos.setZ(i,f*(.48*sin(tick+v*.97)+.11*sin(tick*2.37+v*4.2)))
    pos.setY(i,1.17-2.34*v+f*(.16*sin(tick)-.14))
   }
   pos.needsUpdate=true;m.geometry.computeVertexNormals()
  }
 }
}
// The two sanctuaries can take the field mid-battle, without replacing the scene.
function citadel(scene,t){
 const armory=new T.Group(),foundry=new T.Group()
 scene.add(armory,foundry)
 const sculpt=new Batch(),shine=new Batch(),swords=[]
 const fire=new T.ShaderMaterial({
  uniforms:{time:t},side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){
   v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 v;uniform float time;
   ${vapor}
   void main(){
    vec2 p=vec2((v.x-.5)*3.45,v.y*3.23);
    float a=fb(p*2.1+vec2(.04*time,-3.6*time));
    p.x+=sin(v.y*7.3+time*2.3)*v.y*.61;
    p.x+=a*.53-.25;
    float shape=1.-abs(p.x)*.74-v.y*1.23;
    float heat=shape+a*.67-.28;
    float flicker=smoothstep(-.08,.13,heat);
    vec3 c=mix(vec3(1.,.021,.0),vec3(1.,.42,.024),smoothstep(.17,.7,heat));
    c+=vec3(1.,.74,.22)*smoothstep(.64,.97,heat);
    float blur=exp(-1.44*dot(p,p))+.18*exp(-1.1*abs(p.x))*(1.-v.y);
    gl_FragColor=vec4(c,flicker+blur);
   }`
 })
 for(const d of [-1,1]){
  const x=9.11*d,z=-9.45
  // Bronze lotus braziers, with six claw-shaped supports.
  sculpt.pole(x,-13,z,13,1.1,0x40354c,1.04,10)
  sculpt.pole(x,-.45,z,.73,1.27,gold,1.38,10)
  sculpt.pole(x,.28,z,.82,.95,0x742e34,.71,10)
  sculpt.pole(x,1.09,z,1.03,.74,0x5c3636,1.67,12)
  for(let j=0;j<6;j++){
   const a=TAU*j/6,at=(r,y)=>[x+r*sin(a),y,z+r*cos(a)]
   sculpt.rod(at(.79,1.07),at(1.75,2.13),.14,.094,gold)
   sculpt.rod(at(1.75,2.13),at(1.96,2.8),.124,.003,0xe98c44)
   shine.rod(at(.95,1.33),at(1.57,1.92),.032,.021,0xff8437,6)
  }
  sculpt.pole(x,1.91,z,.23,1.69,gold,1.74,12)
  shine.pole(x,2.09,z,.11,1.61,0xff9126,1.6,12)
  const flame=new T.Mesh(new T.PlaneGeometry(5.43,6.77),fire)
  flame.position.set(x,5.53,z)
  foundry.add(flame)
  const lamp=new T.PointLight(0xff480a,33,10,1.8)
  lamp.position.set(x,3.04,z+1.58)
  foundry.add(lamp)
  // Blue-tinted guardian blades flanking the last approach.
  for(let j=0;j<3;j++){
   const b=new Batch()
   for(const s of [-1,1]){
    b.tile([0,-.21,0],[s*.49,.92,0],[0,1.45,.23],[0,1.45,.23],s>0?0xd3fbff:0x68accb)
    b.tile([0,1.45,.23],[s*.49,.92,0],[s*.53,6.13,0],[0,6.35,.23],s>0?0x3392b9:0x173c68)
    b.rod([s*.49,.92,.01],[s*.53,6.15,.01],.025,.063,0x9afcff,5)
    b.rod([s*.49,.92,0],[0,-.21,0],.029,.014,0xcaf6ff,5)
    b.rod([0,6.15,.24],[s*1.59,5.76,.23],.21,.054,gold)
    b.rod([s*1.59,5.76,.23],[s*1.03,6.25,.17],.069,.02,0xffe8a1)
    b.rod([s*.54,6.29,.1],[0,5.36,.29],.071,.018,0xe3a254)
   }
   b.rod([0,1.36,.243],[0,5.38,.243],.047,.059,0x88f7ff,6)
   b.pole(0,6.25,0,1.48,.16,0x346f8b,.13,8)
   for(let j=0;j<5;j++)b.pole(0,6.44+j*.27,0,.049,.178,gold,.183,6)
   b.ball(0,7.85,0,.25,.34,.25,gold,9)
   b.ball(0,6.24,.33,.193,.28,.21,0xfff1aa,9)
   const sword=b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
   sword.position.set(x+d*(j*1.65-.52),.61,z-j*.65)
   sword.rotation.z=-d*(.14+.126*j)
   sword.scale.setScalar(j===0?1.13:j===1?.88:.67)
   armory.add(sword);swords.push(sword)
  }
 }
 foundry.add(sculpt.mesh(),shine.mesh(new T.MeshBasicMaterial({vertexColors:true})))
 return line=>{
  foundry.visible=line==='forge'
  armory.visible=line==='sword'
  if(armory.visible)for(let i=0;i<swords.length;i++)swords[i].position.y=.84+.39*sin(t.value*1.72+i)
 }
}
export function landscape(scene,t){
 const skyTick=sky(scene,t),flags=silks(scene,t)
 summits(scene);wall(scene);guards(scene);const ground=stones(scene,t),citadelTick=citadel(scene,t)
 scene.fog=new T.FogExp2(0xa5677b,.0091)
 const sun=new T.DirectionalLight(0xffd5aa,2.27);sun.position.set(-5,9,6)
 const back=new T.DirectionalLight(0x97f2ff,3.21);back.position.set(5,4,-7)
 scene.add(sun,back,new T.HemisphereLight(0xffe0d3,0xc799bc,1.24))
 const rng=random(1701),vertices=[]
 for(let i=0;i<692;i++)vertices.push(rng()*56-28,rng()*32-4,rng()*53-42)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 const embers=new T.Points(geo,new T.ShaderMaterial({
  uniforms:{time:t},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying float u;uniform float time;void main(){
   vec3 p=position;
   u=fract(abs(p.z)*35.1);
   p.y=mod(p.y+time*(.41+u*1.57)+4.,32.)-4.;
   p.x+=sin(p.y*.5+time+u)*1.37;
   vec4 e=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*e;
   gl_PointSize=clamp((5.+u*52.)/max(1.,-e.z),1.,9.);
  }`,
  fragmentShader:`varying float u;void main(){vec2 d=gl_PointCoord-.5;
  gl_FragColor=vec4(1.,.31+.48*u,.19,(1.-smoothstep(.05,.49,length(d)))*.73);
  }`}))
 embers.frustumCulled=false;scene.add(embers)
 return (g,fall)=>{
  skyTick(g,fall);flags();citadelTick(g.line);back.color.setHex(g.line==='forge'?0xff9e33:0x97f2ff)
  ground.value=g.line==='wall'?0:g.line==='sword'?1:2
 }
}
