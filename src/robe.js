import * as T from 'three'
import {clamp,mix,random,TAU} from './atlas.js'
import {Batch,disposeTree} from './craft.js'

const {sin,cos,abs,max,min,PI,pow}=Math
export const styles=Object.freeze({sail:'游侠',han:'汉服',tang:'唐袍',rose:'襦裙'})
export const styleOf=s=>typeof s==='string'&&Object.hasOwn(styles,s)?s:'sail'

// The blouse, sleeve, cuff and long panels share one atlas. Each recipe
// changes both the weave and silhouette. Colours are in embroidery order.
const bolts={
 sail:['#1d4b59','#172b45','#1f6b73','#b7773f','#ffdf97','#fff0c8'],
 han:['#fff3d8','#175b62','#72bdb2','#265269','#f5d08a','#fffbe8'],
 tang:['#853137','#2c233e','#b34b37','#58172a','#f6c05c','#fff0be'],
 rose:['#ffe2bd','#a63833','#f07057','#663044','#ffe6a3','#fff5ce']
}
function loom(id){
 const [base,edge,mid,shade,gold,silk]=bolts[id]
 const han=id==='han',rose=id==='rose',tang=id==='tang'
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
 const g=canvas.getContext('2d'),rng=random(742),pattern=rose?'#a64121':han?'#1b8b8a':gold
 const path=(line,c,w=1)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(line))}
 const oval=(x,y,w,h,col,a=0)=>{g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fillStyle=col;g.fill()}
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const radial=(x,y,r,k,fn)=>{
  g.save();g.translate(x,y);g.scale(r,r)
  for(let i=0;i<k;i++){fn(i);g.rotate(TAU/k)}
  g.restore()
 }
 function flower(x,y,r,tint=gold){
  radial(x,y,r,8,()=>{
   oval(0,-.67,.115,.23,tint)
   oval(.23,-.57,.047,.131,tint,.381)
   oval(0,-.46,.069,.247,edge)
   oval(0,-.987,.039,.039,tint)
  })
  oval(x,y,r*.27,r*.27,tint)
  oval(x,y,r*.171,r*.171,shade)
  oval(x,y,r*.085,r*.085,gold)
 }
 function cloud(x,y,r,col){
  g.save();g.translate(x,y);g.scale(r,r)
  path('M-38 4 Q-16 3 -13 -10 C-8 -29 17 -22 9 -5 Q1 2 -2 -8 Q-2 -12 2 -11 M9 -6 C24 -18 25 5 48 -5 Q23 1 11 -1 C-3 -4 -8 14 -38 4',col,1.6)
  path('M-27 11 C-9 17 1 -6 26 4 Q13 4 8 8 C-7 15 -9 14 -27 11',col,1.4)
  g.restore()
 }
 function hem(x,y,w,h){
  rect(x,y,w,h,edge)
  for(const k of [0,.092,.911,.977])rect(x,y+h*k,w,1.5,gold)
  for(let i=0;i<12;i++){
   const X=x+(i+.5)*w/12
   flower(X,y+h*.49,h*.339,gold)
   cloud(X+w/24,y+h*.54,w*.00068,gold)
  }
 }
 function weave(x,y,w,h,base,to,opacity=.3){
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  const l=g.createLinearGradient(0,y,0,y+h)
  l.addColorStop(0,base);l.addColorStop(.34,base);l.addColorStop(1,to)
  rect(x,y,w,h,l)
  g.globalAlpha=opacity
  for(let j=0;j<8;j++)for(let i=0;i<9;i++){
   const U=x+(i+(j%2?.2:.7))*w/8,V=y+(j+.32)*h/7
   if(tang||rose)flower(U,V,w*.034,pattern);else cloud(U,V,w*.00105,pattern)
  }
  g.restore()
 }
 g.lineCap='round';g.lineJoin='round'
 weave(0,0,512,512,base,tang?shade:mid,han?.18:.35)
 weave(512,0,512,512,base,mid,han?.19:.36)
 if(tang){
  g.fillStyle=edge;g.beginPath();g.ellipse(256,0,102,112,0,0,TAU);g.fill()
  for(const [r,h,c,w] of [[101,117,gold,4],[93,107,silk,3],[85,96,mid,5],[73,81,gold,3]]){
   g.beginPath();g.ellipse(256,0,r,h,0,0,TAU);g.strokeStyle=c;g.lineWidth=w;g.stroke()
  }
  path('M302 106 Q343 140 346 281 L345 418',shade,6)
  path('M302 106 Q343 140 346 281 L345 418',gold,2)
  for(let i=0;i<6;i++){const X=327+16*sin(i*.53);oval(X,132+37*i,4,6,gold)}
  flower(256,213,48)
 }else if(rose){
  g.save();g.translate(256,0)
  for(const d of [-1,1]){
   g.save();g.scale(d,1)
   path('M100 -12 Q53 94 71 361',edge,29);path('M100 -12 Q53 94 71 361',gold,25);path('M100 -12 Q53 94 71 361',mid,21)
   g.restore()
  }
  g.restore()
  rect(0,168,512,344,edge)
  for(let i=0;i<19;i++){
   rect(27*i,211,11,307,mid)
   rect(27*i+13,211,2,307,gold)
  }
  hem(0,168,512,45)
 }else{
  for(const line of ['M178 -10 Q216 70 266 154','M333 -10 Q276 168 150 392']){
   path(line,shade,54);path(line,gold,50);path(line,edge,46);path(line,mid,27);path(line,silk,18)
  }
  if(han){
   g.save();g.translate(262,252);g.rotate(-.28)
   path('M-9 99 C-2 67 13 44 1 14 Q-3 1 13 -10 M6 69 L55 28 M3 55 L-28 17',edge,1.7)
   for(let i=0;i<4;i++){
    const x=8+i*11,y=62-i*10
    oval(x,y-7,2,11,edge,.22);oval(x+7,y,2.3,10,edge,1.21)
   }
   for(let i=0;i<3;i++)oval(-11-i*7,30-i*7,2.1,13,edge,-1.38)
   g.restore()
  }
 }
 for(const y of [239,463])hem(512,y,512,y===239?22:47)
 weave(0,512,1024,512,rose?edge:base,han?'#65aead':tang?'#b24c2a':rose?'#ee8462':shade,han?.18:.28)
 if(rose)for(let i=0;i<32;i++){
  rect(i*32,512,13,470,'#ffdeb75c');rect(i*32,512,1,470,gold)
  if(i%2)flower(i*32+8,888,23,gold)
 }
 if(han||id==='sail'){
  const seam='M654 503 Q622 739 513 1024'
  path(seam,shade,50);path(seam,gold,46);path(seam,edge,41);path(seam,mid,20);path(seam,silk,7)
 }
 if(han){
  // Gilt mountain hem, hand-drawn against the falling warp
  for(let j=0;j<3;j++){
   g.beginPath()
   for(let i=0;i<=1024;i++){
    const k=i*TAU/1024,v=909+18*j+cos(k*6)*25+sin(k*11)*8+sin(k*18+j)*7+rng()*1.75
    g.lineTo(i,v)
   }
   g.lineTo(1024,996);g.lineTo(0,996);g.closePath()
   g.fillStyle=['#95e0d6','#3c888b','#28535a'][j];g.fill();g.strokeStyle=gold;g.lineWidth=1;g.stroke()
  }
  for(let i=0;i<10;i++)cloud(100*i,825+sin(i*3)*18,1.3,gold)
 }
 if(tang)for(let i=0;i<8;i++){
  const X=(i+.5)*128
  radial(X,889,49,24,()=>oval(0,-1,.041,.041,gold))
  flower(X,889,42)
 }
 hem(0,967,1024,54)
 for(let i=0;i<1024;i+=2){rect(i,0,1,1024,'#fffbe510');rect(0,i,1024,1,'#5020000d')}
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function tailor(b,rows,uv,x=0,z=0,n=36){
 const [U,V,A,B]=uv
 for(let j=0;j<rows.length;j++){
  const [y,w,d,q=0,twist=.02,brightness=1,shift=0]=rows[j]
  for(let i=0;i<=n;i++){
   const t=i/n,a=t*TAU-PI,fold=sin(a*11+.47*j)+.68*sin(a*6-.21*j)+.44*cos(a*17-.49*j)
   const l=1+twist*fold
   const k=b.dot(x+shift+w*sin(a)*l,y,z+q-d*cos(a)*l,0xffffff,(U+(A-U)*t)/1024,1-(V+(B-V)*j/(rows.length-1))/1024,brightness*(1+.066*fold))
   if(j&&i)b.ix.push(k-n-2,k,k-1,k-n-2,k-n-1,k)
  }
 }
}
function sculpt(id){
 const b=new Batch(),rose=id==='rose',han=id==='han'
 const chest=rose?.15:.158
 tailor(b,[
  [.496,.052,.056,0,.004,.58],[.477,.066,.064,-.003,.004,.93],
  [.443,.099,.077,-.007,.016,1],[.414,.144,.092,-.005,.012,1.04],
  [.383,.174,.102,0,.022,1.01],[.35,.177,.102,-.008,.012,.99],
  [.299,.167,rose?.122:.108,rose?-.013:-.005,.015,1.06],[.247,chest,rose?.125:.107,rose?-.014:-.006,.013,1.0],
  [.209,chest-.003,.106,-.001,.024,.92],[.135,.138,.099,.002,.024,.97],
  [.108,.134,.09,0,.018,1.07],[.087,.141,.104,-.003,.023,1],[.075,.139,.099,-.001,.026,.89],
  [.052,.139,.103,-.003,.031,.84],[.036,.138,.101,0,.012,.91],[.028,.132,.099,0,.014,.91],
  [.012,.129,.09],[.003,.117,.08]
 ],[2,2,509,509],0,0,50)

 return b
}
function sleeves(id,d,top){
 const b=new Batch(),full=id==='han'||id==='rose',n=full?32:24
 if(top){
  tailor(b,[
   [.072,.005,.006,0,0,.98,-.018*d],[.053,.057,.066,.006,.017,1.04,-.014*d],
   [.018,.073,.078,.003,.018,1,-.006*d],[-.043,.072,.079,.003,.03,1],
   [-.106,.066,.077,.008,.027,1],[-.136,.064,.072,.005,.02,.85],
   [-.161,.069,.077,.004,.03,1],[-.172,.068,.076,.005,.02,.81],
   [-.217,.063,.075,.006,.03,1.01],[-.263,.057,.068,.004,.02,.92],[-.293,.052,.056,.002,.02,.73],[-.308,.024,.036]
  ],[514,1,1021,255],0,0,n)
 }else{
  const flare=full?id==='han'?.235:.181:.064
  tailor(b,[
   [.043,.019,.032,.005,.01,.72],[.027,.055,.062,.008,.021,.91],
   [.008,.061,.077,.006,.017,1],[-.019,.062,.075,.006,.03,.88],
   [-.044,.067,.072,.008,.03,1.06],[-.067,.061,.063,.007,.023,.81],
   [-.093,.062,.071,.008,.02,1],[-.12,.058,.068,.005,.022,.96],
   [-.145,.055,full?.09:.055,full?.026:0,.02,.91],
   [-.198,full?.064:.052,full?flare*.73:.054,full?flare*.47:0,.05,.97],
   [-.222,full?.079:.05,flare,full?flare*.69:0,.035,.98],
   [-.229,full?.08:.048,flare*1.04,full?flare*.7:0,.027,.91],
   [-.235,full?.068:.045,flare,full?flare*.7:0,.025,.79],
   [-.207,.029,.03,0,.018,.33]
  ],[514,261,1021,509],0,0,n)
 }
 return b
}

