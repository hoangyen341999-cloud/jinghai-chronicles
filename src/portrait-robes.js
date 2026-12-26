import {bespoke,couture,waveImage,frostSword} from './portrait-couture.js'
import {summoningPearl} from './portrait-pearl.js'
import {drapery} from './portrait-drapery.js'
import {floatingSilk} from './portrait-silk.js'
import * as T from 'three'
import {Batch,disposeTree} from './craft.js'
import {portraitImage} from './portrait-atlas.js'
import {proportions} from './physique.js'
import {hasPlate,fullBodyImage} from './full-plates.js'
import {cutFullRobe} from './cast-hem.js'
import {castClothes} from './cast-textiles.js'
import {castAccents} from './cast-accents.js'

const {PI,sin,cos,min,max,abs,pow}=Math,TAU=2*PI
const mix=(x,y,t)=>x+(y-x)*t,unit=t=>max(0,min(1,t))
const W=860*2/3,H=860
// UV control points on the four original prints. Coordinates are in a common
// 860-unit-high frame. No part of a head, hand or background is projected.
const lapSizes={0:[.59,.288,.228],7:[.50,.271,.192],8:[.644,.311,.248],9:[.794,.356,.29]}
const patterns={...castClothes,
 0:{base:0xe4dfd9,trim:0x225054,metal:0xc48e48,pearl:0xffe7ac,enamel:0x70b9ac,cord:0xc64723,
    cloth:[413,459,464,561],cuff:[32,708,79,837],hem:[201,473,268,578],
    belt:[181,635,415,727],rim:[302,681,392,708],
    collar:[[235,317],[266,355],[325,416],[354,356],[352,319]],strap:[429,381,243,638],side:1,
    bodice:[[212,415,379],[190,437,406],[174,452,447],[171,460,493],[168,466,531],[180,462,569],[181,445,608],[187,430,634],[196,421,664]]},
 8:{base:0xbfcada,trim:0x425974,metal:0xcbab81,pearl:0xffefc7,enamel:0xacc7bf,cord:0x872033,
    cloth:[104,480,138,572],cuff:[509,762,531,829],hem:[166,509,248,631],
    belt:[178,687,389,758],rim:[219,664,331,682],
    collar:[[228,340],[258,368],[291,405],[327,365],[342,340]],strap:[412,434,255,675],side:-1,
    bodice:[[191,370,393],[173,384,418],[152,394,457],[158,403,509],[165,399,547],[171,395,595],[182,392,642],[188,382,667],[190,381,686]]},
 7:{base:0x272432,trim:0x242231,metal:0xb37b43,pearl:0xe6b270,enamel:0x91a59a,cord:0x872824,
    cloth:[21,641,61,689],cuff:[82,782,117,827],hem:[195,476,343,600],
    belt:[112,721,451,816],rim:[173,717,257,741],
    collar:[[216,306],[267,344],[321,394],[359,354],[356,313]],side:1,
    bodice:[[207,390,358],[182,407,399],[145,425,432],[145,429,492],[144,438,539],[147,436,593],[146,439,658],[152,435,696],[147,421,729]]},
 9:{base:0xf4e6cf,trim:0x658b75,metal:0xd7ae68,pearl:0xffe7b3,enamel:0x87ba9c,cord:0xb46551,
    cloth:[23,456,118,576],cuff:[79,730,125,814],hem:[257,463,307,589],
    belt:[357,660,417,730],rim:[350,680,417,731],
    collar:[[243,337],[268,364],[306,405],[329,361],[331,336]],side:0,
    bodice:[[229,390,385],[225,401,407],[225,413,438],[235,423,478],[236,401,504],[234,381,539],[236,366,559],[246,352,573],[251,347,591]]}
}
const p3=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u))
function table(rows,u){
 const n=unit(u)*(rows.length-1),i=min(rows.length-2,Math.floor(n))
 return p3(rows[i],rows[i+1],n-i)
}
const rect=([x,y,X,Y],u,v)=>[mix(x,X,u),mix(y,Y,v)]
function grid(b,n,m,p,tex,tint=0xffffff,light=()=>1){
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/m,r=p(u,v),q=tex?tex(u,v):[0,0]
  const k=b.dot(...r,tint,q[0]/W,1-q[1]/H,light(u,v))
  if(i&&j)b.ix.push(k-n-2,k,k-1,k-n-2,k-n-1,k)
 }
}
function wire(b,p,r,color,n=16,m=5){
 const points=Array.from({length:n+1},(_,i)=>new T.Vector3(...p(i/n)))
 let axis=new T.Vector3(0,0,1)
 for(let i=0;i<=n;i++){
  const at=points[i],dir=points[min(n,i+1)].clone().sub(points[max(0,i-1)]).normalize()
  if(abs(dir.dot(axis))>.97)axis.set(1,0,0)
  const v=dir.clone().cross(axis).normalize()
  axis=v.clone().cross(dir).normalize()
  const w=typeof r==='function'?r(i/n):r
  for(let j=0;j<m;j++){
   const p=at.clone().addScaledVector(axis,w*cos(TAU*j/m)).addScaledVector(v,w*sin(TAU*j/m))
   const k=b.dot(p.x,p.y,p.z,color,0,0,.88+.12*cos(TAU*j/m))
   if(i){const a=j===m-1?k+1-m:k+1;b.ix.push(k-m,a,k,k-m,a-m,a)}
  }
 }
}
function pin(b,[x,y,z],r,p,gem=p.enamel){
 b.ball(x,y,z,r,r,r*.56,p.metal,12,6)
 b.ball(x,y,z-r*.3,r*.72,r*.72,r*.41,gem,12,6)
 b.ball(x+r*.24,y+r*.32,z-r*.68,r*.17,r*.16,r*.08,p.pearl,6,4)
}
function ring(b,x,y,z,r,h,thread){
 wire(b,u=>[x+sin(u*TAU)*r,y+cos(u*TAU)*r,z],h,thread,30,7)
}
function tuck(b,p,tint,r=.0012,n=24){
 wire(b,p,r,tint,n,5)
}
function layer(group,draw,ink){
 const cloth=new Batch(),metal=new Batch()
 draw(cloth,metal)
 for(const [b,m] of [[cloth,ink.fabric],[metal,ink.metal]])if(b.pos.length){
  const mesh=b.mesh(m,true,false)
  mesh.name=m===ink.fabric?'锦衣 · 织物':'锦衣 · 金工'
  group.add(mesh)
 }
}
function textile(image,pattern){
 // Keep only the tailor's exact swatches on the GPU. Five small guarded
 // rectangles form a single sheet per character, with a gutter for mipmaps.
 const packed=pattern.cast&&typeof document!=='undefined'&&typeof document.createElement==='function'
 const canvas=packed?document.createElement('canvas'):null,paint=canvas?.getContext?.('2d')
 const ctx=paint?.drawImage&&paint.fillRect?paint:null
 const map=new T.Texture(ctx?canvas:image)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const p={...pattern},pieces=[]
 if(ctx){
  const w=canvas.width=624,h=canvas.height=432
  for(const field of ['cloth','cuff','hem','belt','shell']){
   if(!pattern[field])continue
   const i=pieces.length,x=(i%3)*w/3,y=i>=3?h/2:0
   pieces.push([pattern[field],x,y])
   p[field]=[(x+6)*W/w,(y+6)*H/h,(x+w/3-6)*W/w,(y+h/2-6)*H/h]
  }
  if(pattern.code==='F03')p.shell=[(w/3+6)*W/w,(h/2+6)*H/h,(w*2/3-6)*W/w,(h-6)*H/h]
  p.rim=p.belt
  p.skirt=[(2/3+6/w)*W,(.5+6/h)*H,(1-6/w)*W,(1-6/h)*H]
 }
 const weave=()=>{
  if(ctx){
   const kx=image.naturalWidth/W,ky=image.naturalHeight/H
   ctx.imageSmoothingQuality='high'
   const w=canvas.width/3,h=canvas.height/2
   function cut([x,y,X,Y],u,v,W=w,H=h){
    ctx.drawImage(image,kx*x,ky*y,kx*(X-x),ky*(Y-y),u,v,W,H)
   }
   for(const [field,u,v] of pieces)cut(field,u,v)
   if(pattern.code==='F03'){
    const wave=waveImage()
    if(wave?.naturalWidth)ctx.drawImage(wave,0,0,wave.naturalWidth*.73,wave.naturalHeight,w,h,w,h)
    else cut(pattern.hem,w,h)
   }
   // Bake the continuous lap into the last cell. Otherwise the swinging
   // bottom row of triangles interpolates across unrelated atlas cells.
   const lining=['M05','M07','M08','F07','N09'].includes(p.code)?pattern.godet:pattern.hem
   cut(pattern.godet,2*w,h)
   cut(lining,2*w+60,h,88,h)
   cut(pattern.belt,2*w,2*h-32,w,28)
   const color=k=>'#'+k.toString(16).padStart(6,'0')
   for(const u of [57,149]){
    ctx.fillStyle=color(p.cord)
    ctx.fillRect(2*w+u-2,h,6,h-32)
    ctx.fillStyle=color(p.metal)
    ctx.fillRect(2*w+u,h,2,h-32)
   }
   for(const v of [40,32,12,9]){
    ctx.fillStyle=color(v===12||v===40?p.cord:p.metal)
    ctx.fillRect(2*w,2*h-v,w,2)
   }
  }
  map.needsUpdate=true
 }
 if(image?.naturalWidth)weave()
 else if(image){
  image.addEventListener('load',weave,{once:true})
  map.addEventListener('dispose',()=>image.removeEventListener('load',weave))
 }
 const fabric=new T.MeshPhongMaterial({map,emissiveMap:map,emissive:0x625858,specular:0x171310,shininess:29,side:T.DoubleSide,vertexColors:true})
 const metal=new T.MeshPhongMaterial({shininess:48,specular:0xb1a070,side:T.DoubleSide,vertexColors:true})
 if(p.cast){
  // Satin responds along its weave while the turned seams remain matte.
  fabric.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 V=normalize(vViewPosition);
    float rim=1.-clamp(dot(V,normal),0.,1.);
    vec2 weave=vMapUv*vec2(1670.,1152.);
    float fade=1.-smoothstep(.37,1.6,length(fwidth(weave)));
    float grain=sin(weave.x*3.14159)*cos(weave.y*3.14159);
    float glint=pow(rim,3.)*(.46+.54*max(0.,normal.y));
    outgoingLight=outgoingLight*(.963+.052*fade*grain)+diffuseColor.rgb*(.044+.19*glint)+vec3(.014,.017,.023)*glint;
    #include <opaque_fragment>`)
  }
 }
 return {fabric,metal,p}
}
const chest=[
 [.512,.062,.062],[.458,.112,.091],[.408,.165,.112],[.353,.181,.115],[.301,.177,.118],
 [.247,.165,.115],[.168,.15,.104],[.114,.144,.103],[.046,.143,.106]
]
const fittedChest=[
 [.48,.066,.057],[.451,.135,.092],[.424,.187,.117],[.364,.188,.119],[.304,.177,.12],
 [.25,.168,.118],[.171,.142,.103],[.112,.134,.098],[.068,.142,.102],[.024,.141,.106],[-.01,.145,.112]
]
function jacket(b,m,id,p,q){
 const fitted=p.cast
 const female=p.cast?p.female:id===9||id===8,guard=id===7||p.armored
 const shoulder=(u,v,front=true)=>{
  const a=(u-.5)*PI,s=sin(a),c=cos(a),l=1-v
  const [h,w,d]=table(fitted?fittedChest:chest,v),crown=max(0,1-2.75*v)
  const blend=fitted?unit((h-.171)/.165):unit((h-.08)/.23),collar=fitted?unit((h-.423)*17.5):unit((h-.397)*10)
  const X=w*mix(mix(q.width/q.breadth,1,blend),1/q.breadth,collar)
  const Z=d*mix(mix(q.waistZ/q.depth,1,blend),1/q.depth,collar)
  const pleat=1+(.017*sin(10*a+4*v)+.015*sin(17*a-v*6)+.012*sin(31*a+v*9))*(1-.7*crown)
  const dip=fitted?(front?.067*(1-abs(s))*(1-v)**6:-.009*c*c*crown):front?(.099-(guard?.023:0))*(1-abs(s))*crown:.006*crown
  const rise=(front?.004:.002)*sin(6*a-2*v)*v*l
  const fullness=front&&female?.017*Math.exp(-((h-.29)**2)/.006):0
  const drape=c**3*l*(front?.014:0)
  return [-s*X*pleat,h-dip+rise,(front?-1:1)*(c*(Z+fullness)*pleat+drape)]
 }
 const toPrint=(u,v)=>{
  if(p.cast)return rect(p.hem,.5+.5*sin((u-.5)*PI),v)
  const a=(u-.5)*PI,s=sin(a)
  const [x,X,y]=table(p.bodice,v),U=(s+1)/2,edge=table(p.collar,U)
  const bend=unit(v*3.85),uv=[mix(x,X,U),y+.9*sin(3*a)]
  return p3(edge,uv,bend)
 }
 const texture=(u,v)=>rect(p.cast?p.cloth:p.hem,u,v)
 grid(b,62,32,shoulder,toPrint,0xffffff,(u,v)=>.91-.23*abs(u*2-1)**2+.042*sin(27*u+3*v))
 grid(b,36,22,(u,v)=>shoulder(u,v,false),texture,guard?0xb9aa9d:0xe5ddcf,(u,v)=>.84+.082*cos(54*u-4*v))
 if(fitted){
  // Roll a continuous neckline over the clavicles and around the nape.
  for(const front of [true,false]){
   const collar=(u,v)=>{
    const [x,y,z]=shoulder(u,0,front),c=cos((u-.5)*PI)
    const width=1-v*.33
    return [x*width,y+.008*sin(PI*v)+v*(.012-.015*c),z*width]
   }
   grid(b,42,6,collar,(u,v)=>rect(p.cuff,u,v),0xffffff,(u,v)=>.98-.51*v)
   tuck(m,u=>collar(u,.14),p.metal,.00148,38)
  }
  if(bespoke(p)){
   if(p.code==='M04')cutwork.scales(b,m,p,shoulder)
   tailored.neckline(b,m,p,q,shoulder)
   return
  }
  cutwork.crossover(b,m,p,shoulder)
  garments.collar(b,m,p,shoulder)
  return
 }
 // The collar returns across the nape. Its inner lip bridges the neck and robes.
 for(const front of [true,false]){
  const lip=(u,v)=>{
   const [x,y,z]=shoulder(u,0,front)
   const w=1-.24*v
   return [w*x,y+.004*sin(PI*v)+v*(.41-y)*.25,z*w]
  }
  grid(b,36,4,lip,(u,v)=>rect(p.cloth,u,v*.14),p.base)
  tuck(m,u=>shoulder(u,0,front),p.metal,.0016,36)
  tuck(m,u=>shoulder(u,.055,front),p.pearl,.00083,36)
 }
 // Cloth inside the neckline closes below the throat without screening the jaw.
 const throat=(u,v)=>{
   const [x,y,z]=shoulder(u,0),s=sin((u-.5)*PI),c=cos((u-.5)*PI)
   const H=.513+(guard?.008:0)-(guard?.021:.049)*(1-abs(s+.036))
   return [x*(1-.11*v),mix(y,H,v),mix(z+.003,-.056*c/q.depth,v)-.004*sin(v*PI)]
 }
 const under=p.cast?p.cuff:guard?[282,369,348,398]:id===8?[121,495,143,577]:id===9?[270,415,303,476]:[246,384,275,438]
 grid(b,48,8,throat,(u,v)=>rect(under,u,v),guard?0xd7d1cf:0xfff6ed,(u,v)=>.69+.15*sin(u*PI)+.08*sin(11*u+3*v))
 for(const v of [1,.93]){
  tuck(m,u=>throat(u,v),v===1?p.trim:p.pearl,v===1?.00125:.00072,36)
 }
 const point=(u,v)=>{const [x,y,z]=throat(u,v);return [x,y,z-.001]}
 tuck(m,u=>point(.49+.23*u,1-u*.97),p.metal,.00145,18)
 const hem=(u,v)=>shoulder(u,v,false)
 tuck(m,u=>hem(u,.078),p.metal,.0014,28)

 if(p.strap){
  // The leather baldric is fitted to the same body section as the tunic.
  const [x,y,X,Y]=p.strap
  const band=(u,v)=>{
   const sx=mix(x,X,v)
   const row=table(p.bodice,v),s=unit((sx-row[0])/(row[1]-row[0]))
   const a=.5+Math.asin(unit(s)*2-1)/PI
   const [A,B,C]=shoulder(unit(a+(u-.5)*.077),.275+.61*v)
   return [A,B,C-.0026-.0018*sin(PI*u)]
  }
  // The chest texture already carries the diagonal. Brass studs sit on its run.
  for(const v of [.51,.76]){
   const [A,B,C]=band(.5,v);m.ball(A,B,C,.0023,.0023,.002,p.pearl,7,4)
  }
 }
 if(guard){
  // Sculpted keeper and drop ring at the corner of the red mantle.
  const [x,y]=shoulder(.743,.317),z=-.123
  const clasp=(u,v)=>{
   const a=u*TAU,s=sin(a),c=cos(a)
   return [x+.037*s*v,y+.036*c*v,z-.018*(1-v*v)-.003*sin(a*7)*v]
  }
  grid(b,40,10,clasp,(u,v)=>[414+40*sin(u*TAU)*v,441-38*cos(u*TAU)*v])
  for(let j=0;j<14;j++){
   const [X,Y,Z]=clasp(j/14,.96)
   m.ball(X,Y,Z,.003,.003,.004,p.metal,7,4)
  }
  ring(m,x,y-.033,z-.021,.0175,.0038,p.metal)
  ring(m,x,y-.033,z-.022,.0161,.0011,p.pearl)
 }
}

