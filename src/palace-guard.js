import * as T from 'three'
import {Batch} from './craft.js'
import {clamp,TAU} from './atlas.js'
const {cos,sin,atan2,hypot,PI}=Math
const rust=0xac2533,shell=0xff633d,blush=0xffa562,gold=0xffca70,silk=0xffedd9,
 night=0x142541,ink=0x110b25,blue=0x116186,teal=0x19aab0
const sides=[-1,1]
function trident(b,x,z,k){
 b.pole(x,.04,z,2.62,.034,night)
 for(let y of [.054,.877,.956,1.157,1.32,2.15,2.37])b.pole(x,y,z,.051,.056,gold)
 b.pole(x,2.34,z,.29,.032,k,.084)
 b.pole(x,2.63,z,.348,.084,silk,.001)
 for(let s of sides){
  b.path([[x,2.381,z],[x+s*.141,2.43,z],[x+s*.163,2.55,z]],.023,gold)
  b.rod([x+s*.163,2.55,z],[x+s*.16,2.786,z],.047,.001,silk)
 }
 b.ball(x,2.328,z,.093,.096,.086,k)
 for(let i=-2;i<=2;i++)b.rod([x,2.312,z],[x+.162+.018*i,2.014-.048*sin(i),z+.047*i],.016,.024,rust)
}
function helm(b,x,y,z,w){
 b.ball(x,y+.04,z,w,.161,w*.859,night,24,11)
 for(let i=0;i<10;i++){
  const t=i*TAU/10
  b.path(Array.from({length:8},(_,j)=>{
   const a=j*.195
   return [x+(w+.009)*sin(t)*cos(a),y+.047+.157*sin(a),z+(w*.859+.008)*cos(t)*cos(a)]
  }),.009,i%2?teal:gold,4)
 }
 for(let j=-3;j<=3;j++)b.ball(x+(w+.037)*sin(.318*j),y+.049,z+(w+.037)*cos(.318*j),.012,.012,.012,night,8,5)

 b.pole(x,y+.025,z,.046,w+.037,gold,w+.033,16)
 b.pole(x,y+.13,z,.076,.097,gold,.032)
 b.ball(x,y+.221,z,.061,.087,.061,shell)
 b.path([[x,y+.23,z],[x,y+.345,z-.096],[x,y+.39,z-.209],[x,y+.332,z-.332]],.047,rust,7)
 b.ball(x,y+.1,z+w*.79,.061,.069,.031,gold)
 for(let s of sides)b.rod([x+s*w*.374,y+.139,z+w*.679],[x+s*w*1.19,y+.238,z+w*.317],.04,.003,gold)
}
function eye(b,x,y,z,w){
 b.ball(x,y,z,w,w*1.064,w,silk,22,12)
 b.ball(x,y,z+w*.359,w*.843,w*.872,w*.813,0x78351b,22,12)
 b.ball(x,y,z+w*.572,w*.691,w*.71,w*.692,ink,21,12)
 b.ball(x+w*.286,y+w*.125,z+w*1.187,w*.117,w*.105,w*.141,silk,8,6)
 b.ball(x-w*.2,y+w*.263,z+w*1.175,w*.23,w*.223,w*.131,silk,9,7)
}
function claw(b,x,y,z,r,s){
 b.ball(x,y,z,r*.94,r*1.21,r*.794,shell,22,12)
 b.ball(x,y-r*.36,z+r*.1,r*.905,r*.68,r*.751,blush,19,11)
 for(let j=0;j<3;j++){
  const d=j*.171
  const at=(u,v)=>[x+r*s*u,y+r*v,z+r*.815]
  b.path([at(-.477,.021-d),at(-.224,.18-d),at(.02,.152-d),at(.284,.35-d),at(.512,.297-d)],r*.031,j===0?gold:rust)
 }
 for(let i=0;i<4;i++)b.ball(x+r*s*(-.37+.241*i),y+r*.551,z+r*.674,r*.055,r*.047,r*.057,blush,8,4)
 b.rod([x+r*.56*s,y+r*.48,z],[x+r*.74*s,y+r*1.47,z],r*.521,r*.32,shell,11)
 b.rod([x+r*.74*s,y+r*1.47,z],[x+r*.208*s,y+r*2.01,z],r*.321,r*.028,blush,11)
 b.rod([x-r*.363*s,y+r*.437,z],[x-r*.462*s,y+r*1.43,z],r*.436,r*.159,shell,11)
 b.rod([x-r*.462*s,y+r*1.43,z],[x-r*.187*s,y+r*1.672,z],r*.171,r*.013,blush,10)
}
function shrimp(b){
 for(let i=0;i<8;i++){
  const u=i/7,r=.203+.075*u
  b.ball(0,.231+.976*u,-.944*(1-u)**2,r,.206,.243,i%2?rust:shell,12,7)
  b.ball(0,.24+.976*u,-.936*(1-u)**2+.066,r*.992,.18,.224,i%2?blush:shell,12,7)
 }
 for(let i=-1;i<=1;i++)b.rod([0,.186,-.951],[.351*i,.364,-1.29+.074*i*i],.068,.134,shell)
 for(let s of sides){
  for(let j=0;j<3;j++){
   const y=.39+.195*j,z=-.62+j*.179
   b.rod([.169*s,y,z],[.39*s,y-.1,z+.05],.053,.031,shell)
   b.rod([.39*s,y-.1,z+.05],[.337*s,.06,z+.317],.037,.008,blush)
  }
  b.rod([s*.19,1.14,0],[s*.428,.872,.272],.073,.064,shell)
  b.rod([s*.428,.872,.272],[s*.42,1.101,.606],.064,.056,blush)
  claw(b,s*.42,1.125,.606,.111,s)
  b.ball(s*.279,1.183,.011,.157,.111,.229,blue)
  b.ball(s*.279,1.211,.012,.167,.054,.232,gold)
  for(let j=-1;j<=1;j++)b.ball(s*(.288+.072*j),1.173,.209,.019,.019,.022,gold,7,4)
  b.rod([s*.429,.937,.351],[s*.428,.982,.411],.075,.079,blue,11)
  b.rod([s*.429,.987,.422],[s*.428,1.008,.448],.079,.08,gold,11)
  b.ball(s*.166,1.581,.145,.058,.164,.058,rust)
  eye(b,s*.206,1.6,.265,.112)
  b.path(Array.from({length:21},(_,j)=>{
   const t=j/20
   return [s*(.124+.526*t+.225*t*t),1.445+.74*sin(2.33*t),.357+.157*t-1.073*t*t]
  }),.012,blush)
 }
 for(let j=0;j<3;j++)b.pole(0,.819+.122*j,-.031,.111,.267,blue,.287,11)
 b.pole(0,1.072,-.031,.051,.296,gold,.308,11)
 b.ball(0,1.411,0,.278,.283,.36,shell,18,10)
 b.rod([0,1.394,.24],[0,1.563,.61],.102,.009,blush)
 for(let j=-2;j<=2;j++){
  const a=.39*j
  b.rod([.267*sin(a),.801,.261*cos(a)-.01],[.303*sin(a),1.115,.301*cos(a)-.01],.011,.012,gold)
  for(let k=0;k<3;k++)b.ball(.265*sin(a+.22),.844+k*.101,.262*cos(a+.22)+.002,.021,.028,.018,k%2?teal:gold,7,5)
 }
 b.ball(0,1.013,.268,.095,.097,.035,gold,15,10)
 b.ball(0,1.013,.291,.069,.07,.03,teal,14,9)
 for(let s of sides){
  b.path([[.03*s,1.384,.353],[.127*s,1.306,.32],[.256*s,1.25,.27],[.334*s,1.306,.227]],.013,gold,6)
  for(let j=0;j<4;j++)b.ball(s*(.12+.027*j),1.473-.019*j,.295-.014*j,.015,.015,.015,blush,6,4)
 }
 helm(b,0,1.65,-.09,.239)
 trident(b,.411,.651,teal)
}
function crab(b){
 for(let s of sides){
  for(let i=0;i<4;i++){
   const z=(i-1.5)*.197,x=.838+.169*sin(i+.23)
   b.rod([s*.446,.609,z],[s*x,.543,z*1.363],.089,.074,shell)
   b.ball(s*x,.543,z*1.363,.081,.081,.081,blush)
   b.rod([s*x,.543,z*1.363],[s*(x+.117),.041,z*2.116],.082,.014,shell,9)
  }
  b.rod([s*.412,.739,.16],[s*.771,.691,.441],.119,.113,rust)
  b.rod([s*.771,.691,.441],[s*.926,1.008,.638],.116,.097,shell)
  claw(b,s*.892,1.186,.628,.241,s)
  b.rod([s*.261,1.02,.197],[s*.313,1.318,.276],.088,.061,shell)
  eye(b,.316*s,1.33,.276,.126)
 }
 b.ball(0,.826,0,.739,.449,.543,shell,24,14)
 b.ball(0,.806,.037,.745,.144,.552,gold,22,9)
 b.ball(0,.73,.099,.69,.246,.559,night,21,10)
 for(let j=0;j<2;j++)for(let i=-3;i<=3;i++){
  const a=.36*i+.146*j
  b.ball(.627*sin(a),.658+.142*j,.111+.536*cos(a),.129,.101,.067,(i+j)%2?blue:teal,9,5)
 }
 b.ball(0,.763,.659,.141,.139,.042,gold,17,8)
 b.ball(0,.763,.691,.104,.105,.03,redGem,15,8)
 b.path(Array.from({length:12},(_,j)=>{const u=j/11-.5;return [u*.308,.98+.179*u*u,.511-.091*u*u]}),.012,ink,7)
 for(let i=-3;i<=3;i++){
  const a=i*.319
  b.rod([.691*sin(a),.604,.631*cos(a)+.029],[.691*sin(a),.887,.646*cos(a)+.018],.011,.011,gold,6)
  b.ball(.727*sin(a),.888,.639*cos(a)+.016,.032,.032,.024,gold,9,6)
 }
 for(let s of sides){
  for(let j=0;j<5;j++){
   const v=j/4
   b.ball(s*(.202+.24*v),1.057-.079*v,.443-.076*v,.018,.015,.016,blush)
  }
  b.path([[s*.126,1.018,.481],[s*.176,1.039,.467],[s*.289,1.012,.44],[s*.417,1.022,.38]],.012,gold)
  b.rod([s*.695,.656,.354],[s*.778,.663,.428],.157,.151,blue,11)
  b.rod([s*.732,.66,.402],[s*.762,.66,.425],.16,.161,gold,11)
 }
 for(let i=0;i<8;i++){
  const t=i*TAU/8
  b.ball(.122*sin(t),.763+.122*cos(t),.693,.017,.017,.013,silk,7,5)
 }
 helm(b,0,1.205,0,.3)
 trident(b,-.861,.682,redGem)
}
const redGem=0xea3438
export function retinue(scene){
 const group=new T.Group()
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.09,emissive:0x291117,side:T.DoubleSide})
 const models=[shrimp,crab].map(fn=>{const b=new Batch();fn(b);return b.mesh(mat,false,false)})
 const tide={value:0}
 mat.onBeforeCompile=s=>{
  s.uniforms.tide=tide
  s.vertexShader='uniform float tide;varying vec3 lacquer;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   lacquer=position;
   if(position.y>1.63&&abs(position.x)>.463&&position.z<.28)transformed.x+=.058*sin(tide*1.712+position.x*5.+position.y*3.);
  `)
  s.fragmentShader='varying vec3 lacquer;uniform float tide;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=fract(floor(lacquer*231.)*vec3(.173, .153, .197));
    p+=dot(p,p.zxy+31.44);
    float grain=fract(p.x*(p.y+p.z));
    float water=sin(lacquer.y*8.1+lacquer.x*7.75+tide*.345)+cos(lacquer.z*6.18+lacquer.x*5.612+tide*.51);
    diffuseColor.rgb*=.92+.135*grain+.133*exp(-8.*abs(water));
  `)
 }
 const guards=[]
 for(let [i,x,z,y,yaw] of [[0,-2.8,-17.42,.34,.33],[1,3.25,-17.42,.34,-.549],[1,3.58,-27.21,.34,-.297],[0,-4.61,-28.05,.34,.48],[0,-1.989,-34.47,1.23,.42],[0,1.989,-34.47,1.23,-.42]]){
  const guard=models[i].clone()
  group.add(guard)
  guards.push({guard,x,y,z,yaw})
 }
 scene.add(group)
 return (t,eye)=>{
  tide.value=t
  group.visible=eye.z<2
  for(let {guard,x,y,z,yaw} of guards){
   const dx=eye.x-x,dz=eye.z-z
   const near=clamp(1-(hypot(dx,dz)-2)*.45,0,1)
   const a=atan2(dx,dz)-yaw
   guard.position.set(x,y+.072*sin(t*1.74+x),z)
   guard.rotation.set(.234*near+.039*cos(t*1.9+x),yaw+atan2(sin(a),cos(a))*near,.031*sin(t*1.494+x),'YXZ')
  }
 }
}
