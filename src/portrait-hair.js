import {hasSilhouette,portraitForelocks,strandInertia} from './portrait-strands.js'
import * as T from 'three'
import {portraitCoif,updo,combPalette,regalia} from './portrait-coifs.js'
import {wisps,drops} from './portrait-weaves.js'
import {castById} from './cast.js'
import {hasPlate} from './full-plates.js'
import {random,clamp,mix,TAU} from './atlas.js'
import {Batch,disposeTree} from './craft.js'

const {PI,abs,sin,cos,sqrt,min,max,pow}=Math
const vec=p=>new T.Vector3(...p)
const spline=p=>new T.CatmullRomCurve3(p.map(vec),false,'catmullrom',.52)
const s=t=>clamp(t)**2*(3-2*clamp(t))
const v3=(x,y,z)=>new T.Vector3(x,y,z)
const up=v3(0,1,0),right=v3(1,0,0)
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i))

// Position and cross section in head-local millimetres. Carry an orthonormal
// frame along each parting so a curved lock doesn't flatten at profile angles.
function groom(id){
 const pos=[],norm=[],axis=[],uv=[],index=[],flow=[]
 const rng=random(3131+id),noise=()=>rng()-.5
 const style=portraitCoif(id),special=hasSilhouette(style),styled=hasPlate(id)||special
 const arch=id===8||style?.front==='sweep',general=id===7||style?.front==='comb',lotus=id===9||style?.front==='part'
 const cap=['sage','scholar','official'].includes(style?.pin)
 const straw=style?.pin==='straw'
 const base=general?-3:lotus?6:arch?-1:2
 function row(p,n,d,u,t,value,motion){
  // Fit the hair to the lining so even flyaway strands emerge below the brim.
  if(cap&&p.y>51){
   const official=style.pin==='official',c=s((p.y-(official?51:85))/(official?22:27)),k=s((p.y-134)/87)
   const r=Math.hypot(p.x/(126-45*k),(p.z-19)/(138-47*k))
   const fit=mix(1,1/max(1,r),c)
   p.x*=fit;p.z=19+(p.z-19)*fit
  }else if(straw&&p.y>35){
   const y=290-.70*Math.hypot(p.x,p.z-18)-.122*(p.z-18)-.18*p.x
   if(p.y>y)p.y=y
  }
  pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);axis.push(d.x,d.y,d.z)
  uv.push(u,t);flow.push(value,motion)
 }
 function quad(a,b,c,d){index.push(a,b,c,a,c,d)}
 function lock(path,r,options={}){
  const {n=13,m=6,flat=.78,swing=0,rise=1,value=.64+rng()*.48,spin=0}=options
  const curve=Array.isArray(path)?spline(path):null
  const sample=curve?t=>curve.getPoint(t):path
  const pts=seq(n+1,sample)
  const key=rng()*110,f=typeof r==='function'?r:t=>r*(.21+s(t*6)*.79)*max(.005,1-pow(t,2.4))**.8
  const density=max(1,f(.4)*(special?4.26:2.61))
  let u
  for(let j=0;j<=n;j++){
   const t=j/n,p=pts[j],d=pts[min(n,j+1)].clone().sub(pts[max(0,j-1)]).normalize()
   if(j===0)u=new T.Vector3().crossVectors(d,abs(d.y)>.89?right:up).normalize().applyAxisAngle(d,spin)
   else u.addScaledVector(d,-d.dot(u)).normalize()
   const v=new T.Vector3().crossVectors(d,u)
   const radius=max(.035,f(t)),q=pos.length/3
   for(let k=0;k<=m;k++){
    const a=TAU*k/m,ca=cos(a),sa=sin(a)
    const N=u.clone().multiplyScalar(ca*flat).addScaledVector(v,sa).normalize()
    row(p.clone().addScaledVector(u,radius*ca).addScaledVector(v,radius*flat*sa),N,d,key+density*k/m,t,
     value*(.56+.44*s(t*5))*rise,swing*t*t)
    if(k<m&&j)quad(q+k-m-1,q+k-m,q+k+1,q+k)
   }
  }
 }

 // A continuous velvet underlayer follows the hairline between temples,
 // wraps behind the ears and converges on the knot at the occiput.
 const roots=[[0,94],[.18,98],[.45,103],[.67,93],[.85,69],[1,47],[1.18,33],[1.28,-37],[1.34,-18],[1.46,17],[1.59,21],[1.73,-12],[1.92,-68],[2.22,-83],[2.56,-93],[PI,-102]]
 function root(a){
  for(let j=1;j<roots.length;j++){
   const [x,y]=roots[j-1],[u,v]=roots[j]
   if(a<=u)return mix(y,v,s((a-x)/(u-x)))+base
  }
  return -102
 }
 function comb(a,t,off=0){
  const alpha=root(abs(a))+sin(a*21)*1.4
  let lat=mix(Math.asin((alpha-54)/169),PI/2-.0001,t)
  const θ=a+(style ? .36 : .51)*t*sin(a)+(style ? .09 : .2)*sin(t*PI)+.035*sin(a*6+t*7)*sin(t*PI)
  // Broader faces need a little clearance above the temple.
  const pad=style?(styled&&!general?3:8)*s((abs(a)-.32)*2.5)*(1-s((abs(a)-1.38)*1.8)):0
  const fade=s(t*8),bulge=off+3*fade+.85*cos(a*41)*sin(PI*t)+1.9*sin(a*13+t*3)+pad
  const x=(121+fade*8.2+bulge)*cos(lat)*sin(θ)
  const y=54+(169+bulge)*sin(lat)
  const z=13-(134+10.5*fade+bulge)*cos(lat)*cos(θ)+28*t*t
  return v3(x,y,z)
 }
 const A=104,B=18
 for(let j=0;j<=B;j++){
  for(let i=0;i<=A;i++){
   const a=TAU*(i/A-.5),t=j/B,p=comb(a,t),q=pos.length/3
   const d=comb(a,min(1,t+.002)).sub(comb(a,max(0,t-.002))).normalize()
   const n=p.clone().sub(v3(0,54,16)).normalize()
   row(p,n,d,410*i/A,t,.52,0)
   if(i<A&&j)quad(q-A-1,q,q+1,q-A)
  }
 }
 for(let i=0;i<48;i++){
  const a=TAU*((i+rng()*.45)/48-.5)
  const thick=(styled&&!general?5.5:9)+rng()*5
  lock(t=>comb(a,t*.99,-4+s(t*8)*(styled&&!general?4:7)),t=>.4+thick*pow(sin(t*PI),.7),{n:15,m:6,value:.48+rng()*.49})
  {
   const b=a+noise()*(styled?.014:.045)
   if(!styled)lock(t=>comb(b,t*.95,-1+s(t*5)*11),.44+rng()*.52,{m:3,n:12,value:1.3+rng()})
  }
  if(abs(a)<1.42){
   // Irregular baby hairs break up the skin/follicle transition.
   for(let j=0;j<(special?0:styled?2:4);j++){
    const b=a+noise()*.13
    const side=sin(b)>=0?1:-1,y=4+rng()*6
    lock(t=>{
     const v=comb(b+side*t*.10,t*.22,3+sin(t*PI)*4)
     v.y-=y*(1-t);v.z-=2
     return v
    },t=>(.07+.88*sin(PI*t))*.74,{n:5,m:3,value:.92+rng()*.68})
   }
  }
 }

 // Three kinds of parting and one fully brushed-back style. The parting
 // follows the brows and the left and right sections have independent lift.
 const seam=style?style.part:arch?17:lotus?7:id===0?-12:0
 const tidy=style&&!['tuft','curl'].includes(style.front)
 if(general){
  for(let i=0;i<26;i++){
   const a=(i-12.5)/13,edge=abs(a),x=91*a,flow=sin(a*7)*6+noise()*6
   const path=[[x,90-22*edge**3+flow*.33,-104+51*edge*edge],
    [x*1.18+10*edge,120-19*edge**3+flow,-124+72*edge*edge-flow],
    [x*1.15+16,151-37*edge**3+flow,-97+94*edge*edge-flow],
    [x*1.02+20,188-44*edge**3,-58+96*edge*edge-flow],
    [x*.58,219-19*edge**3,6+50*edge*edge],[x*.29,221,62]]
   lock(path,10+noise()*5,{n:17,m:6,value:.48+rng()*.66})
   lock(path.map(([x,y,z])=>[x+noise()*4,y+6,z-8]),.83,{n:14,m:3,value:1.52})
  }
 }
 if(special)portraitForelocks(style,{lock,spline,noise,rng,s})
 else for(const sign of [-1,1]){
  const side=p=>p.map(([x,y,z])=>[sign*x,y,z])
  const lift=style?.front==='open'?(sign===1?8:6):arch?(sign===1?(styled?-1:-14):16):lotus?(sign===1?0:6):sign===1?15:-2
  const start=sign*seam
  const count=general?0:11
  for(let j=0;j<count;j++){
   const t=j/(count-1),swell=sin(t*13+sign)*4.5
   const wave=(swell+noise()*(styled?4:7)),roll=sin(t*12+id)*(styled?3:6)+noise()*3
   const flow=lotus?9:0
   const arc=side([
    [start+9*t,96+base+35*t,-110+t*5],
    [23+start*.9+10*t,114+base+42*t+lift*.55+wave,-126+t*14+roll],
    [55+start*.59+16*t,98+66*t+lift+wave,-127+t*45+roll],
    [91+6*t+start*.24,69+74*t+wave+lift*.7,-112+t*53+roll],
    [122+7*t+roll*.7+flow,48+72*t+lift*.65+wave,-72+t*56],
    [139-17*t+roll*.6+flow,63+74*t+wave+lift*.25,7+t*22],
    [105-45*t,103+68*t,75+t*15],
    [38,192,82]
   ])
   if(styled){
    // Carry the fringe beyond the ear on the surface radius before tapering.
    // A straight line from the ear to the crown leaves a sawtooth seam.
    arc.splice(5,3,
     [sign*(145-9*t+roll*.41),66+69*t+wave+lift*.25,19+15*t],
     [sign*(126-28*t),108+58*t+wave,84+t*7],
     [sign*(85-11*t),155+37*t,104-15*t],
     [sign*35,201,86])
   }
   if(style){
    // Higher dressed temples for the court, asymmetric fringe for travellers.
    const formal=['phoenix','pearl','plum','frost','camellia','pear','coral','beads','dragon','crescent','wings'].includes(style.pin)
    const soft=style.front==='curl'||style.front==='tuft'
    const bow=style.pin==='guard'?22:style.pin==='swallow'?-11:style.pin==='fern'?1:formal?12:soft?-8:style.front==='part'?6:-2
    const width=formal?10:soft?4:style.back==='mist'?0:5
    for(let k=1;k<=5;k++){
     const ease=sin(k*PI/6)
     arc[k][0]-=sign*width*ease
     arc[k][1]+=ease*(bow+sign*seam*.32)*(1-.6*t)
     if(styled&&['guard','bamboo','wood','flame','cloud','ocean'].includes(style.pin))arc[k][1]+=ease*15*s(1-t)
     arc[k][2]-=ease*(soft?7:2)
    }
   }
   if(styled){
    const crest=sin(1.68*j+sign*.91)
    for(let k=1;k<=5;k++){
     const bow=sin(PI*k/6)
     arc[k][1]+=bow*(crest*7+sign*4+sin(t*8)*4)
     arc[k][2]-=bow*(3+crest*4)
    }
   }
   const d=(styled?8.8:11)+6*rng()
   lock(arc,z=>d*(.14+.86*s(z*5))*(1-pow(z,4))**.77,{n:styled?28:21,m:7,value:.49+.75*rng(),spin:noise()*1.8})
   for(let k=0;k<2;k++){
    const r=styled?7+10*rng():9+10*rng(),dy=noise()*(styled?17:18)
    const p=arc.map(([x,y,z],i)=>[x+sign*(min(i,4)*r/4),y+dy+s((3-i)*.5)*6,z-s((5-i)*.25)*r])
    lock(p,.38+.51*rng(),{n:styled?27:21,m:3,value:1.16+rng()*.77})
   }
  }
  // Layers turn back over the ears. Short, roughly parallel arcs break the
  // silhouette without wrapping a closed loop around the head.
  for(let j=0;j<(styled?5:12);j++){
   const a=j/(styled?5:11),h=noise()*(styled?6:15)
   const arc=side([
    [83,134,-49],[114,93+31*a,-58+21*a],[126+8*a,53+h,-43+38*a],
    [133+4*a+h*.5,48+h+16*a,18+h],[109+10*a,69+h*2,78],[68,153,100]
   ])
   lock(arc,j%3?3.7:9.3,{n:15,m:5,value:.61+.56*rng()})
  }
  for(let j=0;j<(styled?0:tidy?5:11);j++){
   const a=rng(),h=noise()*(tidy?19:36)
   lock(side([
    [63,149,-51],[106,103+52*a,-94+41*a],[126+31*a,64+h,-78+62*a],
    [151+15*a,59+h*2,-15+h*2],[134+14*a,69+h*2.7,72],[81,113,101]
   ]),.37+rng()*.54,{n:17,m:3,value:1.4+.93*rng()})
  }
  // A short tapered sideburn softens the transition to the cheek.
  for(let i=0;i<9;i++){
   const w=noise()*10,d=6*noise(),y=-22-25*rng()-(general?19:0)
   const sideburn=style?[[101,103,-42],[119,65,-46+d],[118,34,-43+w],[116,5,-39+w],[112+d,-22,-33+w],[99+d,y,-34+w]]:
    [[79,82,-54],[104,36,-57+d],[111,4,-43+w],[110+d,-19,-37+w],[101+d,y,-37+w]]
   lock(side(sideburn),
    i>4?1.16:styled?6.1:8.2,{n:9,m:i>4?3:6,value:.63+rng()*.41})
  }
  // Loose filaments curl around the eye line and escape at the jaw.
  const longSide=arch?sign>0:lotus?sign<0:sign>0
  const drop=longSide?99:52
  for(let j=0;j<(style&&general?0:styled?(tidy?4:7):general?6:tidy?12:17);j++){
   const a=j/(styled?11:18),f=noise()*(styled?14:22),h=noise()*74,hang=sin(7*a+sign)*9
   const bb=general?19:0
   const path=side([
    [start+9+a*13,99+base,-113],
    [start*.9+29+24*a,116+22*a+base+f,-132+a*8],
    [59+29*a+bb*.66+start*.52,93+14*a+f,-131+a*24+bb],
    [71+41*a+bb,53+f,-121+32*a+bb*2],
    [79+43*a+bb+hang,13+f,-106+36*a+bb*2],
    [97+16*a+bb+hang,-21+f,-92+27*a+bb*2],
    [94+46*a+hang*2,-37+f-h*.43,-92+24*a+bb*2+f],
    [117+24*a+f*(styled?1.64:3),-drop-h,-85+26*a+f+bb*2]
   ])
   const r=j%7===2?(general?1.63:styled?6.5:4.9):j%3===2?1.73:.34+.52*rng()
   lock(path,t=>.05+pow(sin(PI*pow(t,.74)),.91)*r*(1.12-t)*(styled?.58:1),{n:22,m:r>1.5?6:3,swing:.18,value:.73+.94*rng()})
  }
  if(!general&&style?.front!=='open'){
   // Feathered front lock with an asymmetric tip at the cheek.
   const e=longSide?1:0
   for(let i=0;i<(styled?4:10);i++){
    const j=i/10,o=noise()*(styled?8:11)
    const path=side([
     [start+5,94,-113],[start*.8+25,121+o,-134],
     [53+o*.4,106+o,-140],[69+9*j+o,69,-132+o],
     [78+8*j+o,27,-113+o],[85+12*j+o,-17,-104+o],
     [93+18*j+o,-55-e*42,-86+o],[81+34*j+o,-78-e*64+o*3,-67+o]
    ])
    lock(path,i===0?3.9:.38+.46*rng(),{n:23,m:i?3:6,value:.62+.81*rng(),swing:.29})
   }
  }
 }

 // The coiled knot is the anchor for the filigree and trailing sections.
 if(style){
  updo(style,{lock,spline,v3,noise,rng,s})
  wisps(style,{lock,comb,rng,noise,s})
 }
 else{
  const K=general?50:lotus?70:49
  const Y=general?256:lotus?237:231
  for(let i=0;i<22;i++){
   const a=TAU*i/22
   lock(t=>{
    const angle=a+t*1.76,r=(K-6)*pow(sin(PI*t),general?.49:.8)
    return v3((lotus?14:0)+r*sin(angle),Y-55*cos(PI*t),49+r*cos(angle))
   },t=>14*(1-.46*t),{n:12,m:6,value:.45+rng()*.53})
  }
  if(!general&&!lotus){
   const side=arch?-1:1
   for(let i=0;i<36;i++){
    const a=i*2.4,r=sqrt(rng()),x=cos(a)*r,z=sin(a)*r
    const push=side*(160+noise()*120),sweep=noise()*123
    const end=-298-rng()*250,high=292+noise()*56,phase=rng()*TAU
    const p=[
     [x*31,196,48+27*z],[x*31,241,48+29*z],
     [side*18+47*x,high,73+z*44],[side*53+52*x,high-27,149+z*49],
     [push*.61+x*59,130+z*46,175+z*49],
     [push+x*61,26+z*77,213+z*57],
     [push+x*62+sweep,-92+z*52,261+z*65],
     [push+x*77,-193+z*68,281+z*56],
     [push*.85+x*70+sweep*.24,-277+z*49,291+z*72],[push+x*92+sweep*.71,end,285+z*70]
    ]
    const fly=i>15,d=fly?.46+1.48*rng():20+11*rng(),q=spline(p)
    lock(t=>{
     const v=q.getPoint(t),m=(fly?14:6)*s(t*4)
     v.x+=sin(t*28+phase)*m;v.z+=sin(t*35+phase)*m*.85
     return v
    },t=>d*(.65+.35*s(t*3))*max(.003,1-pow(t,2.6))**.92,{m:fly?3:7,n:45,swing:.92,value:fly?1.32:.52+rng()*.77})
   }
  }
  if(lotus){
   for(let i=0;i<31;i++){
    const a=i*2.4,x=cos(a)*rng(),z=sin(a)*rng()
    const r=i<15?16:1,phase=rng()*TAU
    const path=spline([
     [67+x*26,47,73+z*22],[86+x*33,-49,54+z*23],[105+x*30,-116,24+z*23],
     [123+x*28,-165,-42+z*18],[135+x*31,-206,-87+z*23],
     [154+x*42,-271,-136+z*28],[142+x*53,-352,-162+z*35],
     [152+x*47,-473,-173+z*28],[121+x*54,-505-rng()*166,-178+z*40]
    ])
    lock(t=>{
     const v=path.getPoint(t)
     v.x+=sin(t*20+phase)*(r>5?15:21);v.z+=cos(t*23+phase)*10
     return v
    },r,{n:32,m:r>5?7:3,swing:.07,value:r>5?.55+rng()*.72:1.36})
   }
   // A loose half-up fall from the bun into the long back waves.
   for(let i=0;i<25;i++){
    const x=81*noise(),phase=rng()*TAU,z=14*noise(),fine=i>=14
    const end=-493-rng()*206
    const path=spline([[x*.49,165,84],[x,48,132],[x*1.1,-73,110],[x*1.6,-165,117+z],[x*1.95,-242,166+z],[x*2.3,-325,181+z],[x*2.25,-418,179+2*z],[x*2.4,end,201+z]])
    lock(t=>{
     const v=path.getPoint(t)
     v.x+=s(t*2)*(19*sin(t*15)+13*cos(17*t+phase))
     v.z+=sin(t*22+phase)*8
     return v
    },t=>(fine?.74:22)*(1-t**3)**.84,{m:fine?3:6,n:25,swing:.41,value:fine?1.54:.44+rng()*.73})
   }
  }
  if(arch){
   const braid=spline([[-70,21,70],[-84,-61,49],[-101,-128,16],[-128,-171,-53],[-142,-229,-113],[-146,-338,-166]])
   for(let j=0;j<3;j++){
    lock(t=>{
     const p=braid.getPoint(t),a=t*PI*10+TAU*j/3,r=17-6*t
     const D=braid.getTangent(t)
     const normal=D.cross(right)
     return p.addScaledVector(right,sin(a)*r).addScaledVector(normal,sin(2*a)*r*.43)
    },t=>16-8*t,{n:73,m:7})
   }
   for(let n=0;n<15;n++){
    const f=noise()*23
    lock([[-145+f,-321,-159],[-146+f,-346,-166],[-149+f*2,-381,-173],[-142+f,-435+f*4,-167]],n>8?.85:7,{n:13,m:5,swing:.035})
   }
  }
 }
 const g=new T.BufferGeometry()
 function attach(name,arr,d){g.setAttribute(name,new T.Float32BufferAttribute(arr,d))}
 attach('position',pos,3);attach('normal',norm,3);attach('axis',axis,3);attach('uv',uv,2);attach('lockMotion',flow,2)
 g.setIndex(index);g.computeBoundingSphere()
 return g
}

