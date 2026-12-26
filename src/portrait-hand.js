// Local -Y is the length of the palm. The thumb is on the -Z edge.
// Model the digits in their straight bind pose, with two-joint weights across
// every crease. The wrist may then turn without twisting the finger tendons.
import * as T from 'three'
import {Batch} from './craft.js'
import {clamp} from './atlas.js'
import {painter} from './visage-adorn.js'
import {flesh} from './portrait-detail.js'

const {PI,sin,cos,max,exp}=Math
const clay=0xffc298
const ease=x=>(x=clamp(x),x*x*(3-2*x))
const names=['食指','中指','无名指','小指','拇指']
// Centre across palm, metacarpal head, phalanx lengths, joint radius.
const dimensions=[
 [-.035,.068,.034,.023,.018,.0102],
 [-.014,.072,.038,.025,.019,.0108],
 [ .007,.069,.036,.023,.018,.0101],
 [ .026,.061,.029,.018,.015,.0087],
 [-.033,.018,.029,.028,.022,.0126]
]
export function makeJoint(parent,name,x=0,y=0,z=0){
 const bone=new T.Bone()
 bone.name=name;bone.position.set(x,y,z)
 if(parent)parent.add(bone)
 return bone
}
export function articulatedHand(wrist,d){
 const side=d>0?'右':'左',palm=makeJoint(null,side+'掌根')
 const b=new Batch(),bones=[palm],indices=[],weights=[]
 function bind(a=0,c=0,t=0){
  indices.push(a,c,0,0);weights.push(1-t,t,0,0)
 }
 function loft(n,m,point){
  for(let j=0;j<=m;j++){
   const first=b.pos.length/3
   for(let i=0;i<n;i++){
    const a=i*2*PI/n,k=first+i,l=first+(i+1)%n
    point(a,j,i)
    if(j)b.ix.push(k-n,l-n,k,k,l-n,l)
   }
  }
 }
 // Palm arch, thenar eminence and ulnar pad. Ends taper into the webbing.
 const rows=[
  [.036,.029,.034,.001],[.014,.024,.032,.001],[.003,.021,.031,.001],
  [-.013,.019,.034,-.002],[-.03,.018,.039,-.004],[-.043,.017,.042,-.005],
  [-.052,.016,.042,-.005],[-.062,.015,.04,-.006],[-.068,.012,.036,-.007],
  [-.072,.008,.027,-.008],[-.074,.003,.014,-.009],[-.074,.0001,.0001,-.01]
 ]
 loft(36,rows.length-1,(a,j)=>{
  const [y,w,r,z]=rows[j],c=cos(a),s=sin(a),u=max(0,-c)
  const pad=exp(-((y+.031)**2)/.00048)
  const thumb=exp(-((s+.57)**2)/.109)*pad
  const knuckle=exp(-((y+.066)**2)/.000066)*(.5+.5*cos((z+r*s+.014)*300))
  const x=w*Math.sign(c)*Math.abs(c)**.66-u*(.011*thumb+.0037*s*s*pad)+.0028*max(c,0)*knuckle
  b.dot(d*x,y+.009*max(0,s)**3*ease(-y*18),z+s*r,clay,0,0,.89+.07*pad+.062*knuckle-.08*u)
  bind()
 })
 const joints=[]
 for(let i=0;i<5;i++){
  const [z,h,A,B,C,R]=dimensions[i],thumb=i===4,at=bones.length
  const X=thumb?-.013:.002-.003*((i-1.3)/2)**2
  const base=makeJoint(palm,side+names[i]+(thumb?' · 掌腕':' · 掌指'),d*X,-h,z)
  const middle=makeJoint(base,side+names[i]+(thumb?' · 掌指':' · 近端'),0,-A)
  const end=makeJoint(middle,side+names[i]+(thumb?' · 指间':' · 远端'),0,-B)
  const tip=makeJoint(end,side+names[i]+' · 指尖',0,-C)
  bones.push(base,middle,end)
  joints.push({base,middle,end,tip})
  function skin(y){
   const zone=R*.77
   if(y<zone)bind(0,at,ease((y+zone)/(2*zone)))
   else if(y<A+zone)bind(at,at+1,ease((y-A+zone)/(2*zone)))
   else bind(at+1,at+2,ease((y-A-B+zone)/(2*zone)))
  }
  const T0=A+B
  const profile=[
   [-.011,.61],[-.005,.94],[0,1],[.005,1.018],[.48*A,.978],[.76*A,.974],
   [A-.003,1.018],[A,.99],[A+.003,.977],[A+B*.5,.889],[T0-.003,.91],
   [T0,.884],[T0+.002,.847],[T0+C*.31,.846],[T0+C*.59,.821],[T0+C*.77,.734],
   [T0+C*.88,.57],[T0+C*.97,.338],[T0+C,.043]
  ]
  loft(14,profile.length-1,(a,j)=>{
   const [y,r]=profile[j],c=cos(a),s=sin(a),pad=max(0,-c)
   const crease=(j===7||j===11)?.21*pad+.092*max(0,c):0
   const bulb=(j>=13&&j<17)?.13*pad:0
   b.dot(d*(X+R*c*(r+bulb)), -h-y,z+s*R*r*(thumb?.97:.94),clay,0,0,
    .955-.06*pad-crease-.157*exp(-(y*y)/.000066)+.035*cos(2*a))
   skin(y)
  })
  // Curved nail beds share the distal bone. The free edge sits above the
  // cuticle and follows the taper of the fingertip, including the thumb.
  for(let j=0;j<=9;j++)for(let k=0;k<=8;k++){
   const u=k/4-1,t=j/9,v=.212+.606*t+.075*u*u*(1-2*t)
   const width=(.556+.058*sin(PI*t))*(thumb?1.07:1)
   const edge=(.891-.14*ease((v-.45)*2.51))*Math.sqrt(1-.638*u*u)
   const y=T0+C*v,n=b.dot(d*(X+R*edge),-h-y,z+u*R*width,
    j===9?0xffdec8:0xffb8a2,0,0,1.012+.052*sin(PI*t)-.095*u*u)
   skin(y)
   if(j&&k)b.ix.push(n-10,n-9,n,n-10,n,n-1)
  }
 }
 const skinEnd=b.pos.length/3
 for(const [y,r,tint] of [[.004,.028,0xd7a561],[.009,.029,0x458987],[.014,.029,0xd7a561]]){
  loft(22,3,(a,j)=>{
   const t=j/3
   b.dot((r+.001*sin(t*PI))*sin(a),y+.004*t,.036*cos(a),tint,0,0,.83+.19*sin(PI*t))
   bind()
  })
 }
 const material=flesh(),geometry=b.mesh(material).geometry
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.name=side+'手 · 掌骨与指节'
 mesh.castShadow=true
 mesh.add(palm);mesh.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(bones)
 mesh.bind(skeleton,new T.Matrix4())
 geometry.addEventListener('dispose',()=>skeleton.dispose())
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,-.052,0),.148)
 wrist.add(mesh)
 const dye=painter(mesh,'skin',skinEnd)
 const tint=f=>{
  const size=f.body?.gender===1?.886:f.body?.gender===2?.934:.971
  mesh.scale.set(size*.908,size,size*.934)
  dye(f)
 }
 // Grip changes close the last two fingers first. The sword salute instead
 // keeps index and middle outstretched. Each MCP joint abducts separately.
 function poseHand(t,{grip=0,offer=0,open=0,sign=0,relax=1,reduced=false}={}){
  const breath=reduced?0:.023*sin(t*1.71+d*.84)*relax
  for(let i=0;i<4;i++){
   const {base,middle,end}=joints[i]
   const stiff=sign&&i<2?sign:0
   const flex=clamp(grip*(1+.122*(i-1.5))+(i>=2?sign:0))
   const r=(1-clamp(open+stiff+offer+flex))*relax
   const first=.043+r*(.12+.058*i+breath)+flex*(1.06+.057*i)+offer*(.128+.042*i)
   const second=.051+r*(.248+.068*i+breath)+flex*1.408+offer*(.33+.034*i)
   const last=.026+r*(.113+.026*i)+flex*.925+offer*(.229+.008*i)
   const spread=(1.47-i)*(.044+.106*open+.108*offer-.039*flex-.045*stiff)
   base.rotation.set(spread,.043*d*(i-1.5),-d*first,'XZY')
   middle.rotation.set(0,0,-d*second);end.rotation.set(0,0,-d*last)
  }
  const thumb=joints[4],close=clamp(grip+sign*.68)
  thumb.base.rotation.set(.61-.32*offer+.19*open-.24*close,d*(.33+.25*close),-d*(.31+.55*close+.248*offer),'ZXY')
  thumb.middle.rotation.set(-.283-.95*close-.15*offer,d*(.14+.15*close),-d*(.15+.16*close+.13*offer))
  thumb.end.rotation.set(-.11-.52*close-.23*offer,0,d*(.16+.19*close))
 }
 return {palm,mesh,joints,skeleton,poseHand,tint}
}
