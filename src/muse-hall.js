import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {surface} from './muse-craft.js'
import {rng,clamp} from './muse-sound.js'
const {sin,cos,PI,max,min,abs,exp}=Math,tau=2*PI
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const jade=0x2c988b,ivory=0xffe3a9,gilt=0xedaf4f,brass=0x97532e,ebony=0x271827,ink=0x143839,lacquer=0xa02d21,wood=0x77301a
const pitchX=k=>(k-3)*1.72
const bellS=k=>1.165-k*.054
const fluteZ=x=>-.143*x
const pipaZ=k=>1.114-.733*k
const fret=k=>1.39+(k-4)*1.48
// Interactive landmarks are defined in the same coordinates as the geometry.
export function landmarks(id){
 return seq(7,k=>{
  if(id===1)return [pitchX(k)*.86,.28,fluteZ(pitchX(k)*.86)+.23]
  if(id===2)return [pitchX(k),1-bellS(k)*.49,-1.37+bellS(k)*1.78]
  if(id===3)return k<4?[-2.67,.247,pipaZ(k)]:[fret(k),.202,.04]
  if(id===4)return k===3?[0,1.15,1.04]:[k<3?-3.86:3.86,.99,.58]
  return [0,0,(3-k)*.60]
 })
}
function plate(style){
 const rand=rng(style*319+812)
 return surface(1024,1024,(c,w,h)=>{
  const colors=['#f4d49a','#cd873e','#334e43','#b03723','#fff0bf']
  c.fillStyle=colors[style];c.fillRect(0,0,w,h)
  c.save()
  for(let i=0;i<2100;i++){
   c.beginPath()
   const p=h*rand(),q=w*rand()
   c.moveTo(q,p);c.quadraticCurveTo(q+30,p-3,q+112+230*rand(),p+6*rand())
   c.strokeStyle=rand()<.51?'#47221a1c':'#ffffad21'
   c.lineWidth=.4+rand()*2.3;c.stroke()
  }
  c.restore()
  if(style===1)return
  const gold=style===4?'#b75f28':'#ffda77'
  function rosette(x,y,rad,n=8){
   c.save();c.translate(x,y);c.scale(rad,rad)
   c.fillStyle=style===4?'#a33524':style===0?'#b04021':'#257568'
   c.strokeStyle=gold;c.lineWidth=.023
   for(let i=0;i<n;i++){
    c.rotate(tau/n);c.beginPath();c.moveTo(0,0)
    c.bezierCurveTo(-.31,-.45,-.28,-.58,0,-.92)
    c.bezierCurveTo(.27,-.59,.33,-.41,0,0);c.stroke();c.fill()
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-.71);c.stroke()
   }
   c.fillStyle=gold;c.beginPath();c.arc(0,0,.19,0,tau);c.fill()
   c.restore()
  }
  function band(y,wave){
   c.strokeStyle=gold;c.lineWidth=4
   c.beginPath();c.moveTo(0,y)
   for(let j=0;j<8;j++){
    const x=j*128
    c.bezierCurveTo(x+32,y-wave,x+96,y+wave,x+128,y)
   }
   c.stroke()
   for(let dy of [-1,1]){c.beginPath();c.moveTo(0,y+dy*32);c.lineTo(1024,y+dy*32);c.stroke()}
  }
  function circle(r,width,color=gold){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(512,512,r,0,tau);c.stroke()
  }
  if(style===4){
   for(let n of [453,424,393,309,298])circle(n,n===424?11:4)
   for(let j=0;j<32;j++){
    const x=512+353*sin(j*tau/32),y=512+353*cos(j*tau/32)
    rosette(x,y,32,6)
   }
   circle(187,5,'#a43b24');rosette(512,512,182,12)
   return
  }
  if(style===2||style===3){
   for(let j=0;j<5;j++)for(let i=0;i<10;i++)rosette((i+.5)*102.4,175+j*164,46)
   for(let y of [48,507,975])band(y,78)
   return
  }
  // Dark red pick guard with a gilt crescent, shell blossoms and flying geese.
  const guard=new Path2D('M192 227 Q 504 36 793 261 C 625 431 625 549 803 726 Q 444 1019 213 778 Q 379 485 192 227')
  c.fillStyle='#70281e';c.fill(guard);c.strokeStyle='#ce8834';c.lineWidth=15;c.stroke(guard)
  c.lineWidth=4;c.strokeStyle='#ffeb96';c.stroke(guard)
  c.save();c.clip(guard)
  const g=c.createLinearGradient(342,175,624,801);g.addColorStop(0,'#173c3d');g.addColorStop(.54,'#436657');g.addColorStop(1,'#16494b')
  c.fillStyle=g;c.beginPath();c.ellipse(518,492,172,309,.21,0,tau);c.fill();c.stroke()
  c.strokeStyle='#ffdc7b';c.lineWidth=6
  for(let j=0;j<8;j++)for(let i=0;i<4;i++){
   const x=275+i*158-72*(j%2),y=490+j*38
   c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+50,y-65,x+130,y-17,x+78,y+4);c.quadraticCurveTo(x+46,y-6,x+73,y-15);c.stroke()
  }
  c.fillStyle='#ffeab8';c.beginPath();c.ellipse(522,331,69,78,0,0,tau);c.fill()
  for(let j=0;j<10;j++){
   const x=340+rand()*349,y=290+rand()*190
   c.beginPath();c.moveTo(x-32,y-16);c.quadraticCurveTo(x-4,y-13,x,y);c.quadraticCurveTo(x+6,y-12,x+32,y-15);c.stroke()
  }
  c.restore()
  for(let i=0;i<12;i++)rosette(161+i*60,140+sin(i*PI/6)*33,27)
  for(let i=0;i<12;i++)rosette(161+i*60,872+sin(i*PI/6)*33,27)
 })
}

