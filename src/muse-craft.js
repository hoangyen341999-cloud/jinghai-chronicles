import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {rng,clamp} from './muse-sound.js'
const {abs,sin,cos,PI,exp}=Math
const tau=2*PI
// Procedural timber grain and fine shell inlay. These are generated once per
// visit. The curved lacquer and edge profiles are modeled independently.
export function surface(w,h,draw){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 draw(cv.getContext('2d'),w,h)
 const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=4
 return texture
}
function bloom(c,x,y,r,a=1){
 c.save();c.translate(x,y);c.globalAlpha*=a
 for(let j=0;j<5;j++){
  c.rotate(tau/5);c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(-r*.52,-r*.2,-r*.47,-r,0,-r)
  c.bezierCurveTo(r*.47,-r,r*.52,-r*.23,0,0);c.fill()
 }
 c.restore()
}
function star(c,x,y,r){
 c.beginPath();c.moveTo(x,y-r);c.bezierCurveTo(x+1,y-1,x+1,y-1,x+r*.7,y)
 c.bezierCurveTo(x+1,y+1,x+1,y+1,x,y+r)
 c.bezierCurveTo(x-1,y+1,x-1,y+1,x-r*.7,y)
 c.bezierCurveTo(x-1,y-1,x-1,y-1,x,y-r);c.fill()
}
function cloud(c,x,y,w){
 c.save();c.translate(x,y);c.scale(w/125,w/125)
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(90,0,75,-6,96,-6)
 c.bezierCurveTo(120,-6,117,-30,107,-30);c.bezierCurveTo(111,-47,90,-57,82,-34)
 c.bezierCurveTo(63,-53,63,-10,49,-12);c.bezierCurveTo(36,-14,27,-12,0,0);c.stroke()
 c.beginPath();c.moveTo(55,-7);c.bezierCurveTo(99,-21,64,-40,89,-28)
 c.bezierCurveTo(102,-37,113,-18,96,-16);c.bezierCurveTo(80,-14,87,-29,94,-23);c.stroke()
 c.restore()
}
function inlay(c,w,h,model,colour,r){
 c.save()
 c.globalAlpha=.66
 c.strokeStyle=c.fillStyle=colour
 if(model===1){
  // Concentric ripples and two mirror-image carp. Gills and scales use
  // distinct line weights to stay visible at an oblique camera angle.
  for(let j=0;j<3;j++){
   const x=j===0?1150:j===1?550:785,y=j===0?231:j===1?466:74
   for(let i=0;i<5;i++){
    c.globalAlpha=.34-.055*i;c.lineWidth=2+i*.52
    c.beginPath();c.ellipse(x,y,66+i*39,46+i*21,.19,0,tau);c.stroke()
   }
  }
  for(let sign of [-1,1]){
   c.save();c.translate(sign===1?1170:502,sign===1?173:413)
   c.rotate(-.72);c.scale(sign*1.26,sign*1.33);c.lineWidth=2.5;c.globalAlpha=.7
   const fish=new Path2D('M-85 -10 C-57 -48 9 -23 95 21 Q116 -5 151 6 Q129 12 123 29 Q138 44 151 76 Q117 65 94 31 C28 24 -28 52 -87 0 Q-94 -4 -85 -10Z')
   c.stroke(fish)
   c.beginPath()
   c.moveTo(-37,-24);c.bezierCurveTo(-31,-9,-31,8,-55,12)
   c.moveTo(-25,-18);c.quadraticCurveTo(4,-59,26,-43);c.quadraticCurveTo(-4,-28,-6,-17)
   c.moveTo(-45,14);c.quadraticCurveTo(-34,46,9,58);c.quadraticCurveTo(-7,25,-8,23)
   c.stroke()
   c.beginPath();c.arc(-71,-11,3.5,0,tau);c.fill()
   c.clip(fish)
   c.lineWidth=1.4;c.globalAlpha=.52
   for(let i=0;i<12;i++)for(let j=0;j<6;j++){
    c.beginPath();c.arc(-31+12*i,-24+13*j+(i%2)*6,9,-1.16,1.16);c.stroke()
   }
   c.restore()
  }
 }else{
  // A silver moon and cranes rendered as nacre filaments.
  const disc=c.createLinearGradient(0,76,0,351)
  disc.addColorStop(0,'#f2efe0');disc.addColorStop(1,'#608bbd')
  c.fillStyle=disc;c.globalAlpha=.47
  c.beginPath();c.arc(1179,191,128,0,tau);c.fill()
  c.strokeStyle='#f4e1bb';c.fillStyle='#f9edd3'
  for(let i=0;i<7;i++){
   c.save()
   const x=i>2?683+i*102:198+i*164
   c.translate(x,i>2?524-i*49+r()*102:279+r()*124)
   c.rotate(-.36+r()*.22)
   const size=.51+r()*.57
   c.scale(size,size)
   c.globalAlpha=.76;c.lineWidth=2
   c.beginPath();c.moveTo(-36,2);c.quadraticCurveTo(-11,-9,38,2)
   c.lineTo(113,-2);c.lineTo(72,4);c.lineTo(103,12);c.lineTo(23,5)
   c.quadraticCurveTo(0,23,-36,2);c.fill()
   c.lineWidth=4;c.beginPath();c.moveTo(-29,3);c.bezierCurveTo(-73,3,-52,-26,-79,-24);c.stroke()
   c.lineWidth=1.7;c.beginPath();c.moveTo(-76,-24);c.lineTo(-101,-19);c.stroke()
   for(let d of [-1,1]){
    for(let j=0;j<10;j++){
     c.lineWidth=2.38;c.beginPath();c.moveTo(-22+3*j,2)
     c.bezierCurveTo(-5+j*3,d*64,-57+j*5,d*50,-79+j*11,d*(114-j*2))
     c.stroke()
    }
   }
   c.restore()
  }
 }
 c.restore()
}
const lacquerTones=[
 ['#130e18','#642820','#361a1b','#451c1a','#361619','#6a3321','#150e17'],
 ['#020e13','#096160','#0b3846','#0c4a50','#093538','#07666c','#0a1929'],
 ['#0e0b27','#444678','#211e4b','#302953','#192557','#524c86','#160e23']
]
const shellTones=[
 ['#af7244','#ecd496','#b4844a','#f7cf7b','#b4744d'],
 ['#d2f9e1','#f2ce8f','#7abbbc','#fde5a1','#a1eade'],
 ['#afcdf1','#ebe3fc','#9b96da','#f7d7d0','#c1cef6']
]
function lacquer(lacquered=true,model=0){
 return surface(1600,640,(c,w,h)=>{
  const r=rng(lacquered?125+model:8)
  const g=c.createLinearGradient(0,0,0,h)
  ;(lacquered?lacquerTones[model]:['#100f18','#341c1b','#43231e','#301916','#49251e','#261416','#0e0d16']).forEach((v,i)=>g.addColorStop(i/6,v))
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let j=0;j<1800;j++){
   const y=r()*h,s=r()*7
   c.strokeStyle=j%7? 'rgba(92,45,25,.19)':'rgba(240,150,74,.1)';c.lineWidth=r()*1.76
   if(j%3)c.strokeStyle='rgba(31,8,15,.17)'
   c.beginPath()
   for(let x=-20;x<w+24;x+=26)c.lineTo(x,y+sin(x*.009+y*.022)*5+sin(x*.031+y*.018)*s*.25+sin(x*.046+y)*.45+12*sin(y*.036+x*.002))
   c.stroke()
  }
  if(!lacquered)return
  const gold=c.createLinearGradient(0,0,w,h)
  ;shellTones[model].forEach((v,i)=>gold.addColorStop(i/4,v))
  c.strokeStyle=c.fillStyle=gold;c.lineWidth=1.25
  c.save();c.globalAlpha=.33
  for(let j=0;j<15;j++)cloud(c,r()*w,28+r()*(h-68),r()*154+73)
  c.restore()
  c.globalAlpha=.37
  for(let j=0;j<48;j++){
   const y=525+j*2.33;c.beginPath()
   for(let x=0;x<=w;x+=5)c.lineTo(x,y-sin((j+177)*.078+x*.019)*15-sin(x*.013)*29-26*cos(x*.005)-11*cos(x*.028+j*.19))
   c.stroke()
  }
  for(let i=0;i<370;i++){
   const x=r()*w,y=r()*h
   c.globalAlpha=.06+r()*.58
   star(c,x,y,(1+r()**5*12))
  }
  c.globalAlpha=.82
  for(let side of [1,-1]){
   c.save()
   if(side<0){c.translate(w,0);c.scale(-1,1)}
   c.lineWidth=1.25
   for(let j=0;j<8;j++){
    const x=41+sin(j*.85)*13,y=64+72*j
    c.beginPath();c.arc(x,y,22,0,tau);c.stroke()
    bloom(c,x,y,19)
   }
   c.restore()
  }
  c.globalAlpha=.53
  if(model)return inlay(c,w,h,model,gold,r)
  // Curving gilded plum branch and blossoms.
  for(let j=0;j<29;j++){
   const x=860+r()*732,y=272-(x-867)*.29+r()*117
   bloom(c,x,y,5+r()*18,r())
  }
  c.save();c.translate(1510,-22);c.scale(-1,1)
  c.lineCap='round';c.lineJoin='round';c.lineWidth=8
  c.beginPath();c.moveTo(0,77);c.lineTo(121,189);c.lineTo(217,186);c.lineTo(324,249);c.lineTo(390,239);c.stroke()
  for(let j=0;j<17;j++){
   c.lineWidth=r()*3.6+.8
   const start=123+r()*245,y=start*.31+130
   const x1=start+r()*215,y1=y+r()*135-72
   c.beginPath();c.moveTo(start,y);c.lineTo(start+25,y-9);c.lineTo(x1-48,y1+5);c.lineTo(x1,y1);c.stroke()
   bloom(c,x1,y1,9+r()*17,.82)
  }
  c.restore()
 })
}
function runner(){
 return surface(512,512,(c,w,h)=>{
  c.fillStyle='#112e32';c.fillRect(0,0,w,h)
  for(let j=0;j<w;j+=2){
   c.fillStyle='#050a122a';c.fillRect(j,0,1,h)
   c.fillStyle='#fff1b809';c.fillRect(0,j,w,1)
  }
  c.strokeStyle='#f0b76038';c.lineWidth=2
  for(let i=0;i<=5;i++)for(let j=0;j<=10;j++)for(let n=0;n<5;n++){
   c.beginPath();c.arc(i*128-(j%2)*64,j*64,n*10+15,PI,tau);c.stroke()
  }
 })
}
function glass(){
 return surface(256,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  ;['#a7351f','#fa8227','#fff69a','#ffb23e','#a9341f'].forEach((v,i)=>g.addColorStop(i/4,v))
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#8d182580'
  for(let y=0;y<h;y+=9)c.fillRect(0,y,w,1.2)
  for(let x=0;x<w;x+=16)c.fillRect(x,0,.9,h)
 })
}
function topSurface(){
 // Custom UVs correspond to the complete soundboard before a narrow bevel.
 let pos=[],uv=[],idx=[],nx=100,nz=38
 for(let i=0;i<=nx;i++){
  const u=i/nx,x=(u-.5)*13.52
  for(let j=0;j<=nz;j++){
   const v=j/nz,z=(v-.5)*2*width(x)
   const r=Math.max(0,Math.abs(z/width(x))-.94)
   pos.push(x,-.205-.027*z*z-.085*(r/.06)**2,z)
   uv.push(u,1-v)
   if(i<nx&&j<nz){
    const a=i*(nz+1)+j,b=a+nz+1
    idx.push(a,a+1,b,a+1,b+1,b)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals();return g
}
function width(x){
 return 2.38-.034*x-.214*exp(-((x+4.81)**2)/.11)-.075*exp(-((x-3.74)**2)/.46)+.041*cos(1.42*x)
}
function timberBody(){
 const section=new T.Shape()
 for(let i=0;i<=160;i++){
  const x=-6.78+i*13.56/160
  if(i===0)section.moveTo(x,-width(x))
  else section.lineTo(x,-width(x))
 }
 for(let i=160;i>=0;i--){const x=-6.78+i*13.56/160;section.lineTo(x,width(x))}
 section.closePath()
 const g=new T.ExtrudeGeometry(section,{depth:.255,bevelSteps:3,bevelEnabled:true,bevelSegments:3,bevelSize:.067,bevelThickness:.072})
 g.rotateX(-PI*.5);g.translate(0,-.716,0)
 return g
}
export function furniture(scene,coarse){
 const origin=new T.Group();scene.add(origin)
 const mt=(color,shine=17,map=null)=>new T.MeshPhongMaterial({color,shininess:shine,specular:new T.Color(0x36291f),map})
 const ebony=mt(0x241421,62),dark=mt(0x381915,49),rose=mt(0x78372c,49)
 const stone=mt(0x133136,39),gold=mt(0xce8e49,92),pale=mt(0xffdaa0,49),jade=mt(0x76c9b4,72)
 const fruitwood=mt(0xb97143,36),cherry=mt(0xe39084,38)
 const brocade=runner();brocade.wrapS=brocade.wrapT=T.RepeatWrapping;brocade.repeat.set(4.6,2.5)
 const matt=mt(0xb7d6d6,21,brocade),backing=mt(0xddd4c0,27,lacquer(false))
 const glaze=new T.MeshBasicMaterial({map:glass()})
 let r=rng(788)
 const accents=[]
 function assemble(group){
  for(const [m,gs] of chunks){
   const g=mergeGeometries(gs,false)
   group.add(new T.Mesh(g,m))
   for(const chunk of gs)chunk.dispose()
  }
  chunks.clear()
 }
 function prop(x,z){
  const group=new T.Group()
  origin.add(group)
  assemble(group)
  accents.push({group,x,z,y:-.76})
 }
 const chunks=new Map()
 function stamp(geo,m,x=0,y=0,z=0,rot=[0,0,0],scale=[1,1,1]){
  const g=geo.index?geo.toNonIndexed():geo
  g.scale(...scale);g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  g.translate(x,y,z)
  if(!chunks.has(m))chunks.set(m,[])
  chunks.get(m).push(g)
  if(geo!==g)geo.dispose()
 }
 const box=(m,x,y,z,w,h,d,rot)=>stamp(new T.BoxGeometry(w,h,d),m,x,y,z,rot)
 const pot=(m,x,y,z,u,v,h,rot)=>stamp(new T.CylinderGeometry(u,v,h,coarse?10:18),m,x,y,z,rot)
 const orb=(m,x,y,z,u,v,w,rot)=>stamp(new T.SphereGeometry(1,u>.12?16:7,u>.12?13:5),m,x,y,z,rot,[u,v,w])
 function line(m,pts,d=.013){
  const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
  stamp(new T.TubeGeometry(path,Math.max(4,Math.ceil(pts.length*1.3)),d,coarse?4:6,false),m)
 }
 box(backing,0,-1.065,0,28,.52,7.47)
 box(matt,0,-.789,0,16.02,.024,6.92)
 for(let u of [-1,1]){
  box(gold,0,-.78,u*3.48,16.04,.047,.025)
  box(gold,0,-.78,u*3.35,16.04,.055,.013)
  box(rose,0,-.925,u*3.78,28,.24,.24)
  box(ebony,0,-1.29,u*3.86,28,.38,.12)
  box(gold,0,-.959,u*3.91,28,.033,.016)
  box(fruitwood,0,-1.16,u*3.934,28,.059,.061)
 }
 assemble(origin)
 const zither=new T.Group();origin.add(zither)
 for(let u of [-1,1]){
  box(dark,u*4.61,-.729,0,.66,.156,4.18)
  for(let k of [-1,1])box(gold,u*4.61,-.738,k*2.1,.66,.063,.052)
 }
 stamp(timberBody(),dark)
 const top=mt(0xffd7c4,91,lacquer())
 let model=0
 function finish(i){
  if(i===model||!lacquerTones[i])return
  top.map.dispose();top.map=lacquer(true,i)
  top.color.setHex([0xffd7c4,0xd5faff,0xe3ecff][i])
  rose.color.setHex([0x78372c,0x135959,0x472e5d][i])
  gold.color.setHex([0xce8e49,0xe0cc88,0xced6f7][i])
  fruitwood.color.setHex([0xb97143,0x57a782,0x9c8bc9][i])
  jade.color.setHex([0x76c9b4,0xf9c692,0xe8aabb][i])
  cherry.color.setHex([0xe39084,0xfcf4c9,0xf0c6f9][i])
  model=i
 }
 stamp(topSurface(),top)
 // Fluted ribs and borders follow the custom shape of the instrument.
 for(let side of [-1,1]){
  for(let [dy,dz,m,diameter] of [[-.37,-.047,gold,.029],[-.44,.025,rose,.05],[-.54,.045,fruitwood,.021],[-.57,.065,gold,.011],[-.66,.061,ebony,.032]]){
   const p=[]
   for(let i=0;i<=134;i++){
    let x=-6.77+13.54*i/134
    p.push([x,dy,side*(width(x)+dz)])
   }
   line(m,p,diameter)
  }
  for(let [dx,m,h,y] of [[6.78,ebony,.29,-.445],[6.825,gold,.078,-.313],[6.07,ebony,.348,-.211],[5.997,gold,.056,-.067],[6.157,fruitwood,.104,-.11]]){
   box(m,dx*side,y,0,.115,h,2*width(dx*side)-.14)
  }
 }
 for(let i=0;i<7;i++){
  let z=(3-i)*.60
  for(let side of [-1,1]){
   // Bridge saddle with a pin, pearl collar and a carved silk wrap.
   box(gold,side*6.05,-.042,z,.207,.067,.14)
   const x=side*(6.44+.094*sin(i*4))
   pot(ebony,x,-.129,z,.141,.128,.244)
   pot(gold,x,-.035,z,.145,.147,.049)
   orb(jade,x,-.004,z,.097,.046,.097)
   line(pale,[[x,-.038,z],[side*6.18,-.019,z],[side*6.05,0,z]],.018)
  }
 }
 for(let i=0;i<13;i++){
  let x=-5.35+10.7*i/12,z=-width(x)+.219,rad=i===6?.079:.045
  const y=-.201-.027*z*z
  orb(gold,x,y,z,rad*1.34,.025,rad*1.34);orb(pale,x,y+.012,z,rad,.027,rad)
 }
 for(let k of [-1,1])for(let i=0;i<6;i++){
  const x=k*(6.23+i*.085),z=1.93
  const tail=3.45+r()*.64
  line(i%3?rose:gold,[[x,-.229,z],[x+.14,-.275,2.32],[x+.114,-.655,2.64],[x+.34,-.71,3.12],[x+.25,-1.08,tail]],.028)
 }
 // Turned bronze and celadon paper lamps. The world lights are matched in
 // the renderer to obtain warm reflected edges without drawing extra meshes.
 assemble(zither)
 const lamps=[]
 function lantern(x,z,h,size=1){
  const y=h
  pot(ebony,x,y-.66*size,z,.34*size,.46*size,.2*size)
  pot(gold,x,y-.55*size,z,.34*size,.34*size,.12*size)
  orb(glaze,x,y,z,.456*size,.645*size,.456*size)
  for(let i=0;i<8;i++){
   const a=i*tau/8
   line(gold,Array.from({length:9},(_,j)=>{
    const t=-1.07+j*2.14/8
    return [x+cos(a)*cos(t)*.457*size,y+sin(t)*.655*size,z+sin(a)*cos(t)*.457*size]
   }),.016)
  }
  pot(gold,x,y+.541*size,z,.314*size,.34*size,.064*size)
  pot(ebony,x,y+.673*size,z,.097*size,.477*size,.222*size)
  pot(gold,x,y+.796*size,z,.075*size,.163*size,.091*size)
  orb(gold,x,y+.914*size,z,.062*size,.129*size,.062*size)
  lamps.push([x,y,z])
  prop(x,z)
 }
 lantern(-6.56,-3.08,.2,1.25);lantern(6.72,-3.26,-.065,.94)
 // Water, an incense bowl and a spray of plum.
 pot(stone,5.23,-.636,-2.873,.431,.534,.287)
 pot(gold,5.23,-.504,-2.873,.449,.421,.054)
 orb(jade,5.23,-.497,-2.873,.395,.083,.395)
 for(let a of [0,1.43])line(ebony,[[5.23,-.48,-2.87],[5.23+.17*sin(a),.29,-2.99]],.016)
 prop(5.23,-2.873)
 pot(jade,-5.35,-.374,-3.08,.221,.464,.787)
 pot(gold,-5.35,.026,-3.08,.247,.245,.05)
 orb(stone,-5.35,-.43,-3.08,.46,.49,.46)
 pot(gold,-5.35,-.64,-3.08,.43,.43,.088)
 for(let s=0;s<4;s++){
  const x=-5.35,y=0,z=-3.08
  const k=s%2===0?-1:1
  const end=[x+k*(.58+r()*1.34),1.04+r()*1.45,z-.84-r()*1.17]
  const elbow=[x+k*.42,.69+r()*.3,z-.28-s*.24]
  line(dark,[[x,y,z],elbow,[elbow[0]+.1,elbow[1]+.19,elbow[2]],end],.046)
  for(let j=0;j<7;j++){
   const ratio=r(),b=elbow.map((n,i)=>n+(end[i]-n)*ratio)
   const u=b[0]+r()*.63-.31,v=b[1]+.29*r(),w=b[2]+.63*r()-.31
   line(dark,[b,[u-.1,v-.12,w],[u,v,w]],.019)
   for(let i=0;i<5;i++){
    const a=tau*i/5
    orb(j%4?cherry:pale,u+.088*cos(a),v+.04*sin(a),w+.079*sin(a),.081,.055,.095,[r(),-a,r()])
   }
   orb(gold,u,v+.057,w,.049,.04,.049)
  }
 }
 prop(-5.35,-3.08)
 // Balanced lacquer rail ends, deliberately low at the centre.
 for(let dir of [-1,1]){
  box(ebony,dir*8.57,-.39,-4.03,4.26,.164,.27)
  box(gold,dir*8.57,-.301,-4.03,4.32,.035,.252)
  for(let i=0;i<4;i++){
   const x=dir*(7.12+.73*i)
   box(rose,x,-.94,-4.03,.142,1.39,.13)
   box(gold,x,-.25,-4.03,.152,.163,.152)
   orb(ebony,x,-.13,-4.03,.128,.13,.128)
  }
 }
 assemble(origin)
 // Soft occlusion painted in instrument coordinates rather than a costly
 // shadow map. Every contact point remains attached to the tabletop.
 const ao=surface(1024,512,(c,w,h)=>{
  c.scale(w/18,h/7)
  c.translate(9,3.5)
  c.filter='blur(12px)'
  c.fillStyle='rgba(8,1,7,.79)'
  c.fillRect(-6.86,-2.13,13.6,4.91)
  for(let [x,z,size] of [[-6.62,-3.08,.67],[6.71,-3.21,.65],[-5.36,-3.02,.62],[5.29,-2.76,.64]]){
   c.beginPath();c.ellipse(x,z,size*1.22,size*.68,0,0,tau);c.fill()
  }
 })
 const shade=new T.Mesh(new T.PlaneGeometry(18,7),new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false}))
 shade.rotation.x=-PI/2;shade.position.y=-.754;origin.add(shade)
 function rescale(sy,sz){
  const f=clamp(Math.sqrt(sy),1,1.32)
  for(const {group,x,y,z} of accents){
   group.scale.set(f,f/sy,f/sz)
   group.position.set(x*(1-f),y*(1-f/sy),z*(1-f/sz))
  }
 }
 return {origin,lamps,rescale,finish,zither,shade}
}
