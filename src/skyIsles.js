import * as T from 'three'
import {Batch,gold,ink,lampPost,lantern} from './craft.js'
import {random,TAU} from './atlas.js'
import {crags,capRadius,spans,spanHeight,bridgeAt} from './skyTerrain.js'
import {spiritAnimals} from './skyAnimals.js'
const {sin,cos,PI,abs,hypot,min,max}=Math

// The planks, hand ropes, arch and the playable surface use the same span.
function ropewalk(b,s,num){
 const {x,z,dx,dz,h,w,l}=s,n=Math.ceil(max(l/.32,abs(h)/.235))
 const at=(t,v,r)=>[x+dx*l*t+dz*v,spanHeight(s,t)+r,z+dz*l*t-dx*v]
 const ang=Math.atan2(dx,dz)
 for(let i=0;i<n;i++){
  const t=(i+.5)/n,width=w*2.13-.016*cos(i*32)
  b.cub(...at(t,0,-.091),width,.192,l/n-.011,i%3?0xab7358:0x925343,ang)
  if(i%3===0)b.cub(...at(t,0,-.23),width+.32,.124,.2,ink,ang)
  for(const d of [-1,1]){
   b.cub(...at(t,w*.85*d,.006),.036,.019,l/n,gold,ang)
   if(i%2)b.pole(...at(t,w*.93*d,0),.035,.029,gold,.017,5)
  }
 }
 const parts=Math.ceil(l/1.94)
 for(const d of [-1,1]){
  for(const h of [-.32,-.56])b.rod(at(0,w*.89*d,h),at(1,w*.89*d,h),.127,.127,0x552c28)
  for(let i=0;i<=parts;i++){
   const t=i/parts,a=at(t,w*d,0)
   const end=!i||i===parts
   b.pole(...at(t,w*d,-.44),end?1.73:1.42,.068,0x7a3124)
   b.pole(...at(t,w*d,.91),.105,.09,gold,.051)
   b.pole(...at(t,w*d,.68),.051,.072,gold)
   if(end)lantern(b,a[0],a[1]+1.34,a[2],.56)
   if(i===parts)break
   for(const g of [.52,.91]){
    const rope=[]
    for(let j=0;j<=6;j++){
     const f=j/6
     rope.push(at(t+f/parts,w*d,g-.156*sin(f*PI)))
    }
    b.path(rope,.026,g===.52?0x6b422d:gold)
   }
   if(num===0){
    const a=at((i+.5)/parts,w*d,.72)
    b.rod(a,[a[0],a[1]-.36,a[2]],.022,.078,0xda3c26)
   }
  }
 }
}

