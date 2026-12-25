// 巨木之森. Heights, landing ledges, visual trunks and the field journal
// share the same metre coordinates. The waterfall starts on the north wall.
import {moor} from './old-flowers.js'
import {forestAir} from './old-air.js'
import {forestLife} from './old-wild.js'
import {waterGarden} from './old-water.js'
import {foliage} from './old-flora.js'
import * as T from 'three'
import {Batch} from './craft.js'
import {random,clamp,mix,TAU} from './atlas.js'
import {createSun} from './old-surface.js'
const {sin,cos,hypot,min,max,abs,pow,PI,atan2}=Math
function smooth(v){v=clamp(v);return v*v*(3-2*v)}
const track=z=>-2.2+2.75*sin(z*.168)-3*smooth((5-z)/8)+3.9*smooth((-z-10)/14)
const brook=z=>4.6+2.4*sin(z*.21)
function shore(x,z){return min(hypot((x-2)*.93,(z+9)*.89)-8.7,abs(x-brook(z))-2.57+max(0,-z-15))}
function floor(x,z){
 const s=shore(x,z)
 const profile=sin(x*.26+z*.093)*.24+sin(z*.47)*.14+.06*cos(1.3*x-.72*z)
 const waves=sin(z*.144+x*.087)+sin(1.4+x*.134-z*.062)
 const bank=.36+profile+smooth(s*.21)*(.98+2.42*smooth((hypot(x,z)-15)/29)*(1.16+.63*waves))
 return mix(-.205+.032*profile,bank,smooth((s+1.2)*.48))
}
// First level is under the arch, last platform just above cloud height.
const ledges=[
 [-3.2,10,4.4,3.4,'鹿角阶',0],[15.2,19,-1.3,3.9,'桫椤台',1],
 [-4,28,-9,3.6,'听瀑枝',2],[-14,41,-24,4.3,'松风台',2],
 [13,50,-24,4.6,'雾上泉',4],[23,64,6,3.8,'云巢',1],
 [-4,76,14,4.7,'榕须台',0],[-22,90,17,4.1,'青萝台',3],
 [-16,108,-4,4.6,'望月枝',0],[7,119,-16,4.5,'金羽台',1],
 [1,135,4,5.4,'天光顶',0]
]
const pads=ledges.map(([x,y,z,r,name])=>({x,y,z,r,name}))
const spot=(x,z,name,desc)=>({x,y:floor(x,z),z,name,desc})
const on=(i,name,desc)=>({...pads[i],name,desc})
const journal=()=>[
 spot(-3.1,9.4,'溪边的白鹿','小鹿正低头饮水。等一等，看它什么时候把耳朵转向林子深处。'),
 spot(2.6,-12,'双叠飞泉','水从两道岩唇跌落。越靠近水雾，岸边的苔衣就越厚。'),
 spot(-20,4,'卷叶新生','看大叶下蜷着的青色小问号。它会一截一截舒展开，成为新蕨叶。'),
 on(1,'藤上的灯','树枝挂着密密的花穗。林子入夜，花间的小小萤火就像会飞的种子。'),
 on(5,'枝头人家','细枝衔了一根又一根，才在风中搭好一个窝。窠里几枚青卵，等着亲鸟归来。'),
 on(10,'百米之上的风','在树顶听风。身边一片叶子落到小鹿脚边，要在半空打几次旋呢？')
]
const boxes=[{x:-19,z:11,y:floor(-19,11)+.34},{x:14,y:50,z:-24.5},{x:2.4,y:135,z:3.8}]
const giants=[
 [-10.8,2,5.3,146],[12,-10,5.4,129],[-15,-16,4.6,117],[-32,11,4.8,132],[22,-30,5.2,120],
 [16,19,4.6,115],[-15,27,4.2,108],[30,-2,5.2,136],[-38,-19,4,112],[4,-42,4,106],
 [34,27,4.8,116],[-31,36,5,108],[2,44,4.3,112],[-24,-43,4.6,101],[44,-23,3.8,134]
]
function treeLayout(){
 const rand=random(147)
 const trees=giants.map(([x,z,r,h])=>({x,z,r,h}))
 for(let i=0;i<102;i++){
  const d=34+rand()*75,a=i*2.4,x=d*sin(a),z=d*cos(a),r=1.46+rand()*2
  if(trees.some(t=>hypot(t.x-x,t.z-z)<t.r+r+6))continue
  trees.push({x,z,r,h:75+rand()*64})
 }
 return trees
}
function tendril(b,pts,radii,k,n=8,grain=false,phase=0){
 const last=pts.length-1
 let dist=0,seam
 for(let j=0;j<=last;j++){
  const [x,y,z]=pts[j],r=radii[j],a=pts[max(0,j-1)],d=pts[min(last,j+1)]
  const tangent=new T.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2]).normalize()
  if(!seam)seam=abs(tangent.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)
  const across=new T.Vector3().crossVectors(tangent,seam).normalize()
  seam=new T.Vector3().crossVectors(across,tangent).normalize()
  if(j)dist+=hypot(x-a[0],y-a[1],z-a[2])
  for(let i=0;i<=n;i++){
   const th=TAU*i/n
   const fissure=grain?.085*sin(7*th+phase+y*.11)+.04*sin(11*th-y*.37)+.043*sin(3*th+y*.21):0
   const w=cos(th)*r*(1+fissure),h=sin(th)*r*(1+fissure)
   const u=x+w*seam.x+h*across.x,v=y+w*seam.y+h*across.y,o=z+w*seam.z+h*across.z
   const color=typeof k==='function'?k(u,v,o,th,j):k
   const q=b.dot(u,v,o,color,i/n*max(1,Math.round(radii[0]*.84)),dist*.086,max(.33,.9+fissure*4))
   if(i&&j)b.ix.push(q-1,q-1-n-1,q,q,q-1-n-1,q-n-1)
  }
 }
}
function bough(b,points,r,k,n=7,steps=10){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 const pts=curve.getPoints(steps).map(p=>p.toArray())
 tendril(b,pts,pts.map((_,i)=>mix(r[0],r[1],i/steps)),k,n,n>10)
}
function cylinder(b,x,y,z,r,h,k,n=32){
 b.pole(x,y-h,z,h,r*.92,k,r,n)
}
function base({scene,trees,rng,mat,lite,trunks,solid,add,obstacles}){
 const g=new Batch(),n=lite?85:138
 for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
  const x=(j/n-.5)*150,z=(i/n-.5)*150,y=floor(x,z),s=shore(x,z)
  const u=abs(x-track(z)),m=smooth((u-1.04+rng()*.8)/1.6)
  const sunlight=1+.18*sin(x*.51-z*.33)+rng()*.24
  const t=new T.Color(0xb8915d).lerp(new T.Color(0x4e7739),m).lerp(new T.Color(0x579588),1-smooth(s*.5))
  const shade=trees.reduce((a,q)=>min(a,.16+.84*smooth((hypot(x-q.x,z-q.z)-q.r)*.23)),1)
  const p=g.dot(x,y-.04,z,t,x*.13,z*.13,sunlight*shade)
  if(i&&j)g.ix.push(p,p-n-1,p-1,p-1,p-n-1,p-n-2)
 }
 add(g,mat.earth)
 for(let [i,t] of trees.entries()){
  const {x,z,r,h}=t,near=i<giants.length,steps=near?(lite?19:31):9,pts=[],radius=[]
  const k=rng()<.5?0x896650:0x725549
  const bend=rng()*TAU
  for(let j=0;j<=steps;j++){
   const u=pow(j/steps,1.32),a=bend+u*4.5
   pts.push([x+sin(a)*u*r*.4,u*(h+1)-1,z+cos(a)*u*r*.4])
   radius.push(r*(.99+.36*pow(1-u,33)-.32*u-.61*pow(u,4)))
  }
  tendril(trunks,pts,radius,(x,y,z,a)=>y<3.5+2*sin(3*a+z*.6)?0x67743e:k,near?(lite?19:30):9,true,i)
  if(!near)continue
  obstacles.push({x,z,r:1.24*r,top:6.2})
  for(let j=0;j<(lite?5:8);j++){
   const a=j*TAU/(lite?5:8)+rng()*.48,f=(u,v,w)=>[x+r*u*sin(a+w),v,z+r*u*cos(a+w)]
   const shortening=i===0&&sin(a)>.36?.65:1
   const tip=f(1.38,0,.14)
   if(shortening===1&&i<9)obstacles.push({x:tip[0],z:tip[2],r:r*.34,top:r*.78})
   bough(trunks,[f(.7,r*2.6,0),f(.97,r*1.25,0),f(1.38,r*.60,.14),f(2.05*shortening,r*.095,.21),f(2.67*shortening,-1.9,.19)],[r*.35,.09],j%3?k:0x716a3e,lite?6:10,lite?5:9)
  }
 }
 for(const [x,y,z,r,,tree] of ledges){
  const t=trees[tree]
  obstacles.push({x,z,r:r*.92,bottom:y-1.55,top:y})
  bough(trunks,[[t.x,y-10,t.z],[mix(t.x,x,.35),y-5,mix(t.z,z,.35)],[x,y-1.8,z],[x,y-.4,z]],[2.3,1.32],0x865641,12)
  cylinder(solid,x,y,z,r,.5,0xa27445)
  solid.pole(x,y-2,z,1.53,r*.31,0x72503d,r*.93,28)
  for(const [s,c] of [[.98,0x7f502e],[.92,0xf5d27c],[.82,0x9c643e],[.45,0xe5ac63],[.21,0xd89b55]])solid.band(x,y+.011,z,s*r,.063,c)
 }
 const b=boxes[0]
 cylinder(solid,b.x,b.y,b.z,1.9,.98,0x7a875c,12)
 solid.band(b.x,b.y+.009,b.z,1.72,.062,0xdbb574,36)
 solid.band(b.x,b.y+.01,b.z,1.55,.03,0xdab876,36)
}
export function oldGrowth({scene,camera,renderer,night=0,lite=false,still=false}){
 const trees=treeLayout(),rng=random(8028)
 const obstacles=trees.filter(t=>hypot(t.x,t.z)<70).map(({x,z,r,h})=>({x,z,r:r*1.03,top:h*.86}))
 const sun=createSun(scene,camera,lite)
 const trunks=new Batch(),solid=new Batch()
 const add=(b,m)=>{if(b.pos.length)scene.add(b.mesh(m,false,false))}
 const ctx={scene,camera,trees,lite,still,mat:sun.mat,rng,trunks,solid,obstacles,add,pads,boxes,floor,bough,shore,track}
 base(ctx)
 foliage(ctx)
 waterGarden(ctx)
 moor(ctx)
 add(trunks,sun.mat.bark);add(solid,sun.mat.solid)
 const animals=forestLife(ctx),air=forestAir(ctx)
 function tick(t,dt,night,p){
  const now=still?0:t
  sun.tick(now,night);animals(now,p);air(now,night)
 }
 tick(0,0,night)
 return {floor,obstacles,pads,wonders:journal(),boxes,tick,dispose:sun.dispose}
}
