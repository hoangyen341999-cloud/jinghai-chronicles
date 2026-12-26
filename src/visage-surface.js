// The painter and the sculptor use the same landmarks. X/Y are measured in
// 1/1600 of the unscaled head rig. Moving the painted nose moves the alae,
// bridge and tip with it, including in profile. This mesh retains its buffers.
import {portraitHead} from './portrait-head.js'
import * as T from 'three'
import {cleanClay,decodeBrush,latitudes,longitude,mold} from './clay-data.js'
import {clamp,mix,random,TAU} from './atlas.js'
const {sin,cos,abs,max,min,pow,exp,PI,round}=Math
const center=x=>(x-50)*.02
const square=x=>x*x
const bell=(x,r)=>exp(-square(x/r))
const knots=[[-.127,.001,.009,-.081],[-.122,.031,.031,-.062],[-.106,.058,.055,-.044],[-.08,.082,.08,-.021],[-.047,.103,.103,-.007],[-.014,.112,.112,-.002],[.021,.115,.115,.004],[.056,.114,.118,.007],[.096,.118,.122,.012],[.147,.102,.118,.016],[.18,.073,.088,.021],[.195,.044,.049,.022],[.202,.001,.002,.022]]
const profile=new T.CatmullRomCurve3(knots.map(([y,w,d])=>new T.Vector3(y,w,d)),false,'catmullrom',.5)
const rings=latitudes,segments=longitude,tables=[]
for(let j=0;j<=rings;j++){
 const u=j/rings*(knots.length-1),k=min(knots.length-2,Math.floor(u))
 const {x:y,y:w,z:d}=profile.getPoint(j/rings)
 const offset=mix(knots[k][3],knots[k+1][3],u-k)
 for(let i=0;i<segments;i++){
  const a=i<=96?PI*(i/96-.5):PI*(.5+(i-96)/(segments-96))
  const x=w*sin(a),f=cos(a)
  tables.push({x,y,f,z:offset-d*Math.sign(f)*pow(abs(f),.74),X:abs(x)*1600,Y:-1600*y})
 }
}
function landmarks(s){
 const bone=s.bone*.01
 return {
  bone,eye:68+center(s.spacing)*13,eyeY:-20-12*center(s.eyeY),eyeW:.99+.149*center(s.eyeWidth)-.064*bone,
  eyeH:1.07+.34*center(s.eyeHeight)-.128*bone,tilt:.20*center(s.tilt)-.075,
  browY:-58-14*center(s.browY)-8*center(s.eyeY)+4*bone,browH:.934+.55*center(s.browSize)+.05*bone,
  nose:61+17*center(s.noseLen),noseW:1.052+.27*center(s.ala)+.135*bone,noseH:7*center(s.noseUp),
  mouth:115-13*center(s.mouthY)+5*bone,mouthW:1.026+.23*center(s.mouthWidth)+.124*bone,
  up:1+.54*center(s.upper),low:.95+.46*center(s.lower),smile:3.6+13*center(s.smile)
 }
}
const indices=[],uv=[]
for(let j=0;j<=rings;j++)for(let i=0;i<segments;i++){
 const q=j*segments+i,{x,y}=tables[q]
 if(i<=96)uv.push(.5+x*3.125,.53125+y*3.125)
 else uv.push(i<=110?.96:.04,.53125+y*3.125)
 if(j){const v=j*segments+(i+1)%segments;indices.push(q-segments,q,v,q-segments,v,v-segments)}
}
function skull(target,map){
 const geo=new T.BufferGeometry()
 const points=new T.BufferAttribute(new Float32Array(tables.length*3),3)
 points.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('position',points);geo.setIndex(indices)
 // A soft self-fill keeps the face legible in the deep cave and on the night sea.
 const mat=new T.MeshPhongMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0x514345,specular:0x2d2120,shininess:28})
 // A little warm backscatter on grazing angles keeps thin, backlit
 // contours from turning grey. Modulate by skin albedo for all tones.
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float silhouette=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.8);
   outgoingLight+=silhouette*diffuseColor.rgb*vec3(.42,.29,.21);
   #include <opaque_fragment>`)
 }
 const mesh=new T.Mesh(geo,mat)
 mesh.name='妆镜 · 面骨';mesh.castShadow=true;target.add(mesh)
 let last=''
 return (s,q)=>{
  if(!s){last='';return}
  const key=[s.width,s.length,s.cheeks,s.full,s.jaw,s.chin,s.tip,s.bridge,s.noseTip,s.root,s.socket,...Object.values(q),s.clay?.base,s.clay?.d].join('/')
  if(key===last)return
  last=key
  const width=center(s.width),length=center(s.length),height=center(s.cheeks),full=center(s.full),jaw=center(s.jaw),chin=center(s.chin),tip=center(s.tip)
  const bridge=center(s.bridge),noseTip=center(s.noseTip),root=center(s.root),socket=center(s.socket)
  for(let i=0;i<tables.length;i++){
   const {x,y,z,X,Y,f}=tables[i]
   const a=bell(Y-144,63),b=bell(Y-37+height*24,53)
   const v=q.bone
   const side=v*(.018*bell(Y-112,34)-.025*bell(Y-162,25)+.044*bell(Y-189,19))+.082*width*bell(Y-32,115)+.20*jaw*a+.046*full*bell(Y-83,44)+.028*height*b-.05*bell(Y-132,37)-.027*bell(Y-3,56)-.041*bell(Y-90,43)
   const down=clamp((Y+50)/255)
   const reach=length*.019*down+chin*.01*clamp((Y-138)/65)**2+.0041*down+.0036*v*bell(Y-125,39)-.005*clamp((X-62)/56)*bell(Y-117,54)
   let heightAt=0
   if(f>0&&Y>-198){
    const g=(u,v,r,h)=>exp(-square((X-u)/r)-square((Y-v)/h))
    const tipY=q.nose-q.noseH
    const wing=X/q.noseW
    const nose=(.017+.007*bridge)*g(0,9,24+root*5.3,68)
      +(.011+.004*bridge)*g(0,q.nose*.67,18+root*3.5,41)
      +(.013+.007*noseTip)*g(0,tipY-4,18*q.noseW,19)
      +.0096*exp(-square((wing-19)/12)-square((Y-q.nose-4)/12))
      +.0053*g(0,q.nose+9,9,14)
      -.003*exp(-square((wing-14)/7)-square((Y-q.nose-10)/4))
      +.00092*g(8,q.nose+25,7,11)-.00049*g(0,q.nose+25,6,10)
    const m=X/q.mouthW,l=Y-q.mouth+q.smile*square(m/48)
    const lips=.0048*exp(-square(m/37)-square((l+4)/(7*q.up)))+.0057*exp(-square(m/31)-square((l-7)/(7*q.low)))
      +.0104*g(0,q.mouth,58,34)-.0017*exp(-square((m-46)/7)-square(l/11))-.0011*exp(-square(m/37)-square(l/3.5))
    const eyes=(.005+.006*v)*g(q.eye-11,q.browY-5,51,25)-(.010+socket*.005+.0018*v)*g(q.eye-2,q.eyeY,53*q.eyeW,27)
      +.0117*g(q.eye,q.eyeY,29*q.eyeW,17*q.eyeH)+.0025*g(q.eye,q.eyeY+14,32,8)+.0016*g(q.eye,q.eyeY-12,28,6)-.0017*g(q.eye-32,q.eyeY-3,12,12)
    // Continue the malar plane toward the outer eye, then carve the notch
    // between the cheekbone and the angle of the jaw.
    const contours=(.009+.00175*full+.003*v)*g(98,39-height*24,58,46)-(.0011+.002*v)*g(111,99,37,46)
      +(.012+.007*tip+.003*v)*g(0,175,48,28)+.001*jaw*a+.0039*g(0,85,81,61)+.0081*g(92,-72,78,84)
      +v*(.004*g(35,-37,32,26)+.003*g(76,131,42,26)-.0021*g(8,146,31,13))
    heightAt=f*clamp((Y+198)/60)*(nose+lips+eyes+contours)
   }
   points.setXYZ(i,x*(1+side),y-reach+.0019*bell(Y-204,11)*bell(X,19),z-heightAt)
  }
  const clay=cleanClay(s.clay)
  if(clay)mold(points.array,points.array,clay.base,decodeBrush(clay.d))
  points.needsUpdate=true
  geo.computeVertexNormals();geo.computeBoundingSphere()
 }
}
function tint(hex,shade,amount){
 const a=parseInt(hex.slice(1),16),b=parseInt(shade.slice(1),16)
 return '#'+[16,8,0].map(j=>round(mix((a>>j)&255,(b>>j)&255,amount)).toString(16).padStart(2,'0')).join('')
}
function pen(c){
 const oval=(x,y,rx,ry,k,a=0)=>{c.fillStyle=k;c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fill()}
 const fill=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))}
 const line=(d,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d))}
 const glow=(x,y,w,h,col,alpha=1)=>{
  c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=alpha
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,col);g.addColorStop(1,col+'00')
  oval(0,0,1,1,g);c.restore()
 }
 c.lineCap=c.lineJoin='round'
 return {c,oval,fill,line,glow}
}
function skin({c,oval,glow,line},s,q){
 const v=q.bone
 const rng=random(685),dark=tint(s.tone,'#660e0a',.58),light=tint(s.tone,'#fff6da',.65)
 const gradient=c.createLinearGradient(0,-206,0,211)
 for(const [t,u] of [[0,.48],[.3,.18],[.54,0],[.89,.07],[1,.25]])gradient.addColorStop(t,tint(s.tone,dark,u))
 c.fillStyle=gradient;c.fillRect(-256,-240,512,512)
 for(const d of [-1,1]){
  c.save();c.scale(d,1)
  glow(107,47,84,67,'#cc2439',.034+.36*s.blush/100)
  glow(89,62,71,48,'#f66844',s.blush/260)
  glow(108,31,58,25,light,.28)
  glow(103,55,55,46,s.rouge,s.blush*.0012)
  glow(89,79,82,29,'#ffc8a0',.13)
  glow(102,142,53,41,dark,.22)
  glow(55,178,37,32,dark,.19)
  glow(125,-58,45,74,'#6e2e2b',.37)
  glow(87,-154,100,57,'#3b1715',.36)
  // Darken the skin just under the roots. Vary the edge on each side
  // independently so the small overlapping locks never form a straight seam.
  if(!s.tress){
   const brushed=s.coif>=4||s.fringe>=4
   const fine=random(d===1?93:324),shade=tint(s.dye,'#531f1c',.3)
   for(let i=0;i<=110;i++){
    const x=i*1.47,t=x/175
    const y=brushed?-158-15*sin(t*PI)+64*t**3:-166+76*t*t
    glow(x,y-3,5.4,19+fine()*10,shade,.102)
    const n=y+fine()*15
    line(`M${x-3} ${n} q5 -4 11 -22`,shade+'47',.42+fine())
   }
  }
  glow(3,-157,64,37,'#512522',.12)
  glow(151,58,32,93,dark,.25)
  c.save();c.translate(117,85);c.rotate(-.72)
  glow(0,0,66,31,'#6a302e',.22*v);c.restore()
  glow(116,125,28,32,light,.28*v)
  glow(q.eye-32,q.eyeY-9,35,38,'#602622',.37*v)
  glow(q.eye+23,q.eyeY-5,39,42,'#4b1d17',.22*v)
  glow(q.eye+27,q.eyeY+19,23,14,light,.29)
  glow(q.eye,q.eyeY+22,36,9,dark,.24)
  glow(q.eye,q.eyeY+17,26,6,light,.42)
  glow(q.eye+24,q.eyeY+4,34,20,'#70382f',.22)
  glow(71,-75,53,17,light,.21)
  glow(168,-3,47,139,dark,.44)
  glow(q.eye,q.eyeY-10,56*q.eyeW,40,dark,.42)
  glow(q.eye,q.eyeY+11,52*q.eyeW,13,dark,.38)
  glow(q.eye+6,q.eyeY-10,52*q.eyeW,31,tint(s.rouge,'#621633',.33),s.shadow*.006)
  glow(q.eye+25,q.eyeY+5,43*q.eyeW,15,s.rouge,s.shadow*.004)
  glow(q.eye,q.browY+14,45,9,light,.44)
  c.save();c.translate(0,q.nose);c.scale(q.noseW,1)
  glow(20,-13,17,41,dark,.39)
  glow(23,7,13,12,dark,.5)
  glow(13,10,10,6,dark,.74)
  oval(14.7,9.5,6.3,2.63,tint(s.tone,'#320e0d',.67),-.16)
  line('M8 12 Q14 6 21 10',tint(s.tone,'#300f0f',.72),1.65)
  line('M23 12 Q31 8 25 -3',dark+'70',1.12)
  line('M14 13 Q20 13 22 11',light+'a1',1.21)
  glow(18,5,5,4,light,.61)
  glow(12,25,8,14,dark,.22)
  glow(6,24,5,11,light,.47)
  c.restore()
  const count=round(s.freckles*.8)
  for(let i=0;i<count;i++)oval(26+rng()*111,19+rng()*35+rng()*24,rng()*1.7+.8,rng()*1.1+.7,dark+(rng()>.5?'65':'46'))
  c.restore()
 }
 glow(0,q.nose,23,15,'#d55040',s.blush*.006)
 glow(0,q.nose-q.noseH-1,11,7,light,.88)
 glow(0,15,11,40,light,.59)
 glow(0,q.nose+14,18,11,dark,.48)
 glow(0,q.nose+26,6,10,dark,.11)
 glow(0,q.nose+20,8,5,light,.17)
 glow(0,q.mouth+2,56,28,s.rouge,.18)
 glow(0,q.mouth+21,35,11,dark,.47)
 glow(0,168,45,26,light,.43)
 if(s.mole===1)oval(q.eye+26,q.eyeY+26,2.4,2.3,'#54272b')
 if(s.mole===2)oval(-q.mouthW*51,q.mouth+9,2.4,2.3,'#54272b')
 if(s.mole===3)oval(0,q.browY+5,2.5,2.5,'#54272b')
 for(let i=0;i<6500;i++){
  c.fillStyle=rng()<.5?'#7535170c':'#ffeac31a'
  c.fillRect(rng()*386-193,rng()*409-200,.63+rng(),.67+rng())
 }
}
function beard({c,glow,line,oval},s,q){
 if(!s.beard)return
 const rng=random(438),brown=tint(s.dye,'#261a21',.5),long=s.beard===3,hair=s.beard!==1
 const level=q.mouth,x0=q.mouthW*46
 glow(0,181,78,60,brown,hair?.38:.24)
 glow(0,level+25,15,8,brown,hair?.54:.18)
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  glow(x0*.48,level-15,40,12,brown,hair?.56:.16)
  c.save();c.translate(115,116);c.rotate(.65)
  glow(0,0,29,138,brown,long?.48:.29);c.restore()
  // Vary stubble density along the jawline. Never darken the lip seam.
  for(let j=0;j<2100;j++){
   const x=rng()*155,y=56+rng()*146
   const lip=(y-level+19-11*(x/x0)**2)/(.65+x*.006)
   const sideburn=2*Math.exp(-square((x+1.12*y-228)/34))
   const lower=1.4*Math.exp(-square((y-206+x*.28)/30))
   const upper=x>x0?0:1.26*Math.exp(-square(lip/10))
   if(y<level+22&&x<x0+5&&upper<.15)continue
   // Fade before the UV cut at the back of each receding jaw ring.
   const edge=173-.64*(y-61)-Math.max(0,y-154)*.78
   if(rng()>.76*Math.max(sideburn,lower,upper)*clamp((y-55)/30)*clamp((edge-x)/31))continue
   oval(x,y,.35+rng()*.38,.64+rng()*.83,brown+(j%3?'6b':'92'),.29+rng()*.69)
  }
  if(hair){
   // Each half of the moustache follows the chosen cupid's bow and lip width.
   for(let j=0;j<95;j++){
    const u=rng(),x=3+u*(x0-9),w=(x/x0)**1.5
    const y=level-15-q.up*9+w*13+rng()*9
    const h=5+rng()*9+w*12
    line(`M${x} ${y} q${h*.6} ${u*5} ${h*(1-u*.32)} ${4+w*(long?17:7)}`,brown+(j%3?'de':'9c'),.84+rng()*.9)
   }
   for(let j=0;j<200;j++){
    const x=rng()*(long?63:64),u=x/61
    const y=level+24+9*Math.sin(Math.min(1,u*2)*PI*.63)+rng()*32
    line(`M${x} ${y} q-1 9 ${-u*9+rng()*4} ${long?47:27}`,brown+(u>.79?'3a':j%6?'b9':'65'),(.78+rng()*1.5)*(1-u*.62))
   }
  }
  c.restore()
 }
}
function scar({c,line,glow},s,q){
 if(!s.scar)return
 c.save();c.translate(q.eye+23,q.browY-19)
 c.rotate(-.37)
 glow(0,6,9,29,'#67271d',.62)
 line('M0 -21 L-1 1 L1 19','#67271dcd',4)
 line('M0 -22 L0 0 L1 18',s.tone+'e2',3.1)
 if(s.scar===2){
  c.translate(0,27)
  line('M2 -12 Q-1 13 1 36 L-2 78','#6a2e22ab',2.8)
  line('M0 0 Q-3 11 -1 36 L-4 75','#ffdeb099',1.48)
  for(let i=0;i<4;i++)line(`M-6 ${32+i*7} l9 4`,'#76392586',.78)
 }
 c.restore()
}
function mark({c,oval,line,fill},s,plum){
 const kind=s.mark|| (plum?2:1)
 if(kind===1)return
 c.save();c.translate(0,-91)
 const scale=.94+center(s.markSize)*.4
 c.scale(scale,scale)
 const red=s.ink,gold=tint(s.ink,'#ffe6ad',.68)
 if(kind===2){
  for(let j=0;j<5;j++){oval(0,-7,3.25,6,red);oval(0,-5.9,1.02,3.9,gold);c.rotate(TAU/5)}
  oval(0,0,2.4,2.4,gold)
  oval(0,16,1.9,3,red)
 }else if(kind===3){
  fill('M5 -15 A14 14 0 1 0 13 7 A12 12 0 0 1 5 -15',red)
  line('M11 -8 L11 -2 M8 -5 H14',gold,2)
  oval(0,16,1.4,2.6,red)
 }else if(kind===4){
  fill('M0 18 Q-14 6 -6 -2 Q1 -10 0 -19 Q9 -9 6 2 Q17 -2 13 -8 Q20 1 8 9 Q2 12 0 18 M-10 8 Q-22 4 -14 -9 Q-15 -4 -10 0Z',red)
  oval(0,3,2.9,7,gold,.29)
 }else{
  fill('M0 -17 Q1 -2 12 0 Q1 2 0 16 Q-1 2 -12 0 Q-1 -2 0 -17',red)
  for(const d of [-1,1]){oval(15*d,3,1.9,1.9,gold);oval(19*d,-4,1.6,1.6,red)}
  oval(0,18,1.7,1.7,red)
 }
 c.restore()
}

