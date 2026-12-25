import * as T from 'three'
import {random,TAU,clamp} from './atlas.js'
import {Batch,roof,lantern} from './craft.js'
import {paint} from './sword-garden.js'

const {sin,cos,PI,abs,min,max}=Math
const sides=[-1,1]
const palette={
 // haze, wall accent, roof glaze, foliage, ground, water
 snow:[0x779ab5,0x9ddffd,0x94bed1,0xd7f2ff,0x70899e,0x1a4e6a],
 maple:[0xbf7068,0xffd576,0x335272,0xff4818,0x755955,0x844453],
 fire:[0xa84944,0xff6927,0x48274e,0xf6711a,0x563442,0x630a0a],
 sea:[0x4778a5,0x6de2ff,0x2960a1,0x41aac3,0x44617a,0x076481],
 jade:[0x4d999e,0xa2ffcf,0x216764,0x33ad7c,0x496d73,0x127781],
 night:[0x524475,0xc090fc,0x342857,0xb786cf,0x444366,0x302360]
}
export const turbulence=`
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fb(vec2 p){
 mat2 m=mat2(1.46,-1.49,1.49,1.46);
 float s=.53*grain(p);p=m*p+1.11;s+=.27*grain(p);
 p=m*p+13.32;s+=.133*grain(p);
 return s+.067*grain(m*p+1.);
}
`
const vp=`varying vec3 v;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 v=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
}`
function plaza(scene,clock,theme,taint){
 const [,tint,,,paver]=palette[theme]
 const frost=theme==='snow',ember=theme==='fire'
 const mat=new T.ShaderMaterial({uniforms:{time:clock,taint,tint:{value:new T.Color(tint)},base:{value:new T.Color(paver)}},
  vertexShader:vp,fragmentShader:`
 varying vec3 v;
 uniform float time,taint;
 uniform vec3 base,tint;
 ${turbulence}
 float line(float p,float r){return 1.-smoothstep(r*.55,r*1.2+fwidth(p)*.63,abs(p));}
 void main(){
   vec2 p=v.xz;
   vec2 u=p*vec2(.55,.86);u.x+=mod(floor(u.y),2.)*.5;
   float shade=hash(floor(u));
   vec2 cell=abs(fract(u)-.5);
   float seam=max(cell.x,cell.y);
   float n=fb(p*.56+5.7);
   float marble=fb(vec2(p.x*6.6,p.y*12.4)+2.6*n);
   float speck=hash(floor(p*51.));
   float edge=smoothstep(.45,.495,seam);
   float crack=smoothstep(.477,.498,seam);
   vec3 col=base*(.12+.27*shade+.56*n+.38*marble+speck*.073+.36*edge);
   col*=1.-crack*.79;
   float rim=abs(p.x);
   float a=atan(p.x,p.y),d=length(p);
   float arc=line(d-6.69,.046)+line(d-6.87,.03)+line(d-5.71,.032);
   vec2 petal=d*vec2(cos(mod(a+.26179939,.52359878)-.26179939),sin(mod(a+.26179939,.52359878)-.26179939));
   arc+=line(abs(petal.y)+abs(petal.x-4.49)*.55-.678,.051);
   arc+=line(d-2.64,.061)+line(d-2.45,.024);
   arc+=line(sin(a*72.),.27)*step(5.91,d)*step(d,6.19+.37*step(.97,cos(a*18.)));
   arc+=line(abs(rim-10.8)-.18,.04)+line(10.39-rim,.028);
   float bands=smoothstep(10.43,10.51,rim)*(1.-smoothstep(10.97,11.,rim));
   arc+=bands*line(abs(fract(p.y)-.5)+abs(rim-10.78)-.165,.029);
   arc*=1.-smoothstep(10.6,12.,abs(p.y));
   col=mix(col,vec3(.72,.415,.131),clamp(arc*(.26+.5*n),0.,1.));
   col*=1.-.64*smoothstep(8.,13.,rim);
   col*=1.-.45*smoothstep(10.7,13.,p.y);
   float wet=pow(clamp(.8*n+.78*marble-.27,0.,1.),3.);
   vec3 flame=vec3(1.,.138,.035);
   col+=flame*wet*(.2+smoothstep(-8.,9.,-p.y))*exp(-.38*abs(p.x+2.*n-1.));
   col+=mix(flame,tint,.33)*wet*.67*smoothstep(7.,11.,rim);
   col+=tint*.11*wet;
   ${frost?`float snow=smoothstep(.52,.86,n+.14*marble+.29*smoothstep(7.,12.,rim));
   col=mix(col,vec3(.65,.81,.98),.66*snow);`:ember?`col+=flame*edge*.45*smoothstep(.45,.8,n+marble*.23);`:''}
   float fade=taint*1.54-.25-(p.y+12.)/24.+(n-.5)*.68;
   float stain=smoothstep(-.08,.05,fade);
   col=mix(col,vec3(.056,.003,.069)+vec3(.59,.005,.095)*pow(marble,4.),stain);
   col+=vec3(.68,.026,.19)*exp(-38.*abs(fade))*(.64+.32*sin(time*2.7+21.*marble));
   float w=abs(p.y-11.);
   float gleam=sin(p.x*3.-time*2.5)*.5+.5;
   col+=vec3(.93,.52,.13)*(exp(-w*6.)*.39+line(w,.067)+.52*line(w-.23,.025)+gleam*.21*exp(-w*1.2));
   col+=tint*exp(-w*1.4)*pow(gleam,9.)*.31;
   float kick=exp(-abs(rim-12.17)*.98)*pow(.52+.48*cos((p.y+10.66)*.8976),8.);
   col+=vec3(1.,.32,.06)*kick*.42;
   col+=vec3(.43,.018,.012)*smoothstep(7.7,13.,-p.y)*(.44+.31*sin(p.x*.5+time*.94))*wet*2.3;
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`})
 const floor=new T.Mesh(new T.PlaneGeometry(26,26),mat)
 floor.rotation.x=-PI/2;scene.add(floor)
}
function skyGate(scene,clock,theme,taint,rift){
 const [haze,,,,,water]=palette[theme]
 const gradient=new T.ShaderMaterial({uniforms:{time:clock,taint,haze:{value:new T.Color(haze)},water:{value:new T.Color(water)}},
  vertexShader:vp,fragmentShader:`
  uniform vec3 haze,water;
  uniform float time,taint;
  varying vec3 v;
  ${turbulence}
  void main(){
   vec2 p=v.xz;
   float depth=smoothstep(18.,88.,-p.y);
   float r=length(p-vec2(0.,-30.));
   float n=fb(vec2(p.x*.29,p.y*1.34)+vec2(.27,.62)*time);
   float n2=grain(p*vec2(1.8,6.)+n*1.33);
   float foam=smoothstep(.51,.73,n+.123*n2);
   float surf=exp(-2.*abs(abs(p.x)-17.+n));
   vec3 glow=vec3(1.,.21,.06);
   vec3 col=water*(.45+.56*n)+haze*(.46*foam+.21*n2+.11);
   col+=vec3(.42,.58,.66)*surf*foam;
   ${theme==='fire'?'col=mix(col,glow*1.6,foam*.86);':''}
   col=mix(col,haze*1.1,depth);
   float horizon=smoothstep(48.,123.,-p.y);
   float cloud=fb(vec2(p.x*.046+time*.03,p.y*.083));
   col=mix(col,vec3(.024,.019,.082)+haze*(.14+.37*cloud),horizon);
   col+=vec3(.59,.36,.21)*exp(-.055*abs(p.y+57.))*(.41+cloud);
   col+=glow*exp(-abs(p.y+18.)*.08)*pow(n2,5.);
   col=mix(col,vec3(.39,.029,.16),taint*.45);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`})
 scene.background=new T.Color(haze)
 const sea=new T.Mesh(new T.PlaneGeometry(400,310),gradient)
 sea.rotation.x=-PI/2;sea.position.set(0,-3.6,-95);scene.add(sea)
 // The portal has an elliptical event horizon, spinning runes and inward
 // spirals of plasma. The crowd actually marches out of its lower lip.
 const breach=new T.ShaderMaterial({uniforms:{time:clock,rift},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float time,rift;
  ${turbulence}
  void main(){
   vec2 p=v;
   float r=length(p),a=atan(p.y,p.x);
   float q=fb(p*4.7+vec2(-1.,1.)*time*.42);
   float m=fb(vec2(.7*time+5.*r,sin(a*9.+time*1.45)+6.*q));
   float edge=r-.587-.11*q+.046*m;
   float rays=pow(.5+.5*cos(a*59.-time*.68+.89*sin(a*19.+time)),4.);
   float spark=exp(-abs(edge)*(11.+39.*m));
   vec3 heart=vec3(1.15,.071,.014);
   vec3 col=vec3(.013,.003,.03)+vec3(.65,.016,.081)*pow(.32*q+.72*m,3.);
   col+=vec3(1.,.148,.03)*spark*(.62+m*2.)+vec3(2.9,1.2,.62)*pow(spark,5.);
   col+=heart*exp(-abs(edge)*7.)*(rays+.26)*q;
   col+=heart*exp(-abs(r-.768)*293.)*.81;
   col+=vec3(1.,.53,.14)*smoothstep(.956,.99,cos(a*72.+time*.83))*step(.755,r)*step(r,.805);
   col+=heart*exp(-abs(r-.824)*311.)*.78;
   float a2=(1.-smoothstep(.63,.92,r))*smoothstep(-1.,-.55,p.y)*rift;
   gl_FragColor=vec4(col,a2);
   #include <colorspace_fragment>
  }`})
 const shield=new T.Mesh(new T.PlaneGeometry(47,27),breach)
 shield.position.set(0,-3.97,-34);shield.rotation.x=-.23;shield.renderOrder=-5;scene.add(shield)
 const b=new Batch(),rng=random(793)
 // Orcish obsidian causeway
 const dark=0x30162d
 let last
 for(let j=0;j<24;j++){
  const y=j*(.024-.0065*j),z=-12.97-j,w=13+j*.53
  const row=Array.from({length:33},(_,i)=>[-w+w*i/16,y+rng()*.15-.1,z+rng()*.07])
  if(j){
   for(let i=0;i<32;i++)b.tile(last[i],last[i+1],row[i+1],row[i],i%2?0x471d2e:dark,undefined,.63+.55*rng())
  }
  last=row
 }
 for(const d of sides){
  for(let i=0;i<61;i++){
   const h=rng()**2*7+1.5,j=rng()*23,x=d*(13.68+j*.43+rng()*3.2)
   const pt=[x,0,-13-j],tip=[x+d*(rng()-.66)*h*.57,h+j*.083,pt[2]-h*.42]
   b.rod(pt,tip,.3+rng()*1.43,.001,rng()>.6?midnight:dark,5)
   if(i%3===0)b.rod([x-d*.83,0,-13-j],tip,.098,.005,0xfd3c1c,3)
  }
 }
 scene.add(b.mesh())
}
const midnight=0x151b33,wood=0x832926,gold=0xd4a258
function beacon(b,l,x,z,h,r,theme){
 const [,tint,glaze]=palette[theme]
 b.pivot(x,h,z,.05*x);l.pivot(x,h,z,.05*x)
 b.cub(0,-4.19,0,r*1.63,8.55,r*1.53,0x36354c)
 b.cub(0,.147,0,r*1.76,.231,r*1.7,gold)
 b.cub(0,1.58,0,1.12*r,2.74,1.12*r,wood)
 for(const d of sides)for(const s of sides){
  b.pole(r*.646*d,.24,r*.646*s,2.53,.162,wood,.14)
  b.cub(r*.646*d,2.69,r*.646*s,.91,.27,.81,gold)
  lantern(b,.8*r*d,2.31,.8*r*s,.88)
 }
 for(const d of sides){
  for(let i=-3;i<=3;i++){
   const u=i*r*.144
   l.cub(.566*r*d,1.69,u,.057,1.47,r*.095,0xffa666)
   l.cub(u,1.69,.566*r*d,r*.095,1.47,.057,0xffd683)
  }
 }
 roof(b,2.76,r,r,1.91,glaze,.47)
 b.cub(0,4.11,0,.75*r,2.38,.75*r,wood)
 for(const d of sides)for(let i=-2;i<=2;i++){
  l.cub(i*r*.126,4.61,d*.379*r,r*.089,.68,.059,tint)
 }
 roof(b,5.13,r*.77,r*.77,1.72,glaze,.43)
 b.pole(0,6.79,0,1.22,.116,gold,.019)
 b.pivot();l.pivot()
}
function scenery(scene,theme,site,clock,lite){
 const [haze,tint,glaze,leaf]=palette[theme]
 const rock=new Batch(),l=new Batch(),b=new Batch(),rng=random(6842+site.i*129||985)
 const tex=paint(200,350,c=>{
  c.fillStyle='#17324a';c.fillRect(0,0,200,350)
  c.lineWidth=6;c.strokeStyle='#edbc6a';c.strokeRect(8,7,184,336)
  c.strokeStyle=site.color||'#72e4ee';c.lineWidth=2;c.strokeRect(18,18,164,314)
  c.beginPath();c.arc(100,157,73,0,TAU);c.stroke()
  c.fillStyle='#fff4ca';c.textAlign='center';c.font='700 112px "Kaiti SC","STSong",serif'
  c.fillText((site.unit||site.name)[0],100,199)
  for(const y of [49,263])c.fillRect(94,y,12,27)
 })
 const glow=paint(93,93,c=>{
  const m=c.createRadialGradient(46.5,46.5,.001,46.5,46.5,46)
  m.addColorStop(0,'#fffcda');m.addColorStop(.21,'#ffb24b9a');m.addColorStop(.57,'#ff51242e');m.addColorStop(1,'#ff3f1300')
  c.fillStyle=m;c.fillRect(0,0,93,93)
 })
 const auras=new Batch()
 const flare=(x,y,z,s,k=0xffd468)=>{
  auras.tile([x-s,y-s*.81,z+s*.68],[x+s,y-s*.81,z+s*.68],[x+s,y+s*.81,z-s*.68],[x-s,y+s*.81,z-s*.68],k)
 }
 const banners=[]
 b.cub(0,-3.2,0,26.38,6.35,26,0x304254)
 // Terrace and dragon rails below the line the garrison must keep.
 for(let j=0;j<21;j++){
  const y=-.103-j*.157,z=13.28+j*.467,r=12.96-j*.24
  b.cub(0,y-.11,z,r*2,.227,.475,0x273552)
  b.cub(0,y-.018,z+.201,r*2,.029,.058,0x708085)
  b.cub(0,y+.006,z,2.62,.021,.464,0x7d2936)
  for(const d of sides)b.cub(d*1.18,y+.023,z,.047,.019,.47,gold)
 }
 for(let j=0;j<13;j++){
  const x=-12+j*2
  b.cub(x,-1.97,13.1,1.955,3.64,.42,0x26394c)
  if(Math.abs(x)<6)continue
  b.cub(x,.14,13.18,1.99,.257,.46,0x4d5b6f)
  b.cub(x,.36,13.18,1.31,.287,.41,midnight)
  b.cub(x,.518,13.18,1.37,.039,.48,gold)
 }
 for(const d of sides){
  for(let j=0;j<3;j++){
   const x=(4.91+j*.21)*d,z=13.21+j*3.3,y=-1.12*j
   b.pole(x,y,z,.92,.241,midnight,.213,8)
   b.pole(x,y+.92,z,.114,.29,gold,.268,8)
   b.pole(x,y+1.03,z,.31,.26,0xb54a26,.04,8)
   b.ball(x,y+1.33,z,.088,.111,.088,gold,6,5)
   if(j!==2){
    for(const h of [.38,.87])b.rod([x,y+h,z],[x+d*.21,y+h-1.12,z+3.3],.068,.068,0x83252d,6)
   }
  }
 }
 for(const d of sides){
  for(let i=0;i<4;i++){
   const z=-10.66+i*7
   if(i===0||i===3){
    const pole=d*12.81
    b.pole(pole,0,z,4.56,.067,midnight,.045)
    b.pole(pole,4.55,z,.62,.122,gold,.001,6)
    const cloth=new T.Mesh(new T.PlaneGeometry(1.24,2.21,9,10),new T.MeshLambertMaterial({side:T.DoubleSide,map:tex}))
    cloth.position.set(d*13.46,3.41,z);scene.add(cloth)
    banners.push([cloth,d,i])
   }
   b.cub(13.33*d,.08,z-.22,.91,.264,7.03,0x3c455a)
   b.cub(13.05*d,.218,z-.22,.046,.036,7.03,gold)
   for(const x of [13.42]){
    b.cub(x*d,.355,z,.82,.353,.85,midnight)
    b.pole(x*d,.51,z,1.12,.232,wood,.164,6)
    b.pole(x*d,1.57,z,.46,.228,gold,.51,9)
    l.ball(x*d,2.08,z,.43,.59,.43,0xffa856)
    flare(x*d,2.19,z+.38,1.87)
    for(const i of sides)for(const j of sides)b.pole(x*d+i*.289,2,z+j*.283,.384,.041,midnight,.034,5)
    b.pole(x*d,2.36,z,.31,.56,midnight,.071,6)
   }
  }
  for(let i=0;i<47;i++){
   const y=-2.18+rng()*1.986,s=rng()*2.32+.71
   rock.rod([(14+rng()*1.82)*d,-5,rng()*26-13],[d*(14.46+rng()*.47),y,i*.57-13],s,.45*s,0x395068,5)
  }
  for(const [x,z,h,r] of [[17.51,-8.6,-.62,3.33],[22.42,4.04,-1.23,3.09],[32,-19.33,-.71,4.6],[38,-39,1.3,5.3]]){
   beacon(b,l,d*x,z,h,r,theme)
   b.pole(x*d,-7,z,7+h,1.78*r,0x334059,r*1.28,8)
   for(const v of sides)flare(d*x+r*.47*v,h+1.71,z+r*.776,1.75)
  }
  for(let i=0;i<(lite?27:51);i++){
   const x=d*(16+rng()*27),z=-39+rng()*53,h=-2+rng()*6
   if(abs(x)<21&&abs(z+8.6)<4)continue
   rock.pole(x,-5,z,h+5.06,2.43+rng()*1.12,0x2d4050,1.38+rng()*.51,6)
   if(abs(x)>23&&i%4===0){
    rock.pole(x,-10,z,h+17,3.9+rng()*4,0x36516d,.64,5)
   }
   const pine=theme==='snow'||theme==='jade',r=.57+rng()*.53
   b.pole(x,h-.4,z,4.92,.211,0x382432,.084,5)
   if(pine){
    for(let j=0;j<12;j+=lite?2:1){
     const a=j*2.39
     const resp=(2.58-j*.147)*r
     const X=x+resp*.49*sin(a),Z=z+resp*.49*cos(a),Y=h+j*.332+.84
     b.rod([x,Y-.35,z],[X,Y,Z],.122,.063,0x2c2932,4)
     const slope=.46+resp*.18
     b.pole(X,Y-.32,Z,slope,resp*.74,0x194051,.041,6)
     b.pole(X,Y-.14,Z,slope,resp*.71,leaf,.003,7)
    }
   }else{
    for(let j=0;j<4;j++){
     const v=x+cos(j*2.32)*1.14,u=z+sin(j*2.32)*1.14
     b.rod([x,h,z],[v,h+2.27,u],.155,.06,0x433134,4)
     b.ball(v,h+1.56+j*.371,u,1.61*r,.88*r,1.32*r,j%3?leaf:tint,7,3)
     for(let n=0;n<(lite?1:4);n++){
      const a=n*1.57+j
      b.ball(v+sin(a)*1.04*r,h+1.67+j*.406+.29*cos(a*3),u+cos(a)*1.08*r,r*.91,r*.541,r*.93,n%3?leaf:tint,5,3)
     }
    }
   }
  }
 }
 const accents=auras.mesh(new T.MeshBasicMaterial({map:glow,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending}))
 accents.renderOrder=5;scene.add(accents)
 scene.add(b.mesh(),rock.mesh(),l.mesh(new T.MeshBasicMaterial({vertexColors:true})))
 const key=new T.DirectionalLight(0xffd6aa,2.03);key.position.set(-6,8,6)
 const rim=new T.DirectionalLight(0xff6633,2.65);rim.position.set(5,3,-11)
 const fill=new T.HemisphereLight(0xcddfff,0xae6b7a,1.16)
 scene.add(key,rim,fill)
 scene.fog=new T.FogExp2(haze,.014)
 return ()=>{
  const t=clock.value
  for(const [obj,d,i] of banners){
   const p=obj.geometry.attributes.position
   for(let j=0;j<p.count;j++){
    const a=(j%10)/9,u=d===1?a:1-a,v=Math.floor(j/10)/10
    p.setZ(j,u*.37*sin(4*t-5*u+i+v*.84))
    p.setY(j,1.105-v*2.21-u*.127+.081*u*sin(3*t-v*2+i))
   }
   p.needsUpdate=true
   obj.geometry.computeVertexNormals()
  }
 }
}
export function setting(scene,clock,site,lite){
 const theme=palette[site.theme]?site.theme:'jade',taint={value:0},rift={value:1}
 plaza(scene,clock,theme,taint);skyGate(scene,clock,theme,taint,rift)
 const wave=scenery(scene,theme,site,clock,lite),turn=relics(scene,clock,site,theme,lite)
 return g=>{
  taint.value=clamp(g.taint||0)
  rift.value=g.result==='saved'?0:1
  wave();turn()
 }
}

// The islands share a defensible plaza. Their beacons and sacred objects
// frame it outside the playable width so melee sight lines stay open.
function relics(scene,clock,site,theme,lite){
 const [,accent]=palette[theme]
 const work=new Batch(),lamps=new Batch()
 const rng=random(113)
 const rings=[]
 const warm=0xffba52
 for(const d of sides){
  const x=d*15.16,z=-1.92
  const place=(b,h=0)=>b.pivot(x,h,z,-d*.29)
  place(work);place(lamps)
  work.pole(0,-4,0,4.4,2.09,0x293342,1.18,8)
  for(const [h,r,k] of [[.34,1.25,gold],[.52,1.13,midnight],[.82,.97,gold]]){
   work.pole(0,h,0,.23,r,k,r*.88,8)
  }
  if(site.id==='sword'||site.id==='ski'){
   for(let j=-1;j<=1;j++){
    const blade=new Batch(),gem=new Batch()
    const dark=site.id==='ski'?0x477eac:0x226090
    for(const p of sides){
     blade.tile([0,0,.04],[p*.31,.67,0],[p*.41,4.45,0],[0,4.56,.238],p===d?dark:0x98e6ff)
     blade.rod([p*.31,.67,0],[p*.41,4.45,0],.03,.047,0xeefaff,4)
     blade.rod([0,4.47,0],[p*.97,4.28,0],.116,.061,gold,5)
     blade.rod([p*.97,4.28,0],[p*1.28,4.76,0],.063,.002,gold,5)
    }
    blade.pole(0,4.51,0,1.15,.081,midnight,.084,6)
    for(let i=0;i<6;i++)blade.pole(0,4.57+i*.19,0,.046,.088,warm,.096,6)
    blade.ball(0,5.74,0,.13,.21,.14,gold,7,5)
    gem.rod([0,.98,.101],[0,4.52,.242],.021,.064,0x7afaff,4)
    gem.ball(0,4.54,.21,.162,.153,.081,0xffd15f,8,5)
    for(const m of [blade.mesh(),gem.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))]){
     m.position.set(x+j*.58,.93,z-j*.48)
     m.rotation.z=-j*.31;m.scale.setScalar(j===0?1.24:.84);scene.add(m)
    }
   }
  }else if(site.id==='forge'){
   work.pole(0,1,0,1.69,.61,0x722638,.46)
   for(let i=0;i<5;i++)work.pole(0,1.22+i*.26,0,.069,.657,gold,.623,8)
   work.pole(0,2.53,0,1.06,.67,midnight,1.65,8)
   work.pole(0,3.56,0,.25,1.66,gold,1.72,8)
   lamps.pole(0,3.82,0,.28,1.46,0xff550a,1.24,10)
   for(let j=0;j<8;j++){
    const a=j*TAU/8,f=(r,h)=>[sin(a)*r,h,cos(a)*r]
    work.rod(f(.69,2.54),f(1.68,3.62),.12,.165,gold,5)
    work.rod(f(1.68,3.62),f(1.87,4.34),.163,.003,warm,6)
   }
   const fire=new T.Mesh(new T.PlaneGeometry(5.7,7.41),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    uniforms:{time:clock,seed:{value:d*23}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float time,seed;
    ${turbulence}
    void main(){
      vec2 p=vec2(v.x-.5,v.y-.19);
      float a=fb(p*vec2(13.,3.8)+vec2(seed,-2.97*time));
      float x=p.x+.08*sin(p.y*7.-time*3.+seed)*p.y;
      float core=max(0.,1.-abs(x)*3.6-p.y*1.37+(a-.5)*1.5);
      float halo=exp(-12.*abs(x)-5.*abs(p.y));
      float alpha=smoothstep(-.13,.08,p.y)*(smoothstep(.12,.52,core)+halo);
      gl_FragColor=vec4(mix(vec3(1.,.072,.002),vec3(1.,.78,.27),smoothstep(.25,.82,core)),alpha*(1.-smoothstep(.59,.81,p.y)));
      #include <colorspace_fragment>
    }`}))
   fire.position.set(x,6.461,z);scene.add(fire)
  }else if(site.id==='south'||site.id==='east'||site.id==='horse'){
   // Lacquered masts, battalion colours, gold-flecked embroidered sails.
   for(const j of sides){
    const X=x+d*.36*j,Z=z+j*1.12
    work.pivot(X,.89,Z)
    work.pole(0,0,0,5.84,.102,wood,.058,7)
    work.pole(0,5.77,0,.76,.145,warm,.002,6)
    for(let k=0;k<3;k++){
     const c=site.id==='horse'?0x992c28:site.id==='east'?0x106197:0xbd4331
     const a=k*.84+2.9
     work.tile([d*.06,a,0],[d*1.72,a-.33,.25],[d*2.27,a+.47,.34],[d*.06,a+.84,0],c)
     work.rod([d*.07,a,0],[d*1.72,a-.33,.25],.021,.029,gold,5)
     work.rod([d*.07,a+.83,0],[d*2.27,a+.47,.34],.027,.031,gold,5)
    }
   }
  }else{
   for(let j=0;j<3;j++){
    const b=new Batch()
    b.band(0,0,0,2.43-j*.43,.058,j%2?accent:warm,64)
    for(let k=0;k<32;k++){
     const a=k*TAU/32,r=2.43-j*.43
     b.rod([r*sin(a),0,r*cos(a)],[(r+.17)*sin(a),0,(r+.17)*cos(a)],.024,.011,warm,4)
    }
    const m=b.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));scene.add(m)
    m.position.set(x,4.21,z);rings.push({m,j,d})
   }
   lamps.ball(0,4.21,0,.47,.47,.47,accent,18,9)
   work.pole(0,1,0,1.29,.36,midnight,.14)
   work.pole(0,2.17,0,.33,.21,gold,.86)
  }
 }
 scene.add(work.mesh(),lamps.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})))
 const ridges=new Batch()
 const tint=new T.Color(palette[theme][0])
 for(let layer=0;layer<3;layer++){
  const depth=-56-layer*17
  const hue=tint.clone().multiplyScalar(.39+.19*layer)
  for(let j=-9;j<=9;j++){
   const x=j*7+layer*3
   const size=7+rng()*5
   const tip=8+rng()*13+layer*4
   ridges.rod([x,-4,depth],[x+5*rng(),tip,depth],size,.63+rng()*2,hue,6)
  }
 }
 scene.add(ridges.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})))
 return ()=>{
  for(const {m,j,d} of rings){
   m.rotation.set(1.27-.25*j,j*.79+d*.46+sin(clock.value*1.92+j)*.28,clock.value*.38+d*j,'YXZ')
   m.position.y=4.21+.11*sin(clock.value*1.6)
  }
 }
}
