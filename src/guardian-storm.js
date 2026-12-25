import * as T from 'three'
import {clamp,random} from './atlas.js'
import {forge,part,reflect,sides,iris,pendant,gesture,moteField,gold,ink,white} from './guardian-art.js'
const {sin,cos,pow}=Math
const cyan=0x54edff,lightning=0xbfffff,sun=0xffda78,blue=0x164497,midnight=0x091938,green=0x09ada9

function flight(attach,torso,d){
 const hinge=part(torso,d*.91,.57,-.68)
 const {cut,line,b,f,finish}=attach(hinge)
 const plume=(pts,c,i)=>{
  const rib=cut(reflect(d,pts),c,8,3,.28,(color,t,u,v,k)=>{
   const barb=k===6||k===2
   color.multiplyScalar(barb?.49:k===1?1.22:.93)
  })
  const shaft=rib.map(([x,y,z,w],j)=>[x,y,z+.032,Math.max(.002,(1-j/(rib.length-1))*.042)])
  line(shaft,i%2?0x589fed:sun,4,3)
  const [x,y,z]=rib[2],[a,h]=rib[3]
  for(const side of sides){
   for(let j=1;j<=4;j++){
    const t=.035*j+.04,speed=.35+.08*j
    const dx=x+(a-x)*t,dy=y+(h-y)*t
    b.rod([dx,dy,z+.022],[dx+d*speed,dy+side*(.46-j*.025),z-.109],.019,.002,i%4?cyan:gold,4,false)
   }
  }
 }
 // Each layer grows from a different line along the elbow.
 for(let i=0;i<13;i++){
  const u=i/12
  const x=9.3-3.84*pow(u,1.36),y=5.32-9.2*u
  plume([[1.06-u,1.36-2*u,-.21,.29],[3.06-u*1.65,2.14-3.58*u,-.06,.87-i*.017],
    [x*.65,y*.62+.54-.83*u,.12,.8],[x*.89,y*.86-.19,.083,.38],[x,y,-.28,.002]],
    [midnight,blue,i%3===0?green:0x185997,i%3?0x90bdff:gold,0xfcffff],i)
 }
 for(let i=0;i<10;i++){
  const u=i/9,x=6.98-2.56*u*u,y=4.41-7.87*u
  plume([[.13,1.56-u*2.03,.1,.37],[1.78-u*.41,2.23-u*4,.29,.64],[x*.65,y*.72+.23,.42,.77],
   [x*.87,y*.9-.14,.53,.38],[x,y,.31,.003]],[midnight,0x122866,0x1366a2,0x11a8d1,lightning],i+1)
 }
 for(let i=0;i<8;i++){
  const u=i/7,x=5.46-2.38*u*u,y=3.8-6.76*u
  const p=[[.07,.71-u*1.56,.47,.33],[1.42-u*.31,1.41-2.91*u,.74,.62],
   [x*.61,y*.69+.12,.86,.58],[x*.81,y*.84+.18,.84,.34],[x,y,.64,.001]]
  plume(p,[midnight,0x30317f,green,0x73ebfd,sun],i)
  const ex=d*x*.61,ey=y*.69+.12
  b.ball(ex,ey,1.01,.31,.23,.1,gold,10,6)
  b.ball(ex,ey,1.08,.256,.158,.08,midnight,9,6)
  f.ball(ex,ey,1.155,.166,.094,.043,cyan,9,5)
 }
 // Hammered golden leading edge and three forked pinions.
 cut(reflect(d,[[0,0,.46,.76],[1.31,1.4,.91,.49],[2.97,2.74,1.07,.34],[5.37,3.75,.9,.15],[7.59,5.91,.31,.012]]),[blue,green,gold,0xbd6e30,white],8,4,.65)
 line(reflect(d,[[.13,.42,1.01,.065],[1.48,1.45,1.37,.051],[2.97,2.74,1.31,.062],[5.37,3.75,1.04,.046],[7.59,5.91,.36,.003]]),sun)
 for(let i=0;i<3;i++){
  const x=1.2+i*.84
  cut(reflect(d,[[x,x*.84+.37,.51,.24],[x+.24,x*.98+1.07,.68,.23],[x+.9,x*.85+2.2,.34,.009]]),[gold,white],8,3)
 }
 finish()
 return hinge
}
function bolts(parent,d){
 const wires=[0,1,2].map(j=>{
  const n=24,pts=new Float32Array((n+1)*3)
  const rnd=random(127+45*j+d)
  for(let i=0;i<=n;i++){
   const t=i/n
   pts[i*3]=d*(.71+t*7.18)
   pts[i*3+1]=sin(t*5.47)*.68+t*(4.69-1.52*j)+.18+(rnd()-.5)*1.19
   pts[i*3+2]=1.24+t*.26
  }
  const curve=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>new T.Vector3().fromArray(pts,i*3)),false,'catmullrom',.11)
  const wire=new T.Mesh(new T.TubeGeometry(curve,n,.034,4,false),new T.MeshBasicMaterial({color:lightning,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}))
  parent.add(wire)
  return wire
 })
 return (t,charge)=>{
  wires.forEach((wire,i)=>{
   const phase=sin(21*t+i*2.94)
   wire.visible=charge>.39&&phase>-.49
   if(wire.visible){
    wire.rotation.x=.21*phase
    wire.material.opacity=clamp((phase+.39)*charge*.99)
   }
  })
 }
}
export function storm(scene,aura){
 const root=part(scene,0,0,-11.4),body=part(root),head=part(body),jaw=part(head,0,-.4,1.48)
 const attach=forge(cyan),kit=attach(body),h=attach(head),lower=attach(jaw)
 const {b,cut,line,finish}=kit
 const wings=sides.map(d=>flight(attach,body,d))
 const boltsFX=wings.map((wing,i)=>bolts(wing,sides[i]))
 // The folded tail reaches into the lava; each vane twists as the bird hovers.
 const streamers=[-1,0,1].map(i=>part(body,.11*i,-1.49,-1.18))
 const vaneGroups=streamers.map(attach)
 for(let i=-4;i<=4;i++){
  const strip=vaneGroups[1+Math.sign(i)],d=i*.96
  const rib=strip.cut([[i*.19,0,0,.32],[d*.58,-1.6,-.44,.51],[d*1.13,-3.84,-1.03,.61],[d*1.61,-4.07,-1.4,.41],[d*1.96,-3.57,-1.8,.008]],
   [midnight,green,blue,i%2?cyan:gold,white],7,4,.42)
  strip.line(rib,i%2?cyan:sun,5,4)
 }
 vaneGroups.forEach(v=>v.finish())
 b.ball(0,0,0,1.75,2.47,1.46,midnight,32,23)
 b.ball(0,.81,.58,1.35,1.79,1.16,green,26,22)
 for(const d of sides){
  for(let i=0;i<6;i++){
   const y=.88-i*.48
   for(let j=0;j<3;j++){
    const x=.17+j*.51,r=1-.076*i
    const p=reflect(d,[[x*r,y+.17,1.31-.18*j,.09],[x+.48,y-.24,1.68-.21*j,.32],
     [x+.74,y-.62,1.65-.23*j,.39],[x+(1.13-.096*i),y-1.11+.085*j,1.54-.27*j,.003]])
    const shaft=cut(p,[midnight,blue,j===1?green:0x1885ab,i%3?cyan:gold],7,2,.53)
    if(j%2===0)line(shaft,j===2?gold:lightning,4)
   }
  }
  // Folded legs and hooked gilded talons.
  cut(reflect(d,[[.89,-.83,.12,.58],[1.46,-1.72,1.26,.45],[1.67,-2.79,1.75,.23]]),[midnight,blue,gold],11,4)
  for(let i=-1;i<=1;i++){
   const x=1.69+.39*i
   cut(reflect(d,[[1.67,-2.57,1.66,.2],[x,-2.91,2.14,.16],[x,-3.13,2.27,.112],[x-.05,-3.43,2.02,.012]]),[gold,0xf8e1b7,ink],7,3)
  }
 }
 pendant(kit,0,-.73,1.98,1.85,.48,0x51eaff)
 finish()
 // Profile of a hunting falcon. The upper bill curls below the mobile lower mandible.
 h.b.ball(0,.13,.14,1.48,1.49,1.32,midnight,32,20)
 h.b.ball(0,.33,1.01,1.19,1.18,.83,blue,30,23)
 h.cut([[0,.57,1.41,.53],[0,.12,2.12,.73],[0,-.18,2.61,.45],[0,-.73,2.88,.265],[0,-1.12,2.56,.006]],
   [0xb36b29,gold,0xffe2a7,0xbb5c26,ink],10,4,.85)
 lower.b.ball(0,-.04,.48,.61,.33,.74,0xd17c36,20,13)
 lower.f.ball(0,.11,.48,.53,.127,.73,0xff8434,16,10)
 const eyes=iris(attach,head,aura,.89,.39,1.49,.98,0xffaf28,0xfff7b6,sun)
 for(const d of sides){
  for(let i=0;i<9;i++){
   const a=i/8
   const p=reflect(d,[[.68,.31-a*.41,.47,.25],[1.26,.74-1.61*a,.76,.47],[1.92,1.18-2.45*a,.48,.44],[2.49,1.51-3.19*a,.13,.28],[3.02-.27*a,2.39-4.4*a,-.61,.003]])
   const keel=h.cut(p,[midnight,blue,i%2?green:0x218ac7,i%3?lightning:sun,white],8,3,.62)
   h.line(keel,i%2?0x256eb2:sun,4)
  }
  h.cut(reflect(d,[[.28,.39,1.93,.12],[.96,.81,1.73,.234],[1.62,.99,1.15,.234],[2.18,1.71,.29,.016]]),[gold,sun,white],8,3)
  h.line(reflect(d,[[.45,.31,1.98,.012],[1.01,.67,1.91,.044],[1.58,.87,1.36,.041],[2.18,1.71,.39,.01]]),sun)
  h.cut(reflect(d,[[.66,.086,1.81,.05],[1.13,-.013,1.46,.166],[1.71,.12,1.21,.14],[2.22,.49,.64,.009]]),[gold,white,cyan],8,3)
  h.b.ball(d*.43,.19,2.53,.119,.067,.045,0x481528)
 }
 // Crown fans into five eye-spotted pennants.
 for(let i=-2;i<=2;i++){
  const x=i*1.03,y=3.93-.34*Math.abs(i)
  const p=[[i*.24,1.16,.12,.24],[i*.53,2.06,-.41,.33],[x*.81,y-.55,-.38,.41],[x,y,-.21,.33],[x*.97,y+.71,-.27,.002]]
  h.cut(p,[green,midnight,blue,cyan,sun],8,3,.37)
  h.line([[i*.24,1.16,.28,.042],[i*.53,2.06,-.28,.029],[x*.81,y-.55,-.21,.051],[x,y,-.07,.002]],sun)
  h.b.ball(x,y,-.12,.23,.34,.094,gold,14,8)
  h.b.ball(x,y,-.046,.163,.269,.08,midnight,12,8)
  h.f.ball(x,y,.017,.083,.173,.053,cyan,12,8)
 }
 pendant(h,0,1.11,1.84,1.31,.31,cyan)
 h.finish();lower.finish()
 const core=aura(body,0,-.73,2.28,3.46,0x16dfff,.67)
 const light=new T.PointLight(0x3acfff,28,8.1)
 body.add(light);light.position.set(0,-.61,3.09)
 const sparks=moteField(root,cyan,sun,423)
 return (g,t,menu,fall)=>{
  attach.pulse(g,t,fall)
  const {h,q,tell,rage,look,flinch,shut,slam}=gesture(g,t,menu,fall)
  const flap=sin(t*1.82),beat=cos(t*1.82)
  const wheel=h?.kind==='wheel'?tell:0,bolt=h?.kind==='bolt'||h?.kind==='echo'?tell:0
  const roll=.26*wheel*sin(5.2*q)
  const flank=clamp((h?.shapes?.[0]?.x||0)*.48,-1,1)
  body.position.set(look*.85,3.42+.34*beat+.31*rage-1.01*fall-.91*slam,.07+.31*sin(t)+slam*.74-.41*flinch)
  body.rotation.set(.024*beat-.15*rage+.19*slam+.09*fall,.093*look,.033*flap)
  head.position.set(.47*look,1.51+.079*flap+.26*rage-.34*fall,1.23+.12*sin(2.43*t))
  head.rotation.set((menu?.008:.17)+.037*beat-.12*rage+.34*fall+.14*flinch,look*(menu?-.34:.29),.085*flap)
  jaw.rotation.x=.16+.54*rage+.046*beat+.21*slam
  // Banking into the wheel telegraphs its rotation. A bolt is cast with
  // one raised wing and answered on the opposite side for the echo.
  body.rotation.z+=roll
  head.rotation.z-=.77*roll
  head.rotation.x+=.19*bolt
  eyes(shut,rage)
  for(let i=0;i<2;i++){
   const d=sides[i]
   wings[i].rotation.set(-.17*beat,d*(.11*beat-.09*rage),d*(.123*flap+.13*rage-.34*slam-.56*fall))
   const lead=(h?.kind==='echo'?-1:1)*(flank<0?-1:1)
   wings[i].rotation.z+=lead*.23*bolt-d*.16*wheel
   wings[i].rotation.y-=d*(.34*bolt+.22*wheel)
   boltsFX[i](t,rage+(g.tier>2?.28:0)+bolt*.4)
  }
  streamers.forEach((v,i)=>v.rotation.set(.25*sin(t+i*.739),.098*beat,.129*sin(t*.77+i*.71)))
  core.scale.setScalar(3.25+rage*1.96)
  light.intensity=11+29*rage+26*flinch
  sparks(t,rage,fall)
 }
}

