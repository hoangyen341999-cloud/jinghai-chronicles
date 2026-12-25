import * as T from 'three'
import {TAU,random} from './atlas.js'
// A jade inlay under the model ties the boots to a visible ground plane.
// Both the markings and the projected contact shadows rotate with the figure.
export function podium(parent){
 const root=new T.Group()
 parent.add(root)
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const c=sheet.getContext('2d'),rng=random(92171)
 c.translate(512,512)
 const base=c.createRadialGradient(-106,-107,0,0,0,502)
 for(const [p,k] of [[0,'#4b7570'],[.57,'#284a49'],[.79,'#153737'],[.91,'#325653'],[1,'#102d31']])base.addColorStop(p,k)
 c.fillStyle=base;c.fillRect(-512,-512,1024,1024)
 for(let i=0;i<33000;i++){
  c.fillStyle=i%2?'#bfdcc518':'#10222519'
  c.fillRect(1024*rng()-512,1024*rng()-512,1+5*rng(),1+2*rng())
 }
 const arc=(r,a=0,b=TAU,line=1,color='#ceb77f')=>{
  c.lineWidth=line;c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=color;c.stroke()
 }
 for(const [r,w] of [[511,9],[502,3],[484,1.5],[478,2],[439,3],[433,1.5],[358,2],[192,1.8],[52,1.5]])arc(r,0,TAU,w)
 c.save()
 for(let i=0;i<24;i++){
  c.rotate(TAU/24)
  c.strokeStyle='#ddca916d';c.lineWidth=2
  c.beginPath();c.moveTo(0,162);c.bezierCurveTo(-23,206,-24,297,0,334);c.bezierCurveTo(24,297,23,206,0,162);c.stroke()
  c.beginPath();c.moveTo(-52,455);c.lineTo(-12,455);c.lineTo(0,446);c.lineTo(12,455);c.lineTo(52,455);c.strokeStyle='#ffdf9d';c.stroke()
  c.fillStyle='#ffe4a4';c.fillRect(-3,453,6,6)
  arc(397,-.105,.105,1.7,'#ebd59786')
  c.beginPath();c.moveTo(0,370);c.lineTo(-9,398);c.lineTo(0,419);c.lineTo(9,398);c.closePath();c.stroke()
 }
 c.restore()
 for(const [x,y,w,h,k] of [[0,-6,311,229,.62],[-77,33,68,141,.91],[77,33,68,141,.91]]){
  c.save();c.translate(x,y);c.scale(w,h)
  const a=c.createRadialGradient(0,0,.02,0,0,1)
  a.addColorStop(0,'rgba(3,12,15,'+k+')');a.addColorStop(.49,'rgba(4,15,18,'+(k*.64)+')');a.addColorStop(1,'rgba(4,16,19,0)')
  c.fillStyle=a;c.fillRect(-1,-1,2,2);c.restore()
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const disk=new T.Mesh(new T.CircleGeometry(.766,128),new T.MeshStandardMaterial({map,roughness:.58,metalness:.21}))
 disk.rotation.x=-Math.PI/2;root.add(disk)
 for(const [rt,rb,h,y,tint] of [[.764,.773,.012,-.007,0xd2a762],[.769,.74,.041,-.033,0x214043],[.742,.73,.006,-.056,0xecbd79],[.737,.662,.033,-.073,0x182e32]]){
  const band=new T.Mesh(new T.CylinderGeometry(rt,rb,h,128,1,true),new T.MeshStandardMaterial({color:tint,roughness:.42,metalness:.39}))
  band.position.y=y;root.add(band)
 }
 root.position.y=-.008
 return root
}
