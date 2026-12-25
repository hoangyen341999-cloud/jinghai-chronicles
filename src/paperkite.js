import * as T from 'three'
import {picture} from './desk-works.js'
import {drawInk,D} from './desk-paper.js'
import {Batch,gold,ruby,ink} from './craft.js'
import {clamp} from './atlas.js'
const {sin,cos,exp,PI}=Math

// A curved bamboo frame, a square of the player's paper and two free tails.
// No paper, geometry or canvas is allocated until the player hangs a drawing.
export function paperKite(scene,state){
 let object,paint,folio,turn=0,lift=0,prev=null,line,pos,tails
 const point=new T.Vector3(),local=new T.Vector3()
 function materialize(){
  const obj=new T.Group(),b=new Batch()
  tails=[]
  for(let i of [-1,1]){
   let a=[i*.42,.383,-.046],c=[i*.933,.273,-.253],e=[i*.445,-.233,-.04]
   let neck=[i*.456,.204,-.05],tip=[i*.845,.068,-.199],foot=[i*.638,-.176,-.146]
   b.tile(a,c,tip,neck,ink)
   b.tile(neck,tip,foot,e,ruby)
   b.path([a,c,tip,foot,e],.014,gold,6);b.rod(neck,tip,.013,.01,gold,5)
   b.ball(.608*i,.246,-.114,.052,.051,.019,gold,8,5)
   b.rod([i*.42,-.41,-.022],[i*.45,.41,-.022],.014,.013,gold,5)
   b.tile([0,.635,-.011],[i*.425,.423,-.011],[i*.425,.378,-.002],[0,.406,.008],ruby)
   b.tile([0,-.532,-.022],[i*.426,-.385,-.036],[i*.426,-.428,-.031],[0,-.685,-.022],ink)
   b.path([[i*.425,.419,-.039],[0,.64,.015],[0,-.66,-.02],[i*.425,-.417,-.039]],.013,gold,6)
   for(let k=0;k<2;k++){
    const s=new T.PlaneGeometry(1,1,1,19),material=new T.MeshBasicMaterial({color:k?0xffd48c:0xcf3e28,side:T.DoubleSide})
    const strip=new T.Mesh(s,material)
    strip.frustumCulled=false;tails.push({i,k,points:s.attributes.position});obj.add(strip)
   }
  }
  b.rod([0,.114,.054],[0,.68,-.018],.019,.011,ink,7)
  b.ball(0,.66,-.012,.043,.05,.034,gold)
  obj.add(b.mesh(null,false,false))
  paint=new T.CanvasTexture(document.createElement('canvas'))
  paint.image.width=paint.image.height=768;paint.colorSpace=T.SRGBColorSpace
  paint.anisotropy=4
  const paper=new T.PlaneGeometry(.858,.858,12,8),pt=paper.attributes.position
  for(let j=0;j<pt.count;j++)pt.setZ(j,.079-.61*pt.getX(j)**2)
  paper.computeVertexNormals()
  obj.add(new T.Mesh(paper,new T.MeshBasicMaterial({map:paint,side:T.DoubleSide})))
  pos=new T.Float32BufferAttribute(new Float32Array(36),3)
  line=new T.Line(new T.BufferGeometry().setAttribute('position',pos),new T.LineBasicMaterial({color:0xffefc8,transparent:true,opacity:.77,depthWrite:false}))
  line.frustumCulled=false
  scene.add(line,obj)
  return obj
 }
 function render(art){
  const c=paint.image.getContext('2d')
  const g=c.createLinearGradient(0,0,768,0)
  g.addColorStop(0,'#dcac6f');g.addColorStop(.25,'#f7ddab');g.addColorStop(.56,'#fff6d5');g.addColorStop(1,'#ddbaa0')
  c.fillStyle=g;c.fillRect(0,0,768,768)
  c.strokeStyle='#ae4d2b';c.lineWidth=15;c.strokeRect(7,7,754,754)
  c.strokeStyle='#81513d';c.lineWidth=5;c.strokeRect(24,24,720,720)
  c.save();c.translate(32,32);c.scale(704/D,704/D)
  drawInk(c,art)
  c.restore();paint.needsUpdate=true
 }
 return (t,dt,p,cam,hide,still)=>{
  let works=state.modes?.shu?.works
  const pick=Array.isArray(works)&&works.find(w=>w?.flying===true)
  if(pick!==prev){
   prev=pick;folio=picture(pick)
   if(folio){
    if(!object)object=materialize()
    render(folio);turn=p.view
   }
  }
  if(!object)return
  line.visible=object.visible=!!folio&&!hide&&p.zoom>3&&p.fly<.16
  if(!line.visible)return
  const narrow=clamp(cam.aspect*1.06,.345,1)
  const breathe=still?0:t
  const yaw=Math.atan2(sin(p.view-turn),cos(p.view-turn))
  turn+=yaw*(1-exp(-dt*6.6))
  const wind=Math.min(1,p.run)
  lift+=(wind-lift)*(1-exp(-dt*3.25))
  const side=-(1.6+sin(breathe*1.28)*.107)*narrow
  const behind=.11+lift*.39+sin(breathe*1.53)*.13
  const high=2.4+(p.boat?.51:0)+.17*lift+.114*sin(1.96*breathe)
  point.set(p.x+side*cos(turn)+behind*sin(turn),p.y+high,p.z-side*sin(turn)+behind*cos(turn))
  // Fit the entire frame, including the wing tips, on portrait screens.
  point.applyMatrix4(cam.matrixWorldInverse)
  const vh=Math.max(.5,-point.z*Math.tan(cam.fov*PI/360)),vw=vh*cam.aspect
  const size=Math.min((.87+.14*lift)*narrow,vw*.373,vh*.36)
  point.x=clamp(point.x,-vw+1.1*size,vw-1.1*size)
  // Leave the portrait rank badge clear even when zoomed all the way in.
  const top=cam.aspect<1?clamp(154/innerHeight,.17,.32):.084
  point.y=Math.min(point.y,vh*(1-top)-size*.77)
  const bounds={x:(point.x/vw+1)*innerWidth*.5,y:(1-point.y/vh)*innerHeight*.5,r:size/vh*innerHeight*.5}
  point.applyMatrix4(cam.matrixWorld)
  object.position.copy(point);object.scale.setScalar(size)
  object.rotation.set(.077+lift*.19+.069*sin(breathe),turn+.15*sin(breathe*.93),.067+.151*sin(breathe*1.54),'YXZ')
  const ax=p.x-.22*cos(p.yaw),ay=p.y+(p.boat?1.12:.97),az=p.z+.22*sin(p.yaw)
  local.set(0,-.26,.12).applyQuaternion(object.quaternion).multiplyScalar(object.scale.x).add(point)
  for(let j=0;j<pos.count;j++){
   const u=j/(pos.count-1)
   pos.setXYZ(j,ax+(local.x-ax)*u,ay+(local.y-ay)*u-(.36-.31*lift)*u*(1-u),az+(local.z-az)*u)
  }
  pos.needsUpdate=true
  for(const {k,i,points} of tails){
   for(let j=0;j<points.count;j++){
    let u=Math.floor(j/2)/19,l=k?.65:1
    let ripple=sin(u*9-5.2*breathe+i+k*.4)*u
    points.setXYZ(j,i*(.319+u*(.128+k*.22))+.099*ripple+(j%2-.5)*(k?.037:.065),-.49-l*u*(.72-lift*.23)+.05*cos(u*8-3*breathe)*u,-.024+l*u*(.25+.51*lift)+.088*ripple)
   }
   points.needsUpdate=true
  }
  return bounds
 }
}