// Gold-edged sash, pierced clasp and knotted pendant. They share a
// pivot at the hips, so bending to greet someone cannot separate them.
function belt(id){
 const b=new Batch(),tang=id==='tang',rose=id==='rose'
 const metal=0xe4b450,light=0xffedaf,leather=0x60311e,jade=0x64c0b2
 const silk=tang?0x2b2631:rose?0x9d3935:id==='han'?0x1d505a:0x512b1e
 function band(h,H,width,depth,tint){
  const at=(i,t)=>{const a=i*TAU/46;return [sin(a)*width,h+t*H+.006*sin(2*a),-cos(a)*depth]}
  for(let i=0;i<46;i++)b.tile(at(i,0),at(i,1),at(i+1,1),at(i+1,0),tint)
 }
 band(-.034,.093,.164,.132,silk)
 for(const h of [-.035,.055])band(h,.009,.167,.135,metal)
 for(const h of [-.021,.044])band(h,.0018,.166,.133,light)
 for(let i=1;i<16;i++){
  const a=i*TAU/16,w=tang?.023:.009
  b.cub(.166*sin(a),.005+.006*sin(2*a),-.133*cos(a),w*2,tang?.031:.012,.005,metal,-a)
  if(tang)b.cub(.169*sin(a),.005+.006*sin(2*a),-.136*cos(a),.033,.022,.004,leather,-a)
 }
 b.ball(0,.006,-.139,.044,.037,.009,metal,17,8)
 b.ball(0,.006,-.143,.038,.033,.008,leather,17,8)
 b.ball(0,.006,-.146,.029,.026,.008,light,17,8)
 b.ball(0,.006,-.150,.022,.022,.008,jade,17,8)
 b.ball(0,.006,-.153,.019,.016,.006,0x227c77,12,6)
 b.ball(.006,.012,-.159,.007,.004,.002,0xbffff7,8,4)
 for(let i=0;i<16;i++){
  const a=i*TAU/16
  b.ball(.035*sin(a),.006+.028*cos(a),-.150,.0028,.0028,.002,metal,6,4)
 }
 for(const d of [-1,1]){
  const h=rose?.159:.079
  for(let j=1;j<13;j++){
   const p=(i,u=i/12)=>[d*(.025+.092*u),-.019-h*sin(u*PI),-.14-.013*sin(u*PI)]
   b.rod(p(j-1),p(j),.0017,.0017,metal,4)
   if(j%2===0)b.ball(...p(j),.0038,.0039,.0038,light,5,4)
  }
  b.ball(.071*d,-.02-h,-.168,.008,.01,.005,metal)
  b.ball(.071*d,-.037-h,-.168,.009,.015,.005,jade)
 }
 return b
}

