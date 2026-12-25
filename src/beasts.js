import {floor,clamp} from './atlas.js'
import {beastOf} from './beastLore.js'
import {animalModel} from './beastModels.js'
import {beastLight,haloTexture} from './beastLight.js'

const {sin,cos}=Math
// Lazy construction keeps the cost of unvisited mounts out of the opening
// scene. The rider and the animal always receive the same bank and lift.
export function beastRides(scene){
 const halo=haloTexture(),effects=beastLight(scene,halo),models=new Map()
 let previous=null
 return {
  step(id,p,trek,clock,dt,still,hero){
   if(previous)previous.root.visible=false
   if(!beastOf(id)){effects('',null);previous=null;return}
   if(!models.has(id)){
    const animal=animalModel(id,halo)
    scene.add(animal.root);models.set(id,animal)
   }
   const model=models.get(id),mount=model.root
   previous=model;mount.visible=true
   const t=still?0:clock,turn=trek.turn,v=p.run,force=still?0:trek.pulse
   const air=clamp((p.y-floor(p.x,p.z,p.y)-.027)*1.14)
   const crane=id==='crane',horse=id==='pegasus',qilin=id==='qilin'
   const lift=still?0:qilin?.041*v*(1-cos(t*11.561))+.026*air*sin(t*3.4):
    crane?.114*sin(t*3.38-.96):horse?.102*sin(t*3.77-.92):.118*sin(t*2.16-.62)
   const pitch=still?0:clamp(p.vy*.013,-.213,.257)*air
   const roll=still?0:-turn*(qilin?.096:crane?.283:.226)
   mount.position.set(p.x,p.y+lift,p.z)
   mount.rotation.set(pitch,p.yaw,roll,'YXZ')
   mount.scale.copy(hero.scale)
   hero.position.copy(mount.position);hero.quaternion.copy(mount.quaternion)
   model.step(t,dt,v,turn,air,force,still)
   effects(id,model,p,trek,t,dt,still)
  },
  dispose(){
   for(const model of models.values()){
    model.dispose?.()
    for(const wing of model.wings||[])wing.skeleton.dispose()
   }
   halo.dispose()
  }
 }
}
