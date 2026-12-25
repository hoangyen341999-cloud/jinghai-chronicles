import * as T from 'three'
const {sin,cos,PI,abs,pow,sqrt,atan2,min,max,hypot}=Math,TAU=2*PI
const rgb=new Map()
function dye(c,s=1){
 if(c instanceof T.Color)return c.clone().multiplyScalar(s)
 if(!rgb.has(c))rgb.set(c,new T.Color(c))
 return s===1?rgb.get(c):rgb.get(c).clone().multiplyScalar(s)
}
function random(seed){return ()=>((seed=seed*16807%2147483647)/2147483647)}
class Batch{
 constructor(seed=369){this.color=[];this.verts=[];this.rand=random(seed);this.foliage=[]}
 tri(a,b,c,x,y=x,z=x){
  this.verts.push(...a,...b,...c)
  for(let v of [x,y,z]){const color=dye(v);this.color.push(color.r,color.g,color.b)}
 }
 quad(a,b,c,d,x,y=x,z=x,w=x){
  this.tri(a,b,c,x,y,z);this.tri(a,c,d,x,z,w)
 }
 box(x,y,z,l,h,w,col){
  const b=[x-l/2,y-h/2,z-w/2],d=[x+l/2,y+h/2,z+w/2]
  const p=(i,j,k)=>[i?d[0]:b[0],j?d[1]:b[1],k?d[2]:b[2]]
  const a=p(0,0,1),e=p(1,0,0),f=p(1,0,1),g=p(0,1,0),i=p(1,1,0),j=p(0,1,1)
  this.quad(a,f,d,j,col);this.quad(e,b,g,i,col);this.quad(b,a,j,g,col)
  this.quad(f,e,i,d,col);this.quad(j,d,i,g,col);this.quad(a,b,e,f,col)
 }
 cyl(x,y,z,r,top,h,col,n=8,yaw=0){
  const p=(a,b)=>[x+(b?top:r)*sin(a),y+(b?h:0),z+(b?top:r)*cos(a)]
  for(let i=0;i<n;i++){
   const u=i*TAU/n+yaw,v=(i+1)*TAU/n+yaw
   const a=p(u,0),b=p(v,0),c=p(v,1),d=p(u,1)
   if(top>0){this.quad(a,b,c,d,col);this.tri(d,c,[x,y+h,z],col)}
   else this.tri(a,b,c,col)
  }
 }
 rod(a,b,r,col,n=5,r2=r){
  const delta=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const axis=(abs(delta.y)>.7?new T.Vector3(1,0,0):new T.Vector3(0,1,0))
  const first=new T.Vector3().crossVectors(axis,delta).normalize()
  const second=new T.Vector3().crossVectors(delta,first)
  const point=(a,r,t)=>a.map((v,i)=>v+r*(sin(t)*first.getComponent(i)+cos(t)*second.getComponent(i)))
  for(let i=0;i<n;i++){
   let t=TAU*i/n,u=t+TAU/n
   this.quad(point(a,r,t),point(a,r,u),point(b,r2,u),point(b,r2,t),col)
  }
 }
 lump(x,y,z,rx,ry,rz,col,n=6,m=3,jag=.06){
  const rings=[]
  for(let i=0;i<=m;i++){
   const ring=[]
   let h=(i/m-.5)*PI
   for(let k=0;k<n;k++){
    let a=(k+(i%2)*.28)*TAU/n,r=cos(h)*(1+(this.rand()-.5)*jag)
    ring.push([x+sin(a)*r*rx,y+sin(h)*ry,z+cos(a)*r*rz])
   }
   rings.push(ring)
   if(i>0)for(let k=0;k<n;k++){
    let j=(k+1)%n,bot=rings[i-1]
    const c=dye(col,.7+.36*i/m+this.rand()*.08)
    if(i!==1)this.tri(bot[k],bot[j],ring[k],c)
    if(i!==m)this.tri(ring[k],bot[j],ring[j],c)
   }
  }
 }
 ring(x,y,z,r,width,col,n=20){
  for(let i=0;i<n;i++){
   let u=TAU*i/n,v=TAU*(i+1)/n
   const p=(a,b)=>[x+sin(a)*b,y,z+cos(a)*b]
   this.quad(p(u,r),p(v,r),p(v,r-width),p(u,r-width),col)
  }
 }
 geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.verts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.color,3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
 }
}
const gold=0xefbd5d,gilt=0xffe89a,bronze=0xad633d,coal=0x243946,ink=0x1f393e,red=0xaa3926,cream=0xffe7ba
const stone=0x879595,light=0xd3c7a9,wood=0x633e35
const roofBase=0x205360
// Swept concave eaves. A tiled roof has independent ridges, glinting copper
// seams, raised corners and a graduated ceramic underlayer.
function roof(q,x,y,z,s,color=roofBase,ornaments=1){
 const pt=(j,u,v)=>{
  const a=(1-.93*v)*s,up=s*(v*v*.22+v*.32+u*u*.26*(1-v)**3)
  let vx=a*u,vz=a
  if(j%2)[vx,vz]=[vz,-vx]
  return [x+(j>1?-vx:vx),y+up,z+(j>1?-vz:vz)]
 }
 for(let j=0;j<4;j++){
  for(let i=0;i<10;i++){
   let u=-1+i*.2,v=u+.2
   for(let k=0;k<4;k++){
    let a=k/4,b=a+.25
    const p=pt(j,u,a),l=pt(j,v,a),r=pt(j,v,b),o=pt(j,u,b)
    q.quad(p,l,r,o,dye(color,.82+(i%2)*.26+.07*k))
    if(k===0){
     q.rod(p,l,s*.052,ink,5)
     q.rod([p[0],p[1]+s*.035,p[2]],[l[0],l[1]+s*.035,l[2]],s*.017,gold,4)
    }
    if(i===0)q.rod(p,o,s*.04,gold,5)
   }
  }
  let corner=pt(j,-1,0)
  const tip=[x+(corner[0]-x)*1.09,corner[1]+.16*s,z+(corner[2]-z)*1.09]
  q.rod(corner,tip,.065*s,gilt,6,.013*s)
  if(ornaments){
   q.rod(corner,[corner[0],corner[1]-.26*s,corner[2]],.012*s,gold,4)
   q.lump(corner[0],corner[1]-.24*s,corner[2],.069*s,.11*s,.069*s,0xff9c31)
  }
 }
 q.box(x,y-.025*s,z,1.48*s,.19*s,1.48*s,wood)
 q.box(x,y-.105*s,z,1.39*s,.035*s,1.39*s,gold)
 q.lump(x,y+s*.56,z,s*.185,s*.109,s*.185,gold)
 q.cyl(x,y+s*.58,z,.058*s,0,.26*s,gilt)
}
function hall(q,x,y,z,size,k){
 const w=.56*size,h=.75*size
 q.box(x,y+h*.42,z,w*1.9,h*.94,w*1.9,0x6d3526)
 for(let i=0;i<4;i++){
  const a=i*PI*.5,s=sin(a),c=cos(a)
  for(let j=-2;j<=2;j++){
   const px=x+w*(s+j*c*.393),pz=z+w*(c-j*s*.393)
   q.box(px,y+h*.39,pz,w*.22,h*.62,w*.22,k&&j%2===0?0xffcf69:cream)
  }
 }
 for(let dx of [-w,w])for(let dz of [-w,w]){
  q.cyl(x+dx,y,z+dz,.083*size,.076*size,h,red)
  q.cyl(x+dx,y,z+dz,.11*size,.102*size,.132*size,gold)
 }
 q.box(x,y+h*.81,z,w*2.5,h*.11,w*2.5,red)
 roof(q,x,y+h,z,size,k?0x265461:0x1d5964)
}
function temple(q,x,z){
 for(let i=0;i<4;i++)q.box(x,.062+i*.09,z,2.45-i*.17,.11,2.16-i*.135,i%2?light:stone)
 for(let i=0;i<4;i++)q.box(x-1.27+i*.11,.035+.09*i,z,.25,.09,.74,light)
 for(let s of [-1,1]){
  q.rod([x-1.25,.59,z+s*.87],[x+1.24,.59,z+s*.87],.038,red)
  for(let i=-2;i<3;i++){
   q.cyl(x+i*.54,.3,z+s*.87,.04,.04,.43,red)
   q.lump(x+i*.54,.73,z+s*.87,.062,.065,.062,gilt)
  }
 }
 hall(q,x,.38,z,1.33,0)
 hall(q,x,1.56,z,1,1)
 hall(q,x,2.45,z,.73,1)
 q.cyl(x,3.35,z,.075,.012,.63,gold)
 q.tri([x,3.72,z],[x,4.06,z],[x+1.06,3.91,z-.17],red)
 q.tri([x,3.97,z],[x,4.04,z],[x+1.04,3.91,z-.17],gold)
 for(let i=0;i<3;i++)q.lump(x,3.53+i*.118,z,.157-i*.026,.075,.157-i*.026,gilt)
}
function gate(q,p){
 const a=p.dir-.56,v=sin(a),u=cos(a)
 const at=(dx,y,dz=0)=>[p.x+u*dx+v*dz,y,p.z-v*dx+u*dz]
 for(let i of [-1,1]){
  const [x,_,z]=at(i*.78,0)
  q.cyl(x,0,z,.19,.15,.38,stone)
  q.cyl(x,.34,z,.095,.09,1.3,red)
  q.cyl(x,1.16,z,.128,.128,.16,gold)
  q.lump(x,1.62,z,.16,.13,.16,gilt)
  const l=at(i*.955,1.09)
  q.lump(...l,.132,.194,.132,0xff7550)
  q.cyl(l[0],.83,l[2],.022,.03,.18,gold)
  q.rod(at(i,1.56),at(i*1.36,1.725),.094,roofBase,8,.058)
 }
 q.rod(at(-.66,1.28),at(-.66,.68),.09,0xca3727,6,.104)
 q.rod(at(.66,1.28),at(.66,.68),.09,0xca3727,6,.104)
 q.rod(at(-1.04,1.31),at(1.04,1.31),.071,red)
 q.rod(at(-.85,1.86),at(.85,1.86),.04,gold)
 for(let side of [-1,1]){
  q.rod(at(side*.78,1.32),at(side*.78,1.98),.044,red)
  q.tri(at(side*.78,1.73),at(side*.78,1.95),at(side*1.44,1.82),0xdd5735)
  q.lump(...at(side*.78,2.02),.081,.095,.081,gilt)
 }
 q.rod(at(-1.1,1.56),at(1.1,1.56),.105,roofBase)
 q.rod(at(-1.1,1.47),at(1.1,1.47),.04,gold)
 q.lump(...at(0,1.43),.1,.23,.225,gold)
}
export function foundation(q,x,z){
 q.cyl(x,0,z,.72,.7,.082,0x5e665e,8,PI/8)
 q.cyl(x,.081,z,.697,.61,.1,light,8,PI/8)
 q.cyl(x,.181,z,.598,.598,.035,0x264f53,8,PI/8)
 q.ring(x,.222,z,.532,.035,gold,8)
 q.ring(x,.223,z,.411,.009,gilt)
 for(let i=0;i<8;i++){
  let a=i*PI/4
  q.lump(x+sin(a)*.574,.221,z+cos(a)*.574,.046,.036,.046,gold,4,2)
 }
}
function pedestal(q,s,tier,tone){
 const h=.33+tier*.14
 q.cyl(0,0,0,.526,.44,.165,0x5d4d42)
 q.cyl(0,.14,0,.456,.41,.071,gold)
 q.cyl(0,.209,0,.407,.357,h-.14,tone,8,PI/8)
 for(let j=0;j<8;j++){
  let a=TAU*(j+.5)/8
  q.rod([sin(a)*.41,.16,cos(a)*.41],[sin(a)*.35,h+.09,cos(a)*.35],.025,bronze,4)
 }
 q.cyl(0,h+.061,0,.42,.507,.08,gold)
 q.cyl(0,h+.14,0,.515,.515,.048,wood)
 return h+.18
}
export function arsenal(kind,tier,branch){
 const q=new Batch(),c=new Batch()
 const y=pedestal(q,1,tier,kind==='frost'?0x338b99:kind==='fire'?red:wood)
 if(kind==='bow'){
  roof(q,0,y,0,.55,branch===0?0x24917d:0x216966,0)
  q.cyl(0,y+.112,0,.135,.129,.33,red)
  const yaw=y+.477
  c.cyl(0,yaw-.12,0,.22,.23,.137,gold,12)
  const length=branch===1?.92:.716
  for(let n=0;n<1+(branch===0?1:0);n++){
   let h=yaw+n*.176
   c.box(0,h,0,.116,.13,length*1.25,wood)
   c.rod([0,h+.08,-.45],[0,h+.08,length*.8],.024,gilt,6)
   c.rod([0,h+.08,length*.79],[0,h+.08,length],.083,gold,5,.003)
   for(let s of [-1,1]){
    c.rod([0,h,.22],[s*.42,h,.176],.066,bronze,6)
    c.rod([s*.42,h,.176],[s*.61,h,-.17],.052,gold,6,.015)
    c.rod([s*.61,h,-.17],[0,h,-.44],.009,cream,4)
    c.tri([s*.06,h,-.44],[s*.11,h+.104,-.54],[0,h+.14,-.14],gilt)
   }
  }
 }else if(kind==='fire'){
  for(let j=0;j<4;j++){
   let a=j*PI/2+PI*.25
   q.rod([sin(a)*.36,y,cos(a)*.36],[sin(a)*.53,y+.535,cos(a)*.53],.085,gold,7,.014)
  }
  q.cyl(0,y,0,.26,.46,.285,0x8f3828,12)
  q.cyl(0,y+.265,0,.494,.46,.079,gold,12)
  c.lump(0,y+.48,0,.31,.315,.31,0xff621e,10,5)
  for(let i=0;i<9;i++){
   let a=TAU*i/9,h=y+.43
   c.rod([sin(a)*.24,h,cos(a)*.24],[sin(a)*.138,h+.34+sin(a*3)*.19,cos(a)*.08],.122,i%2?0xffce55:0xff9722,6,.002)
  }
  c.cyl(0,y+.52,0,.242,.009,.45,0xffed82)
 }else{
  for(let j=0;j<4;j++){
   let a=j*PI/2+PI/4
   q.cyl(sin(a)*.48,y,cos(a)*.48,.044,.042,.71,0x0a606c)
  }
  roof(q,0,y+.704,0,.59,branch===1?0x205ca8:0x1e93a0,0)
  c.lump(0,y+.4,0,.215,.275,.215,0x8af9fa,9,6)
  c.cyl(0,y+.14,0,.295,.197,.25,0x71deec)
  c.cyl(0,y+.139,0,.301,.31,.055,gold)
  c.cyl(0,y+1.025,0,.109,.013,.26,0x8effff,6)
 }
 if(tier>1){
  for(let j of [-1,1]){
   q.cyl(j*.416,.013,-.347,.018,.018,y+.92,gold,6)
   const tip=[j*.42,y+.81,-.347]
   q.tri(tip,[j*.446,y+.539,-.347],[j*(tier===3?.87:.765),y+.716,-.36],branch?0xe19639:0x4aafaf)
  }
  q.ring(0,.017,0,.602,.05,gilt,18)
  if(tier===3)for(let i=0;i<4;i++){
   let a=i*TAU/4
   q.cyl(sin(a)*.51,.078,cos(a)*.51,.063,0,.303,gilt)
  }
 }
 return [q.geometry(),c.geometry()]
}
const palettes=[
 {wall:0x597674,dark:0x174951,bank:0xb8c786,grass:0x7fb674,deep:0x398866,light:0xdcdf8e,leaf:0x225f4e,top:0x64ab6b,bloom:0xf589a1,petal:0xffd5d2,stone:0xdac793,edge:0x9d9372,sea1:0x18788c,sea2:0x74d5c3},
 {wall:0x8d6e5b,dark:0x4e4350,bank:0xd6ae6f,grass:0xb9985e,deep:0x8f884f,light:0xf1be65,leaf:0x6d5338,top:0xd68032,bloom:0xc63828,petal:0xff963a,stone:0xe7c697,edge:0x977b60,sea1:0x385871,sea2:0x92c6bc},
 {wall:0x43607a,dark:0x123656,bank:0x7897a6,grass:0x487e85,deep:0x236275,light:0x6bc2bd,leaf:0x1e445e,top:0x527eab,bloom:0x8374c9,petal:0xc7e1fe,stone:0x9abad0,edge:0x457082,sea1:0x12365e,sea2:0x26949b}
]
export const palette=map=>palettes[map]
function pine(q,x,y,z,h,p,pink){
 const flip=q.rand()>.5?1:-1,w=h*(pink?.385:.317),trunk=[x,y,z],head=[x+flip*w*.18,y+h*.83,z]
 q.rod(trunk,head,h*.052,wood,6,h*.016)
 const low=pink?p.bloom:p.leaf,high=pink?p.petal:p.top
 const count=pink?7:6
 for(let k=0;k<count;k++){
  const n=(k+1)/count,a=k*2.41,span=(1-n)*w*1.09
  const top=[head[0]+span*cos(a),y+h*(.348+.578*n),z+span*sin(a)]
  q.rod([x,y+h*(.28+.426*n),z],top,.022*h,wood,5,.009*h)
  const depth=pink?.88:.59,size=w*(.82-.37*n)
  q.lump(...top,size*.71,size*depth*.58,size*.72,low,6,3,.21)
  q.foliage.push({top,size:size*1.16,type:pink?2:0,shade:.78+.39*n})
  for(let j=0;j<3;j++){
   let dx=size*(q.rand()-.5),dz=size*(q.rand()-.5)
   const pos=[top[0]+dx,top[1]+size*.59*depth,top[2]+dz]
   q.foliage.push({top:pos,size:size*(.54+q.rand()*.33),type:(pink?2:0)+((k+j)%2),shade:.94+.27*n})
  }
 }
}
function field(q,b,p){
 const W=10.14,D=5.49
 function distance(x,z){
  const base=pow(pow(abs(x/W),4.2)+pow(abs(z/D),4.2),1/4.2)
  const wobble=.031*sin(x*1.27+z*.43+b.terrain*9)+.031*cos(z*1.55+x*.33)+.027*sin(z*1.91-x*.76)+.014*cos(x*4.23+z*2.25)
  return base+wobble
 }
 const edge=a=>{
  let lo=0,hi=13
  for(let k=0;k<11;k++){
   let mid=(lo+hi)*.5
   if(distance(sin(a)*mid,cos(a)*mid)<1)lo=mid
   else hi=mid
  }
  return [lo*sin(a),lo*cos(a)]
 }
 const N=188,R=28,rings=[]
 const grass=(x,z,r)=>dye(p.grass).clone().lerp(dye(p.deep),.45*(cos(x*.82+z*2.3)*.32+sin(z*.438-x*1.79)*.25+.5))
  .lerp(dye(p.light),.083*(cos(z*2.88+x*3.5)*.5+sin(z*5.16+x*.87)*.4+.65))
  .lerp(dye(p.bank),max(0,r-.83)*2.5).multiplyScalar(.965+q.rand()*.07)
 let edgePts=[]
 for(let j=0;j<N;j++)edgePts.push(edge(j*TAU/N))
 for(let i=0;i<=R;i++){
  const r=i/R,ring=[]
  for(let j=0;j<N;j++){
   let [x,z]=edgePts[j];x*=r;z*=r
   const y=-.026+q.rand()*.02
   ring.push({v:[x,y,z],c:grass(x,z,r)})
  }
  rings.push(ring)
  if(i)for(let j=0;j<N;j++){
   const k=(j+1)%N,a=rings[i-1][j],b=ring[j],c=ring[k],d=rings[i-1][k]
   q.quad(a.v,b.v,c.v,d.v,a.c,b.c,c.c,d.c)
  }
 }
 for(let j=0;j<N;j++){
  const a=edgePts[j],next=edgePts[(j+1)%N]
  let height=-.52-q.rand()*.29,step=(.905+q.rand()*.18)
  const rim=(p,r,y)=>[p[0]*r,y,p[1]*r]
  q.quad(rim(a,1,-.008),rim(next,1,-.008),rim(next,1.02,-.69),rim(a,1.02,-.69),p.bank,p.bank,p.wall,p.wall)
  q.quad(rim(a,1.02,-.69),rim(next,1.02,-.69),rim(next,1,-2),rim(a,1,-2),p.wall,p.wall,p.dark,p.dark)
  const c=dye(p.wall,step)
  if(j%2===1){
   let x=a[0]*1.01,z=a[1]*1.01,r=q.rand()*.4+.26,y=height+q.rand()*.29
   q.lump(x,y,z,r,abs(y)*.88,.84*r,c,7,3,.45)
   if(q.rand()>.27)q.lump(x,y*.29,z,r*.85,.114,.71*r,p.deep,7,3,.35)
   if(q.rand()>.45)q.lump(x*1.08,-1.16,z*1.08,r,.37,r*.7,p.dark,6,3,.45)
  }
 }
 return distance
}
function road(q,r,p,offset=0){
 const pos=(d,side,h)=>{
  const t=r.point(d)
  return [t.x+cos(t.dir)*side,h+offset,t.z-sin(t.dir)*side]
 }
 const n=Math.round(r.length/.27)
 for(let j=0;j<n;j++){
  let u=j*r.length/n,v=(j+1)*r.length/n
  q.quad(pos(u,-.62,.011),pos(v,-.62,.011),pos(v,.62,.011),pos(u,.62,.011),p.edge)
  let split=.18*cos(j*31.53)
  for(let k=0;k<2;k++){
   let l=k?split+.01:-.51,h=k?.51:split-.011
   const c=dye(p.stone,.91+q.rand()*.13)
   q.quad(pos(u,l,.026),pos(v-.013,l,.026),pos(v-.013,h,.026),pos(u,h,.026),c)
  }
  if(j%2===0)for(let k of [-1,1]){
   let end=min(r.length,v+.237),s=.575*k,l=.506*k
   q.quad(pos(u,s,.048),pos(end,s,.048),pos(end,l,.048),pos(u,l,.048),dye(p.edge,1.28))
  }
 }
}
function lantern(q,x,z,h){
 q.cyl(x,0,z,.093,.073,h*.68,wood,6)
 q.cyl(x,h*.65,z,.14,.114,h*.25,0xffc94d,6)
 q.cyl(x,h*.9,z,.209,.035,h*.15,roofBase,6)
 q.lump(x,h*1.07,z,.04,.055,.04,gilt)
}
export function landscape(b){
 const p=palette(b.terrain),q=new Batch(45321+b.terrain*31)
 const distance=field(q,b,p)
 const lights=[]
 const nodes=b.routes.flatMap(r=>r.nodes.filter((_,i)=>i%4===0))
 const vacant=(x,z,r)=>!nodes.some(v=>hypot(v.x-x,v.z-z)<r+.615)&&!b.sites.some(v=>hypot(v.x-x,v.z-z)<r+.72)&&hypot(b.end.x-x,b.end.z-z)>1.45+r
 const trees=[]
 b.routes.forEach((r,j)=>{
  road(q,r,p,j*.005)
  if(j===0||b.terrain===1)gate(q,r.point(.45))
  for(let n=1.53;n<r.length-1.7;n+=3.87){
   let t=r.point(n),k=q.rand()>.5?1:-1
   const x=t.x+.864*k*cos(t.dir),z=t.z-.864*k*sin(t.dir)
   if(distance(x,z)>.98||!vacant(x,z,.104)||lights.some(l=>hypot(l.x-x,l.z-z)<2.47))continue
   lantern(q,x,z,.775);lights.push({x,y:.62,z})
  }
 })
 for(let site of b.sites)foundation(q,site.x,site.z)
 temple(q,b.end.x,b.end.z)
 for(let i=0;i<985;i++){
  const x=q.rand()*18.9-9.45,z=q.rand()*10.15-5.075,r=distance(x,z)
  const h=1.12+q.rand()*1.47
  if(trees.length<21&&r>.775&&r<.955&&vacant(x,z,.51)&&trees.every(v=>hypot(x-v[0],z-v[1])>1.47)&&!b.sites.some(v=>hypot(x-v.x,z-v.z-.78)<1.77||hypot(x-v.x+.75,z-v.z)<1.36)){
   trees.push([x,z]);pine(q,x,-.035,z,h*(z>2.9?.69:1.08),p,i%3===0)
  }
 }
 for(let i=0;i<1770;i++){
  let x=q.rand()*20-10,z=q.rand()*10.9-5.45
  if(distance(x,z)>.984||!vacant(x,z,.075))continue
  if(i%6===0){
   let size=.049+.189*q.rand()
   q.lump(x,.04,z,size,.71*size,size*.97,q.rand()>.6?stone:q.rand()>.33?p.deep:p.top,6,3,.366)
   if(i%12===0&&size>.089)q.foliage.push({top:[x,size*.61,z],size:size*1.43,type:i%36?0:3,shade:1.22})
  }else{
   const c=i%2?p.light:p.top
   for(let j=0;j<3;j++){
    let dx=x+q.rand()*.12,dz=z+q.rand()*.17
    q.tri([dx-.033,-.01,dz],[dx+q.rand()*.13,.065+q.rand()*.12,dz+.012],[dx+.067,-.01,dz],p.deep,c,p.deep)
   }
   if(i%7===0)for(let n=0;n<3;n++){
    q.lump(x+.14*q.rand(),.085+q.rand()*.096,z+.16*q.rand(),.037,.037,.044,i%3?p.petal:cream,4,2)
   }
  }
 }
 for(let i=0;i<42;i++){
  let a=TAU*(i+.53*q.rand())/42,x=(13+q.rand()*11)*cos(a),z=(9+q.rand()*8)*sin(a)
  if(abs(x)<11&&abs(z)<7||hypot(x/11,z/7)<1.19)continue
  const h=.2+3.2*q.rand(),size=.44+q.rand()*1.25
  q.lump(x,-1.12,z,size,h,size*.75,p.wall,12,5,.29)
  for(let k=0;k<6;k++){
   let u=k*2.39,dx=x+.73*size*sin(u),dz=z+.52*size*cos(u),v=.35+q.rand()*.53
   q.lump(dx,-1.12,dz,.42*size,h*v,.34*size,dye(p.wall,.79+q.rand()*.36),7,3,.35)
   q.foliage.push({top:[dx,h*v-1.02,dz],size:.35*size,type:k%2,shade:1.06})
  }
  q.lump(x,h*.91-1.05,z,.73*size,.2*h,.59*size,p.deep,7,3,.46)
  if(q.rand()<.38)pine(q,x,h-.91,z,1.5+q.rand(),p,false)
 }
 return {geometry:q.geometry(),lights,trees,foliage:q.foliage}
}


