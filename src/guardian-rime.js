import * as T from 'three'
import {clamp,random} from './atlas.js'
import {part,forge,iris,reflect,sides,gesture,moteField,pendant,white,gold} from './guardian-art.js'
const {sin,cos,PI}=Math
const glacier=0x83edff,moon=0xdfffff,teal=0x06788f,deep=0x082757,pearl=0xfbffff
// The single coil is fitted along a spline from the skull socket to the fin.
// Inset scales use a staggered two-row pitch, with separate fins on the silhouette.
function river(root,attach){
 const tail=part(root)
 const {cut,line,finish}=attach(tail)
 const pts=[
 [0,4.13,.85,1.32],[2.91,4.76,-.48,1.42],[5.33,4.11,-.77,1.33],
 [6.37,2.18,.27,1.19],[5.21,.72,1.77,1.23],[2.18,.09,2.29,1.19],
 [-1.93,.06,2.47,1.24],[-4.98,.96,2.19,1.16],[-6.05,3.41,.51,1.04],
 [-5.48,5.58,-1.74,.91],[-6.42,6.81,-2.72,.72],[-8.32,6.48,-3.14,.55],
 [-9.08,5.01,-3.04,.36],[-8.87,3.83,-2.67,.26],[-9.93,2.13,-1.54,.07]]
 cut(pts,[0x114267,0x087c98,0x0b6583,0x091a49,teal,deep,0x065b66,glacier],42,12,1,(color,t,u,v,k)=>{
  color.multiplyScalar(k%3===1?1.05:.86)
 })
 const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.48)
 const frame=(u,offset=1)=>{
  const t=clamp(u),index=t*(pts.length-1),i=Math.min(pts.length-2,Math.floor(index)),p=path.getPoint(t)
  const r=(pts[i][3]+(pts[i+1][3]-pts[i][3])*(index-i))*offset,dir=path.getTangent(t),normal=new T.Vector3(dir.y,-dir.x,0).normalize()
  return [p.x+normal.x*r,p.y+normal.y*r,p.z,dir.x,dir.y,r]
 }
 const rnd=random(241)
 for(let i=0;i<41;i++){
  const t=.035+i*.021
  const [x,y,z,dx,dy,r]=frame(t,-.86),length=(.64+rnd())*r
  cut([[x,y,z+.13,.29*(-r)],[x+dy*length*.47+dx*.58,y-dx*length*.47+dy*.58,z,.24*(-r)],
    [x+dy*length+dx*1.1,y-dx*length+dy*1.1,z-.12,.009]],[deep,teal,i%2?glacier:pearl],6,2,.62)
 }
 for(const side of sides){
  const lace=[]
  for(let i=0;i<113;i++){
   const [x,y,z,dx,dy,r]=frame(i/112,.71*side)
   lace.push([x,y,z+Math.abs(r)*1.09,.029])
  }
  line(lace,glacier,5,1)
 }
 for(const d of sides){
  for(let i=0;i<6;i++){
   const u=1.66-.39*i
   const tip=[-10.76-1.84*d*cos(u),1.89-1.94*sin(u),-1.06-.65*d,.002]
   cut([[-8.8,4.31,-2.95,.2],[-9.42-d*.43,2.63,-1.98,.53],tip],[deep,teal,i%3?glacier:gold],7,3,.42)
  }
 }
 const [coil]=finish()
 const m=coil.material=coil.material.clone()
 m.onBeforeCompile=shader=>{
  shader.fragmentShader='varying vec2 bodyUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 cell=bodyUV*vec2(19.,77.);
   vec2 drift=vec2(fract(cell.x+.5*floor(cell.y))-.5,fract(cell.y));
   float arc=drift.y-.94+drift.x*drift.x*1.72;
   vec2 flank=vec2(fract(cell.x+.5*floor(cell.y-.5))-.5,fract(cell.y-.5));
   float counter=flank.y-.94+flank.x*flank.x*1.72;
   float edge=1.-smoothstep(.017,.073,abs(arc));
   float scallop=(1.-smoothstep(.36,.42,abs(drift.x)))*step(.03,bodyUV.y);
   vec3 ice=vec3(.12,.72,.96);
   outgoingLight=outgoingLight*(.62+.18*drift.y+.12*flank.y)+ice*(.46*edge*scallop+.06*drift.y)+.19*diffuseColor.rgb;
   outgoingLight+=vec3(.8,.92,1.)*.22*(1.-smoothstep(.012,.064,abs(counter)))*(1.-smoothstep(.36,.42,abs(flank.x)));
   #include <opaque_fragment>`)
  shader.vertexShader='varying vec2 bodyUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbodyUV=uv;')
 }
 return tail
}
export function rime(scene,aura){
 const root=part(scene,0,0,-11.25),head=part(root),jaw=part(head,0,-.58,1.19)
 const build=forge(glacier),body=river(root,build),kit=build(head),{b,f,line,cut,finish}=kit
 const under=build(jaw),whisk=part(head),hair=build(whisk)
 // Long jade muzzle, incisors and small horns growing along the ridge.
 b.ball(0,.15,0,1.88,1.56,1.77,teal,38,21)
 b.ball(0,-.27,1.5,.87,.81,1.36,0x296b8c,27,17)
 b.ball(0,-.33,2.44,1.03,.49,1.01,0x8edffc,28,15)
 b.ball(0,-.23,3.08,.87,.415,.59,deep,26,14)
 under.b.ball(0,-.15,1.12,.94,.39,1.38,0x499fc9,28,13)
 under.f.ball(0,.072,1.09,.79,.137,1.21,0x118ad6)
 under.b.ball(0,-.4,1.62,.68,.24,.77,white,24,12)
 const eyes=iris(build,head,aura,.924,.35,1.41,1.06,0x39fcff,0xffffcc,white)
 for(const d of sides){
  const sweep=(pts,c,...params)=>cut(reflect(d,pts),c,...params)
  const glow=(pts,c,...params)=>line(reflect(d,pts),c,...params)
  sweep([[.44,.39,1.94,.065],[1.09,.78,1.54,.29],[1.87,.84,.99,.26],[2.81,1.89,.08,.001]],[deep,glacier,moon],10,4)
  glow([[.51,.36,1.99,.02],[1.09,.63,1.83,.039],[1.89,.72,1.2,.043],[2.72,1.8,.23,.005]],gold)
  sweep([[.56,.11,1.82,.03],[1.33,-.14,1.44,.185],[2.17,.17,.88,.129],[2.92,.72,.3,.005]],[teal,deep,glacier])
  for(let i=0;i<10;i++){
   const a=1.03-i*.209,r=.95+sin(i*2.2)*.23
   const p=[[1.41,.19+.58*sin(a),.25,.28],[2.42,1.9*sin(a),.045,.47],
   [3.17+cos(a)*.36,2.89*sin(a),-.23,.34],[2.18+(2.41*r)*cos(a),3.53*sin(a)+.24,-1.31,.002]]
   const mark=sweep(p,[deep,teal,i%2?0x41bbe3:0x83f6ff,moon],7,3,.77)
   line(mark,i%3?0x9beeff:gold,4,2)
  }
  // Ice antlers have multiple branches and two sets of gilt collars.
  sweep([[.94,.99,-.08,.59],[1.55,1.82,-.44,.436],[2.15,2.45,-.91,.322],
    [2.27,3.08,-1.19,.24],[2.78,3.79,-1.42,.171],[3.46,4.47,-1.38,.012]],[deep,glacier,white],9,4)
  sweep([[2.1,2.51,-.91,.24],[2.95,2.57,-1,.19],[3.62,3.31,-1.31,.013]],[teal,moon],8,4)
  sweep([[2.35,3.06,-1.17,.18],[1.78,3.84,-1.01,.165],[1.72,4.21,-.83,.01]],[teal,moon],8,4)
  sweep([[1.1,1.21,-.13,.605],[1.46,1.75,-.46,.518]],[gold,0x70664f,gold],14,6)
  glow([[1.39,1.62,.13,.02],[2.19,2.48,-.57,.062],[2.36,3.1,-.92,.05],[2.84,3.78,-1.18,.033],[3.44,4.45,-1.34,.01]],moon)
  f.ball(d*.49,-.156,3.557,.135,.093,.068,0x52ddff)
  sweep([[.04,-.56,3.51,.057],[.6,-.59,3.31,.089],[1.01,-.63,2.6,.17],[.95,-.78,1.27,.17],[1.63,-1.06,.61,.02]],[gold,white,gold])
  for(let i=0;i<6;i++){
   const x=.16+.161*i,z=3.26-i*i*.041,h=i===3?.79:.24
   sweep([[x,-.58,z,i===3?.142:.103],[x+.031,-h*.58-.58,z+.011,.079],[x+.028,-h-.58,z-.127,.005]],pearl,9,2)
   if(i!==3)under.cut(reflect(d,[[x*.96,.095,z-1.13,.092],[x,.36+(i===5?.4:0),z-1.14,.007]]),pearl,7,1)
  }
  const strand=[[.59,-.32,3.49,.09],[1.68,-.6,3.57,.077],[2.99,-1.45,3.63,.065],[4.91,-1.53,2.78,.044],[5.48,-.47,1.91,.036],[5.33,.48,1.41,.03],[6.13,1.22,.61,.005]]
  hair.line(reflect(d,strand),[white,gold,glacier],7,6)
  for(let i=0;i<6;i++){
   const x=.13+i*.115,l=1.47-i*.175
   under.cut(reflect(d,[[x,-.31,1.98-i*.17,.185],[x+.14,-.67,2.16-i*.21,.218],[x+.34,-.79-l,1.67-i*.29,.004]]),[0x8dd8ec,0x168db1,moon],8,3,.39)
  }
 }
 cut([[0,.41,1.84,.029],[0,1.02,1.49,.57],[0,1.69,.64,.37],[0,2.71,-.18,.02]],[deep,teal,moon],9,3,.61)
 pendant(kit,0,1.09,1.88,1.18,.273,glacier)
 finish();hair.finish();under.finish()
 const collar=part(root),neck=build(collar)
 neck.cut([[0,4.23,.03,1.16],[.88,3.61,.41,1.34],[2.61,3.71,.18,1.46],[4.05,3.84,-.44,1.11]],[deep,0x0c5a69,deep],21,5)
 for(let i=0;i<6;i++){
  const x=.69+i*.56
  neck.cut([[x,4.28,1.01,.17],[x+.13,3.19,1.55,.383],[x+.28,2.71,1.08,.31],[x+.19,2.47,.43,.13]],[teal,0x7bafdf,glacier,white],7,4,.73)
 }
 neck.finish()
 const breath=aura(head,0,-.82,3.18,4.2,0x16baff,.62)
 const light=new T.PointLight(0x29faff,51,7.8);head.add(light);light.position.set(.03,-1.1,3.96)
 const ice=part(root),cluster=build(ice)
 for(let i=0;i<11;i++){
  const a=.53*i-2.6,r=5.76
  const p=[r*sin(a),r*cos(a),0]
  const q=(d,z,w)=>[p[0]+d*sin(a),p[1]+d*cos(a),z,w]
  cluster.cut([q(-.71,0,.01),q(-.14,.3,.32),q(.14,.23,.36),q(1.22,-.23,.01)],[teal,glacier,moon],5,2)
  cluster.line([q(-.36,.47,.01),q(0,.68,.065),q(.91,.16,.01)],pearl,4)
 }
 cluster.finish()
 const mist=moteField(root,moon,glacier,1032)
 return (g,t,menu,fall)=>{
  build.pulse(g,t,fall)
  const {h,tell,rage,look,shut,flinch,slam}=gesture(g,t,menu,fall)
  const breathe=sin(1.42*t)
  // The coil visibly tightens ahead of the inward wave. For a spring, the
  // dragon leans over the chosen sanctuary without obscuring the ground.
  const coil=h?.kind==='ice'?tell:0,spring=h?.kind==='spring'||h?.kind==='ward'?tell:0
  const side=clamp((h?.shapes?.[0]?.x||0)*.43,-1,1)
  body.scale.set(1-coil*.12,1+.067*coil,1+.11*coil)
  body.rotation.y=.17*coil
  collar.rotation.z=.07*coil
  collar.position.set(.49*look,.23*breathe-.44*fall,0)
  body.rotation.z=.052*sin(.92*t)
  body.position.set(.52*sin(.83*t),.23*breathe-.4*fall,0)
  head.position.set(1.34*look+.58*sin(.91*t),4.19+.37*breathe+.78*rage-.86*slam-1.35*fall,1.32+.34*cos(t)-rage*.66+1.44*slam-.27*flinch)
  head.rotation.set((menu?.085:.245)+.27*fall-.19*rage+.15*slam+.064*flinch,(menu?-.26:.38)*look,.056*sin(t*1.16))
  jaw.rotation.x=.211+.052*sin(t*2)+.44*rage+.091*slam+flinch*.076-.19*fall
  whisk.rotation.set(.136*sin(t*1.13),.045*cos(t*1.41),.061*cos(t*1.21))
  head.rotation.x+=.33*spring
  head.rotation.z+=.16*coil
  head.position.x+=side*.75*spring
  head.position.y-=.72*spring
  whisk.rotation.x-=.29*coil
  light.intensity=9+rage*18+16*flinch
  eyes(shut,rage)
  breath.material.opacity=.35+rage*.28-.31*fall
  ice.position.set(0,3.67,-1.43)
  ice.scale.setScalar(1+.11*rage-.32*coil)
  ice.rotation.z=t*.21+coil*1.22
  ice.visible=!fall&&(rage>.3||g.tier>1)
  mist(t,rage,fall)
 }
}

