// Each look has an inner gown, an independently draped coat and a facing.
// Coordinates are measured in 256x384 contact-print units. The boots use
// matching leather or silk swatches from the same full-length portrait.
import * as T from 'three'
import {Batch} from './craft.js'
import {fullBodyImage,hasPlate} from './full-plates.js'
const {PI,sin,cos,abs,pow,max,min,sqrt}=Math, TAU=PI*2
const mix=(a,b,k)=>a+(b-a)*k
// cut, length, sweep, inner, coat, brocade, shoe, upper colour, piping
const cuts={
 B01:['train',842,341,[108,183,149,340],[83,225,115,342],[123,178,132,304],[113,355,122,367],0xbfb392,0xeacfac],
 B02:['wrap',806,305,[116,212,154,334],[96,196,112,330],[104,197,112,331],[143,350,151,365],0x372725,0xa37b49],
 B06:['train',849,306,[106,185,142,344],[135,232,163,332],[120,172,130,278],[105,357,115,371],0xb7aab2,0xe4c3ae],
 B07:['wrap',733,334,[128,198,147,308],[84,205,124,306],[111,189,123,307],[147,330,155,356],0x332622,0x977344],
 B08:['ink',836,295,[91,211,155,339],[85,238,115,337],[110,230,123,326],[96,354,104,361],0x362f2a,0xc8b79b],
 B10:['veil',831,338,[119,221,162,339],[83,206,113,336],[90,217,103,333],[100,355,111,365],0xd8c3bc,0xb08ca7],
 F01:['train',834,306,[109,168,141,330],[92,221,115,326],[109,169,119,316],[97,353,104,361],0xb0946b,0xc79c54],
 // No full-length scan exists for F03. Use the original sea-silk tile
 // on independent panels, with a wide pleated underskirt and gold facing.
 F03:['veil',854,349,[0,0,252,375],[20,13,201,286],[42,72,127,355],[120,112,160,181],0x65928a,0xd8bf8c],
 F02:['guard',699,293,[109,172,141,302],[81,228,113,282],[94,225,108,282],[134,322,143,350],0x402c2d,0xbd896a],
 F04:['tier',810,327,[87,171,137,336],[114,254,154,323],[113,237,124,308],[106,350,113,365],0x575061,0xf4e6c5],
 F05:['veil',805,372,[116,207,151,331],[87,185,107,316],[128,191,142,329],[129,351,136,356],0xa53720,0xf3b454],
 F06:['armor',706,327,[103,172,154,311],[125,167,154,251],[108,164,117,261],[141,314,149,349],0x271e20,0xaf8752],
 F08:['veil',850,328,[109,180,151,343],[78,194,103,341],[112,196,120,321],[110,360,118,372],0xd5b1a9,0xdcada5],
 F10:['veil',856,375,[99,192,151,336],[72,225,105,333],[119,197,135,318],[89,357,96,368],0xf1e4d8,0xcec4b5],
 M01:['veil',833,388,[109,174,142,330],[82,219,114,336],[128,189,141,303],[87,354,94,365],0xece1cf,0xc1a778],
 M02:['armor',665,307,[88,171,143,276],[103,159,139,236],[132,174,149,240],[149,307,155,342],0x2f2527,0xba976d],
 M03:['split',678,295,[102,175,144,300],[116,207,149,289],[113,227,129,292],[93,325,98,351],0x432a22,0xb0834b],
 M04:['scale',735,342,[130,157,154,297],[92,178,114,292],[130,157,154,297],[83,311,90,344],0x1e393b,0xb1ac82],
 M05:['wrap',820,309,[116,196,165,332],[92,214,123,330],[119,200,130,308],[91,351,98,361],0x593e2a,0xb7a67a],
 M06:['split',741,304,[109,172,132,310],[130,217,166,305],[135,183,149,225],[151,313,159,348],0x392322,0x8b6446],
 M07:['wrap',838,333,[102,187,157,345],[73,206,104,326],[119,172,139,342],[89,357,97,371],0x25334b,0xc0a361],
 M09:['ink',850,294,[87,197,152,340],[114,187,144,332],[104,247,125,335],[96,358,103,368],0x948e89,0xc7c4ba],
 N01:['wrap',773,306,[107,181,161,313],[84,208,118,312],[134,172,145,307],[85,344,93,365],0x45362c,0xb29975],
 N02:['veil',827,348,[116,206,146,332],[77,208,109,326],[108,222,121,310],[86,353,93,364],0xb94633,0xeca95d],
 N03:['apron',687,289,[119,180,157,270],[129,185,152,269],[134,190,144,275],[150,319,161,344],0x39231d,0x9c663d],
 N04:['veil',798,347,[111,194,142,326],[87,226,118,322],[126,190,141,312],[92,345,99,366],0x534571,0xb7aacd],
 N05:['split',757,322,[103,179,149,306],[125,197,157,312],[122,178,134,283],[96,327,104,350],0x293d3c,0xbb975e],
 N06:['train',833,309,[98,198,150,330],[67,232,82,322],[116,187,128,289],[87,359,95,367],0xa74735,0xdaa86c],
 N07:['wrap',806,292,[103,174,151,329],[84,198,112,320],[114,172,127,281],[91,348,98,363],0x3b2c29,0x9c7354],
 N08:['mantle',793,302,[96,177,147,311],[63,241,80,292],[126,171,136,280],[98,348,106,366],0x3d3131,0xcda470],
 N09:['train',827,343,[108,197,141,331],[121,221,164,319],[132,190,142,299],[94,351,102,366],0x3d3136,0xd9aa65],
 N15:['wrap',815,314,[110,191,154,338],[99,226,134,328],[131,213,147,315],[90,353,98,365],0x392e25,0xa38259]
}
const cells=[[0,0,320,576],[320,0,560,576],[560,0,656,576],[656,0,768,224]]
function loom(img,p,spec){
 const sheet=document.createElement('canvas')
 sheet.width=768;sheet.height=576
 const cx=sheet.getContext?.('2d')
 if(!cx?.drawImage||!cx?.fillRect)return
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const paint=()=>{
  cx.imageSmoothingQuality='high'
  const sx=img.naturalWidth/256,sy=img.naturalHeight/384
  cells.forEach(([u,v,U,V],i)=>{
   const [x,y,X,Y]=spec[i+3]
   cx.drawImage(img,x*sx,y*sy,(X-x)*sx,(Y-y)*sy,u,v,U-u,V-v)
  })
  if(p.code==='F03'&&cx.createLinearGradient){
   const sea=cx.createLinearGradient(0,0,0,576)
   sea.addColorStop(0,'#112847');sea.addColorStop(.53,'#24466d');sea.addColorStop(1,'#62898a')
   cx.fillStyle=sea;cx.fillRect(0,0,320,576)
   cx.globalAlpha=.84
   cx.drawImage(img,0,0,img.naturalWidth,img.naturalHeight*.26,0,477,320,89)
   cx.globalAlpha=1
   for(let j=0;j<32;j++){
    const fold=cx.createLinearGradient(j*10,0,j*10+10,0)
    fold.addColorStop(0,'#0a183755');fold.addColorStop(.45,'#f1fcff16');fold.addColorStop(1,'#141e302e')
    cx.fillStyle=fold;cx.fillRect(10*j,0,10.1,576)
   }
   cx.fillStyle='#c7af86'
   for(const y of [475,565,571])cx.fillRect(0,y,320,2)
  }
  map.needsUpdate=true
 }
 cx.fillStyle='#'+p.base.toString(16).padStart(6,'0')
 cx.fillRect(0,0,768,576)
 cx.fillStyle='#ffffff';cx.fillRect(656,224,112,352)
 if(img.naturalWidth)paint()
 else{
  img.addEventListener('load',paint,{once:true})
  map.addEventListener('dispose',()=>img.removeEventListener('load',paint))
 }
 return new T.MeshPhongMaterial({side:T.DoubleSide,map,emissiveMap:map,emissive:0x363233,shininess:23,specular:0x151411,vertexColors:true})
}
const tex=(i,u,v)=>i===4?[.942,.201]:[mix(cells[i][0]+4,cells[i][2]-4,u)/768,1-mix(cells[i][1]+4,cells[i][3]-4,v)/576]
function surface(batch,n,h,fn){
 const start=batch.pos.length/3
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
  const k=start+j*(n+1)+i
  fn(i/n,j/h,k)
  if(i&&j)batch.ix.push(k-n-2,k,k-1,k-n-2,k-n-1,k)
 }
}