// Eroded sandstone shafts with alternating strata and hanging roots.
// The overhanging cap uses exactly the polar contour used for walking.
function rocks(rock,turf,garden,lights,leaves,rnd){
 for(let i=0;i<crags.length;i++){
  const [x,z,top,r,depth,k]=crags[i],N=i===0?88:i<5?56:r>3?36:24
  const profile=[[0,1],[.023,1.024],[.084,.966],[.12,.88],[.124,.91],[.33,.83],[.55,.77],[.564,.73],[.7,.64],[.811,.52],[.884,.52],[.93,.32],[.979,.225],[1,.008]]
  function pos(t,y,amp){
   const dx=r*.38*sin(i*571)*y*y,dz=r*.39*cos(i*66)*y*y
   const radius=capRadius(i,t)*amp*(1+min(1,8*y)*(.069*cos(18*t+i-y*.51)+.126*sin(7*t+i-y*.72)+.046*cos(t*14-y*7)))
   return [x+dx+radius*sin(t),top-depth*y+sin(y*PI)*(.47*cos(t*6-y*9)+1.19*sin(3*t+i)),z+dz+radius*cos(t)*k]
  }
  const center=turf.dot(x,top,z,0xa4c29b,x*.214,z*.214)
  for(let a=0;a<N;a++){
   const t=a*TAU/N,q=t+TAU/N
   const tint=.82+.19*sin(t*15+i)+.136*cos(t*7-1.5)
   for(let j=1;j<profile.length;j++){
    const [y,w]=profile[j-1],[y1,w1]=profile[j]
    const lower=pos(t,y1,w1),upper=pos(t,y,w)
    rock.tile(upper,pos(q,y,w),pos(q,y1,w1),lower,
     j===1?0x79ac74:j===2?0x8dada2:j<5?0xafc4c5:j<9?0x8bb2c1:0x87a1bd,
     [t*r*.153,y*depth*.114,q*r*.153,y1*depth*.114],tint*(1-y*.38))
   }
   for(const f of [t,q]){
    const [u,v,w]=pos(f,0,1)
    const p=turf.dot(u,v,w,i<5?0xbeca9e:0xb4d693,u*.214,w*.214,tint)
    if(f===q)turf.ix.push(center,p-1,p)
   }
   if(a%3===0&&rnd()>.39){
    const [u,v,w]=pos(t,0,.99),size=rnd()*.38+.069
    if(bridgeAt(u,w)!=null)continue
    garden.ball(u,v-.106,w,size*1.52,size*.61,size*1.07,rnd()>.45?0x718470:0x496e65,6,3)
   }
   if(rnd()<(i<5?.185:.09)){
    const [u,v,w]=pos(t,.002,1.046),length=2.26+rnd()**2*9
    let last=[u,v,w]
    for(let j=1;j<=10;j++){
     const f=j*.1,d=.36*sin(t+f*6)
     const p=[u+d+f*.56,v-f*length,w+.28*cos(t+f*7)]
     garden.rod(last,p,.044-.03*f,.043-.03*f,0x285a47,3,false)
     for(const sign of [-1,1]){
      const [x,y,z]=p,sz=(.12+rnd()*.23)*(1.06-f*.82)
      garden.tile(p,[x+sign*sz,y+.037,z+.04],[x+sign*sz*.61,y-.8*sz,z+sz],[x,y-.56*sz,z+sz*.5],j%2?0x78ac6e:0x3d8966)
     }
     last=p
    }
    if(a%2===0)lights.ball(...last,.053,.1,.053,0x71ffe7,5,3)
   }
  }
  // Split buttresses, ledge pines and curtains of young growth.
  for(let j=0;j<(i<5?18:9);j++){
   const t=j*2.4+i,high=.084+.55*rnd(),p=pos(t,high,.926-.19*high)
   const h=depth*(.94-high+.12*rnd()),s=r*(.105+.131*rnd())
   const u=p[0]+.49*cos(t),v=p[2]-.43*sin(t)
   rock.rod(p,[u,p[1]-h*.8,v],s,s*.86,0xa1b9ae,7)
   rock.rod([u,p[1]-h*.79,v],[u-.79,p[1]-h,v+.49],s*.87,.026,0x8fa5a7,7)
   const tip=[p[0],p[1]+s*.43,p[2]]
   garden.ball(...tip,s*1.06,s*.51,s*1.08,j%2?0x446e58:0x5f8563,7,4)
   for(let a=0;a<3;a++){
    const ht=.93+s*.68,angle=t+a*1.1,dx=ht*.73*cos(angle),dz=ht*.73*sin(angle)
    const [x,y,z]=tip
    leaves.tile([x-dx,y-.45,z-dz],[x+dx,y-.45,z+dz],
      [x+dx+.34,y+ht,z+dz],[x-dx+.34,y+ht,z-dz],0x81b79b,[.514,.515,.983,.98])
   }
  }
 }
}

