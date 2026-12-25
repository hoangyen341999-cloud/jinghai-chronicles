import * as T from 'three'
import {Batch} from './craft.js'
import {TAU,clamp} from './atlas.js'
const {sin,cos,PI,hypot,abs,atan2,pow,max,min}=Math
const ivory=0xffedbd,amber=0xffb142,gold=0xffcf6a,white=0xf0ffff,ink=0x171631,
 turquoise=0x59fbe1,lagoon=0x1baeb9,deep=0x07546e,sea=0x0d899e,blush=0xa92a33
const sides=[-1,1]
function lock(b,path,r,k){
 const curve=new T.CatmullRomCurve3(path.map(pt=>new T.Vector3(...pt)))
 const pts=curve.getPoints(path.length*3)
 const radius=i=>r*(1-.99*(i/(pts.length-1))**1.2)
 // Shared cross sections stop the ribbons breaking up at a sharp bend.
 const frames=curve.computeFrenetFrames(pts.length-1,false)
 const n=9,base=b.pos.length/3
 for(let i=0;i<pts.length;i++)for(let j=0;j<n;j++){
  const a=j*TAU/n
  const p=pts[i].clone().addScaledVector(frames.normals[i],radius(i)*sin(a)).addScaledVector(frames.binormals[i],radius(i)*cos(a))
  const cur=b.dot(p.x,p.y,p.z,k),next=base+i*n+(j+1)%n
  if(i)b.ix.push(cur,next,next-n,cur,next-n,cur-n)
 }
}
function face(b){
 b.ball(0,0,.11,.591,.546,.736,lagoon,28,18)
 b.ball(0,-.27,.456,.453,.328,.633,ivory,22,12)
 b.ball(0,-.246,.795,.375,.175,.583,ink,20,10)
 b.ball(0,-.335,.948,.316,.073,.414,blush,18,10)
 b.ball(0,-.42,.826,.34,.096,.55,ivory,21,10)
 b.ball(0,.011,.691,.32,.224,.527,turquoise,20,13)
 b.ball(0,-.08,.88,.375,.169,.57,ivory,22,12)
 b.ball(0,.018,1.224,.353,.183,.257,sea,24,13)
 b.ball(0,.33,.417,.249,.224,.274,sea,18,12)
 b.ball(0,.455,.571,.103,.113,.086,gold,18,10)
 b.ball(0,.487,.596,.069,.079,.071,0xff5c47,17,9)
 for(let s of sides){
  const h=(path,r,k)=>lock(b,path.map(([x,y,z])=>[s*x,y,z]),r,k)
  // Paired branched antlers, whiskers, ears, brows and a layered mane.
  h([[.31,.34,-.12],[.44,.69,-.31],[.5,.86,-.68],[.69,1.12,-1.07],[.72,1.4,-1.16]],.119,gold)
  h([[.47,.78,-.52],[.42,.99,-.58],[.46,1.28,-.51]],.066,gold)
  h([[.6,1.04,-.9],[.88,1.16,-1],[.99,1.33,-1.1]],.053,ivory)
  h([[.39,.28,-.03],[.72,.51,-.35],[.94,.57,-.83]],.169,deep)
  h([[.41,.31,-.02],[.717,.533,-.305],[.92,.566,-.77]],.108,amber)
  h([[.305,.354,-.109],[.412,.626,-.287],[.603,.824,-.731],[.722,.949,-.792]],.034,amber)
  h([[.419,.677,-.31],[.515,.744,-.205],[.649,.826,-.148]],.039,ivory)
  for(let j=0;j<9;j++){
   const a=j*PI*.113-.06,x=.48*sin(a),y=.48*cos(a),l=.98+.23*sin(j*1.7)
   h([[x*.88,y*.88,.14],[x*1.28,y*1.29,-.21],[x*1.74,y*1.62,-.61],[x*1.56,y*1.81+.21,-l],[x*1.25,y*1.62+.37,-l-.49]],.163,j%3?turquoise:ivory)
   h([[x*.78,y*.78,.2],[x*1.45,y*1.42,-.21],[x*1.92,y*1.87,-.53],[x*1.72,y*1.94+.31,-l]],.062,j%2?white:amber)
  }
  b.ball(s*.372,.104,.484,.196,.17,.183,deep,18,10)
  b.ball(s*.395,.141,.533,.172,.164,.172,ivory,20,14)
  b.ball(s*.438,.138,.589,.13,.133,.126,amber,18,12)
  b.ball(s*.461,.141,.63,.104,.123,.098,0x85291e,22,14)
  b.ball(s*.466,.139,.639,.088,.112,.094,ink,22,14)
  b.ball(s*.53,.145,.681,.032,.041,.037,white,12,7)
  for(let j=0;j<6;j++){
   const v=j/5
   b.ball(s*(.337+.094*sin(PI*v)),-.121-.066*v,.963-.371*v,.024,.023,.029,j%2?gold:sea,9,5)
  }
  // Swept gill covers and a narrow gilded edge sit over the cheek.
  for(let j=0;j<4;j++){
   const t=j/3
   h([[.372,-.071-.167*t,.539],[.468,-.092-.156*t,.31],[.562,-.017-.248*t,.117],[.631,.07-.37*t,-.092]],.058,j%2?sea:turquoise)
   h([[.406,-.071-.167*t,.539],[.502,-.092-.156*t,.31],[.591,-.017-.248*t,.117],[.66,.07-.37*t,-.092]],.016,gold)
  }
  b.ball(s*.484,.182,.704,.034,.037,.024,white)
  h([[.219,.273,.682],[.416,.316,.562],[.638,.403,.27],[.82,.582,.081],[.96,.645,-.25]],.095,ivory)
  h([[.274,.3,.702],[.505,.411,.448],[.666,.537,.19],[.916,.625,-.135]],.041,gold)
  h([[.313,-.088,.666],[.511,-.06,.42],[.72,.04,.291],[.91,.141,-.17]],.063,gold)
  h([[.071,.155,1.264],[.145,.176,1.283],[.253,.154,1.352],[.279,.082,1.37],[.223,.056,1.414]],.017,gold)
  h([[.155,.171,.854],[.174,.163,1.094],[.275,.109,1.213],[.322,.039,1.133]],.012,sea)
  b.ball(s*.167,.131,1.349,.099,.071,.087,deep,18,10)
  b.ball(s*.17,.155,1.374,.065,.055,.061,ink,12,8)
  b.pole(s*.296,-.36,1.059,.178,.006,white,.061,12)
  b.pole(s*.219,-.336,1.212,.139,.005,white,.054,11)
  h([[.26,.019,1.384],[.372,-.037,1.312],[.408,-.06,1.115],[.371,-.131,.738]],.019,amber)
  for(let j=0;j<3;j++)b.pole(s*.31,-.337,.75+.106*j,.139,.011,white,.037,6)
  h([[.235,-.023,1.21],[.576,-.056,1.172],[.781,-.189,.768],[.929,-.33,.465],[1.321,-.408,.049],[1.482,-.184,-.681],[1.332,.093,-1.206],[1.459,.231,-1.84]],.037,ivory)
  h([[.23,-.393,1.072],[.334,-.518,.781],[.296,-.77,.541],[.322,-.886,.101]],.071,ivory)
 }
 lock(b,[[0,-.397,1.23],[0,-.569,1.128],[0,-.68,.899],[0,-.956,.742],[0,-1.19,.37]],.079,ivory)
}
const length=10.74
const girth=t=>(.39+.096*sin(PI*t*1.1))*(1-.946*t**3)
function body(b){
 // Overlapping arcs of individually shaded scales hug the narrowing spine.
 const at=(a,t,d=0)=>[(girth(t)+d)*sin(a),(girth(t)+d)*cos(a),-t*length]
 const n=58,panels=22
 for(let j=0;j<n;j++)for(let i=0;i<panels;i++){
  const t=j/n,u=(j+1)/n,a=i*TAU/panels,c=(i+1)*TAU/panels
  const belly=cos((a+c)/2)<-.548
  b.tile(at(a,t),at(a,u),at(c,u),at(c,t),belly?(j%2?0xffdb94:ivory):deep)
  if(belly){
   b.tile(at(a,t,.006),at(a,t+.002,.006),at(c,t+.002,.006),at(c,t,.006),amber)
   continue
  }
  // Curved enamel plates are offset between rows so their rims overlap.
  const v=a+(j%2)*PI/panels
  const f=(h,w)=>at(v+h*TAU/panels,(j+w+.37*sin(h*PI))/n,(1-t*t)*(.008+.015*w+.007*sin(h*PI)))
  const k=[0x168985,0x269c9e,sea,lagoon,0x0e748f][(j+i*3)%5],rim=(i+j)%6===0?gold:turquoise
  for(let m=0;m<4;m++){
   const h=m*.25,H=h+.25
   b.tile(f(h,-.422),f(h,.611),f(H,.611),f(H,-.422),k,undefined,.76+.198*sin(PI*H))
   b.tile(f(h,.601),f(h,.678),f(H,.678),f(H,.601),rim)
  }
 }
 for(let j=0;j<37;j++){
  const t=(j+.5)/37,w=girth(t),z=-t*length
  const h=.28+.091*sin(41*t)
  b.rod([0,w-.025,z],[0,w+h,z-.29],.116,.01,j%3===1?gold:turquoise,6)
  b.tile([0,w,z],[0,w+h,z-.29],[0,w+h*.46,z-.39],[0,girth(min(t+.04,1)),z-.415],sea)
 }
 for(let s of sides){
  for(let i=-2;i<2;i++){
   const fin=(t,j)=>{
    const a=j*.51,u=t*t*(3-2*t)
    return [s*(.036+.581*u*cos(a)),.06+u*(sin(a)*.843+.234),-9.67-1.73*t+.074*u*cos(a)]
   }
   for(let u=0;u<12;u++)b.tile(fin(u/12,i),fin((u+1)/12,i),fin((u+1)/12,i+1),fin(u/12,i+1),i%2?lagoon:sea)
  }
  for(let j=0;j<5;j++){
   const a=(j-2)*.51
   lock(b,[[0,.1,-9.33],[s*.173,.16*cos(a),-9.94],[s*.414*cos(a),sin(a)*.57,-10.52],[s*.623*cos(a),sin(a)*.81+.24,-11.257],[s*.509*cos(a),sin(a)+.54,-11.87-.31*sin(j)]],.112,j%2?gold:turquoise)
  }
  for(let t of [.159,.64]){
   const z=-t*length
   const shoulder=[s*.31,-.074,z],elbow=[s*.69,-.274,z-.362]
   const wrist=[s*.813,-.746,z-.176],hand=[s*.915,-.839,z+.062]
   b.rod(shoulder,elbow,.184,.137,sea,11)
   b.ball(...elbow,.154,.154,.154,lagoon)
   b.rod(elbow,wrist,.131,.091,turquoise)
   b.rod(wrist,hand,.123,.101,gold)
   for(let j=0;j<3;j++){
    const wristAt=t=>elbow.map((a,i)=>a+(wrist[i]-a)*t)
    b.rod(wristAt(.421+j*.177),wristAt(.486+j*.177),.138-j*.006,.135-j*.006,j===1?deep:gold,12)
   }
   lock(b,[elbow,[s*.83,-.3,z-.549],[s*.946,-.108,z-.863],[s*.998,-.214,z-1.021]],.106,turquoise)
   b.ball(...hand,.157,.098,.16,lagoon)
   for(let j=-1;j<=1;j++)lock(b,[hand,[s*(.915+.137*j),-.824,z+.24],[s*(.93+.214*j),-.913,z+.336],[s*(.942+.236*j),-1.017,z+.318]],.056,ivory)
  }
 }
}
// An articulated water dragon. Each vertebra samples the same path with a
// distance delay, so the tail follows the head through a change of direction.
export function dragon(scene,halo,young=false){
 const b=new Batch()
 face(b);body(b)
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.095,side:T.DoubleSide,emissive:young?0x56210b:0x082b2d})
 const geometry=b.mesh(material,false,false).geometry
 const mesh=new T.SkinnedMesh(geometry,material)
 const bones=[],weights=[],indices=[]
 const unit=.219,n=58
 for(let i=0;i<n;i++){
  const bone=new T.Bone()
  bone.position.z=-i*unit
  bones.push(bone);mesh.add(bone)
 }
 const col=geometry.attributes.color
 for(let i=0;i<b.pos.length;i+=3){
  const k=clamp(-b.pos[i+2]/unit,0,n-1.001),j=Math.floor(k),u=k-j
  weights.push(1-u,u,0,0);indices.push(j,j+1,0,0)
  const q=i/3
  if(young&&col.getX(q)<col.getZ(q))col.setXYZ(q,col.getZ(q),col.getY(q)*.54,col.getX(q)*.41)
 }
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const skeleton=new T.Skeleton(bones)
 mesh.bind(skeleton)
 mesh.frustumCulled=false;scene.add(mesh)
 if(young)mesh.scale.setScalar(.395)
 const glow=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,color:young?0xffa93f:0x68fff1,blending:T.AdditiveBlending,opacity:.41}))
 glow.scale.setScalar(3.45);glow.position.set(0,0,1.94)
 const orb=new T.Mesh(new T.SphereGeometry(.151,28,16),new T.MeshStandardMaterial({color:young?0xffe39a:0x8af6ff,emissive:young?0xdb6331:0x258b9d,metalness:.19,roughness:.143}))
 const filigree=new Batch()
 for(let s of sides){
  filigree.path(Array.from({length:49},(_,j)=>[.202*cos(TAU*j/48),.145*sin(TAU*j/48),s*.141*sin(TAU*j/48)]),.0056,ivory)
 }
 filigree.ball(.202,0,0,.031,.031,.031,white)
 const winding=filigree.mesh(new T.MeshBasicMaterial({vertexColors:true}),false,false)
 orb.add(winding)
 orb.position.copy(glow.position);bones[0].add(glow,orb)
 const scale=mesh.scale.x
 return {dispose(){skeleton.dispose()},step(t,near){
  mesh.visible=near
  if(!near)return
  orb.rotation.set(.71*t,-1.44*t,.32*t)
  glow.material.opacity=.447+.141*sin(3.41*t)
  let a=young?1.11-t*.423:-.243+t*.254
  const u=young?-1:1,A=young?4.84:6.77,B=young?3.12:4.72
  for(let i=0;i<n;i++){
   const dx=A*cos(a),dz=-B*sin(a),dy=young?2.16*cos(3*a+.29):-.54*cos(3*a+.18)+.39*sin(5*a)-1.89*sin(3*a+.718)
   const y=young?3.27+.72*sin(3*a+.29):4.83-.18*sin(3*a+.18)-.078*cos(5*a)+.63*cos(3*a+.718)
   const bone=bones[i]
   bone.position.set(A*sin(a)/scale,y/scale,((young?-24.86:-23.55)+B*cos(a))/scale)
   bone.rotation.set(-atan2(dy*u,hypot(dx,dz)),atan2(dx*u,dz*u),.137*sin(a*3),'YXZ')
   a-=u*unit*scale/hypot(dx,dy,dz)
  }
 }}
}