function footwear(limb,mat,p,spec,place,hidden){
 const [kind,len]=spec,leather=spec[7],trim=spec[8],tall=len<785,combat=['armor','scale','guard'].includes(kind)
 const sole=tall?0x251d1e:0x574b42
 for(const joint of [limb.thigh,limb.knee,limb.shoe]){
  for(const m of joint.children)if(m.isMesh&&!m.userData.castBoot)hidden.push([m,m.visible])
  const b=new Batch()
  const stamp=(at,k,c=null,u=.5,v=.5,lum=1)=>b.dot(...at,c??0xffffff,...tex(c==null?3:4,u,v),lum)
  const pipe=(fn,r,c,n=24)=>{
   let last=fn(0)
   for(let j=1;j<=n;j++){
    const next=fn(j/n);b.rod(last,next,r,r,c,4,false);last=next
   }
  }
  if(joint===limb.thigh){
   // A matching dark underlayer is visible through the front split in a
   // high kick. It follows the femur and covers the patella at full bend.
   const trousers=(u,v,offset=0)=>{
    const a=u*TAU
    const pleat=.004*sin(8*a+3*v)+.003*sin(41*v+sin(a*3))
    const r=(.073+.007*sin(PI*v)-.014*v**4+pleat+offset)*(v>.888?cos((v-.888)*13.9):1)
    return [sin(a)*r,.004-.463*v,-cos(a)*r*1.141]
   }
   surface(b,24,25,(u,v)=>stamp(trousers(u,v),0,null,u,v,.39+.166*sin(v*PI)))
   for(const v of [.64,.696,.773])surface(b,24,3,(u,j)=>stamp(trousers(u,v+.019*j,.003),0,j===0?trim:leather))
  }else if(joint===limb.knee){
   // The supple shaft bends with the calf, the shoe with the ankle.
   const calf=(u,v,offset=0)=>{
    const a=u*TAU,w=.046+.015*sin(v*PI)+.008*max(0,1-v*2)+.002*cos(51*v+sin(a*2)*2)+offset
    return [sin(a)*w,.022-.426*v,-cos(a)*w*1.11+.011*sin(PI*v)]
   }
   surface(b,24,35,(u,v)=>stamp(calf(u,v),0,v>.236?null:leather,.5+.48*sin(u*TAU),v,.77+.18*cos(29*v)))
   for(const v of [.211,.277,.638,.818])surface(b,24,3,(u,j)=>stamp(calf(u,v+.04*j,.003),0,j===0||j===1?trim:leather))
   if(tall){
    for(const d of [-1,1])pipe(t=>calf(.5+d*(.5-.072*t),.296+.364*t,.005),.0018,trim)
    if(combat)for(let j=0;j<5;j++)for(const d of [-1,1])pipe(t=>calf(d*.107*t,.32+j*.056-.051*t,.005),.0026,trim,9)
    for(let j=0;j<2;j++)pipe(t=>calf(t,.67+.097*j+.042*sin(t*TAU+j*PI),.004),.005,leather)
   }
  }else{
   // Heel cup, stitched welt, rounded pointed toe and tailored instep.
   const rows=[[-.092,.045,.112,-.055],[-.086,.054,.123,-.062],[-.077,.055,.125,-.062],[-.071,.054,.124,-.061],[-.057,.052,.12,-.062],[-.038,.051,.118,-.061],[-.026,.048,.106,-.051],[-.012,.047,.081,-.028],[.012,.044,.058,-.005],[.043,.044,.049,0],[.072,.043,.05,0]]
   const boot=(u,t)=>{
    const a=TAU*u,i=min(rows.length-2,Math.floor(t)),l=t-i
    const [h,w,d,z]=rows[i].map((v,j)=>mix(v,rows[i+1][j],l))
    const c=cos(a),s=sin(a),lift=max(0,c)**5
    return [(s<0?-1:1)*abs(s)**.847*w*(1+.036*c),h+.013*lift*sin(min(t,8)*PI/8),z-d*(c<0?-1:1)*abs(c)**.83]
   }
   surface(b,32,30,(u,v)=>stamp(boot(u,v*10),0,v<.28?sole:v<.31?trim:null,.5+.484*sin(TAU*u),1-v,.85+.15*v))
   for(const i of [0,10])surface(b,32,1,(u,v)=>stamp(boot(u,i).map((k,j)=>j===1?k:k*v),0,i?leather:sole))
   pipe(t=>boot(t,2.94),.0014,trim,32)
   for(const d of [-1,1]){
    const curl=t=>boot(d*(.012+.133*t+.017*sin(2.3*PI*t)),4.3+2.56*t+.74*sin(3*PI*t))
    pipe(curl,.00154,trim,17)
    pipe(t=>boot(d*(.158*t+.011),7.02+.937*sin(t*PI)),.0018,leather,13)
   }
  }
  // Batch rods have default UVs. Give them a solid white atlas cell.
  for(let i=0;i<b.uv.length;i+=2)if(b.uv[i+1]===0||b.uv[i+1]===1){
   b.uv[i]=.942;b.uv[i+1]=.201
  }
  const mesh=b.mesh(mat,true,false)
  mesh.name=joint===limb.thigh?'锦衣 · 内袴':joint===limb.knee?'锦衣 · 胫衣':'锦衣 · 云履'
  mesh.userData.castBoot=true
  place(joint,mesh)
 }
}
function drape(mat,p,spec,hip,place){
 const [kind,length,breadth]=spec,L=length/1000,W=breadth/1000,D=W*.722
 const b=new Batch(),verts=[]
 const armor=['armor','scale','guard'].includes(kind),split=kind==='split',silk=kind==='veil',ink=kind==='ink'
 const folds=armor?10:silk?20:16
 const face=(n,h,coord,cell=0,color=null)=>{
  surface(b,n,h,(u,v,k)=>{
   const [a,l,r,U=u,V=v,g=0,front=0]=coord(u,v)
   const c=cos(a),s=sin(a),wave=cos(folds*a+g*.71+l*s),pleat=.66*wave+.34*sin(31*a+3*l)
   const br=.88+.145*pleat+.065*sin(6*a+l)
   b.dot(0,0,0,color??0xffffff,...tex(color==null?cell:4,U,V),br)
   verts.push({a,l,r,c,s,g,pleat,side:front||Math.sign(s)})
  })
 }
 const layer=(fn,n=34,h=20,cell=1,line=true)=>{
  face(n,h,fn,cell)
  if(!line)return
  const edge=(u,v)=>{
   const [a,l,r,U,V,g]=fn(u,.981+.019*v)
   return [a,l,r+.001,U,V,g]
  }
  face(n,1,edge,4,spec[8])
 }
 // Full gathered lining. The front and back UV islands meet at the hips.
 for(const back of [false,true]){
  const shell=(u,v)=>{
   const a=PI*(u-.5)+(back?PI:0)
   const l=v*(1-(split?.102:armor?.052:.018)*cos(a)-.013*cos(6*a)-.119*max(0,cos(a))**6*(kind==='scale'?1:0))
   return [a,l,0,back?u:1-u,v,0]
  }
  if(back)layer(shell,42,22,1,false)
  // Two selvedges share the same position at rest. During a kick they
  // part independently around the raised thigh, exposing the underlayer.
  else for(const d of [-1,1]){
   layer((u,v)=>[...shell(.5+d*.5*u,v),d],21,22,kind==='scale'?1:0,false)
  }
 }
 const wing=(side,u,v)=>{
  const gap=kind==='scale'?.274:ink?.89:armor?.49:silk?.61:split?.34:.42
  const twist=kind==='scale'?.06:split?.29:armor?.14:.054
  const start=gap+twist*v+.086*sin(PI*v+.5*side)
  const a=side*mix(start,PI+.012,u)
  const drop=(armor?.86:silk?.962:.927)-.082*cos(a)-.025*sin(7*a)+side*twist*.21
  const l=drop*v
  return [a,l,.009+.028*v*v+.006*sin(PI*u),.5-.49*cos(u*TAU),v,1]
 }
 for(const side of [-1,1]){
  layer((u,v)=>wing(side,u,v),36,25)
  const seam=(u,v)=>{
   const [a,l,r]=wing(side,u*.061,v)
   return [a,l,r+.002,u,v,1]
  }
  layer(seam,6,23,2,false)
  face(1,23,(u,v)=>seam(.01+.057*u,v),4,spec[8])
 }
 if(armor||kind==='apron'){
  const count=kind==='armor'?5:kind==='apron'||kind==='scale'?1:3
  for(let j=0;j<count;j++){
   const shift=(j-(count-1)/2)*.51,span=kind==='scale'?.684:count===1?1.74:.489
   const tab=(u,v)=>{
    const end=(kind==='scale'?.873:kind==='apron'?.867:.787)+.023*sin(PI*u)-.064*abs(shift)
    return [shift+(u-.5)*span+.065*v*(kind==='scale'?1:0),v*end,.024+.012*v,u,v,2]
   }
   layer(tab,12,18,kind==='apron'||kind==='scale'?0:1)
   for(const side of [0,.979])face(1,18,(u,v)=>tab(side+u*.021,v),4,spec[8])
  }
 }else if(kind==='tier'||silk){
  for(let k=0;k<(kind==='tier'?2:1);k++){
   const skirt=(u,v)=>{
    const a=(u-.5)*TAU
    return [a,v*(.86-.13*k+.036*cos(2*a)),.016+.014*k,.5+.492*sin(a*2),v,2+k]
   }
   if(!silk)layer(skirt,60,18,1)
   else for(const s of [-1,1])layer((u,v)=>{
    const a=s*(1.06+u*1.54+.158*v)
    return [a,v*(.9+.049*sin(a*7)),.018+.041*v*v,.5+.49*cos(u*TAU),v,2]
   },22,21,1,false)
  }
 }
 if(!armor&&kind!=='apron'){
  const count=kind==='wrap'||kind==='ink'?1:2
  for(let k=0;k<count;k++){
   const s=k?1:-1
   const strip=(u,v)=>{
    const a=s*(.116+.214*v+.093*sin(4.25*v+k))+(u-.5)*.138
    return [a,v*(.624+.176*k),.019+.03*v,u,v,3]
   }
   layer(strip,5,18,2,false)
  }
 }
 const mesh=b.mesh(mat,true,false)
 mesh.name='锦衣 · 重裳'
 mesh.frustumCulled=false
 place(hip,mesh)
 const geo=mesh.geometry,pos=geo.attributes.position
 pos.setUsage(T.DynamicDrawUsage)
 const rows=Array.from({length:16},()=>({}))
 const raw=rows.map(()=>({})),limit=(n,r)=>max(-r,min(r,n))
 return {mesh,L,W,D,update(t,lap,pose){
  const source=lap?.geometry.attributes.position
  if(!source||source.count!==61*16)return false
  const maxL=-source.getY(source.count-1)
  if(maxL<.25)return false
  const cue=pose?.cue
  const raised=cue?.action==='kick'?cue.amount:0
  const strike=raised?cue.hit:0,air=cue?.air||0
  const tension=1-raised*.914
  const floor=(hip.position.y-.019)/max(.6,hip.scale.y)
  const compress=max(0,L+.021-floor)
  const spread=hip.scale.x/hip.scale.y*sin(hip.rotation.z)
  for(let j=0;j<=15;j++){
   const i=j*61,R=raw[j],front=source.getZ(i+30),back=source.getZ(i)
   R.center=limit((front+back)*.5,.211+.276*air)*tension+.131*raised*j/15
   R.slope=limit((source.getZ(i+45)-source.getZ(i+15))*.5,.133)*tension
   R.move=min(.131,max(0,(back-front)*.5-.117-(D-.117)*pow(j/15,1.32)))*tension
   R.lift=source.getY(i+30)-.029+L*j/15
  }
  // Smooth the discontinuity when the knee passes through a row, while
  // retaining the waist seam and the position of the bottom row.
  for(let j=0;j<=15;j++){
   const R=rows[j],item=raw[j]
   const a=raw[max(0,j-1)],b=raw[min(15,j+1)]
   for(const key of ['center','slope','move','lift']){
    R[key]=j>0&&j<15?.5*item[key]+.25*(a[key]+b[key]):item[key]
   }
  }
  const speed=abs(rows[13].slope)+abs(rows[15].center)+abs(rows[7].slope)
  for(let k=0;k<verts.length;k++){
   const {a,l,c,s,g,r,pleat,side}=verts[k],v=min(1,l),j=min(14,Math.floor(15*v)),f=v*15-j
   const A=rows[j],B=rows[j+1],h=l**1.32
   const fold=1+(.012+.061*l)*pleat
   const ripple=sin(t*2.32+g*.637+3*a-l*3.05)
   const flutter=h*(.009+.0037*g+.033*speed)*ripple
   const radius=min(1,l*4)
   const rx=.138+.053*radius+(W-.191)*h
   const rz=.105+.031*radius+(D-.136)*h+mix(A.move,B.move,f)
   const trim=r*min(1,l*8)
   const front=max(0,c),lead=side===cue?.side
   const split=raised*front*front*min(1,v*5)
   // Lift the leading facing with the knee. The opposite facing remains
   // draped over the support leg. A single midline apron swings aside.
   const apron=g===2&&armor
   const part=apron?-(cue?.side||1)*split*.185:side*split*(lead?.173:.049)
   const x=s*(rx*fold+trim)+flutter+part
   const rise=split*(lead?.106*v+.147*strike*v:.032*v)
   const floorLift=(compress-x*spread)*h
   const y=.121-.099*v-min(.875,L*l)+mix(A.lift,B.lift,f)+flutter*.47+.006*sin(6*a+g)*h+floorLift+rise
   const z=-c*(rz*fold+trim)+mix(A.center,B.center,f)+s*mix(A.slope,B.slope,f)+.006*h*sin(4*a+t*2.8)+split*(lead?.227*v:.06*v)
   pos.setXYZ(k,x,y,z)
  }
  pos.needsUpdate=true
  geo.computeVertexNormals()
  return true
 }}
}
export function cutFullRobe(id,p,limbs,hip,place,plate){
 if((!hasPlate(id)&&p.code!=='F03')||!cuts[p.code])return
 const img=plate||fullBodyImage(id)
 if(!img||!img.naturalWidth)return
 const spec=cuts[p.code],mat=loom(img,p,spec)
 if(!mat)return
 const hidden=[]
 for(const limb of limbs)footwear(limb,mat,p,spec,place,hidden)
 const hem=drape(mat,p,spec,hip,place)
 p.lap=[hem.L,hem.W,hem.D]
 return {hidden,hem}
}

