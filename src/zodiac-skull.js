import {clamp} from './atlas.js'
import * as T from 'three'
import {oval,ink,surface,smooth} from './zodiac-forms.js'
const {sin,cos,sqrt,max,min,abs,pow,PI}=Math
const snow=0xf6f2e1
const coats=[]
// Brow and nose landmarks for the twelve branches followed by the companion forms.
// Width, facial height, profile depth, lower-face taper, snout width, projection,
// snout height, nose level, coat, bib, crown, eye centre/radii/lift/iris.
export const types=[
 [.91,.95,.89,.15,.39,.42,.37,-.32,0x88756d,0xfbe4c7,0x55484a, [.434,.019,.167,.141,.014,0x854f34]],
 [1.03,1.03,.95,.19,.52,.42,.49,-.49,0x884534,0xd5a777,0x462831,[.536,.054,.215,.115,.052,0xc07031]],
 [1.08,1.03,.94,.095,.50,.35,.43,-.37,0xe47d2e,0xffefd6,0x9b431c,[.452,.009,.221,.111,.049,0xf3b446,.3]],
 [.92,.98,.87,.14,.394,.32,.31,-.39,0xfaf3e7,0xfffbef,0xc5acac,[.451,.024,.177,.147,.03,0xbb5a6d]],
 [1.02,.99,.972,.14,.48,.67,.45,-.31,0x218582,0xe7dda5,0x143555,[.476,.065,.227,.112,.056,0xffcf64,.83]],
 [1.055,.799,1.049,.086,.69,.396,.414,-.19,0x318773,0xc9dca0,0x0a3b43,[.504,.033,.197,.141,.069,0xf5bd50,1]],
 [.823,1.155,.99,.077,.51,.57,.689,-.665,0xb55a34,0x7a4034,0x5a2b2b,[.506,.124,.169,.112,.052,0x7a442b]],
 [.872,1.034,.959,.16,.41,.32,.49,-.439,0xe6c397,0xffecd1,0x8b5840,[.457,.033,.192,.142,.025,0xe6af64]],
 [1.005,.957,.916,.17,.478,.245,.39,-.333,0x8d4928,0xf9c7a8,0x583126,[.365,.037,.198,.15,.016,0x9c5531]],
 [.844,.977,.879,.193,.395,.148,.443,-.205,0xcf5235,0xf7b63e,0x952329,[.457,.062,.188,.147,.052,0xe89e38]],
 [.984,1.034,.973,.155,.523,.523,.411,-.365,0xc96a31,0xffedd1,0x7a3722,[.441,.035,.206,.145,.031,0x84402b]],
 [1.09,.981,.948,.094,.606,.27,.437,-.375,0xf0ac91,0xffdfc1,0xcc7c6b,[.489,.042,.151,.117,.027,0x783c32]],
 [1.033,.962,.881,.12,.422,.262,.38,-.333,0xb1b2bc,0xfff5dc,0x4a4853,[.433,.004,.223,.157,.038,0x57bea6,.7]],
 [1.045,.938,.91,.283,.382,.498,.343,-.41,0xfbede3,0xfff9ed,0xf5ac7e,[.449,.034,.234,.102,.088,0xd8692d,.45]],
 [1.01,1.026,.99,.165,.436,.478,.428,-.425,0x737887,0xe6e0d6,0x27314a,[.452,.034,.214,.098,.064,0x80dbff,.3]],
 [.836,1.047,.963,.225,.408,.396,.44,-.489,0xc47741,0xfbe2ba,0x7f372a,[.417,.063,.198,.148,.039,0x7e4131]],
 [1.125,.982,.959,.03,.483,.27,.38,-.376,snow,0xfff7ea,0xc8bcac,[.398,.033,.153,.128,.029,0xb47c47]]
]
export function sculpt(i,kit){
 const [rx,ry,rz,taper,width,reach,h,my,tone,cream,tip,eye]=types[i]
 const [ex,ey,w,eh,tilt]=eye
 function back(a,y){
  const r=radius(y)
  return [r*rx*sin(a),y,r*rz*cos(a)]
 }
 const palette=[tone,cream,tip].map(k=>new T.Color(k)),dye=new T.Color()
 const bronze=new T.Color(0xfadf90),umber=new T.Color(ink),scarlet=new T.Color(0xc83d37),pearl=new T.Color(0xfff4d3)
 const jowl=[.053,.031,.068,.039,.081,.022,.018,.041,.036,.027,.088,.055,.08,.106,.086,.05,.088][i]
 function radius(y){
  const t=y/ry
  return sqrt(max(1e-6,1-t*t))*(1+t*taper*(t<0?1.3:.41) +jowl*oval(0,y+.265,1,.261)-.031*oval(0,y+.651,1,.251))
 }
 function front(x,y){
  const a=abs(x),q=a-ex
  const puff=oval(a-.167,y-my-.022,width*.81,h)+.28*oval(x,y-my+.15,width,h*.735)
  const brow=oval(q,y-ey-.183-.33*q,w*1.2,.139)
  const orbit=oval(q,y-ey-q*tilt/w,w*1.24,eh*1.42)
  const bridge=oval(x,y-my*.4,width*.53,h*1.15)
  return (reach*puff+.113*brow-.051*orbit+.095*bridge)*smooth((1-abs(y/ry))*9)*smooth((rx*radius(y)-a)*7)
 }
 function depth(x,y){
  const r=radius(y),u=x/(r*rx),v=sqrt(max(.00001,1-u*u))
  return -v*(r*rz+front(x,y))
 }
 function color(x,y,a){
  const p=abs(x),q=p-ex
  const noise=.009*sin(p*100+y*46)*sin(y*53-a*17)+.003*sin(y*311+p*147)
  const mask=smooth((cos(a)-.13)*3.52),level=pow(max(0,y/ry),3)
  const edge=y+noise,mu=oval(p,edge-my,width*1.39,h)
  dye.copy(palette[0]).lerp(palette[2],.35*level+.43*smooth((-cos(a)-.15)*1.41))
  const paint=(k,n)=>{if(n>0)dye.lerp(k,min(1,n*mask))}
  let bib=smooth((mu-.28)*3.4)
  if([6,7,10,15].includes(i))bib=max(bib,smooth((.061+.116*max(-.7,y)+.063*cos(y*5.71)-p+noise)*19))
  if(i===10||i===13||i===14||i===15)bib=max(bib,smooth((p*.14-.176-edge-.12*sin(4*p)) *13))
  if(i===0)bib=max(bib,smooth((-.32+.37*p-edge)*14))
  if(i===3)bib=max(bib,smooth((p-.42-y*1.3)*2.4))
  if(i===8)bib=max(smooth((oval(q,y-.06,.49,.51)-.462)*9),smooth((oval(x,y+.337,.734,.614)-.38)*12))
  if(i===5)bib=max(smooth((-.388+.203*p-edge)*22),.11*(1+cos(95.*edge)))
  if(i===9)bib=smooth((-.19+.28*p-edge)*12)
  if(i===11)bib*=.45
  if(i===4)bib*=.44
  paint(palette[1],bib)
  if([2,4,10,14].includes(i)){
   paint(pearl,.95*oval(q,y-ey-.2-.18*q,.28,.102))
   paint(pearl,.98*oval(q,edge-ey+.147-.37*q,.24,.108))
  }
  if(i===0||i===3||i===11||i===8)paint(scarlet,.21*oval(q-.097,edge+.206,.156,.076))
  if(i===16){
   const patch=oval(q+(edge-.02)*.51,edge+.061,.292,.397)
   paint(umber,smooth((patch-.321)*7.9))
  }
  if(i===2||i===12){
   const shade=i===2?umber:palette[2],opacity=i===2?.99:.77
   const stripe=(center,r,fade)=>paint(shade,smooth((r-abs(center-edge)) *42)*opacity*fade)
   const forehead=oval(p-.01,edge-.56,.63,.41)
   for(const v of [.376,.591,.786]){
    const len=.617+.207*sin(v*4.166)
    stripe(v-.046*sin(6*p)+.06*p,.015+.068*(1-p/len),smooth((len-p)*4)*forehead*1.86)
   }
   paint(shade,opacity*smooth((.062+.015*sin(edge*18)-p+noise)*38)*smooth((y-.14)*4.7))
   for(let j=0;j<3;j++)stripe(.29-.31*j+.47*(p-.83)+.054*sin(p*11),.047+j*.019,smooth((p-.59)*4.5))
   paint(shade,.84*oval(p-.27,edge+.115+.9*(p-.27),.063,.195))
  }
  if(i===14){
   const m=smooth((edge-.32+.15*cos(8*p))*6.8)
   paint(palette[2],.94*max(m,smooth((.173-.21*abs(y-.1)-p+noise)*25)*smooth((y+.33)*6)))
  }
  if(i===13){
   paint(scarlet,smooth((.119-abs(edge-.44*q+.055))*16)*smooth((p-.57)*6))
   paint(scarlet,smooth((.026-abs(edge+.116-.41*q+noise))*39)*smooth((p-.46)*9))
   paint(scarlet,.85*oval(q,edge-.186-.365*q,.31,.042))
   paint(scarlet,smooth((.136-abs(x)-.48*abs(y-.357))*32))
  }
  if(i===15||i===4){
   for(let j=0;j<3;j++)paint(pearl,smooth((.048- Math.hypot(p-.53-.095*j,y+.224-.035*j))*80))
  }
  if(i===5||i===4){
   const raw=edge*9-.24*sin(p*6),cell=Math.round(raw),sx=p*7+cell*.5
   const ridge=raw-cell+.23*cos(sx*PI*2)
   const fade=smooth((edge+.18)*2)
   paint(bronze,.61*smooth((ridge-.14)*4)*fade)
   paint(palette[2],.68*smooth((-ridge-.16)*3)*fade)
  }
  if(i===9)paint(scarlet,smooth((.47-Math.hypot(q,edge-.07))*8))
  const socket=oval(q,y-ey-tilt*q/w,w*1.31,eh*1.37)
  paint(umber,.91*socket)
  if(i===11||i===3)paint(scarlet,.31*oval(q-.15,y+.227,.193,.105))
  const t=clamp((-.32-edge)*1.1)
  return dye.multiplyScalar(1.007-.41*t-.07*abs(sin(a))+.042*sin(a*139+y*29))
 }
 // Sample symmetric markings once per species. The coat follows the surface
 // meridians, with linear vertical spacing for crisp strokes around the eyes.
 const wTex=156,hTex=224
 if(!coats[i]){
  const data=new Uint8Array(wTex*hTex*4)
  let offset=0
  for(let v=0;v<hTex;v++){
   const y=ry*(2*(v+.5)/hTex-1),r=radius(y)
   for(let u=0;u<wTex;u++){
    const a=(u+.5)*PI*.5/wTex
    const c=color(r*rx*sin(a),y,a)
    data[offset++]=Math.min(255,Math.round(255*c.r))
    data[offset++]=Math.min(255,Math.round(255*c.g))
    data[offset++]=Math.min(255,Math.round(255*c.b))
    data[offset++]=255
   }
  }
  coats[i]=data
 }
 const map=new T.DataTexture(coats[i],wTex,hTex)
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 kit.coat=map
 const b=kit.b,start=b.uv.length,rows=54,n=100
 surface(b,rows,n,(a,t)=>{
  const y=-ry*cos(PI*t),r=radius(y),x=rx*r*sin(a),z=-cos(a)*(rz*r+(cos(a)>0?front(x,y):0))
  return [x,y,z,cos(a)>.24?0xffffff:color(x,y,a)]
 })
 // Reserve UVs above 2 for this surface. Fur trim shares the same batch but
 // uses its own vertex dyes and the original zero-to-one coordinates.
 for(let j=0;j<=rows;j++)for(let x=0;x<n;x++){
  const u=4*min(x,n-x)/n,offset=start+(j*n+x)*2
  b.uv[offset]=u
  b.uv[offset+1]=2.5-.5*cos(PI*j/rows)
 }
 return {eye,depth,back,my,rx,ry,tone,tip,cream}
}