export function orchestra(parent){
 const shared=new Map(),sets=new Map()
 const get=(key,build)=>{if(!shared.has(key))shared.set(key,build());return shared.get(key)}
 const mat=(k,map=-1)=>get('m'+k+'-'+map,()=>new T.MeshPhongMaterial({
  color:k,specular:k===gilt?0x765128:0x282121,shininess:k===gilt?52:28,
  map:map<0?null:get('t'+map,()=>plate(map)),side:T.DoubleSide
 }))
 const chunks=new Map()
 function stamp(g,k,x,y,z,rot=[0,0,0],scale=[1,1,1]){
  const m=typeof k==='number'?mat(k):k
  const geo=g.index?g.toNonIndexed():g
  if(geo!==g)g.dispose()
  geo.scale(...scale)
  if(rot?.isQuaternion)geo.applyQuaternion(rot)
  else geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  geo.translate(x,y,z)
  if(!chunks.has(m))chunks.set(m,[])
  chunks.get(m).push(geo)
 }
 const node=group=>{const a=new T.Group();group.add(a);return a}
 const flush=group=>{
  for(const [m,list] of chunks){
   const mesh=new T.Mesh(mergeGeometries(list,false),m)
   for(const g of list)g.dispose()
   group.add(mesh)
  }
  chunks.clear()
 }
 function orb(k,x,y,z,rx,ry=rx,rz=rx){stamp(new T.SphereGeometry(1,12,7),k,x,y,z,undefined,[rx,ry,rz])}
 function box(k,x,y,z,w,h,d,rot){stamp(new T.BoxGeometry(w,h,d),k,x,y,z,rot)}
 function rod(k,a,b,r,s=r,n=12){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),delta=q.clone().sub(p),o=p.lerp(q,.5)
  const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize())
  stamp(new T.CylinderGeometry(s,r,delta.length(),n),k,o.x,o.y,o.z,rot)
 }
 const curve=(k,p,r=.022)=>stamp(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>new T.Vector3(...q))),p.length*2,r,7,false),k,0,0,0)
 function tassel(x,y,z,l){
  rod(gilt,[x,y,z],[x,y,z+.39*l],.023)
  orb(jade,x,y,z+.38*l,.108,.093,.138)
  orb(ivory,x,y,z+.48*l,.081,.078,.075)
  for(let i=-4;i<=4;i++){
   const v=z+l+.032*cos(i)
   rod(i%3?lacquer:gilt,[x+.013*i,y,z+.5*l],[x+.039*i,y-.09,v],.019,.025,5)
  }
 }
 function xiao(base){
  const bamboo=mat(0xfff1c9,1),p=(x,d=0)=>[x,-.14+d,fluteZ(x)]
  rod(bamboo,p(-6.29),p(6.25),.395,.436,32)
  for(const x of [-6.28,-5.83,-5.66,-3.71,-2.22,-.747,.74,2.2,3.65,5.19,5.39,5.96,6.23]){
   const wide=abs(x)>5.64?.24:.095
   rod(abs(x)>5?ink:brass,p(x-wide/2),p(x+wide/2),.45,.45,32)
   for(const s of [-1,1])rod(gilt,p(x+wide/2*s-.017),p(x+wide/2*s+.017),.454,.454,32)
  }
  for(let i=0;i<7;i++){
   const x=pitchX(i)*.86,a=[x,.134,fluteZ(x)+.151],b=[x,.265,fluteZ(x)+.217]
   rod(gilt,a,b,.22,.208,24);rod(ebony,b,[x,.28,b[2]+.013],.16,.165,24)
  }
  rod(jade,p(-6.53),p(-6.42),.434,.441,24)
  rod(ebony,p(-6.54),p(-6.57),.323,.322,24)
  for(let s of [-1,1]){
   const x=5.21*s,z=fluteZ(x)
   box(ebony,x,-.62,z,.54,.262,1.92)
   box(gilt,x,-.534,z,.56,.055,1.91)
   for(let q of [-1,1])orb(lacquer,x,-.28,z+.63*q,.207,.362,.221)
  }
  curve(gilt,[p(5.61,.27),[5.75,.32,-.32],[5.62,.04,.37],[5.03,-.28,.94],[3.71,-.47,1.04]],.034)
  tassel(3.71,-.44,1.04,1.66);tassel(4.13,-.43,1.09,1.39)
  flush(base)
  return ()=>{}
 }
 function bells(base){
  for(let s of [-1,1]){
   const x=6.24*s
   box(ebony,x,.11,-1.68,.29,1.7,1.04)
   box(brass,x,-.06,-.41,.22,1.4,3.54)
   box(ink,x,-.57,-.33,.65,.38,5.13)
   box(gilt,x,-.46,-.33,.663,.056,5.16)
   orb(gilt,x,1.16,-1.73,.176,.24,.155)
   tassel(x,1.18,-1.62,3.4)
  }
  for(let [k,z,d] of [[ebony,-1.94,.38],[lacquer,-1.67,.14],[gilt,-1.537,.074],[brass,-1.445,.106]])box(k,0,1.04,z,13.34,.352,d)
  for(let i=0;i<28;i++){
   const x=(i-13.5)*.45
   box(i%2?jade:gilt,x,1.231,-1.85,.188,.03,.19,[0,PI*.25,0])
  }
  flush(base)
  const moving=seq(7,k=>{
   const b=node(base),s=bellS(k)
   b.position.set(pitchX(k),1,-1.37);b.rotation.x=.54;b.scale.set(s,s,s)
   rod(brass,[0,0,0],[0,0,.52],.08,.086)
   stamp(new T.TorusGeometry(.195,.045,7,22),gilt,0,0,.31,[PI/2,0,0])
   const drum=mat(0xfff6c4,2)
   for(const [z1,z2,r1,r2,col] of [[.51,2.38,.513,.729,drum],[.427,.547,.52,.54,brass],[.53,.58,.544,.56,gilt],[2.34,2.53,.724,.796,brass],[2.43,2.49,.79,.808,gilt],[2.535,2.541,.735,.742,ebony]]){
    stamp(new T.CylinderGeometry(r1,r2,z2-z1,28),col,0,0,(z1+z2)/2,[-PI/2,0,0],[1,1,.84])
   }
   for(let v of [.79,1.52,2.14]){
    const r=.52+.119*(v-.53)
    stamp(new T.TorusGeometry(r+.013,.023,6,28),gilt,0,0,v,undefined,[1,.84,1])
   }
   for(let j=0;j<3;j++)for(let i=0;i<6;i++){
    const u=.41+(i%3)*.29,v=.939+j*.206,l=.52+.119*(v-.53)
    orb(gilt,l*sin(u)*(i<3?1:-1),l*cos(u)*.84,v,.069)
   }
   box(ink,0,.543,1.48,.283,.095,.875)
   for(let q of [-1,1])box(gilt,.138*q,.589,1.48,.023,.021,.88)
   for(let q of [-1,1])box(gilt,0,.589,1.48+q*.405,.284,.021,.024)
   flush(b)
   return b
  })
  return (time,age)=>{for(let i=0;i<7;i++)moving[i].rotation.y=.195*sin(age[i]*13)*exp(-age[i]*3.7)}
 }

 function lute(base){
  // A horizontal four-course lute. Separate shell, soundboard and fillets all
  // sample the same pear contour, so the inlay wraps exactly to the binding.
  const p=new T.Shape(),e=-5.97
  p.moveTo(e,0);p.bezierCurveTo(-5.96,-2.18,-4.56,-2.56,-3.03,-2.56)
  p.bezierCurveTo(-.47,-2.56,.258,-.84,1.53,-.58)
  p.lineTo(1.53,.58);p.bezierCurveTo(.258,.84,-.47,2.56,-3.03,2.56)
  p.bezierCurveTo(-4.56,2.56,-5.96,2.18,e,0)
  const body=new T.ExtrudeGeometry(p,{depth:.282,bevelEnabled:true,bevelSegments:6,bevelThickness:.195,bevelSize:.136,curveSegments:32})
  stamp(body,wood,0,-.526,0,[-PI/2,0,0])
  const guard=new T.ShapeGeometry(p,42),pos=guard.getAttribute('position'),uv=guard.getAttribute('uv')
  for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+6)/7.61,.5+pos.getY(i)/5.36)
  stamp(guard,mat(0xffedce,0),0,-.037,0,[-PI/2,0,0])
  const rim=p.getPoints(30)
  for(let [s,c,y,r] of [[1,gilt,-.048,.034],[.965,brass,-.021,.027],[.946,gilt,-.02,.019]]){
   curve(c,rim.map(o=>[-2.72+(o.x+2.72)*s,y,o.y*s]),r)
  }
  for(let s of [-1,1]){
   const z=s*1.675
   orb(wood,-3.89,-.039,z,.45,.017,.195);orb(ebony,-3.89,-.026,z,.38,.012,.143)
   orb(0xeaad67,-3.93,-.007,z+s*.083,.372,.016,.136)
  }
  box(ebony,-5.136,.077,0,.42,.289,2.68)
  box(gilt,-5.14,.227,0,.158,.027,2.69)
  box(wood,3.25,-.281,0,4.01,.45,1.105)
  box(ebony,3.25,-.03,0,4.01,.134,.96)
  for(let s of [-1,1])box(gilt,3.25,.022,s*.478,4.09,.055,.052)
  box(wood,5.68,-.209,0,1.56,.39,1.307,[0,0,-.24])
  box(gilt,6.34,-.312,0,.235,.39,1.38,[0,0,-.24])
  for(let k=0;k<4;k++){
   const z=pipaZ(k)
   orb(jade,-5.26,.24,z,.104,.076,.095)
   const x=5.57+(k%2-.5)*.57,d=k<2?1:-1
   rod(brass,[x,-.186,0],[x,-.186,d*1.11],.084,.086)
   rod(gilt,[x,-.186,d*.86],[x,-.186,d*.96],.159,.157)
   rod(ebony,[x,-.186,d*.968],[x,-.186,d*1.49],.135,.234)
   orb(jade,x,-.186,d*1.49,.183,.174,.061)
  }
  for(let i=0;i<4;i++){
   const x=.59+1.474*i,z=.694-i*.079
   box(brass,x,.041,0,.166,.214,z*2);box(ivory,x,.179,0,.089,.097,z*2)
  }
  for(let z of [-.56,.56])tassel(6.472,-.29,z,1.83)
  flush(base)
  const wires=seq(4,k=>{
   const wire=node(base),z=pipaZ(k)
   curve(k===0?gilt:ivory,[[-5.136,.258,z],[-2.72,.256,z*.85],[.59,.24,z*.534],[5.15,.213,z*.281],[5.49,.034,z*.292]],.019+.004*(3-k))
   flush(wire)
   return wire
  })
  return (time,age)=>wires.forEach((w,k)=>{w.position.z=.115*sin(age[k]*84)*exp(-age[k]*8)})
 }
 function drums(base){
  const crimson=mat(0xffeab9,3),skin=mat(0xffeabd,4)
  for(let i of [-1,1]){
   const x=i*2.05
   box(ebony,x,-.54,.02,.59,.414,4.28)
   box(gilt,x,-.42,.02,.605,.079,4.3)
   for(let q of [-1,1])orb(gilt,x,-.27,q*1.97,.174,.156,.194)
  }
  for(let [x1,x2,r1,r2,c] of [[-2.77,2.77,1.39,1.39,crimson],[-2.906,-2.71,1.44,1.43,brass],[2.71,2.906,1.43,1.44,brass]]){
   stamp(new T.CylinderGeometry(r2,r1,x2-x1,38),c,(x1+x2)*.5,.076,.158,[0,0,-PI/2],[.86,1,1])
  }
  const rope=(x,a)=>[x,.086+1.22*cos(a),.162+1.421*sin(a)]
  for(let j=0;j<9;j++){
   const a=PI*(j/9-.3),b=a+.14
   curve(gilt,[rope(-2.73,a),rope(-1.1,b),rope(0,b-.053),rope(1.1,a),rope(2.73,b)],.027)
   orb(ivory,...rope(0,b-.05),.061)
  }
  for(let i of [-1,1])stamp(new T.TorusGeometry(1.407,.057,8,38),brass,i*.737,.083,.152,[0,PI/2,0],[1,.87,1])
  flush(base)
  const heads=[-1,1].map(i=>{
   const face=node(base);face.position.set(i*3.897,.129,0);face.rotation.order='YXZ';face.rotation.set(-.87,.309*i,0)
   // An unfolded playing view keeps both membranes reachable from one screen.
   stamp(new T.CylinderGeometry(1.827,1.887,.49,42),lacquer,0,0,0,[PI/2,0,0])
   for(let z of [-.251,.253])stamp(new T.TorusGeometry(1.839,.079,8,48),brass,0,0,z)
   stamp(new T.CircleGeometry(1.72,60),skin,0,0,.283)
   for(let j=0;j<38;j++)orb(gilt,1.811*cos(j*tau/38),1.811*sin(j*tau/38),.317,.058,.059,.086)
   flush(face)
   return face
  })
  const sticks=[-1,1].map(i=>{
   const beater=node(base)
   beater.position.set(i*1.21,-.15,2.61)
   const p=u=>[u*2.36*i,u*1.21,-u*2.13]
   rod(wood,p(0),p(.99),.092,.083)
   rod(ebony,p(0),p(.35),.148,.122)
   for(let t of [0,.06,.32,.84,.95])rod(gilt,p(t),p(t+.025),.142,.143)
   orb(gilt,...p(1),.138,.145,.192)
   flush(beater)
   return beater
  })
  return (time,age)=>sticks.forEach((b,i)=>{
   const t=min(age[i?5:1],age[3])
   b.rotation.x=.34-.38*exp(-t*17)+.171*sin(t*21)*exp(-t*5)
   heads[i].position.y=.101-.089*exp(-t*12)
  })
 }
 let active
 const builders=[null,xiao,bells,lute,drums]
 return {
  choose(id){
   if(active)active.base.visible=false
   if(!id){active=null;return}
   if(!sets.has(id)){
    const base=node(parent),model=node(base)
    sets.set(id,{base,model,play:builders[id](model)})
   }
   active=sets.get(id);active.base.visible=true
  },
  pose(id,tall,ys,zs){
   const {base,model}=active
   const sideways=tall&&(id===1||id===3)
   const s=sideways?min(1.89,zs*.395):1
   const z=sideways?s:min(zs,id===2?1.68:1.46)
   base.scale.set(s,(sideways?s:ys)/ys,z/zs)
   model.rotation.y=sideways?(id===1?1.136:1.49):0
   base.updateMatrix();model.updateMatrix()
   return landmarks(id).map(p=>new T.Vector3(...p).applyMatrix4(model.matrix).applyMatrix4(base.matrix).toArray())
  },
  step(t,age){active?.play(t,age)}
 }
}

