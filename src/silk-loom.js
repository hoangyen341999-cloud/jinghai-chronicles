import * as T from 'three'
import {clamp} from './atlas.js'
const {sin,cos,PI,min,max,floor,abs}=Math
export const styles=[
 ['惊鸿','双绫扶风，金丝引路。'],
 ['星河','绕剑而生的双螺旋与星尘。'],
 ['流霞','交叠的彩绸，沿风翻卷。'],
 ['飞花','剑过春山，花瓣落成一径。'],
 ['霆光','错落电弧，沿剑脊分岔。']
]
export const inks=[
 ['碧海','#45eeed'],['霜蓝','#609fff'],['紫藤','#bb88ff'],['桃夭','#ff74ab'],
 ['丹砂','#ff5746'],['琥珀','#ffb737'],['竹青','#64f095'],['月白','#f9f6df']
]
export const defaults=Object.freeze({enabled:true,style:0,color:inks[0][1],length:7,opacity:85})
export function cleanSilk(raw){
 const length=Number.isFinite(raw?.length)?clamp(Math.round(raw.length*2)/2,2,16):defaults.length
 const opacity=Number.isFinite(raw?.opacity)?clamp(Math.round(raw.opacity),5,100):defaults.opacity
 const color=typeof raw?.color==='string'&&/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color.toLowerCase():defaults.color
 const style=Number.isInteger(raw?.style)&&styles[raw.style]?raw.style:defaults.style
 return {length,opacity,color,style,enabled:raw?.enabled!==false}
}
const lanes=5,steps=52,bands=5,stars=68
const offset=[-1,-.3,0,.3,1],edge=[0,.72,1,.72,0]
const white=new T.Color(0xfffdf4),gold=new T.Color(0xffc853)
// Emit the same cross sections in the world and the fitting-room preview.
function thread(out,style,j,u,t){
 const side=j===0?0:j%2?-1:1,inner=j<3,rate=u*7-t*4
 let x=side*(inner?.28:.354),y=-.035,w=j?.125:.097
 if(style===0){
  x+=u*(side*(inner?.55:.99)+.28*sin(rate*.93+j*.32))
  y+=u*(.125+.26*cos(rate*.77+j*.77));w*=inner?1.5:.47
 }else if(style===1){
  const a=u*11-t*3,d=(inner?.22:.4)+.32*u
  x=j?side*cos(a)*d:.04*sin(rate)
  y+=side*sin(a)*d*.74;w*=inner?.86:.4
 }else if(style===2){
  const a=rate+j*.83
  x+=u*(sin(a)*.45+side*.42)
  y+=u*(.12+sin(a+.8)*.44)
  w*=j===0?3.5:inner?2.55:.86
 }else if(style===3){
  x+=u*(sin(rate*1.15+j*.5)*.3+side*.32)
  y+=u*(.35*cos(rate+j*.45)-u*.27)
  w*=inner?1.19:.48
 }else{
  const k=sin(u*261+j*51)*sin(u*539+t*7.1)
  x+=u*(.44*side+.27*sin(12*u-3*t+j))+.14*k
  y+=u*(.24*cos(15*u+t*3+j))+.21*k
  w*=inner?.96:.38
 }
 out.x=x;out.y=y;out.z=j?.85:1.76
 out.width=w*1.23*(1-.73*u);out.alpha=(1-u**1.92)*(inner?1:.9)
}
// A short deque of positions sampled by distance keeps a bend in the wake after turning.
function wake(){
 const pts=Array.from({length:103},()=>new T.Vector3())
 const basis=new T.Quaternion(),cur=new T.Vector3()
 let head=0,count=0,last=-1,turn=0,at=0,covered=0
 function advance(group,time,follow){
  const origin=group.position
  if(!follow||time-last>.45||time<last||origin.distanceToSquared(pts[head])>25)count=0
  last=time
  if(!count||origin.distanceToSquared(pts[head])>.033){
   head=(head+1)%pts.length;pts[head].copy(origin);count=min(pts.length,count+1)
  }
  basis.copy(group.quaternion).invert();at=head;covered=0;turn=0
 }
 function sample(group,distance){
  cur.set(0,0,distance)
  while(turn<count-1){
   const prev=(at+pts.length-1)%pts.length
   const span=pts[prev].distanceTo(pts[at])
   if(covered+span<distance){covered+=span;at=prev;turn++;continue}
   cur.copy(pts[at]).lerp(pts[prev],(distance-covered)/max(.001,span)).sub(group.position).applyQuaternion(basis)
   const f=clamp(distance*.41)*clamp((count-turn-1)*.17)
   cur.x*=f;cur.y*=f
   cur.z=distance+(max(cur.z,distance*.32)-distance)*f
   break
  }
  return cur
 }
 return {advance,sample,clear(){count=0}}
}
export function weave(group){
 const path=wake()
 const count=lanes*(steps+1)*bands
 const pos=new T.BufferAttribute(new Float32Array((count+stars*8)*3),3).setUsage(T.DynamicDrawUsage)
 const tint=new T.BufferAttribute(new Float32Array((count+stars*8)*4),4).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry(),indices=[]
 for(let j=0;j<lanes;j++)for(let i=0;i<steps;i++)for(let z=0;z<bands-1;z++){
  const a=(j*(steps+1)+i)*bands+z
  indices.push(a,a+1,a+bands,a+1,a+bands+1,a+bands)
 }
 const base=indices.length
 for(let i=0;i<stars*2;i++){
  const a=count+i*4
  indices.push(a,a+1,a+2,a,a+2,a+3)
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',tint);geo.setIndex(indices)
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false})
 mat.forceSinglePass=true
 const silk=new T.Mesh(geo,mat)
 silk.frustumCulled=false;silk.renderOrder=2;silk.name='御剑流光'
 group.add(silk)
 const ink=new T.Color(),hue=new T.Color(),col=new T.Color(),d={}
 const centers=Array.from({length:steps+1},()=>new T.Vector3())
 let input,settings=defaults
 function step(t,run,raw,follow=false){
  if(raw!==input){input=raw;settings=cleanSilk(raw)}
  silk.visible=settings.enabled
  if(!silk.visible){path.clear();return}
  const {style,color,length,opacity}=settings
  ink.set(color);mat.opacity=opacity*.01
  const reach=length*(.53+.47*clamp(run))
  path.advance(group,t,follow)
  for(let i=0;i<=steps;i++)centers[i].copy(path.sample(group,reach*i/steps))
  for(let j=0;j<lanes;j++){
   hue.copy(ink)
   if(j===0&&style===0)hue.lerp(gold,.75)
   else if(style===2)hue.offsetHSL((j-2)*.09,.06,0)
   else if(j>2)hue.offsetHSL(.085,.05,.06)
   for(let i=0;i<=steps;i++){
    const u=i/steps,a=(j*(steps+1)+i)*bands,center=centers[i]
    thread(d,style,j,u,t)
    const angle=-.65+sin(u*6-t*2+j)*.47
    const dx=cos(angle)*d.width,dy=sin(angle)*d.width
    for(let k=0;k<bands;k++){
     pos.setXYZ(a+k,d.x+center.x+offset[k]*dx,d.y+center.y+offset[k]*dy,d.z+center.z)
     col.copy(hue)
     if(k===2)col.lerp(white,style===2?.31:.63)
     tint.setXYZW(a+k,col.r,col.g,col.b,d.alpha*edge[k])
    }
   }
  }
  const n=[22,68,33,61,25][style]
  for(let i=0;i<n;i++){
   const u=(t*(.35+.05*sin(i))+.618034*i)%1,a=count+i*8,r=.15+.66*u
   const center=centers[floor(u*steps)]
   const x=center.x+r*sin(i*13+u*6.3),y=center.y+r*.78*cos(i*21+u*7)-u*u*(style===3?.72:.09)
   const z=.93+center.z,petal=style===3
   const size=(petal?.109:.091)*(1+.4*cos(t*4+i*61)),alpha=sin(PI*u)**.64
   const angle=petal?i+t*1.5:0
   hue.copy(ink).lerp(i%5?white:gold,i%5?.6:.83)
   for(let k=0;k<8;k++){
    const theta=angle+(k%4)*PI*.5+(k>=4?(petal?.45:PI*.5):0)
    const w=size*(k%2?(petal?.42:.23):1)
    pos.setXYZ(a+k,x+w*cos(theta),y+w*sin(theta),z+w*cos(theta)*sin(i*.3+t))
    col.copy(hue)
    if(k%2===0)col.copy(ink)
    tint.setXYZW(a+k,col.r,col.g,col.b,alpha*(k%2||petal?1:.1))
   }
  }
  geo.setDrawRange(0,base+n*12)
  pos.needsUpdate=tint.needsUpdate=true
 }
 return {step,reset:path.clear,silk}
}
