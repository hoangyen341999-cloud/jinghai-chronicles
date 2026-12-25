// A winding stream, a ring of giant fungi and a limestone cavern.
// Units are metres. Caps are described at the crown, not the root.
import {random,TAU} from './atlas.js'
const {sin,cos,hypot,max,min,abs,exp}=Math
export const species=[
 ['月白伞',0x45ddea,'月白伞的伞褶沿半径向外伸展。风拂过时，边缘的露珠一颗一颗亮起来。'],
 ['胭脂盏',0xed6287,'胭脂盏覆着深浅不同的斑点。绕到背光处，伞缘透出一圈浅浅的桃红。'],
 ['琥珀灯',0xffae47,'细长的菌柄托着一盏暖灯。从伞下仰望，金色的褶片像打开的折扇。'],
 ['星河菌',0x9672fb,'靛紫色的菌盖上散着银蓝斑纹。飞到高处，看它们怎样沿着菌盖的弧度舒展开来。'],
 ['翠羽菌',0x36ddb7,'翠羽菌在湿润的石隙里挤成一簇，伞下的细丝会随风摇动。']
]
export const flow=z=>z>=9?-1.65-3.7*sin((z-9)*.46)-.17*(z-9):-1.65+3.35*sin((9-z)*.43)-.06*(9-z)
export function floor(x,z){
 const river=abs(x-flow(z)),pond=hypot((x+2.2)*.91,(z+7)*.82)
 const pool=min((river-2.1)*.42,(pond-7.6)*.33, (hypot(x+4,z+31)-6)*.36)
 const green=sin(x*.39+z*.22)*.19+cos(z*.51-x*.16)*.11+.075*sin(x*1.71+z*.81)*cos(z*1.45)
 const hills=max(0,min(1,(hypot(x,z)-15)*.046))*(1.7+1.16*cos(x*.25+z*.13)+.61*sin(z*.32))
 const y=max(-.42,min(.65+hills,pool*(1+hills*.49)+.10))+green*(pool<0?.47:1)
 // Keep the arrival and the lowest coffer on dry land.
 return max(y,1.04-.058*(x*x+(z-15)**2),1.11-.12*((x+12)**2+(z-4)**2))
}
export const lipDepth=[.64,.96,.94,.73,.43]
export const folds=(t,seed)=>sin(4*t+seed)*.038+sin(7*t-seed)*.023+.012*sin(11*t)+.039*sin(2*t+seed)
export const curl=(t,k,seed,wave)=>wave*(k===4?1.27:.57)+.041*sin(t+seed)
export const profile=lip=>[[1,lip],[.99,lip*.92],[.92,lip*.78],[.72,lip*.43],[.46,lip*.19],[.27,.02],[0,0]]
// Match the mesh's piecewise radial sections so the traveller stands on the
// actual tilted crown and can step into the sheltered space underneath.
function crown(f){
 const {x,z,seed,capY,r,k,depth}=f,curve=profile(lipDepth[k])
 return (X,Z)=>{
  const angle=Math.atan2(X-x,Z-z),wave=folds(angle,seed)
  const u=min(1,hypot(X-x,Z-z)/((1+wave)*r))
  let i=1
  while(i<curve.length-1&&u<curve[i][0])i++
  const [a,b]=curve[i-1],[c,d]=curve[i],mix=(u-c)/(a-c)
  return capY-depth*(d+mix*(b-d))+r*(c*c+mix*(a*a-c*c))*curl(angle,k,seed,wave)
 }
}
export function terraces(){
 const fungi=[],obstacles=[],pads=[],rnd=random(6072)
 function add(x,z,h,r,k,lean=0,turn=0,distant=false){
  const y=floor(x,z),rootY=min(y,-.04),capY=y+h,bx=x-lean,bz=z-turn
  const depth=r*[.46,.78,.61,.53,.41][k]
  const f={x,z,r,k,seed:rnd()*100,bx,bz,rootY,capY,depth,distant,h}
  fungi.push(f)
  if(!distant){
   const rr=r*.166,surface=crown(f)
   obstacles.push({x:bx,z:bz,r:rr,bottom:rootY,top:capY-depth},
    {x,z,r:r*.968,bottom:capY-depth*1.06,top:capY,surface})
   pads.push({x,z,y:capY,r:r*.79,name:species[k][0],surface})
  }
  return f
 }
 // The glade is framed, not filled. The fall remains visible from the entrance.
 for(const q of [
  [6,-14,17.3,7.44,0,1,-.7],[-9.3,1,11.3,5.7,3,-.55,.45],[9,6.1,10.3,4.68,1,.38,.12],
  [-5.75,-11.5,7.8,3.77,2,.64],[-15.5,-15,15.6,6.32,1,-.7,.21],[10.5,-4,6.2,3.93,4],
  [5.2,2.8,4.25,2.11,2],[-5.55,6.54,3.62,1.87,0],[-11,9.8,5.91,3.36,1],
  [-20,4,19.8,6.6,0],[16.9,-11,12.24,4.92,3],[22,5.8,19.2,7.83,4],
  [-17,16.7,11.6,5.3,2],[15.5,18.5,13.1,6.78,3],[-.4,28.2,16.4,7.73,0],
  [16.1,-25.5,17,5.7,2],[-13,-25.8,12.7,4.57,0],[3.1,-28.1,10.2,4.91,3],
  [10.2,23.7,5.7,2.8,1],[-7.8,19.1,7.4,4.1,4]
 ])add(...q)
 for(let i=0;i<1000&&fungi.length<72;i++){
  const a=rnd()*TAU,d=26+rnd()*26,x=d*sin(a),z=d*cos(a),k=i%5,r=2+rnd()*5.3
  if((abs(x+4)<10&&z<-20)||fungi.some(f=>hypot(f.x-x,f.z-z)<f.r+r+.89))continue
  add(x,z,1.82*r+1.8+rnd()*6,r,k,.4-rnd())
 }
 for(let i=0;i<34;i++){
  const a=(i+rnd())*TAU/34,d=57+rnd()*12,x=d*sin(a),z=d*cos(a)
  add(x,z,8+15*rnd(),4+4*rnd(),i%5,0,0,true)
 }
 // The stone seat supports the first coffer. It is intentionally low.
 obstacles.push({x:-12,z:4,r:1.19,bottom:floor(-12,4)-.3,top:floor(-12,4)+.39})
 const boxes=[{x:-12,z:4,y:floor(-12,4)+.39},{...pads[2]},{...pads[0]}].map(({x,y,z})=>({x,z,y}))
 const wonders=[
  ...[1,2,3,0].map((j,i)=>{
   const f=fungi[j],x=f.bx+[1.8,-1.6,1.3,-1.7][i],z=f.bz+1.52
   return {x,y:floor(x,z),z,name:species[f.k][0],desc:species[f.k][2]}
  }),
  {x:-2.55,z:9.94,y:floor(-2.55,9.94),name:'琉璃晶芽',desc:'水边的晶芽带着六道棱。白天映着洞顶天光，入夜又染上了邻近菌伞的幽蓝。'},
  {x:3.15,z:9.1,y:floor(3.15,9.1),name:'绡翅蛾',desc:'一对薄翅在孢子间忽隐忽现。停下脚步，看它们循着微光，绕过蕨叶和草尖。'}
 ]
 return {fungi,obstacles,pads,boxes,wonders}
}

