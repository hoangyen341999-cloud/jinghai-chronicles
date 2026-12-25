import * as T from 'three'
import {orchard} from './orchard.js'
import {Batch,lantern} from './craft.js'
import {mapTexture} from './land.js'
import {terrain,paths,bridge,nearRoad,sites,field,origin,center,random,TAU,clamp,mix} from './atlas.js'
const {cos,sin,abs,hypot,floor:int,max,min,PI,pow}=Math
const muted=0x766054
function breeze(mat,strength){
 const clock={value:0}
 mat.onBeforeCompile=s=>{
  s.uniforms.now=clock
  s.vertexShader='uniform float now;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float rustle=sin(now*1.52+position.x*.77+position.z*.24)+.5*sin(now*2.61+position.y+position.z*.61);
  transformed.x+=rustle*${strength}*uv.y;
  transformed.y+=.24*rustle*${strength}*uv.y;`)
 }
 mat.customProgramCacheKey=()=>String(strength)
 return clock
}
export function woods(scene,images){
 const rng=random(12645),grove=orchard(scene)
 const leaves=new Batch(),wood=new Batch(),rock=new Batch(),grass=new Batch(),shade=new Batch()
 const treeList=[]
 const cache=[]
 function shadow(x,y,z,r,k){
  let sides=12
  for(let i=0;i<sides;i++){
   let a=TAU*i/sides,f=TAU*(i+1)/sides
   const q=shade.dot(x,y+.086,z,k,.5,.5)
   for(let n of [a,f]){
    const u=cos(n),v=sin(n),xx=x+r*u,zz=z+r*v
    shade.dot(xx,terrain(xx,zz)+.07,zz,k,.5+u*.5,.5+v*.5)
   }
   shade.ix.push(q,q+2,q+1)
  }
 }
 function leafSpray(x,y,z,size,type,a,lean,sun){
  const rad=size*.56,co=cos(a),si=sin(a),xx=rad*co,zz=rad*si
  const lift=size*cos(lean),lx=-si*size*sin(lean),lz=co*size*sin(lean)
  let u=(type%2)*.5,v=type<2?.5:0
  let k=new T.Color(sun,sun*1.07,sun*1.1)
  leaves.tile([x-xx,y,z-zz],[x+xx,y,z+zz],[x+xx+lx,y+lift,z+zz+lz],[x-xx+lx,y+lift,z-zz+lz],k,[u+.01,v+.012,u+.49,v+.49])
 }
 function tree(x,z,h,type,full=false){
  let y=terrain(x,z)-.16
  if(y<.19)return
  treeList.push({x,z,r:.32+h*.026,y,h})
  const pine=type===1,dx=(rng()-.5)*.22*h,dz=(rng()-.5)*.24*h
  let stem=h*(pine?.79:.64),radius=h*(pine?.032:.045)
  const v=t=>[x+dx*t+sin(t*5.9)*h*.064,y+stem*t,z+dz*t+cos(t*6.7)*h*.04]
  grove.plant(x,z,y,h,radius,v,full)
  if(full){
   shadow(x,y+.16,z,h*.44,0x183337)
   for(let j=0;j<6;j++){
    let a=j*1.04+rng()*.4
    const tip=(d,t)=>[x+sin(a)*radius*d,y+t,z+cos(a)*radius*d]
    grove.arc([v(.19),tip(1.36,.55),tip(2.2,.23),tip(2.86,-.08)],[radius*.6,radius*.45,radius*.25,.04],8,6,0xddccc1)
   }
  }
  const limbs=full?11:7
  for(let j=0;j<limbs;j++){
   let u=(j+.28)/limbs,a=(j*.376+rng()*.07)*TAU
   let v0=v(.4+.6*u),r=(.23+rng()*.14)*(1-pow(u,2)*.69)*h
   if(pine)r*=.84
   let X=v0[0]+cos(a)*r,Z=v0[2]+sin(a)*r,Y=v0[1]+(.14+rng()*.12)*h*(pine?.52:1)
   let bend=[(v0[0]+X)*.5,v0[1]+h*.12,(v0[2]+Z)*.5]
   if(full||h>6.9)grove.arc([v0,bend,[X,Y,Z]],[radius*.46,radius*.26,radius*.032],full?7:4,full?6:3)
   else{
    wood.rod(v0,bend,radius*.46,radius*.26,0x624941,5,false)
    wood.rod(bend,[X,Y,Z],radius*.26,radius*.055,muted,4,false)
   }
   for(let q=0;q<(full?6:3);q++){
    const o=q*TAU/(full?6:3)+a,rr=h*rng()*.07
    leafSpray(X+cos(o)*rr,Y-h*.06,Z+sin(o)*rr,h*(.23+rng()*.17)*(pine?.85:1),type,o,(-.7+rng()*1.5)+(pine?.41:0),.72+rng()*.29+u*.17)
   }
   if(full&&!pine&&j%4===0&&h>5.2){
    wood.pole(X,Y-1.08,Z,1.12,.013,0xac7f48,.013,4)
    lantern(wood,X,Y-1.35,Z,.9)
   }
  }
  for(let q=0;q<5;q++)leafSpray(x+dx,y+stem,z+dz,h*.31,type,q*1.27,.47+rng()*.56,1.19)
 }
 const mainTrees=[
 [-52.9,32.35,12.2,2],[-6.8,22.7,7.6,2],[6.6,23.7,8.35,3],[-6.4,8.35,7.3,3],[6.16,8.6,7.4,2],
 [9.5,-4,8.5,1],[-10.2,-5.4,8.1,2],[11,26,6.5,2],[-11.3,31,6.6,1],
 [41,29,9.6,1],[-19,6,7.6,1],[23,9.2,6.9,2],[-27,26,7.1,3],
 [-6.4,-14.7,8.2,1],[17,-20,8.3,3],[6,-22,7.5,2]
 ]
 for(let v of mainTrees)tree(...v,true)
 const n=1800
 for(let i=0;i<n&&treeList.length<182;i++){
  let x=(rng()-.5)*131,z=rng()*144-83,y=terrain(x,z)
  let {p,d}=nearRoad(x,z)
  if(y<.65||d<p.r+2.5||abs(x)<5&&z>-40||treeList.some(t=>(t.x-x)**2+(t.z-z)**2<15)
   ||field.some(t=>(t.x-x)**2+(t.z-z)**2<(t.r+2.1)**2))continue
  let a=rng(),type=a>.77?3:a>.56?2:a>.38?0:1
  tree(x,z,3.4+rng()*5.56,type)
 }
 // Granite shore stones with a darker band at the waterline.
 function rockAt(x,y,z,w,h,d){
  let count=6,start=rng()*TAU,off=rng()*.4*w
  function vert(j,t){
   let a=start+TAU*(j%count)/count,k=t===0?.94:t===1?1:.69
   const r=1+.17*sin(a*8+z)
   return [x+w*cos(a)*r*k+off*(t*.5),y+h*([-.85,.26,.77][t]+.21*cos(a*7)),z+d*sin(a)*r*k]
  }
  let k=rng()<.5?0xacb2ab:0x72938e
  for(let i=0;i<count;i++){
   for(let j=0;j<2;j++)rock.tile(vert(i+1,j),vert(i,j),vert(i,j+1),vert(i+1,j+1),k,[i*.45,0,(i+1)*.45,.75],j?.98:.63)
   rock.tile(vert(i+1,2),vert(i,2),[x+off,y+h*.89,z],[x+off,y+h*.89,z],0xc0c4a8)
  }
 }
 for(let i=0;i<2800;i++){
  let x=rng()*152-76,z=rng()*149-84,y=terrain(x,z)
  if(y<-1.85)continue
  let {p,d}=nearRoad(x,z)
  if(d<p.r+1.1||sites.some(a=>hypot(a.x-x,a.z-z)<a.r+1))continue
  let s=(.32+rng()*1.07)*(y<.6?2.04:1)
  if(y>.9&&rng()>.27)continue
  rockAt(x,y,z,s*.9,s*(.58+.64*rng()),s)
 }
 for(let i=0;i<8060;i++){
  let x=(rng()-.5)*105,z=rng()*111-57
  const {p,d}=nearRoad(x,z)
  if(i<4100){
   let v=paths[int(rng()*paths.length)],t=rng(),D=(rng()>.5?1:-1)*(v.r+.18+rng()*1.3)
   x=mix(v.a.x,v.b.x,t)+D*v.dz/v.l;z=mix(v.a.z,v.b.z,t)-D*v.dx/v.l
  }else if(d<p.r+.14)continue
  if(bridge(x,z)||hypot(x,z-30)<5.4||x*x+(z-55)**2<17||abs(x)<2.36&&z>0&&z<36)continue
  let y=terrain(x,z)-.064
  if(y<.08||sites.some(a=>(a.x-x)**2+(a.z-z)**2<a.r*a.r)||hypot(x,z)<6.37)continue
  let tall=(.21+rng()*.38),color=rng()>.63?0xe1c172:rng()>.43?0xbac868:0x849c50
  for(let j=0;j<4;j++){
   let a=rng()*TAU,h=tall*(.74+rng()*.49),w=.024+rng()*.023,dx=cos(a)*w,dz=sin(a)*w
   let q=grass.dot(x-dx,y,z-dz,0x668246);grass.dot(x+dx,y,z+dz,0x668346)
   grass.dot(x+sin(a)*h*.48,y+h,z+cos(a)*h*.48,color,.5,1);grass.ix.push(q,q+1,q+2)
  }
  if(i<4100&&rng()<.19){
   let color=[0xffc04e,0xfff9df,0xe8b6fd,0xff8e75][int(rng()*4)]
   grass.ball(x,y+tall*.81,z,.084,.064,.077,color,4,3)
  }
 }
 grove.finish()
 const plantMat=new T.MeshLambertMaterial({map:mapTexture(images.bough,false),side:T.DoubleSide,alphaTest:.43,vertexColors:true})
 const reedMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const bark=wood.mesh(),tips=leaves.mesh(plantMat,true,true),stones=rock.mesh(new T.MeshLambertMaterial({map:mapTexture(images.cliff),side:T.DoubleSide,vertexColors:true}),false,true),meadow=grass.mesh(reedMat,false,true)
 const canopyTime=breeze(plantMat,.095),meadowTime=breeze(reedMat,.059)
 const blur=document.createElement('canvas');blur.width=blur.height=128
 let ctx=blur.getContext('2d'),g=ctx.createRadialGradient(64,64,1,64,64,63);g.addColorStop(0,'#ffffff');g.addColorStop(.48,'#ffffff81');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 let shadowTex=new T.CanvasTexture(blur)
 scene.add(bark,tips,stones,meadow,shade.mesh(new T.MeshBasicMaterial({map:shadowTex,vertexColors:true,transparent:true,opacity:.45,side:T.DoubleSide,depthWrite:false}),false,false))
 return {trees:treeList,shadowTex,tips,meadow,step(t){canopyTime.value=t;meadowTime.value=t}}
}
export function drifting(scene){
 const rng=random(829),p=[],f=[],q=[]
 for(let i=0;i<530;i++){
  p.push(rng(),rng(),rng());f.push(.65+rng()*.65)
  const k=new T.Color([0xffeabe,0xffd4cf,0xeaba70][i%3]);q.push(k.r,k.g,k.b)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(q,3));g.setAttribute('scale',new T.Float32BufferAttribute(f,1))
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,uniforms:{clock:{value:0},center:{value:new T.Vector3()},night:{value:0},density:{value:1}},
 vertexShader:`uniform float clock,night,density;uniform vec3 center;attribute float scale;varying vec3 light;varying float phase;
 void main(){
  vec3 span=vec3(40.,13.,40.);float t=clock*scale;float edge=night;
  vec3 p=position*span+vec3(t*.86+sin(t),-t*(.42-.36*edge)+sin(t*1.2)*.46,sin(t*.77)*.84+t*.17);
  p=mod(p-center,span)-span*.5+center;p.y+=4.;
  vec4 v=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  phase=position.x*41.+t*1.4;
  gl_PointSize=clamp(49.*density*scale/max(1.,-v.z),1.,19.);
  light=mix(color,vec3(.41,1.,.88),night);
 }`,
 fragmentShader:`varying vec3 light; varying float phase;
 void main(){
  vec2 uv=gl_PointCoord-.5;vec2 dir=vec2(cos(phase),sin(phase));vec2 q=vec2(dot(uv,dir),dot(uv,vec2(-dir.y,dir.x)));
  float d=length(q*vec2(1.5+.4*cos(phase),1.));
  gl_FragColor=vec4(light,.93*(1.-smoothstep(.25,.49,d)));
  #include <colorspace_fragment>
 }`})
 const v=new T.Points(g,m);v.frustumCulled=false;scene.add(v)
 return (t,P,night,density)=>{m.uniforms.center.value.set(P.x,P.y,P.z);m.uniforms.clock.value=t;m.uniforms.night.value=night;m.uniforms.density.value=density}
}