// Anisotropic lighting: highlights move across the fibres as the head turns,
// rather than forming a single plastic spot. Fine threads fade out at distance.
const varying=`varying vec3 vFilament;
varying vec3 vSilk;
`
function fibreShader(wind,id,response){
 const mat=new T.MeshPhongMaterial({color:0x231e26,specular:0x06060a,shininess:12})
 if(hasPlate(id)||hasSilhouette(portraitCoif(id)))mat.defines={FILAMENT_GROOM:1}
 if([31,36,43,50].includes(id))mat.defines.SILVER_SIDES=1
 mat.onBeforeCompile=sh=>{
  sh.uniforms.hairWind=wind
  Object.assign(sh.uniforms,response)
  sh.vertexShader=varying+`
  uniform vec4 hairWind;
  uniform vec3 hairGuide[4];
  uniform mat4 hairToBody,bodyToHair;
  attribute vec2 lockMotion;
  attribute vec3 axis;
  `+sh.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vFilament=vec3(uv,lockMotion.x);
   #ifdef SILVER_SIDES
    float silver=smoothstep(78.,126.,abs(position.x))*(1.-smoothstep(82.,162.,position.y));
    vFilament.z*=1.+2.15*silver*(.82+.41*sin(uv.x*.72));
   #endif
   vSilk=normalize(mat3(modelViewMatrix)*axis);
   float shift=lockMotion.y;
   float gust=hairWind.x+position.y*.009;
   float along=clamp(uv.y,0.,1.);
   vec3 early=mix(hairGuide[0],hairGuide[1],smoothstep(.1,.47,along));
   vec3 late=mix(hairGuide[2],hairGuide[3],smoothstep(.66,1.,along));
   vec3 delay=mix(early,late,smoothstep(.35,.84,along));
   #ifdef FILAMENT_GROOM
    // A long wave travels down each plume. Trailing ends catch the most
    // breeze. Locks over the robe are pushed sideways, never through it.
    float stream=hairWind.x+position.y*.005+position.x*.0024;
    float gust2=hairWind.x*1.49+position.z*.021+position.y*.012;
    float swingX=sin(stream)*hairWind.y+sin(gust2)*8.+sin(2.1*stream)*9.+delay.x;
    float swingZ=hairWind.z+sin(stream*.88)*14.+delay.z;
    if(shift<0.){
     transformed.x-=shift*(swingX+sign(position.x)*.46*(hairWind.z+delay.z));
     transformed.y-=shift*(hairWind.w+cos(gust)*5.+delay.y*.57);
     transformed.z+=shift*(hairWind.z*.26+sin(gust)*12.);
    }else{
     transformed.x+=shift*swingX;
     transformed.z+=shift*swingZ;
     transformed.y+=shift*(hairWind.w+cos(gust*1.1)*9.+.08*abs(swingX)+delay.y);
    }
   #else
    transformed.x+=shift*(sin(gust)*hairWind.y+cos(gust*1.6)*11.);
    transformed.z+=shift*(hairWind.z+sin(gust*.7)*18.);
    transformed+=delay*shift*.53;
    transformed.y+=shift*(hairWind.w+cos(gust*1.1)*7.);
   #endif
   if(abs(shift)>.002&&position.y< -72.){
    // Transform into rib-cage space after both shoulder and neck movement.
    // A narrow nape collider blends into a swept elliptical mantle. Front
    // pieces are routed over it, the rear fall travels behind the blades.
    vec3 body=(hairToBody*vec4(transformed,1.)).xyz;
    float rise=1.-smoothstep(.401,.515,body.y);
    float shoulder=mix(.065,.251,rise);
    float width=sqrt(max(0.,1.-body.x*body.x/(shoulder*shoulder)));
    float depth=mix(.057,.163,rise);
    float flank=mix(.047,.097,rise);
    float surface=flank+width*(depth-flank)+.018;
    float factor=(1.-smoothstep(.443,.534,body.y))*(1.-smoothstep(shoulder*.85,shoulder+.035,abs(body.x)));
    if(shift<0.)body.z=mix(body.z,min(body.z,-surface),factor);
    else body.z=mix(body.z,max(body.z,surface),factor);
    transformed=(bodyToHair*vec4(body,1.)).xyz;
   }
  `)
  sh.fragmentShader=varying+sh.fragmentShader.replace('#include <opaque_fragment>',`
   float v=vFilament.x+.14*sin(vFilament.y*7.+vFilament.x*.09);
   float ridge=(.38*sin(1.37*v)+.29*sin(3.41*v)+.31*sin(4.95*v));
   float fibre=1.+ridge*(1.-smoothstep(.39,1.24,fwidth(v)));
   float roughnessNoise=.09*sin(.54*v+.4)+.08*sin(.93*v);
   float luster=vFilament.z*fibre;
   vec3 eye=normalize(vViewPosition);
   vec3 strand=normalize(vSilk);
   vec3 sheen=vec3(0.);
   #ifdef FILAMENT_GROOM
    float atten=1.-smoothstep(.3,1.48,fwidth(v));
    float strandId=floor(v*1.52);
    float noise1=fract(sin(strandId*3.71)*1127.71);
    float fibreAtten=.74+.26*smoothstep(0.,.27,vFilament.y);
    float micro=sin(5.72*v+.88*sin(vFilament.y*12.+.513*v));
    luster=vFilament.z*fibreAtten*(1.+(.43*ridge+.51*(noise1-.5)+.127*micro)*atten+.062*sin(v*.68));
    roughnessNoise*=.68;
    float lightness=clamp(dot(diffuseColor.rgb,vec3(.24,.65,.11)),.0,1.);
   #endif
   #if NUM_DIR_LIGHTS > 0
    for(int j=0;j<NUM_DIR_LIGHTS;j++){
     vec3 d=directionalLights[j].direction;
     vec3 H=normalize(eye+d);
     float h=dot(H,strand)+.14*dot(H,normal)+roughnessNoise;
     float spec=exp(-50.*h*h)+.27*exp(-13.*h*h);
     float lobe=pow(max(dot(normal,H),0.),2.);
     float glint=pow(1.-max(0.,dot(eye,normal)),3.)*max(dot(d,normal),0.);
     #ifdef FILAMENT_GROOM
      float roughSpec=exp(-72.*(h-.13)*(h-.13))*.35+exp(-10.*h*h)*.18;
      vec3 incident=directionalLights[j].color;
      vec3 tint=mix(vec3(.91,.91,1.),vec3(1.,.97,.85),lightness);
      float glimmer=.82+(.19*micro+.29*(noise1-.5))*atten;
      sheen+=incident*tint*((spec*.87+roughSpec)*lobe*.026+glint*(.021+.021*lightness))*glimmer;
     #else
      sheen+=directionalLights[j].color*(spec*lobe*.024+glint*.038);
     #endif
    }
   #endif
   #ifdef FILAMENT_GROOM
    outgoingLight=outgoingLight*(luster*.69+.12)+sheen*luster+diffuseColor.rgb*.17;
   #else
    outgoingLight=outgoingLight*(luster*.65+.11)+sheen*luster+diffuseColor.rgb*.17;
   #endif
   #include <opaque_fragment>`)
 }
 return mat
}