function skirt(parent,material,id){
 const dim={sail:[.245,.228,.164],tang:[.527,.266,.207],han:[.724,.327,.253],rose:[.789,.378,.312]}[id]
 const [length,width,depth]=dim,N=60,H=15
 const b=new Batch()
 for(let j=0;j<=H;j++)for(let i=0;i<=N;i++){
  const t=i/N,v=j/H,a=t*TAU-PI,f=cos(20*a+.23*sin(4*a))+.4*sin(33*a+.36*j)
  const k=b.dot(0,0,0,0xffffff,.001+.998*t,.499-v*.497,.94+(.022+.113*v)*f)
  if(j&&i)b.ix.push(k-N-2,k,k-1,k-N-2,k-N-1,k)
 }
 const panel=b.mesh(material);panel.frustumCulled=false;parent.add(panel)
 const geo=panel.geometry,attr=geo.attributes.position
 const points=Array.from({length:N+1},(_,i)=>{
  const a=TAU*i/N-PI
  return {S:sin(a),C:cos(a),a,plait:cos(20*a+.23*sin(4*a))}
 })
 
 const leg=()=>({hip:new T.Vector3(),knee:new T.Vector3(),ankle:new T.Vector3()})
 const limbs=[leg(),leg()],q=new T.Quaternion(),w=new T.Quaternion()
 function follow(limb,k){
  const {thigh,knee,shoe}=limb
  const {hip,ankle,knee:mid}=limbs[k]
  hip.copy(thigh.position).sub(parent.position).applyQuaternion(q)
  mid.copy(knee.position).applyQuaternion(w.multiplyQuaternions(q,thigh.quaternion)).add(hip)
  ankle.copy(shoe.position).applyQuaternion(w.multiply(knee.quaternion)).add(mid)
 }
 function project(p,y){
  const {hip,knee,ankle}=p
  const [A,B]=y>=knee.y?[hip,knee]:[knee,ankle]
  return mix(A.z,B.z,clamp((A.y-y)/max(.001,A.y-B.y)))
 }
 function step(t,arms,speed,flight,active,rest,asleep,battle,body){
  for(const {pants} of arms)pants.visible=active||rest||asleep||battle||id==='sail'
  q.copy(parent.quaternion).invert()
  follow(arms[0],0);follow(arms[1],1)
  const tuck=active||battle
  const L=rest?.192:tuck?.15:asleep?length*.985:(panel.userData.lapLength||length)
  const running=clamp(speed)*!rest*!tuck
  const free=!rest&&!tuck
  for(let j=0;j<=H;j++){
   const v=j/H,u=pow(v,1.32),y=.029-L*v
   const f=project(limbs[0],y),g=project(limbs[1],y)
   const swing=free?clamp(v*6):0,skew=(f-g)*.44*swing
   const center=free?(f+g)*.5*swing:0
   const widen=free?abs(f-g)*.37*swing:0
   const W=(.139+.054*clamp((-y-.012)*8)+(free?(asleep?.096:(panel.userData.lapWidth||width)-.191):rest?.242:.03)*u)*(body?mix(1,body.hip/body.width,clamp(-y*6)):1)
   const D=.103+.033*clamp((-y-.012)*8)+(free?(asleep?.018:(panel.userData.lapDepth||depth)-.137):rest?.197:.027)*u+widen
   const flow=free?(.02*sin(t*2.57-4*v)+.018*sin(t*3.6-5*v))*u+(.067*running+.215*flight)*u:0
   for(let i=0;i<=N;i++){
    const {S,C,a,plait}=points[i]
    const pleat=1+(.012+.045*v)*(plait+.42*cos(33*a+.36*j))
    const flutter=free?u*(.012*sin(3*a+3.2*t)+.01*sin(5*a-t)+.006*plait):0
    const centerZ=rest?-.134*v:asleep?min(-.004,center-.018*v):center
    const x=S*W*pleat+flutter*.86
    let z=centerZ-C*D*pleat+flow-skew*S*.81+flutter
    if(asleep)z=min(.108+.022*abs(S),z)
    const lift=free?u*(.018*running+.095*flight+.009*sin(7*a-t*3)):0
    attr.setXYZ(j*(N+1)+i,x,y+lift+flutter*.69,z)
   }
  }
  attr.needsUpdate=true;geo.computeVertexNormals()
 }
 return {panel,step}
}