// Each row is an overlapping shell with its own curled lip, rivets and
// linen lining. The sleeve and guards move with the upper-arm joint.
const plates={
 0:[[52,381,199,431],[20,424,138,453],[25,458,118,493],[15,503,94,529]],
 7:[[23,345,194,393],[1,389,142,436],[2,445,138,479],[1,489,112,517],[1,534,87,563],[0,565,72,601]],
 8:[[458,430,545,502],[455,502,527,534],[477,537,552,572],[496,576,553,615]]
}
function sleeve(b,m,p,id,d,cuff){
 const lady=p.cast?p.wide:id===9,heavy=id===7||p.armored,hasPlate=p.cast?(heavy||p.cut.includes('P')&&d===(p.code==='F09'?-1:1)):!lady&&(d===1||id===8)
 const full=lady?1:heavy?.63:.87
 const rows=cuff?[
  [.043,.025,.038,.005],[.025,.06,.066,.006],[.006,.071,.08,.007],[-.021,.065,.074,.01],
  [-.045,.069,.072,.009],[-.058,.08,.079,.017],[-.073,.061,.069,.02],
  [-.083,.07,.078,.024],[-.094,.062,.069,.014],[-.103,.058,.061,.008],
  [-.152,.054,.057,.004],[-.208,.048,.051,0],[-.222,.05,.052,0],[-.231,.045,.046,0],[-.22,.031,.034,0]
 ]:[
  [.074,.005,.006,0],[.063,.045,.052,.004],[.044,.063,.072,.003],[.014,.077,.082,.001],
  [-.033,.076,.079,.004],[-.087,.07,.076,.006],[-.127,.065,.075,.009],[-.143,.078,.086,.003],
  [-.166,.071,.079,.004],[-.19,.074,.081,.006],[-.214,.066,.076,.011],[-.229,.072,.081,.009],
  [-.258,.06,.071,.005],[-.279,.058,.07,.006],[-.301,.056,.064,.006],[-.314,.026,.035,.004]
 ]
 const f=(u,v)=>{
  const [y,w,z,o]=table(rows,v),a=TAU*u-PI,c=cos(a),s=sin(a)
  const flow=1+(.039*sin(7*a+v*4)+.018*cos(11*a-v*6)+.022*sin(14*a-v*7))*(.33+.67*min(1,2*v))
  const bell=cuff&&lady?(p.code==='N04'?.029:p.code==='F03'?.057:p.code==='N15'&&d>0?.043:.092)*max(0,(v-.21)/.79):0
  const cuffMetal=cuff&&!lady&&v>.642
  const q=cuffMetal?1:flow
  const lift=cuffMetal?0:.011*sin(2*a+5*v)*sin(v*PI)
  const taper=p.code==='N04'?.886:p.code==='F03'?.937:1
  const x=d*(s*w*q*(.7+.36*full+.08*(lady?1:0))*taper-(cuff?0:.011*max(0,1-6*v)))
  return [x,y+lift-(1-c)*.08*bell,o-c*z*q+(1-c)*bell]
 }
 const color=(u,v)=>.89-.17*abs(u*2-1)+.1*sin(16*PI*u+v*8)
 grid(b,34,24,f,(u,v)=>{
  const U=.5-.5*sin(TAU*u-PI)*d
  return cuff&&!lady&&v>.6?rect(p.cuff,U,unit((v-.6)*2.5)):rect(p.cloth,U,v)
 },0xffffff,color)
 if(cuff){
  if(p.item==='bracer'){
   // The fire practitioner's leather guard covers the outer forearm,
   // leaving the underside open for its cross-laced copper fastening.
   const cuffPlate=(u,v)=>{
    const [x,y,z]=f(.12+.76*u,.46+.445*v)
    const r=1.053+.08*sin(u*PI)**8
    return [x*r,y,z*r]
   }
   grid(m,30,14,cuffPlate,null,0x51271c,(u,v)=>.84+.21*sin(16*PI*u+2*v))
   for(const v of [.012,.08,.878,.914,.984])tuck(m,u=>cuffPlate(u,v),p.metal,.0024,34)
   for(const s of [-1,1]){
    for(let i=0;i<5;i++)tuck(m,t=>cuffPlate(.5+s*(.048+.196*t),.128+.122*i+.195*t),i===4?p.pearl:p.metal,.00175,9)
    for(let i=0;i<6;i++){
     const [x,y,z]=cuffPlate(.5+s*.292,.19+i*.115)
     m.ball(x,y,z,.0032,.0032,.0032,p.metal,6,4)
    }
   }
   const [x,y,z]=cuffPlate(.5,.461)
   pin(m,[x,y,z-.003],.018,p)
   return
  }
  for(const v of [.64,.68,.84,.88,.911]){
   tuck(m,u=>f(u,v),v===.68||v===.88?p.pearl:p.metal,v===.64||v===.911?.0028:.0015,30)
  }
  if(!lady)for(const u of [.36,.5,.64,.76]){
   const [x,y,z]=f(u,.758)
   m.ball(1.018*x,y,z*1.025,.0032,.0035,.0033,p.metal,7,5)
  }
 }else if(!hasPlate&&!bespoke(p)){
  const band=([x,y,z],u)=>[x*1.034,y+.007*sin(TAU*u),z*1.039]
  tuck(m,u=>band(f(u,.53),u),p.metal,.00145,30)
  tuck(m,u=>band(f(u,.565),u),p.pearl,.001,30)
 }
 if(id===7&&d<0&&!cuff){
  const fabric=[465,422,549,501]
  const bulk=(u,v)=>{
   const a=u*PI*1.41-.78
   const fold=.009*sin(13*a+v*4)+.003*cos(a*22-v*7)
   const radius=.091+fold+.022*v
   const y=.059+.013*cos(4*a)-(.141-.061*cos(1.46*a))*v
   return [-sin(a)*radius,y,-cos(a)*(radius+.014)]
  }
  grid(b,48,16,bulk,(u,v)=>rect(fabric,.5+.49*sin(u*TAU),v),0xffffff,(u,v)=>.78+.21*sin(15*PI*u+v))
  const dome=(u,v)=>{
   const [x,y,z]=bulk(u,0)
   return [x*(1-v),mix(y,.112,v),z*(1-v)]
  }
  grid(b,48,5,dome,(u,v)=>rect(fabric,u,v))
  for(const v of [.936,.983])tuck(m,u=>bulk(u,v),v===.936?p.metal:p.cord,.0015,48)
 }
 if(!hasPlate||cuff||bespoke(p))return
 if(p.cast)return cutwork.pauldrons(b,m,p,d)
 const list=plates[id],width=heavy?1.08:id===8?.944:1
 for(let i=0;i<list.length;i++){
  const top=i===0
  const peak=(u,v)=>{
   const t=u*PI*.966,a=t+.055,c=cos(a),s=sin(a)
   const lift=top?.098-.077*v:.058-.034*i-.064*v
   const ridge=top?.014*sin(2*t+.9):.008*sin(2*t+.9)
   const x=top?mix(-.068,.117,u)+.007*s*sin(v*PI):-.034+.138*width*u
   const rest=top?-.047*u*u:-.049*u**2
   const y=lift+ridge+rest+.006*pow(u,5)+.003*sin(v*TAU+.85)*pow(u,6)
   const z=(top?.106:.106-.002*i)*pow(s,.52)*(.875+.102*sin(.76*PI*v+.15))
   return [d*x,y,-z-.008*(1-c*c)]
  }
  const front=(u,v)=>{
   const [x,y,z]=peak(u,v)
   const a=u*PI
   const curve=.009*sin(a)*v+(i?.007:0)*sin(a)
   return [x,y-curve,z-.02*sin(a)*v-.014*sin(a)*i*.18]
  }
  const back=(u,v)=>{
   const [x,y,z]=front(u,v)
   return [x,y,.01-z]
  }
  const uv=(u,v)=>rect(list[i],(id===8?1:-1)*d>0?u:1-u,v)
  const shine=(u,v)=>.68+.37*v+.044*sin(13*u)
  for(const surf of [front,back]){
   grid(b,22,6,surf,uv,0xffffff,shine)
   for(const v of [.036,.944,1])tuck(m,u=>surf(u,v),v===.944?p.pearl:p.metal,v===1?.0025:.001,23)
   tuck(m,v=>surf(.994,v),p.metal,.0022,10)
   if(i!==0)for(let n=0;n<4;n++){
    const u=.18+n*.198,[x,y,z]=surf(u,.71)
    m.ball(x,y,z+(surf===front?-.001:.001),.0022,.0022,.0023,p.metal,6,4)
   }
  }
  // Round the upper shell at the crown, and turn the outer edge under.
  // Edge turns toward the lining; the seam is visible in profile.
  const turn=(u,v)=>{
    const t=.90,a=p3(front(t,v),back(t,v),u)
    return [a[0]+d*.014*sin(PI*u),a[1]-.013*sin(PI*u),a[2]]
   }
   grid(b,14,8,turn,uv,0xffffff,(u,v)=>.69+.26*v)
   tuck(m,u=>turn(u,.986),p.metal,.0024,17)
   tuck(m,v=>front(.91,v),p.pearl,.00125,8)
   tuck(m,v=>back(.91,v),p.pearl,.00125,8)
  if(top)grid(b,20,14,(u,v)=>{
   const [x,y,z]=p3(front(u,0),back(u,0),v)
   return [x,y+.019*sin(PI*v)*sin(PI*u),z]
  },uv)
 }
}
function belt(b,m,id,p){
 const heavy=id===7||p.armored
 const f=(u,v)=>{
  const a=TAU*u-PI,s=sin(a),c=cos(a),rise=.008*sin(2*a)+.004*cos(a)
  const w=p.cast?.171-.006*sin(v*PI)+.002*cos(v*PI*5):.167-.006*sin(v*PI)+.004*cos(v*PI*5)
  return [-s*w,.074-.111*v+rise,-c*(w-.031)]
 }
 grid(b,62,14,f,(u,v)=>rect(p.belt,p.code==='M04'?.658+.335*sin(TAU*u-PI):.5+.49*sin(TAU*u-PI),v),0xffffff,(u,v)=>.96-.14*sin(TAU*v))
 for(const v of [.01,.071,.92,.987])tuck(m,u=>f(u,v),v===.071||v===.92?p.pearl:p.metal,v===.071||v===.92?.0012:.0023,64)
 if(p.code==='M04'){
  for(const d of [-1,1]){
   const [x,y,z]=f(.5+d*.109,.54)
   const path=t=>[x*(1+.12*t),y-t*.199,z-.018-.071*t]
   tuck(m,path,p.cord,.0026,18)
   for(let k=0;k<5;k++)pin(m,path(k*.25),k%2?.006:.011,p,k%2?p.pearl:p.enamel)
   for(let j=0;j<12;j++){
    const [X,Y,Z]=path(1)
    wire(m,t=>[X+.011*cos(j*2.4)*(.4+t),Y-.168*t,Z-.014*t+.01*sin(j*2.4)],.00258,j%3?p.cord:p.metal,5)
   }
  }
  return
 }
 if(bespoke(p))return tailored.sash(m,p,f)
 const twist=(u,v)=>{
  const [x,y,z]=f(u,v)
  return [x*1.034,y+.009*sin(4*PI*u+.4),z*1.046]
 }
 for(const v of [.51,.55])tuck(m,u=>twist(u,v),p.cord,.0048,64)
 const at=twist(.5,.5),x=at[0],y=at[1],z=at[2]-.011
 const w=heavy?.041:.029
 for(let j=0;j<8;j++){
  const a=j*PI/4
  const [tx,ty,tz]=[x+.69*w*cos(a),y+.6*w*sin(a),z]
  m.ball(tx,ty,tz,.009,.009,.006,p.metal,9,5)
  m.ball(tx,ty,tz-.006,.003,.003,.002,p.pearl,7,5)
 }
 pin(m,[x,y,z-.006],.019,p)
 ring(m,x,y,z-.015,.019,.0015,p.pearl)
 const drop=heavy?.104:.091
 tuck(m,u=>[x+.003*sin(PI*u),y-drop*u,z-.009-.013*u],p.cord,.0027,14)
 ring(m,x,y-drop,z-.022,.022,.006,p.enamel)
 const pendant=(u,k)=>[x+.008*sin(k)*(.4+u),y-drop-.013-.087*u,z-.018+.006*cos(k)-.007*u]
 for(let j=0;j<7;j++)wire(m,u=>pendant(u,TAU*j/7),u=>.0024-.001*u,j%2?p.cord:p.metal,6,4)
 m.ball(x,y-drop-.027,z-.023,.007,.009,.007,p.metal)
}
function necklace(b,m,p){
 const chain=u=>[.068*cos(u*PI),.434-.079*sin(u*PI),-.068-.071*sin(u*PI)]
 tuck(m,chain,p.metal,.0014,44)
 for(let j=0;j<=20;j++){
  const [x,y,z]=chain(j/20)
  m.ball(x,y,z,.0025,.0025,.0027,j%4?p.pearl:0xfff3e8,6,5)
 }
 pin(m,[0,.356,-.138],.008,p)
}
function quiver(b,m,p,id){
 const d=id===0?-1:1
 const center=y=>[d*(-.11+.55*y),y,.144]
 const axis=(a,y,r)=>{const [x,_,z]=center(y);return [x+.88*r*sin(a),y-d*.47*r*sin(a),z-r*cos(a)]}
 const tube=(u,v)=>axis(u*TAU,.1+.328*v,.037+.008*v)
 const body=id===0?[421,356,479,377]:[126,329,183,350]
 grid(b,28,6,tube,(u,v)=>rect(body,u,v),0xffffff)
 for(const h of [.107,.123,.39,.414,.428])wire(m,u=>axis(u*TAU,h,.039+.006*(h>.3)),h>.12?.002:.003,p.metal,26)
 for(let j=0;j<7;j++){
  const a=TAU*j/7,h=.597+.046*cos(j*4)
  const pt=u=>axis(a,mix(.409,h,u),.018+.019*u)
  wire(m,pt,.0022,0x563c2c,6,5)
  for(const side of [-1,1]){
   const feather=(u,v)=>{
    const t=.53+.46*v,x=pt(t),b=side*u*.009*sin(PI*(.18+.81*v))
    return [x[0]+b,x[1]-.52*b*d-.01*u,x[2]+cos(a)*b*.53]
   }
   grid(m,3,7,feather,null,j%2?0xf2ded1:0xc6b8a2,(u,v)=>.85+.15*sin(v*38))
  }
 }
 if(id===0){
  const arc=u=>[d*(-.22+.54*(1-u)+.092*sin(TAU*u)-.018*sin(4*PI*u)),.713-.84*u,.236+.026*sin(PI*u)]
  wire(m,arc,u=>.004+.006*sin(u*PI)+.003*cos(4*PI*u),0x57311f,55,8)
  wire(m,u=>p3(arc(0),arc(1),u),.00105,0xf2d6bc,3,4)
  for(const h of [0,.16,.42,.51,.86,.98])wire(m,u=>arc(h+.02*u),.011,p.metal,5,7)
 }
}
function mantle(b,m,id,p){
 const heavy=id===7
 const cape=[442,430,548,517]
 const angle=(u,v)=>{
  const folds=.013*sin(u*47-1.8*v)+.008*sin(u*73+2*v)
  const x=(.78+.38*v)*(.43*u-.218)
  const y=.439-.64*v-.033*abs(u*2-1)**2-.01*sin(u*21)*v
  const z=.128+.104*v-.036*abs(u-.5)*2+folds
  return [x,y,z]
 }
 if(heavy){
  const roof=(u,v)=>{
   const a=PI*u,r=.099+.015*v
   return [-.103-.083*v,.347-.019*v+.115*sin(a)+.009*cos(4*PI*u+5*v),r*cos(a)-.019]
  }
  grid(b,30,12,roof,(u,v)=>rect(cape,u,v))
  grid(b,60,24,angle,(u,v)=>rect(cape,.5-.455*cos(4*PI*u),v))
  tuck(m,u=>angle(u,.965),p.metal,.0022,60)
  tuck(m,u=>angle(u,.99),p.metal,.00125,60)
  tuck(m,v=>angle(.989,v),p.metal,.0021,18)
  tuck(m,v=>angle(.016,v),p.metal,.0021,18)
 }
}
const tailored=couture({grid,rect,tuck,wire,pin})
const cutwork=drapery({grid,rect,tuck,wire})
const garments=castAccents({wire,ring,tuck,pin,grid,rect,p3})
function mount(torso,limbs,hip,id,shape,plate){
 const parent=new T.Group(),tunic=new T.Group(),sash=new T.Group()
 const {fabric,metal,p}=textile(portraitImage(id),patterns[id]),ink={fabric,metal}
 const attachments=[]
 const place=(joint,part)=>{
  joint.add(part)
  attachments.push(part)
 }
 const q=proportions(shape)
 const fitted=p.cast
 place(torso,tunic);place(fitted?torso:hip,sash)
 if(fitted){
  sash.position.y=p.code==='M04'?.124:p.female?.121:.106
  sash.scale.set(.921*q.width/q.breadth,.815,.939*q.waistZ/q.depth)
 }
 let coatCount=0,sashCount=0
 layer(tunic,(b,m)=>{
  jacket(b,m,id,p,q)
  if(id===0||id===8)quiver(b,m,p,id)
  if(id===9)necklace(b,m,p)
  coatCount=m.ix.length
  if(p.cast)garments.back(b,m,p)
 },ink)
 const plume=new T.Group()
 tunic.add(plume)
 layer(plume,(b,m)=>mantle(b,m,id,p),ink)
 layer(sash,(b,m)=>{
  belt(b,m,id,p)
  sashCount=m.ix.length
  if(p.cast&&!bespoke(p))garments.charm(b,m,p)
 },ink)
 const articulated=[]
 for(const {arm,d,elbow,clavicle} of limbs){
  if(bespoke(p)){
   const cap=new T.Group(),inverse=new T.Quaternion()
   cap.name='锦衣 · 肩披'
   place(arm,cap)
   layer(cap,(b,m)=>{
    if(p.code==='M04')cutwork.pauldrons(b,m,p,d)
    tailored.shoulders(b,m,p,d)
   },ink)
   articulated.push(()=>{
    inverse.copy(arm.quaternion).invert()
    const amount=unit((1-arm.quaternion.w**2)*1.45)
    cap.quaternion.identity().slerp(inverse,.75-.34*amount)
    cap.quaternion.multiply(clavicle.quaternion)
    cap.position.y=-.008+.006*amount
   })
  }
  for(const cuff of [true,false]){
   const a=new T.Group()
   place(cuff?elbow:arm,a)
   layer(a,(b,m)=>sleeve(b,m,p,id,d,cuff),ink)
  }
 }
 const pearl=p.code==='M04'?summoningPearl(limbs.find(l=>l.d===1).wrist,place):null
 const drawn=p.code==='N04'?frostSword(limbs.find(l=>l.d===-1).wrist,place):null
 const silk=floatingSilk(p,p.code==='F03'?portraitImage(id):plate,limbs,torso,place)
 const full=cutFullRobe(id,p,limbs,hip,place,p.code==='F03'?waveImage():plate)
 const coatMesh=tunic.children.find(c=>c.material===metal)
 const sashMesh=sash.children.find(c=>c.material===metal)
 return {id,attachments,plume,fabric,pattern:p,full,pearl,silk,drawn,
  move(){for(const update of articulated)update()},
  stow(hide){
   if(!full)return
   // The long spear and hanging scholar's brush cannot pass through a seat.
   // Both are the last indexed components of their joint's existing batch.
   coatMesh?.geometry.setDrawRange(0,hide?coatCount:Infinity)
   sashMesh?.geometry.setDrawRange(0,hide?sashCount:Infinity)
  },
  setVisible(on){
   for(const group of attachments)group.visible=on
   if(full)for(const [mesh,visible] of full.hidden)mesh.visible=!on&&visible
  },
  dispose(){
   this.setVisible(false)
   parent.add(...attachments);disposeTree(parent);parent.clear()
  }
 }
}
export function portraitRobes(torso,limbs,hip){
 const joints=[torso,hip,...limbs.flatMap(l=>[l.arm,l.elbow])]
 let want=-1,loading=null,current=null,key='',model,active=false,old=[],lap=null,changed=false
 function bindLap(){
  if(!lap)return
  const {mesh,uv}=lap
  const p=current.pattern
  const [length,width,depth]=p.lap||lapSizes[want]
  Object.assign(mesh.userData,{lapLength:length,lapWidth:width,lapDepth:depth})
  const data=uv.clone()
  for(let k=0;k<data.count;k++){
   const a=uv.getX(k),h=unit(1-uv.getY(k)*2)
   const fold=.5+.496*sin((a-.5)*TAU*2)
   const [x,y]=p.skirt?rect(p.skirt,fold,h):rect(h>.93?p.rim:p.hem,fold,h>.93?(h-.93)/.07:h)
   data.setXY(k,x/W,1-y/H)
  }
  mesh.visible=true
  mesh.material=current.fabric
  mesh.geometry.setAttribute('uv',data)
 }
 function freeLap(){
  if(!lap)return
  const {mesh,material,uv}=lap
  mesh.visible=true
  mesh.material=material
  mesh.geometry.setAttribute('uv',uv)
  delete mesh.userData.lapLength
  delete mesh.userData.lapWidth
  delete mesh.userData.lapDepth
  lap=null
 }
 function release(){
  freeLap()
  for(const {mesh,visible} of old)mesh.visible=visible
  old.length=0
  if(current)current.setVisible(false)
  active=false
 }
 function change(){
  if(!active||!changed)return
  changed=false
  const next=JSON.stringify([want,model.body])
  if(key===next){if(lap&&lap.mesh.material!==current.fabric)bindLap();return}
  key=next
  current?.dispose()
  current=mount(torso,limbs,hip,want,model.body,loading?.[1])
  bindLap()
 }
 function step(t,pose,style){
  if(style!=='sail'||!patterns[want]||!model||typeof document==='undefined'){
   if(active)release()
   return false
  }
  // Keep the animated base outfit until both swatches decode. Hold the
  // pending reference locally so an evicted image cannot restart the load.
  if(loading){
   if(loading.some(img=>img&&!img.naturalWidth&&!img.complete)){
    if(active)release()
    return false
   }
  }
  if(!active){
   for(const parent of joints)for(const mesh of parent.children){
    if(mesh.userData.garment==='skirt')lap={mesh,uv:mesh.geometry.getAttribute('uv'),material:mesh.material}
    if(mesh.userData.garment==='garment'){
     old.push({mesh,visible:mesh.visible})
     mesh.visible=false
    }
   }
   active=changed=true
  }
  change()
  loading=null
  // Retain the trouser underlayer while seated, mounted and in battle.
  const skirt=lap?.mesh.geometry.attributes.position
  if(!current.full&&skirt&&skirt.getY(skirt.count-1)<-.27){
   const lifted=pose.cue?.action==='kick'||pose.cue?.air>.04||pose.cue?.speed>.31
   for(const limb of limbs)limb.pants.visible=lifted
  }
  current.setVisible(true)
  current.pearl?.(t,pose.offering||0)
  current.move()
  current.drawn?.(pose.display||0)
  current.stow(pose?.activity==='sit'||pose?.activity==='lie'||pose?.activity==='side'||current.drawn&&pose.display>.72)
  if(current.full&&lap){
   const hem=current.full.hem
   hem.mesh.visible=hem.update(t,lap.mesh,pose)
   lap.mesh.visible=!hem.mesh.visible
  }
  current.silk?.(t,pose,current.full?.hem.mesh.visible)
  current.plume.visible=!pose?.customCape&&!pose?.bareCape
  return true
 }
 return {setFace(f,id){model=f;want=f?.animal?-1:id;changed=true
  loading=want===28?[portraitImage(want),waveImage()]:hasPlate(want)?[portraitImage(want),fullBodyImage(want)]:null},step}
}
