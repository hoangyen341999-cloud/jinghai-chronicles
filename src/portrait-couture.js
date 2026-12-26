// Tailored collars, draped shoulder facings and hand-held fittings.
// All coordinates share the tailoring patterns in portrait-robes.
import * as T from 'three'
import {Batch} from './craft.js'
import {clamp,mix} from './atlas.js'
const {PI,sin,cos,max,min,abs}=Math,TAU=PI*2
export const bespoke=p=>['M04','F03','N04'].includes(p?.code)
let wavemap
export function waveImage(){
 if(typeof Image==='undefined'||typeof document==='undefined')return null
 if(!wavemap){
  wavemap=new Image()
  wavemap.src=require('../art/ling-silk.webp')
 }
 return wavemap
}
const white=0xf4e8d7
export function couture({grid,rect,tuck,wire,pin}){
 function neckline(b,m,p,q,shoulder){
  const sea=p.code==='M04',cloud=p.code==='N04',pearl=p.code==='F03'
  const metal=cloud?0xbcb6d8:sea?0xcdb287:0xd8b582
  const silk=sea?0x8ba69c:cloud?0xe8dfeb:0xe9d3b4
  const tint=cloud?0xe6dfec:sea?0x93aba2:0x6b8e9b
  const lining=cloud?0x7f709b:sea?0x153e43:0x193754
  const neck=sea?.055:.045,base=sea?.514:cloud?.496:.499
  const breadth=q.breadth**.82,depth=q.depth**.75
  // Bias-cut stand collar across the nape. The outer lip is turned in
  // toward the lining, leaving a narrow shadow along the sewn edge.
  const stand=(u,v)=>{
   const a=(u-.5)*PI*1.249,h=cos(a)
   const w=neck+.034*v+.003*sin(PI*v)
   return [w*sin(a)/breadth,base+.008*h-.065*v,
    (.003+h*(w+.006)+.011*v)/depth]
  }
  grid(b,48,7,stand,(u,v)=>rect(p.cuff,u,v),tint,(u,v)=>.82+.13*cos(u*PI*8))
  for(const v of [0,.094,.912])tuck(m,u=>stand(u,v),v===0?metal:silk,v===0?.00155:.00083,45)
  grid(m,45,3,(u,v)=>{
   const [x,y,z]=stand(u,0)
   return [x*(1-.143*v),y-.01*v+.002*sin(v*PI),z*(1-.14*v)]
  },null,lining,(u,v)=>.94-.39*v)
  // The lapels overlap at different depths. Their ends ease into the sash.
  for(const side of [-1,1]){
   const front=side>0,stop=front?.626:.426
   const shape=(u,v)=>{
    const t=v*stop
    const phase=(.381-.381*t/.349)/(1+.61*t)
    const reach=(front?1:clamp((1-v)*5))
    const half=(.149-.041*clamp(t*4))*reach
    const at=.5-side*(phase+(u-.5)*half)
    const [X,Y,Z]=shoulder(clamp(at),t)
    const top=clamp(1-t*4.39)**2,off=clamp((.631-t)*17.2)
    const fold=.0021*sin(PI*3*u)+.0034*sin(PI*u)
    const [x0,y0,z0]=stand(front?1:0,u*.478)
    const x=mix(X*1.039,x0,top)
    const y=mix(Y+.002,y0,top)
    const z=mix(Z-off*((front?.021:.009)+fold+(sea?.009:0)),z0,top)
    return [x,y,z]
   }
   const swatch=pearl?p.shell:p.cuff
   grid(b,18,44,shape,(u,v)=>rect(swatch,u,v),0xffffff,(u,v)=>.88+.11*sin(u*PI)+.07*cos(v*TAU*3))
   // A separate narrow silk undercollar and double turned seam.
   grid(m,4,41,(u,v)=>{
    const [x,y,z]=shape(.19*u,v)
    return [x,y+.0002,z-.0012]
   },null,silk,u=>.82+.14*sin(PI*u))
   for(const edge of [0,.205,.929,1]){
    tuck(m,v=>shape(edge,v),edge===.929?silk:metal,edge===0||edge===1?.00126:.00078,43)
   }
   for(const edge of [0,1])grid(m,3,42,(u,v)=>{
    const [x,y,z]=shape(edge,v)
    return [x,y-.003*u,z+.012*u]
   },null,lining,(u,v)=>.87-.43*u)
   const stole=(u,v)=>{
    const t=.014+.61*v
    const at=.5-side*(.316-.117*sin(v*1.73)+(u-.5)*.152)
    const [x,y,z]=shoulder(at,t)
    const fold=.01*(.78+.51*cos(v*PI))*sin(u*PI)+.0027*cos(3*u*PI+v*5)
    return [x*1.026,y+.004*(1-v),z-(.015+fold)*clamp((.592-t)*26)]
   }
   grid(b,13,37,stole,(u,v)=>rect(pearl?p.shell:p.cloth,u,v),0xffffff,
    (u,v)=>.68+.34*sin(u*PI)+.089*cos(12*u-6*v))
   for(const edge of [0,.056,1])tuck(m,t=>stole(edge,t),edge===.056?silk:metal,edge===0?.00134:.0008,35)
  }
  if(pearl){
   // Fluted pearl shell and suspended teardrop at the crossing.
   const [x,y,z]=shoulder(.5,.324)
   const ball=(dx,dy,dz,r,c)=>m.ball(x+dx,y+dy,z-.035+dz,r,r,r,c,12,7)
   for(let i=0;i<9;i++){
    const a=(i-4)*.273
    wire(m,t=>[x+.027*t*sin(a),y+.029*t*cos(a),z-.036-.011*sin(PI*t)],t=>.0013+.004*sin(PI*t),i%2?0xeecbb4:0xf5e8d3,11)
   }
   ball(0,.004,-.017,.014,0xffead0)
   ball(0,-.016,-.012,.0041,metal)
   ball(0,-.025,-.012,.0063,0x96c4c6)
  }
 }
 function shoulders(b,m,p,d){
  const sea=p.code==='M04',cloud=p.code==='N04'
  const metal=sea?0xbfa170:cloud?0xada3c9:0xd0b181
  const glaze=sea?0x34616a:cloud?0x51466c:0x8dabaf
  const surf=(u,v)=>{
   const a=u*PI,f=sin(a),c=cos(a)
   const edge=sea?.082:cloud?.064:.061
   const slope=sea?.042:cloud?.079:.091
   const length=.105+edge
   const lift=.005*sin(6*u+3*v)+.003*cos(11*u-2*v)
   const tip=sin(PI*v)
   const x=-.092+length*v+.016*v*v*cos(2*a)
   const z=-(.088+.022*tip+.009*sea)*c-.008
   const y=.021+.071*f-.013*v-slope*v*v+.011*tip+lift+.014*cos(3*PI*v)*(1-f)
   return [d*x,y,z]
  }
  const texture=sea?p.shell:p.cloth
  grid(b,36,26,surf,(u,v)=>rect(texture,v,u),0xffffff,(u,v)=>.71+.22*sin(u*PI)+.13*cos(4*PI*v+u))
  const rim=(u,v)=>{
   const [x,y,z]=surf(u,1)
   return [x-d*.022*v,y-.003*sin(PI*v)-.008*v,z*(1-.048*v)]
  }
  grid(m,34,4,rim,null,glaze,(u,v)=>.72-.34*v)
  for(const v of [.942,1])tuck(m,u=>surf(u,v),v===1?metal:white,v===1?.00161:.00078,32)
  for(const u of [0,.035,.959,1])tuck(m,v=>surf(u,v),u===0||u===1?metal:white,.00124,32)
  if(sea){
   // Crest of the tide. The raised silver curl follows the inner third
   // of the shoulder, with a separate blue-green setting below it.
   for(let i=0;i<4;i++){
    const curl=t=>{
     const a=(t*1.56-.42)*PI
     const r=(.079+.016*i)*(1-.29*t)
     const [x,y,z]=surf(.163+sin(a)*r,.33+cos(a)*r*1.49)
     return [x,y+.004,z-.007]
    }
    wire(m,curl,t=>.00041+.00196*sin(t*PI),i%2?0xa7c9c7:metal,22)
   }
   const [x,y,z]=surf(.086,.557)
   pin(m,[x,y,z-.01],.011,p)
  }
 }
 function sash(m,p,f){
  // A rounded jade plaque with a turned gold edge sits proud of a woven
  // belt. The ornamental thread follows the same surface as the hooks.
  const ice=p.code==='N04'
  const metal=ice?0xb2a9c7:0xcdaa71,pale=ice?0xe9e2ee:0xf2dbc1
  const enamel=ice?0x413c59:0x537d78
  const width=ice?.057:.066,height=ice?.026:.039
  const centerY=.021
  for(const v of [.28,.415,.62,.731]){
   tuck(m,u=>{
    const [x,y,z]=f(u,v)
    return [x*1.031,y+.003*sin(TAU*u*6+v*12),z*1.064]
   },v>.4&&v<.7?enamel:metal,v>.4&&v<.7?.0063:.00169,67)
  }
  const rounded=c=>Math.sign(c)*abs(c)**.53
  const side=(u,v)=>{
   const r=.0001+v*.9999
   return [width*r*rounded(cos(u*TAU)),centerY+height*r*rounded(sin(u*TAU)),
    -.159-.012*cos(v*1.39)+.0028*cos(u*TAU*2)*v]
  }
  grid(m,59,8,side,null,enamel,(u,v)=>1.14-.43*v+.052*cos(6*TAU*u))
  for(const v of [.81,.959,1])tuck(m,u=>side(u,v),v<.9?pale:metal,v<.9?.0014:.00318,61)
  for(const d of [-1,1]){
   const X=d*(width+.018)
   m.ball(X,centerY,-.126,.019,.031,.012,metal,13,11)
   for(let j=0;j<7;j++){
    const a=TAU*j/7
    m.ball(X+.011*sin(a),centerY+.019*cos(a),-.136,.006,.007,.004,pale,8,6)
   }
   m.ball(X,centerY,-.141,.009,.012,.006,enamel,12,9)
   for(let j=0;j<3;j++){
    const path=t=>{
     const turn=t*1.61*PI+.76,spiral=.022*(1-.56*t)
     return [d*(.024+j*.006+spiral*cos(turn)),centerY+d*(spiral*sin(turn)+.005*(1-j)),-.171+.004*t]
    }
    wire(m,path,t=>.00019+.0025*sin(t*PI),j===1?metal:pale,26)
   }
   if(!ice){
    const string=t=>[d*(.115+.052*t+.005*sin(t*PI)),.024-.316*t,-.119-.069*t]
    tuck(m,string,metal,.00149,24)
    for(let i=0;i<9;i++){
     const [x,y,z]=string(i/8)
     const r=i%2?.0043:.011
     m.ball(x,y,z,r,r,r,i%2?metal:pale,10,8)
    }
    const [x,y,z]=string(1)
    m.ball(x,y-.022,z,.009,.017,.009,enamel,13,8)
    for(let j=0;j<10;j++){
     const c=.008*cos(TAU*j/10),s=.008*sin(TAU*j/10)
     wire(m,t=>[x+c*(.27+1.39*t),y-.039-.128*t,z+s-.042*t],.00172,j%3?metal:pale,4)
    }
   }
  }
  m.ball(0,centerY,-.174,.009,.009,.005,metal,14,8)
  m.ball(0,centerY,-.178,.006,.006,.004,pale,14,8)
 }
 return {neckline,shoulders,sash}
}