function lips({c,oval,fill,line,glow},s,q,wow,happy){
 c.save();c.translate(0,q.mouth);c.scale(q.mouthW,1)
 const red=tint(s.rouge,s.tone,.28*q.bone),deep=tint(red,'#290c1c',.64),rose=tint(red,s.tone,.32)
 if(wow){
  fill('M-41 2 C-28 0 -16 -15 -8 -12 Q0 -9 8 -12 C16 -15 28 0 41 2 Q0 32 -41 2',rose)
  fill('M-40 2 C-22 1 -18 -14 -8 -12 Q0 -9 8 -12 C18 -14 22 1 40 2 Q0 -3 -40 2',red)
  fill('M-36 2 Q-14 -2 -10 -5 Q0 -3 10 -5 Q14 -2 36 2 Q0 16 -36 2',deep)
  glow(1,10,21,7,'#ffccb1',.44)
  line('M-12 10 Q-5 12 4 11','#ffe1caac',1.42)
 }else if(happy){
  for(const d of [-1,1])glow(53*d,-11,9,7,deep,.38)
  fill('M-56 -13 Q-21 -6 -12 -10 L0 -7 12 -10 Q22 -7 56 -13 Q0 46 -56 -13',red)
  fill('M-51 -11 Q0 1 51 -11 Q0 33 -51 -11',deep)
  fill('M-41 -8 Q0 0 41 -8 Q0 16 -41 -8','#fff8e8')
  line('M-15 9 Q0 15 15 9',rose,2)
 }else{
  const h=-q.smile,a=-q.up*(10+center(s.bow)*2),b=-q.up*(7-center(s.bow)*3),l=16*q.low
  const seam=`M-47 ${h} Q-30 1 -11 -.55 Q0 2.8 11 -.55 Q30 1 47 ${h}`
  const sheen=c.createLinearGradient(0,0,0,l*1.08)
  sheen.addColorStop(0,tint(red,deep,.35));sheen.addColorStop(.43,rose);sheen.addColorStop(1,tint(red,s.tone,.5))
  const upper=c.createLinearGradient(0,a,0,1)
  upper.addColorStop(0,tint(red,s.tone,.23));upper.addColorStop(.68,red);upper.addColorStop(1,tint(red,deep,.54))
  fill(`M-47 ${h} Q-22 ${h*.28+l*1.27} 0 ${l} Q22 ${h*.28+l*1.27} 47 ${h} Q29 0 10 -.6 Q0 3 -10 -.6 Q-29 0 -47 ${h}`,sheen)
  fill(seam+` Q29 ${h*.75} 11 ${a} Q8 ${a-.75} 0 ${b} Q-8 ${a-.75} -11 ${a} Q-29 ${h*.75} -47 ${h}`,upper)
  glow(0,1,43,5,deep,.55);line(seam,deep,1.45)
  const rng=random(187)
  for(let j=0;j<34;j++){
   const x=rng()*59-29,u=x/29,level=2+rng()*5
   const len=(1-u*u)*5+1.4
   line(`M${x} ${level} q${u*.95} ${len*.58} ${-u*1.4} ${len}`,j%2?'#fff4df54':deep+'2d',.32+rng()*.58)
  }
  glow(0,l*.53,23,l*.35,'#ffd6bd',.39)
  c.save();c.scale(1,q.low)
  line('M-14 7 Q-10 8 -5 8 M-2 8 L4 8','#fff4df73',1.12)
  c.restore()
  for(const d of [-1,1])glow(46*d,h,5,4,deep,.47)
 }
 c.restore()
}
function brow({c,line,fill,glow},s,q,wow,happy){
 const lift=center(s.arch)*11,slant=center(s.browTilt)*18
 const dark=tint('#261621',s.dye,.5),v=q.bone,rng=random(319)
 c.save()
 c.translate(q.eye-43,q.browY+(wow?-13:happy?-4:0))
 c.transform(1,-slant/107,0,1,0,0)
 const y=t=>-6*t-(7.+lift*.98)*sin(PI*pow(t,1.48))+(5-8*v+lift*.23)*pow(t,4)
 const width=t=>(1.42+4.7*pow(sin(PI*pow(t,.56)),.45))*q.browH*min(1,.25+t*8,(1-t)*4.1)
 const xy=(t,side)=>[108*t,y(t)+side*width(t)]
 const points=Array.from({length:36},(_,i)=>i/35)
 const shape=new Path2D('M'+[...points.map(t=>xy(t,-1)),...points.reverse().map(t=>xy(t,1))].join('L')+'Z')
 glow(51,-6,62,14,dark,.32)
 const gradient=c.createLinearGradient(0,0,108,0)
 for(const [t,a] of [[0,'10'],[.15,'8e'],[.45,'d7'],[.7,'e1'],[1,'9b']])gradient.addColorStop(t,dark+a)
 c.fillStyle=gradient;c.fill(shape)
 for(let j=0;j<120;j++){
  const t=rng()*.91,end=min(1,t+.036+.17*t+.07*rng()),u=t+.45*(end-t)
  const level=rng()*.93
  const [x,a]=xy(t,.35+.8*level),[z,b]=xy(end,.55-1.77*level),[w,m]=xy(u,.17-.21*level)
  line(`M${x} ${a} Q${w-1.9} ${m-1.84+1.8*rng()} ${z} ${b-2.35*rng()}`,dark+(j%3?'72':'af'),.32+rng()*.85)
 }
 c.restore()
}
function eyes(p,s,q,wow,happy,shut,look){
 const {c,oval,line,fill,glow}=p
 const blink=happy?0:1-shut
 const irisDeep=tint(s.iris,'#0b0918',.8),irisSun=tint(s.iris,'#fff4b3',.39)
 const lash=s.lash*.01
 for(const d of [-1,1]){
  c.save();c.scale(d,1);brow(p,s,q,wow,happy)
  c.translate(q.eye,q.eyeY)
  c.transform(q.eyeW,-q.tilt,0,q.eyeH,0,0)
  if(blink<=.01){
   line(happy?'M-32 5 Q-6 -10 35 6':'M-33 4 Q-5 19 39 -7','#442027',2.42+lash*2.15)
   line(happy?'M0 -1 Q21 0 40 3':'M8 8 Q28 4 44 -6','#301a21',2.1)
   glow(0,-6,35,16,'#ad4534',.38)
   if(happy){
    line('M-22 0 Q-6 -11 25 -2','#873d3799',1.86)
    line('M-25 9 Q-2 13 31 7','#873d3773',1.18)
    glow(5,22,47,24,'#c43d27',.22)
   }else{
    line('M-19 4 Q4 11 29 -3','#83382985',1.56)
    glow(-3,-5,27,10,'#ffdbc7',.41)
   }
  }else{
   c.scale(1,blink*(wow?1.34:1))
   const edge=new Path2D('M-35 5 C-17 -10 6 -16 29 -8 L36 -9 C26 3 11 12 -5 11 Q-22 10 -35 5Z')
   glow(4,0,45,23,'#81291f',.48)
   glow(-30,3,13,8,'#992f21',.82)
   c.save();c.clip(edge)
   const white=c.createLinearGradient(0,-13,0,13)
   white.addColorStop(0,'#846765');white.addColorStop(.32,'#c2afaa');white.addColorStop(.70,'#f8ece1');white.addColorStop(1,'#c7a29b')
   c.fillStyle=white;c.fill(edge)
   glow(-34,5,14,12,'#a53c32',.87)
   glow(30,-4,14,12,'#763c31',.72)
   c.translate(-2.5+look*d*.88,wow?-2:-1.5)
   // Iris stays approximately circular as the palpebral aperture changes.
   const scale=(.995+center(s.pupil)*.21)*(.77+.23*q.eyeH)
   c.transform(scale/q.eyeW,q.tilt*scale/q.eyeW/q.eyeH,0,scale/q.eyeH,0,0)
   oval(0,0,14.9,15.2,'#1d1420')
   const iris=c.createLinearGradient(0,-14,0,14)
   iris.addColorStop(0,'#141023');iris.addColorStop(.41,irisDeep)
   iris.addColorStop(.79,s.iris);iris.addColorStop(1,irisSun)
   oval(0,0,13.5,14,iris)
   for(let j=-13;j<=13;j++)oval(11*sin(j*.117),11*cos(j*.117),.33,j%3?1.56:2.6,(j%2?irisSun:irisDeep)+'a3',-j*.117)
   oval(0,-1,7.5,7.8,'#0e0a18')
   glow(-d*.5,7.9,8.5,4,irisSun,.24)
   line('M-13 -2 Q0 -5 13 -1','#bbe4fa61',.96)
   glow(d*5,-3.7,7,6,'#e1f0fd',.83)
   oval(d*5,-3.7,3.1,2.73,'#fff8de')
   oval(d*8.8,-.7,.99,1.07,'#f5ffff')
   oval(-d*7,7,1.25,.98,'#ffefd3');oval(-d*4.55,8,.67,.61,irisSun)
   c.restore()
   line('M-35 5 Q-20 12 -4 11 Q15 11 33 -6','#542529aa',1.15)
   line('M-29 6 Q-20 9 -9 10','#ffdebfbc',1.13)
   line('M6 10 Q20 7 29 -1','#fee4b896',1.05)
   oval(-28,5,.96,.87,'#fff4df91')
   line('M-30 8 Q-5 18 14 9','#ffedcfbf',1.29)
   line('M-25 12 Q-4 19 21 8','#7d3b3072',1.1)
   c.save();c.globalAlpha=.63+lash*.37
   fill(`M-35 5 Q-4 -21 28 -11 L${38+16*lash} ${-11-8*lash} Q33 -5 21 2 Q33 -8 22 -9 Q-6 -14 -35 5`,'#25151c')
   line('M-33 4 C-17 -10 6 -16 29 -8 L36 -10','#211019',1.58+lash*2.8)
   line('M-27 -3 C-4 -20 10 -19 30 -14 Q34 -13 38 -15','#7d332fbe',1.78)
   line('M-23 -3 Q-7 -16 11 -16','#ffd4aca6',1.27)
   for(let j=0;j<16;j++){
    const t=j/16,k=sin(j*23)
    line(`M${5+29*t} ${-11+3*t} q${3+t*5} .8 ${4+9*t+1.4*k} ${-2.6-lash*6+1.95*k}`,'#271516be',.35+lash*.97)
   }
   for(let j=0;j<6;j++)line(`M${9+j*3} ${9-j*1.73} l5 2`,'#4e22259f',.71+lash*.38)
   c.restore()
  }
  c.restore()
 }
}
export function sculpt(target){
 const size=1024,sc=size/512
 const surface=document.createElement('canvas'),pigment=document.createElement('canvas')
 surface.width=surface.height=pigment.width=pigment.height=size
 const c=surface.getContext('2d'),p=pen(c)
 const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const carve=skull(target,map)
 const original=portraitHead(target.children.find(o=>o.name==='妆镜 · 面骨'),map,surface,pigment)
 let last='',expr='calm',shut=0,look=0,plum=false,face,q
 function draw(expression,closed,gaze,flower,vertical=0){
  expr=expression;shut=closed;look=gaze;plum=flower
  if(original.animate(expr,shut,look,plum,ref=>{
   if(face.mark!==ref.mark||face.ink!==ref.ink||face.markSize!==ref.markSize)mark(p,face,plum)
   if(face.scar!==ref.scar)scar(p,face,q)
   if(face.beard!==ref.beard)beard(p,face,q)
  },vertical))return
  const key=[expr,shut,look,plum].join('/')
  if(last===key)return
  last=key
  c.setTransform(1,0,0,1,0,0);c.drawImage(pigment,0,0)
  c.setTransform(sc,0,0,sc,size/2,240*sc)
  const happy=expr==='joy',wow=expr==='wonder'
  mark(p,face,plum);lips(p,face,q,wow,happy);eyes(p,face,q,wow,happy,shut,look);scar(p,face,q)
  map.needsUpdate=true
 }
 function setFace(s){
  face=s;q=landmarks(s)
  if(original.setFace(s,()=>{if(face===s)setFace(s)})){
   carve(null);last='';draw(expr,shut,look,plum);return
  }
  carve(s,q)
  c.setTransform(sc,0,0,sc,size/2,240*sc)
  skin(p,s,q);beard(p,s,q)
  const base=pigment.getContext('2d')
  base.setTransform(1,0,0,1,0,0);base.drawImage(surface,0,0)
  last='';draw(expr,shut,look,plum)
 }
 return {draw,setFace}
}

