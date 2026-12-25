import * as T from 'three'
import {TAU,clamp} from './atlas.js'
import {forge,part,reflect,sides,iris,pendant,gesture,moteField,gold,ink,white} from './guardian-art.js'
const {sin,cos,PI,abs}=Math
const abyss=0x161333,indigo=0x302256,violet=0x754edf,rose=0xf260c3,blush=0xffcbdf,moon=0xfff5dc
// An inlaid crescent rather than a transparent disk, so the face is never covered.
function crescent(kit,x,y,z,r,d,color=gold){
 const arc=Array.from({length:13},(_,i)=>{
  const a=TAU*.329*(i/6-1)
  return [x+r*sin(a),y-d*r*cos(a),z,Math.max(.004,r*.23*(1-abs(i/6-1)**1.4))]
 })
 kit.cut(arc,color,8,2,.56)
 kit.line(arc.map(([x,y,z,u])=>[x,y,z+u*.59,.25*u]),moon,4,2)
}
function tailFan(base,attach,index){
 const theta=[0,.52,.92,1.37,1.83][Math.abs(index)]*Math.sign(index)
 const tail=part(base,index*.31,.12-.19*abs(index),-1.43)
 const {cut,b,f,line,finish}=attach(tail)
 const k=abs(index),dx=index<0?-1:1
 const span=8.83-(k===0?.17:k===1?.69:.16)+.38*sin(k)
 const path=[[0,-.81,0,.52],[-.69*dx,1.97,.31,.89],[-.93*dx,4.01,.4,1.29],[-.32*dx,5.88,.52,1.37],[.53*dx,span-1.62,.97,.97],[.76*dx,span-.82,1.21,.57],[.32*dx,span+.31,1.31,.014]]
 cut(path,[abyss,indigo,abyss,violet,indigo,rose,blush],18,5,.79,(c,t,x)=>c.multiplyScalar(.93+.082*cos(x*42+t*3)))
 const locking=[[-.921,1.98,.89,.01],[-1.44,3.89,1.28,.031],[-1.19,5.73,1.42,.053],[-.43,6.69,1.46,.031],[-.046,7.08,1.52,.002]]
 line(reflect(dx,locking),[violet,rose,moon],5,3)
 for(const side of sides){
  for(let j=0;j<8;j++){
   const phase=j/7,x=dx*(-.94+phase*1.33)+side*.88,y=3.39+j*.44
   const rib=cut([[x,y,.52,.17],[x+side*.29,y+.38,.74,.31],[x+side*.39+dx*.26,y+.89,.69,.13],[x+dx*.43+side*.28,y+1.41,.49,.005]],
    [abyss,j<4?indigo:violet,j%3?rose:violet],6,2,.66)
   if(j%3===0)line(rib,rose,4,2)
  }
 }
 // Each tail bears one seed of the lunar fire. The dark seed is a real hollow
 // of the frame outlined by narrow pearl-enamel lines.
 const x=dx*.23,y=span-1.83,z=1.77
 b.ball(x,y,z,.33,.66,.121,abyss,18,14)
 for(const d of sides){
  line([[x,y-.61,z+.03,.01],[x+.32*d,y,z+.071,.043],[x,y+.66,z+.04,.015]],[rose,moon,rose],5,4)
 }
 f.ball(x,y,z+.113,.125,.39,.067,rose,12,10)
 f.ball(x-.019,y+.026,z+.144,.058,.25,.055,moon,10,8)
 finish()
 tail.rotation.z=-theta
 return {tail,theta}
}
function paw(d,parent,attach){
 const limb=part(parent,d*1.38,.79,-.14),kit=attach(limb)
 const {cut,b,line,finish}=kit
 cut(reflect(d,[[0,.02,0,.72],[1.35,-.035,.32,.99],[1.64,-1.51,1.28,.64],[1.17,-2.28,2.42,.51]]),[indigo,abyss,violet,indigo],17,5,.88)
 b.ball(d*1.18,-2.39,2.51,.86,.56,.86,abyss,22,14)
 for(let i=0;i<5;i++){
  const y=-1.47+i*.22,z=1.45-i*.24
  const rib=cut(reflect(d,[[1.04,y-.29,z,.27],[1.83,y-.17,z+.28,.39],[2.46,y+.12,z,.28],[2.93,y+.61,z-.18,.002]]),[abyss,indigo,violet,rose],7,3,.55)
  if(i%2===0)line(rib,rose,4)
 }
 for(let i=0;i<4;i++){
  const x=.53+i*.409,z=2.89+.18*sin(i)
  b.ball(d*x,-2.57,z,.252,.27,.42,indigo,13,9)
  cut(reflect(d,[[x,-2.59,z+.19,.147],[x,-2.76,z+.45,.125],[x-.055,-3.19,z+.71,.007]]),[gold,moon,rose],8,4)
 }
 crescent(kit,d*1.23,-2.39,3.31,.32,1)
 finish()
 return limb
}
export function eclipse(scene,aura){
 const root=part(scene,0,0,-11.47),body=part(root),head=part(body),jaw=part(head,0,-.43,1.18)
 const attach=forge(rose),chest=attach(body),h=attach(head),lower=attach(jaw),arms=sides.map(d=>paw(d,body,attach))
 const tails=Array.from({length:9},(_,i)=>tailFan(body,attach,i-4))
 chest.b.ball(0,-.31,-.12,2.11,2.98,1.92,abyss,32,22)
 chest.b.ball(0,1.61,.47,1.53,2.39,1.43,indigo,28,16)
 for(const d of sides){
  // Three layers of the ruff. V-shaped lines converge on the heart pendant.
  for(let i=0;i<8;i++){
   const u=i/7,x=2.96-2.12*u,y=1.83-u*4.29
   for(let j=0;j<2;j++){
    const p=reflect(d,[[.21,y*.59,1.33+j*.37,.33],[.94,y*.91,1.82+j*.15,.68],[x*.91,y-.31,1.92+j*.21,.44],[x+.93-j*.42,y+.69-u*1.25,1.16+j*.39,.008]])
    const shaft=chest.cut(p,[abyss,indigo,j===0?violet:0x9568cc,i%2?rose:blush],7,3,.61)
    if(j===1&&i%2===0)chest.line(shaft,blush,4)
   }
  }
  chest.cut(reflect(d,[[0,-.71,2.63,.053],[.71,-.41,2.57,.103],[1.47,.024,2.41,.093],[2.13,.56,2.07,.022]]),[moon,gold,0xc46b36])
  for(let j=0;j<7;j++){
   const u=j/7
   chest.b.ball(d*(.28+u*1.89),-.77+u*.92,2.61-u*.34,.092,.103,.083,gold)
  }
 }
 pendant(chest,0,-1.28,2.59,1.53,.39,rose)
 chest.finish()
 // Broad temples and a tapered snout keep the muzzle visible when the mask turns.
 h.b.ball(0,.32,0,1.96,1.65,1.54,abyss,36,21)
 h.b.ball(0,.24,.97,1.64,1.29,.99,indigo,30,20)
 h.cut([[0,.64,1.43,.81],[0,-.08,1.83,.89],[0,-.39,2.61,.66],[0,-.33,2.98,.33]],[indigo,indigo,0xabb4f6,white],24,4,.73)
 h.b.ball(0,-.29,2.96,.371,.189,.226,ink,22,13)
 h.b.ball(0,-.38,2.93,.23,.19,.15,ink,18,10)
 h.f.ball(-.137,-.223,3.109,.101,.038,.052,blush,14,8)
 lower.b.ball(0,-.21,.95,.625,.252,.89,0xb3aff2,24,14)
 lower.b.ball(0,-.11,.97,.59,.18,.85,ink,22,11)
 lower.f.ball(0,-.048,1.09,.45,.174,.71,0x9f1467,22,10)
 const ears=[]
 const eyes=iris(attach,head,aura,1.063,.41,1.74,1.104,0xff2594,moon,gold)
 for(const d of sides){
  const ear=part(head,d*1.18,1.21,.06),shell=attach(ear)
  // Outer pinna, rim fold, concha and tufts bending in opposite directions.
  shell.cut(reflect(d,[[0,-.19,0,.59],[.35,.66,.03,.91],[.83,1.37,-.06,.72],[1.48,2.76,-.33,.061],[1.37,3.04,-.47,.003]]),
    [abyss,abyss,indigo,rose,moon],12,4,.62)
  shell.cut(reflect(d,[[.24,.33,.49,.065],[.46,.81,.54,.51],[.82,1.26,.41,.42],[1.36,2.4,.011,.002]]),[indigo,0x763d99,0xfd6284,blush],9,3,.29)
  shell.line(reflect(d,[[-.17,.66,.46,.034],[.29,1.34,.43,.031],[1.06,2.18,.12,.028],[1.47,2.8,-.23,.01]]),gold)
  for(let i=-2;i<=2;i++){
   shell.cut(reflect(d,[[.37+i*.14,.42,.54,.062],[.55+i*.14,.71,.66,.14],[1.01+.17*i,1.29-.093*abs(i),.57,.007]]),[rose,blush],6,2,.48)
  }
  shell.finish()
  ears.push(ear)
  for(let i=0;i<9;i++){
   const u=i/8,x=1.81+.57*sin(u*PI),y=.99-u*1.86
   const tip=reflect(d,[[1.14,y*.81,.86,.23],[x-.37,y,1.11,.41],[x+.24,y+.036,1.34,.39],[x+.94-.39*u,y+.63-.87*u,.91,.008]])
   const rib=h.cut(tip,[indigo,abyss,i>3?0xbaa9fd:violet,i%3?rose:blush],8,3,.61)
   if(i%2===0)h.line(rib,blush,4)
  }
  h.b.ball(d*.294,-.465,2.514,.44,.234,.46,0xffddd2,19,13)
  h.cut(reflect(d,[[.48,-.556,2.78,.119],[.51,-.703,2.79,.097],[.56,-1.031,2.61,.007]]),moon,7,3)
  for(let i=0;i<3;i++){
   const y=-.41-i*.094
   h.line(reflect(d,[[.57,y,2.721,.017],[1.41,y+.08-i*.031,2.51,.021],[2.49,y+.23-.29*i,2.31,.012],[3.55,y+.54-.54*i,1.85,.003]]),blush,4,4)
  }
  // Gold filigree around the tilted eye follows the brow, temple and snout.
  h.cut(reflect(d,[[.47,.38,2.08,.028],[1.11,.84,1.83,.207],[1.82,1.03,1.29,.159],[2.45,1.76,.64,.006]]),[rose,violet,blush],9,3)
  h.line(reflect(d,[[.49,.43,2.12,.017],[1.12,.79,2.02,.041],[1.76,.91,1.57,.048],[2.45,1.76,.74,.006]]),gold)
  h.line(reflect(d,[[.71,.071,2.017,.021],[1.27,.092,1.82,.063],[1.74,.41,1.62,.021],[2.14,.58,1.45,.004]]),rose)
  h.line(reflect(d,[[.37,.96,1.94,.02],[.92,1.32,1.56,.047],[1.55,1.36,1.02,.028],[1.89,1.77,.67,.008]]),blush)
  for(let i=0;i<3;i++)h.f.ball(d*(1.29+i*.161),-.077+.083*i,1.91-i*.131,.053,.079,.049,rose)
 }
 crescent(h,0,1.76,1.61,.57,1,gold)
 pendant(h,0,1.016,2.015,.86,.21,rose)
 h.finish();lower.finish()
 const light=new T.PointLight(0xa838ff,29,8.6)
 head.add(light);light.position.set(-.21,.3,3.69)
 const halo=aura(body,0,-1.29,2.87,3.22,0xff188a,.71)
 const moonlight=aura(head,0,1.09,2.26,1.73,0xff2de5,.53)
 const shade=part(root,0,3.69,1.48)
 const orb=attach(shade)
 for(let i=0;i<6;i++){
  const a=i*TAU/6,x=5.31*cos(a),y=4.53*sin(a),z=sin(a)*1.41
  orb.b.ball(x,y,z,.318,.318,.318,abyss,14,11)
  crescent(orb,x,y,z+.041,.351,1,i%2?rose:gold)
  aura(shade,x,y+.037,z-.11,2.73,0xff39da,.81)
 }
 orb.finish()
 const motes=moteField(root,blush,rose,331)
 return (g,t,menu,fall)=>{
  attach.pulse(g,t,fall)
  const {h,tell,rage,look,flinch,shut,slam}=gesture(g,t,menu,fall),breathe=sin(t*1.59)
  const dream=h?.kind==='moon'?tell:0,shadow=h?.kind==='shadow'?tell:0,fan=h?.kind==='fan'?tell:0
  const follow=clamp((h?.shapes?.[0]?.x||0)*.28,-1,1)
  body.position.set(.68*look,2.71+.12*breathe-.9*fall+.22*rage-.34*slam,0)
  head.position.set(.91*look,1.69+.14*breathe+.53*rage-1.05*slam-.91*fall,2.19+.16*sin(t)-.59*rage+1.19*slam-.29*flinch)
  head.rotation.set((menu?.041:.227)-.19*rage+.27*slam+.24*fall+.126*flinch,look*(menu?-.37:.26),.086*sin(t*.84))
  jaw.rotation.x=.08+rage*.44+slam*.22+.027*breathe
  // The eyes and muzzle track the moving moon before a short recoil. The
  // following shadow snaps the snout back towards the abandoned refuge.
  head.position.x+=follow*(dream*.75+shadow*.38)
  head.position.z+=shadow*.49
  head.rotation.z+=.19*dream-.16*shadow
  head.rotation.y+=follow*.17*dream
  eyes(shut*(1-.45*dream),rage)
  for(let i=0;i<2;i++){
   const flip=sides[i]
   ears[i].rotation.z=flip*(-.13*rage+.071*sin(t*2.4+flip)-.63*fall-.19*flinch)
   ears[i].rotation.x=-.043*breathe-.32*slam
   arms[i].rotation.x=-.19*rage+.28*slam+.093*sin(t*1.16+2.36*i)
  }
  tails.forEach(({tail,theta},i)=>{
   const wave=sin(t*1.56+.82*i)
   tail.rotation.set(.13*wave-.28*rage,.091*sin(t*1.21+.47*i),-theta+.18*wave+.06*rage*theta-.2*fall*theta)
   tail.rotation.z+=.32*dream*theta-.11*fan*theta+.16*shadow*sin(i*1.51)
   tail.rotation.x+=.49*fan
   tail.scale.y=1+.071*sin(t*1.72+.34*i)+.09*rage-.27*fall
  })
  light.intensity=21+29*rage+31*flinch
  halo.material.opacity=.42+.27*rage
  moonlight.scale.setScalar(1.55+rage*.77)
  shade.visible=!fall&&(g.phase>0||rage>.41||g.tier>1)
  shade.rotation.z=t*.46+dream*.86-shadow*.52
  shade.scale.setScalar(1+.12*rage-.36*dream)
  motes(t,rage,fall)
 }
}

