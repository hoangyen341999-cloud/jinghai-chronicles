import * as T from 'three'
import {TAU,clamp,mix} from './atlas.js'
const {sin,cos,abs,hypot,atan2,PI}=Math
const palette=new Map()
function dye(k){if(k?.isColor)return k;if(!palette.has(k))palette.set(k,new T.Color(k));return palette.get(k)}
export function boxBuffer(w=1,h=1,d=1){return new T.BoxGeometry(w,h,d)}
// Build indexed static meshes in compact batches. Local +Z is the ceremonial front.
export class Batch{
 constructor(){
  this.pos=[];this.col=[];this.uv=[];this.ix=[];this.C=1;this.S=0;this.x=0;this.y=0;this.z=0
 }
 pivot(x=0,y=0,z=0,r=0){this.C=cos(r);this.S=sin(r);this.x=x;this.y=y;this.z=z;return this}
 dot(x,y,z,k,u=0,v=0,lum=1){
  const a=dye(k)
  this.pos.push(this.x+this.C*x+this.S*z,this.y+y,this.z+this.C*z-this.S*x)
  this.col.push(a.r*lum,a.g*lum,a.b*lum);this.uv.push(u,v)
  return this.pos.length/3-1
 }
 tile(a,b,c,d,k,uv=[0,0,1,1],lum=1){
  const [u,v,U,V]=uv
  let i=this.dot(...a,k,u,v,lum)
  this.dot(...b,k,U,v,lum);this.dot(...c,k,U,V,lum);this.dot(...d,k,u,V,lum)
  this.ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 cub(x,y,z,w,h,d,k,angle=0){
  let co=cos(angle),si=sin(angle)
  let f=(a,b,c)=>[x+(a*w*co+c*d*si)*.5,y+b*h*.5,z+(c*d*co-a*w*si)*.5]
  let A=f(-1,-1,1),B=f(1,-1,1),C=f(1,1,1),D=f(-1,1,1),E=f(-1,-1,-1),F=f(1,-1,-1),G=f(1,1,-1),H=f(-1,1,-1)
  this.tile(A,B,C,D,k);this.tile(F,E,H,G,k);this.tile(D,C,G,H,k);this.tile(E,F,B,A,k)
  this.tile(B,F,G,C,k);this.tile(E,A,D,H,k)
 }
 rod(a,b,r,s,k,n=7,cap=true){
  let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=hypot(x,y,z)||1; x/=l;y/=l;z/=l
  let u=hypot(z,x)||1,tx=abs(y)>.999?1:z/u,tz=abs(y)>.999?0:-x/u
  let bx=y*tz,by=z*tx-x*tz,bz=-y*tx
  let base=this.pos.length/3
  for(let i=0;i<n;i++){
   let c=cos(i*TAU/n),d=sin(i*TAU/n)
   let X=tx*c+bx*d,Y=by*d,Z=tz*c+bz*d
   let j=base+i*2,h=base+((i+1)%n)*2
   this.dot(a[0]+r*X,a[1]+r*Y,a[2]+r*Z,k,i/n,0,.87)
   this.dot(b[0]+s*X,b[1]+s*Y,b[2]+s*Z,k,i/n,1)
   this.ix.push(j,h,h+1,j,h+1,j+1)
   if(cap&&i>0&&i<n-1)this.ix.push(base,h,j,base+1,j+1,h+1)
  }
 }
 pole(x,y,z,h,r,k,s=r,n=10){this.rod([x,y,z],[x,y+h,z],r,s,k,n)}
 ball(x,y,z,rx,ry,rz,k,n=10,m=6){
  let base=this.pos.length/3
  for(let j=0;j<=m;j++){
   let a=PI*j/m
   for(let i=0;i<n;i++){
    const t=i*TAU/n
    let p=this.dot(x+sin(a)*sin(t)*rx,y+cos(a)*ry,z+sin(a)*cos(t)*rz,k,i/n,j/m,.85+.15*cos(a))
    let q=i===n-1?p+1-n:p+1
    if(j>0)this.ix.push(p,q,q-n,p,q-n,p-n)
   }
  }
 }
 path(points,r,k,n=5){for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,r,k,n,false)}
 band(x,y,z,r,w,k,n=48){
  for(let i=0;i<n;i++){
   const f=(j,p)=>[x+p*sin(TAU*j/n),y,z+p*cos(TAU*j/n)]
   this.tile(f(i,r-w),f(i,r),f(i+1,r),f(i+1,r-w),k)
  }
 }
 mesh(mat,shadow=true,receive=true){
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.ix);g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mat||new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.castShadow=shadow;mesh.receiveShadow=receive
  return mesh
 }
}
export const ink=0x203943,gold=0xeab66b,ruby=0xa43821,shade=0x652c27,stone=0xa8a49a,cream=0xffeed1
export function lantern(b,x,y,z,s=1){
 b.pole(x,y-.43*s,z,.86*s,.039*s,ink,.035*s,6)
 if(s<1)b.ball(x,y,z,.26*s,.32*s,.26*s,0xe44a20,10,5)
 else {
  // A folded silk surface. Each narrow strip shares the ribs of a bamboo frame.
  const rings=[[-.271,.163],[-.23,.204],[-.106,.256],[.011,.266],[.106,.256],[.23,.204],[.274,.163]]
  const at=(u,j)=>[x+s*rings[j][1]*sin(u),y+s*rings[j][0],z+s*rings[j][1]*cos(u)]
  for(let i=0;i<16;i++){
   const a=TAU*i/16
   for(let j=1;j<rings.length;j++){
    const edge=a+.028,end=a+TAU/16
    b.tile(at(a,j-1),at(edge,j-1),at(edge,j),at(a,j),i%4?0xb43415:0xf9ac52)
    b.tile(at(edge,j-1),at(end,j-1),at(end,j),at(edge,j),0xe44a20,undefined,1-.07*(i%2))
   }
  }
  for(let h of [-.28,.25])b.pole(x,y+h*s,z,.04*s,.18*s,shade,.18*s,16)
  b.pole(x,y-.405*s,z,.04*s,.055*s,gold,.062*s,8)
  for(let i of [-1,1])b.rod([x,y-.41*s,z],[x+s*.081*i,y-.618*s,z],s*.014,s*.018,0xfe8221,4)
 }
 b.pole(x,y-.3*s,z,.59*s,.15*s,0xffaa4b,.15*s,10)
 for(let i of [-1,1])b.pole(x,y+i*.29*s,z,.053*s,.185*s,gold,.185*s)
 b.pole(x,y-.63*s,z,.29*s,.052*s,0xd63921,.036*s,5)
}
export function lampPost(b,x,y,z,h=1.36,s=1){
 b.cub(x,y+.09,z,.58*s,.19,.58*s,stone)
 b.pole(x,y,z,h*.66,.165*s,0x808681,.117*s,6)
 b.pole(x,y+h*.64,z,h*.09,.35*s,ink,.29*s,8)
 b.pole(x,y+h*.73,z,.32*s,.21*s,0xffce76,.21*s,8)
 b.pole(x,y+h*.73+.32*s,z,.26*s,.42*s,ink,.08*s,8)
 b.ball(x,y+h*.73+.59*s,z,.072*s,.13*s,.072*s,gold,6,4)
}
// Four continuously curved tile fields with swept eaves, rafters and gilded hip ribs.
export function roof(b,y,w,d,rise,tile=0x216872,k=1){
 const top=Math.max(w-d,.025)
 function v(a,u,t,g=0){
  let x,z
  const m=(1-t)
  const v=u*2-1
  if(a===0||a===2){x=v*(w*m+top*t);z=d*m;if(a===2){x=-x;z=-z}}
  else {x=w*m+top*t;z=-v*d*m;if(a===3){x=-x;z=-z}}
  return [x,y+rise*(.16*t+.84*t*t+.31*Math.pow(abs(v),4)*m*m)+g,z]
 }
 for(let a=0;a<4;a++){
  let m=Math.max(7,Math.round((a%2?d:w)*(k>=.8?6:3)*k))
  for(let i=0;i<m;i++){
   let l=i/m,h=(i+1)/m
   for(let j=0;j<5;j++)b.tile(v(a,l,j/5),v(a,h,j/5),v(a,h,(j+1)/5),v(a,l,(j+1)/5),tile,undefined,(i%3===0?1.09:1)*(.68+j*.079))
   b.tile(v(a,l,0,-.14),v(a,h,0,-.14),v(a,h,0),v(a,l,0),ink)
   b.rod(v(a,l,0,-.11),v(a,h,0,-.11),.03,.03,gold,4,false)
   if(k>=.8){
    // Overlapping glazed tile courses and low relief on the turned eaves.
    for(let j=1;j<5;j++){
     const t=j/5
     b.tile(v(a,l,t-.017,.006),v(a,h,t-.017,.006),v(a,h,t,.013),v(a,l,t,.013),0x41676a,undefined,.86)
    }
    const pos=v(a,(l+h)/2,0,-.046)
    b.rod([pos[0]*.991,pos[1],pos[2]*.991],[pos[0]*1.012,pos[1],pos[2]*1.012],.046,.054,0x416c6b,8)
    b.ball(pos[0]*1.014,pos[1],pos[2]*1.014,.022,.024,.022,gold,6,4)
   }
   if(k>=.7&&i%2===0){
    b.path([0,.25,.52,.77,1].map(t=>v(a,l,t,.014)),.027,0x509097,4)
    b.ball(...v(a,l,0),.055,.05,.06,gold,5,3)
   }
  }
  let pts=[0,.21,.4,.6,.8,1].map(t=>v(a,0,t,.079))
  b.path(pts,.089,gold,7)
  let p=pts[0],q=[p[0]*1.055,p[1]+.18,p[2]*1.055],r=[p[0]*1.06,p[1]+.52,p[2]*1.06]
  b.rod(p,q,.13,.104,ink);b.rod(q,r,.107,.009,gold)
  b.pole(p[0],p[1]-.46,p[2],.36,.016,gold)
  b.pole(p[0],p[1]-.57,p[2],.14,.092,gold,.04,6)
 }
 b.rod([-top-.18,y+rise,0],[top+.18,y+rise,0],.16,.16,ink,8)
 if(top>.1)for(let i of [-1,1]){
  b.rod([top*i,y+rise,0],[(top+.42)*i,y+rise+.25,0],.17,.055,gold)
  b.ball(i*top,y+rise+.17,0,.12,.21,.13,gold,8,4)
 }
}
export function rail(b,x1,z1,x2,z2,y,h=.92){
 let n=Math.max(1,Math.round(hypot(x2-x1,z2-z1)/1.6))
 for(let i=0;i<=n;i++){
  let x=mix(x1,x2,i/n),z=mix(z1,z2,i/n)
  b.pole(x,y,z,h,.069,ruby,.069,6)
  b.ball(x,y+h,z,.082,.095,.082,gold,6,3)
  if(i<n){
   let u=mix(x1,x2,(i+.5)/n),v=mix(z1,z2,(i+.5)/n)
   b.pole(u,y+.15,v,h-.32,.043,shade,.043,4)
  }
 }
 for(let H of [h*.22,h*.83])b.rod([x1,y+H,z1],[x2,y+H,z2],.057,.057,ruby,6)
}
export function pavilion(b,y,w,d,h,closed=false,tile,detail=1){
 b.cub(0,y+.06,0,w*2+.75,.14,d*2+.75,stone)
 b.cub(0,y+.17,0,w*2+.45,.12,d*2+.45,cream)
 const cols=[-w,w]
 if(w>2.15)cols.splice(1,0,-w*.38,w*.38)
 for(let z of [-d,d]){
  for(let x of cols){
   b.pole(x,y+.2,z,h,.125,ruby,.105,9)
   b.pole(x,y+.24,z,.28,.176,ink,.15,8)
   for(let dy of [.48,h-.23,h-.13])b.pole(x,y+dy,z,.065,.152,gold,.151,7)
   b.cub(x,y+h-.08,z,.56,.18,.43,0x28656d)
   b.cub(x,y+h+.08,z,.74,.15,.64,shade)
   if(x===-w||x===w){
    b.rod([x,y+h-.61,z],[x*.73,y+h+.06,z],.08,.06,gold,5)
    if(detail>.62)lantern(b,x*.8,y+h-.58,z*1.13,.87)
   }
  }
  b.cub(0,y+h+.13,z,w*2+.5,.31,.27,ruby);b.cub(0,y+h+.23,z,w*2+.7,.065,.32,gold)
  if(closed){
   b.cub(0,y+h*.5,z*.91,2*w,.96*h,.13,0x5c3329)
   for(let i=-2;i<=2;i++){
    let x=i*w*.35,t=z*.94
    b.cub(x,y+h*.58,t,w*.27,h*.46,.084,0xf9c287)
    for(let s of [-1,0,1]){
     b.cub(x+w*s*.07,y+h*.58,t*1.015,.024,h*.46,.05,shade)
     b.cub(x,y+h*(.58+s*.116),t*1.02,w*.28,.04,.06,shade)
    }
   }
  }else if(z<0)rail(b,-w,z,w,z,y+.22)
 }
 for(let x of [-w,w]){
  b.cub(x,y+h+.12,0,.24,.33,d*2+.5,shade)
  if(closed)b.cub(x*.91,y+h*.52,0,.12,h,1.83*d,0xe1b884)
  else rail(b,x,-d,x,d,y+.22)
 }
 roof(b,y+h+.48,w+.93,d+.93,h*.47,tile,detail)
}
export function tower(b,n=4,scale=1){
 let y=0,w=3.5*scale
 b.pole(0,-.63,0,.68,w*1.65,stone,w*1.55,8)
 for(let i=0;i<n;i++){
  let h=(i?2.05:3.2)*scale
  pavilion(b,y,w,w,h,true,i%2?0x356c73:0x285c6a,i===0?.85:.42)
  y+=h+.48+h*.3;w*=.889
 }
 b.pole(0,y+.22,0,2.1,.21,ink,.04)
 for(let j=0;j<6;j++)b.pole(0,y+.35+j*.32,0,.28,.53-j*.073,gold,.13-j*.015)
 b.ball(0,y+2.29,0,.18,.28,.18,gold)
}
export function gate(b,w=2.3){
 for(let sign of [-1,1]){
  let x=w*sign
  for(let a of [x,x*1.82]){
   let h=a===x?5.56:4.04
   b.pole(a,-.42,0,h+.46,.223,ruby,.191,12)
   b.cub(a,.28,0,.63,.64,.63,0x858784)
   b.cub(a,.06,0,.85,.14,.85,0x5b6866)
   b.cub(a,.147,0,.76,.073,.76,stone)
   b.cub(a,.48,0,.665,.03,.665,0xc6ad87)
   b.cub(a,.585,0,.79,.125,.79,stone)
   b.pole(a,.64,0,.136,.34,0x5b6866,.252,8)
   b.pole(a,.748,0,.05,.255,gold,.252,8)
   b.cub(a,h-.94,0,.74,.106,.59,0x164e58)
   b.cub(a,h-.84,0,.57,.086,.63,gold)
   b.cub(a,h-.73,0,.85,.163,.66,ruby)
   b.pole(a,h-1.35,0,.17,.241,ink,.255,12)
   b.pole(a,h-1.41,0,.049,.245,gold,.245,12)
   for(let y of [.93,1.09,h-.24,h-1.2])b.pole(a,y,0,.09,.24,gold,.24,10)
  }
  b.rod([x,3.5,0],[x*.56,4.53,0],.1,.1,0x933325,8)
  b.cub(x*1.51,3.55,0,w*1.02,.23,.26,shade)
  const frieze=x*1.46
  b.cub(frieze,3.67,0,w*.91,.25,.34,0x1a555a)
  for(let y of [3.512,3.817])b.cub(frieze,y,0,w*.94,.045,.4,gold)
  for(let i=-2;i<=2;i++){
   const u=frieze+i*w*.123
   b.path([[u-.13,3.665,.18],[u,3.77,.18],[u+.13,3.665,.18],[u,3.56,.18],[u-.13,3.665,.18]],.015,gold,4)
  }
  for(let a of [1.15,1.79]){
   b.rod([a*x,3.48,0],[(a+(a>1.42?-.21:.21))*x,3.79,0],.069,.066,0xd9964f)
  }
  b.pole(x*.7,3.94,.13,.49,.018,0x6c4829,.014,5)
  b.pole(x*1.5,3.32,.13,.21,.018,0x6c4829,.014,5)
  lantern(b,x*.7,3.51,.13,1.24);lantern(b,x*1.5,2.81,.13,1.42)
 }
 b.cub(0,4.52,0,w*2.5,.31,.36,shade)
 b.cub(0,4.415,0,w*2.48,.032,.4,gold)
 b.cub(0,4.604,0,w*2.48,.023,.4,0xd9a766)
 for(let i of [-1,1]){
  b.cub(i*w*.69,4.82,0,w*.61,.39,.25,0x205759)
  for(let n=0;n<5;n++){
   let x=i*w*(.43+n*.127)
   b.path([[x-.15,4.823,.137],[x,4.968,.137],[x+.15,4.823,.137],[x,4.679,.137],[x-.15,4.823,.137]],.019,gold,4)
   b.ball(x,4.823,.138,.036,.037,.026,gold,6,3)
  }
 }
 b.cub(0,5.22,0,w*2.4,.46,.41,ruby)
 b.cub(0,5.07,0,w*2.48,.07,.46,gold)
 b.cub(0,4.88,.21,2.02,.77,.07,gold)
 b.cub(0,4.88,.27,1.92,.67,.07,ink)
 roof(b,5.57,w+1.26,1.41,1.3,0x234c5d)
}
export function bridgeArch(b,fn){
 const n=52
 for(let i=0;i<=n;i++){
  const z=5+i*20/n,y=fn(z)
  b.cub(0,y-.115,z,4.56,.24,20/n-.012,i%3?0x986344:0xac7651)
  if(i===n)break
  let z1=z+20/n,j=fn(z1)
  for(let x of [-2.13,2.13]){
   for(let dy of [-.38,.32,.91])b.rod([x,y+dy,z],[x,j+dy,z1],dy<0?.24:.075,dy<0?.24:.075,dy<0?shade:ruby,7,false)
   b.rod([x,y+.97,z],[x,j+.97,z1],.029,.029,gold,4,false)
   if(i%4===0){
    b.pole(x,y-.49,z,1.63,.088,ruby,.088,8);b.ball(x,y+1.15,z,.121,.153,.121,gold,7,4)
   }else b.pole(x,y+.2,z,.7,.039,ruby,.039,4)
   if((i-2)%12===0)b.pole(x,-1,z,y+1,.25,shade,.225,9)
  }
 }
}
export function decal(label,w,h,opts={}){
 const canvas=document.createElement('canvas');canvas.width=opts.w||768;canvas.height=opts.h||240
 const ctx=canvas.getContext('2d')
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle=opts.color||'#fff2b2'
 ctx.font=(opts.font||'700 147px "Kaiti SC","Songti SC",serif')
 ctx.fillText(label,canvas.width*.5,canvas.height*.51,canvas.width*.94)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}))
}
export function disposeTree(root){
 let mats=new Set(),geos=new Set(),maps=new Set()
 root.traverse(o=>{
  if(o.geometry)geos.add(o.geometry)
  if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))mats.add(m)
 })
 for(let m of mats){
  if(m.map)maps.add(m.map)
  m.dispose()
 }
 for(let g of geos)g.dispose()
 for(let t of maps)t.dispose()
}
