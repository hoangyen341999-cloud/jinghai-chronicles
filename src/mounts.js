import * as T from 'three'
import {Batch} from './craft.js'
import {clamp,mix,random,TAU} from './atlas.js'

const {sin,cos,PI,sqrt,min,max,abs,atan2,hypot}=Math
const bay=0xa44a26,copper=0xba6032,red=0xb12622,claret=0x711b22,leather=0x562d24,hoof=0x362630,
 mane=0x281c27,dark=0x161423,shine=0x533039,ivory=0xffe5c2,cream=0xffefcf,bronze=0xa76034,gold=0xf4b648,
 pale=0xffe898,jade=0x1a7781,navy=0x173549,ink=0x152739,turquoise=0x4ac8c3
function pivot(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function attach(parent,b){
 const mesh=b.mesh(null,true,false);parent.add(mesh);return mesh
}
// Smooth ovals stacked along Y, or nose-to-tail along Z for the barrel.
// Each station contains distance, width, depth, offset, lateral shift and tint.
function profile(b,rows,k,N=20,axisZ=false){
 let old
 for(const [s,w,d,offset=0,x=0,tint=k] of rows){
  const n=b.pos.length/3
  for(let i=0;i<N;i++){
   const a=i*TAU/N,Y=offset-d*cos(a),X=x+w*sin(a)
   const shade=axisZ?.865-.168*cos(a)+.022*sin(4*a):.906+.094*cos(a*2)
   const j=axisZ?b.dot(X,Y,s,tint,0,0,shade):b.dot(X,s,Y,tint,0,0,shade)
   if(old!=null){
    const l=n+(i+1)%N,v=old+i,u=old+(i+1)%N
    if(axisZ)b.ix.push(v,l,j,v,u,l)
    else b.ix.push(v,j,l,v,l,u)
   }
  }
  old=n
 }
}
// A tapered lock or piece of tack with parallel-transported transverse axes.
function cord(b,points,radii,k,n=6,flat=1){
 const a=new T.Vector3(),U=new T.Vector3(),V=new T.Vector3()
 for(let i=0;i<points.length;i++){
  const v=points[i],f=points[min(i+1,points.length-1)],p=points[max(0,i-1)]
  a.set(f[0]-p[0],f[1]-p[1],f[2]-p[2]).normalize()
  if(!i)abs(a.x)<.84?U.set(1,0,0):U.set(0,1,0)
  V.crossVectors(a,U).normalize();U.crossVectors(V,a)
  const r=Array.isArray(radii)?radii[i]:radii,first=b.pos.length/3
  for(let j=0;j<n;j++){
   const u=TAU*j/n,dx=cos(u)*r,dy=sin(u)*r*flat
   const q=b.dot(v[0]+dx*U.x+dy*V.x,v[1]+dx*U.y+dy*V.y,v[2]+dx*U.z+dy*V.z,k,0,0,.94-.06*sin(u))
   const h=first+(j+1)%n
   if(i)b.ix.push(q-n,h-n,q,h-n,h,q)
  }
 }
}
function boss(b,x,y,z,r,k=jade){
 const d=Math.sign(x)
 b.ball(x,y,z,r*.39,r,r,bronze,10,5)
 b.ball(x+.18*r*d,y,z,r*.41,r*.92,r*.92,gold,12,6)
 b.ball(x+.37*r*d,y,z,r*.41,r*.63,r*.63,k,10,6)
 b.ball(x+.712*r*d,y+.18*r,z-.13*r,r*.125,r*.175,r*.17,pale,6,4)
}
function tassel(b,x,y,z,l){
 b.ball(x,y,z,.02,.018,.02,gold)
 b.ball(x,y-.028,z,.019,.024,.019,jade)
 b.pole(x,y-l,z,l-.049,.037,red,.023)
 b.pole(x,y-.063,z,.017,.026,pale)
 for(let j=0;j<6;j++){
  const a=j*TAU/6,c=cos(a),s=sin(a)
  b.rod([x+.018*c,y-.069,z+.018*s],[x+.041*c,y-l-.013*(j%3),z+.041*s],.009,.005,j%2?0xe95624:claret,4)
 }
}
// Mount and rider share both a clock and saddle coordinates. The four contacts
// run in diagonal pairs at a trot. The pairs separate as the horse lengthens its stride.
export function seatAt(kind,time,speed,turn=0,air=0,reduced=false,clubSide=0,stroke=0,skiPose={}){
 const t=reduced?0:time,v=clamp(speed),q=clamp(turn,-1,1),j=clamp(air),cycle=t*1.82
 const wave=sin(TAU*cycle),stride=reduced?0:v
 if(kind==='horse'){
  const body= .009*sin(t*2.4)+stride*(.034*sin(2*TAU*cycle-.8)+v*.021*wave)-.023*j
  const y=1.628+body+.025*stride*(1+cos(2*TAU*cycle))+.043*j
  const pitch=-.085-.228*v+.032*stride*wave-.126*j
  const swing=clamp(stroke,-1,1)
  return {x:0,y,z:.025,body,pitch,roll:-.089*q,phase:cycle,clubSide,
   hand(d){
    if(d===clubSide)return [d*(.507-.043*abs(swing))-.055*q,y+.004+.055*abs(swing),-.114-.211*swing]
    return [d*(clubSide?.072:.132)-q*.053,y+.175-.041*v,clubSide?-.312-.044*v:-.343-.098*v]
   }}
 }
 const skate=sin(t*5.2)*stride*(1-v*.66)
 // Absorb the landing through the knees. The skier and both poles share
 // the same grip positions during the tuck, braking wedge and rotation.
 const low=clamp(skiPose.low||0),stop=clamp(skiPose.braking||0)
 const fold=j*clamp(abs(skiPose.flip||0)+abs(skiPose.spin||0),0,1)
 const pitch=-.22-.39*v-.34*low-.11*j+.34*stop-.16*fold
 return {x:.112*q,y:.859-.105*v-.088*j-.109*low-.043*stop-.056*fold+.021*skate,
  z:.042+.078*v+.072*low,pitch,roll:-.315*q,wedge:stop,
  hand(d){
   return [d*(.395+.165*j-.201*low+.125*stop-.208*fold)+q*.192,
    .975-.162*v+.064*d*skate-.085*low+.116*j-.06*stop-.232*fold,
    -.375+.166*v+.201*d*skate-.304*low+.12*stop-.074*fold]
  }}
}

export const coats=[
 {name:'赤骥',ink:'#b95530',hues:[bay,copper,mane,shine]},
 {name:'照夜白',ink:'#fff1db',hues:[0xf4e8d2,0xfff4e6,0xbca485,0xf1dfb6]},
 {name:'乌骓',ink:'#263040',hues:[0x282536,0x49435a,0x100f1b,0x3c425a]},
 {name:'金栗',ink:'#e0a457',hues:[0xe2a352,0xeabc6a,0xfcdeb1,0xfef2cb]}
]
function steed(parent,tint){
const [bay,copper,mane,shine]=(coats[tint]||coats[0]).hues
function trunk(parent){
 const b=new Batch()
 profile(b,[[-.865,.009,.018,1.12],[-.836,.126,.161,1.127],[-.77,.224,.26,1.138],[-.68,.274,.317,1.144],
  [-.552,.295,.354,1.16],[-.46,.293,.357,1.16],[-.32,.292,.348,1.141],
  [-.179,.314,.341,1.099],[0,.322,.324,1.098],[.134,.319,.313,1.114],[.255,.293,.305,1.137],
  [.382,.294,.298,1.173],[.541,.33,.318,1.163],[.654,.316,.311,1.145],[.759,.252,.266,1.13],
  [.832,.169,.198,1.114],[.878,.091,.108,1.108],[.89,.005,.004,1.103]],bay,30,true)
 // Neck springs up from the shoulder with the poll ahead of the withers.
 profile(b,[[1.136,.19,.193,-.625],[1.291,.24,.314,-.613],[1.383,.224,.329,-.619],
  [1.49,.198,.286,-.647],[1.63,.164,.225,-.705],[1.79,.137,.193,-.787],[1.9,.129,.165,-.863],
  [1.969,.11,.14,-.941],[2.012,.085,.093,-.989],[2.025,.01,.011,-1]],bay,24)
 const rnd=random(629)
 const maneBack=[[0,1.337,-.17],[0,1.474,-.304],[0,1.63,-.468],[0,1.805,-.585],[0,1.94,-.685],[0,2.05,-.817],[0,2.056,-.965]]
 cord(b,maneBack,[.017,.043,.061,.061,.055,.06,.036],mane,9)
 for(let i=0;i<23;i++){
  const u=i/22,idx=min(5,Math.floor(u*6)),q=u*6-idx
  const [x,y,z]=maneBack[idx].map((k,j)=>mix(k,maneBack[idx+1][j],q))
  const d=i%3?-1:1,s=.57+.58*rnd(),f=.17*(1-u)
  cord(b,[[x,y,z],[.052*d,y+.052*s,z+.045*s],[(.109+f*.35)*d,y-.016*s,z+.142*s],
   [(.16+f*.43)*d,y-.084*s,z+.143*s],[(.128+f*.46)*d,y-(.18+.082*rnd())*s,z+.236*s]],
   [.025,.053,.048,.024,.0002],i%5?mane:shine,6,.72)
 }
 for(let d of [-1,1]){
  // Padded breastplate, latigo and pommel straps.
  const breast=[[0,1.148,-.872],[.149*d,1.167,-.84],[.238*d,1.226,-.757],[.286*d,1.283,-.643],[.292*d,1.337,-.507],[.254*d,1.386,-.307],[.184*d,1.453,-.154]]
  cord(b,breast,.037,leather,8)
  cord(b,breast.map(([x,y,z])=>[x+.023*d,y,z-.025]),.013,gold)
  for(let i=1;i<5;i++){
   const [x,y,z]=breast[i]
   boss(b,x+.022*d,y,z-.012,.035,i%2?gold:turquoise)
   if(i===2)tassel(b,x+.053*d,y-.035,z-.051,.126)
  }
  cord(b,[[.08*d,1.413,.272],[.266*d,1.37,.429],[.334*d,1.266,.566],[.309*d,1.184,.701],[.23*d,1.129,.802],[.021*d,1.13,.903]],.027,leather,7)
  for(let j=0;j<4;j++){
   const u=j*.245
   const x=.336-.057*u*u,z=.50+.312*u,y=1.297-.212*u
   boss(b,x*d,y,z,j?.026:.039)
   if(j===2)tassel(b,x*d,y-.02,z,.146)
  }
 }
 b.ball(0,1.16,-.887,.086,.084,.034,gold,18,7)
 b.ball(0,1.16,-.912,.067,.064,.023,jade,18,7)
 b.ball(0,1.16,-.933,.04,.039,.012,pale,14,6)
 tassel(b,0,1.084,-.914,.202)
 // Panel of woven wool below the saddle, edged with gold and sea glass.
 for(let d of [-1,1]){
  const at=(u,v,lift=.0)=>{
   const z=-.29+u*.74,curve=.065*(1-u)**2+.096*u**3,theta=.135+1.926*v
   const height=1.12+.349*cos(theta)+curve+.012*cos(u*PI*3)*v
   return [(sin(theta)*.352+lift+.014*v*v)*d,height,z]
  }
  const edge=[0,.041,.105,.19,.275,.36,.445,.53,.615,.7,.757,.813,.842,.905,.934,.974,1]
  for(let i=0;i<11;i++)for(let j=1;j<edge.length;j++){
   const a=i/11,c=(i+1)/11,e=edge[j-1],f=edge[j]
   const shade=j<=2?[navy,gold][j-1]:j<=11?jade:[navy,pale,claret,gold,navy][j-12]
   b.tile(at(a,e),at(c,e),at(c,f),at(a,f),i===0||i===10?navy:shade)
  }
  for(let j=0;j<7;j++){
   const u=.127+.123*j
   b.tile(at(u,.786,.009),at(u-.051,.723,.009),at(u,.631,.009),at(u+.051,.723,.009),pale)
   b.tile(at(u,.765,.013),at(u-.032,.724,.013),at(u,.657,.013),at(u+.032,.724,.013),navy)
  }
  for(let y of [0,1]){
   const q=new Array(11).fill(0).map((_,i)=>at(y,i/10,.006))
   cord(b,q,.011,gold)
  }
  for(let j=0;j<6;j++)tassel(b,...at(.1+j*.16,1,.009),.074)
  const stirrup=[[.165*d,1.443,.016],[.32*d,1.308,-.085],[.416*d,1.133,-.052],[.43*d,.953,-.062]]
  cord(b,stirrup,.018,leather)
  cord(b,[[.332*d,.898,-.126],[.453*d,.898,-.126],[.47*d,.946,-.126],[.459*d,1.035,-.126],[.413*d,1.072,-.126],[.363*d,1.028,-.126],[.341*d,.898,-.126]],.014,gold)
  b.cub(.41*d,.893,-.122,.177,.029,.097,bronze)
  b.cub(.41*d,.894,-.126,.185,.016,.11,gold)
 }
 profile(b,[[-.238,.029,.02,1.539],[-.198,.149,.097,1.52],[-.114,.176,.075,1.468],[.096,.207,.061,1.443],
  [.193,.216,.073,1.483],[.282,.168,.116,1.514],[.30,.001,.001,1.52]],leather,18,true)
 for(const [z,y,k] of [[-.207,1.579,.151],[.259,1.605,.203]]){
  const edge=[]
  for(let i=0;i<=16;i++){const a=i/16*PI;edge.push([-cos(a)*k,y-.098+.12*sin(a),z])}
  cord(b,edge,.022,bronze);cord(b,edge.map(([x,y,z])=>[x,y+.018,z]),.013,pale)
 }
 attach(parent,b)
}


function poll(parent){
 const head=pivot(parent,0,1.85,-.913),b=new Batch(),eyes=[]
 const global=(y,x,r,z,shade)=>[y-1.85,x,r,z+.913,0,shade]
 profile(b,[
  global(1.427,.02,.014,-1.376,hoof),global(1.442,.084,.077,-1.361,hoof),global(1.477,.104,.101,-1.366,hoof),
  global(1.535,.119,.119,-1.354,0x653435),global(1.588,.112,.104,-1.325,0x733325),
  global(1.656,.107,.112,-1.27,bay),global(1.739,.119,.126,-1.195,bay),
  global(1.801,.139,.135,-1.145,copper),global(1.861,.156,.157,-1.099,copper),
  global(1.938,.145,.156,-1.06,copper),global(1.987,.118,.138,-1.046,bay),global(2.027,.085,.104,-1.022,bay),
  global(2.053,.033,.054,-1.006,bay),global(2.054,.002,.002,-1.003,bay)],bay,28)
 b.ball(0,-.043,-.122,.152,.143,.15,bay,21,11)
 const band=[[1.522,-1.48,.022],[1.61,-1.428,.019],[1.673,-1.377,.027],[1.75,-1.325,.025],[1.839,-1.283,.037],[1.91,-1.238,.047],[1.955,-1.208,.014]]
 for(let i=1;i<band.length;i++){
  const v=(j,d)=>[band[j][2]*d,band[j][0]-1.85,band[j][1]+.911]
  b.tile(v(i-1,-1),v(i-1,1),v(i,1),v(i,-1),ivory)
 }
 for(let d of [-1,1]){
  // Inner ear, forelock and cheek pieces.
  const ear=[[.09*d,.124,-.115],[.116*d,.186,-.089],[.14*d,.259,-.087],[.15*d,.301,-.11]]
  cord(b,ear,[.03,.061,.036,.001],mane,11,.71)
  cord(b,ear.map(([x,y,z])=>[x,y,z-.031]),[.006,.036,.024,.001],0xad6958,8,.55)
  b.ball(.065*d,-.338,-.543,.026,.029,.013,0x1a141d,10,6)
  b.ball(.06*d,-.337,-.555,.008,.015,.003,shine,8,4)
  cord(b,[[0,-.384,-.552],[.041*d,-.382,-.548],[.081*d,-.378,-.521],[.103*d,-.367,-.472]],.004,dark)
  cord(b,[[.109*d,-.286,-.428],[.14*d,-.146,-.337],[.155*d,-.097,-.222],[.158*d,-.03,-.131],[.136*d,.046,-.066],[.092*d,.155,-.053]],.018,leather)
  cord(b,[[.122*d,-.283,-.428],[.152*d,-.147,-.338],[.17*d,-.097,-.221],[.173*d,-.03,-.131],[.15*d,.046,-.066],[.106*d,.155,-.053]],.006,gold)
  const nose=[[.119*d,-.293,-.421],[.104*d,-.27,-.475],[.075*d,-.254,-.489],[.04*d,-.235,-.501],[0,-.228,-.505]]
  cord(b,nose,.018,leather)
  cord(b,nose.map(([x,y,z])=>[x+.005*d,y-.005,z-.014]),.007,pale)
  cord(b,[[.16*d,.029,-.13],[.145*d,.083,-.199],[.111*d,.097,-.269],[.062*d,.086,-.299],[0,.076,-.315]],.025,claret)
  cord(b,[[.165*d,.053,-.13],[.15*d,.106,-.199],[.112*d,.117,-.269],[.062*d,.105,-.299],[0,.095,-.315]],.008,gold)
  boss(b,.167*d,-.016,-.147,.039)
  boss(b,.12*d,-.299,-.426,.033)
  cord(b,[[.148*d,.02,-.209],[.154*d,.026,-.24],[.139*d,.038,-.277],[.121*d,.036,-.296]],[.004,.013,.014,.003],leather)
  const aim=pivot(head,.129*d,-.011,-.241)
  aim.rotation.y=.53*d
  const blink=pivot(aim)
  eyes.push(blink)
  const e=new Batch()
  e.ball(0,0,0,.018,.031,.048,0x381822,17,9)
  e.ball(.011*d,0,.002,.016,.026,.038,ivory,17,9)
  e.ball(.019*d,0,-.004,.014,.026,.032,0x74401a,15,9)
  e.ball(.024*d,.004,-.008,.013,.021,.026,0x0e101d,15,9)
  e.ball(.034*d,.012,-.014,.005,.008,.008,0xfffded)
  e.ball(.036*d,.002,.002,.003,.003,.003,cream)
  attach(blink,e)
 }
 b.ball(0,.072,-.324,.049,.056,.019,gold)
 b.ball(0,.073,-.34,.035,.043,.018,jade)
 b.ball(0,.073,-.355,.025,.028,.016,turquoise)
 for(let i=-3;i<=4;i++){
  const x=i*.015
  cord(b,[[x,.18,-.059],[x-.026,.199,-.155],[x-.028,.173,-.23],[x+.013,.14,-.272],[x+.045,.105-.012*(i%3),-.286]],[.019,.033,.026,.023,.001],i%3?mane:shine,6,.63)
 }
 attach(head,b)
 return (t,seat,v,reduced)=>{
  head.rotation.x=.041*sin(t*1.41)+(reduced?0:.111*sin(TAU*seat.phase-.57)*v)
  head.rotation.y=.047*cos(t*1.81)+seat.roll
  const opening=1-clamp(1-abs(t%4.64-3.92)/.132)
  for(const e of eyes)e.scale.y=.039+.961*opening
  return head
 }
}
function flowingTail(parent){
 const group=pivot(parent,0,1.296,.745),b=new Batch(),rnd=random(89)
 b.ball(0,-.011,.028,.078,.072,.113,mane,14,6)
 for(let i=0;i<22;i++){
  const a=i*2.4,c=cos(a),s=sin(a),l=.69+rnd()*.29
  cord(b,[[0,0,0],[.042*c,.025,.109+.022*s],[.073*c,-.053,.21+.057*s],
   [.105*c,-.261,.257+.084*s],[.108*c,-.49*l-.105,.242+.081*s],
   [.122*c,-.867*l,.284+.093*s],[.164*c,-l,.282+.117*s]],
   [.011,.031,.041,.041,.036,.024,.0001],i%4?mane:shine,5,.85)
 }
 b.ball(0,.011,.089,.079,.082,.038,red)
 b.ball(0,.008,.099,.084,.086,.017,gold)
 attach(group,b)
 return (t,v)=>{group.rotation.x=-.088-.589*v+.074*sin(t*4.61)*v
  group.rotation.z=.104*sin(t*2.26)+.09*sin(t*4.26)*v}
}
function leg(root,d,front){
 const upper=pivot(root),lower=pivot(root),hoofGroup=pivot(root)
 const x=(front?.206:.213)*d,base=front?-.516:.549,h=front?1.095:1.166
 const top=front?.516:.566,bottom=front?.39:.41
 let b=new Batch()
 // Below the knee the canon, fetlock and angled pastern remain distinct.
 const shape=front?
 [[-.53,.032,.035,.004],[-.504,.076,.08],[-.471,.081,.092,.006],[-.384,.076,.082,.009],
  [-.249,.104,.138,.015],[-.175,.108,.136,.032],[-.053,.112,.157,-.011],
  [.081,.104,.147,-.029],[.168,.068,.084,-.033],[.191,.001,.001,-.041]]:
 [[-.589,.036,.042,.018],[-.557,.074,.076,.021],[-.483,.068,.081,.02],[-.391,.074,.112,.012],[-.303,.099,.164,-.029],
  [-.221,.129,.183,-.05],[-.085,.139,.228,-.048],[.034,.135,.229,.001],[.154,.113,.18,.016],[.23,.069,.096,.033],[.257,.001,.002,.033]]
 profile(b,shape,bay,18)
 attach(upper,b)
 b=new Batch()
 profile(b,[
  [-bottom-.014,.027,.036,0,0,cream],[-bottom,.057,.064,0,0,cream],[-bottom+.053,.047,.054,0,0,cream],
  [-bottom+.101,.041,.051,0,0,ivory],[-bottom+.127,.042,.052,0,0,leather],
  [-.173,.043,.053,0,0,leather],[-.099,.052,.062,.005,0,bay],[-.045,.067,.07,.009,0,bay],[0,.076,.08,.01,0,bay],[.062,.018,.029,0,0,bay]
 ],bay,14)
 for(const i of [0,.034]){
  b.pole(0,-bottom+.132+i,0,.029,.054,i?red:navy,.055,14)
  b.pole(0,-bottom+.132+i,0,.006,.056,gold,.056,14)
 }
 attach(lower,b)
 b=new Batch()
 profile(b,[[0,.002,.005,-.037],[.004,.073,.097,-.037],[.016,.078,.099,-.039],
  [.031,.076,.096,-.038],[.061,.071,.087,-.032],[.103,.066,.073,-.023],[.114,.055,.057,-.019,0,ivory],
  [.134,.048,.054,-.012,0,cream],[.183,.054,.063,.016,0,ivory],[.219,.057,.06,.02,0,ivory],[.241,.007,.004,.021,0,ivory]],hoof,16)
 profile(b,[[.017,.079,.101,-.039],[.028,.079,.1,-.039]],bronze,16)
 attach(hoofGroup,b)
 const beat=front?(d>0?.5:0):(d>0?0:.5)
 return (cycle,v,body,j)=>{
  const gallop=clamp((v-.32)/.54)
  const beat2=front?(d>0?.57:.43):(d>0?.04:.18)
  const t=(cycle+mix(beat,beat2,gallop))%1
  const ground=.57-.21*gallop,flight=clamp((t-ground)/(1-ground))
  // Support travels at constant velocity relative to the trunk. The swinging
  // leg rises and accelerates at mid-step to avoid sliding or snapping.
  const f=t<ground?2*t/ground-1:cos(flight*PI),lift=sin(PI*flight)
  const o=(front?-.027:.063)+(d>0?.045:-.045)*(1-v)
  const toe=base+o+f*(.5*v+.077*gallop)+(front?.254:.262)*j
  const footY=.004+v*lift*(front?.34:.286)+(front?.344:.299)*j
  const footAngle=-lift*v*.57-.452*j
  const ankleZ=toe+.02*cos(footAngle)+.195*sin(footAngle)
  const ankleY=footY+.195*cos(footAngle)-.02*sin(footAngle)
  const dz=ankleZ-base,dy=h+body-ankleY
  const len=max(.0001,hypot(dz,dy)),stretch=clamp(len/(top+bottom),1,1.162)
  const A=top*stretch,B=bottom*stretch
  const theta=atan2(dz,dy),flex=Math.acos(clamp((A*A+len*len-B*B)/(2*A*len),-1,1))
  const bend=theta+(front?-flex:flex)
  const kneeY=h+body-A*cos(bend),kneeZ=base+A*sin(bend)
  upper.position.set(x,h+body,base)
  upper.rotation.x=-bend;upper.scale.y=stretch
  lower.position.set(x,kneeY,kneeZ)
  lower.rotation.x=-atan2(ankleZ-kneeZ,kneeY-ankleY)
  lower.scale.y=stretch
  hoofGroup.position.set(x,footY,toe)
  hoofGroup.rotation.x=footAngle
 }
}


function reins(parent,d){
 const b=new Batch(),n=12
 const v=new T.Vector3(),handle=new T.Vector3()
 for(let i=0;i<=n;i++){
  for(let j=0;j<5;j++){
   const a=j/5*TAU,k=b.dot(0,0,0,j===0?gold:leather)
   if(i){const q=j===4?k-4:k+1;b.ix.push(k-5,q-5,q,k-5,q,k)}
  }
 }
 const line=attach(parent,b)
 line.frustumCulled=false
 const pos=line.geometry.attributes.position
 return (head,seat)=>{
  v.set(.132*d,-.289,-.43).applyQuaternion(head.quaternion).add(head.position);v.y+=seat.body
  // In polo the free hand carries both reins.
  handle.fromArray(seat.hand(d===seat.clubSide?-d:d))
  for(let i=0;i<=n;i++){
   const q=i/n,f=sin(PI*q)
   const offset=seat.clubSide===d?.289:seat.clubSide?.17:.149
   const x=mix(v.x,handle.x,q)+f*d*offset,y=mix(v.y,handle.y,q)-.126*f,z=mix(v.z,handle.z,q)
   for(let j=0;j<5;j++){
    const a=j/5*TAU
    pos.setXYZ(i*5+j,x+.011*sin(a),y+.014*cos(a),z)
   }
  }
  pos.needsUpdate=true;line.geometry.computeVertexNormals()
 }
}
function horse(parent){
 const root=pivot(parent),body=pivot(root)
 trunk(body)
 const nod=poll(body),trail=flowingTail(body),legs=[],lines=[]
 for(let d of [-1,1]){
  legs.push(leg(root,d,true),leg(root,d,false));lines.push(reins(root,d))
 }
 return {root,step(t,v,q,j,reduced,clubSide){
  const seat=seatAt('horse',t,v,q,j,reduced,clubSide)
  body.position.y=seat.body
  const head=nod(t,seat,v,reduced)
  for(const update of lines)update(head,seat)
  for(const update of legs)update(seat.phase,reduced?0:v,seat.body,j)
  trail(t,v)
 }}
}
return horse(parent)
}
function skiPlank(parent,d){
 const plank=pivot(parent,.163*d,0,-.046*d),pole=pivot(parent)
 const b=new Batch(),M=36
 // Bent ashwood with an up-turned bow, wrapped heel, brass rails and cloud inlay.
 function at(u,f,h){
  const bend=max(0,1-u*7.7)**2
  const end=clamp(1-u*6)**2
  const width=(.087+.025*abs(u-.5))*(1-.91*end)
  return [width*f,.017+.157*bend+.032*max(0,u*8-7)**2+h,-1.10+1.94*u]
 }
 for(let j=0;j<M;j++){
  const u=j/M,v=(j+1)/M
  b.tile(at(u,-1,.026),at(v,-1,.026),at(v,1,.026),at(u,1,.026),j<5||j>32?red:jade)
  b.tile(at(u,-1,0),at(v,-1,0),at(v,1,0),at(u,1,0),ink)
  for(let s of [-1,1]){
   b.tile(at(u,s,0),at(v,s,0),at(v,s,.026),at(u,s,.026),bronze)
   b.tile(at(u,s,.027),at(v,s,.027),at(v,.79*s,.027),at(u,.79*s,.027),gold)
   b.tile(at(u,.717*s,.027),at(v,.717*s,.027),at(v,.652*s,.027),at(u,.652*s,.027),pale)
  }
  if([4,6,14,27,32].includes(j))b.tile(at(u,-.81,.028),at(u+.012,-.81,.028),at(u+.012,.81,.028),at(u,.81,.028),pale)
 }
 for(const j of [.22,.31,.38,.797,.866]){
  b.tile(at(j-.034,0,.028),at(j,-.56,.028),at(j+.034,0,.028),at(j,.56,.028),pale)
  b.tile(at(j-.021,0,.029),at(j,-.22,.029),at(j+.021,0,.029),at(j,.22,.029),red)
 }
 for(const [z,y,depth] of [[-.17,.077,.045],[.065,.084,.041]]){
  b.cub(0,y,z,.153,.049,depth,navy)
  for(let s of [-1,1])b.cub(s*.078,y+.011,z,.025,.089,depth,gold)
 }
 attach(plank,b)
 const p=new Batch()
 p.pole(0,-1.088,0,1.26,.013,bronze,.018)
 p.pole(0,-.984,0,.91,.012,navy,.019)
 p.pole(0,-.133,0,.252,.022,leather)
 p.pole(0,.111,0,.036,.029,gold)
 p.pole(0,.148,0,.043,.025,jade,.007)
 for(let i=0;i<6;i++)p.pole(0,-.112+.039*i,0,.007,.024,gold)
 p.pole(0,-1.105,0,.042,.003,ink,.012)
 p.pole(0,-1.012,0,.021,.058,navy,.059,14)
 p.pole(0,-1.001,0,.008,.063,pale,.063,14)
 cord(p,[[0,.092,0],[d*.042,.092,.05],[d*.068,.048,.093],[d*.052,-.036,.096],[0,-.087,.045],[0,-.112,0]],.008,red)
 attach(pole,p)
 return seat=>{
  pole.position.fromArray(seat.hand(d))
  pole.rotation.set(-Math.acos(clamp((pole.position.y-.014)/1.105,.17,.989)),0,.118*d,'ZXY')
  plank.rotation.z=seat.roll*.5
  plank.rotation.y=seat.wedge*d*.129
  plank.position.x=d*(.163+.092*seat.wedge)
 }
}
export function mounts(tint=0){
 const group=new T.Group(),boards=pivot(group)
 let mare=steed(group,tint)
 function coat(i){
  if(!Number.isInteger(i)||!coats[i]||i===tint)return
  group.remove(mare.root)
  mare.root.traverse(a=>{if(a.isMesh){a.geometry.dispose();a.material.dispose()}})
  tint=i;mare=steed(group,tint);mare.root.visible=false
 }
 const planks=[skiPlank(boards,-1),skiPlank(boards,1)]
 mare.root.visible=boards.visible=false
 return {group,coat,step(t,dt,kind,speed=0,turn=0,air=0,reduced=false,clubSide=0,skiPose){
  const v=clamp(speed),q=clamp(turn,-1,1),j=clamp(air)
  if(reduced)t=0
  mare.root.visible=kind==='horse';boards.visible=kind==='ski'
  if(mare.root.visible)mare.step(t,v,q,j,reduced,clubSide)
  if(boards.visible){
   const seat=seatAt('ski',t,v,q,j,reduced,0,0,skiPose)
   for(const plank of planks)plank(seat)
  }
 }}
}

