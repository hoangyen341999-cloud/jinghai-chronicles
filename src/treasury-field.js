import * as T from 'three'
import {Batch} from './craft.js'

// The clasp and two arched shutters are modelled at real world scale. The
// front edge is +Z and the origin is on the ground under the handle.
const {PI,sin,cos,min,max}=Math
const sides=[-1,1],turn=2*PI
const gold=0xf0b357,light=0xffeaac,bronze=0x995325,black=0x301c2b
const palettes={
 tree:[0x145651,0x15504a,0x8bf6bc,0x99b961],
 mushroom:[0x422660,0x322454,0x70f6ff,0xf083ca],
 summit:[0x12504d,0x204852,0x87ffee,0xe37144],
 hollow:[0x822e33,0x4d293e,0x9eead3,0xf28d47],
 cave:[0x213b5b,0x16324c,0x3cebbc,0x3aa097],
 ice:[0x205e87,0x193754,0xabebff,0x76b6db],
 maple:[0x923225,0x512329,0xffba61,0xf05224],
 ember:[0x482036,0x41192f,0xff8b42,0xff5733],
 coral:[0x0c4a69,0x0e3544,0xff9a83,0xe65149],
 tide:[0x054760,0x0f234b,0x5affe7,0x58aed9],
 dragon:[0x104047,0x1b213c,0x9bffdf,0x42a4ab]
}
export const paletteFor=key=>palettes[key]||palettes.tree
const arc=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
function finish(dive){
 const paint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.27,roughness:.37,emissive:dive?0x041122:0x000000})
 // Catch the edge of the gilding and keep lacquer readable in a night forest.
 paint.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 grain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrain=position;')
  s.fragmentShader='varying vec3 grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float metal=smoothstep(.23,.8,diffuseColor.r)*smoothstep(.10,.43,diffuseColor.g);
   float streak=sin(370.0*grain.y+sin(53.0*grain.z+18.0*grain.x)*1.5+sin(25.0*grain.y)*2.5);
   diffuseColor.rgb*=.92+.08*streak;
   totalEmissiveRadiance+=diffuseColor.rgb*(.22+.21*metal);`)
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor+=metal*.17;')
 }
 return paint
}
function inlays(b,lid,palette){
 const [paint,panel,gem,flower]=palette
 const lip=(x,q,r=.411)=>[x,r*.803*sin(q),.395+r*cos(q)]
 // Inlaid leaves traced by two tapered halves on a curved surface.
 function leaf(mesh,f,x,y,a,h,w,tint){
  const p=(u,v)=>f(x+u*h*cos(a)-v*w*sin(a),y+u*h*sin(a)+v*w*cos(a))
  const A=p(0,0),B=p(.41,1),C=p(1,0),D=p(.41,-1),E=p(.409,0)
  mesh.tile(A,B,C,E,tint)
  mesh.tile(E,C,D,A,tint,undefined,.64)
 }
 for(const s of sides){
  // Brass handles, pearl rivets, raised stepped feet.
  for(const k of sides){
   const x=s*.537,z=.315*k
   b.pole(x,0,z,.045,.093,bronze,.073,8)
   b.pole(x,.043,z,.063,.071,gold,.119,8)
   b.cub(x,.369,k*.395,.102,.488,.048,bronze)
   b.cub(x,.369,k*.423,.048,.491,.013,gold)
   for(let j=0;j<3;j++)b.ball(x,.195+.17*j,k*.435,.019,.02,.012,light,6,4)
   const edge=(x,y)=>[s*x,y,k*.421]
   for(let j=0;j<2;j++){
    const y=j?.552:.18,g=j?-.073:.073
    b.path([edge(.143,y),edge(.426,y),edge(.468,y+g),edge(.51,y+g)],.008,gold,4)
   }
   const at=(u,v)=>[s*u,v,k*.436]
   const side=(x,y,z)=>[s*x,y,k*z]
   const spiral=arc(17,f=>{
    const a=-.83+f*6.86,r=.133-f*.112
    return at(.336+r*cos(a),.359+r*.91*sin(a))
   })
   b.path([at(.11,.338),at(.187,.292),at(.266,.251),at(.36,.236),...spiral],.009,gold,5)
   b.ball(...at(.338,.36),.036,.036,.019,gem,9,5)
   leaf(b,at,.211,.317,1.95,.12,.031,flower)
   leaf(b,at,.239,.419,2.33,.112,.028,gem)
   leaf(b,at,.423,.393,.89,.11,.029,flower)
   b.cub(s*.608,.365,k*.334,.07,.502,.088,gold)
   b.path([side(.637,.191,.208),side(.637,.19,.307),side(.637,.55,.307),side(.637,.55,.18)],.012,gold)
   b.ball(...side(.643,.478,.113),.028,.038,.038,gold,8,4)
  }
  b.path(arc(25,t=>[s*(.665+.038*sin(PI*t)),.452-.197*sin(t*PI),.117*cos(t*PI)]),.018,light,6)
  b.ball(s*.68,.307,0,.036,.036,.036,gem,8,5)
  b.cub(s*.626,.381,0,.021,.276,.47,panel)
  b.cub(s*.637,.374,0,.009,.224,.379,bronze)
  b.cub(s*.646,.374,0,.011,.184,.328,panel)
  // The domed lid has raised bands and two foliate panels outside a central boss.
  for(let j=0;j<22;j++){
   const q=PI*j/22,r=PI*(j+1)/22
   for(const [x,y,tint] of [[0,.433,paint],[.433,.452,light],[.452,.513,panel],[.513,.565,gold],[.565,.606,paint],[.606,.644,bronze]]){
    lid.tile(lip(s*x,q),lip(s*y,q),lip(s*y,r),lip(s*x,r),tint)
   }
   lid.tile(lip(.644*s,q),lip(.644*s,r),[.644*s,0,.395],[.644*s,0,.395],paint)
  }
  for(const x of [.529,.633])lid.path(arc(20,u=>lip(x*s,PI*u,.423)),.014,gold,5)
  for(let j=0;j<10;j++){
   const q=PI*(j+.5)/10
   lid.ball(...lip(s*.537,q,.438),.018,.018,.018,light,6,4)
  }
  for(let j=0;j<2;j++){
   const on=(x,y)=>lip(x*s,.16+1.39*j+y,.421)
   lid.path(arc(22,t=>{
    const a=t*7.85-2.31,r=.163*(1-.841*t)
    return on(.255+r*cos(a),.598+r*2.03*sin(a))
   }),.009,gold,6)
   lid.path(arc(15,t=>on(.224*t,.219+.212*(1-t)**2)),.007,light)
   lid.ball(...on(.255,.598),.033,.028,.029,gem,9,5)
   for(let k=0;k<3;k++){
    const x=[.087,.254,.348][k],v=[.53,.22,.804][k]
    leaf(lid,(x,y)=>on(x,y),x,v,k===0?1.86:k===1?-.56:2.42,.119,.032,k===0?gem:flower)
   }
  }
  // Convex shoulder cap, stepped trapezoids and a pair of concealed pins.
  lid.rod([s*.643,.123,.395],[s*.659,.123,.395],.091,.076,bronze,12)
  lid.rod([s*.66,.123,.395],[s*.663,.123,.395],.068,.058,gem,12)
  b.rod([.254*s,.622,-.404],[.431*s,.622,-.404],.035,.035,gold,9)
 }
 for(let i=0;i<10;i++){
  const a=i*turn/10,star=(x,y)=>[x,y,.481]
  leaf(b,star,0,.38,a,.154,.032,i%2?gold:light)
  const f=(x,y)=>[x,-.022,.4+y]
  leaf(lid,f,0,0,a,.234,.035,i%2?gold:light)
  const crown=(x,y)=>[x,.348,.397+y]
  leaf(lid,crown,0,0,a,.136,.035,i%2?flower:light)
 }
 for(let r of [.079,.125])b.path(arc(26,t=>[r*cos(turn*t),.38+r*sin(turn*t),.492]),.009,light,5)
 b.rod([0,.38,.469],[0,.38,.495],.08,.069,bronze,16)
 b.ball(0,.38,.502,.06,.06,.031,gem,15,8)
 b.ball(-.018,.403,.531,.011,.009,.004,light,8,4)
 b.cub(0,.581,.448,.149,.169,.042,bronze)
 b.cub(0,.58,.479,.107,.167,.023,gold)
 b.ball(0,.587,.493,.036,.049,.015,gem,10,6)
 lid.band(0,-.021,.394,.262,.008,gold)
 lid.ball(0,-.022,.394,.083,.028,.083,gem)
 lid.pole(0,.333,.394,.019,.092,bronze,.081,16)
 lid.ball(0,.353,.394,.066,.034,.066,gem)
}
export function forestCoffer(scene,{x=0,y=0,z=0,yaw=0,kind='tree'}={}){
 const palette=paletteFor(kind),[lacquer,panel,jewel,accent]=palette
 const group=new T.Group(),body=new Batch(),lid=new Batch(),reward=new Batch()
 const dive=['coral','tide','dragon'].includes(kind)
 group.position.set(x,y,z);group.rotation.y=yaw
 group.name='鎏金嵌花匣 · '+kind
 scene.add(group)
 // Thin walls around real empty space give the open case a readable silhouette.
 body.cub(0,.1,0,1.25,.114,.804,bronze)
 for(const q of sides){
  body.cub(0,.377,q*.377,1.235,.451,.049,lacquer)
  body.cub(q*.598,.367,0,.055,.434,.71,lacquer)
  for(const v of [.13,.603]){
   body.cub(0,v,q*.39,1.292,.051,.068,gold)
   body.cub(q*.603,v,0,.083,.051,.73,gold)
   body.cub(0,v+.013,q*.428,1.245,.008,.012,light)
  }
 }
 body.cub(0,.431,0,1.127,.245,.716,panel)
 body.cub(0,.539,0,1.06,.048,.66,dive?0x07293f:0x632437)
 lid.cub(0,0,.394,1.3,.042,.85,gold)
 lid.cub(0,-.013,.394,1.223,.025,.762,panel)
 inlays(body,lid,palette)
 for(let j=0;j<13;j++){
  const x=.407*sin(j*13.7),z=.21*cos(j*11.27)
  reward.ball(x,.58+.022*sin(j*4),z,.081,.069,.087,j%3?light:accent,9,5)
 }
 for(let j=0;j<6;j++){
  const q=j*turn/6,a=[.19*cos(q),.562,.19*sin(q)],b=[.245*cos(q),.776,.245*sin(q)]
  reward.rod(a,b,.064,.047,j%2?jewel:gold,5)
  reward.rod(b,[b[0]*1.12,.853,b[2]*1.12],.047,.001,light,5)
 }
 reward.ball(0,.83,0,.123,.162,.123,jewel,10,7)
 const material=finish(dive),shell=body.mesh(material,false),cover=lid.mesh(material,false),spark=reward.mesh(new T.MeshBasicMaterial({vertexColors:true}),false,false)
 cover.position.set(0,.642,-.394)
 group.add(shell,cover,spark)
 let last=null,at=0
 function step(t,open=false){
  const next=!!open
  if(last!==next){at=last===null||!next?t-2:t;last=next}
  const age=max(0,t-at)
  const q=next?min(age*1.43,1):0
  const u=q*q*(3-2*q)
  cover.rotation.x=-1.937*u
  spark.visible=u>.35
  spark.position.y=-.342*(1-u)
  return u
 }
 step(0,false)
 // Mark previously explored cases open immediately when the map loads.
 last=null
 return {group,step,cover,spark}
}
