import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,random,mix,clamp} from './atlas.js'
import {dorsal} from './celestial.js'
import {bank,arcade,motes,lights,beaconBeam} from './whale-terrace.js'

const {sin,cos,PI,sqrt,abs}=Math
function gulls(){
 const group=new T.Group(),body=new Batch(),feathers=new Batch()
 body.ball(0,0,0,.194,.067,.077,0xfff7de,10,6)
 body.ball(-.143,.049,0,.068,.063,.059,0xfff9ed,9,6)
 body.rod([-.186,.043,0],[-.28,.032,0],.022,.002,0xffa63a)
 body.rod([.093,0,0],[.281,.016,0],.069,.026,0xe1ebed)
 for(const side of [-1,1]){
  body.ball(-.171,.062,side*.051,.012,.012,.007,0x19334a,6,4)
  const edge=(i,k)=>{
   const u=i/12
   return [.08*sin(u*3.74)+.251*u*u+.11*(k-.61)*2*(1-u*u),.115*sin(u*4.2)-.023*k,side*(.033+.705*u)]
  }
  for(let j=0;j<12;j++){
   for(let q=0;q<2;q++){
    const k=q*.5
    feathers.tile(edge(j,k),edge(j+1,k),edge(j+1,k+.5),edge(j,k+.5),j>=10?0x415465:q?0xe7edf2:0xfffce8)
   }
  }
 }
 const shape=body.mesh(null,false,false),wings=feathers.mesh(null,false,false)
 const wingTime={value:0}
 wings.material.onBeforeCompile=shader=>{
  shader.uniforms.flap=wingTime
  shader.vertexShader='uniform float flap;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float extent=abs(position.z);
    transformed.y+=extent*(.14+.31*cos(flap*4.6-extent*1.76));`)
 }
 const circle=[[-10.5,3.39,-.9,.88],[-8.97,3.94,-1.5,.62],[-12.21,.39,-1.04,.79],[6.36,4.02,-.81,.62]]
 for(const [x,y,z,f] of circle){
  const one=new T.Group()
  one.add(shape.clone(),wings.clone())
  one.position.set(x,y,z);one.scale.setScalar(f);group.add(one)
 }
 return {group,step(t){
  wingTime.value=t
  group.children.forEach((g,i)=>{
   const [x,y,z]=circle[i],phase=.43*t+i*4
   g.position.set(x+.82*cos(phase),y+.19*sin(phase*1.73),z+.56*sin(phase))
   g.rotation.set(.18*cos(phase),.89+.35*sin(phase),.12*sin(phase))
  })
 }}
}
// Small enough to travel on a whale. All dimensions in this file are whale-local.
export function tideTown(halo,leafMap){
 const group=new T.Group(),r=random(73519),b=new Batch(),light=new Batch(),water=new Batch(),ribbons=[]
 const silhouette=new Batch()
 const glow=motes(),lamps=lights(b,light,glow)
 const flock=gulls();group.add(flock.group)
 const pick=a=>a[Math.floor(r()*a.length)]
 const lime=[0x839f27,0xb7b83d,0xd7c652,0x65a13c],green=[0x335d2d,0x528333,0x68a342,0x448548],pink=[0xde72a0,0xff9fbc,0xffcfbd]
 const slate=0x254052,plaster=0xffe2b0,trim=0xf6c776,iron=0x473333,roof=0xc44122
 // Painted leaf sprays layered over the shaded crown. Separate seeding keeps the
 // shape of the village deterministic if leaf density changes.
 const leaves=new Batch(),sprout=random(1143)
 function spray(x,y,z,size,gold=false,blossom=false){
  const a=sprout()*TAU,dx=cos(a)*size*.61,dz=sin(a)*size*.61,i=size*(sprout()-.41)
  const lift=size*(.72+sprout()*.41),lx=-sin(a)*i,lz=cos(a)*i
  const u=blossom?.01:.51
  const tint=gold?new T.Color(2.21,1.46,.68):blossom?new T.Color(1.19,.65,.81):new T.Color(.92,1.2,1.36)
  leaves.tile([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx+lx,y+lift,z+dz+lz],[x-dx+lx,y+lift,z-dz+lz],tint,[.01,u,.49,u+.48])
 }
 const crest=x=>dorsal(x)+.17+Math.sin(clamp((x+2.49)/9)*PI)*.46
 function patch(x,y,z,w,h,d,c,n=7){
  // One shared vertex at each pole. At this scale a scalloped double
  // ring gives foliage a cleaner silhouette than overlapping UV spheres.
  const rows=n>5?3:2
  const peak=b.dot(x,y+h,z,c),base=b.dot(x,y-h,z,c,0,0,.71)
  for(let k=0;k<rows;k++){
   const t=PI*(k+1)/(rows+1)
   const start=b.pos.length/3
   for(let i=0;i<n;i++){
    const a=TAU*i/n+.23*k,dx=sin(t)*cos(a),dz=sin(t)*sin(a)
    const j=b.dot(x+dx*w,y+h*cos(t),z+dz*d,c,0,0,.908+.166*cos(t)),p=start+(i+1)%n
    if(!k)b.ix.push(peak,p,j)
    else b.ix.push(j,p,j-n,p,p-n,j-n)
    if(k===rows-1)b.ix.push(base,j,p)
   }
  }
 }
 // A stone skirt follows the curve of the spine. Roots and flowering vines break the rim.
 for(let i=0;i<=34;i++){
  let x=-2.45+i*.26,width=bank(x),y=crest(x)
  patch(x,y-.47,0,.63,.62,width*1.04,0x57675a)
  patch(x,y-.22,0,.63,.43,width,0x507734)
  for(let sign of [-1,1]){
   let z=sign*width,c=pick(green)
   patch(x,y-.6,z*.66,.32+r()*.22,.54+r()*.14,.434,pick([0x3f6461,0x506657,0x36504e,0x525f50]))
   patch(x,y-.205,z*.73,.37,.33+r()*.13,.497,c)
   for(let j=0;j<7;j++){
    const q=sprout(),v=sign*(width+.21+sprout()*.16)
    spray(x+.18*(sprout()-.5),y-.243+q*.331,v,.226+sprout()*.248,q>.72,j===3)
   }
   if(i%5===1){
    for(let j=0;j<8;j++)spray(x+.25*sprout(),y-.02*sprout(),sign*(width-.13*sprout()),.39,false,true)
   }
   for(let k=0;k<4;k++)patch(x+(r()-.5)*.43,y+.03+r()*.12,z*(.48+.52*r()),.19,.08+r()*.11,.24,pick(lime),5)
   if(r()<.3){
    for(let j=0;j<5;j++)patch(x+r()*.31,y+.08+r()*.14,z*.91+r()*.21,.086,.077,.092,pick(pink),5)
   }
   if((i===12||i===21||i===22||i===29||i===8)){
    for(let k=0;k<4;k++){
     let len=.4+r()*.74,dx=x+(k-1.5)*.12
     for(let j=0;j<=8;j++){
      let rad=.092-j*.009
      let zz=z+sign*(.23+sin(j*.34)*.14)
      patch(dx+.034*sin(j*.7),y+.12-j*len/8,zz,rad,rad*1.5,rad,pick([0xb25694,0x9c60a3,0xff97c5,0xd575b7]),4)
      spray(dx,y+.018-j*len/8,zz+sign*.09,.12+rad*1.1,false,true)
     }
    }
   }
  }
 }
 arcade(b,crest,spray)
 // Only the skyline and the colour breaks are legible at sea. Merge the
 // parapet, masonry, roof profiles and lighthouse into one distant mesh.
 for(let i=0;i<20;i++){
  const left=-2.54+i*.455,right=left+.455
  const edge=(x,sign,h)=>[x,crest(x)+h,sign*(bank(x)+.207)]
  silhouette.tile(edge(left,-1,.074),edge(right,-1,.074),edge(right,1,.074),edge(left,1,.074),0x6a9844)
  for(let side of [-1,1])silhouette.tile(edge(left,side,.074),edge(right,side,.074),edge(right,side,-1.019),edge(left,side,-1.019),0x826c46)
 }
 // A little path of honey-coloured flagstones winds round the great oak.
 for(let j=0;j<26;j++){
  const x=-.712+j*.236,z=.116+.51*Math.exp(-((x-1.59)**2)*1.14)
  b.cub(x,crest(x)+.167,z,.197,.057,.281,j%2?0xc5ab78:0xdfbc84,sin(j*.71)*.26)
 }
 function home(x,z,a,w,h){
  const y=crest(x)+.05,t=w*.38,l=w*.56,red=pick([0xae3619,0xc04925,0xde622a])
  silhouette.pivot(x,y,z,a)
  silhouette.cub(0,h*.46,0,w,h*1.07,w*.78,plaster)
  silhouette.pole(0,h,0,t*.936,w*.813,red,.167,4)
  silhouette.pivot()
  b.pivot(x,y,z,a)
  const panel=(x,y,z,w,h,c)=>b.tile([x-w*.5,y-h*.5,z],[x+w*.5,y-h*.5,z],[x+w*.5,y+h*.5,z],[x-w*.5,y+h*.5,z],c)
  b.cub(0,h*.46,0,w,h*1.1,w*.78,pick([0xffe4b0,0xfff2cb,0xe8c496]))
  b.cub(0,h,0,w*1.14,.05,w*.9,iron)
  b.cub(0,h*.89,0,w*1.032,h*.04,w*.81,0xe3a675)
  for(let f of [-1,1]){
   // A gently upswept hip, with a dark return under its gilded edge.
   const eave=u=>[l*u,h+.18*t*u**4,f*t*1.32]
   const ridge=u=>[l*.65*u,h+t*(.811+.061*u**4),0]
   const shade=u=>{const [x,y,z]=eave(u);return [x,y-.043,z]}
   for(let i=0;i<6;i++){
    const u=i/3-1,v=(i+1)/3-1
    b.tile(eave(u),eave(v),ridge(v),ridge(u),red,undefined,i%2?.92:1.03)
    b.tile(eave(u),eave(v),shade(v),shade(u),0x693222)
    b.rod(eave(u),ridge(u),.011,.013,0xec8b50,4,false)
   }
   b.rod(eave(1),ridge(1),.015,.014,0xffb065,4,false)
   b.tile([f*l,h,-1.32*t],[f*l,h,1.32*t],[f*l,h+.18*t,1.32*t],[f*l,h+.18*t,-1.32*t],iron)
   b.tile([f*l,h+.18*t,-1.32*t],[f*l,h+.18*t,1.32*t],ridge(f),ridge(f),roof)
   b.rod(ridge(f),[f*l*.81,h+t*1.015,0],.035,.021,0xffc473,6)
   for(const j of [-1,1])panel(j*w*.472,h*.47,f*w*.399,w*.038,h,0x764027)
   panel(0,h*.792,f*w*.41,w,.026,0x905538)
   for(let j of [-1,0,1]){
    const door=j===0
    panel(j*w*.316,h*(door?.32:.6),f*w*.397,w*.155,h*(door?.64:.31),slate)
    if(!door){
     light.cub(j*w*.316,h*.59,f*w*.419,w*.085,h*.19,.022,trim)
     panel(j*w*.316,h*.59,f*w*.444,w*.014,h*.215,iron)
     b.cub(j*w*.316,h*.45,f*w*.426,w*.21,h*.048,.055,0x9e5031)
     b.tile([j*w*.316-w*.06,h*.587,f*w*.447],[j*w*.316+w*.06,h*.587,f*w*.447],[j*w*.316+w*.06,h*.613,f*w*.447],[j*w*.316-w*.06,h*.613,f*w*.447],iron)
    }else{
     panel(0,h*.34,f*w*.42,w*.119,h*.57,0x85432a)
     b.ball(.037,h*.32,f*w*.45,.012,.012,.012,trim,5,4)
    }
   }
   b.cub(f*w*.506,h*.6,0,.028,h*.32,w*.16,slate)
  }
  b.cub(0,h+t*.815,0,l*1.287,.04,.042,0xf89241)
  b.cub(-w*.28,h+t*.62+.161,-t*.3,.138,.035,.136,iron)
  glow.lamp(x+sin(a)*w*.419,y+.632*h,z+cos(a)*w*.419,.369)
  b.cub(-w*.28,h+t*.62,-t*.3,.1,.32,.1,plaster)
  b.pivot();light.pivot()
 }
 for(let row of [[-2.06,.15,-.37,.65,.42],[-.46,1.05,-.42,.8,.69],[.61,1.24,.31,.64,.47],[2.65,1.1,-.14,.93,.77],[3.71,1.29,.18,.84,.62],[4.7,.87,-.34,.76,.48],[5.64,.32,-.6,.64,.58],[4.29,-.29,.7,.82,.75],[3.06,-1.18,.5,.97,.81],[2,-1.22,-.18,.72,.54],[.41,-1.06,.53,.65,.63],[-.42,-.87,-.27,.76,.54]]){
  light.pivot(row[0],crest(row[0])+.05,row[1],row[2]);home(...row)
 }
 for(let [x,z] of [[-2.48,-.3],[-.03,.49],[1.28,1.15],[3.15,.85],[4.88,-.61],[5.24,.53],[5.81,-.19],[.87,-1.2]]){
  let y=crest(x)
  b.pole(x,y,z,.85,.053,0x593d2d)
  patch(x,y+.61,z,.135,.58,.13,0x1e6345)
  patch(x,y+.91,z,.08,.46,.08,0x31814d)
 }
 // Sunrise oak. The boughs fork toward flat overlapping leaf masses.
 const oak=[1.58,crest(1.58),-.09],root=[1.92,oak[1]+.82,-.09]
 const trunk=(a,c,p,q)=>b.rod(a,c,p,q,0x60422a,8)
 trunk(oak,root,.39,.262)
 silhouette.pole(oak[0],oak[1],oak[2],2.11,.29,0x644027,.37,7)
 for(let i=0;i<9;i++){
  let a=i*2.4
  trunk([oak[0]+cos(a)*.81,oak[1],oak[2]+sin(a)*.72],[1.74,oak[1]+.45,-.09],.04,.19)
 }
 for(let i=0;i<16;i++){
  let a=i*2.4,u=sqrt((i+.23)/16),end=[2.19+cos(a)*2.12*u,oak[1]+2.68-.78*u*u+r()*.45,sin(a)*1.67*u]
  const split=[mix(root[0],end[0],.181),root[1]+.248+.35*cos(a),end[2]*.17]
  const elbow=[mix(root[0],end[0],.585+.106*cos(a)),end[1]-.41+.169*sin(a),end[2]*.68]
  trunk(root,split,.126,.115);trunk(split,elbow,.112,.066);trunk(elbow,end,.075,.027)
  let [x,y,z]=end
  patch(x,y,z,.61,.21,.52,pick(green))
  for(let k=0;k<8;k++){
   const angle=TAU*k/8
   spray(x+.492*cos(angle),y-.43-.14*sprout(),z+.426*sin(angle),.639,x>2.5&&k%2===0)
  }
  for(let k=0;k<29;k++){
   let a=sprout()*TAU,d=sprout()*.89
   spray(x+cos(a)*d,y-.23-d*.26+sprout()*.48,z+sin(a)*d,.7+sprout()*.46,x+cos(a)*d>2.43||k%9===1)
  }
  for(let j=0;j<15;j++){
   let f=r()*TAU,d=sqrt(r()),lit=cos(f)*d+x*.37
   let k=pick(lit>1.05?lime:green)
   let p=x+cos(f)*d*.78,q=y+.31-d*d*.29+r()*.23,v=z+sin(f)*d*.69
   spray(p,q-.39,v,.74,lit>1.3)
   if(j<3)patch(p,q-.14,v,.28,.18,.24,k,5)
  }
 }
 // Flowering boughs on the outer terrace soften the line of the roofs.
 for(const [px,pz,sz] of [[-2.13,-.39,.69],[5.14,-.563,1],[1.54,1.529,.73]]){
  const y=crest(px)
  trunk([px,y,pz],[px+.104,y+sz*.864,pz],.078,.041)
  for(let k=0;k<5;k++){
   const x=px+.104+sz*.33*cos(k*2.4),z=pz+sz*.258*sin(k*2.4),h=y+sz*(1.08+.16*sin(k))
   trunk([px+.104,y+sz*.701,pz],[x,h,z],.031,.018)
   for(let j=0;j<12;j++)spray(x+sz*.284*(sprout()-.5),h-.176+sz*.25*sprout(),z+sz*.31*(sprout()-.5),sz*(.271+.259*sprout()),false,true)
  }
 }
 const lx=-1.23,ly=crest(lx),lz=-.04
 b.pivot(lx,ly,lz);light.pivot(lx,ly,lz)
 for(const [y,h,w,v,c] of [[-.1,.25,.54,.46,slate],[.13,.65,.467,.408,plaster],[.78,.48,.408,.365,roof],[1.26,.72,.365,.304,0xffefca],[1.98,.16,.304,.47,slate],[2.14,.07,.46,.46,trim],[2.21,.12,.31,.303,roof],[2.69,.074,.389,.39,slate],[2.76,.31,.43,.035,roof],[3.06,.34,.025,.021,iron]])b.pole(0,y,0,h,w,c,v,20)
 for(const [y,h,w,v,c] of [[.03,.75,.47,.41,plaster],[.78,.48,.41,.35,roof],[1.26,.82,.35,.321,plaster],[2.08,.161,.469,.469,slate],[2.24,.43,.292,.288,trim],[2.67,.39,.43,.049,roof]])silhouette.pole(lx,ly+y,lz,h,w,c,v,10)
 for(const [h,r,tint] of [[.195,.481,0x905638],[.773,.422,0xe5af6d],[1.249,.372,0xa23822],[1.925,.331,trim],[2.694,.4,trim]])b.pole(0,h,0,.031,r,tint,r,24)
 b.cub(0,.394,.461,.183,.419,.037,iron)
 b.cub(0,.39,.486,.133,.366,.019,0x8c4427)
 b.cub(0,.641,.47,.245,.044,.137,trim)
 b.cub(0,.195,.52,.257,.094,.178,slate)
 b.ball(.037,.392,.494,.021,.022,.019,trim,7,3)
 for(let i=0;i<16;i++){
  const a=TAU*i/16
  b.pole(.45*cos(a),2.2,.45*sin(a),.184,.012,slate,.012,4)
  b.rod([.45*cos(a),2.38,.45*sin(a)],[.45*cos(a+PI/8),2.38,.45*sin(a+PI/8)],.016,.016,iron,5)
  if(i%2) b.pole(.29*cos(a),2.26,.29*sin(a),.45,.024,iron)
  if(i%4===1){
   b.cub(.426*sin(a),.456,.426*cos(a),.119,.243,.053,slate,a)
   b.cub(.323*sin(a),1.64,.323*cos(a),.107,.209,.06,slate,a)
   light.cub(.358*sin(a),1.66,.358*cos(a),.061,.137,.014,trim,a)
   b.cub(.352*sin(a),1.53,.352*cos(a),.139,.026,.078,0xdb9050,a)
   b.cub(.359*sin(a),1.67,.359*cos(a),.101,.019,.019,iron,a)
  }
 }
 light.pole(0,2.31,0,.4,.278,0xffe66b,.278,16)
 b.ball(0,3.085,0,.073,.099,.073,trim)
 b.pivot();light.pivot()
 // Hanging lanterns light both sides of the oak.
 lamps.line([lx+.36,ly+2.35,lz+.21],[1.86,oak[1]+1.81,1.11],7,.57)
 lamps.line([2.26,oak[1]+1.76,-.7],[5.35,crest(5.35)+1.11,-.249],6,.493)
 lamps.line([1.65,oak[1]+1.79,.68],[4.233,crest(4.233)+1.08,.951],6,.49)
 for(const [x,z] of [[5.36,-.25],[4.23,.95]]){
  b.pole(x,crest(x),z,1.126,.022,iron,.021,6)
  b.ball(x,crest(x)+1.126,z,.049,.055,.049,trim,6,4)
 }
 const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 stone.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 village;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n village=position;')
  s.fragmentShader='varying vec3 village;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 v=floor(village*58.);
   float d=fract(sin(dot(v,vec3(13.2,91.15,31.3)))*31528.);
   float tint=1.+.115*d+.057*sin(village.y*93.+village.x*5.);
   diffuseColor.rgb*=tint*mix(.56,1.08,smoothstep(1.5,3.,village.y));
  `)
 }
 const leafMat=new T.MeshLambertMaterial({map:leafMap,vertexColors:true,alphaTest:.47,side:T.DoubleSide,emissive:0x171507})
 const leafGroup=leaves.mesh(leafMat,false,true)
 group.add(b.mesh(stone),leafGroup,light.mesh(new T.MeshBasicMaterial({vertexColors:true}),false,false))
 const beacon=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffb64c,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 beacon.position.set(lx,ly+2.5,lz);group.add(beacon)
 function pennant(x,y,z,size){
  let g=new T.PlaneGeometry(size,.18*size,16,1)
  const paint=new T.MeshLambertMaterial({color:size>1?0xde3d22:0xfe8634,side:T.DoubleSide})
  paint.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 fabric;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fabric=uv;')
   s.fragmentShader='varying vec2 fabric;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 q=abs((fabric-vec2(.14,.5))*vec2(6.,1.));
     float hem=step(.426,q.y)+step(fabric.x,.028);
     float stamp=step(abs(q.x+q.y-.274),.071);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.636,.154),clamp(hem+stamp,0.,1.));
    `)
  }
  let flag=new T.Mesh(g,paint)
  flag.position.set(x,y,z);group.add(flag)
  ribbons.push({size,attr:g.attributes.position})
 }
 pennant(lx,ly+3.29,lz,1.61);pennant(lx,ly+3.17,lz,.89)
 // Streams break apart toward the tips. Speed accelerates as the falling water thins.
 for(const [x,z,length] of [[-.05,1.72,5.74],[1.45,2,4.7],[4.14,1.87,4.4],[5.41,1.34,3.2],[.37,-1.89,4.91],[3.33,-1.94,5.04],[4.86,-1.55,3.4]]){
  glow.spray(x,crest(x)+.15,z,length)
  for(let i=0;i<12;i++){
   let off=r(),width=.018+r()*.061,len=length*(.66+r()*.47),u=x+(r()-.5)*.57,v=z+(r()-.5)*.16
   const f=(j,d)=>{
    const t=j/15,h=t*t
    return [u+d*width*(1-.65*t)+h*1.03,crest(x)+.12-h*len,v+Math.sign(v)*(1.74*t-.62*h+.06*sin(t*5+off))]
   }
   // Share both bank vertices between neighbouring sections of the stream.
   const tint=i<7?0xccf6fb:0xffffff
   for(let j=0;j<=15;j++){
    const left=water.dot(...f(j,-1),tint,off,j/15)
    const right=water.dot(...f(j,1),tint,off+.15,j/15)
    if(j)water.ix.push(left-2,right-2,right,left-2,right,left)
   }
  }
 }
 const currents=water.mesh(new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{t:{value:0},night:{value:0}},
  vertexShader:`uniform float t;varying vec2 coord;varying vec3 tint;
    void main(){
     coord=uv;tint=color;
     vec3 p=position;
     p.x+=.113*uv.y*uv.y*sin(t*2.+uv.x*5.+p.z);
     p.z+=.074*uv.y*sin(uv.y*19.-t*5.+uv.x*4.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`uniform float t;uniform float night; varying vec2 coord;varying vec3 tint;
    void main(){
     float f=coord.y*39.-t*8.+coord.x*7.;
     float s=.304+.35*pow(abs(sin(f)),6.)+.19*sin(f*.39)+.144*sin(coord.x*39.+f*.11);
     float lace=smoothstep(.67,.97,sin(f+sin(coord.x*21.)));
     vec3 color=tint*mix(vec3(.679,.95,1.),vec3(.143,.461,.79),night)+lace*vec3(.244,.278,.246);
     gl_FragColor=vec4(color,max(.0,s)*(1.-smoothstep(.34,.994,coord.y)));
     #include <colorspace_fragment>
    }`}),false,false)
 const flow=currents.material.uniforms
 group.add(currents,glow.create(flow.t,flow.night))
 const lamp=beaconBeam(lx,ly+2.5,lz)
 group.add(lamp.beam)
 const assembly=new T.LOD(),distant=new T.Group()
 distant.add(silhouette.mesh(null,false,false),leafGroup.clone(),currents.clone())
 assembly.addLevel(group,0);assembly.addLevel(distant,81,.11);distant.visible=false
 return {group:assembly,step(whale,t,night,reduced){
  assembly.position.copy(whale.position);assembly.quaternion.copy(whale.quaternion);assembly.scale.copy(whale.scale)
  if(reduced)t=0
  lamp.step(t,night)
  flock.step(t)
  leafGroup.position.x=.019*sin(t*1.6)
  leafGroup.position.y=.008*cos(t*1.13)
  for(const {attr,size} of ribbons){
   for(let i=0;i<34;i++){
    let p=(i%17)/16
    attr.setXYZ(i,p*size,size*((i>16?-.097:.05)*(1-p*.82)-.26*p+.059*sin(10*p-5*t)*p),.15*sin(9*p-4*t)*p)
   }
   attr.needsUpdate=true
  }
  beacon.scale.setScalar(1.5+(night+.1)*(2.82+.64*sin(t*2.4)))
  flow.t.value=t;flow.night.value=night
 }}
}
