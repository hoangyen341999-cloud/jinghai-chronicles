import * as T from 'three'
import {Batch} from './craft.js'
import {total} from './front-rules.js'
import {random} from './atlas.js'
const {sin,cos,min,max,abs,PI}=Math
const steel=0x142d44, gold=0xedbd67, ice=0x79e6ec, shell=0x1c697e, fur=0xe3f7e5
const midnight=0x19132d, plum=0x412040, coal=0x180f23, blood=0xbf1841, bone=0xee9f6b, fire=0xff531b
// UV.x tags the limb for the vertex animation. Every troop type, including
// weapons and wings, is a single instance draw. UV.y stores self illumination.
function rig(){
 const b=new Batch();let start=0
 b.tag=(joint,light=0)=>{
  for(;start<b.uv.length;start+=2){
   b.uv[start]=joint;b.uv[start+1]=light
  }
 }
 return b
}
const sides=[-1,1]
function guard(){
 const b=rig()
 for(const d of sides){
  b.pole(.14*d,.055,0,.71,.084,steel,.115,6)
  b.cub(.14*d,.072,.047,.165,.132,.272,steel)
  b.pole(.14*d,.35,0,.075,.11,gold,.11,6)
  b.pole(.14*d,.17,0,.055,.101,0x375168,.105,6)
  b.tag(d)
 }
 b.pole(0,.49,0,.36,.39,0x128395,.23,8)
 b.pole(0,.49,0,.039,.395,gold,.39,8)
 b.pole(0,.82,0,.51,.204,steel,.32,7)
 for(let i=0;i<4;i++)b.pole(0,.91+i*.095,0,.04,.257+i*.021,i===0?gold:shell,.25+i*.021,8)
 b.pole(0,1.28,0,.15,.33,fur,.149,8)
 b.ball(0,1.55,0,.175,.202,.165,steel,8,5)
 b.pole(0,1.49,0,.18,.233,shell,.18,8)
 b.pole(0,1.54,0,.033,.235,gold,.23,10)
 b.pole(0,1.67,0,.15,.18,steel,.046,8)
 b.pole(0,1.78,0,.213,.04,gold,.018,6)
 b.rod([0,1.97,0],[.08,1.78,-.25],.07,.033,ice,5)
 b.rod([.08,1.78,-.25],[.06,1.59,-.52],.062,.005,0x7ec8c0,5)
 b.rod([0,2,0],[.09,1.827,-.25],.041,.027,0xebca7d,5)
 b.rod([.09,1.827,-.25],[.057,1.6,-.52],.023,.005,0xebca7d,5)
 b.pole(0,1.68,0,.033,.182,gold,.164,8)
 for(let j=0;j<5;j++){
  const a=(j-2)*.59
  b.rod([.18*sin(a),1.666,-.18*cos(a)],[.055*sin(a),1.806,-.055*cos(a)],.011,.009,gold,4)
 }
 for(let j=0;j<3;j++)b.pole(0,1.364+.039*j,0,.042,.215,j===0?gold:steel,.211,8)
 // Split silk mantle, brighter trim at the shoulders
 for(const d of sides){
  b.rod([0,1.64,.196],[.252*d,1.82,-.08],.054,.002,gold,5)
  for(let i=0;i<4;i++){
   const u=i*.25,v=u+.25,x=r=>r*.29*d,y=r=>r*.38*d
   const at=(r,h)=>[x(r)*(1-h)+y(r)*h,1.36-h*(.99-.08*r),-.29-.36*h-.029*cos(r*13)]
   b.tile(at(u,0),at(v,0),at(v,1),at(u,1),[0x1c8092,0x175371,0x277d83,0x174968][i])
   for(const t of [.82,.906,.987])b.rod(at(u,t),at(v,t),.011,.011,t>.84?gold:0x86ddd3,4)
   if(i===3)b.rod(at(v,0),at(v,1),.015,.022,gold,4)
  }
  const piping=[[0,1.25,-.381],[d*.162,1.066,-.482],[d*.077,.878,-.527],[d*.017,.794,-.6]]
  b.path(piping,.015,gold,4)
  b.path([[d*.127,.828,-.553],[d*.24,.928,-.529],[d*.158,.754,-.577]],.014,0x84d6be,4)
  b.rod([d*.28,1.23,0],[.37*d,.88,.066],.123,.097,steel,6)
  b.pole(.307*d,1.16,0,.217,.19,shell,.118,8)
  b.pole(.307*d,1.17,0,.039,.193,gold,.19,8)
  for(let i=0;i<3;i++){
   const y=1.023+i*.059,r=.165+i*.008
   b.pole(.334*d,y,0,.053,r,steel,r-.01,7)
   b.pole(.334*d,y+.016,0,.012,r+.001,gold,r,7)
  }
  b.rod([d*.248,1.34,0],[.47*d,1.42,-.05],.099,.007,gold,6)
  b.ball(.321*d,1.37,-.01,.067,.052,.068,0x78ddd9,7,4)
 }
 b.tag(0)
 b.rod([0,1.34,-.367],[0,.702,-.609],.028,.004,ice,6)
 b.ball(0,1.092,-.46,.04,.064,.023,ice,7,5)
 b.tag(0,.53)
 // Tiered round buckler, gold boss
 b.rod([.36,.902,.068],[.34,1,.32],.106,.102,shell,5)
 for(const [z,r,c] of [[.25,.31,steel],[.28,.302,gold],[.295,.254,shell],[.32,.105,gold]]){
  b.rod([.35,.98,z],[.35,.98,z+.053],r,r*.89,c,9)
 }
 b.tag(0)
 // Gilded glaive raised clear of the cape
 b.rod([-.36,.92,.06],[-.45,1.21,.26],.106,.08,gold,6)
 b.rod([-.429,.13,-.35],[-.49,2.14,.79],.036,.026,steel,5)
 b.rod([-.49,1.78,.583],[-.49,2.14,.79],.044,.064,gold,6)
 b.rod([-.49,2.05,.73],[-.45,1.63,.35],.083,.025,0xf33d37,5)
 b.tag(2)
 b.rod([-.49,2.12,.77],[-.49,2.67,1.19],.084,.001,ice,5)
 b.tag(2,.74)
 return b
}
function fiend(kind,far=false){
 const b=rig(),brute=kind==='brute',wing=kind==='wing'
 const spark=wing?0xff61e5:brute?0xff972d:fire
 for(const d of sides){
  b.rod([d*.13,.8,0],[d*.23,.37,.11],.16,.078,plum,5)
  b.rod([d*.23,.37,.11],[d*.25,.055,-.01],.09,.12,coal,5)
  b.rod([d*.25,.067,-.01],[d*.25,.046,.26],.135,.01,midnight,4)
  b.tag(d)
 }
 b.rod([0,.51,0],[0,1.32,.07],.165,.419,midnight,6)
 b.rod([0,.79,.13],[0,1.24,.156],.132,.334,blood,6)
 b.ball(0,1.47,.214,.242,.266,.227,coal,7,4)
 for(const d of sides){
  b.rod([.136*d,1.58,.21],[.38*d,1.82,0],.118,.073,plum,5)
  b.rod([.38*d,1.82,0],[.47*d,2.14,.16],.076,0,bone,5)
  b.rod([.04*d,1.51,.415],[.31*d,1.72,.243],.068,.021,plum,4)
  b.rod([.304*d,1.29,.06],[.586*d,.933,.17],.19,.102,plum,5)
  b.rod([.322*d,1.33,.01],[.616*d,brute?1.89:1.54,-.02],.227,.003,coal,5)
  b.tag(0)
  b.rod([.026*d,1.44,.458],[.191*d,1.507,.419],.046,.014,spark,4)
  b.rod([.303*d,1.36,.187],[.492*d,1.503,.093],.048,.009,spark,4)
  b.tag(0,far?1.36:2.4)
  if(!far){
   // Layered brow scales and swept ridges down the spine.
   b.rod([.005*d,1.52,.462],[.22*d,1.617,.39],.048,.012,midnight,5)
   b.rod([.018*d,1.54,.484],[.19*d,1.625,.407],.015,.005,0xf48445,4)
   b.rod([.066*d,1.54,.412],[.156*d,1.842,.162],.061,.003,0x651338,5)
   b.rod([.174*d,1.43,.368],[.104*d,1.243,.449],.061,.013,0x552233,5)
   b.rod([.141*d,1.37,.401],[.056*d,1.248,.453],.018,.002,bone,4)
   b.rod([.145*d,1.6,.23],[.378*d,1.81,.023],.114,.089,midnight,5)
   for(let i=0;i<3;i++){
    const y=1.111-i*.069
    b.rod([d*.34,y,.08],[d*.53,y-.06,.06],.089,.092,i===1?blood:midnight,5)
   }
   b.tag(0)
   b.rod([.375*d,1.83,.05],[.389*d,1.89,.089],.076,.059,spark,5)
   b.rod([.019*d,1.298,.461],[.139*d,1.38,.398],.018,.003,spark,3)
   b.rod([.478*d,1.485,.074],[.662*d,1.708,-.165],.022,.001,spark,4)
   b.tag(0,.55)
  }
  if(!far){
   for(let i=0;i<3;i++){
    const y=i*.108
    b.rod([.013*d,.83+y,.28+y*.369],[d*(.27+y*.426),.988+y,.188],.061,.07,midnight,4)
   }
   for(let i=0;i<(brute?4:2);i++){
    b.rod([.283*d,1.29,-i*.09],[d*(.68-i*.114),1.81,-.52-i*.12],.105,.002,brute?blood:plum,5)
   }
   b.tag(0)
   b.rod([.02*d,1.09,.415],[.257*d,1.26,.376],.036,.007,spark,4)
   b.tag(0,.9)
  }
  if(wing){
   const points=[[.24,1.18,-.14],[.69,1.91,-.19],[1.28,2.16,-.29],[1.02,1.69,-.42],[1.27,1.31,-.54],[.89,1.54,-.42],[.89,1.09,-.58],[.6,1.38,-.39],[.44,.92,-.41]].map(v=>[v[0]*d,v[1],v[2]])
   const q=i=>points[i]
   for(let i=2;i<8;i++)b.tile(q(0),q(1),q(i),q(i+1),i%2?0x612065:0x5c275e)
   for(let i of [0,2,4,6,8])b.rod(q(1),q(i),.065,i===0?.087:0,plum,5)
   b.tag(3)
   b.rod(q(1),q(2),.057,.002,spark,5);b.tag(3,1)
  }
  b.rod([d*.566,.966,.166],[d*.55,.682,.581],.155,.095,midnight,6)
  b.rod([d*.57,.86,.28],[d*.57,.77,.431],.174,.155,blood,5)
  if(!far){
   b.rod([d*.543,.728,.512],[d*.58,.891,.33],.147,.168,midnight,6)
   for(let i=0;i<3;i++){
    b.rod([d*(.416+i*.101),.713,.525],[d*(.434+i*.166),.94,.45],.059,.005,blood,4)
   }
   b.rod([d*.562,.689,.554],[d*.546,.74,.481],.106,.133,blood,6)
  }
  if(!far)for(let i=0;i<3;i++){
   b.rod([d*(.47+i*.073),.68,.55],[d*(.387+i*.115),.45,.81],.054,0,bone,4)
  }
  if(brute&&d===-1){
   b.rod([-.54,.45,.615],[-.54,1.67,.615],.07,.057,coal,6)
   b.cub(-.54,1.52,.615,.31,.365,.8,plum)
   for(const s of sides){
    b.cub(-.54,1.52,.615+s*.37,.342,.391,.092,blood)
    b.cub(-.54,1.52,.615+s*.426,.242,.283,.031,coal)
    b.cub(-.54,1.52,.615+s*.447,.16,.22,.024,blood)
    for(const u of sides)b.rod([-.54,1.58,.615+s*.21],[-.54+.21*u,1.8,.615+s*.38],.08,.006,blood,5)
   }
   b.tag(2)
   b.pole(-.54,1.704,.615,.283,.09,spark,.002,5)
   for(const s of sides){
    b.cub(-.54,1.52,.615+s*.461,.062,.142,.012,spark)
    b.cub(-.54,1.52,.615+s*.462,.127,.052,.011,spark)
   }
   b.tag(2,1.7)
  }
  b.tag(2)
 }
 b.rod([0,1.23,.493],[0,.75,.25],.07,.016,spark,5);b.tag(0,2.5)
 return b
}
const normal=new T.Object3D()
function regiment(scene,body,cap,clock,guard=false){
 const base=body.mesh(),geo=base.geometry
 const act=new T.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('motion',act)
 const m=base.material
 m.onBeforeCompile=shader=>{
  shader.uniforms.tick=clock
  shader.uniforms.leader=clock.leader
  shader.vertexShader='uniform float tick; uniform vec2 leader; attribute vec4 motion; varying vec3 lightUp;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float beat=motion.x;
    float walk=sin(beat)*motion.y;
    float swing=sin(motion.z*3.1415926);
    float joint=uv.x;
    if(abs(joint)==1.){
      transformed.z+=joint*walk*max(.75-position.y,0.)*.58;
      transformed.y+=max(0.,cos(beat)*joint)*motion.y*.19;
    }else if(joint==2.){
      float a=swing*${guard?'1.09':'-.78'};float ca=cos(a),sa=sin(a);
      vec2 p=position.yz-vec2(1.22,.08);
      transformed.yz=mat2(ca,sa,-sa,ca)*p+vec2(1.22,.08);
    }else if(joint==3.){
      transformed.y+=sin(tick*9.+beat*.027)*.39*abs(position.x);
      transformed.z-=cos(tick*9.+beat*.027)*.42*abs(position.x);
    }
    transformed.z+=position.y*(swing*.1-motion.w*.17);
    vec2 at=instanceMatrix[3].xz-leader;
    float near=(1.-smoothstep(.28,1.18,abs(at.x)))*smoothstep(-.5,.31,at.y)*(1.-smoothstep(2.8,5.48,at.y));
    lightUp=vec3(uv.y,motion.w,.84*near);
  `)
  shader.fragmentShader='varying vec3 lightUp;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   if(lightUp.z>.01&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<lightUp.z)discard;
   totalEmissiveRadiance+=vColor.rgb*lightUp.x+vec3(.56,.128,.035)*pow(lightUp.y,1.69);
  `)
 }
 m.customProgramCacheKey=()=>guard?'imperial':'infernal'
 const mesh=new T.InstancedMesh(geo,m,cap)
 mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 return {
  mesh,
  add(x,y,z,a,size,beat,move,attack,hit,drop=0){
   if(mesh.count>=cap)return
   const i=mesh.count++
   normal.rotation.set(-drop*.94,a,drop*.43,'YXZ');normal.position.set(x,y,z);normal.scale.setScalar(size)
   normal.updateMatrix()
   mesh.setMatrixAt(i,normal.matrix)
   act.setXYZW(i,beat,+move||0,attack||0,hit||0)
  },
  commit(){mesh.instanceMatrix.needsUpdate=act.needsUpdate=true}
 }
}
export function army(scene,clock,lite){
 clock.leader={value:new T.Vector2()}
 const group={guard:regiment(scene,guard(),100,clock,true),
  horn:regiment(scene,fiend('horn'),192,clock),wing:regiment(scene,fiend('wing'),128,clock),
  brute:regiment(scene,fiend('brute'),128,clock),mist:regiment(scene,fiend('horn',true),450,clock)}
 const randomizer=random(1991)
 const reserve=Array.from({length:lite?157:334},(_,j)=>{
  const row=Math.floor(j/23)
  return {z:row*(lite?3.12:1.53)+randomizer()*.94,x:((j%23)-11)*1.014+randomizer()*.59-.28,size:.87+randomizer()*.35,seed:randomizer()*9}
 })
 let last=new Map(),kneeling=[]
 return (g,patch)=>{
  const t=clock.value
  clock.leader.value.set(g.p?.x??200,g.p?.z??200)
  for(const squad of Object.values(group))squad.mesh.count=0
  let remaining=g.spawn>=total||g.result==='saved'?0:Math.ceil(reserve.length*min(1,(total-g.spawn)/67))
  for(const s of reserve){
   if(remaining--<=0)break
   const v=(s.z+(21-t*1.53%21))%21,beat=t*8.7+s.seed
   const f=min(1,max(.012,v*.8),max(.012,(21-v)*.56))
   group.mist.add(s.x*(1+v*.036)+.1*sin(beat),.04*sin(beat)+v*(.024-.0065*v)-1.85*(1-f),-12.2-v,0,s.size*f,beat,true,0,0)
  }
  let i=0
  for(const list of [g.enemies,g.guards])for(const u of list){
   if(u.hp<=0)continue
   i++
   const k=list===g.guards?'guard':u.kind
   const size=(k==='guard'?1:k==='wing'?.9:k==='brute'?1.42:.97)+sin((+u.id||i)*19)*.052
   const step=t*9+(+u.id||i)*31.57
   const y=(k==='wing'?.73+.18*sin(step*.4):u.move?.035+.035*sin(step*2):.017*sin(step*.26))
   group[k].add(u.x,y,u.z,u.a,size,step,u.move,u.attack,u.hit)
   patch(u,y,size,k)
  }
  const live=new Map(g.guards.map(u=>[u.id,u]))
  for(const [id,u] of last)if(!live.has(id))kneeling.push({x:u.x,z:u.z,a:u.a,start:t})
  last=live
  kneeling=kneeling.filter(u=>t-u.start<1.16)
  for(const u of kneeling){
   const f=(t-u.start)/1.16
   group.guard.add(u.x,-f*f*.97,u.z,u.a,1-f*.19,0,0,0,(1-f)*.65,min(1,f*1.8))
  }
  for(const squad of Object.values(group))squad.commit()
 }
}
