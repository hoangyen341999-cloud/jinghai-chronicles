import {paletteFor} from './treasury-field.js'
import {ornamentLid,ornamentBase,pendant} from './treasury-scroll.js'
import * as T from 'three'
import {alloys,bar,fanout,fuse,gem,group,item,mat,orbit,ring,seal,series,sides,slab,star,tau,weave,wire} from './treasury-metal.js'
const {PI,sin,cos}=Math
function medallion(parent,a,jewel,r=1,z=0){
 const q=group(parent,0,0,z)
 q.scale.setScalar(r)
 for(const [d,w,m,t] of [[.829,.026,a.gold,0],[.752,.014,a.light,0],[.404,.048,a.gold,.014],[.291,.014,a.light,.018]]){
  ring(q,m,0,0,t,d,w)
 }
 fanout(16,(t,j)=>{
  const k=group(q)
  k.rotation.z=t
  const h=j%2?.61:.773
  seal(k,j%2?a.bronze:a.gold,[[0,.458],[.081,.546],[0,h],[-.081,.546]],.013,.006)
  gem(k,a.light,0,.528,.027,.017)
 })
 fanout(8,t=>gem(q,jewel,...orbit(0,0,.034,.837,t),.042))
 star(q,a.light,0,0,.034,.346,8)
 gem(q,jewel,0,0,.073,.206,.206,.083)
}
function embossed(m){
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 wood;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwood=position;')
  s.fragmentShader='varying vec3 wood;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 u=wood.xy+wood.z*.834;
   float v=sin(u.y*39.+4.*sin(u.x*4.1)+.68*sin(u.x*12.+u.y*8.));
   float grain=.5+.5*cos(u.y*223.+v*6.+sin(u.x*4.));
   float dust=fract(43.19*fract(dot(floor(u*213.),vec2(.231,.122))));
   diffuseColor.rgb*=.71+.27*grain+.184*dust+.133*v;`)
 }
 return m
}
export function coffer(scene,c,hue){
 const a=alloys(),base=group(scene),hinge=group(scene,0,1.029,-.927)
 const [lacquer,recess,,petal]=paletteFor(c.kind||c.artifact||c.id)
 const wood=embossed(mat(lacquer,.36,.267))
 const flower=mat(petal,.37,.19)
 const jewel=mat(hue,.37,.189,{emissive:new T.Color(hue).multiplyScalar(.147)})
 const lining=mat(c.sub?0x0c2b40:0x4b1421,.021,.916)
 lining.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 nap;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnap=position;')
  s.fragmentShader='varying vec3 nap;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uv=nap.xz*220.;
   float a=sin(uv.x+uv.y*.26),b=sin(uv.y-uv.x*.45);
   diffuseColor.rgb*=.94+.1*a*b+.053*a;
   diffuseColor.rgb+=vec3(.026,.018,.016)*max(0.,sin(uv.x*.58+uv.y*.02));`)
 }
 const trim=mat(c.sub?0x31747c:0x9a4944,.086,.698)
 const panel=mat(recess,.26,.31)
 // A true cavity, individual brass-bound walls and a rolled velvet cushion.
 slab(base,wood,0,.174,0,3.32,.178,2.063,.068)
 slab(base,a.bronze,0,.091,0,3.408,.101,2.094,.041)
 for(let s of sides){
  slab(base,wood,0,.591,s*.93,3.318,.889,.164,.036)
  slab(base,wood,s*1.579,.591,0,.164,.889,1.837,.038)
  slab(base,lining,0,.713,s*.837,3.101,.568,.062,.024)
  slab(base,lining,s*1.479,.713,0,.059,.568,1.705,.024)
  for(let y of [.201,.266,1.002]){
   const h=y===1.002?.077:.039
   slab(base,a.gold,0,y,s*.943,3.381,h,.193,.013)
   slab(base,a.gold,s*1.59,y,0,.186,h,1.939,.013)
  }
  // Pull handles on each end of the cabinet.
  const handle=ring(base,a.bronze,s*1.721,.555,0,.224,.048)
  handle.rotation.y=PI/2
  gem(base,a.gold,s*1.692,.764,.021,.083,.114,.114)
  for(let t of sides){
   for(let x of [1.092,1.523]){
    slab(base,a.bronze,x*t,.615,.994*s,.129,.794,.096,.019)
    slab(base,a.gold,x*t,.615,1.041*s,.079,.766,.022,.011)
    for(let j=0;j<4;j++){
     gem(base,a.light,x*t,.343+j*.184,s*1.063,.022,.022,.016,12)
    }
   }
   slab(base,a.gold,t*1.571,.586,s*.88,.231,.844,.247,.035)
   slab(base,a.bronze,t*1.437,.063,s*.812,.37,.126,.306,.035)
  }
  ring(base,a.gold,s*.752,.616,1.024,.148,.018,31)
  star(base,a.gold,s*.752,.616,1.03,.097,6)
  for(let j=0;j<2;j++){
   const y=j?.753:.481
   wire(base,a.gold,[[.251*s,y,1.025],[.508*s,y,1.025],[.72*s,y+.068*(j?1:-1),1.024],[.91*s,y,1.027],[1.026*s,y,1.027]],.013)
  }
 }
 slab(base,lining,0,.454,0,2.962,.427,1.672,.138)
 weave(base,lining,(u,v)=>{
  const x=2*u-1,z=2*v-1
  return [x*1.477,.676+.059*Math.hypot(x,z)+(.014+.018*(x*x+z*z))*sin(62*x+14*sin(z*2)+z*14)*cos(23*z+x),z*.861]
 },99,56)
 for(let s of sides){
  for(let j=0;j<6;j++){
   const x=s*(1.146+j*.065)
   wire(base,j%3?trim:a.gold,series(16,t=>[x-.021*sin(t*tau*2),.771+.04*sin(t*PI),t*1.51-.749]),.012)
  }
 }
 // Silk cord, gilded pearl rosettes and running stitches around the cradle.
 for(let s of sides){
  const q=group(base,s*.988,.801,0)
  q.rotation.x=-PI/2
  const thread=mat(c.sub?0x327288:0x9f473e,.27,.452)
  for(let t of sides){
   const at=(x,y,z=.006)=>[x*s,y*t,z]
   wire(q,a.gold,[at(-.051,.024),at(-.207,.218),at(-.127,.405),at(.054,.514),at(.012,.609),at(-.127,.611)],.009)
   wire(q,thread,[at(-.104,.051),at(-.157,.218),at(-.047,.364),at(.047,.33),at(-.016,.247)],.014)
   wire(q,a.gold,[at(.048,.538),at(.119,.615),at(.128,.683)],.012)
   for(let i=0;i<8;i++)gem(q,i%3?thread:a.light,...at(-.108-i*.109,.681),.012,.009,.01,9)
  }
  for(let n=0;n<5;n++){
   const r=.122-.011*n
   const v=gem(q,n%2?a.gold:thread,...orbit(0,0,.011,.111,n*tau/5),r,.046,.021,16)
   v.rotation.z=n*tau/5
  }
  gem(q,jewel,0,0,.025,.063,.063,.034)
  for(let j=0;j<6;j++)gem(base,j%2?a.light:jewel,1.265*s,.805,(j-2.5)*.21,.031,.046,.032,16)
 }
 // The lid has a cylindrical shell and a recessed ornamental inner panel.
 const arch=(t,x,r=.96)=>[x,.762*r*sin(t*PI),.945+r*cos(t*PI)]
 weave(hinge,wood,(u,v)=>arch(v,(u-.5)*3.33),36,74)
 for(let s of sides){
  const coords=series(44,t=>{
   const [,y,z]=arch(t,0)
   return [-z*s,y]
  })
  const end=seal(hinge,wood,coords,.061,.016)
  end.rotation.y=s*PI/2;end.position.x=s*1.614
  for(let x of [1.109,1.524,1.643]){
   wire(hinge,x===1.643?a.bronze:a.gold,series(40,t=>arch(t,x*s,.979)),x===1.643?.047:.043,false,58)
   for(let j=0;j<12;j++){
    const [u,v,z]=arch((.5+j)/12,x*s,1.026)
    gem(hinge,a.light,u,v,z,.024,.021,.024,10)
   }
  }
  wire(hinge,a.bronze,series(44,t=>arch(t,1.021*s,.968)),.009)
  for(let j=0;j<11;j++){
   const [x,y,z]=arch(.035+j*.091,1.307*s,.982)
   gem(hinge,j%2?jewel:a.gold,x,y,z,.074,.027,.037,10)
  }
 }
 slab(hinge,a.gold,0,.038,.942,3.418,.096,2.072,.027)
 slab(hinge,panel,0,-.017,.95,3.252,.064,1.91,.031)
 const inlay=group(hinge,0,-.056,.95)
 inlay.rotation.x=PI/2
 medallion(inlay,a,jewel,.909)
 for(const s of sides)for(const t of sides){
  const edge=(x,y,z=.015)=>[x*s,y*t,z]
  for(let d of [.013,.064]){
   wire(inlay,a.gold,[edge(.106,.849-d),edge(1.12,.849-d),edge(1.219,.745-d),edge(1.472-d,.745-d),edge(1.472-d,.124)],.011)
  }
  wire(inlay,a.gold,[edge(.798,.181),edge(1.012,.332),edge(.975,.559),edge(1.147,.524),edge(1.281,.385),edge(1.195,.246),edge(1.082,.29)],.017)
  star(inlay,a.light,s*1.178,t*.402,.029,.062,4)
  gem(inlay,jewel,s*1.453,t*.825,.023,.035)
 }
 for(let s of sides)for(let j=0;j<9;j++){
  const x=s*(.204+j*.161)
  for(let t of sides)gem(base,a.bronze,x,1.042,t*.939,.019,.013,.019,10)
 }
 for(let i=-1;i<=1;i++){
  bar(base,a.bronze,[i*1.047-.157,1.037,-1.031],[i*1.047+.157,1.037,-1.031],.079)
 }
 const hasp=group(scene,0,1.118,1.031)
 slab(hasp,a.bronze,0,-.241,.023,.392,.565,.073,.031)
 slab(hasp,a.gold,0,-.259,.063,.317,.487,.037,.031)
 const badge=group(hasp,0,-.474,.124)
 slab(badge,a.bronze,0,0,0,.504,.504,.087,.029).rotation.z=PI/4
 slab(badge,panel,0,0,.069,.449,.449,.042,.017).rotation.z=PI/4
 medallion(badge,a,jewel,.238,.112)
 ornamentLid(hinge,inlay,a,jewel,panel,flower,arch)
 ornamentBase(base,a,jewel,flower)
 badge.removeFromParent()
 for(const block of [hinge,base,hasp,badge])fuse(block)
 hasp.add(badge)
 const drop=pendant(badge,a,jewel)
 fuse(drop)
 return {hinge,base,hasp,drop,badge}
}
