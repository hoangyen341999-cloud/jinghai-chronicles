import * as T from 'three'
import {Batch} from './craft.js'
import {random,TAU,floor,mix} from './atlas.js'
import {leafArt} from './leaf-art.js'
const {sin,cos,PI}=Math

// Irregular furrows cross at the same heights on all sides of each trunk.
function barkMap(){
 const c=document.createElement('canvas'),w=c.width=512,h=c.height=768
 const g=c.getContext('2d'),rng=random(8971)
 const px=g.createImageData(w,h)
 for(let y=0;y<h;y++){
  const a=y/h*TAU
  for(let x=0;x<w;x++){
   const b=x/w*TAU
   const u=b+.041*sin(6*b+a*2)+.028*cos(10*b-a)+.031*sin(4*b-2*a)+.006*sin(27*b+4*a)
   const fine=sin(156*u+cos(18*a+b*3)+sin(44*b+a*2))
   const v=sin(u*26+2*sin(3*a+3*b))+.54*cos(56*u+sin(4*a+9*b))
   const groove=Math.pow(Math.max(0,cos(26*u+1.1+2*sin(3*a+3*b))),9)
   const lum=.89+.11*v+.058*fine-.19*groove+.077*sin(u*8+a)+.25*(rng()-.5)+.058*cos(a*9-b*5)
   const i=4*(y*w+x)
   const moss=Math.max(0,cos(6*b+a*2)*.54+cos(11*b-a*10)*.25+sin(63*b+21*a)*.16+.37*rng()-.52)
   px.data[i]=138*lum-36*moss;px.data[i+1]=107*lum+28*moss;px.data[i+2]=91*lum-11*moss;px.data[i+3]=255
  }
 }
 g.putImageData(px,0,0)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 return map
}

// Sweep one tapered tube through the joints. The parallel-transport frame
// prevents twists in the bark, and the flared base disappears below the turf.
export function orchard(scene){
 const batch=new Batch()
 function arc(nodes,width,detail=8,spans=7,tone=0xffffff,base=false){
  const path=new T.CatmullRomCurve3(nodes.map(p=>new T.Vector3(...p)))
  const frames=path.computeFrenetFrames(spans,false),height=path.getLength()
  for(let j=0;j<=spans;j++){
   const t=j/spans,o=path.getPointAt(t),n=frames.normals[j],b=frames.binormals[j]
   const k=t*(width.length-1),i=Math.min(width.length-2,Math.floor(k)),r=mix(width[i],width[i+1],k-i)
   for(let m=0;m<=detail;m++){
    const a=m/detail*TAU,rib=sin(a*5+1.6*t)+.46*sin(a*7-2*t)
    const contour=r*(1+rib*(base?.08:.037))
    const x=contour*sin(a),z=contour*cos(a)
    const p=batch.dot(o.x+n.x*x+b.x*z,o.y+n.y*x+b.y*z,o.z+n.z*x+b.z*z,tone,m/detail*(detail>12?2:1),t*height*.401,.94+.082*rib-(base?.21*(1-t)**4:0))
    if(m*j)batch.ix.push(p-detail-2,p-1,p,p-detail-2,p,p-detail-1)
   }
  }
 }
 function plant(x,z,y,h,r,v,full){
  const elder=h>11
  arc([[x,y-.48,z],v(.13),v(.32),v(.53),v(.73),v(.9),v(1.08)],[1.67,1.02,.86,.71,.51,.31,.09].map(k=>k*r),elder?24:full?13:7,elder?26:full?12:6,0xffffff,true)
  if(elder)wishes(scene,arc,v,x,y,z)
 }
 function finish(){
  const mat=new T.MeshLambertMaterial({vertexColors:true,map:barkMap(),side:T.DoubleSide})
  scene.add(batch.mesh(mat))
 }
 return {arc,plant,finish}
}

