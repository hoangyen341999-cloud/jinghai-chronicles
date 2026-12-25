import {stroma,lidState,lidProfile,eyeSection} from './whale-gaze.js'
import {station,dorsal} from './whale-profile.js'
import {stroke} from './whale-motion.js'
export {dorsal}
import * as T from 'three'
import {skinLight,cornea,finLight,enamel} from './whale-luster.js'
import {Batch} from './craft.js'
import {TAU,random,mix,clamp,smooth} from './atlas.js'
const {sin,cos,abs,PI,sqrt,acos,max,min,pow}=Math
const ramps=(a,b,x)=>smooth((x-a)/(b-a))
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
function shell(x,y,side,pad=0){
 const s=station(x)
 return [x,y,side*(s.w*sqrt(max(0,1-((y-s.cy)/s.h)**2))+pad)]
}
const ivory=0xffefcb,sky=0x9de9ef,brass=0xd58936,light=0xffd681,gold=0xfabf51
function node(parent,x=0,y=0,z=0){
 const part=new T.Group()
 parent.add(part);part.position.set(x,y,z)
 return part
}
function add(p,m,x=0,y=0,z=0){p.add(m);m.position.set(x,y,z);return m}
function satin(tint=0,emission=1){
 return new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:tint,emissiveIntensity:emission})
}
// Only one copy of each vertex per row. Mirrored meshes have opposite winding.
function quad(b,index,stride,flip=false){
 const a=index-stride-1,j=index-stride,k=index-1
 if(flip)b.ix.push(a,k,j,k,index,j)
 else b.ix.push(a,j,k,k,j,index)
}
function hull(group,skin,tide,moon,U=60,V=112){
 const b=new Batch()
 // Nose stations get extra samples to round the short upper lip.
 for(let i=0;i<=U;i++){
  const x=-9+20*(i/U)**1.57
  const a=station(x)
  const cutTint=new T.Color(a.cut,1,1)
  for(let j=0;j<V;j++){
   const phi=j*TAU/V,arc=min(j/V,1-j/V)*2
   const u=(x+9)/20,fold=(1-arc)*17.2*(.147+.912*ramps(.0,.391,u)+.84*u)+.196*sin(arc*12+u*6)
   const h=ramps(.0,.14,u)*ramps(.72,.32,u)*ramps(.0,.05,arc-a.cut)
   const swell=h*(.014-.038*pow(.5+.5*cos(TAU*fold),4))
   const y=a.cy+(a.h+swell)*cos(phi)
   // Bake soft occlusion into the vertices once for each LOD. This keeps
   // the folds and the village grounded without another dynamic shadow map.
   const lid=ramps(1.42,.47,((x+4.86)/.96)**2+((y-.88)/.634)**2)
   const joint=ramps(1.6,.42,((x+3.24)/1.18)**2+((y+.23)/.69)**2)
   const village=ramps(-3.35,-1.1,x)*ramps(7.44,5.61,x)*ramps(.453,.19,arc)
   cutTint.g=ramps(.0,.13,u)*ramps(.67,.35,u)*ramps(.591,.841,arc)
   cutTint.b=1-.283*lid-.38*joint-.409*village
   const p=b.dot(x,y,(a.w+swell)*sin(phi),cutTint,u,arc)
   if(i){
    const next=(j===V-1?p+1-V:p+1)
    b.ix.push(p-V,next-V,p,p,next-V,next)
   }
  }
 }
 for(let k of [0,1]){
  const tip=k*U*V
  for(let j=1;j<V-1;j++)b.ix.push(tip,tip+j+k,tip+j+1-k)
 }
 if(skin?.isMaterial)return add(group,b.mesh(skin,false,false))
 if(!skin){
  skin=new T.DataTexture(new Uint8Array([4,16,53,255]),1,1)
  skin.needsUpdate=true
 }
 const mat=satin();mat.map=skin
 mat.onBeforeCompile=s=>skinLight(s,tide,moon)
 return add(group,b.mesh(mat,false,false))
}


