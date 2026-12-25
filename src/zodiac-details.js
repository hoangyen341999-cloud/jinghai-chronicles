import {sides,ink,flax,gold,jade,brass,mirror,surface,palette} from './zodiac-forms.js'
import {TAU,mix} from './atlas.js'
const {PI,sin,cos,abs,pow}=Math
const peach=0xbc635e
export function details(i,kit,model){
 const {b,hair,metal,trim}=kit
 const {depth,eye,my,tip,tone,cream}=model
 const [ex,ey,ew,eh,tilt]=eye
 const draw=(s,pts,c,offset=.009,n=6)=>hair(pts.map(([x,y,r])=>[s*x,y,depth(x,y)-offset,r]),c,n,4)
 const line=(s,x0,y0,x1,y1,bend,r,c=ink)=>{
  const pts=[]
  for(let j=0;j<10;j++){
   const f=j/9
   pts.push([mix(x0,x1,f),mix(y0,y1,f)+bend*sin(PI*f),r*(1-f*.975)])
  }
  draw(s,pts,c,.011,6)
 }
 const lightMuzzle=[0,2,3,10,12,13,14,15,16].includes(i)
 const z=depth(0,my)
 if([1,4,6,11].includes(i)){
  const scale=i===11?.363:i===6?.437:.481
  const h=i===1?.224:i===11?.221:i===4?.16:.193
  const c=i===11?0xf08077:i===6?0x463138:i===4?0x127264:0x543b3c
  const tint=palette(c,i===11?0xffb094:i===4?0x50a87a:0x644548)
  const zw=i===4?.147:.163
  surface(b,24,48,(a,t)=>{
   const u=(sin(PI*t)**.732),x=scale*sin(a)*u,y=my-cos(PI*t)*h
   return [x,y+.038*(1-cos(a*2))*u,z+.023-(zw+.034)*cos(a)*u+.103*x*x/(scale*scale),tint(t)]
  })
  for(const s of sides){
   const x=scale*(i===11?.43:.62),y=my+.02
   const nostril=z-(i===11?.141:i===4?.087:.098)
   const u=i===11?.047:.074,v=i===4?.051:i===6?.088:.067
   b.ball(s*x,y,nostril,u,v,.034,0x150e14,15,10)
   const p=[]
   for(let j=0;j<14;j++){
    const a=j*TAU/13
    p.push([x+u*1.012*sin(a),y+v*1.08*cos(a),nostril-.017+.021*sin(a),.013+.006*cos(a)])
   }
   hair(mirror(p,s),i===11?0xca5c53:i===4?0x285d46:0x38242b,6,1)
   line(s,0,my-h-.061,scale*.807,my-h-.024,-.031,.023)
  }
  if(i===1){
   const p=[]
   for(let j=0;j<=26;j++){
    const angle=(j/26-.5)*PI*1.666
    p.push([.238*sin(angle),my-.196-.193*cos(angle),z-.17-.021*cos(angle),.023])
   }
   trim(p,[brass,gold,0xffef8f,gold,brass],8,1)
   metal.ball(0,my-.392,z-.191,.042,.036,.04,gold)
  }
 }else if(i===5){
  for(const s of sides){
   const x=.134,y=-.229
   draw(s,[[x-.041,y-.054,.002],[x,y,.026],[x+.054,y+.014,.002]],ink)
   line(s,0,my-.198,.646,my-.091,-.038,.018)
   for(let j=0;j<3;j++)line(s,.43+j*.057,-.426+j*.044,.62+j*.048,-.342+j*.053,-.03,.006,0x8c9861)
  }
 }else if(i===9){
  surface(b,17,35,(a,t)=>{
   const w=.341*pow(1-t,.72),k=cos(a)
   return [w*sin(a),-.201-.376*t*t+k*.241*pow(1-t,.47),-.949-.651*t,0xf4b52e,.84+.13*k]
  })
  for(const s of sides){
   hair(mirror([[.234,-.337,-1.053,.045],[.179,-.407,-1.337,.068],[0,-.541,-1.552,.016]],s),[0xbb5a21,0xfc9d32],10,6)
   b.ball(s*.123,-.136,-1.267,.045,.021,.032,0x643221,9,6)
   b.ball(s*.772,-.209,-.08,.142,.279,.212,0xf8e2bc,14,8)
  }
 }else if(i===8){
  for(const s of sides){
   const x=.099,y=my+.048
   b.ball(s*x,y,depth(x,y)-.007,.047,.038,.03,0x6d342b,15,8)
   draw(s,[[.185,y,.002],[.118,y+.065,.018],[.043,y+.025,.009]],0xc58260)
   line(s,0,my-.289,.359,my-.195,-.038,.02)
  }
 }else{
  const mild=[0,3,7,12,13].includes(i),size=i===15?.155:i===7?.138:mild?.119:.189
  const color=i===0||i===3||i===12?peach:i===2?0x75352c:i===7?0x673a38:ink
  const tint=palette(ink,color,color,i===3?0xe49f8d:0x69505b)
  surface(metal,19,33,(a,t)=>{
   const r=pow(sin(PI*t),.623)*size,x=r*(.56+.87*t)*sin(a)
   return [x,my-.593*size*cos(PI*t)-.051*x*x,z-.036-.54*r*cos(a)+.071*x*x/(size*size),tint(t)]
  })
  for(const s of sides){
   const x=size*.619,y=my+.017
   b.ball(s*x,y,z-.029-.344*size,.142*size,.082*size,.115*size,0x1c141b,9,6)
   const lower=my-size*.53-.089
   line(s,0,my-.016,.002,lower,.003,.014)
   line(s,0,lower,mild?.205:.281,lower+(mild?.014:.021),-.028,.014)
  }
 }
 for(const s of sides){
  const ridge=[],fold=[]
  for(let n=0;n<=11;n++){
   const f=n/11,a=sin(f*PI),x=ex+(f*2-1)*ew*1.27,y=ey+eh*.23+tilt*(f*2-1)+(eh+.057)*pow(a,.615)
   ridge.push([x,y,.001+a*([2,4,13,14].includes(i)?.017:.01)])
   fold.push([x,y+.044,.002+a*.017])
  }
  if(i!==16)draw(s,ridge,i===3?0xbe8e75:[2,4,5,6,13,14].includes(i)?ink:tip,.005)
  if([2,4,10,13,14].includes(i))draw(s,fold,flax,.002)
  if([0,2,3,4,10,12,13,14,16].includes(i)){
   for(let j=0;j<6;j++){
    const x=.164+.067*(j%3),y=my-.033-.075*~~(j/3)+.02*sin(j*2)
    b.ball(x*s,y,depth(x,y)-.008,.012,.011,.011,lightMuzzle?0x89624e:0x312634,6,4)
   }
   const size=i===4?1.35:i===0||i===2||i===12||i===13?1:.665
   for(let j=0;j<(i===4?2:4);j++){
    const x=.272+.034*j,y=my+.031-.057*j,z=depth(x,y)-.015
    const p=[[x,y,z,.006],[x+.191,y+.061,z-.063,.005],[x+.43*size,y+.092-j*.028,z-.07,.004],[x+.726*size,y+.06-j*.045,z+.09,.003],[x+.86*size,y-.087-j*.067,z+.31,.0007]]
    if(i===4){
     p.length=2
     p.push([.91,-.224,-1.794,.011],[1.221,-.344,-1.696,.014],[1.396,-.408,-1.513,.017],[1.537,-.286,-1.281,.014],[1.493,-.022,-1.105,.011],[1.316,.222,-1.038,.001])
     if(j===0)trim(mirror(p.map(([x,y,z,r])=>[x,y,z,r*1.5+.006]),s),[brass,flax,gold],7,6)
    }else hair(mirror(p,s),[0x7c5e49,flax,flax],5,3)
   }
  }
 }
}
// Wisps frame the muzzle and tuck back toward the neck. Their backs are
// visible in play, as are the mane and each species' distinctive silhouette.
export function ruff(i,kit,shape){
 const {hair,b,metal,trim,light}=kit,{tone,tip,cream,rx,depth}=shape
 if([4,5,6,13,15].includes(i)){
  const y=i===6?.511:i===5?.48:i===15?.571:.52
  const z=depth(0,y)
   for(const s of sides){
    const p=[]
    for(let j=0;j<=20;j++){
     const x=s*rx*.803*j/20,q=y+.174*sin(j*PI/20)+.057*j/20
     p.push([x,q,depth(x,q)-.006,.008+.009*sin(j*PI/20)])
    }
    trim(p,[brass,gold,gold],6,1)
   }
   metal.ball(0,y,z-.013,.101,.146,.058,brass,11,8)
   metal.ball(0,y,z-.027,.093,.133,.058,gold,11,8)
   const gem=i===6?0xc94c35:jade
   metal.ball(0,y,z-.065,.069,.105,.05,gem,14,8)
   light.ball(.019,y+.054,z-.103,.014,.019,.008,flax,7,4)
   light.ball(-.012,y-.066,z-.097,.022,.009,.005,0x5cd5cf,8,4)
 }
 if([2,4,8,12,13,14].includes(i)){
  for(const s of sides)for(let j=0;j<12;j++){
   const f=j/11,x=rx*(.875-.307*f**2),y=.164-.813*f
   const l=([4,14,13].includes(i)?.563:i===12?.315:.413)*(.81+.148*sin(2.87*j)+.07*cos(7*j))
   const r=(i===4?.145:.098)*(.97+.14*cos(2.64*j)),offset=.053*sin(j*2.87)
   const z=-.421+.163*f+offset
   const p=[[x-.234,y+.045,z-.099,r*.765],[x+.014,y-.042,z,r],[x+l*.52,y-.063-.129*f,z+.133,r*.76],[x+l*.806,y-.037-.277*f+.47*offset,z+.241,r*.414],[x+l,y+.069-.447*f+offset,z+.343,.001]]
   const c=i===4?[tip,tone,0x73d7c1]:j<4?[tip,tone,tone]:[tone,cream,cream]
   hair(mirror(p,s),c,9,3,.889,1)
   const a=mirror(p.map(([x,y,z,r],k)=>[x,y+r*.127,z-r*.746,k===4?.001:.017]),s)
   hair(a,[tone,i===4?jade:j<4?tip:cream],5,2)
  }
 }
 if([2,8,12,13,14].includes(i)){
  for(const s of sides)for(let j=0;j<7;j++){
   const f=j/6,x=.183+.362*f,y=-.712+.079*f*f,z=depth(x,y)
   const l=.266-.113*f+.059*sin(j*2.62)
   const p=[[x,y,z+.134,.071],[x*1.053,y-.094,z+.166,.058],[x*1.176,y-l*.73,z+.213,.037],[x*1.141+.052,y-l,z+.241,.001]]
   const shades=[tone,tone,i===8?tip:cream]
   hair(mirror(p,s),shades,7,3,.741,.9)
  }
 }
 if(i===7||i===4)for(let j=-4;j<=4;j++){
  const x=j*.067
  hair([[x,-.634,-.713,.126],[x*1.243,-.864,-.927,.093],[x*1.169,-1.048+.026*abs(j),-.869,.072],[x*1.481+.067,-1.309+.043*abs(j)+.048*sin(j*2.84),-.946,.001]],
   i===7?[cream,cream,0xce9a6a]:[tone,0x388891,0x234a5b],9,4,1,1)
 }
 if(i===8||i===10||i===0||i===12||i===11){
  for(let s of sides)for(let j=0;j<3;j++){
   const x=.121*j
   hair(mirror([[x,.77,-.36,.069],[x+.077,.892,-.278,.108],[x+.044,.972,-.104,.081],[x-.043,.997+.088*(2-j),-.27,.001]],s),[tone,tone,tip],9,5,.929,1)
  }
 }
}