// Sea shades face +z. Crescent fins and split tails are separate solids so each
// creature can bank, flare its wings and undulate independently of the route.
const skin={
 fish:[0x203454,0x487fa9,0xf1c676],eel:[0x651b3b,0xe55e54,0xffc37e],
 ray:[0x274047,0x26ac97,0x6ce8ba],crab:[0x4c2835,0x963c3a,0xe79446],
 dragon:[0x1c183c,0x6843a9,0xffc47c]
}
function fins(q,coords,c){
 for(let i=2;i<coords.length;i++)q.tri(coords[0],coords[i-1],coords[i],c)
 for(let k=0;k<coords.length-1;k++)q.rod(coords[k],coords[k+1],.013,c,4,.005)
}
export function creature(kind){
 const [dark,body,trim]=skin[kind]
 const q=new Batch(),tail=new Batch(),flaps=[new Batch(),new Batch()]
 if(kind==='crab'){
  q.lump(0,0,0,.47,.33,.42,dark,9,4)
  q.lump(0,.09,0,.437,.28,.39,body,8,4)
  q.cyl(0,.326,0,.2,.108,.058,trim,6)
  q.lump(0,.394,0,.073,.04,.076,gilt,6)
  for(let side of [-1,1]){
   for(let j=0;j<3;j++){
    const z=j*.18-.18
    q.rod([side*.21,.13,z],[side*.46,.047,z*1.15],.083,trim,5,.023)
    q.rod([side*.29,-.05,z],[side*.47,.02,z*1.38],.074,body)
    q.rod([side*.47,.02,z*1.38],[side*.6,-.21,z*1.56],.055,dark,5,.012)
   }
   let claw=flaps[side>0?0:1]
   claw.rod([side*.32,0,.099],[side*.51,.021,.29],.085,body)
   claw.lump(side*.54,.06,.354,.115,.127,.139,body,6,3)
   claw.rod([side*.57,.069,.36],[side*.51,.046,.581],.108,trim,6,.015)
   claw.rod([side*.52,.068,.36],[side*.406,.071,.542],.069,trim,6,.01)
   q.lump(side*.135,.124,.321,.053,.061,.077,gilt)
  }
 }else if(kind==='dragon'){
  q.lump(0,0,.17,.334,.344,.442,dark,11,5)
  q.lump(0,.02,.436,.228,.157,.291,body,8,4)
  q.lump(0,-.081,.528,.237,.045,.204,trim)
  q.lump(0,.241,.363,.133,.135,.194,trim)
  for(let side of [-1,1]){
   const fin=flaps[side>0?0:1]
   fins(fin,[[side*.15,.12,.11],[side*.48,.06,.29],[side*.68,.13,-.22],[side*.483,.051,-.101],[side*.416,.022,-.391],[side*.193,.03,-.174]],body)
   fin.rod([side*.112,.116,.091],[side*.48,.06,.29],.032,trim)
   fin.rod([side*.48,.06,.29],[side*.68,.13,-.22],.023,trim,4,.008)
   q.rod([side*.157,.219,.13],[side*.246,.428,-.12],.092,trim,6,.047)
   q.rod([side*.246,.428,-.12],[side*.362,.487,-.36],.048,gilt,6,.006)
   q.rod([side*.246,.428,-.12],[side*.16,.52,-.27],.041,trim,6,.008)
   q.lump(side*.182,.134,.445,.073,.061,.064,0xff6140)
   q.rod([side*.105,.134,.513],[side*.298,.195,.324],.027,gilt)
   q.rod([side*.19,-.007,.611],[side*.371,-.02,.79],.014,gilt,4)
   q.rod([side*.371,-.02,.79],[side*.47,.07,.63],.012,gilt,4,.005)
  }
  for(let i=0;i<6;i++){
   const size=.246-i*.028
   tail.lump(0,-.03-i*.005,-.23*i,size*1.07,size,.235,body,7,4)
   tail.cyl(0,size*.66,-.23*i,size*.48,0,size*.84,trim,6)
  }
  for(let side of [-1,1])fins(tail,[[0,-.06,-1.03],[side*.265,.09,-1.486],[0,.038,-1.37]],gilt)
 }else{
  const w=kind==='ray'?.34:kind==='eel'?.146:.212,h=kind==='ray'?.12:kind==='eel'?.134:.183
  q.lump(0,.035,-.006,w,h,.428,dark,8,4)
  q.lump(0,.078,.045,w*.92,h,.326,body,8,4)
  for(let side of [-1,1]){
   const fin=flaps[side>0?0:1]
   if(kind==='ray'){
    fins(fin,[[0,0,.34],[side*.318,.04,.28],[side*.678,.108,-.09],[side*.33,.035,-.163],[0,-.035,-.41]],body)
    fin.rod([side*.31,.054,.279],[side*.672,.112,-.09],.028,trim,5,.013)
   }else{
    fins(fin,[[side*.03,.091,.1],[side*.325,.03,-.108],[side*.394,-.058,-.288],[side*.063,0,-.178]],trim)
    q.rod([0,h+.056,.09],[side*.09,h+.166,-.2],.068,trim,5,.004)
   }
   q.lump(side*w*.49,.118,.301,.054,.048,.052,gilt,5,3)
   q.rod([side*w*.84,.133,.189],[side*w*.64,.157,.283],.025,trim)
   fins(tail,[[0,.016,.01],[side*.157,.054,-.222],[side*.213,.077,-.37],[0,-.046,-.267]],body)
   tail.rod([0,.037,0],[side*.23,.08,-.37],.033,trim,4,.006)
  }
  if(kind==='ray')q.lump(0,.221,0,.09,.057,.105,gilt)
 }
 return [q,...flaps,tail].map(m=>m.verts.length?m.geometry():null)
}

