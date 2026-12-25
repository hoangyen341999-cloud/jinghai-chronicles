import * as T from 'three'
import {alloys,bar,fanout,fuse,gem,group,item,knot,mat,orbit,ring,seal,series,sides,slab,star,tau,weave,wire} from './treasury-metal.js'
const {PI,cos,sin,sqrt,abs,pow,atan2}=Math

function craneScroll(root,a){
 const blue=mat(0x29496c,.34,.29),sage=mat(0x1d5c5b,.24,.46)
 const brocade=mat(0xe4c88b,.09,.61)
 // Two lacquer rollers, each finished with turned gold terminals.
 for(let s of sides){
  const x=s*1.073
  bar(root,blue,[x,-.827,0],[x,.827,0],.102,.102,36)
  for(let t of sides){
   bar(root,a.bronze,[x,t*.813,0],[x,t*.963,0],.114,.077)
   for(let y of [.698,.761,.826,.883,.958])bar(root,a.gold,[x,t*y,0],[x,t*(y+.029),0],.124,.124)
   gem(root,a.jade,x,.993*t,0,.071,.073,.071)
  }
  for(let i=0;i<15;i++){
   const f=i/15
   wire(root,a.gold,series(12,h=>[x+.104*sin(h*tau),-.668+(f+h/15)*1.31,.104*cos(h*tau)]),.006,false,14)
  }
 }
 weave(root,brocade,(u,v)=>[(u-.5)*2.116,(v-.5)*1.479,.028*cos(u*tau)],40,2)
 for(let s of sides){
  slab(root,sage,0,s*.691,.041,2.02,.101,.013,.004)
  slab(root,a.gold,0,s*.691,.052,2.02,.014,.014,.002)
  slab(root,a.bronze,s*.938,0,.042,.025,1.41,.014,.003)
 }
 const relief=(m,p,z)=>{const b=seal(root,m,p,.009,.003);b.position.z=z;return b}
 const sun=mat(0xca4425,.1,.46)
 gem(root,sun,.487,.29,.05,.259,.259,.013,48)
 for(let j=0;j<2;j++){
  const p=series(29,(t,i)=>[t*1.817-.913,-.456+j*.084+.093*sin(t*18+j)+.053*cos(t*26-j)+.042*sin(t*76)])
  relief(j?sage:blue,[[-.91,-.589],...p,[.91,-.589]],.077-j*.009)
 }
 // Gold-threaded flying crane, with a carved red crown.
 const q=group(root,-.184,.057,.128)
 gem(q,a.silk,0,0,.018,.311,.093,.049).rotation.z=.109
 wire(q,a.silk,[[.19,.026,.02],[.41,.071,.017],[.47,.19,.01],[.626,.231,.016]],.03)
 gem(q,a.silk,.653,.234,.018,.093,.048,.04)
 gem(q,sun,.654,.273,.023,.052,.022,.034)
 gem(q,a.black,.691,.244,.061,.014)
 bar(q,a.black,[.716,.219,.024],[.914,.199,.024],.027,.003)
 for(let s of sides){
  const z=s===1?.031:-.023
  for(let i=0;i<8;i++){
   const h=i/7
   const p=[[.098-h*.18,0,z],[-.03-h*.197,s*.174,z],[-.213-h*.361,s*(.52-.147*h),z]]
   bar(q,a.silk,p[0],p[1],.069,.055,14)
   bar(q,i>4?a.black:a.silk,p[1],p[2],.065,.005,14)
   wire(q,a.light,p,.006)
  }
  wire(q,a.black,[[-.194,0,.015],[-.467,-.03+s*.037,.019],[-.653,-.03+s*.057,.012]],.009)
 }
 slab(root,sun,-.715,-.465,.094,.108,.124,.014,.004)
 for(let i=0;i<3;i++)bar(root,a.light,[-.754+i*.036,-.5,.106],[-.754+i*.036,-.428,.106],.005)
 knot(root,a,1.081,-.864,.05,.746)
}
function windFan(root,a){
 const silk=mat(0x194873,.16,.42),blue=mat(0x278488,.21,.35)
 const at=(t,r,d=0)=>{
  const h=(t-.5)*2.272
  return [r*sin(h),-.828+r*cos(h),d+.061*cos(36*PI*t)*(r/1.93)]
 }
 for(let i=0;i<36;i++){
  const face=(u,v)=>at((u+i)/36,.644+1.194*v)
  weave(root,i%2?silk:blue,face,6,4)
  if(i%2===0)bar(root,a.bronze,[.044*sin(i-18),-.828,.015],at(i/36,1.785,.026),.031,.011,8)
  for(let r of [.711,1.74,1.809])wire(root,a.gold,series(3,t=>at((i+t)/36,r,.022)),.013)
 }
 for(let s of [0,1]){
  bar(root,a.gold,[0,-.838,.078],at(s,1.879,.04),.052,.038)
  bar(root,a.black,[0,-.808,.131],at(s,1.868,.072),.021,.016)
 }
 for(let j=0;j<3;j++){
  const t0=.051+.181*j
  const p=series(41,t=>at(t0+t*.526,1.074+j*.123+.155*sin(t*5-j),.051))
  wire(root,j===1?a.silk:a.gold,p,.016)
  let [x,y,z]=p.at(-1)
  wire(root,a.light,series(23,t=>[x+.102*t*cos(2*PI*t),y+.102*t*sin(2*PI*t),.119]),.012)
 }
 for(let i=0;i<9;i++){
  const [x,y]=at((i+.532)/9,1.591)
  star(root,a.light,x,y,.107,.044,4)
 }
 gem(root,a.gold,0,-.842,.137,.129,.129,.04)
 gem(root,a.jade,0,-.842,.179,.083,.083,.036)
 knot(root,a,0,-.994,.098,.776)
}
function jadeDisk(root,a){
 const jade=mat(0x17bb98,.14,.198,{emissive:0x014534}),aqua=mat(0x84ead0,.13,.16)
 // The relief and concentric rings are repeated on the reverse side.
 const jadeRing=item(root,new T.LatheGeometry([
  [.295,-.099],[.342,-.166],[.669,-.147],[.815,-.112],[.87,-.033],[.87,.03],[.811,.118],[.586,.161],[.347,.161],[.298,.109],[.295,-.099]
 ].map(([r,h])=>new T.Vector2(r,h)),88),jade)
 jadeRing.rotation.x=PI/2
 for(let s of sides){
  for(let [r,z,w,m] of [[.304,.112,.029,a.gold],[.372,.162,.012,a.light],[.748,.138,.013,aqua],[.784,.123,.009,a.gold],[.849,.084,.023,a.gold]]){
   ring(root,m,0,0,z*s,r,w)
  }
  fanout(12,(t,i)=>{
   const q=group(root);q.rotation.z=t
   const z=s*.159
   const line=series(18,v=>[.056+.109*v*cos(v*7.14),.544+.109*v*sin(v*7.14),z])
   line.push([.12,.694,z],[.008,.716,z],[-.108,.654,z],[-.173,.631,z])
   wire(q,i%3?aqua:a.gold,line,.019)
   gem(q,a.gold,-.088,.442,z,.029)
  })
 }
 for(let s of sides){
  wire(root,a.cord,[[0,.302,.119],[.026*s,.518,.178],[.026*s,.843,.148],[0,1.013,0],[0,.775,-.154],[0,.302,-.17]],.022)
 }
 ring(root,a.gold,0,.981,0,.105,.021)
 knot(root,a,0,-.868,.018,.733)
}
function starIron(root,a){
 const mineral=mat(0x366abd,.68,.245,{flatShading:true}),slate=mat(0x121e4c,.619,.24,{flatShading:true})
 const ice=mat(0x8bcbfa,.6,.238,{flatShading:true})
 const vein=mat(0xabcfff,.48,.156,{emissive:0x27579d})
 for(const [x,y,z,ang,h,r,m] of [[0,-.14,-.092,.027,1.152,.384,mineral],[-.27,-.348,0,.718,.904,.279,slate],[.316,-.374,.025,-.598,.916,.301,ice],[-.029,-.487,.296,.228,.466,.26,mineral],[.434,-.36,.174,-1.084,.494,.182,slate]]){
  const q=group(root,x,y,z);q.rotation.z=ang;q.rotation.y=ang*.63+.13
  const at=(u,y,d)=>[r*d*sin(u*tau),y,r*d*cos(u*tau)]
  bar(q,m,[0,-.333,0],[0,h*.67,0],r*.83,r,6)
  bar(q,m,[0,h*.67,0],[0,h,0],r,.006,6)
  for(let j=0;j<6;j++){
   const v=j/6
   wire(q,j%2===0?a.silver:vein,[at(v,-.333,.834),at(v,h*.67,1),at(v,h,.027)],.008)
  }
 }
 const constellation=[[-.49,.01],[-.254,.077],[-.129,.242],[.098,.303],[.195,.519],[.036,.65],[-.127,.561],[.098,.303]]
 for(let i=0;i<7;i++){
  const z=.393,[x,y]=constellation[i],[u,v]=constellation[i+1]
  bar(root,a.silver,[x,y,z],[u,v,z],.009)
  star(root,a.light,x,y,z+.013,.047+i*.003,4)
  gem(root,vein,x,y,z+.017,.032)
 }
 for(let j=0;j<17;j++){
  const t=j*2.4
  const q=item(root,new T.DodecahedronGeometry(.157+.057*sin(t)),j%3?slate:ice,.771*sin(t),-.593+.112*cos(3*t),.407*cos(t))
  q.rotation.set(t,t*.597,0)
 }
}
function maple(root,a){
 const wood=mat(0x923720,.135,.47),heart=mat(0xc86d36,.13,.48),vein=mat(0x5c1c1d,.161,.55)
 const q=group(root,-.146,-.161,0);q.rotation.z=-.389;q.rotation.x=.681
 bar(q,wood,[0,-.83,0],[0,.632,0],.348,.297,39)
 bar(q,heart,[0,.628,0],[0,.634,0],.293,.293,48)
 for(let i=1;i<9;i++)wire(q,i===6?a.gold:wood,fanout(49,t=>[.033*i*cos(t)+.008*sin(t*4),.636,.031*i*sin(t)+.016*cos(3*t)]),.005,true)
 fanout(31,(t,i)=>{
  const z=(u)=>t+.084*sin(6*u+t)+.067*sin(t+2.1*u)
  wire(q,i%3?vein:heart,series(19,u=>[(.349-.052*u)*cos(z(u)),u*1.439-.811,(.349-.052*u)*sin(z(u))]),.005)
 })
 for(let y of [-.69,-.599,.437,.49]){
  const r=.352-(y+.83)*.034
  bar(q,a.gold,[0,y,0],[0,y+.039,0],r+.008,r+.009,48)
 }
 const red=mat(0xf4472d,.23,.39),ember=mat(0xec761e,.18,.28)
 for(let [x,y,pitch,s,k] of [[.139,.647,-.17,.69,ember],[.683,.334,-.994,.73,red],[-.509,.327,.73,.552,red],[.356,-.142,-1.87,.42,ember]]){
  wire(root,vein,[[-.106,.014,.136],[x*.62,.22,.241],[x,y,.344]],.034)
  const leaf=group(root,x,y,.355);leaf.rotation.z=pitch;leaf.scale.setScalar(s)
  const edges=[[0,-.412],[-.054,-.143],[-.47,-.242],[-.381,-.073],[-.68,.19],[-.34,.19],[-.416,.561],[-.16,.426],[0,.847],[.16,.426],[.416,.561],[.34,.19],[.68,.19],[.381,-.073],[.47,-.242],[.054,-.143]]
  seal(leaf,k,edges,.058,.011)
  for(let j=2;j<=14;j+=2){
   const [u,v]=edges[j]
   bar(leaf,a.gold,[0,-.123,.045],[u*.899,v*.899,.045],.014,.006)
   for(let f of [.4,.66])for(let t of sides)bar(leaf,a.gold,[u*f,(v+.123)*f-.123,.045],[u*(f+.112)-v*.117*t,(v+.123)*(f+.112)-.123+u*.117*t,.045],.007,.003)
  }
 }
}
function lotus(root,a){
 const vermilion=mat(0xb03111,.58,.22),fire=mat(0xff6415,.21,.16,{emissive:0xbf2304})
 const flame=mat(0xff9b30,.16,.14,{emissive:0xcd3f00}),core=mat(0xffd569,.21,.151,{emissive:0xff940b})
 for(let j=0;j<2;j++)fanout(9,t=>{
  const q=group(root);q.rotation.y=t+j*.363
  const at=(u,v)=>{
   const dist=.213+u*(j?.442:.632)
   return [v*.293*pow(abs(sin(u*PI)),.71),-.625+(j?.59:.384)*u*u+.057*sin(PI*u)*(1-v*v),dist]
  }
  weave(q,j?vermilion:a.bronze,(u,v)=>at(u,v*2-1),17,12)
  for(let s of [-1,0,1])wire(q,a.gold,series(17,u=>at(u,s)),.011)
 })
 for(let [r,y] of [[.411,-.616],[.282,-.703],[.444,-.822]]){
  bar(root,a.black,[0,y-.068,0],[0,y+.073,0],r,.876*r,36)
  ring(root,a.gold,0,y-.067,0,r,.022).rotation.x=PI/2
 }
 for(let i=0;i<5;i++){
  const q=group(root);q.rotation.y=i*2.385
  const h=[1.62,1.33,1.27,1.06,1.3][i]
  weave(q,i===0?core:i%2?flame:fire,(u,v)=>{
   const r=.33*sin(PI*u)**.758*(1.07-u*.8)
   return [.112*cos(u*6.19+i)+r*cos(v*tau),-.512+u*h,.306*sin(u*2.5)-.104+.138*i/5+r*sin(v*tau)]
  },32,32)
 }
 for(let j=0;j<17;j++)gem(root,core,.558*cos(j*2.71),.25+.638*sin(j*1.595),.443*sin(j*2.71),.012,.028,.011,10)
}