// The eastern cave is entered through the western arch, and through an
// oculus aligned with the cache. Its walls stop short of the southern lip.
function grotto(rock,b,rnd){
 function spire(x,z,y,r,h){
  const m=11,levels=[[0,1],[.5,.8],[.72,.91],[.9,1],[1,.72]]
  const at=(t,d,f)=>{
   const r1=r*(.94+.138*cos(t*6+x)+.11*sin(t*4+d*2))*f
   return [x+r1*sin(t)+.38*d,y+d*h+.18*sin(t*7+d*2),z+r1*cos(t)]
  }
  for(let j=1;j<levels.length;j++)for(let i=0;i<m;i++){
   const t=i*TAU/m,q=t+TAU/m
   rock.tile(at(t,...levels[j]),at(t,...levels[j-1]),at(q,...levels[j-1]),at(q,...levels[j]),0x92adb5,[t*.34,levels[j][0],q*.34,levels[j-1][0]],.73+.28*sin(t*12+x))
  }
 }
 for(const [x,z,r] of [[19.4,-4.2,1.78],[19.2,-1.6,1.14],[18.6,-6.7,1.69],[16,-7.35,1.67],[13.3,-6.73,1.35],[13.13,-1.6,.95]])spire(x,z,.73,r,6.6)
 const section=[[1.66,6.71],[2.78,6.32],[4.4,5.82],[4.78,6.83],[4.59,7.68],[1.8,7.68],[1.66,6.71]]
 const face=(t,[r,h])=>[16+sin(t)*(r+.21*cos(5*t)+.11*sin(14*t)),h-(h<7?.27*sin(9*t):0),-4+cos(t)*(r+.22*sin(5*t))]
 for(let i=0;i<40;i++)for(let j=1;j<section.length;j++){
  const t=i*TAU/40,q=t+TAU/40
  rock.tile(face(t,section[j-1]),face(t,section[j]),face(q,section[j]),face(q,section[j-1]),j<3?0x7e9199:j===5?0x91bf85:0xc6d6cc,[t*.56,j*.36,q*.56,(j+1)*.36])
 }
 for(let i=0;i<80;i++){
  const t=i*2.4,r=2.02+rnd()*2.38,h=.35+rnd()**2*1.36
  const [x,y,z]=face(t,[r,6.43-(r-2)*.24])
  rock.pole(x,y-h,z,h+.32,.02,0x779498,.09+rnd()*.33,5)
 }
 // Across the southern bridge the landing is cut into a broken cliff face.
 for(const [x,z,r,h] of [[4,14,1.16,4.2],[4.59,16.5,1.52,5.1],[3.5,18.97,1.28,2.8],[2.21,19.9,.84,1.97]]){
  spire(x,z,-3.6,r,h)
  for(let i=0;i<12;i++){
   const u=rnd()*.64*r,t=i*2.4,s=.22+.19*rnd()
   b.ball(x+.33+u*sin(t),h-3.646+.016*rnd(),z+u*cos(t),s*1.23,.13+rnd()*.12,s,i%3?0x487258:0x70926a,8,5)
  }
 }
}

