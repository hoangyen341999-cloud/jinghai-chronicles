import {fullBodyImage} from './full-plates.js'
import * as T from 'three'
import {people,islandLetters,canMeet} from './mentors.js'
import {castByCode} from './cast.js'
import {portraitImage} from './portrait-atlas.js'
import {createHero} from './traveler.js'
import {floor} from './atlas.js'
import {inside,safeCamera} from './solid.js'
import {residents} from './siege-rules.js'
import {esc} from './mark.js'

const {hypot,sin,cos,abs,atan2,PI}=Math
const blocked=(block,x,y,z,r)=>block.some(b=>inside(b,x,y,z,r,1.95))
function landing(block,x,y,z,angle){
 for(const offset of [0,.41,-.41,.8,-.8,1.2,-1.2,1.6,-1.6,2.1,-2.1,2.6,-2.6,PI]){
  const view=angle+offset,dx=sin(view),dz=cos(view)
  let clear=true
  for(const d of [1.04,1.8,2.47]){
   const tx=x+d*dx,tz=z+d*dz,ty=floor(tx,tz,y)
   if(abs(ty-y)>.58||blocked(block,tx,ty,tz,.54)){clear=false;break}
  }
  if(clear)return {x:x+2.47*dx,y,z:z+2.47*dz,view,pitch:-.13,zoom:4.83}
 }
}
// Keep the originals' exact locations for the siege's talk camera. Place
// new residents beside approaches, rejecting pillars, walls and steep slopes.
function locate(q,block){
 const a=q.place,b=residents[q.story]
 const pick=(x,z,angle)=>{
  const y=floor(x,z,b?.y??a.y)
  return {...q,x,y,z,arrival:landing(block,x,y,z,angle),profile:castByCode(q.code)}
 }
 if(q.id==='ling')return pick(a.x+5.45,a.z+3.6,.12)
 if(b){
  const actor=pick(b.x,b.z,b.view)
  actor.arrival??={x:b.x+sin(b.view)*2.58,y:b.y,z:b.z+cos(b.view)*2.58,view:b.view}
  return actor
 }
 const origin=a.view||0
 const options=islandLetters(a.id)?[[1.05,-1.89]]:[]
 const direction=q.master?-1:1
 for(const offset of [.73,1.11,.39,1.57,1.92,2.54,.14,2.95,-.45,-1,-1.76,-2.28]){
  const theta=origin+PI-direction*offset
  for(const dist of [2.5,3.17,1.82,3.87])options.push([sin(theta)*dist,cos(theta)*dist])
 }
 let backup
 for(const [dx,dz] of options){
  const x=a.x+dx,z=a.z+dz,y=floor(x,z,a.y)
  if(abs(y-a.y)>.45||blocked(block,x,y,z,.76))continue
  const candidate=pick(x,z,atan2(-dx,-dz))
  if(candidate.arrival)return candidate
  backup??=candidate
 }
 const actor=backup||pick(a.x+1.3*direction,a.z-1.5,origin)
 actor.arrival={x:a.x,y:a.y,z:a.z,view:atan2(a.x-actor.x,a.z-actor.z)}
 return actor
}