// The actor is usually seen from the back on the islands. Bind the hair with
// silk cords, a small gilt knot over the nape and two free, swaying ends.
export function clasp(i,kit,shape){
 const {trim,metal,hair}=kit,{back}=shape
 const knots=[0x336b78,0x92392c,0x802f21,0x97638b,0x064957,0x223f54,0x742836,0x2d6168,0x912925,0x6a1326,0x32455c,0xab4351,0x23547d,0x8e1a29,0x28324c,0x1f5d5d,0x87232a]
 const silk=knots[i],stone=[0,1,3,6,9,11,12,14].includes(i)?0xca5136:jade
 const y=i===5||i===6||i===4?-.176:-.042,z0=back(0,y)[2]
 const cord=(a,y,r,offset=0)=>{
  const [x,h,z]=back(a,y)
  return [x*(1+offset),h,z*(1+offset),r]
 }
 for(const s of sides){
  for(let j=0;j<=1;j++){
   const p=[]
   for(let n=0;n<=17;n++){
    const f=n/17,a=1.322*f,h=y+.226*sin(f*PI*.6)+f*.12+f*.091*j
    p.push(cord(s*a,h,(j?.017:.035)*(1-.93*f*f),.014))
   }
   if(j)trim(p,[brass,gold,brass],7,1)
   else hair(p,[silk,silk,gold],8,1)
  }
  const leaf=[]
  for(let k=0;k<=15;k++){
   const f=k/15,a=s*(.073+.302*f+.052*sin(f*PI*2))
   leaf.push(cord(a,y+.079+.196*f+.137*sin(f*2*PI),.015,.077))
  }
  trim(leaf,[brass,gold,gold],6,1)
  const [x0,y0,z]=leaf[7]
  metal.ball(x0,y0,z,.056,.044,.038,stone,9,7)
  kit.joint(0,(x,y)=>-y-.092,()=>{
   const ribbon=[[.031,y-.056,z0+.083,.034],[.122,y-.236,z0+.093,.077],[.157,y-.483,z0+.031,.062],[.302,y-.782,z0-.132,.045],[.377,y-.946,z0-.186,.001]]
   hair(mirror(ribbon,s),[silk,silk,0xd39550,gold],8,4,.3)
   trim(mirror(ribbon.map(([x,y,z,r])=>[x-r*.678,y,z+r*.293,r*.105]),s),[gold,brass,gold],5,3)
  })
 }
 metal.ball(0,y,z0+.066,.163,.182,.089,brass,13,9)
 metal.ball(0,y,z0+.107,.146,.161,.076,gold,13,9)
 metal.ball(0,y,z0+.152,.096,.113,.056,stone,14,8)
 metal.ball(0,y-.194,z0+.11,.051,.082,.055,gold,10,6)
}
