import * as T from 'three'
import {visions,starKey,astral} from './asterisms.js'
// The engraving is attached to the sky, so its direction stays fixed across the islands.
export function firmament(scene,s){
 let last=-1,m=null,texture
 return (cam,t,night,rest,phase)=>{
  let i=s.constellation,v=visions[i]
  const show=v&&s.found[starKey(i)]&&night>.01
  if(m)m.visible=!!show
  if(!show)return
  if(!m){
   const cv=document.createElement('canvas');cv.width=cv.height=1024
   texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace
   const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending})
   m=new T.Mesh(new T.PlaneGeometry(1,1),mat);m.renderOrder=-3
   scene.add(m)
  }
  if(last!==i){
   const g=texture.image.getContext('2d')
   g.setTransform(1,0,0,1,512,512);g.clearRect(-512,-512,1024,1024)
   astral(g,v,[[0,0],[0,0]],431,0,0,true,true)
   texture.needsUpdate=true;last=i
  }
  let a=rest?phase:-2.48,h=rest?(cam.aspect<1?.309:.237):.31
  m.scale.setScalar(rest?Math.min(cam.aspect<1?79:85,cam.aspect*175):95)
  m.material.opacity=(.84+.084*Math.cos(t*1.4))*night
  m.position.set(-206*Math.sin(a),206*h,-206*Math.cos(a)).add(cam.position)
  m.lookAt(cam.position)
 }
}
