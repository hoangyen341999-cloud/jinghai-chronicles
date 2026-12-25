import * as T from 'three'
import {part,forge,sides,reflect,pendant} from './guardian-art.js'
import {clamp,mix,TAU,smooth,random} from './atlas.js'
import {Batch} from './craft.js'
import {paint} from './sword-garden.js'
const {cos,sin,abs,max,min,pow,PI}=Math
const ink=0x0b081b,steel=0x201a34,tin=0x453659,blue=0x222548,gold=0xe0a054,pale=0xffdfa1,darkGold=0x714433,
 scar=0x891032,wine=0x400e28,hot=0xff2854,blood=0xd81939,amber=0xffab32
function mask(rig,skull,aura){
 const a=rig(skull),{cut,b,f,line}=a
 cut([[0,-2.09,1.23,.21],[0,-1.49,.69,1.08],[0,-.64,.12,1.81],
  [0,.44,-.12,2.08],[0,1.64,-.37,1.64],[0,2.03,-.5,.32]],[steel,ink,steel,blue],32,5,.87)
 cut([[0,-1.86,1.86,.14],[0,-1.03,1.81,.79],[0,-.34,1.78,1.39],[0,.48,1.72,1.55],[0,1.42,1.33,.88]],[ink,ink,steel],22,4,.19)
 // Fluted face plates frame a pair of recessed illuminated slits.
 const locks=[]
 for(const s of sides){
  const stroke=(points,col,n=9,q=3,h=.54)=>cut(reflect(s,points),col,n,q,h)
  const fill=(points,col,n=6,q=3,h=.6)=>line(reflect(s,points),col,n,q,h)
  stroke([[.13,-.24,1.9,.04],[.72,-.08,1.91,.37],[1.32,.07,1.68,.39],[1.98,.32,1.03,.03]],ink)
  fill([[.17,-.24,2.03,.016],[.64,-.18,2.084,.122],[1.11,-.008,1.97,.158],[1.52,.13,1.69,.096],[1.84,.21,1.46,.01]],hot)
  fill([[.24,-.225,2.08,.01],[.81,-.117,2.15,.064],[1.4,.1,1.848,.011]],0xffeea4)
  f.ball(s*.91,-.1,2.174,.073,.151,.058,0xfffec6,10,8)
  aura(skull,s*.91,-.1,2.17,2.08,0xff3308,.81)
  stroke([[.06,-.08,2.052,.064],[.49,.14,2.04,.19],[1.16,.34,1.81,.33],[1.92,.77,1.03,.36],[2.75,1.31,.19,.014]],[gold,tin,steel,ink],9,4,.87)
  stroke([[.1,-.04,2.17,.016],[.65,.188,2.28,.062],[1.33,.34,2.085,.091],[2.2,.77,1.01,.072],[2.78,1.33,.23,.005]],gold)
  stroke([[.32,-.59,1.99,.017],[.92,-.426,2.04,.131],[1.68,-.16,1.65,.24],[2.44,.39,.71,.175],[2.81,.639,.19,.022]],[ink,gold,darkGold,steel],9,4)
  stroke([[.21,-1.94,1.94,.024],[.81,-1.41,1.97,.19],[1.37,-.89,1.81,.413],[2.01,-.39,1.33,.331],[2.65,-.06,.43,.012]],[gold,tin,steel,ink],8,4,.52)
  stroke([[.22,-1.89,2.01,.01],[.78,-1.34,2.15,.065],[1.416,-.92,2.035,.071],[2.16,-.41,1.45,.02]],gold)
  for(let j=0;j<4;j++){
   const z=j*.135,x=.25+j*.135
   stroke([[x,-1.39+.116*j,2.12-z,.013],[x+.18,-.91+j*.092,2.16-z,.085],[x+.36,-.582+j*.043,2.01-z,.02]],j===0?gold:steel,7,3)
   fill([[x+.113,-1.22+.121*j,2.144-z,.015],[x+.199,-.889+j*.104,2.18-z,.018],[x+.385,-.607+j*.058,2.088-z,.002]],hot)
  }
  // Swept horns grow from the frontal ridge. Their branching tines have brass tips.
  const horn=[[1.38,.76,.63,.74],[2.24,1.44,.41,.67],[3.41,1.98,.12,.446],[3.97,3.09,-.48,.326],[3.91,4.07,-1.12,.19],[4.43,5.07,-1.93,.007]]
  stroke(horn,[darkGold,tin,ink,steel,darkGold,gold],16,6,.88)
  stroke([[1.42,1.01,1.21,.119],[2.42,1.44,1.066,.121],[3.41,2.048,.52,.086],
    [3.98,3.09,-.171,.056],[3.92,4.07,-.916,.032],[4.4,5.01,-1.78,.004]],gold,6,4)
  stroke([[2.96,1.851,.11,.257],[3.95,2.05,.05,.248],[4.72,2.61,.26,.122],[5.16,3.47,.699,.006]],[steel,ink,gold],10,4)
  stroke([[3.998,2.73,-.34,.24],[3.446,3.23,-.37,.16],[3.22,3.93,-.4,.004]],[steel,gold])
  for(let j=0;j<4;j++){
   const x=2.02+.235*j,y=1.33+.125*j,u=.687-.064*j
   b.rod([x*s,y,.489-.07*j],[(x+.064)*s,y+.043,.46-.07*j],u,u-.01,j===0?gold:darkGold,13)
  }
  // Temple guards, cheek tassels, and gold lamellae.
  b.ball(s*1.992,-.37,.55,.288,.63,.55,darkGold,12,8)
  pendant(a,s*2.34,-1.49,1.09,1.98,.165,hot)
  for(let j=0;j<5;j++){
   const u=j/4
   stroke([[1.04,-.354-j*.22,.42,.28],[2.03,-.72-j*.36,.24,.43],[2.61+u,-1.58-j*.49,-.84,.27],
    [3.55+u*1.47,-2.09-j*.56,-1.51,.007]],[steel,tin,ink],8,4)
  }
  for(let j=0;j<9;j++){
   const u=j/8
   const group=part(skull,s*(1.14+u*.55),.82-u*1.08,-.39)
   const a=rig(group)
   const d=1.64+j*.39
   a.cut(reflect(s,[[0,-.18,-.04,.327],[.86,-.18+u*.87,-.59,.404],[d*.55,.28+1.44*u,-1.59,.18],[d*.88,.15+u*2.6,-2.49,.014]]),[steel,ink,scar,hot],8,3,.32)
   a.finish();locks.push([group,j,s])
  }
 }
 // Central crown and the eye that opens to cast the next spell.
 cut([[0,-1.16,2.24,.038],[0,-.49,2.174,.199],[0,.017,2.041,.241],[0,.47,2.02,.117],[0,.91,1.98,.006]],[gold,darkGold,tin,gold],7,4,1.02)
 for(const s of sides)for(let i=0;i<3;i++){
  const x=.729*i
  cut(reflect(s,[[x*.79,.36+x*.4,1.926-.18*i,.074],[x*.87+.22,1.323,1.747-.19*i,.426],
   [x+.43,1.89,.87-.29*i,.338],[x+.36,2.89-i*.34,.28-i*.25,.023]]),[tin,steel,gold],8,4,.5)
 }
 cut([[0,.36,1.94,.022],[0,1.17,1.975,.663],[0,2.249,1.403,.498],[0,3.35,.803,.175],[0,4.07,.364,.01]],[gold,steel,darkGold,gold],8,4,.56)
 cut([[0,.539,2.24,.023],[0,1.258,2.198,.452],[0,2.179,1.936,.057]],gold,8,5,.48)
 line([[0,.708,2.38,.022],[0,1.253,2.381,.316],[0,1.94,2.062,.014]],hot,9,4,.62)
 line([[0,.859,2.49,.009],[0,1.253,2.574,.078],[0,1.74,2.395,.001]],pale,8,4)
 const glow=aura(skull,0,1.192,2.5,2.1,0xff410b,.8)
 a.finish()
 return (t,q)=>{
  glow.scale.setScalar(2.2+q*3.7+.18*sin(t*5.2))
  for(const [part,j,s] of locks)part.rotation.z=s*(.086*sin(2*t+.56*j)+.16*q)
 }
}
function armor(rig,root){
 const kit=rig(root),{cut,b,line}=kit
 cut([[0,-9,-.54,1.17],[0,-6,.02,2.82],[0,-2.95,.47,3.44],[0,.45,0,5.02],
  [0,2.08,-.152,5.38],[0,3.1,-.57,3.25],[0,4,-.47,1.018]],[ink,steel,blue,steel,ink],28,4,.508)
 for(const s of sides){
  for(let i=0;i<5;i++){
   const y=1.042-1.33*i,w=1-i*.108,z=.3*i
   const p=[[.15,y-.234,2.64-z,.062],[1.74*w,y,2.61-z*.76,.52],[3.37*w,y+.34,1.89-z*.621,.72],
    [4.3*w,y+.96,1.44-z*.57,.363],[5.27*w,y+1.63,.051-z*.55,.022]]
   cut(reflect(s,p),[darkGold,tin,steel,blue],9,4,.55)
   cut(reflect(s,p.map(([x,y,z,r])=>[x,y-.34*r,z+r*.522,.089*r+.03])),[gold,darkGold,gold],6,3,.38)
   cut(reflect(s,p.map(([x,y,z,r])=>[x,y+.35*r,z+r*.545,.046*r+.01])),gold,5,2)
  }
  // Great pauldrons flare out on both sides of the throat.
  for(let j=0;j<4;j++){
   const h=1.36*j,z=-.362*j,r=j*.33
   const p=[[1.74,.429+1.26*r,1.1,.38],[3.44,1.729+.63*r,1.22-z,.87],[5.39+r,2.063-h*.79,1.51+z,1.18],
    [7.04+.53*r,2.479-h,z+.412,.681],[9.54-r,4.592-h*.91,-1.42-z,.01]]
   cut(reflect(s,p),[ink,tin,steel,ink,tin],10,4,.87)
   cut(reflect(s,p.map(([x,y,z,w])=>[x,y-.31*w,z+w*.863,w*.119+.022])),[darkGold,gold,darkGold,gold],6,2)
   line(reflect(s,p.slice(1).map(([x,y,z,w])=>[x,y-.127*w,z+w*.911,w*.044+.003])),j?scar:amber,5,2)
  }
  for(let i=0;i<3;i++){
   const h=i*.584,x=4.03+i*.9
   cut(reflect(s,[[x,1,-.2,.61],[x+.13,3.06,.16,.599],[x+.48,4.12+h*.4,-.21,.362],
    [x+.84,5.4+h,-.858,.015]]),[steel,ink,darkGold,gold],9,4)
  }
  // Hanging red banner twisted in the updraft.
  for(let i=0;i<4;i++){
   const x=5.08+i*.594,h=i*.57,z=-.83*i
   cut(reflect(s,[[x,1.04,-.45,.374],[x+2.327,-.461,-1.44+z,1.13],
    [x+5.53,-3.11+h*2.44,-2.86+z,1.053],[x+8.45,-4.88+h*4.9,-4.41+z,.61],
    [x+11.484,-6.11+h*5.7,-6.55+z,.003]]),[scar,wine,ink,blood],10,5,.171)
  }
 }
 b.ball(0,.16,2.395,1.25,1.326,.763,ink,22,12)
 for(let j=0;j<7;j++)for(const d of sides){
  const a=d*(j+.42)*PI/7
  b.rod([sin(a)*1.2,.16+cos(a)*1.2,2.946],[sin(a)*1.736,.16+cos(a)*1.736,3.479],.196,.013,gold,6)
 }
 kit.finish()
}
function fist(rig,root,s,aura){
 const arm=part(root,s*6.501,-1.91,1.531)
 const p=rig(arm)
 p.cut(reflect(s,[[0,2.616,-.603,.83],[1.012,.24,.134,1.35],[2.591,-1.55,1.631,1.282],
  [1.429,-1.249,4.028,1.163],[.345,-.845,5.119,.836]]),[ink,steel,tin,ink,steel],14,4)
 for(let i=0;i<4;i++){
  const a=i*.225
  p.b.rod([(1.85-a)*s,-1.48,3.18+1.4*a],[(1.795-a)*s,-1.459,3.25+1.4*a],1.38,1.36,i%3?darkGold:gold,12)
 }
 const hand=part(arm,.41*s,-1.04,5.031)
 const q=rig(hand)
 q.b.ball(0,.33,1.015,1.44,.743,1.546,steel,16,9)
 for(let i=0;i<5;i++){
  const u=i-2,x=u*.623,z=2.257-.12*u*u
  const d=s*x
  q.cut([[d*.51,.204,.984,.412],[d*.83,.49,z-.123,.36],[d,.752,z+.853,.295],
   [d*1.248,1.197,z+1.481,.238],[d*1.152,2.141-.115*abs(u),z+1.447,.129],[d*.976,2.64-.236*abs(u),z+.917,.008]],
   [ink,steel,tin,ink,darkGold,gold],11,3)
  q.b.rod([d,.749,z+.85],[d*1.02,.783,z+.971],.314,.31,gold,10)
  q.line([[d,.928,z+.876,.035],[d*1.238,1.244,z+1.693,.043],[d*1.14,2.177-.115*abs(u),z+1.58,.002]],hot)
 }
 const fire=aura(hand,0,2.02,1.419,3.4,hot,.97)
 const ball=new T.Mesh(new T.IcosahedronGeometry(.56,1),new T.MeshBasicMaterial({color:0xff7953}))
 ball.position.set(0,2.211,1.35)
 hand.add(ball)
 p.finish();q.finish()
 return (t,wind,slam,fall)=>{
  arm.rotation.x=wind*-.51+slam*.58+sin(t*1.21+s)*.09+fall*.69
  arm.rotation.y=-s*(.142+.123*wind+.23*slam)
  hand.rotation.x=.061+sin(t*1.58+s)*.125-.15*wind
  hand.rotation.z=s*.21*wind
  ball.rotation.set(t*2.66,t*3.013,0)
  ball.scale.setScalar(.51+wind*.77)
  fire.scale.setScalar(2.94+wind*3.61)
 }
}
function halo(root){
 const colors=[0xffc57a,0xff723d,0xffe99d]
 const map=paint(1024,1024,c=>{
  c.translate(512,512)
  for(const d of [319,327,341,388,404,429,456]){
   c.beginPath();c.arc(0,0,d,0,TAU);c.lineWidth=d===404?3:1.1;c.strokeStyle='#ffc46e';c.stroke()
  }
  for(let i=0;i<180;i++){
   c.rotate(TAU/180);c.fillStyle=i%5?'#ff965a':'#ffdf8a'
   c.fillRect(-1,429,2,i%5?7:20)
  }
  for(let i=0;i<18;i++){
   c.rotate(TAU/18)
   c.beginPath();c.moveTo(0,476);c.lineTo(23,411);c.lineTo(0,337);c.lineTo(-23,411);c.closePath()
   c.strokeStyle='#ffce7b';c.lineWidth=2.35;c.stroke()
   c.fillStyle='#ffdfa9';c.fillRect(-3,376,6,59)
  }
 })
 const ring=new T.Mesh(new T.PlaneGeometry(26,26),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.68}))
 ring.position.set(0,3.31,-4.14);root.add(ring)
 const b=new Batch()
 for(let i=-12;i<=12;i++){
  const a=i*.153
  const p=(r,o,z)=>[r*sin(a)+o*cos(a),r*cos(a)-sin(a)*o,z]
  const h=1.21+1.11*(i%3===0)
  for(const k of sides){
   b.tile(p(11.45,0,.31),p(11.74,.218*k,0),p(11.99+h,.087*k,0),p(12.52+h,0,.162),colors[(i+12)%3])
  }
 }
 const edge=b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 edge.position.copy(ring.position);root.add(edge)
 return (t,rage,fall)=>{
  ring.rotation.z=t*.068
  ring.material.opacity=(.58+rage*.347)*(1-fall)
  edge.scale.setScalar(max(.001,1+.05*sin(t*1.5)*rage-.9*fall))
  edge.rotation.z=.03*sin(t*.86)
 }
}
export function demon(scene,aura){
 const rig=forge(0xb42374)
 const body=part(scene,0,4.42,-23.43)
 const skull=part(body,0,4.128,1.71)
 const expression=mask(rig,skull,aura)
 armor(rig,body)
 const fists=sides.map(s=>fist(rig,body,s,aura))
 const wheel=halo(body)
 const jewel=part(body,0,.18,3.234)
 const gem=new T.Mesh(new T.OctahedronGeometry(.91),new T.MeshPhongMaterial({color:0xffc965,emissive:0xfd2924,flatShading:true}))
 jewel.add(gem)
 const fire=aura(jewel,0,0,0,7,0xff3812,1.4)
 const glow=new T.PointLight(hot,96,10,1.79);glow.position.set(0,.14,4.62);body.add(glow)
 const point=new T.Vector3()
 return (g,t,fall)=>{
  const h=g.hazard,q=h?clamp(h.age/h.wind):0
  const slam=h?.fired?sin(PI*clamp((h.age-h.wind)/.4)):0
  const tell=q*q*(1-slam*.78)
  const rage=clamp(tell+g.phase*.115)
  const headTilt=g.broken?.37:.167+sin(t*1.55)*.046-tell*.31+slam*.17
  body.position.set(.739*sin(t*.59)+g.x*.22,4.71+.482*sin(t*1.48)-4*fall,-23.43+1.1*sin(t*.78)-2*tell+4.3*slam)
  body.rotation.set(.054*sin(.737*t)-.079*tell+.163*slam+fall*.64,.044*sin(t*.41)-.018*g.x,.041*sin(.844*t))
  body.scale.setScalar(max(.001,1-fall*fall))
  skull.rotation.set(headTilt+fall*.44,-g.x*.035+.099*sin(t*.912),.041*sin(t*1.11))
  for(let i=0;i<2;i++)fists[i](t,h?.kind==='claw'&&i===g.wave%2?tell*.44:tell,slam,fall)
  gem.scale.set(1,1.29,1).multiplyScalar(g.broken?1.51:.84+.116*sin(t*3.56))
  gem.rotation.set(0,t*1.85,.123*sin(t*3.46))
  fire.scale.setScalar(5.11+3*rage+(g.broken?4:0))
  glow.intensity=85+64*rage+280*clamp(g.flash*11)+14*sin(t*6.83)
  expression(t,rage);wheel(t,rage,fall)
  rig.pulse(g,t,fall)
  jewel.getWorldPosition(point)
  return point
 }
}
