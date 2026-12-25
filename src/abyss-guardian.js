import {rime} from './guardian-rime.js'
import {part,forge,pendant,moteField,gesture,reflect,iris,gold} from './guardian-art.js'
import {eclipse} from './guardian-eclipse.js'
import {storm} from './guardian-storm.js'
import * as T from 'three'
import {Batch} from './craft.js'
import {random,clamp,TAU} from './atlas.js'

const {sin,cos,PI}=Math
const shell=0x26304a,shade=0x0c0b19,ember=0xff7024,amber=0xffb44d,bronze=0xb96139,brass=0xe29a53,ivory=0xffd494
const both=[-1,1]
function armor(){
 const m=new T.MeshPhongMaterial({vertexColors:true,shininess:36,specular:0x504253,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 local;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocal=position;')
  s.fragmentShader='varying vec3 local;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 cell=floor(137.*local);
   float grain=fract(sin(dot(cell,vec3(11.51,3.33,17.21)))*1426.4);
   float streak=sin(local.x*61.+1.54*sin(local.z*14.+local.y*9.)+local.y*38.);
   diffuseColor.rgb*=.84+.25*grain+.074*streak;
  `)
 }
 return m
}
const fire=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
function shaft(b,path,r,k,n=10){
 for(let i=1;i<path.length;i++)b.rod(path[i-1],path[i],r[i-1],r[i],Array.isArray(k)?k[i-1]:k,n)
}
// A forged plate with a raised central rib and a swept tip.
function scale(b,x,y,z,w,h,tilt,k){
 const p=[x,y,z],a=[x-w,y+h*.32,z-.19*w],c=[x+w,y+h*.32,z-.19*w],
 t=[x+tilt,y+h,z-.44*w],ridge=[x+tilt*.32,y+h*.42,z+w*.52]
 b.tile(p,a,t,ridge,k,undefined,.7);b.tile(p,ridge,t,c,k)
 b.rod(a,t,.034,.007,bronze,4);b.rod(c,t,.035,.004,brass,4)
}
function skull(face,jaw,whisker,attach){
 const kit=attach(face)
 const b=new Batch(),f=new Batch(),j=new Batch(),jfire=new Batch(),hair=new Batch(),rnd=random(512)
 b.ball(0,.26,.05,1.83,1.68,1.67,shell,26,16)
 b.ball(0,.1,1.27,.82,.88,1.21,0x442539,20,12)
 b.ball(0,-.32,1.96,1.09,.48,1.11,0x43303c,20,12)
 b.ball(0,-.12,2.68,.92,.41,.59,shade,20,12)
 b.ball(0,-.61,1.72,.91,.67,.69,shade,18,12)
 f.ball(0,-.64,2.15,.66,.41,.42,0xff4a16,18,10)
 j.ball(0,-.12,.88,.87,.36,1.2,0x30263b,18,10)
 jfire.ball(0,.13,.87,.75,.13,.99,0xfc5823,20,9)
 for(const d of both){
  const P=(x,y,z)=>[d*x,y,z]
  const sweep=(b,pts,r,k,n)=>shaft(b,pts.map(a=>P(...a)),r,k,n)
  // Split obsidian antlers with warm metal ferrules.
  kit.cut(reflect(d,[[1.07,1.13,.43,.56],[1.46,1.96,.36,.471],[2.26,2.74,.03,.37],[2.54,3.93,-.57,.24],[2.09,4.89,-.93,.013]]),
    [bronze,0x643347,shell,0x952c1c,brass],11,5)
  kit.cut(reflect(d,[[2.21,2.62,.03,.282],[3.07,2.94,-.24,.197],[3.64,3.93,-.53,.006]]),[shell,brass,ivory],9,4)
  kit.line(reflect(d,[[1.31,1.38,.97,.033],[1.47,1.96,.88,.06],[2.26,2.74,.42,.069],[2.54,3.93,-.29,.046],[2.09,4.89,-.88,.009]]),amber)
  for(let i=0;i<5;i++){
   const l=i*.101
   sweep(b,[[1.12+l*.51,1.37+l,.45-l*.06],[1.17+l*.51,1.44+l,.45-l*.06]],[.56-.12*l,.55-.12*l],i%2?bronze:brass,14)
  }
  // Layered mane, back to front.
  for(let i=0;i<17;i++){
   const a=i*.106-1,x=1.32*cos(a),y=1.53*sin(a),z=-.11+rnd()*.51
   const L=2.2+.4*cos(i*2.1)+.39*rnd(),dy=1.24*sin(a)
   const ridge=kit.cut(reflect(d,[[x,y,z,.49],[x+.74,y+dy*.5,z+.19,.63],
    [x+L*.66,y+dy*1.24,z-.07,.44],[x+L*.91,y+dy*1.43+.11,z-.41,.23],[x+L,y+dy*1.67+.67,z-.89,.002]]),
   [shell,0x36223c,i%2?0x812025:0x743834,i%2?brass:ember,ivory],8,3,.73)
   kit.line(ridge,i%3?ember:amber,4,2)
  }
  for(let j=0;j<5;j++){
   const x=1.58+.59*j/4,y=2.11+.54*j/4,z=.34-.29*j/4
   kit.cut(reflect(d,[[x,y,z,.42-j*.025],[x+.093,y+.077,z-.036,.421-j*.025]]),j%2?bronze:gold,13,1)
  }
  for(let j=0;j<4;j++)f.ball(...P(1.57+j*.109,.76+.104*j,1.57-.105*j),.049,.063,.067,amber)
  kit.cut(reflect(d,[[.17,1.12,1.63,.19],[.58,1.95,1.27,.216],[.87,2.34,.69,.002]]),[bronze,brass,ivory],7,4)
  kit.line(reflect(d,[[.31,1.12,1.46,.015],[.91,1.31,1.22,.039],[1.56,1.14,.96,.021],[2.16,1.66,.79,.002]]),gold)
  for(let i=0;i<5;i++)scale(b,d*(1.12+i*.21),.54-.37*i,1.19-i*.114,.51,-.97,d*(1.22+i*.13),i%2?shell:0x533345)
  // A tilted socket framing the hot slit pupil, with two sharp brow ridges.
  b.ball(...P(1.01,.37,1.27),.68,.49,.41,shade,16,10)
  sweep(f,[[1,.32,1.66],[1.36,.47,1.6],[1.64,.68,1.36]],[.092,.065,.005],amber)
  sweep(b,[[.44,.34,1.88],[.87,.641,1.65],[1.67,.91,1.37],[2.39,1.57,.96]],[.15,.245,.25,.01],[bronze,brass,0xb84c29],6)
  sweep(b,[[.67,.14,1.68],[1.32,.17,1.61],[2.16,.53,1.27]],[.06,.125,.008],bronze,6)
  b.ball(...P(.45,-.004,3.156),.198,.125,.073,shade,12,7)
  f.ball(...P(.45,-.028,3.21),.113,.052,.037,ember)
  sweep(b,[[.16,-.48,3.03],[.77,-.45,2.87],[1.01,-.43,2.12],[1.12,-.7,1.45]],[.075,.128,.13,.05],bronze)
  for(let i=0;i<7;i++){
   const x=.16+i*.173,z=3-i*i*.035,h=i===3?.79:.27-i*.014
   sweep(b,[[x,-.56,z],[x+.01,-.56-h*.67,z+.072],[x+.03,-.56-h,z]],[i===3?.176:.09,i===3?.071:.045,.006],ivory)
   sweep(j,[[x*.85,.085,z-1.06],[x*.9,.28+(i===5?.385:0),z-1.04]],[.095,.008],ivory)
  }
  sweep(j,[[0,-.18,2.03],[.74,-.17,1.87],[.87,-.19,.49]],[.103,.085,.052],brass)
  for(let i=0;i<4;i++)scale(j,d*i*.2,-.27,1.93-i*.114,.21,-1.27+i*.146,.36*d,bronze)
  const line=Array.from({length:26},(_,i)=>{
   const t=i/25
   return P(.73+5.23*t,-.33-1.24*sin(4.83*t)+.44*sin(9.34*t),2.75+.79*sin(5.94*t)-2.33*t)
  })
  shaft(hair,line,line.map((_,i)=>.093-i*.00345),amber,6)
 }
 for(let i=0;i<5;i++)scale(b,0,1.64-i*.42,1.16+i*.325,.73-.106*i,.98-i*.074,0,i%2?bronze:shell)
 kit.cut([[0,1.41,1.46,.289],[0,2.11,.86,.255],[0,2.9,.38,.01]],[bronze,brass,ivory],9,5)
 pendant(kit,0,1.35,2.06,1.24,.29,amber)
 kit.finish()
 face.add(b.mesh(armor()),f.mesh(fire()))
 jaw.add(j.mesh(armor()),jfire.mesh(fire()))
 whisker.add(hair.mesh(fire()))
}
function paw(d){
 const b=new Batch(),f=new Batch()
 const P=(x,y,z)=>[d*x,y,z]
 shaft(b,[[0,0,-3],[2.43,1.55,-1.22],[3,1.2,1.65],[1.94,-.55,4.2]].map(v=>P(...v)),[1.38,1.45,1.28,.72],shell)
 b.ball(...P(2,-.52,4.38),1.29,.67,1.01,0x3d2433,14,9)
 for(let i=0;i<6;i++){
  const x=2.76-i*.1,y=1.59-i*.31,z=1.97+i*.42
  scale(b,d*x,y,z,1.06-i*.055,1.85-i*.136,d*(1.19-i*.09),i%2?shell:0x483048)
  f.rod(P(x-.47,y+.54,z),P(x+.31,y+.28,z+.44),.073,.039,ember)
 }
 for(let i=0;i<4;i++){
  const x=1.07+i*.585,z=4.66+.38*sin(i),y=-.46-.11*i
  shaft(b,[[x,y,z-.51],[x,y+.13,z+.38],[x-.03,y-.23,z+.88],[x-.19,y-1.1,z+1.36]].map(v=>P(...v)),[.42,.338,.233,.007],[shell,brass,ivory])
  scale(f,d*x,y+.06,z+.865,.078,.33,0,ember)
 }
 const g=new T.Group()
 g.add(b.mesh(armor()),f.mesh(fire()))
 return g
}
function emberLion(scene,aura){
 const root=new T.Group(),face=new T.Group(),jaw=new T.Group(),hair=new T.Group()
 scene.add(root);root.position.set(0,0,-10.4)
 root.add(face);face.add(jaw,hair);jaw.position.set(0,-.78,1.09)
 const attach=forge(ember),sparks=moteField(root,amber,ember,227)
 skull(face,jaw,hair,attach)
 const blink=iris(attach,face,aura,1.03,.359,1.73,.897,0xff9f1f,0xffefa2,amber)
 const herald=attach(root)
 for(const d of both){
  herald.cut(reflect(d,[[.09,.44,2.08,.04],[1.21,1.07,1.85,.17],[2.47,1.63,1.44,.169],[3.32,2.32,.88,.03]]),[gold,bronze,gold],9,4)
  for(let i=0;i<8;i++){
   const t=i/8
   herald.b.ball(d*(.34+2.81*t),.424+1.49*t,2.26-.77*t,.134,.14,.131,i%2?brass:bronze,10,7)
  }
 }
 pendant(herald,0,.21,2.14,1.41,.431,ember)
 herald.finish()
 const b=new Batch(),f=new Batch()
 b.ball(0,.1,-2.1,4.81,5.83,3.14,shell,24,16)
 b.ball(0,3.01,-1.53,2.69,3.6,2.15,shell,20,14)
 for(let i=0;i<6;i++){
  const y=3.68-i*.83
  for(const d of both){
   const x=d*(1.72+i*.22)
   for(let l=0;l<3;l++){
    const a=1.08+l*.99+i*.09
    scale(b,d*a,y-l*.06,1.42-.114*a*a,.69,1.17,d*(.49+l*.32),l===1?0x482941:shell)
   }
   f.rod([0,y-1,1.78],[x,y,1.08],.049,.011,ember)
  }
  scale(b,0,y-.91,1.47,.92,.95,0,i%2?0x512333:0x763634)
 }
 root.add(b.mesh(armor()),f.mesh(fire()))
 const hands=both.map(d=>{const a=paw(d);root.add(a);return a})
 const wings=part(root),flames=attach(wings)
 for(const d of both)for(let i=0;i<8;i++){
  const y=-.6+i*.54,x=3.26-.16*i
  const ridge=flames.cut(reflect(d,[[x,y,-1.23,.73],[x+1.75,y+1.12,-1.55,.55],
   [x+3.61,y+1.43+.21*i,-2.08,.45],[x+4.08,y+2.22+.39*i,-2.28,.267],[x+4.46,y+3.14+.43*i,-2.57,.01]]),
   [shell,0x6d2431,bronze,ember,ivory],7,4,.64)
  flames.line(ridge.map(([x,y,z,w])=>[x,y,z+.086,w*3.47]),i%2?amber:ember)
 }
 flames.finish()
 const core=aura(face,0,-.84,2.98,3.1,0xff4206,.9)
 const light=new T.PointLight(0xff5e11,11,6)
 face.add(light);light.position.set(0,-1.1,3.48)
 return (g,t,menu,fall)=>{
  attach.pulse(g,t,fall)
  const {h,tell,rage,slam,look,flinch,shut}=gesture(g,t,menu,fall)
  const breathe=.18*sin(t*1.7)
  const cross=h?.kind==='cross'?tell:0
  const sun=h?.kind==='sun'?tell:0
  wings.visible=(g.phase>0||g.tier>=2||rage>.71)&&fall<1
  wings.scale.set(.85+.064*rage,(.76+.11*rage+.061*sin(1.56*t))*(1-.79*fall),1)
  face.position.set((menu?1.01:1.94)*look,4.19+breathe+.66*rage-1.26*slam-1.41*fall,1.15+.41*sin(t)-rage*.68+slam*1.1-flinch*.24)
  face.rotation.set((menu?.15:.37)-rage*.16+.22*slam+.29*fall+.031*flinch,(menu?-.28:.39)*look,.052*sin(.8*t))
  jaw.rotation.x=.22+.065*cos(t*1.76)+.39*rage+.17*slam-.21*fall
  hair.rotation.z=.055*cos(2*t)
  hair.rotation.x=.084*sin(1.74*t)
  face.rotation.x-=.21*sun
  hair.rotation.x-=.18*sun
  jaw.rotation.x+=.099*sun
  core.scale.setScalar(2.56+rage*2.7+sin(5*t)*.2)
  core.material.opacity=.77-.61*fall
  light.intensity=8+rage*17+g.flash*62
  light.color.setHex([0xff5e11,0xff3818,0xff278b][g.phase])
  core.material.color.copy(light.color)
  blink(shut,rage);sparks(t,rage,fall)
  for(let i=0;i<2;i++){
   const p=hands[i],lift=.28*sin(1.26*t+i*2.42)+rage*(h?.kind==='claw'?1.26:.35)
   p.position.set(both[i]*3.21,1.69+lift-slam*.71-fall*.91,-1.82+.33*cos(t+i))
   p.rotation.x=-.14*lift
   p.rotation.y=-both[i]*cross*.41
   p.rotation.z=both[i]*cross*.33
   p.position.x-=both[i]*1.33*cross
  }
 }
}

// Keep a single active rig. Previously visited guardians remain part of the
// scene for the normal cave disposal pass, without issuing hidden draw calls.
export function guardian(scene,aura){
 const rigs=[],factories=[emberLion,rime,storm,eclipse]
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 let current=null,fallAt=null
 return (g,t,menu)=>{
  const key=Number.isInteger(g.boss)&&factories[g.boss]?g.boss:0
  if(current?.key!==key){
   if(current)current.group.visible=false
   if(!rigs[key]){
    const group=part(scene),update=factories[key](group,aura)
    group.name='镇妖窟 · '+['烬麟','玄霜螭','雷翎鸾','蚀月魇'][key]
    rigs[key]={key,group,update}
   }
   current=rigs[key];current.group.visible=true
   fallAt=null
  }
  if(g.done==='win')fallAt??=t
  else fallAt=null
  const f=fallAt===null?0:reduced?1:clamp((t-fallAt)*1.37)
  // A fractured seal lowers the guard visibly during the damage window.
  const stagger=clamp((g.stagger||0)*1.9)
  const drop=f*f*(3-2*f)
  current.group.position.y=-.48*stagger*(1-drop)
  current.group.rotation.z=stagger*(reduced?.028:.056*sin(t*3.6))*(1-drop)
  current.update(g,reduced?.92:t,menu,drop)
 }
}