// Falling water is a single transparent mesh. The texture coordinates are
// measured in metres along the fall so velocity increases with distance.
function cascades(root,time,night){
 const streams=new Batch()
 for(const [i,angle,width] of [[0,-1.18,2.2],[0,.66,1.96],[2,-.34,1.19],[5,-1.21,1.64],[12,.01,1.31],[14,-.33,2.2],[17,.33,1.61],[19,-.5,1.65],[21,.61,2.2],[23,.38,.71]]){
  const [x,z,y,r,d,k]=crags[i],n=16
  const at=(u,v)=>{
   const th=angle+u*width/r,fall=max(0,v),extra=v<0?v:.68+Math.sqrt(fall)*.31
   const rr=capRadius(i,th)+extra+.047*sin(u*3+v*.74)
   return [x+rr*sin(th)+.68*fall*fall/d,y+.054-fall,z+rr*cos(th)*k]
  }
  for(let j=-1;j<n;j++)for(let a=0;a<10;a++){
   const u=a/10-.5,v=j<0?-1.21:d*(j/n)**1.36,w=d*((j+1)/n)**1.36
   streams.tile(at(u,v),at(u+.1,v),at(u+.1,w),at(u,w),0xffffff,[u+.5,v/d,u+.6,w/d])
  }
 }
 const water=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true,forceSinglePass:true})
 water.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{tick:time,dusk:night})
  s.vertexShader='varying vec2 cascade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncascade=uv;')
  s.fragmentShader='varying vec2 cascade; uniform float tick; uniform float dusk;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   float u=cascade.x;
   float h=cascade.y;
   float v=sqrt(max(.01,h+.021))*24.-tick*3.8;
   float ribbons=sin(u*76.+sin(v*1.39))+sin(u*131.-v*1.4)+.67*sin(227.*u+v*.63);
   float rim=smoothstep(.042,.37,.51-abs(u-.5)-.057*ribbons);
   float white=smoothstep(-1.7,2.21,ribbons+1.2*(1.-smoothstep(0.,.05,h)));
   diffuseColor.rgb=mix(vec3(.089,.56,.63),vec3(.96,1.,1.),white)*mix(vec3(1.),vec3(.31,.71,1.),dusk);
   diffuseColor.a=.87*rim*(1.-smoothstep(.31,.98,h))*(.49+.51*white)*smoothstep(-.054,0.,h);`)
 }
 const sheet=streams.mesh(water,false,false)
 sheet.name='云瀑';root.add(sheet)
}

function cloudBank(root,time,night,rnd){
 const mist=new Batch()
 for(let i=0;i<57;i++){
  const t=i*2.4,d=6+rnd()*21
  const x=sin(t)*d,y=-6-rnd()*12+.31*d*cos(t*5),z=cos(t)*d
  const w=6+rnd()*11,h=1.3+rnd()*4
  const p=mist.dot(x,y,z,0xffffff,-w,-h)
  mist.dot(x,y,z,0xffffff,w,-h);mist.dot(x,y,z,0xffffff,w,h);mist.dot(x,y,z,0xffffff,-w,h)
  mist.ix.push(p,p+1,p+2,p,p+2,p+3)
 }
 const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{tick:time,dusk:night})
  s.vertexShader='varying vec2 coord; uniform float tick;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
   mvPosition.xy+=uv+vec2(1.71*sin(tick*.16+position.x),.74*cos(tick*.29+position.z));
   coord=sign(uv);
   gl_Position=projectionMatrix*mvPosition;`)
  s.fragmentShader='varying vec2 coord; uniform float dusk;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   float cloud=max(.0,1.-dot(coord,coord));
   diffuseColor.rgb=mix(vec3(.7,.92,1.),vec3(.126,.275,.53),dusk);
   diffuseColor.a=cloud*cloud*.28*smoothstep(2.,12.,1./gl_FragCoord.w);`)
 }
 const cloud=mist.mesh(m,false,false)
 cloud.name='山岚';root.add(cloud)
}

export function skyCourt({root,b,flame,ground,cypress,time,night,scene,a,obstacle,leaves,light}){
 const rnd=random(72293),stoneFace=new Batch(),top=new Batch(),court=new Batch(),garden=new Batch()
 rocks(stoneFace,top,garden,flame,leaves,rnd)
 grotto(stoneFace,b,rnd)
 const flowers=skyGarden(root,light.halo,night,time)
 for(const [i,s] of spans.entries())ropewalk(b,s,i)
 const soil=scene.getObjectByName('mountain')
 const [slate,cliff]=soil.userData.extraMaps
 const mat=map=>new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
 root.add(stoneFace.mesh(mat(cliff)),top.mesh(mat(soil.material.map)))
 // Paving follows the polar rings of the original sword court.
 const N=112
 for(let i=0;i<N;i++){
  const v=i*TAU/N,w=v+TAU/N
  const p=court.dot(0,.038,0,0xe8dfca,0,0,1.12)
  for(const t of [v,w]){
   const x=7.89*sin(t),z=7.89*cos(t)
   court.dot(x,.038,z,0xd3d4c8,x*.162,z*.162,1.17)
  }
  court.ix.push(p,p+1,p+2)
 }
 for(const [cx,cz,y,r] of [[16,-4,1,4.46],[-15,-15,8,2.4]]){
  for(let i=0;i<72;i++){
   const t=i*TAU/72
   const p=court.dot(cx,y+.012,cz,0xaababa,0,0)
   for(const th of [t,t+TAU/72]){
    const x=r*sin(th),z=r*cos(th)
    court.dot(x+cx,y+.012,z+cz,0x889c97,x*.23,z*.23)
   }
   court.ix.push(p,p+1,p+2)
  }
  for(const d of [.98,1.21,1.33])b.band(cx,y+.024,cz,d,.013,gold)
 }
 root.add(court.mesh(mat(slate),false,true))
 const fringe=garden.mesh(null,false,true);root.add(fringe)
 for(let i=0;i<crags.length;i++){
  const [x,z,,r]=crags[i]
  if(i<5)continue
  const h=2.48+r*.74
  cypress(x-.68,z,h,rnd()>.15?1:2)
  if(r>2.72)cypress(x+.94,z+.86,h*.65,1)
 }
 for(const [x,z,h,c=1] of [[-8,2,5.7],[-8.71,-1.2,3.8],[-5.34,6.77,3.7,2],[6.22,6.15,6.4],[8.77,.47,3.76],[5.99,-6.17,4.83,2],[-3.76,-10.49,4.4,2],[4.3,-11.7,5.6],[-3.97,-14,6.1],[-17,-16.34,5.29],[-15.62,-18.23,3.52,2],[2.71,18.46,4.08],[-1.79,15.49,5.07,2],[20.12,-3.34,4.7]])cypress(x,z,h,c)
 for(const [x,z] of [[-16,-13.24],[-13.34,-16.32],[17.45,-2.17],[1.92,17.31],[-.62,18.4]]){
  const h=ground(x,z)
  lampPost(b,x,h,z,1.03,.72)
  flame.ball(x,h+1.22,z,.13,.16,.13,0xffce71)
 }
 for(const [x,z,r] of [[19.4,-4.2,1.69],[19.2,-1.6,.97],[18.6,-6.7,1.54],[16,-7.35,1.58],[13.3,-6.73,1.29],[13.13,-1.6,.83]])obstacle(x,z,r,7.49)
 cascades(root,time,night);cloudBank(root,time,night,rnd)
 obstacle(3.37,-3.36,.74,2.37)
 const animate=spiritAnimals(root,a,light)
 return (t,dt,still,p)=>{
  if(!root.visible)return
  flowers(p);fringe.visible=root.userData.near
  animate(still?0:t,dt,still,p)
 }
}

// When looking down a suspended walkway the upper landing can hide the player.
// Fade only the intervening geometry, using the same dither as the campus.
export function skyCamera(root,a){
 const focus={value:new T.Vector3()}
 for(const mesh of root.children){
  const mat=mesh.material
  if(!mat||mat.transparent||(!mat.isMeshLambertMaterial&&!mat.isMeshBasicMaterial))continue
  const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'sky-corridor'
  mat.onBeforeCompile=(s,r)=>{
   prev.call(mat,s,r)
   s.uniforms.skyFocus=focus
   s.vertexShader='uniform vec3 skyFocus; varying vec3 sight; varying vec3 aim;\n'+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nsight=mvPosition.xyz; aim=(modelViewMatrix*vec4(skyFocus,1.)).xyz;')
   s.fragmentShader='varying vec3 sight; varying vec3 aim;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    float fraction=sight.z/min(-.03,aim.z);
    if(fraction>0.&&fraction<.936){
     float d=length((sight.xy-aim.xy*fraction)*vec2(1.,.72));
     float opacity=smoothstep(.62,1.,d/(.49+.89*fraction));
     if(opacity<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
    }`)
  }
 }
 return (t,dt,still,p)=>focus.value.set(p.x-a.x,p.y-a.y+1.04,p.z-a.z)
}
// Crystal lotus grotto and a meadow of wild orchids. Folded midribs and
// petals share a batch so the entire garden adds only two opaque draws.
function skyGarden(root,halo,night,time){
 const rnd=random(671233),beds=new Batch(),blooms=new Batch(),gems=new Batch()
 function blade(x,y,z,r,h,w,angle,tint,head=false){
  const a=sin(angle),c=cos(angle)
  const at=(t,d)=>{
   const l=r*(t*t*.6+t*.4),edge=w*d*sin(t*3.09)**.79
   return [x+a*l+c*edge,y+h*(t+.41*sin(PI*t))-.31*abs(edge),z+c*l-a*edge]
  }
  const b=head?blooms:beds
  for(let i=0;i<4;i++)for(const d of [-1,1]){
   const t=i/4,v=t+.25
   b.tile(at(t,0),at(t,d),at(v,d),at(v,0),tint,undefined,(.58+.57*v)*(d===1?1.09:.96))
  }
 }
 function orchid(x,y,z,size,angle){
  const tint=rnd()>.48?0xffd7c8:rnd()>.46?0xffafe4:0xfffce6
  const h=size*(.98+rnd()*.6)
  const mid=[x+.08*size,y+h*.49,z-.16*size]
  const top=[x+.54*size*sin(angle),y+h,z+.48*size*cos(angle)]
  beds.rod([x,y,z],mid,.007,.006,0x6c8f4f,4,false)
  beds.rod(mid,top,.006,.004,0x91ab53,4,false)
  for(let k=0;k<5;k++)blade(...top,size*.291,size*(k%2?.154:.133),size*.102,angle+k*TAU/5,tint,true)
  blooms.ball(...top,size*.087,size*.101,size*.084,0xffcb65,7,4)
 }
 for(let j=0;j<105;j++){
  const th=j*2.4,f=1.84+rnd()*2.48,x=1+sin(th)*f,z=17.3+cos(th)*f
  if(x>3.53||hypot(x-1,z-16)<1.45||hypot(x-.12,z-18.23)<.81||bridgeAt(x,z)!==null)continue
  const size=.12+rnd()*.27
  for(let k=0;k<7;k++){
   const a=k*2.41+th
   blade(x,-3.016,z,size*(.44+.53*rnd()),size*(.51+.45*rnd()),size*.089,a,k%3?0x628b48:0x96ad58)
  }
  if(j%2)orchid(x,-3,z,size,th)
  if(j%3)orchid(x+.148,-3,z+.064,size*.82,th+.8)
 }
 // A cut crystal has a translucent core, darker heel and irregular prism
 // facets. Narrow crescent veins rim the pale edges facing the opening.
 const glow=[]
 for(const [x,z] of [[18.27,-2.42],[17.41,-6.14],[14.2,-5.97],[13.33,-.51],[19,.03]]){
  const cluster=rnd()
  for(let i=0;i<14;i++){
   const a=i*2.42,leaf=i%2
   const u=x+.47*sin(a),v=z+.53*cos(a)
   beds.ball(u,.946,v,.259,.104+.102*rnd(),.194,i%3?0x426a61:0x365465,8,5)
   const k=.27+rnd()*.298
   blade(u,1.02,v,k,k*.69,.081,a,leaf?0x38caba:0x238878)
   blade(u,1.02,v,k*.8,k*.92,.066,a+1.45,leaf?0x69d2ab:0x2e987e)
  }
  for(let i=0;i<10;i++){
   const t=i*2.4+cluster,r=.06+rnd()*.068,h=(i?.245+rnd()*.585:1.14)*(.81+cluster*.17)
   const dx=sin(t),dz=cos(t),k=i?.36+.28*rnd():.032
   const at=(a,v,w)=>{
    const l=k*(.48+.74*v)
    return [x+l*dx+sin(a)*r*w,1.031+v*h,z+l*dz+cos(a)*r*w]
   }
   const ring=[[0,.69],[.21,.95],[.7,1],[.833,.76],[.946,.41],[1,.024]]
   const shades=i%3===0?[0x183f6a,0x17698c,0x43bbc9,0xb0fffb,0xf6fff5]:[0x164566,0x08757a,0x19b3a7,0x68ecd7,0xd0fff2]
   for(let j=0;j<7;j++)for(let f=1;f<ring.length;f++){
    const u=j*TAU/7,q=(j+1)*TAU/7
    const p=ring[f-1],e=ring[f]
    const shade=.72+.34*cos(u+t)+.13*sin(j*7+f)
    const color=shades[f-1]
    const n=gems.dot(...at(u,...p),color,0,0,shade*.77)
    gems.dot(...at(q,...p),color,0,0,shade)
    gems.dot(...at(q,...e),shades[min(4,f)],0,0,shade)
    gems.dot(...at(u,...e),shades[min(4,f)],0,0,shade*1.17)
    gems.ix.push(n,n+1,n+2,n,n+2,n+3)
    if(j===2||j===5)gems.rod(at(u,...p),at(u,...e),.004,.0028,0xc2ffff,3,false)
   }
  }
  const light=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0x43d9f6,opacity:.52}))
  light.position.set(x,1.63,z);light.scale.setScalar(2.48)
  glow.push(light);root.add(light)
  for(let k=0;k<18;k++){
   const d=rnd()*.75
   gems.ball(x+d*cos(k),1+rnd()*2,z+d*sin(k),.011,.02,.011,0xe7fff4,5,3)
  }
 }
 const green=beds.mesh(null,false,true),pink=blooms.mesh(null,false,true)
 const crystal=gems.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),false,false)
 root.add(green,pink,crystal)
 return p=>{
  const x=p.x-root.position.x,z=p.z-root.position.z
  const cave=hypot(x-16,z+4)<31,meadow=hypot(x-1,z-17.3)<31
  green.visible=cave||meadow;pink.visible=meadow;crystal.visible=cave
  for(let i=0;i<glow.length;i++){
   const sprite=glow[i]
   sprite.visible=cave
   sprite.material.opacity=.57+.162*sin(time.value*1.41+i)+night.value*.1
  }
 }
}