// Keep a single live outfit per actor. Changing styles rebuilds just the
// panels attached to the shared rig. No textures are allocated per frame.
export function dressmaker(torso,hip,arms){
 const worn=[],cuffs=[]
 let last,robe,jacket,pattern,prior
 function wear(id){
  if(id===last)return
  last=id
  if(worn.length){
   const retired=new T.Group()
   retired.add(...worn)
   disposeTree(retired)
   retired.clear()
  }
  cuffs.length=worn.length=0
  const material=new T.MeshPhongMaterial({side:T.DoubleSide,map:loom(id),vertexColors:true,shininess:25,specular:0x252728})
  const stitch=(joint,b,isMetal=false)=>{
   const m=b.mesh(isMetal?undefined:material)
   joint.add(m);worn.push(m);return m
  }
  jacket=stitch(torso,sculpt(id))
  pattern=jacket.geometry.attributes.position.array.slice();prior=null
  for(const limb of arms){
   stitch(limb.arm,sleeves(id,limb.d,true))
   cuffs.push(stitch(limb.elbow,sleeves(id,limb.d,false)))
  }
  stitch(hip,belt(id),true)
  robe=skirt(hip,material,id);worn.push(robe.panel)
  for(const piece of worn)piece.userData.garment=piece===robe.panel?'skirt':'garment'
 }
 return (id,t,s,flight,active,rest,asleep,battle,body)=>{
  wear(id)
  if(body&&body!==prior){
   prior=body
   const p=jacket.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    const k=i*3,x=pattern[k],y=pattern[k+1],z=pattern[k+2]
    const taper=clamp((y-.08)/.255),v=taper*taper*(3-2*taper)
    const collar=clamp((y-.395)*11)
    const waist=mix(body.width/body.breadth,1,v)
    const depth=mix(body.waistZ/body.depth,1,v)
    p.setXYZ(i,x*mix(waist,1/body.breadth,collar),y,
     z*mix(depth,1/body.depth,collar)-.012*body.sex*Math.exp(-((y-.29)**2)/.005)*clamp(-z*14))
   }
   p.needsUpdate=true;jacket.geometry.computeVertexNormals()
  }
  for(const m of cuffs){
   const wide=id==='han'||id==='rose'
   m.scale.z=wide&&(asleep||battle||active||rest)?.39:1
  }
  robe.step(t,arms,s,flight,active,rest,asleep,battle,body)
 }
}