// Pearlescent edges react to the view direction during inspection.
function nacre(k,tint){
 const m=mat(k,.21,.183)
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float facing=abs(dot(normal,normalize(vViewPosition)));
   vec3 shifting=.5+.5*cos((1.-facing)*7.8+normal.y*1.11+vec3(0.,2.095,4.19));
   outgoingLight=mix(outgoingLight,outgoingLight*(.46+shifting*.84)+vec3(${tint})*(.16+.34*shifting),.73);
   outgoingLight+=vec3(.29,.63,.67)*pow(1.-facing,3.);
   #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>tint
 return m
}
function koi(root,a){
 const scarlet=mat(0xdd3826,.34,.21),mint=mat(0x42ccb5,.25,.18),blue=mat(0x107c94,.31,.28)
 for(let j=0;j<2;j++){
  const q=group(root);q.rotation.z=j*PI+.654
  const c=j?blue:scarlet,fin=j?mint:a.gold
  const pt=(t,r=0,z=0)=>{
   const a=t*2.25-.78,d=.509+.062*cos(PI*t)+r
   return [d*cos(a),d*sin(a),z]
  }
  const w=t=>.254*(sin(t*PI)**.519)*(1.119-.592*t)+.023
  weave(q,c,(u,v)=>pt(u,w(u)*sin(v*tau),w(u)*.71*cos(v*tau)),52,26)
  gem(q,c,...pt(.114),.178,.178,.128)
  for(let s of sides){
   const fluke=(u,v)=>pt(.923+.354*u-.043*v*u*u,s*(.052+.239*u*(.356+v)),.028*sin(4*u+6*v))
   const finShape=(u,v)=>pt(.349+.364*u-.096*v*u*u,s*(.133+.296*u*(.351+v)),.066*sin(2*u+4*v))
   weave(q,c,fluke,21,10)
   weave(q,fin,finShape,19,10)
   for(let k=0;k<=6;k++){
    wire(q,k%3?fin:a.light,series(9,u=>fluke(u,k/6)),.007,false,10)
    wire(q,k%3?c:a.light,series(9,u=>finShape(u,k/6)),.007,false,10)
   }
  }
  wire(q,a.gold,series(21,t=>pt(.193-.03*sin(t*PI),.38*(t-.5),.141*sin(t*PI))),.011)
  gem(q,a.gold,...pt(.024),.024)
  for(let s of sides){
   const [x,y]=pt(.1,s*.143)
   gem(q,a.gold,x,y,.088,.031)
   gem(q,a.black,x,y,.107,.02)
   gem(q,a.light,x-.004,y+.012,.124,.006)
   wire(q,a.light,series(13,t=>pt(.021+.189*t,s*(.074+.237*t),.038+.056*sin(t*PI))),.007)

  }
  for(let j=0;j<10;j++){
   const n=5
   for(let i=0;i<n;i++){
    const u=.235+.062*j,z=(i-2)*.309+(j%2)*.131
    const v=u+.032*(1-z*z)
    const p=t=>pt(v+.039*cos(t),w(u)*(z+.204*sin(t)),w(u)*.73*sqrt(1-(z+.204*sin(t))**2)+.005)
    wire(q,(i+j)%3?fin:a.light,series(5,t=>p(PI*(t-.5))),.007,false,6)
   }
  }
 }
 ring(root,a.gold,0,0,-.128,.874,.024)
 ring(root,a.enamel,0,0,-.136,.919,.016)
 fanout(24,(t,i)=>gem(root,i%3?a.gold:a.light,...orbit(0,0,-.131,.917,t),i%3?.022:.041))
 gem(root,nacre(0xffefcf,'.2,.65,.74'),0,0,0,.147)
}
function pearl(root,a){
 const shell=nacre(0xd897af,'.53,.29,.38'),outer=mat(0x219999,.49,.25)
 const at=(u,v)=>{
  const t=(u-.5)*2.46,r=.167+v*(1.309+.068*cos(26*PI*u))
  return [r*sin(t)*.797,r*cos(t)-.59,-.329+.226*v*v+.079*cos(26*PI*u)*v]
 }
 weave(root,shell,at,156,27)
 for(let i=0;i<=13;i++)wire(root,a.gold,series(16,t=>at(i/13,t)),.014)
 wire(root,a.light,series(155,t=>at(t,1)),.017,false,156)
 for(let s of sides){
  const [x,y,z]=at(s<0?0:1,1)
  wire(root,a.gold,[[x,y,z],[s*.909,-.431,.037],[s*.363,-.641,.117],[0,-.579,0]],.026)
  for(let i=0;i<6;i++){
   const k=i/5
   const pos=[s*(.303+.551*k),-.647+.306*k,.116]
   gem(root,i%2?a.jade:shell,...pos,.094,.101,.094)
   const end=pos[1]-.331+.23*k
   bar(root,a.gold,pos,[pos[0],end,.121],.011)
   gem(root,a.light,pos[0],end,.126,.037,.059,.037)
  }
 }
 for(let j=0;j<10;j++){
  const q=group(root);q.rotation.y=(j/9-.5)*2.94
  const fn=(u,v)=>[.174*sin(u*PI)*v,-.581+.352*u+.018*sin(u*PI)*(1-v*v),.266+.367*u]
  weave(q,j%2?outer:a.enamel,(u,v)=>fn(u,2*v-1))
  for(const s of sides)wire(q,a.gold,series(12,t=>fn(t,s)),.013)
 }
 const orb=nacre(0xd8f6ff,'.7,.54,.8')
 gem(root,orb,0,.014,.246,.429,.429,.429,72)
 ring(root,a.gold,0,-.031,-.133,.531,.014)
 ring(root,a.gold,0,-.029,-.135,.57,.008)
}
function dragonScale(root,a){
 const teal=nacre(0x068e89,'.004,.116,.118'),mid=mat(0x004658,.431,.224)
 const outline=(u,r=1,z=0)=>[r*.765*cos(tau*u)*(1+.338*sin(tau*u)),r*sin(tau*u),z]
 const face=(x,y)=>.207-.149*y*y-.173*(x/(1+.293*y))**2
 const p=(u,v,s)=>{const [x,y]=outline(v,u);return [x,y,s*face(x,y)]}
 for(let s of sides){
  weave(root,s===1?teal:mid,(u,v)=>p(u,v,s),29,92)
  for(let [r,w] of [[.989,.025],[.951,.009],[.899,.007]]){
   wire(root,r>.94?a.gold:a.light,fanout(79,t=>p(r,t/tau,s)),w,true,100)
  }
 }
 weave(root,a.gold,(u,v)=>{
  const [x,y]=outline(u);return [x,y,(v*2-1)*face(x,y)]
 },92,1)
 fanout(72,(t,i)=>{
  const [x,y,z]=p(.93,t/tau,1)
  gem(root,i%4?a.gold:a.silk,x,y,z+.008,i%4?.011:.021,undefined,undefined,8)
 })
 // Incised waves follow the back of the curved scale all the way to its tip.
 for(let j=-4;j<6;j++){
  const h=.152*j
  const r=.591*sqrt(1-h*h)*(1+.293*h)
  const swell=series(33,t=>{
   const x=(2*t-1)*r,y=h+.053*sin(x*10+h*5)
   return [x,y,-face(x,y)-.009]
  })
  wire(root,j%3?a.jade:a.gold,swell,.013,false,46)
 }
 function trace(arr,r,m,z=.055){
  wire(root,m,arr.map(([x,y])=>[x,y,face(x,y)+z]),r)
 }
 // Raised golden dragon. The small scale borders use the same tangent
 // frame as the tapered spine; none of the bands float clear on the reverse.
 const spine=[[-.101,.263],[-.284,.353],[-.426,.276],[-.473,.104],[-.331,-.072],[-.094,-.111],[.158,-.02],[.387,-.037],[.437,-.18],[.282,-.322],[-.064,-.358],[-.205,-.439],[-.106,-.579],[.045,-.659],[.049,-.751]]
 const curve=new T.CatmullRomCurve3(spine.map(([x,y])=>new T.Vector3(x,y,face(x,y)+.088)))
 const basis=curve.computeFrenetFrames(90,false)
 const r=u=>.093*(1-.976*u**3)
 function around(t,h){
  const p=curve.getPoint(t),w=r(t),u=basis.tangents[Math.round(t*90)]
  return [p.x-u.y*w*sin(h),p.y+u.x*w*sin(h),p.z+w*cos(h)]
 }
 weave(root,a.gold,(u,v)=>around(u,v*tau),90,22)
 for(let i=0;i<43;i++){
  const t=i*.021+.022,w=r(t)
  if(i%2===0){
   const q=curve.getPoint(t),u=curve.getTangent(t)
   const p=around(t,-PI*.44)
   bar(root,a.bronze,p,[p[0]+w*(.81*u.x+.48*u.y),p[1]+w*(.81*u.y-.51*u.x),p[2]+.023],w*.36,.001,10)
  }
  for(let j=-1;j<=1;j++){
   const cut=series(6,u=>around(t+.013*sin(u*PI),j*.87+(u-.5)*.87))
   for(let pt of cut)pt[2]+=.001
   wire(root,i%2?a.light:a.bronze,cut,.007,false,8)
  }
 }
 const tapered=(coords,r1,r2,m)=>{
  const q=new T.CatmullRomCurve3(coords.map(pt=>new T.Vector3(...pt)))
  const f=q.computeFrenetFrames(16,false)
  weave(root,m,(u,v)=>{
   const i=Math.round(16*u),w=lerpWidth(u)
   return q.getPoint(u).addScaledVector(f.normals[i],w*sin(v*tau)).addScaledVector(f.binormals[i],w*cos(v*tau)).toArray()
  },16,9)
  function lerpWidth(u){return r1*(1-u)+r2*u}
 }
 // Wind-swept mane, branched antlers and a split tail.
 for(let i=0;i<7;i++){
  const t=i/6
  tapered([[-.117,.346,.347],[-.248,.474-t*.174,.344],[-.382,.62-t*.346,.312],[-.559,.56-t*.379,.218]],.038,.003,i%2?a.light:a.gold)
 }
 for(let s of sides){
  tapered([[-.091,.41,.33],[-.047+s*.051,.534,.321],[-.097+s*.097,.644,.309],[-.043+s*.16,.704,.236]],.038,.001,a.gold)
  tapered([[-.047+s*.044,.529,.324],[-.161+s*.067,.588,.31],[-.176+s*.073,.664,.282]],.02,.001,a.light)
  tapered([[-.088,-.542,.232],[.021+s*.052,-.622,.229],[.12*s,-.736,.15],[.036*s,-.853,.081]],.026,.001,a.gold)
 }
 // Carved jade brows and an undercut jaw read even in the small box view.
 gem(root,a.bronze,-.092,.337,.334,.157,.139,.061)
 gem(root,a.gold,-.067,.322,.383,.145,.107,.042)
 gem(root,a.gold,.046,.336,.389,.1,.046,.041)
 gem(root,a.gold,.128,.366,.393,.065,.046,.048)
 gem(root,a.black,.151,.38,.437,.019,.012,.009)
 gem(root,a.light,-.01,.357,.424,.036,.033,.021)
 gem(root,a.black,.002,.356,.445,.019,.021,.012)
 tapered([[.012,.381,.423],[-.048,.418,.424],[-.156,.426,.409],[-.237,.497,.375]],.028,.001,a.bronze)
 tapered([[.019,.376,.457],[-.044,.402,.461],[-.105,.402,.449],[-.166,.471,.427]],.016,.001,a.light)
 tapered([[-.091,.271,.38],[.042,.226,.381],[.108,.233,.374],[.129,.274,.39]],.026,.001,a.gold)
 bar(root,a.light,[.091,.328,.4],[.111,.259,.399],.016,.002)
 for(let i=0;i<3;i++)tapered([[-.107+.025*i,.279,.395],[-.102+.015*i,.194,.353],[-.195+.039*i,.114,.303]],.018,.001,a.light)
 for(let j=0;j<2;j++){
  const z=.366+j*.013
  tapered([[.11,.326,z],[.231,.31-j*.098,z],[.312,.217-j*.128,z],[.48,.26-j*.139,.26],[.513,.41-j*.25,.228]],.013,.001,a.light)
 }
 gem(root,a.jewel,.354,.411,.212,.101)
 ring(root,a.light,.354,.411,.225,.132,.009)
 // Four feet with three small talons each.
 for(let [x,y,d,s] of [[-.373,.172,.84,1],[-.337,.049,-1.42,-1],[.159,-.03,.866,-1],[.283,-.298,-1.46,1]]){
  const pt=(l,w=0)=>[x+l*cos(d)+w*sin(d),y+l*sin(d)-w*cos(d),.324-.067*l]
  tapered([pt(0),pt(.074,.035*s),pt(.134,-.015*s),pt(.201,.026*s)],.031,.017,a.gold)
  for(let j=-1;j<=1;j++)tapered([pt(.177),pt(.222,j*.041),pt(.255,j*.046-.011)],.014,.001,a.light)
 }
 star(root,a.light,0,.812,.139,.053,6)

}

