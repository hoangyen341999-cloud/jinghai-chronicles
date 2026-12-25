import {skyCourt,skyCamera} from './skyIsles.js'
import {bridgeAt} from './skyTerrain.js'
import * as T from 'three'
import {regions,zoneAt,islandHeight} from './regions.js'
import {Batch,roof,pavilion,gate,lampPost,lantern,decal,gold,ink,stone,ruby,cream} from './craft.js'
import {TAU,random,clamp,terrain} from './atlas.js'
import {mapTexture} from './land.js'
import {bannerCloth} from './traces.js'
import {mounts} from './mounts.js'
const {sin,cos,PI,abs,hypot,min,max}=Math

// World-space anchors are shared with the viewfinder. Heights are measured
// from the same terrain as the rider's boots, including outside the courts.
export function highlands(scene,im,light){
 const foliage=mapTexture(im.bough,false)
 const groups=[],movers=[],blocks=[],time={value:0},night={value:0},markers=[]
 for(const a of regions){
  if(a.id==='forge')continue
  const root=new T.Group();root.position.set(a.x,a.y,a.z);scene.add(root)
  const ski=a.id==='ski',equestrian=a.id==='horse',duel=a.id==='sword'
  const ground=(x,z)=>islandHeight(x+a.x,z+a.z,a)-a.y
  const b=new Batch(),bark=new Batch(),leaves=new Batch(),silk=new Batch(),flame=new Batch(),field=new Batch()
  const rand=random(28341+a.i)
  const obstacle=(u,v,r,h)=>blocks.push({x:a.x+u,z:a.z+v,h:a.y+h,r,low:duel?a.y-1:-Infinity})
  function name(label,x,y,z,w=2.18,h=.63,theta=0){
   const plane=decal(label,w,h,{font:'700 170px "Kaiti SC","Songti SC",serif'})
   plane.position.set(x,y,z);plane.rotation.y=theta;root.add(plane)
  }
  function banner(x,y,z,ang,shade){
   const h=3.9+rand()*.74
   b.pole(x,y-.32,z,h+.32,.057,0x57382f,.036)
   b.ball(x,y+h,z,.084,.174,.084,gold)
   const at=(u,v)=>[x+u*cos(ang),y+h-.2-v*1.76-u*.14,z+u*sin(ang)+.057*sin(u*10.)]
   for(let j=0;j<10;j++){
    let p=j*.093,q=p+.093
    for(const [l,h,col] of [[0,.04,gold],[.04,.95,shade],[.95,1,gold]])silk.tile(at(p,l),at(q,l),at(q,h),at(p,h),col,[p/.93,1-l,q/.93,1-h])
   }
  }
  function cypress(x,z,h,variant=0){
   const y=ground(x,z)-.18
   if(y+a.y<-.6)return
   const pine=variant===1,angle=rand()*TAU,dx=h*(rand()-.54)*.28,dz=h*(rand()-.53)*.23
   const axis=t=>[x+dx*t+.04*h*sin(t*5.16),y+h*t,z+dz*t]
   const brown=0x553a31
   bark.rod([x,y-h*.23,z],axis(.46),.048*h,.028*h,brown)
   bark.rod(axis(.46),axis(.9),.029*h,.011*h,0x694f40)
   for(let k=0;k<4;k++){
    const th=k*1.57+angle
    bark.rod([x+.39*cos(th),y-.1,z+.39*sin(th)],axis(.18),.15,h*.035,brown,5)
   }
   function spray(origin,s,rot,lean,lum){
    const [u,v,w]=origin,tx=.52*s*cos(rot),tz=.52*s*sin(rot),xx=-s*sin(rot)*sin(lean),zz=s*cos(rot)*sin(lean),yy=s*cos(lean)
    const l=(variant%2)*.5,d=variant<2?.5:0
    const shade=ski?0xdef0fb:equestrian&&variant===2?0xff8740:0xfff7e9
    leaves.tile([u-tx,v,w-tz],[u+tx,v,w+tz],[u+tx+xx,v+yy,w+tz+zz],[u-tx+xx,v+yy,w-tz+zz],shade,[l+.01,d+.014,l+.49,d+.488],lum)
   }
   const n=pine?17:12
   for(let k=0;k<n;k++){
    const r=k/n,t=pine?.28+.59*r:.31+.4*r
    const from=axis(t),theta=k*2.4+angle,len=h*(pine?.24*(1-r)+.055:.235+rand()*.18)
    const to=[from[0]+cos(theta)*len,from[1]+h*(pine?.018:.18+rand()*.095),from[2]+sin(theta)*len]
    bark.rod(from,to,h*.012,h*.0031,brown,5)
    for(let j=0;j<3;j++){
     const size=h*(pine?.38-r*.139:.445)*(1+rand()*.19)
     spray(j===2?from:to,size,theta+j*1.79,rand()+.36,.85+r*.46+rand()*.38)
    }
   }
   for(let i=0;i<4;i++)spray(axis(pine?.84:.796),h*.31,i*1.63,.54,1.5)
  }
  const beds=[]
  for(let k=0;!duel&&k<410&&beds.length<(ski?106:equestrian?62:29);k++){
   const th=rand()*TAU,rr=(ski?13:equestrian?16:10)+rand()*(ski?24:equestrian?15:12)
   let u=cos(th)*rr,v=sin(th)*rr
   if(ski&&hypot(u+8,v+18)<8.4)continue
   if(ground(u,v)+a.y<.6||beds.some(pt=>hypot(pt[0]-u,pt[1]-v)<3.4))continue
   if((abs(u)<5&&v>0)||ski&&abs(u)<10&&v>0||duel&&abs(u)<7&&v<4||equestrian&&abs(u)<12&&v<0)continue
   beds.push([u,v]);cypress(u,v,(ski?3.8:4.4)+rand()*(ski?5:4),ski?1:equestrian?rand()<.67?3:2:rand()<.38?2:1)
  }
  // A slope of seed heads catching low sunlight. All blades share one draw.
  for(let k=0;k<(ski?500:equestrian?4000:2250);k++){
   const u=(rand()-.5)*2*a.radius,v=(rand()-.5)*2*a.radius
   const d=hypot(u,v)
   if(d<(equestrian?6.5:8.1)||d>a.radius||abs(u)<2.8&&v<3)continue
   const y=ground(u,v)-.085
   if(y+a.y<.3||duel&&(bridgeAt(u,v)!=null||hypot(u-16,v+4)<5.86||hypot(u+15,v+15)<2.8||hypot(u-1,v-17.3)<5.9)||equestrian&&abs(u)<8.2&&v< -7&&v> -14)continue
   let th=rand()*TAU,h=(duel?.93:.54)*(.45+rand()*.79)
   for(let i=0;i<4;i++){
    const angle=th+i*1.41,r=h*(.13+rand()*.43),x=u+r*cos(angle),z=v+r*sin(angle)
    const top=[x+.1,y+h*(.65+rand()*.6),z+.055]
    const color=ski?0x7792a0:duel?0xc4b262:rand()>.4?0x86903c:0xd2ad45
    field.tile([u-.023,y,v],[u+.023,y,v],[top[0]+.007,top[1],top[2]],[top[0]-.007,top[1],top[2]],color,undefined,.79+.37*rand())
    if(i===1&&rand()<.65)field.tile([top[0]-.037,top[1],top[2]],[top[0]+.04,top[1],top[2]],[top[0]+.153,top[1]+h*.32,top[2]+.08],[top[0]+.11,top[1]+h*.32,top[2]+.08],ski?0xedf9ff:duel?0xffeac5:0xffda66)
   }
  }
  if(duel){
   movers.push(skyCourt({root,b,flame,ground,cypress,time,night,scene,a,obstacle,leaves,light}))
   const slate=0x385263,jade=0x89dedf
   b.pivot(0,0,-5.8);gate(b,2.65);b.pivot()
   name(a.name,0,4.88,-5.472,1.79,.61)
   for(let s of [-1,1])for(let m of [1,1.82])obstacle(s*2.65*m,-5.8,.53,5.5)
   b.pivot(0,-.31,-13.6);pavilion(b,0,5.6,4.45,4.63,false,slate);b.pivot()
   for(let r of [2.89,3.19,6.25,6.38,7.46])b.band(0,.082,0,r,.046,r>6?gold:0x7dbdb8,128)
   for(let j=0;j<16;j++){
    const th=j*TAU/16,x=sin(th)*6.98,z=cos(th)*6.98
    b.pivot(x,.087,z,th)
    for(const sign of [-1,1])b.path([[0,0,-.32],[sign*.21,0,.03],[0,0,.29]],.021,gold)
    b.pivot()
    if(j%2===1){lampPost(b,x,0,z,1.4,.9);flame.ball(x,1.62,z,.18,.26,.18,0xffb548)}
   }
   for(const s of [-1,1]){
    for(let i=0;i<4;i++){
     let x=s*(4.15+i*.73),z=-3.6+2.15*i,base=ground(x,z)
     banner(x,base,z,s>0?.18:PI-.18,i%2?0x1c6775:ruby)
    }
   }
   const u=-3.77,v=-1.96
   b.pivot(u,.04,v,.43)
   b.pole(0,0,0,.68,.9,slate,.65,8);b.pole(0,.53,0,.083,.75,gold,.76,8)
   for(let s of [-1,1]){
    const edge=[.025*s,.56,0],tip=[.34*s,3.5,0]
    for(let h of [-1,1])b.tile(edge,tip,[0,3.63,.128*h],[0,.63,.009*h],h*s>0?0xe5fcff:0x53999f)
    b.path([[0,3.52,0],[s*.37,3.55,0],[s*.69,3.32,0],[s*.82,3.46,0]],.087,gold)
   }
   b.pole(0,3.54,0,.95,.099,slate,.099)
   for(let n=0;n<6;n++)b.pole(0,3.71+n*.119,0,.037,.108,gold)
   b.ball(0,4.51,0,.156,.18,.156,jade)
   for(let k=0;k<2;k++)for(let n=0;n<6;n++){
    let s=k?1:-1
    b.path([[s*.11,4.49,0],[s*.29,4.37,.083],[s*.45,3.94+n*.01,.15],[s*(.58+n*.021),3.63+n*.04,.13]],.019,k?ruby:0xc54328)
   }
   for(let n=0;n<12;n++){
    const h=.96+n*.206,d=.012+(h-.72)*.039
    b.ball(0,h,d,.018+n*.002,.057,.014,gold,6,5)
   }
   b.pivot();obstacle(u,v,.89,4.66)
   markers.push([a.id,u+a.x,a.y+2.8,v+a.z,'守山古剑'])
  }
  if(equestrian){
   const board=0x803c24
   b.cub(0,-.86,-10.1,14.99,1.74,5.04,0x876344)
   b.pivot(0,-.12,-10.1)
   for(const u of [-7,-3.5,0,3.5,7]){
    for(const v of [-2.2,2.2]){
     b.pole(u,-1,v,4.62,.131,board)
     b.cub(u,.22,v,.48,.48,.48,stone)
     if(v>0)lantern(b,u,2.98,v,.83)
    }
    for(let m=1;m<=2;m++)b.cub(u,m*.52,0,.114,.141,4.44,board)
   }
   for(let k=0;k<7;k++)b.cub(0,.26+.42*k,-2.2,14.09,.28,.1,board)
   b.cub(0,3.44,2.24,14.49,.38,.25,board)
   b.cub(0,3.43,2.43,3.32,.89,.154,gold)
   b.cub(0,3.43,2.51,3.25,.821,.07,ink)
   roof(b,3.67,8.18,2.99,1.96,0x395967,.83)
   b.pivot();name(a.name,0,3.32,-7.51,2.58,.74)
   for(const [i,x] of [-5.28,-1.73,1.73,5.26].entries()){
    const horse=mounts(i),obj=horse.group
    obj.position.set(x,ground(x,-8.6)+.046,-8.6);obj.rotation.y=PI+x*.064
    root.add(obj);obstacle(x,-8.6,1.1,2.8)
    movers.push((t,dt,still)=>{if(root.visible&&root.userData.near)horse.step(t+x,dt,'horse',0,0,0,still)})
   }
   markers.push([a.id,a.x+1.73,a.y+1.53,a.z-7.82,'枫林马厩'])
   for(const s of [-1,1])for(let i=-3;i<=5;i++){
    const x=s*10.8,z=i*3.1,y=ground(x,z)
    b.cub(x,y+.55,z,.145,1.24,.145,board);b.cub(x,y+1.19,z,.2,.115,.2,gold)
    if(i===-3||i===1||i===5)banner(x,y,z,s>0?0:PI,ruby)
    if(i===5||i===0)continue
    for(const h of [.47,.87])b.rod([x,y+h,z],[x,ground(x,z+3.1)+h,z+3.1],.071,.071,0x9b4b29)
   }
  }
  if(ski){
   const dark=0x263f51,snow=0xe5faff
   for(const d of [-1,1]){
    let u=d*4.15,v=4.2
    b.pole(u,-.42,v,5.25,.23,dark,.18)
    b.pole(u,4.78,v,.34,.29,gold,.11)
    for(let j=0;j<4;j++)b.pole(u,j*1.03,v,.18,.25,ruby)
    banner(u*1.32,.01,v,d<0?PI:0,0xbd3822)
    obstacle(u,v,.54,5.11)
    for(let i=1;i<7;i++){
     let z=4.1+i*3.27,x=u+sin(z*.19)*1.64
     let y=ground(x,z)
     b.pole(x,y-.45,z,2.79,.058,d>0?0xc9361f:0x127eb7)
     b.ball(x,y+2.33,z,.089,.107,.089,gold)
    }
   }
   // Icicles under the eaves and wind-sculpted banks at the trailhead.
   for(let j=0;j<116;j++){
    const x=rand()*9.31-4.65,l=.038+rand()**3*.42
    if(abs(x)<1.68)continue
    b.pole(x,4.31-l,4.11,l,.004,0xc6e7fa,.015+.061*l,5)
   }
   for(let s of [-1,1]){
    for(let j=0;j<28;j++){
     const x=s*(5.8+rand()*5.25),z=-1.5+rand()*17
     b.ball(x,ground(x,z)-.28,z,.58+.57*rand(),.35+rand()*.35,.85+rand()*.7,0xccdfed,11,7)
    }
   }
   b.cub(0,4.48,4.2,9.3,.34,.31,dark)
   b.cub(0,4.69,4.2,9.46,.135,.39,snow)
   b.cub(0,4.16,3.99,3.52,1,.144,gold)
   b.cub(0,4.16,3.906,3.44,.92,.1,dark)
   name(a.name,0,4.16,3.827,2.69,.85,PI)
   for(let d of [-1,1])lantern(b,d*3.11,3.61,4.21,1.26)
   markers.push([a.id,a.x,a.y+4.17,a.z+3.9,'雪线山门'])
   b.pivot(7.66,0,-3.29,-.83)
   pavilion(b,0,3.44,2.46,3.47,true,0x3d6778)
   roof(b,4.13,4.19,3.24,1.63,snow,.52);b.pivot();obstacle(7.66,-3.29,2.36,5.5)
   for(let i=0;i<2;i++){
    const x=-7.56-i*1.56,high=z=>10.11-.63*z-1.7*sin((z+14)*PI/42)
    const pts=Array.from({length:32},(_,j)=>[x,high(j-13),j-13])
    b.path(pts,.035,dark)
    for(let z of [-8,5,15]){
     const y=ground(x,z)
     b.pole(x,y-.38,z,high(z)-y+.39,.088,dark)
    }
    if(i===0)for(let j=0;j<4;j++){
     let carrier=new Batch()
     carrier.rod([-.78,0,0],[.78,0,0],.057,.057,gold);carrier.pole(0,-1.68,0,1.68,.052,dark)
     carrier.cub(0,-1.69,0,1.61,.22,.73,ruby)
     carrier.cub(0,-1.43,-.31,1.61,.58,.13,dark)
     const car=carrier.mesh();root.add(car)
     movers.push((t,dt,still)=>{
      const z=((still?0:t*.73)+j*7.7)%30.8-13
      car.position.set(x-.78,high(z),z);car.rotation.z=still?0:sin(t*1.3+j)*.069
     })
    }
   }
  }
  const plastic=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  plastic.onBeforeCompile=s=>{
   s.uniforms.eve=night
   s.fragmentShader='uniform float eve;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float gold=step(.69,vColor.r)*step(.21,vColor.g)*step(vColor.b,.28);
    float red=step(.61,vColor.r)*step(vColor.g,.138);
    totalEmissiveRadiance+=eve*(vec3(1.,.51,.13)*gold*.48+vec3(.69,.044,.009)*red*.46);`)
  }
  const leafMat=new T.MeshLambertMaterial({map:foliage,vertexColors:true,alphaTest:.52,side:T.DoubleSide})
  function breeze(m,amt){
   m.customProgramCacheKey=()=>String(amt)+a.id
   m.onBeforeCompile=s=>{
    s.uniforms.breeze=time
    s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     transformed.x+=sin(breeze*1.72+position.x*.86+position.z*.52)*${amt}*uv.y;
     transformed.z+=sin(breeze*2.27+position.y*2.21+position.x*.57)*${amt}*uv.x;`)
    if(m===leafMat&&ski)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float powder=smoothstep(.13,.46,diffuseColor.g*.71+(vMapUv.y-.5)*.69);
     diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.66,1.02,1.32),vec3(.72,.88,.97)*vColor.rgb,powder);`)
   }
   return m
  }
  const stem=bark.mesh(),limbs=leaves.mesh(breeze(leafMat,.075),true,true)
  const woven=new T.MeshLambertMaterial({map:bannerCloth(a.sign),side:T.DoubleSide,vertexColors:true})
  breeze(woven,.14)
  const prior=woven.onBeforeCompile
  woven.customProgramCacheKey=()=>'banner'+a.id
  woven.onBeforeCompile=s=>{
   prior(s)
   s.vertexShader=s.vertexShader.replace('*0.14*uv.y','*0.14*uv.x')
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     float thread=1.-smoothstep(.076,.43,diffuseColor.r/max(.001,vColor.r));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.25),thread*.96);`)
  }
  const winds=silk.mesh(woven)
  const grass=field.mesh(breeze(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),.092),false,true)
  root.add(b.mesh(plastic),winds,grass,stem,limbs)
  if(flame.pos.length)root.add(flame.mesh(new T.MeshBasicMaterial({vertexColors:true}),false,false))
  if(duel)movers.push(skyCamera(root,a))
  groups.push({root,a,grass})
 }
 return {blocks,markers,step(p,t,dt,evening,still){
  time.value=still?0:t;night.value=evening
  for(let {root,a,grass} of groups){
   const d=hypot(a.x-p.x,a.z-p.z)
   root.userData.near=d<69
   root.visible=d<220
   grass.visible=d<63
  }
  for(let fn of movers)fn(t,dt,still,p)
 }}
}