// Bent metal bands, bead settings and relief fretwork. Local +X is the
// viewer's left, as the in-game portrait camera looks down +Z.
function combwork(id){
 const b=new Batch(),gem=new Batch(),fabric=new Batch()
 const arch=id===8,general=id===7,lotus=id===9
 const style=portraitCoif(id),pale=0xffefda
 const [gold,deep,light,teal]=style?combPalette(style):
  arch?[0xcad6f0,0x485574,0xf6faff,0x546789]:[0xe7b65d,0x84461d,0xffe9a9,0x218b89]
 function wire(p,r,k=gold,n=6){
  for(let j=1;j<p.length;j++)b.rod(p[j-1],p[j],typeof r==='number'?r:r[j-1],typeof r==='number'?r:r[j],k,n,false)
 }
 function pearl(x,y,z,r=4,tint=pale){
  gem.ball(x,y,z,.91*r,r,.89*r,tint,9,6)
 }
 function ring(x,y,z,w,h,r,k=gold,tilt=0){
  wire(seq(30,t=>[x+w*cos(t*TAU),y+h*sin(t*TAU),z+tilt*sin(t*TAU)]),r,k)
 }
 function mount(x,y,z,r){
  b.ball(x,y,z,r*1.28,r*1.42,r*.68,deep,14,7)
  ring(x,y,z-r*.31,r*1.16,r*1.27,r*.18,light)
  ring(x,y,z-r*.58,r*.87,r*.99,r*.14)
  gem.ball(x,y,z-r*.64,r*.79,r*.93,r*.68,teal,14,9)
  gem.ball(x+r*.21,y+r*.46,z-r*1.21,r*.15,r*.12,r*.12,pale,6,4)
 }
 function blossom(x,y,z,size){
  for(let j=0;j<7;j++){
   const a=j*TAU/7
   const petal=seq(6,t=>[x+size*cos(a)*t,y+size*sin(a)*t,z-size*(.41*t*t+.14)])
   const w=seq(6,t=>size*(.026+.24*sin(PI*t)**.9))
   for(let i=1;i<6;i++)gem.rod(petal[i-1],petal[i],w[i-1],w[i],i<3?0xedc1ae:pale,8,false)
  }
  b.ball(x,y,z-size*.38,size*.23,size*.23,size*.23,gold,9,6)
  pearl(x,y,z-size*.48,size*.14)
 }
 function chain(x,y,z,rise){
  wire([[x,y,z],[x+4,y-rise*.23,z-6],[x+5,y-rise*.63,z-7],[x+3,y-rise,z-6]],.95)
  for(let j=0;j<7;j++){
   const h=j/7
   if(j%2)pearl(x+4,y-rise*h,z-6,3.7,j%3===0?teal:pale)
   else ring(x+4,y-rise*h,z-7,2.6,4,.92,gold)
  }
  const v=y-rise
  b.ball(x+3,v,z-6,4,3.8,4,light)
  gem.rod([x+3,v,z-6],[x+3,v-14,z-6],1.6,5.6,0x8dd6c3,10,false)
  gem.ball(x+3,v-14,z-6,5.6,6.1,5.6,0x9ee2d0,10,6)
 }
 if(style)regalia(style,{b,gem,fabric,wire,mount,pearl,blossom})
 else if(lotus){
  wire([[6,194,-29],[167,164,-37],[211,158,-33]],[4.1,3.3,.13])
  for(let side of [-1,1]){
   for(let j=0;j<(side===1?3:2);j++)blossom(side*(64+j*25),204-j*15,-36-j*4,21-j*3.5)
  }
  for(let i=0;i<17;i++){
   const t=i/16
   pearl(67-119*t,211+17*sin(t*PI),-17,4.1)
  }
  wire([[111,178,-42],[131,157,-37],[171,163,-37],[185,153,-29],[176,137,-29]],[3,4,3,2,1],teal)
  ring(163,158,-39,14,6,2,light)
  wire([[172,158,-36],[172,155,-36]],1.6)
  chain(172,155,-36,67)
 }else{
  const w=general?55:51,h=general?241:244
  const rail=(dy,r,k,a=0)=>wire(seq(39,t=>[w*sin(TAU*t),h+dy+a*cos(TAU*8*t),49-w*cos(TAU*t)]),r,k)
  b.pole(0,h-10,49,24,w-1,deep,w-2,32)
  rail(-10,3.6);rail(12,3.6);rail(0,2.2,light,4)
  for(let i=0;i<16;i++){
   const a=i*TAU/16
   b.ball(w*sin(a),h,49-w*cos(a),4.6,5.8,4.6,gold)
  }
  if(general){
   for(let j=0;j<9;j++){
    const a=TAU*j/9
    wire(seq(13,t=>{
     const θ=a+.17*sin(PI*t),r=54+11*sin(PI*t)-53*pow(t,5)
     return [sin(θ)*r,h+69*t,49-cos(θ)*r]
    }),3.15,j%3===1?light:gold)
   }
   rail(41,1.8)
  }else{
   wire([[-139,h-4,44],[124,h,44],[143,h+2,44]],[.1,3.1,.15],light,10)
   ring(119,h,44,12,8,2.2)
  }
  const y=h+3,z=-13
  for(let sg of [-1,1]){
   wire([[0,y-21,z-1],[19*sg,y-13,z],[37*sg,y-19,z+2],[44*sg,y+1,z],[52*sg,y+17,z+1],[25*sg,y+13,z],[0,y+37,z]],[3.9,4,2.1,3.7,.7,3.4,1.3])
   const curl=seq(19,t=>{const a=t*PI*2.5-1,r=13*(1-t*.7);return [sg*(30+r*sin(a)),y+r*cos(a),z-3]})
   wire(curl,2.4,light)
   pearl(31*sg,y,z-5,3.2)
  }
  mount(0,y,-19,14)
  if(arch){
   for(let k=0;k<2;k++){
    const d=k?5:81,l=k?95:132
    const p=t=>[50+l*t,y+d*t+sin(t*PI)*7,-12+33*t]
    wire(seq(22,p),1.3,light)
    for(let j=0;j<27;j++){
     const t=j/27,[x,v,w]=p(t)
     for(let sg of [-1,1]){
      const r=(k?8:14)*pow(sin(PI*t),.81)
      const q=t+.055
      const [aa,bb,cc]=p(q)
      gem.rod([x,v,w],[aa-r*sg*d/l,bb+sg*r,cc-.61*r],2.6,.24,j%4?0xe4e8f5:0x9da8c0,5,false)
     }
    }
   }
   wire([[120,h,44],[117,h+5,27],[119,y+7,8]],1.8,light)
   chain(119,y+7,8,62)
   b.pole(-146,-346,-166,14,17,deep,19,14)
   b.pole(-146,-339,-166,8,19,gold,20,14)
  }
 }
 const filigree=b.mesh(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffe7c9,shininess:48})),
 jewels=gem.mesh(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xfceaff,shininess:21}))
 filigree.name='浮雕金工';jewels.name='玉石与花钿'
 if(!fabric.pos.length)return [filigree,jewels]
 const cloth=fabric.mesh(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x090807,shininess:12}))
 cloth.name='幞头与绢带'
 return [filigree,jewels,cloth]
}

