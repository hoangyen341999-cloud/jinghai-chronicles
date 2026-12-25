import * as T from 'three'
import {Batch} from './craft.js'
import {mapTexture} from './land.js'
import {snowHeight,snowBlocks} from './ski-land-track.js'
import {random,TAU} from './atlas.js'

const {sin,cos}=Math
import {bend,coast,height,shoulder,forkWidth} from './course-route.js'

// The branch atlas is shared with the school grounds. In winter, snow settles
// on local upward-facing needle clusters while bark and undersides stay dark.
function needles(map,ski){
 const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.43,vertexColors:true})
 mat.customProgramCacheKey=()=>ski?'snowladen':'autumn'
 mat.onBeforeCompile=s=>{
  if(ski)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float spray=(vMapUv.y-.51)*2.;
    float rim=.053*sin(117.*vMapUv.x+sin(52.*vMapUv.y)*3.)+.04*sin(vMapUv.x*45.);
    float dust=smoothstep(.451,.684,spray+rim+diffuseColor.g*.52);
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.73,1.03,1.37),
      mix(vec3(.12,.245,.36),vec3(.76,.87,.96),smoothstep(.28,.98,spray+rim))*vColor.rgb,dust);
   `)
 }
 return mat
}
function pool(){
 const c=document.createElement('canvas');c.width=c.height=64
 const ctx=c.getContext('2d'),r=ctx.createRadialGradient(32,32,0,32,32,32)
 r.addColorStop(0,'#ffffffff');r.addColorStop(.51,'#ffffff79');r.addColorStop(1,'#ffffff00')
 ctx.fillStyle=r;ctx.fillRect(0,0,64,64)
 return new T.CanvasTexture(c)
}
export function addTrees(stage,im,track,lite=false){
 const {ski,length}=track
 let r=random(626)
 const ground=ski?snowHeight:height
 const sprayMat=needles(mapTexture(im.bough,false),ski)
 const woodMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const shadeMat=new T.MeshBasicMaterial({map:pool(),color:ski?0x395d84:0x203526,transparent:true,opacity:ski?.29:.41,depthWrite:false,side:T.DoubleSide})
 let leaves,wood,shade
 const leafColor=(lum,variant)=>new T.Color(lum,lum*(variant===3?1.06:1),lum*(variant===1?1.07:.91))
 function spray(x,y,z,size,a,lean,variant,lum){
  const s=sin(a),c=cos(a),width=size*(variant===1?.645:.556)
  const dx=c*width,dz=s*width,h=cos(lean)*size
  const lx=-s*sin(lean)*size,lz=c*sin(lean)*size
  const u=.5*(variant%2)+.011,v=(variant<2?.5:0)+.011
  leaves.tile([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx+lx,y+h,z+dz+lz],[x-dx+lx,y+h,z-dz+lz],
   leafColor(lum,variant),[u,v,u+.478,v+.478])
 }
 function under(x,z,w){
  const f=(a,b)=>[x+a*w,ground(x+a*w,-z-b*w,ski)+.089,z+b*w]
  shade.tile(f(-1,-1),f(1,-1),f(1,1),f(-1,1),0xffffff)
 }
 function plant(x,d,h,near,variant){
  const y=ground(x,d,ski)-.124,z=-d,pine=variant===1
  const radius=h*(pine?.022:.037),stem=h*(pine?.941:.723)
  const dx=(r()-.45)*h*(pine?.057:.21),dz=(r()-.5)*h*(pine?.05:.21)
  const pos=u=>[x+dx*u+.061*h*sin(u*6)*(pine?.11:1),y+stem*u,z+dz*u+.048*h*sin(u*5.3)*(pine?.08:1)]
  const bark=pine?0x574539:0x644838
  under(x-h*.12,z+h*.064,h*(pine?.382:.511))
  const root=pos(0);root[1]-=.53
  wood.rod(root,pos(.392),radius*1.28,radius*.841,bark,near?7:5,false)
  wood.rod(pos(.392),pos(.681),radius*.892,radius*.517,bark,near?7:5,false)
  wood.rod(pos(.681),pos(1.02),radius*.565,radius*.09,bark,5,false)
  if(near){
   for(let j=0;j<4;j++){
    const a=j*1.57+r()*.51
    const span=radius*(2.71+.51*sin(h+j)),sx=cos(a)*span,sz=sin(a)*span
    const p=[x+sx,ground(x+sx,d-sz,ski)-.055,z+sz],q=[x+sx*.53,y+radius*1.06,z+sz*.53]
    wood.rod(p,q,radius*.19,radius*.52,bark,4,false)
    wood.rod(q,pos(.089),radius*.52,radius*.83,bark,4,false)
   }
   if(ski)wood.ball(x,y+.16,z,radius*4.33,radius*2.03,radius*3.87,0xe0eef9,7,4)
  }
  if(pine){
   const n=near?(lite?12:17):lite?9:12
   // Spiral boughs with progressively shorter and steeper sprays.
   for(let i=0;i<n;i++){
    const u=(i+.23)/n,a=i*2.399+h+r()*.31
    const c=cos(a),s=sin(a),span=h*(.244-.185*u)*(.86+.27*r())
    const v=pos(.184+.796*u),p=[v[0]+c*span*.79,v[1]+h*(.036*u-.028),v[2]+s*span*.79]
    if(near||i%3===0){
     wood.rod(v,p,radius*(.41-.234*u),.004,bark,4,false)
     if(ski&&near){
      const q=[v[0]+c*span*.18,v[1]+.075,v[2]+s*span*.18]
      wood.rod(q,[p[0],p[1]+.025,p[2]],h*(.011-.004*u),.018,0xc4daec,4,false)
     }
    }
    const size=h*(.318-.143*u),gain=.79+.42*u+.28*r()
    spray(v[0]+c*span*.22,v[1]-h*.062,v[2]+s*span*.22,size,a-1.57,1.057-.51*u,1,gain)
    spray(p[0],p[1]-h*.065,p[2],size*.882,a-.023,.45-r()*.74,1,gain)
    if(near)spray(p[0],p[1]-h*.071,p[2],size*.852,a-1.3,.34+.25*r(),1,gain)
   }
   const top=pos(.91)
   for(let i=0;i<4;i++)spray(...top,h*.17,i*.806,.41,1,1.28)
  }else{
   const n=near?10:7
   for(let i=0;i<n;i++){
    const a=i*2.401+r()*.47,u=(i+.44)/n
    const offset=h*(.163+.161*r())*(1-.65*u*u)
    const v=pos(.38+.64*u),p=[v[0]+cos(a)*offset,v[1]+h*(.128+.135*r()),v[2]+sin(a)*offset]
    const fork=[(v[0]+p[0])*.5,v[1]+h*.069,(v[2]+p[2])*.5]
    wood.rod(v,fork,radius*.58,radius*.265,bark,5,false)
    wood.rod(fork,p,radius*.273,radius*.086,0x72523b,4,false)
    const count=near?6:3
    for(let j=0;j<count;j++){
     const t=a+j*TAU/count,rr=h*.102*r()
     spray(p[0]+cos(t)*rr,p[1]-h*.07,p[2]+sin(t)*rr,h*(.27+.16*r()),t,-.726+1.452*r(),variant,.67+.421*u+.244*r())
    }
   }
  }
 }
 function verge(d,side){
  const x=bend(d,ski)+side*(ski?shoulder(d,ski)+.8+r()*2.5:9.75+r()*1.15),y=ground(x,d,ski)
  const h=.23+r()*.86
  if(ski){
   if(r()<.41){
    wood.ball(x,y-h*.071,-d,h*1.39,h*.53,h*1.84,0x879eaf,7,4)
    wood.ball(x,y+h*.125,-d,h*1.26,h*.414,h*1.67,0xe6f3ff,7,4)
    under(x,-d,h*1.99)
   }
   if(r()<.55)for(let j=0;j<5;j++)spray(x,y-.053,-d,h*(.64+r()*.44),j*.61,.73,1,1.07)
  }else{
   for(let j=0;j<7;j++){
    const a=j*2.4,q=.28+r()*.33
    const px=x+r()*.65,z=-d+r()*.69
    wood.tile([px-.045,y,z],[px+.045,y,z],[px+sin(a)*.173,y+q,z+cos(a)*.143],[px+sin(a)*.173,y+q,z+cos(a)*.143],j%2?0xb8bd45:0x819235)
   }
   for(let j=0;j<4;j++)spray(x,y-.061,-d,h*.874,j*1.07,.69,j===0?2:0,.97)
  }
 }
 const sections=[]
 function fill(group,base,end,index){
  if(ski)r=random(1383+index*51731)
  leaves=new Batch();wood=new Batch();shade=new Batch()
  for(const side of [-1,1]){
   for(let d=base+1;d<end;d+=2.9+r()*(ski?5.2:3.6)){
    const room=coast(d,side)
    if(!ski&&room<13.78)continue
    if(ski&&clearing(d,side))continue
    const gap=ski?shoulder(d,ski)+2.65+2.52*r():11.33+r()*(room-13.4)
    const x=bend(d,ski)+side*gap,h=(ski?7.25:5.1)+r()*(ski?10.24:3.9)
    plant(x,d,h,true,ski?1:r()<.76?3:r()<.56?0:2)
   }
   for(let row=0;row<(ski&&!lite?2:1);row++)for(let d=base+r()*4;d<end;d+=3.2+r()*5.7){
    const room=coast(d,side)
    if(!ski&&room<16)continue
    if(ski&&clearing(d,side)&&r()<.83)continue
    const gap=ski?shoulder(d,ski)+7.7+6*row+6.2*r():room-1.52-r()*.96
    plant(bend(d,ski)+side*gap,d,5+r()*(ski?15.6:6.7),false,ski?1:r()<.24?1:r()<.57?0:3)
   }
   for(let d=base;d<end;d+=1.22+r()*2.68)verge(d,side)
  }
  // Only the long courses have a protected divider. The smallest trees
  // stay well inside the 5.4 m ridge, leaving both paths clear overhead.
  if(track.long)for(let d=base+4;d<end;d+=6.4+r()*5.44){
   if(forkWidth(d)>12.24)plant(bend(d,true)+.49*(r()-.5),d,2.7+3.63*r(),false,1)
  }
  group.add(wood.mesh(woodMat,true,false),leaves.mesh(sprayMat,true,ski),shade.mesh(shadeMat,false,false))
  leaves=wood=shade=null
 }
 function clearing(d,side){
  if(d>452&&d<938||d>1860&&d<2360)return sin(.074*d+side)>.02
  if(d>=974&&d<1382)return side===1||sin(d*.058)>.01
  if(d>3000||d>1430&&d<1830)return sin(.042*d+side)>.15
  return sin(.046*d+side)>.77
 }
 if(ski){
  const cleanup=()=>{}
  cleanup.visibleAt=snowBlocks(stage,length,fill,{span:56,ahead:lite?157:184})
  return cleanup
 }
 for(let base=-6;base<length+8;base+=63){
  const end=Math.min(base+63,length+8),group=new T.Group()
  fill(group,base,end)
  sections.push({base,end,group})
  stage.add(group)
 }
 // Materials and atlas instances belong to the stage, released by disposeTree.
 const cleanup=()=>{sections.length=0}
 cleanup.visibleAt=d=>{
  for(const s of sections)s.group.visible=s.base-d<187&&d-s.end<45
 }
 return cleanup
}