// Eye corners share endpoints with the lids. The lashes slide over a curved
// globe instead of squeezing an iris painted on a flat patch.
function expression(group,tide,moon,skin,sky){
 const b=new Batch(),slots=[],watch={value:new T.Vector4(0,0,0,1)}
 const columns=40
 for(const side of [-1,1]){
  // Draw the lens first. Both rims share its exact edges. The signed
  // coordinate in the vertex colour runs along each folded ribbon.
  for(const bank of [0,1,-1]){
   const rows=bank?lidProfile.length:11
   for(let j=0;j<=columns;j++){
    const u=-cos(PI*j/columns),section=eyeSection(u)
    for(let k=0;k<rows;k++){
     const f=k/(rows-1)
     const q=bank?section.lid(bank===1,k):section.globe(f)
     const {x,y,pad}=q,st=station(-4.86+x)
     const deep=(Y,w)=>side*(st.w*sqrt(max(0,1-((Y-st.cy)/st.h)**2))+w)
     const color=bank?new T.Color().setRGB(u,bank,lidProfile[k][0]):new T.Color().setRGB(f,1,1)
     const i=b.dot(-4.86+x,y,deep(y,pad),color,bank?.121:.5+x/1.58,bank?.5:.5+(y-.87)/1.58)
     slots.push({...q,i,deep,eye:!bank})
     if(k&&j)quad(b,i,rows)
    }
   }
  }
 }
 // Wrinkles cross the shoulder joint and tuck underneath the pectoral.
 const wrinkles=[[1.31,-.041,0x346a90],[1.19,.031,0x23547f],[1.13,.077,0x47719f],[1.05,.081,0x2a4665],[.94,.138,0x396084],[.873,.185,0x5e7fa3],[.782,.213,0x38547f],[.636,.123,0x172c44],[.397,-.013,0x173954]]
 for(const side of [-1,1])for(let j=0;j<=24;j++){
  const f=j/24*TAU
  for(const [k,[radius,pad,col]] of wrinkles.entries()){
   const y=sin(f)*(.353+.026*cos(3*f))*radius,x=cos(f)*.665*radius
   const i=b.dot(...shell(-3.244+x,-.208+y+.34*x,side,pad),col,.055+x*.043,.51+y*.53)
   if(j&&k)quad(b,i,wrinkles.length)
  }
 }
 // Mouth follows the snout around to the soft corner below the eye.
 for(const side of [-1,1]){
  const lip=[[-.093,-.012,0x2e7390],[-.064,.022,0x4493ae],[-.037,.026,0x284968],[-.01,.016,0x1e2d42],[.017,.019,0x191f36],[.034,.044,0x244876],[.077,.042,0x6a91b4],[.13,-.008,0x29467b]]
  for(let j=0;j<=40;j++){
   const t=j/40,angle=mix(.06,PI*.51,t),x=-9+3.45*(1-cos(angle)),cheek=station(x)
   const y0=mix(.749,.377,t*t)+.057*sin(PI*t)+.147*ramps(.859,.991,t)
   const width=ramps(1.02,.898,t)*ramps(0,.35,t)
   const deep=(y,pad)=>side*(cheek.w*sqrt(max(0,1-((y-cheek.cy)/cheek.h)**2))+pad)
   for(let [k,[dy,p,c]] of lip.entries()){
    let y=y0+dy*width,pad=p*width
    const i=b.dot(x,y,deep(y,pad),c,.016+t*.072,.31+dy)
    slots.push({i,deep,y,pad,amount:0,smile:.125*ramps(.691,1,t)})
    if(j&&k)quad(b,i,lip.length,side===1)
   }
  }
 }
 const lens=new T.MeshBasicMaterial({map:stroma(),side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false})
 lens.forceSinglePass=true
 const mesh=add(group,b.mesh(lens,false,false))
 const {position,uv}=mesh.geometry.attributes
 const coords=[]
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),st=station(x)
  coords.push((x+9)/20*1.84,.93*acos(clamp((position.getY(i)-st.cy)/st.h,-1,1))/PI)
 }
 mesh.geometry.setAttribute('cheekUv',new T.Float32BufferAttribute(coords,2))
 mesh.material.onBeforeCompile=s=>cornea(s,tide,moon,skin,sky,watch)
 position.setUsage(T.DynamicDrawUsage);uv.setUsage(T.DynamicDrawUsage)
 let oldBlink,oldSmile
 return (t,affection,reduced,look)=>{
  const {shut,attention}=lidState(t,affection,reduced,look)
  const x=reduced?0:look?.x??.056*sin(t*.52)+.032*sin(t*.9)
  const y=reduced?0:look?.y??.029*sin(.77*t)
  watch.value.set(x,y,attention,1-shut)
  const smile=attention
  if(oldSmile===smile&&oldBlink===shut)return
  oldBlink=shut;oldSmile=smile
  for(const q of slots){
   const height=q.y+q.amount*shut+q.smile*smile
   position.setY(q.i,height)
   position.setZ(q.i,q.deep(height,q.pad+(q.lift||0)*shut+(q.flex||0)*shut*(1-shut)*4))
   if(q.eye)uv.setY(q.i,.5+(height-.87)/1.58)
  }
  position.needsUpdate=true;uv.needsUpdate=true
 }
}
// Cloud scrolls painted into the fin's own UV frame so they wrap over its edge.
function finArt(tide,moon){
 const cv=document.createElement('canvas')
 cv.width=1024;cv.height=512
 const g=cv.getContext('2d'),rng=random(83)
 const paint=g.createLinearGradient(0,512,0,8)
 ;['#ffecbf','#ffebcf','#78ccdc','#2a83bb','#1b5698','#16396d','#264c7a','#7ba0b7'].forEach((v,i)=>paint.addColorStop([0,.14,.149,.179,.31,.63,.91,1][i],v))
 g.fillStyle=paint;g.fillRect(0,0,1024,512)
 for(let j=0;j<13;j++){
  g.beginPath()
  g.moveTo(0,j*37+13);g.bezierCurveTo(300,41+j*32,720,j*40,1082,141+j*24)
  g.lineWidth=2+rng()*8;g.strokeStyle='#fff8e51e';g.stroke()
 }
 for(let j=0;j<282;j++){
  const x=rng()*1024,y=435+sin(x*.072)*7+rng()*28-15
  g.fillStyle=j%3?'#ffebcfce':'#ffdf90a2';g.beginPath();g.arc(x,y,1+8*rng(),0,TAU);g.fill()
 }
 for(let j=0;j<470;j++){
  const x=rng()*1024,y=rng()*512,r=rng()**5*6+.57
  g.fillStyle=j%4?'#f3fffb80':'#ffdc7e'
  g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
 }
 g.lineCap='round'
 function cloud(x,y,s){
  g.save();g.translate(x,y);g.scale(s,s)
  for(let w of [10,5,2]){
   g.strokeStyle=w===10?'#11275588':w===5?'#fcb84d':'#fff4ce';g.lineWidth=w
   g.beginPath();g.moveTo(-209,29)
   g.bezierCurveTo(-127,24,-95,83,-28,71)
   g.bezierCurveTo(31,61,69,30,119,50)
   g.bezierCurveTo(70,1,19,37,-21,43)
   g.bezierCurveTo(-108,53,-61,-62,-11,-33)
   g.bezierCurveTo(18,-16,-12,24,-26,3)
   g.stroke()
   g.beginPath();g.moveTo(15,17)
   g.bezierCurveTo(77,-105,-39,-102,-69,-52)
   g.bezierCurveTo(-112,22,-139,-4,-129,-23);g.stroke()
  }
  g.restore()
 }
 cloud(332,250,1.24);cloud(625,197,1.1);cloud(814,286,.674)
 // Thin coiling filaments echo the wire rims of the ornaments. Their
 // thickness is baked in texture space, so distant fins still use one mesh.
 g.lineJoin='round'
 for(const [x,y,s] of [[65,313,.62],[409,169,.5],[544,327,.47],[683,246,.35],[850,172,.36]]){
  g.save();g.translate(x,y);g.scale(s,s)
  for(const [width,ink] of [[6,'#09183f8f'],[3,'#ffd685'],[1,'#fffae5']]){
   g.strokeStyle=ink;g.lineWidth=width
   g.beginPath();g.moveTo(-123,44)
   g.bezierCurveTo(41,79,-52,-56,34,-44)
   g.bezierCurveTo(109,-32,56,32,31,2)
   g.bezierCurveTo(12,-16,51,-27,43,-15)
   g.moveTo(12,-38)
   g.bezierCurveTo(-49,3,54,95,185,2)
   g.stroke()
  }
  g.restore()
 }
 for(let i=0;i<125;i++){
  const x=i*8+3,y=384+16*sin(x*.019)+12*cos(x*.027),r=i%6===0?4:1.25
  g.fillStyle=i%6?'#f8e6adbd':'#ffe29e'
  g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
 }
 for(let i=0;i<15;i++){
  const x=rng()*901+56,y=i%2?115+70*rng():299+80*rng(),r=rng()*14+7
  g.beginPath()
  for(let q=0;q<8;q++){
   const a=TAU*q/8,w=q%2?.18*r:r
   g.lineTo(x+sin(a)*w*.73,y+cos(a)*w)
  }
  g.fillStyle=i%2?'#ffdc8d':'#ffffe5';g.fill()
 }
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x878a93,side:T.DoubleSide})
 mat.onBeforeCompile=s=>finLight(s,tide,moon)
 return mat
}
function fin(parent,sides,fluke,mat){
 const b=new Batch(),U=32,V=18
 for(let sign of sides)for(let i=0;i<=U;i++){
  const u=i/U,peak=sin(PI*.82*u+.4)
  const width=(fluke?.92+.72*sin(u*PI):.57+.53*sin(u*PI))*(1-u**4)**.72+.006
  const xc=fluke?1.02+3.3*u**1.82:4.74*u**1.83
  const yc=fluke?.155+.73*u**1.7:-1.37*u+.39*sin(u*TAU)
  const zc=fluke?4.35*u:5.22*u
  for(let j=0;j<=V;j++){
   const a=j/V*TAU,t=cos(a),s=sin(a),v=(1+t)*.5
   const crest=(fluke?.033:.058)*sin(u*44)*peak*pow(1-v,8)+.031*sin(u*25)*peak*pow(v,8)
   const dx=width*(t+crest)
   const pos=b.dot(xc+dx,yc+width*s*(fluke?.243:.31)+dx*(fluke?-.16:.43),sign*zc,0xffffff,u,fluke?v**.79:v)
   if(i&&j)quad(b,pos,V+1,sign===1)
  }
 }
 return add(parent,b.mesh(mat,false,false))
}
function star(b,x,y,r,s,pad){
 const z=shell(x,y,s,pad)[2]
 const p=(j,scale=1)=>{
  const a=j*TAU/16,w=r*(j%2?.203:j%4?.531:1)*scale
  return shell(x+w*sin(a)*.79,y+w*cos(a),s,pad)
 }
 for(let j=0;j<16;j++){
  b.tile(p(j),p(j+1),p(j+1,.706),p(j,.706),j%2?ivory:light)
  const i=b.dot(...p(j,.706),j%2?brass:light)
  b.dot(...p(j+1,.706),j%2?gold:ivory);b.dot(x,y,z+s*r*.177,ivory);b.ix.push(i,i+1,i+2)
 }
}
// Past the harbor, retain the silhouette, eyes and chain without paying for
// individual pearls or tassel threads on each whale in the procession.
function distantTrim(group,metal){
 const b=new Batch()
 for(const side of [-1,1]){
  const chain=(x,y,X,Y,sag)=>b.path(seq(9,t=>shell(mix(x,X,t),mix(y,Y,t)-4*t*(1-t)*sag,side,.052)),.028,gold,3)
  chain(-6.24,.885,-3.41,.79,.672)
  chain(-3.41,.79,.31,.78,.421)
  chain(.31,.78,4.23,.94,.42)
  chain(4.23,.94,7.79,.83,.276)
  // The animated eyelids and tear ducts would be smaller than a pixel
  // at this distance. One dark almond and a glass bead retain the gaze.
  const at=(t,h)=>shell(-4.86+.603*t,.843-t*.045+h*(1.-t*t),side,.082)
  for(let j=0;j<10;j++){
   const t=j*.2-1,p=t+.2
   b.tile(at(t,-.198),at(t,.276),at(p,.276),at(p,-.198),0x09243b)
  }
  b.ball(...shell(-4.88,.88,side,.086),.209,.184,.054,0x2a93a4,8,4)
  b.ball(...shell(-4.88,.879,side,.129),.143,.143,.034,0x102b42,7,3)
  b.ball(...shell(-4.79,.931,side,.171),.049,.049,.029,ivory,6,3)
  star(b,-3.41,.79,.4,side,.115)
  star(b,-6.24,.885,.24,side,.109)
  for(let i of [-1,1])b.rod(shell(-6.24+i*.08,.81,side,.085),shell(-6.16+i*.137,-.18-i*.12,side,.121),.019,.083,light,5)
 }
 return add(group,b.mesh(metal,false,false))
}
function trim(group,far,tide,moon){
 const b=new Batch(),beads=[],metal=satin(0x0d0700)
 metal.onBeforeCompile=s=>{
  enamel(s,tide,moon)
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 reflection=reflect(normalize(-vViewPosition),normalize(vNormal));
   float flash=pow(abs(dot(reflection,vec3(.656,.67,.340))),12.);
   float jade=smoothstep(.0,.22,diffuseColor.b-diffuseColor.r);
   float iridescence=.5+.5*sin(tide.x*2.+reflection.z*5.);
   totalEmissiveRadiance+=diffuseColor.rgb*(.249+flash*1.56+moon*.181);
   totalEmissiveRadiance+=vec3(.04,.424,.376)*jade*(iridescence*.46+.204*tide.y);
   totalEmissiveRadiance+=vec3(1.,.89,.627)*flash*flash*(.48+tide.y*.73);
  `)
 }
 for(const side of [-1,1]){
  const gem=(x,y,r,pad=.046)=>star(b,x,y,r,side,pad)
  // Cloisonné pin. Each raised rim hugs the local curvature of the cheek.
  const pin=(x,y,r)=>{
   const rings=[[1.08,-.068,brass],[1.01,.053,0xa06219],[.928,.116,light],[.82,.115,0xffeaa3],[.788,.079,brass],[.737,.084,0x132849],[.458,.12,0x145772],[0,.159,sky]]
   for(let j=0;j<=20;j++){
    const a=j*TAU/20
    for(let k=0;k<rings.length;k++){
     let [w,pad,color]=rings[k]
     const i=b.dot(...shell(x+w*r*cos(a),y+w*r*sin(a),side,pad),color,0,0,.91+.154*sin(a)+.07*cos(a*5))
     if(j&&k)quad(b,i,rings.length,side<0)
    }
   }
   // Eight petals, a dark teal recess and a thin champagne-gold wire.
   const rim=seq(48,t=>{
    const a=t*TAU,w=r*(1.102+.084*sin(8*a))
    return shell(x+w*cos(a),y+w*sin(a),side,.07)
   })
   b.path(rim,.008,light,3)
   for(let k=0;k<8;k++){
    const a=(k+.25)*PI*.25
    b.ball(...shell(x+r*1.193*cos(a),y+r*1.193*sin(a),side,.075),.022,.022,.023,k%2?light:ivory,5,3)
   }
  }
  const strand=(x1,y1,x2,y2,sag,r=.017)=>{
   const cord=seq(21,t=>shell(mix(x1,x2,t),mix(y1,y2,t)-4*t*(1-t)*sag,side,.046))
   b.path(cord,r,gold,4)
   for(let j=2;j<=19;j+=4)b.ball(...cord[j],.035,.035,.035,ivory,5,3)
  }
  strand(-6.24,.885,-3.41,.79,.672)
  strand(-6.24,.885,-3.41,.79,.781,.009)
  strand(-3.41,.79,.31,.78,.421)
  strand(.31,.78,4.23,.94,.42)
  strand(4.23,.94,7.79,.83,.276)
  const apex=seq(22,t=>{
   const x=-6.24-.74*sin(t*PI/2),s=station(x),a=(1-t)*acos((.885-station(-6.24).cy)/station(-6.24).h)
   return [x,s.cy+cos(a)*(s.h+.041),side*sin(a)*(s.w+.041)]
  })
  // A narrow chain hooks around the front of the crown.
  const brow=seq(24,t=>shell(-8.84+t*2.6,.827+.192*sin(PI*t)+.049*t,side,.025))
  b.path(brow,.009,gold,4)
  b.ball(...brow[0],.036,.036,.036,light,6,4)
  for(let i=2;i<=21;i+=3)b.ball(...brow[i],.033,.033,.033,light,5,3)
  const freckles=[[-8.815,.684,.073],[-8.702,.653,.039],[-8.589,.676,.024],[-8.205,.844,.032],[-8.116,.867,.062],[-7.967,.843,.031],[-7.53,.591,.042],[-7.26,.86,.029],[-6.88,.762,.03],[-6.71,.74,.028],[-5.729,.847,.028]]
  for(const [x,y,r] of freckles)b.ball(...shell(x,y,side),r,r*.91,r,light,6,3)
  b.path(apex,.023,gold,5)
  for(let j=2;j<22;j+=4)b.ball(...apex[j],.073,.073,.073,light,6,4)
  pin(-6.24,.885,.185);pin(-3.41,.79,.214)
  // A suspended jade bead and stud sit at the nadir of the cheek chain.
  b.rod(shell(-4.825,.146,side,.059),shell(-4.825,.038,side,.088),.017,.026,light,6)
  b.ball(...shell(-4.825,-.006,side,.097),.046,.067,.044,0x138c9a,9,5)
  b.ball(...shell(-4.825,-.065,side,.097),.026,.027,.028,gold,5,3)
  for(let k=0;k<8;k++){
   const a=.393+k*.327,x=-4.89+.893*cos(a),y=.91+.665*sin(a)
   b.ball(...shell(x,y,side,.008),.016,.016,.017,k%2?ivory:light,5,3)
  }
  gem(-6.24,.885,.171,.142);gem(-3.41,.79,.436,.142)
  gem(-7.711,.85,.109);gem(-5.376,1.481,.143,.053);gem(-4.26,1.37,.087)
  gem(-4.825,.119,.097,.074);gem(.31,.78,.23,.066);gem(4.23,.94,.183,.061);gem(7.79,.83,.134)
  const cord=node(group,...shell(-6.24,.867,side,.152)),jewel=new Batch()
  for(let k of [0,1]){
   const a=.241*(k-.5)
   jewel.rod([a,-.508-a,0],[a*.45,-.056,0],.013,.014,gold,7)
   jewel.ball(a*.945,-.345-a*.8,0,.048,.053,.048,ivory,9,5)
   jewel.pole(a,-.392-a,0,.032,.046,brass,.03,7)
   jewel.ball(a,-.449-a,0,.072,.096,.072,0x047f98,11,7)
   jewel.pole(a,-.472-a,0,.015,.074,light,.073,10)
   jewel.pole(a,-.557-a,0,.047,.052,0x713e14,.043,7)
   jewel.pole(a,-.968-a,0,.399,.081,0xb8611a,.042,11)
   for(let j=0;j<16;j++){
    const theta=TAU*j/16,h=.401+.044*cos(7*theta)+.026*sin(3*theta)
    const thread=(u,offset)=>{
     const angle=theta+offset+u*.47,r=.044+.066*u
     return [a+cos(angle)*r+.021*u*u,-.594-a-h*u,sin(angle)*r]
    }
    for(let n=0;n<3;n++){
     const f=n/3,g=(n+1)/3
     jewel.tile(thread(f,0),thread(f,.329),thread(g,.329),thread(g,0),j%2?gold:light,undefined,.69+g*.35)
    }
   }
   jewel.pole(a,-.594-a,0,.078,.054,light,.062,8)
   jewel.pole(a,-.606-a,0,.019,.063,brass,.065,10)
   jewel.pole(a,-.614-a,0,.014,.066,ivory,.064,10)
  }
  add(cord,jewel.mesh(metal,false,false));beads.push(cord)
 }
 add(group,b.mesh(metal,false,false))
 distantTrim(far,metal)
 return beads
}
export function makeWhale(skin,sky){
 const group=new T.Group(),sides=[-1,1],rnd=random(311)
 const fins=sides.map(s=>node(group,-3.3,-.25,s*2.45))
 const tail=node(group,9.4,.64,0)
 const moon={value:0}
 const tide={value:new T.Vector2()},mat=finArt(tide,moon)
 fins.forEach((f,i)=>fin(f,[sides[i]],false,mat))
 fin(tail,sides,true,mat)
 const lod=add(group,new T.LOD()),near=new T.Group(),far=new T.Group()
 lod.addLevel(near,0);lod.addLevel(far,59,.08)
 far.visible=false
 const skinMesh=hull(near,skin,tide,moon)
 hull(far,skinMesh.material,tide,moon,29,40)
 const animate=expression(near,tide,moon,skinMesh.material.map,sky),beads=trim(near,far,tide,moon)
 const foam=new T.BufferGeometry(),xyz=[],amp=[]
 for(let j=0;j<340;j++){
  xyz.push(rnd(),rnd(),rnd())
  amp.push(.38+rnd()*.91)
 }
 // Negative pulse values share the same points pass with the wake. These
 // little gleams stay attached to goldwork and respond to a gentle touch.
 for(const side of sides)for(const [x,y,r] of [[-5.376,1.481,.14],[-4.26,1.37,.09],[-4.74,.119,.15],[-6.24,.885,.179],[-3.41,.79,.437]]){
  xyz.push(...shell(x,y,side,r>.17?.231:.089));amp.push(-r)
 }
 foam.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 foam.setAttribute('pulse',new T.Float32BufferAttribute(amp,1))
 const sparkle=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tide},vertexShader:`
  attribute float pulse;uniform vec2 tide;varying float glow;varying float tint;
  void main(){
   float starClock=tide.x;
   float a=fract(position.x+starClock*(.089+.031*pulse));
   float angle=position.z*6.2832;
   float r=.58+position.y*2.2+a;
   float w=sin(starClock*.624+a*7.)*.39;
   vec3 p=vec3(2.+a*15.,-.8+w+cos(angle)*r,sin(angle)*r*(1.+a));
   p.y+=1.89*a;
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;
   gl_PointSize=clamp(127.*pulse/max(3.,-v.z),1.,14.);
   glow=sin(a*3.1416)*(.66+.34*sin(angle+starClock*4.));
   tint=position.y;
   if(pulse<0.){
    v=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(-pulse*(920.+tide.y*1310.)/max(1.,-v.z),1.,180.);
    float phase=.5+.5*sin(starClock*2.31+position.x*4.83);
    glow=.12+.65*phase*phase*phase+.62*tide.y;
    tint=-1.;
   }
  }`,fragmentShader:`
  varying float glow;varying float tint;
  void main(){
   vec2 uv=gl_PointCoord*2.-1.;
   float spark=max(0.,1.-length(uv));
   vec3 paint=mix(vec3(1.,.67,.2),vec3(.31,.98,1.),tint);
   if(tint<0.){
    vec2 ray=abs(uv);
    float streak=max(0.,1.-min(ray.x,ray.y)*31.);
    paint=vec3(1.,.716,.293);
    spark*=.67+.46*streak;
   }
   gl_FragColor=vec4(paint,glow*spark*spark);
  }`})
 const wake=new T.Points(foam,sparkle)
 wake.frustumCulled=false;group.add(wake)

 function step(time,affection=0,reduced=false,night=0,look){
  moon.value=clamp(night)
  const t=reduced?0:time,a=clamp(affection)
  tide.value.set(t,a)
  stroke(group,t,a)
  beads.forEach((f,i)=>{
   f.rotation.z=.112+.072*cos(t*.913)+.026*sin(t*1.657)+.055*a
   f.rotation.x=-sides[i]*(.26+.078*sin(t*.775))
  })
  animate(t,a,reduced,look)
 }
 step(0)
 return {group,step,dorsal}
}