// Switching between thumbnails and the avatar may call setFace every frame.
// Keep a small LRU for actors walking in and out of range. CPU arrays are
// immutable; live characters release their own GPU buffers independently.
const templates=new Map()
function instantiate(source){
 const g=new T.BufferGeometry()
 for(const [key,a] of Object.entries(source.attributes))g.setAttribute(key,new T.BufferAttribute(a.array,a.itemSize))
 g.setIndex(new T.BufferAttribute(source.index.array,1))
 g.boundingSphere=source.boundingSphere?.clone()||null
 return g
}
function assemble(id,wind,response){
 const source=templates.get(id)||[groom(id),...combwork(id),drops(portraitCoif(id))].filter(Boolean)
 templates.delete(id)
 templates.set(id,source)
 if(templates.size>6)templates.delete(templates.keys().next().value)
 const [locks,...decor]=source
 const hair=new T.Mesh(instantiate(locks),fibreShader(wind,id,response))
 hair.name='发丝与鬓角'
 const mount=template=>{
  const mesh=new T.Mesh(instantiate(template.geometry),template.material.clone())
  mesh.name=template.name;mesh.castShadow=mesh.receiveShadow=true
  return mesh
 }
 return [hair,...decor.map(mount)]
}
export function portraitHair(pivot){
 let active=-1,group,hair,metal,earpiece
 const wind={value:new T.Vector4()},guides=strandInertia()
 const response={hairGuide:{value:guides.nodes},hairToBody:{value:new T.Matrix4()},bodyToHair:{value:new T.Matrix4()}}
 const torso=pivot.parent?.parent
 function mapShoulders(){
  if(!torso||!hair)return
  const m=response.hairToBody.value
  m.copy(torso.matrixWorld).invert().multiply(hair.matrixWorld)
  response.bodyToHair.value.copy(m).invert()
 }
 function setFace(model,id){
  if(active!==id&&group){
   pivot.remove(group);disposeTree(group);group=hair=metal=earpiece=null
  }
  active=id
  if(![0,7,8,9].includes(id)&&!portraitCoif(id))return
  if(!group){
   group=new T.Group();group.scale.setScalar(.001);group.name='束发与簪'
   guides.reset()
   const pieces=assemble(id,wind,response)
   hair=pieces[0];metal=pieces[1];earpiece=pieces.find(m=>m.name==='耳坠')
   group.add(...pieces);pivot.add(group)
   hair.onBeforeRender=mapShoulders
  }
  const stock=id>=16?'#ecb85d':['#ddaa5a','#ceae6a','#c5cedd','#bfdbcb'][[0,7,8,9].indexOf(id)]
  hair.material.color.set(model.dye||'#221f2d')
  metal.material.color.set(0xffffff)
  if(model.metal&&model.metal!==stock)metal.material.color.lerp(new T.Color(model.metal),.83)
  if(earpiece){
   const standard=castById(id)?.face.ear
   earpiece.visible=model.ear!==1&&model.ear===standard
   earpiece.position.y=-44
  }
  const width=clamp(((model.width??50)-50)*.02,-1,1)
  group.scale.x=.001*(1+.062*width)
 }
 function step(t,run=0,flight=0,visible=true,rest=false,pose={}){
  if(!group)return false
  group.visible=!!visible
  if(!visible)return false
  guides.step(t,run,flight,pose)
  wind.value.set(t*1.37,19+28*run+28*flight,13+31*run+74*flight,9*run+26*flight+(rest?20:0))
  if(earpiece?.visible){
   earpiece.rotation.x=.059*sin(t*2.78)+run*.12*sin(t*6.3)-flight*.25
   return true
  }
  return false
 }
 return {setFace,step}
}

