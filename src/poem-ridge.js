import * as T from 'three'
import {random,TAU,clamp} from './atlas.js'
import {Batch} from './craft.js'
const {sin,cos,pow,abs,sqrt,max,min,PI}=Math
// Draw the leaves, needles and bare branches once per season. Trees and
// rock folds have world positions and reflect in the same water as the sky.
function leaves(colors,seed,snow){
 const image=document.createElement('canvas');image.width=1024;image.height=512
 const g=image.getContext('2d')
 const branch=(x,y,u,v,r,c)=>{g.lineWidth=r;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 g.lineCap='round'
 for(let i=0;i<4;i++){
  const x=256*i+128,pine=i<2,h=215-15*seed()
  g.save();g.beginPath();g.rect(256*i,0,256,256);g.clip()
  const tree=(x,y,r,a,d)=>{
   const X=x+r*cos(a),Y=y+r*sin(a)
   branch(x,y,X,Y,d*1.6+.24,'#413139')
   if(d){
    tree(X,Y,r*(.75+.09*seed()),a-.14-seed()*.62,d-1)
    tree(X,Y,r*(.72+.18*seed()),a+.08+seed()*.69,d-1)
    if(d>2)tree(X,Y,r*.85,a+(seed()-.5)*.48,d-1)
   }else{
    for(let j=0;j<90;j++){
     g.fillStyle=colors[j%4];g.globalAlpha=.45+seed()*.55
     const a=seed()*TAU,r=22*sqrt(seed())
     g.beginPath();g.arc(X+r*sin(a),Y+r*cos(a)*.73-j*.066,1+seed()*3,0,TAU);g.fill()
    }
    g.globalAlpha=1
   }
  }
  if(pine){
   const h=220-18*seed(),base=snow?['#436271','#6d8191','#e6f5ff','#fffaf2']:['#142e38','#203e3c','#435941','#577653']
   branch(x,255,x+4,255-h,6,'#39282a')
   for(let j=0;j<27;j++){
    const y=210-j*6.6,w=(.49+seed()*.59)*(1-j/30)*117,side=j%2?-1:1
    branch(x,y,x+w*side,y-8,2,'#432f2a')
    for(let k=0;k<300;k++){
     const a=seed(),u=x+w*a*side,v=y-8*a+4*sin(a*7)-seed()*21
     branch(u,v,u+side*4,v-1-seed()*10,seed()*3,base[k<135?0:k<225?1:2+(k%2)])
    }
   }
  }else tree(x,253,54,-PI*.5+(seed()-.5)*.18,5)
  g.restore()
 }
 const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace
 return map
}
export function ridges(scene,tone,lite){
 const {land,id,base,top}=tone,seed=random(2340+id),f=random(222)
 const snow=land===2,desert=land===3,steppe=id===27,sea=land===5
 const leaf=land===0?['#bd4b63','#ec6686','#f4a1ac','#ffd0c5']:land===4?['#831a1a','#bb3821','#db4822','#ffc059']:snow?['#afc7db','#a6bbd2','#fcfaff','#fffafa']:['#265148','#3d6444','#799342','#adc964']
 const ash=new T.Color(base),light=new T.Color(steppe?0xb09643:top)
 const points=[],colors=[],index=[],grove=new Batch()
 const put=(x,y,z,k)=>{points.push(x,y,z);colors.push(k.r,k.g,k.b)}
 const blend=(a,b,t)=>a.clone().lerp(b,clamp(t))
 function face(a,b,c,d){index.push(a,c,b,a,d,c)}
 function tree(x,y,z,height,kind=0,tint=1){
  const u=kind*.25,U=u+.25,w=height*.52
  const col=new T.Color(0xffffff).multiplyScalar(tint)
  for(const rot of [.04,1.51]){
   const l=w*cos(rot),m=w*sin(rot)
   grove.tile([x-l,y,z-m],[x+l,y,z+m],[x+l,y+height,z+m],[x-l,y+height,z-m],col,[u,.501,U,1])
  }
 }
 // Fractured, fluted crags. The two ridgelines use different scales so the
 // gaps slide across one another during the ascent.
 function peak(x,z,r,H,far=false){
  const n=far?22:42,h=far?11:23,start=points.length/3
  const steep=[.39,.145,.38,.9,.48,.44,.61,.21,.13][land]
  const phase=seed()*TAU,slope=seed()*.44-.22,vertical=land===1||land===8
  for(let i=0;i<=h;i++)for(let j=0;j<=n;j++){
   const v=i/h,a=j/n*TAU
   const ridge=.108*sin(5*a+phase)+.068*sin(11*a+v*2)+.046*sin(16*a-v*1.2)
   const R=r*(.039+pow(1-v,steep))*(1+ridge+(desert?0:.048*sin(a*8+7*v+phase)+.032*sin(a*3-16*v)))
   const X=x+cos(a)*R+slope*r*v,Z=z+sin(a)*R*.78
   const relief=(.035*cos(3*a+phase)+.017*sin(a*7-5*v))*Math.min(1,(1-v)*6)
   const y=(v+relief)*H-1.65
   const dr=sin(a*31+v*3+phase)*.15+cos(a*7-3*v)*.13+sin(a*56+v*25)*.097
   const frost=snow?1.75:1
   const col=blend(ash,light,(vertical?pow(v,4):v)*frost+dr+(far?.16:.04)).multiplyScalar(.87+.22*sin(a-1.2)+dr*.6)
   if(snow&&v+dr*.27>.6)col.lerp(new T.Color(0xe9f6f9),.9)
   put(X,y,Z,col)
   if(!far&&!desert&&!sea&&j%2===0&&y>.1&&seed()<(vertical?.028:.066))tree(X,y-.36,Z,.86+seed()*2.67,j%4?1:0,.75)
   if(i&&j){const k=points.length/3-1;face(k-n-2,k-n-1,k,k-1)}
  }
 }
 for(let i=0;i<36;i++){
  const a=i/36*TAU,d=141+seed()*61
  peak(cos(a)*d,sin(a)*d-20,24+seed()*44,((sea?5:22)+seed()*(sea?12:desert?36:76))*(land===8&&sin(a)<-.7?.32:1),true)
 }
 for(let s of [-1,1]){
  for(let i=0;i<11;i++){
   const z=31-i*14,x=s*(42+seed()*35)
   const h=[18,57,26,26,34,12,24,45,49][land]
   peak(x,z,min(abs(x)-21,18+seed()*25),h*(.68+seed()*.9))
  }
 }
 if(land===1){peak(3,-69,24,52);peak(-21,-72,18,69);peak(22,-70,19,57)}
 if(land===7){peak(-22,-38,15,38);peak(27,-52,18,44)}
 if(land===8)for(let i=0;i<6;i++)peak((i%2?-1:1)*(31+seed()*22),-42-i*7,12,25+seed()*36)
 if(land===5){peak(-32,-24,18,19);peak(27,-69,12,10);peak(-15,-99,9,7)}
 // The centre channel remains open, even at the low point of each camera rail.
 for(const sign of [-1,1]){
  if(sea)continue
  const start=points.length/3,rows=lite?82:144,N=20
  for(let j=0;j<=rows;j++)for(let k=0;k<=N;k++){
   const z=76-j*180/rows,t=k/N,d=14+4*sin(z*.107+sign)+2*sin(z*.2+sign)+(land===8?8:0)
   const x=sign*(d+t*49+sin(z*.55)*.63)
   const dune=sin(z*.14+x*.13)+sin(x*.43+z*.21)*.27
   const y=(t**.7)*(desert?11+7*dune:3+4*(.73+sin(z*.09+t*7)+.36*sin(z*.21+t*11)))+t*.5-.52+seed()*.18
   const bank=blend(ash,light,.52+dune*.09+seed()*.27)
   if(snow)bank.lerp(new T.Color(0xe2eeef),.84)
   if(land===4)bank.lerp(new T.Color(0x684529),.71)
   put(x,y,z,bank)
   if(k&&j){const u=points.length/3-1;face(u-N-2,u-N-1,u,u-1)}
   if(y<0||k>12||seed()>.191||desert||land===8||land===6||land===1&&z< -40)continue
   const deciduous=(!snow||id===40||id===23)&&land!==7&&seed()<(land===4?.94:land===0?.66:.38)
   tree(x,y-.34,z,2.6+seed()*6.21,Number(deciduous)*2+(j%2),.78+seed()*.43)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);g.computeVertexNormals()
 const rock=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 // Vary the rock hue across wind-cut folds at several sizes. Coordinates
 // stay on the stone even when the camera changes height and turns.
 rock.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 cliff;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncliff=position;')
  shader.fragmentShader='varying vec3 cliff;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float ridge=cliff.x*.86+cliff.z*.69+cliff.y*.15;
    float grain=sin(ridge*1.48+sin(.28*cliff.y+cliff.z*.3))*.44+sin(ridge*4.2+sin(cliff.y*1.5))*.27;
    grain+=sin(15.*ridge+.86*sin(cliff.y*3.))*sin(cliff.y*1.6)+sin(cliff.z*38.+cliff.y*4.)*.3;
    float tall=smoothstep(2.,18.,cliff.y);
    diffuseColor.rgb*=1.+grain*mix(.048,.116,tall);
    diffuseColor.rgb+=vec3(.08,.094,.14)*(1.-smoothstep(0.,54.,cliff.y))*.27;`)
 }
 scene.add(new T.Mesh(g,rock))
 if(grove.pos.length)scene.add(grove.mesh(new T.MeshLambertMaterial({side:T.DoubleSide,map:leaves(leaf,f,snow),vertexColors:true,alphaTest:.38}),false,false))
}