// Nearest playable region, in screen coordinates. The playable area extends
// beyond the decorative face so young hands can repeat a note reliably.
export function pick(id,marks,x,y,w,h,gap,upright=false){
 let best=1,j=-1
 const keys=id===4?[1,3,5]:[0,1,2,3,4,5,6]
 for(const k of keys){
  const p=marks[k],q=p.badge||p,row=id===3&&k<4,vertical=id===3?row!==upright:upright
  const wide=id===4?w*(k===3?.105:.18):max(19,w*.068)
  const tall=max(26,id===2?gap*2.61:id===4?gap*2.27:gap*1.19)
  const rx=vertical?(row?w*.225:max(29,w*.14)):wide
  const ry=vertical?(row?max(15,gap*.657):max(21,gap*.57)):tall
  const dist=a=>Math.hypot((x-a.x)/rx,(y-a.y)/ry)
  const d=min(dist(p),dist(q))
  if(d<best){j=k;best=d}
 }
 return {k:j,u:id===1?y/h:x/w,d:best}
}
export function flatInstrument(id,v,marks){
 const {c,w,gap}=v
 const m=marks,span=m[6].x-m[0].x
 const g=c.createLinearGradient(w*.2,0,w*.82,0)
 ;['#853c2c','#d7964b','#8d3b20','#bf7437'].forEach((k,i)=>g.addColorStop(i/3,k))
 const orb=(x,y,a,b,col)=>{
  c.fillStyle=col;c.strokeStyle='#ffdd82';c.lineWidth=1.6
  c.beginPath();c.ellipse(x,y,a,b,0,0,tau);c.fill();c.stroke()
 }
 const bar=(a,b,d,col)=>{
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=col;c.lineWidth=d;c.stroke()
 }
 c.save();c.shadowColor='#070917aa';c.shadowBlur=10;c.lineCap='round'
 if(id===1){
  bar(m[0],m[6],gap*.99,g)
  for(const p of m)orb(p.x,p.y,gap*.23,gap*.23,'#111820')
 }else if(id===2){
  const top=min(...m.map(p=>p.y))-2.54*gap
  bar({x:m[0].x-17,y:top},{x:m[6].x+17,y:top},9,'#ab5e25')
  for(let k=0;k<7;k++){
   const {x,y}=m[k],s=bellS(k)
   bar({x,y:top},{x,y},2,'#edc987')
   orb(x,y-gap*.42,span*.066*s,gap*1.26*s,k%2?'#3c714e':'#867139')
   orb(x,y+gap*.48*s,span*.071*s,gap*.23*s,'#28140e')
  }
 }else if(id===3){
  const p=m[4]
  bar({x:m[2].x,y:p.y},m[6],gap*1.62,g)
  orb(m[2].x,p.y,w*.206,gap*3.15,g)
  orb(m[2].x,p.y,w*.103,gap*2.2,'#7e2a1a')
  for(let i=0;i<4;i++)bar({x:m[i].x-.14*w,y:m[i].y},{x:m[6].x,y:p.y+(m[i].y-p.y)*.18},1.7,'#fff1ce')
 }else{
  bar(m[1],m[5],gap*2.1,g)
  for(const j of [1,5]){
   const p=m[j],r=min(w*.145,gap*2.2)
   orb(p.x,p.y,r,r,'#af3024');orb(p.x,p.y,r*.89,r*.89,'#f6d288')
   orb(p.x,p.y,r*.52,r*.52,'#ae4732')
  }
 }
 c.restore()
}
