import * as T from 'three'
import {Batch} from './craft.js'
import {bank,contact} from './myco-bank.js'
import {motes,moths,roof} from './myco-life.js'
import {pool,fall} from './myco-water.js'
import {random,TAU} from './atlas.js'
import {floor,species,terraces,profile,lipDepth,folds,curl} from './myco-design.js'
import {palette,mycosphere,rock,crystal,botanical,ground,gleam} from './myco-paint.js'

const {sin,cos,abs,min,max,PI,hypot,sqrt,pow,exp}=Math
function meshData(scene,data,mat,meta){
 const m=data.mesh(mat,false,false)
 if(meta)m.geometry.setAttribute('meta',new T.Float32BufferAttribute(meta,3))
 m.frustumCulled=false
 scene.add(m);return m
}
function connect(b,n,base){
 for(let i=0;i<n;i++){
  const j=base+i
  b.ix.push(j,j+1,j+n+2,j,j+n+2,j+n+1)
 }
}
function mushrooms(scene,paint,rand,maps,lite,addGlow,stamp){
 const b=new Batch(),meta=[],strings=new Batch(),jewels=new Batch()
 function grow(p,young=0){
  const {x,z,h,r,k,seed,bx,bz,capY,rootY,depth,distant}=p
  const tint=species[k][1]
  stamp.spot(bx,bz,young?r*1.94:r*.61,young?.65:.86)
  const large=!young&&!distant&&hypot(x,z)<32
  const n=young?(lite?5:8):large?(lite?23:46):distant?(lite?8:12):(lite?10:17)
  function ring(a,y,u,part,first){
   const base=b.pos.length/3
   for(let i=0;i<=n;i++){
    const t=i*TAU/n
    const wave=folds(t,seed)
    let dist=(1+wave)*a*r,X=x,Z=z,shade=1,Y=y
    if(part===0){
     X=bx+(x-bx)*u+.037*r*sin(u*6+seed)*sin(PI*u)
     Z=bz+(z-bz)*u+.057*r*sin(u*5-seed)*sin(PI*u)
     shade=.69+.28*min(1,u*3)-.11*sin(t*17.+seed)
     dist*=1.+.076*cos(t*11+u*8.+seed)
     Y+=min(u*4,1)*.014*r*sin(t*6+seed)
    }else{
     Y+=r*a*a*curl(t,k,seed,wave)
    }
    b.dot(X+dist*sin(t),Y,Z+dist*cos(t),tint,i/n,u)
    meta.push(part,shade,seed)
   }
   if(!first)connect(b,n,base-n-1)
  }
  const trunk=capY-depth*.83,amp=k===2?.71:k===1?1.19:1
  const stalk=young?[[0,.122],[.73,.079],[1,.134]]:large?
   [[0,.213],[.064,.161],[.17,.11],[.33,.091],[.55,.078],[.65,.075],[.72,.095],[.701,.163],[.75,.153],[.78,.096],[.87,.082],[1,.168]]:
   [[0,.18],[.15,.106],[.55,.079],[.81,.099],[1,.149]]
  for(const [u,rho] of stalk)ring(rho*amp,rootY+(trunk-rootY)*u,u,0,!u)
  const lip=lipDepth[k]
  const slices=young?
   [[.04,.88],[1,lip],[.87,lip*.6],[.45,.02],[0,0]]:
   [[.048,.863],[.20,.976],[.43,1.04],[.71,lip*.57+.39],[.94,lip+.024],...profile(lip)]
  for(let q=0;q<slices.length;q++){
   const [a,y]=slices[q]
   const split=young?1:5
   ring(a,capY-y*depth,a,q<=split?1:2,!q)
   if(q===split)ring(a,capY-y*depth,a,2,true)
  }
  if(young){
   if(young===1)addGlow(x,capY-depth*.84,z,r*3.2,tint,.32)
   return
  }
  if(!large&&distant)return
  const count=large?20:6
  for(let j=0;j<count;j++){
   const t=j*TAU/count+seed,rad=r*(.47+rand()*.45)
   const X=x+sin(t)*rad,Z=z+cos(t)*rad
   const Y=capY-depth*(.92-rad/r*(.92-lip)*.72)
   if(large||j%2===0)addGlow(X,Y-r*.19,Z,r*(large?1.31:1.4),tint,.18)
   if(!large)continue
   const s=Y-r*(.24+rand()*.41)
   const drops=lite?1:k===0||k===3?2:1
   for(let i=0;i<drops;i++){
    const q=.08*i,L=s+rand()*.7
    strings.rod([X+q,Y+.086*r,Z],[X+q-.058,L,Z],.009,.006,0xb9bac0,3,false)
    const m=rand()*.034+.016
    jewels.ball(X+q-.058,L,Z,m,m*1.77,m,tint,3,3)
    if(i===0)addGlow(X+q-.058,L,Z,m*16,tint,.82)
   }
  }
 }
 let priority=0
 for(let i=0;i<maps.fungi.length;i++){
  grow(maps.fungi[i]);if(i===19)priority=b.ix.length
 }
 // Fairy rings on the banks and clutches of young parasols at older roots.
 const roots=maps.fungi.filter(f=>hypot(f.x,f.z)<29)
 for(let j=0;j<(lite?38:71);j++){
  const f=roots[j%roots.length],a=rand()*TAU,dx=cos(a),dz=sin(a)
  const X=j<4?[-3.1,3.52,-4,5][j]:f.bx+f.r*.26*dx
  const Z=j<4?[11,11.7,5.5,13][j]:f.bz+f.r*.26*dz
  const k=j<4?[1,0,3,4][j]:j%5
  for(let i=0;i<6;i++){
   const x=X+(rand()-.5)*1.66,z=Z+(rand()-.5)*1.36,y=floor(x,z),r=.092+(rand()*.29+.16)*(1-i*.13),h=r*(1.26+rand()*1.81)
   if(y<-.1||hypot(x,z-15)<1.3)continue
   grow({x,z,r,h,k,seed:rand()*77,bx:x+.28*r*dx,bz:z+.28*r*dz,capY:y+h,rootY:y-.072,depth:r*.69},i?2:1)
  }
 }
 const pigment=paint(mycosphere,{frag:'uniform vec4 foot;'})
 const foot=new T.Vector4(0,0,0,3)
 pigment.uniforms={...pigment.uniforms,foot:{value:foot}}
 const mesh=meshData(scene,b,pigment,meta)
 meshData(scene,strings,paint(botanical))
 meshData(scene,jewels,paint(gleam))
 return {mesh,priority,foot}
}
function basin(scene,paint,maps,lite,stamp){
 const b=new Batch(),meta=[],steps=lite?84:132,size=121
 const tint=species.map(a=>new T.Color(a[1])),c=new T.Color()
 const roots=maps.fungi.filter(f=>!f.distant)
 for(let i=0;i<=steps;i++){
  const z=size*(.5-i/steps)
  for(let j=0;j<=steps;j++){
   const x=size*(j/steps-.5),y=floor(x,z)
   c.setRGB(.001,.0015,.002)
   let shade=1
   for(const f of roots){
    const dist=(x-f.bx)**2+(z-f.bz)**2
    if(dist>2.25*f.r*f.r)continue
    const d=sqrt(dist)/f.r
    const under=max(0,1.-d*.83)
    shade*=1.-under*.39
    const energy=under*under*(.56-.44*under)
    const a=tint[f.k]
    c.r+=a.r*energy;c.g+=a.g*energy;c.b+=a.b*energy
   }
   b.dot(x,y,z,c)
   meta.push(shade,0,0)
  }
  if(i)connect(b,steps,(i-1)*(steps+1))
 }
 const mat=paint(ground,{frag:'uniform sampler2D contacts;'})
 mat.uniforms={...mat.uniforms,contacts:{value:stamp.map}}
 return meshData(scene,b,mat,meta)
}
function cavern(scene,paint,rand,lite){
 const b=new Batch(),n=lite?114:192,outline=Array.from({length:n+1},(_,i)=>rand())
 outline[n]=outline[0]
 const texture=(t)=>sin(t*18)*3.+cos(t*33)*1.4+sin(t*7)*4
 for(let j=0;j<=21;j++){
  const u=j/21
  for(let i=0;i<=n;i++){
   const a=i/n*TAU,edge=outline[i]
   const close=Math.max(0,(u-.51)*2.04)
   const r=72+(texture(a)+edge*6+sin(22*u+sin(11*a))*3)*(1.-.74*close)-close*close*56
   const x=r*sin(a)-close*4,z=r*cos(a)-close*18
   const Y=-6+u*65+sin(a*6+u*5)*2+sin(11*a+u*16)*2+edge*2
   b.dot(x,Y,z,0xb6b3b9)
  }
  if(j)connect(b,n,(j-1)*(n+1))
 }
 for(let i=0;i<(lite?78:174);i++){
  const a=rand()*TAU,d=59+rand()*12
  const x=d*sin(a),z=d*cos(a),r=2+rand()*6,y=6+rand()*28
  b.rod([x,-4,z],[x*1.055,y,z*1.055],r,r*.56,0x889ba0,7)
  const X=x*(.3+rand()*.63),Z=z*(.4+rand()*.53)
  if(hypot(X+4,Z+18)<20)continue
  b.rod([X,57,Z],[X,31+rand()*19,Z],r*.53,.14,0x544968,6)
 }
 const ledge=[[-12,4,.39,1.4]]
 for(const [x,z,h,r] of ledge)b.pole(x,floor(x,z)-.45,z,h+.45,r,0xa99d9e,r*.85,9)
 return meshData(scene,b,paint(rock))
}
function mistLights(scene,lite){
 const pos=[],col=[],data=[]
 function add(x,y,z,size,tint,gain){
  const c=new T.Color(tint)
  pos.push(x,y,z);col.push(c.r,c.g,c.b);data.push(size,gain)
 }
 function build(uniforms){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('gain',new T.Float32BufferAttribute(data,2))
  const ratio={value:1}
  const m=new T.ShaderMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
   uniforms:{...uniforms,ratio},vertexShader:`
    attribute vec2 gain;uniform float ratio,night;
    varying vec4 tint;
    void main(){
     vec4 mv=modelViewMatrix*vec4(position,1.);
     tint=vec4(sqrt(color),gain.y*mix(.56,1.,night)*smoothstep(.2,1.8,-mv.z));
     gl_Position=projectionMatrix*mv;
     gl_PointSize=min(640.,max(1.,ratio*gain.x/max(.1,-mv.z)));
    }`,fragmentShader:`
    varying vec4 tint;
    void main(){
     float r=length(gl_PointCoord-.5)*2.;
     float f=max(0.,1.-r);
     gl_FragColor=vec4(tint.rgb*tint.rgb,tint.w*f*f*f);
     #include <colorspace_fragment>
    }`})
  const lights=new T.Points(g,m)
  const s=new T.Vector2()
  lights.onBeforeRender=r=>{ratio.value=r.getDrawingBufferSize(s).y*.81}
  lights.frustumCulled=false
  scene.add(lights)
 }
 return {add,build}
}
export function mycelium({scene,renderer,camera,night,lite,still}){
 const maps=terraces(),rand=random(37578),mist=mistLights(scene,lite)
 const {paint,uniforms}=palette(night)
 cavern(scene,paint,rand,lite)
 const stamp=contact(lite)
 basin(scene,paint,maps,lite,stamp)
 const giant=mushrooms(scene,paint,rand,maps,lite,mist.add,stamp)
 const river=pool(scene,paint,giant,lite)
 fall(scene,paint,rand,mist.add,maps)
 bank(scene,paint,maps,lite,mist.add,stamp)
 motes(scene,uniforms,maps,lite)
 roof(scene,paint,mist.add,lite,maps)
 const insects=moths(scene,paint,lite)
 mist.build(uniforms)
 const fill=new T.HemisphereLight(0xffecdf,0x80618c,1.76)
 const sun=new T.DirectionalLight(0xffdaa7,2.4)
 sun.position.set(-4,14,-9)
 const key=new T.DirectionalLight(0x95f5ff,1.31)
 key.position.set(7,7,13)
 scene.add(fill,sun,key)
 const bg=new T.Color(),dayColor=new T.Color(0xfff6d9),nightColor=new T.Color(0x9dd6ff)
 scene.background=bg
 scene.fog=new T.FogExp2(0x86b7ae,.023)
 let lamp,landed=false
 const fogNight=new T.Color(0x161839)
 function tick(t,dt,night,player){
  const u=still?0:t
  if(player){
   if(!lamp)lamp=scene.children.find(q=>q.isPointLight)
   uniforms.lamp.value.set(player.x,player.y+1.3,player.z,lamp?.intensity||0)
   const on=!player.air&&player.y>3&&Math.abs(player.vy||0)<.06
   if(!still&&on&&!landed)giant.foot.set(player.x,player.y,player.z,0)
   landed=on;giant.foot.w=Math.min(3,giant.foot.w+dt)
  }
  uniforms.night.value=+night;uniforms.t.value=u;insects(u)
  bg.lerpColors(dayColor,nightColor,+night)
  scene.fog.color.set(0x7da8ad).lerp(fogNight,+night)
  sun.intensity=2.51-night*1.35
  key.intensity=1.43+night*.4
  fill.intensity=1.92-night*.61
 }
 tick(0,0,night)
 return {floor,obstacles:maps.obstacles,pads:maps.pads,wonders:maps.wonders,boxes:maps.boxes,tick,
   dispose(){river.dispose();stamp.map.dispose();uniforms.grain.value.dispose()}}
}