function sapling(root,a){
 const leaf=nacre(0x14795a,'.013,.34,.19'),light=nacre(0x72cb79,'.23,.42,.079')
 const seed=mat(0x622113,.34,.264),rain=nacre(0x91fff2,'.34,.63,.55')
 const shell=(u,v,s)=>{
  const t=(u-.5)*PI*.94
  const w=.49*sin(v*PI*.59)
  return [s*(.093*v+w*cos(t)),-1.008+.467*v+.187*sin(t)**2*v+.166*cos(t)*v,w*.766*sin(t)]
 }
 for(const s of sides){
  const f=(u,v)=>shell(u,v,s)
  weave(root,seed,f,34,24)
  wire(root,a.gold,series(32,u=>f(u,1)),.021,false,32)
  for(let i=0;i<9;i++){
   const g=(v)=>f((i+.5)/9,v)
   wire(root,i%2?a.bronze:a.gold,series(13,g),i%2?.014:.009,false,16)
   gem(root,a.jade,...g(.88),.027,.034,.026,10)
  }
 }
 wire(root,a.gold,[[0,-.851,0],[-.07,-.41,.026],[.029,-.207,.04],[-.02,.08,0],[.047,.341,0]],.051)
 gem(root,rain,-.035,-.435,.313,.121,.157,.12)
 ring(root,a.gold,-.035,-.46,.314,.147,.016)
 for(const [s,x,y,angle,span,w] of [[0,.04,.266,.216,.845,.211],[1,.002,.025,-1.016,1.016,.283],[-1,-.013,-.19,1.139,.98,.315]]){
  const q=group(root,x,y,s*.079)
  q.rotation.z=angle
  const f=(u,v)=>{
   const k=v*2-1,swell=sin(PI*u)**.853
   return [k*w*swell+.116*u*u,span*u,.027+.099*swell*(1-k*k)+.096*sin(5*u)*k]
  }
  weave(q,s===0?light:leaf,f,31,18)
  for(const v of [0,.5,1])wire(q,a.gold,series(23,u=>f(u,v)),.013,false,28)
  for(let j=0;j<6;j++)for(const side of sides){
   wire(q,j%2?a.light:a.gold,series(9,u=>f(.11+j*.114+.176*u,.5+side*u*.46)),.006,false,11)
  }
  gem(q,rain,...f(.389,.72),.036,.052,.044,11)
 }
}
function nightCaps(root,a){
 const violet=nacre(0x451a89,'.315,.029,.52'),mauve=nacre(0x904dd1,'.462,.12,.44')
 const cyan=mat(0x42dabe,.29,.27,{emissive:0x087f72})
 const pearl=nacre(0x83dae1,'.21,.44,.51')
 gem(root,a.enamel,0,-.844,0,.819,.166,.443,36)
 gem(root,pearl,0,-.792,0,.763,.157,.405,36)
 for(let i=0;i<27;i++)gem(root,i%2?a.gold:cyan,.776*cos(i*tau/27),-.821,.415*sin(i*tau/27),.037,.033,.033,9)
 for(const [x,y,z,k,lean] of [[.16,-.727,-.21,1,.186],[-.431,-.734,.141,.554,-.321]]){
  const stem=group(root,x,y,z)
  stem.scale.setScalar(k)
  const q=group(stem,.052,1.19,0)
  q.rotation.z=lean
  const axis=(u,v)=>{
   const r=.104+.183*(1-v)**4+.122*v**7
   return [.053*v+.092*sin(v*PI)+r*cos(u*tau),1.193*v,r*sin(u*tau)]
  }
  weave(stem,pearl,axis,32,26)
  for(let i=0;i<11;i++)wire(stem,i%3?a.gold:cyan,series(16,v=>axis(i/11+v*.078,v)),.011,false,18)
  const top=(u,v)=>{
   const t=u*tau,r=.74*sin(v*PI/2)
   return [r*cos(t),.69*cos(v*PI/2)+v**2*.044*sin(7*t),r*sin(t)]
  }
  const gill=(u,v)=>{
   const [x,y,z]=top(u,1)
   return [x*v,v*y-.09*sin(v*PI),z*v]
  }
  weave(q,k===1?violet:mauve,top,64,26)
  weave(q,a.enamel,gill,62,10)
  for(let j=0;j<44;j++){
   wire(q,j%4?cyan:a.light,series(11,v=>gill(j/44,v)),.017,false,11)
   if(j%2===0)wire(q,a.gold,series(14,v=>top(j/44,v)),.006,false,14)
  }
  for(let j=0;j<55;j++){
   const f=j%6===0?.059:.022+(j%3)*.006
   gem(q,j%4?cyan:pearl,...top(j*.618,.19+((j*19)%37)/59),f,f*.83,f,9)
  }
  wire(q,a.gold,series(57,u=>top(u,1)),.028,false,63)
  wire(q,cyan,series(57,u=>top(u,.919)),.023,false,63)
  if(k===1){
   const [x,y,z]=top(.113,1)
   wire(q,cyan,[[x,y,z],[x+.014,y-.056,z+.014],[x+.044,y-.147,z+.027]],.009)
   gem(q,pearl,x+.044,y-.166,z+.027,.054,.093,.054)
   gem(q,a.light,x+.061,y-.138,z+.065,.012,.021,.014,9)
  }
  gem(q,a.gold,0,.699,0,.092,.032,.092)
  gem(q,pearl,0,.732,0,.068,.062,.068)
 }
}
export const forestCarvers={tree:sapling,mushroom:nightCaps}

export const carvers={summit:craneScroll,hollow:windFan,cave:jadeDisk,ice:starIron,maple,ember:lotus,coral:koi,tide:pearl,dragon:dragonScale}
export function carve(id){
 const obj=new T.Group()
 const engrave=carvers[id]||forestCarvers[id]
 engrave(obj,alloys())
 fuse(obj)
 const bounds=new T.Box3().setFromObject(obj),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
 const scale=2/Math.max(size.x,size.y,size.z)
 obj.position.copy(center).multiplyScalar(-scale);obj.scale.setScalar(scale)
 const mount=new T.Group();mount.add(obj)
 return mount
}