// A sheathed sword rests in the left hand. Local +Z follows the grip from
// the thumb down toward the tip, preserving its seat on a moving palm.
export function frostSword(wrist,place){
 const b=new Batch(),silver=0xbfb3ca,pearl=0xe9e4db,ink=0x282744,edge=0x69648c
 const shaft=(z,Z,r,R,c)=>b.rod([0,0,z],[0,0,Z],r,R,c,16)
 const ring=(z,r,c=silver,w=.0061)=>shaft(z,z+w,r,r,c)
 const line=(fn,n,r,c)=>{
  let a=fn(0)
  for(let i=1;i<=n;i++){const v=fn(i/n);b.rod(a,v,r,r,c,5,false);a=v}
 }
 shaft(-.114,.742,.023,.016,ink)
 for(const d of [-1,1])line(t=>[d*(.022-.006*t),-.006,-.11+t*.851],8,.0017,silver)
 for(const z of [-.107,-.092,-.054,-.046,.012,.07,.71,.724,.736])ring(z,z>.5?.018:.0245,z===-.054||z===.71?edge:silver)
 for(let i=0;i<7;i++){
  const z=.12+i*.079
  line(t=>[.015*cos(t*TAU),-.019+sin(t*PI)*.003,z+.022*sin(t*TAU)],13,.0012,edge)
 }
 shaft(-.303,-.11,.013,.014,0x3b365d)
 for(const d of [-1,1]){
  line(t=>[.0147*sin(d*TAU*t*6),.0147*cos(TAU*t*6),-.294+.179*t],62,.00134,silver)
  line(t=>[t*d*.052,.009*sin(t*PI),-.109-.005*sin(t*PI)+.012*t],13,.006,silver)
  b.ball(.05*d,0,-.096,.006,.009,.007,pearl)
 }
 for(const z of [-.307,-.289,-.146,-.133])ring(z,.017)
 b.ball(0,0,-.319,.022,.022,.026,0xaaa9bc,19,12)
 b.ball(.004,-.011,-.331,.009,.009,.01,pearl)
 const mesh=b.mesh(new T.MeshPhongMaterial({vertexColors:true,shininess:42,specular:0x9187aa,side:T.DoubleSide}))
 mesh.name='照霜 · 佩剑'
 place(wrist,mesh)
 mesh.position.set(.024,-.061,-.005)
 return amount=>{mesh.visible=amount>.92;mesh.scale.setScalar(clamp((amount-.92)*12.5))}
}