// Let the player's shoulder share the frame after the conversation. Pick
// whichever side avoids nearby buildings before handing control back.
function walkingView(q,block){
 const p=q.arrival
 const target=new T.Vector3(p.x,p.y+1.13,p.z),eye=new T.Vector3()
 let best=-1,view=p.view
 for(const angle of [.82,-.82,1.13,-1.13,.54,-.54,1.39,-1.39]){
  const yaw=p.view+angle
  eye.set(p.x+sin(yaw)*5.24,p.y+2.58,p.z+cos(yaw)*5.24)
  const score=safeCamera(target,eye,block)
  if(score>best){best=score;view=yaw}
  if(score>.92)break
 }
 return {...p,view,pitch:-.24,zoom:5.42}
}
function character(scene,q){
 const ink=q.place.color||'#426a78'
 const npc=createHero(ink,{color:ink,costume:'sail',bareCape:true,modes:{visage:{face:q.profile.face}}})
 const shade=new T.Mesh(new T.CircleGeometry(.39,22),new T.MeshBasicMaterial({
  color:0x0e1c25,transparent:true,opacity:.18,depthWrite:false
 }))
 shade.rotation.x=-PI/2;shade.position.y=.034;npc.group.add(shade)
 scene.add(npc.group)
 return {npc}
}
// Keep only nearby portraits pinned. The avatar must wait for both the
// face and garment plates to avoid a frame with a mismatched costume.
async function prepare(q){
 if(q.image)return
 const id=q.profile.id,pic=portraitImage(id)
 q.image=pic;q.ready=false
 try{await Promise.all([pic.decode(),fullBodyImage(id)?.decode()])}
 catch{ /* let the avatar use its fallback materials */ }
 if(q.image===pic)q.ready=true
}
function nameTag(q){
 const tag=document.createElement('button')
 tag.className='isleName'
 tag.dataset.a='audience/'+q.id
 if(q.story>=0)tag.dataset.seal=q.story
 const label=q.master?'书僮':q.art?q.art+'师':'岛主'
 tag.setAttribute('aria-label','拜访'+q.place.name+label+q.profile.name)
 tag.innerHTML='<small>'+label+'</small>'+esc(q.profile.name)
 tag.hidden=true
 return tag
}
export function mentorStage(scene,s,block){
 const cast=people.map(q=>{
  const actor=locate(q,block)
  const boundary={x:actor.x,z:actor.z,low:actor.y,h:actor.y+1.85,r:.57}
  block.push(boundary)
  actor.boundary=boundary
  return actor
 })
 const villagers=residents.map((_,i)=>cast.find(q=>q.story===i))
 const visits=new Map(cast.map(q=>[q.id,q]))
 const light=new T.PointLight(0xffebce,0,4)
 scene.add(light)
 const pool=[],marks=document.querySelector('#wmarks')
 let focus=null,speaker=null
 const target=new T.Vector3(),eye=new T.Vector3()
 const stacked=matchMedia('(max-aspect-ratio:1/1), (max-width:515px) and (min-height:450px)')
 // Pick an unobstructed view once on arrival or resize. safeCamera shortens
 // its input vector, so only use its result to rank angles, never to zoom in.
 function conversationView(q,cam){
  const upright=stacked.matches
  const lens=Math.tan(cam.fov*PI/360)
  const distance=1.9/(2*lens*(upright?.145:.215))
  target.set(q.x,q.y+.98,q.z)
  let best=-1,angle,height
  // The snow gate and the lanterns are scenery, outside campusBounds.
  const opening=q.id==='ski'?-.45:['li','math','music-aide'].includes(q.id)?1:0
  for(const rise of [upright||q.id==='music'?2.8:1.65,3.35,4.1]){
   for(const offset of [opening,0,.36,-.36,.72,-.72,1.1,-1.1,1.55,-1.55,2,-2,2.55,-2.55,PI]){
    const yaw=q.arrival.view+offset
    const dx=sin(yaw)*distance,dz=cos(yaw)*distance
    eye.set(q.x+dx,target.y+rise,q.z+dz)
    let clear=safeCamera(target,eye,block)
    // The hills around 听潮阁 aren't in the architectural collision list.
    for(let j=1;j<=16&&j/16<=clear;j++){
     const f=j/16
     if(floor(q.x+f*dx,q.z+f*dz,q.y)+.32>q.y+.25+f*(rise+.73)){
      clear=(j-1)/16;break
     }
    }
    if(clear>best){best=clear;angle=yaw;height=rise}
    if(best===1)break
   }
   if(best===1)break
  }
  return {angle,height,distance,width:innerWidth,screen:innerHeight}
 }
 function frameSpeaker(q,cam){
  if(q.viewpoint?.width!==innerWidth||q.viewpoint.screen!==innerHeight)q.viewpoint=conversationView(q,cam)
  const {angle,height,distance}=q.viewpoint
  const nx=sin(angle),nz=cos(angle)
  target.set(q.x,q.y+.98,q.z)
  cam.position.set(q.x+distance*nx,target.y+height,q.z+distance*nz)
  cam.lookAt(target)
  // Reserve the central strip beside the portrait, above the text on phones.
  const upright=stacked.matches,lens=Math.tan(cam.fov*PI/360)
  const x=upright?.81:innerWidth<=690?.392:innerWidth<1050?.425:.467
  const y=upright?.19:.495
  const yaw=Math.atan((2*x-1)*lens*cam.aspect)
  cam.rotateX(Math.atan((2*y-1)*lens*cos(yaw)))
  cam.rotateY(yaw)
  light.position.set(q.x+nx*.94-nz*.31,q.y+1.94,q.z+nz*.94+nx*.31)
  light.intensity=s.night?1.75:.63
 }
 function draw(cam,p,t,dt,view,still){
  light.intensity=0
  const featured=focus||villagers[view?.talk]
  speaker=featured
  if(featured)frameSpeaker(featured,cam)
  const near=[]
  for(const q of cast){
   q.d=hypot(p.x-q.x,p.z-q.z,p.y-q.y)
   if(q.d<19||featured===q){if(!q.image)prepare(q)}
   else{q.image=null;q.ready=false}
   const present=canMeet(s,q)||q===featured
   q.boundary.h=present?q.y+1.85:-Infinity
   if(q.tag)q.tag.hidden=true
   if(!view?.panorama&&present&&q.ready&&(featured?featured===q:q.d<(q.slot?19:15)))near.push(q)
  }
  near.sort((a,b)=>a.d-b.d)
  near.length=Math.min(2,near.length)
  // Reuse two avatars. Keeping only these two live also bounds texture and
  // geometry cost when visiting thirty different people in quick succession.
  for(const slot of pool)if(slot.actor&&!near.includes(slot.actor)){
   slot.npc.group.visible=false
   slot.actor.slot=null
   slot.actor=null
  }
  for(const q of near){
   if(!q.slot){
    let slot=pool.find(x=>!x.actor)
    if(!slot){slot=character(scene,q);pool.push(slot)}
    q.slot=slot;slot.actor=q
    const npc=slot.npc
    npc.group.name='resident/'+q.id
    npc.group.visible=true
    npc.group.position.set(q.x,q.y,q.z)
    npc.setFace(q.profile.face)
    npc.change(q.place.color||'#426a78')
    q.tag??=nameTag(q)
    if(!q.tag.isConnected)marks.append(q.tag)
   }
   const {npc}=q.slot
   npc.group.rotation.y=atan2(q.x-p.x,q.z-p.z)
   const item=q.master||q.id==='plaza'||q.id==='shu'?'letter':q.id==='music'||q.id==='south'?'flute':'none'
   npc.step(t+q.profile.id*.249,0,0,dt,0,false,{item,reduced:still,expression:q===featured||q.master?'joy':'calm'})
   if(q===featured)npc.group.rotation.y=atan2(q.x-cam.position.x,q.z-cam.position.z)+.09
  }
 }
 function labels(project,occupied){
  for(const slot of pool){
   const q=slot.actor
   if(!q||q.d>11.9||speaker)continue
   const pt=project(q.x,q.y+2.04,q.z)
   const {x,y}=pt
   const top=innerHeight<475?(x<325?136:82):(x<360?161:104)
   if(!pt.visible||x<62||x>innerWidth-62||y<top||y>innerHeight-132)continue
   if(occupied.some(o=>Math.abs(o.x-x)<125&&Math.abs(o.y-y)<43))continue
   q.tag.hidden=false
   q.tag.style.transform=`translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-100%)`
   occupied.push(pt)
  }
 }
 return {draw,villagers,labels,
  get focused(){return !!(focus||speaker)},
  get loading(){return focus&&!focus.ready},
  meet(id){
   focus=visits.get(id)
   prepare(focus)
   if(focus.aid)portraitImage(castByCode(focus.aid).id)
   return walkingView(focus,block)
  },
  leave(){focus=speaker=null;light.intensity=0},
  clear(){for(const q of cast)q.tag?.remove()}
 }
}