function fans(){
 const w=512,c=document.createElement('canvas');c.width=c.height=w
 const g=c.getContext('2d'),r=random(5563)
 g.translate(256,513)
 function twig(length,depth){
  g.lineWidth=2+depth*1.7;g.strokeStyle='#775237';g.beginPath();g.moveTo(0,0)
  g.quadraticCurveTo(-length*.12,-length*.61,0,-length);g.stroke()
  g.translate(0,-length)
  if(depth){
   for(let i=-1;i<=1;i++){
    g.save();g.rotate(i*.68+r()*.25-.12);twig(length*.69,depth-1);g.restore()
   }
  }else{
   for(let j=0;j<6;j++){
    const size=39+r()*44;g.save();g.rotate(j*1.047+r());g.globalAlpha=.88+r()*.12
    g.drawImage(leafArt(r()<.14?1:r()<.22?2:0),-size*.37,-size*.91,size,size)
    g.restore()
   }
  }
 }
 twig(153,4)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
function wishes(scene,arc,v,x,y,z){
 const metal=new Batch(),bough=new Batch(),rng=random(352)
 const amber=0xf4bf5d,cinnabar=0xb52a19,cream=0xffe4a3
 const canvas=new T.MeshLambertMaterial({map:fans(),vertexColors:true,alphaTest:.38,side:T.DoubleSide,emissive:0x391c03})
 const spray=(p,a,size,lean)=>{
  const [X,Y,Z]=p,dx=size*cos(a)*.5,dz=size*sin(a)*.5,bx=-sin(a)*size*sin(lean),by=size*cos(lean),bz=cos(a)*size*sin(lean)
  bough.tile([X-dx,Y,Z-dz],[X+dx,Y,Z+dz],[X+dx+bx,Y+by,Z+dz+bz],[X-dx+bx,Y+by,Z-dz+bz],0xfff1cf)
 }
 for(let k=0;k<12;k++){
  const a=k*2.4,d=2.01+rng()*2.21,h=k<2?3.27+rng()*.43:4.6+rng()*4.1
  const point=(w,t,side=0)=>[x+w*cos(a)+side*sin(a),y+t,z+w*sin(a)-side*cos(a)]
  const tip=point(d,h),elbow=point(d*.58,h-.46,.22)
  arc([v((h-1.45)/7.8),elbow,tip],[.198,.108,.03],8,8)
  for(let u=-2;u<=2;u++){
   const target=point(d+.46-.21*Math.abs(u),h+.1+rng()*.54,u*.54)
   arc([elbow,tip,target],[.056,.034,.01],5,5)
   for(let j=0;j<4;j++)spray(target,a+u+j*2.4,1.46+rng()*1.04,rng()*2.1-.88)
  }
  if(k<2||k%4===3){
   const [X,Y,Z]=tip
   const bottom=Y-(k<2?1.43:1.98)
   metal.pole(X,bottom,Z,Y-bottom,.012,cinnabar,.012,6)
   metal.ball(X,bottom+.035,Z,.052,.066,.052,amber,9,7)
   metal.pole(X,bottom-.213,Z,.21,.138,0xc38031,.055,15)
   metal.pole(X,bottom-.215,Z,.03,.145,cream,.143,15)
   metal.pole(X,bottom-.61,Z,.413,.013,amber,.01,5)
   metal.ball(X,bottom-.31,Z,.056,.061,.056,cinnabar,9,7)
   for(let j=-1;j<=1;j++)metal.rod([X,bottom-.35,Z],[X+j*.043-.061,bottom-.7+j*.06,Z+.055],.021,.01,cinnabar,5)
  }
 }
 const center=v(.28),[u,h,w]=center
 const edge=(a,d)=>[u+sin(a)*.514,h+d+.113*cos(a),w+cos(a)*.46]
 for(let i=0;i<54;i++){
  const a=TAU*i/54,b=TAU*(i+1)/54
  for(const [lo,hi,color] of [[-.109,.112,cinnabar],[-.12,-.109,amber],[.112,.132,cream]])metal.tile(edge(a,lo),edge(b,lo),edge(b,hi),edge(a,hi),color)
 }
 for(let k=0;k<4;k++){
  const a=1.37+k*1.06,[X,Y,Z]=edge(a,0)
  const at=d=>[X+sin(a)*d,Y-.26-d,Z+cos(a)*d]
  metal.ball(X,Y,Z,.084,.086,.084,amber)
  metal.rod([X,Y,Z],at(.15),.025,.026,cinnabar,6)
  const [xx,yy,zz]=at(.15)
  metal.ball(xx,yy,zz,.057,.086,.057,amber)
  for(let j=-2;j<=2;j++)metal.rod([xx,yy,zz],[xx+.025*j-.04,yy-.45+.05*j,zz-.11],.026,.011,cinnabar,5)
 }
 for(let m=0;m<61;m++){
  const a=m*TAU/61,d=.74+rng()*.64,X=x+sin(a)*d,Z=z+cos(a)*d,H=floor(X,Z)
  const size=.077+rng()*.22
  metal.ball(X,H-.034,Z,size,size*(.3+rng()*.5),size*.86,m%3?0x556342:0x7d795c,6,4)
  for(let j=0;j<8;j++){
   const angle=rng()*TAU,dx=sin(angle)*.19,dz=cos(angle)*.19,h=.12+rng()*.31
   const u=metal.dot(X,H,Z,0x3b5535)
   metal.dot(X+dx*.24,H,Z+dz*.24,0x8f9c54)
   metal.dot(X+dz*1.32,H+h,Z-dx*1.32,j%3?0xc2c85c:0x839540)
   metal.ix.push(u,u+1,u+2)
  }
 }
 scene.add(metal.mesh(),bough.mesh(canvas))
}
