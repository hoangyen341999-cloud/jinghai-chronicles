import * as T from 'three'
import {sanctuary as isle} from './regions.js'
import {animals,nests,here,gate,altar,available,pact,breed,grade} from './ling-rules.js'
import {shrine,opal,glow} from './ling-shrine.js'
import {creature} from './ling-animals.js'
import {floor,clamp,smooth,TAU} from './atlas.js'

const {sin,cos,hypot,atan2,PI,abs}=Math
export const entry={...isle,z:isle.z+9.2,pitch:-.126,zoom:8.27}
export function arrival(q,offset=3.1){
 const x=isle.x+q.x,z=isle.z+q.z+offset
 return {x,z,y:floor(x,z),view:0,pitch:-.194,zoom:6.65}
}
function marker(q,route,label,cls){
 const el=document.createElement('button')
 el.dataset.a=route;el.className='lingSign '+cls;el.hidden=true;el.textContent=label
 document.querySelector('#wmarks').append(el)
 return {q,el}
}
export function sanctuaryStage(scene,im,halo,s,blocks){
 const court=shrine(scene,im,halo,s,blocks)
 const marks=[marker(gate,'ling-gate','御兽之门','gate'),marker(altar,'ling-altar','菱晶法阵','altar'),
  ...nests.map(n=>marker(n,'ling-pick/'+n.i,'拾灵兽蛋','egg')),
  ...animals.map(q=>marker(q,'ling-wild/'+q.id,q.name,'wild'))]
 const wild=new Map(),companions=new Map()
 const egg=opal();scene.add(egg);egg.visible=false
 const focusHalo=glow(scene,halo,2.6,0x98ffe8,1)
 const glowRing=new T.Mesh(new T.RingGeometry(.86,.919,72),new T.MeshBasicMaterial({color:0xffdb7d,side:T.DoubleSide,transparent:true,depthWrite:false}))
 glowRing.rotation.x=-PI/2;scene.add(glowRing)
 const party=new T.Group();scene.add(party);party.name='随行灵兽'
 const flare=new T.BufferGeometry(),points=new Float32Array(54*3)
 flare.setAttribute('position',new T.BufferAttribute(points,3))
 const sparks=new T.Points(flare,new T.PointsMaterial({map:halo,color:0xffefaf,size:.39,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 sparks.frustumCulled=false;scene.add(sparks)
 let focus=null,elapsed=0,previous=null
 function instance(collection,id,parent){
  if(!collection.has(id)){
   const m=creature(breed(id),halo)
   parent.add(m.root)
   const shade=new T.Mesh(new T.PlaneGeometry(2.73,2.73),new T.MeshBasicMaterial({color:0x122a24,map:halo,transparent:true,opacity:.73,depthWrite:false}))
   shade.rotation.x=-PI/2;parent.add(shade);m.shade=shade;collection.set(id,m)
  }
  return collection.get(id)
 }
 function camera(cam,q,h,size,tilt){
  const mobile=innerWidth<700&&innerWidth<innerHeight
  const half=Math.tan(cam.fov*PI/360)*size
  const shift=mobile?0:half*cam.aspect*Math.min(.476,458/innerWidth+.09)
  const x=isle.x+q.x+shift,z=isle.z+q.z,y=floor(isle.x+q.x,z)+h
  const rise=Math.max(tilt*size,floor(x,z+size)+.87-y,floor(x-shift*.42,z+size*.58)+.93-y)
  cam.position.set(x,y+rise,z+size)
  cam.lookAt(x,mobile?y-half*.391:y,z)
  court.crop.value=.76*size
 }
 function draw(cam,p,trek,t,dt,still,hide){
  for(const {el} of marks)if(!el.hidden)el.hidden=true
  const time=still?0:t,close=here(p)<61,q=pact(s)
  court.root.visible=here(p)<178
  court.crop.value=1.71
  if(court.root.visible)court.draw(time,focus?.spell?1-smooth(elapsed/1.54):0,q.stone)
  egg.visible=focusHalo.visible=glowRing.visible=sparks.visible=false
  elapsed+=dt
  const pulse=1-smooth(elapsed/1.68)
  const ritual=focus?.egg
  const birth=ritual?smooth((elapsed-.72)/.44):1
  if(focus){
   const a=focus.place,kind=focus.kind
   const ground=floor(isle.x+a.x,isle.z+a.z)
   const height=kind==='nest'?.75:kind==='gate'?2.94:kind==='altar'?3.31:focus.id==='dragon'?1.97:ritual?1.58:breed(focus.id).height*.77
   const portrait=innerWidth<700&&innerWidth<innerHeight
   const d=kind==='nest'?3.66:kind==='gate'||kind==='altar'?8.55:ritual?(focus.id==='crane'?6.75:5.83):focus.id==='dragon'?5.81:focus.id==='crane'?6.94:breed(focus.id).ride?4.93:3.21
   camera(cam,a,height,d*(1+.085*pulse)*(portrait?(focus.id==='crane'?1.65:kind==='gate'||kind==='altar'?1.42:1.3):1),kind==='gate'||kind==='altar'?.036:kind==='nest'?.39:.19)
   const x=isle.x+a.x,z=isle.z+a.z
   if(ritual&&birth<1||kind==='nest'&&focus.picked){
    egg.visible=true
    egg.position.set(x,ground+1.26+.22*sin(elapsed*4),z)
    egg.rotation.set(0,elapsed*3,.16*sin(elapsed*18))
    egg.scale.setScalar(ritual?1.65*(1-birth):1.13)
   }
   if(focus.spell){
    const k=ritual?clamp((elapsed-.59)/.89):clamp(elapsed/.84)
    focusHalo.position.set(x,ground+1.2,z+.28)
    focusHalo.material.opacity=sin(k*PI)*1.43
    focusHalo.visible=sparks.visible=glowRing.visible=k<1
    glowRing.position.set(x,ground+.24+.55*k,z);glowRing.material.opacity=1-k
    glowRing.scale.setScalar(1+k*1.6)
    sparks.position.set(x,ground+.77,z)
    for(let j=0;j<54;j++){
     const r=.27+2.37*k,a=j*2.399+k,h=sin(j*8.38)*.93+1.5
     points[j*3]=r*sin(a);points[j*3+1]=h*k+.57;points[j*3+2]=r*cos(a)
    }
    sparks.material.opacity=1-k;flare.attributes.position.needsUpdate=true
   }
  }
  for(const a of animals){
   const selected=focus?.id===a.id
   const show=selected||close&&!focus&&here(p,a)<39
   if(!show){
    if(wild.has(a.id))wild.get(a.id).root.visible=wild.get(a.id).shade.visible=false
    continue
   }
   const m=instance(wild,a.id,court.root),idx=animals.indexOf(a)
   const k=selected||still?0:1
   const x=(selected?focus.place.x:a.x)+k*.46*sin(time*.5+idx)
   const z=(selected?focus.place.z:a.z)+k*.52*cos(time*.31+idx)
   const yaw=selected?PI-(a.id==='crane'?.016:.37)-.12*pulse:atan2(x+isle.x-p.x,z+isle.z-p.z)-.32
   const y=floor(isle.x+x,isle.z+z)-isle.y
   m.root.visible=m.shade.visible=birth>.036
   m.shade.position.set(x,y+.081,z)
   m.step(time+idx*2,dt,{x,y:y+(ritual?.17:.035),z,yaw,scale:birth,speed:k*.07,glow:focus?.spell?pulse:0,still})
  }
  // One bonded animal may accompany the traveller outside the sanctuary.
  // It rides the breeze alongside a flying mount and rests during close-ups.
  const a=breed(q.following)
  party.visible=!!a&&!focus&&!hide&&trek.mode!==a.id
  if(!party.visible){previous=null;return}
  const m=instance(companions,a.id,party)
  for(const pet of companions.values())pet.root.visible=pet.shade.visible=pet===m
  const height=trek.air||trek.aboard||p.boat
  const side=trek.beast?3.4:trek.mode==='horse'?2.44:1.55
  const x=p.x-side*cos(p.yaw)+.19*sin(p.yaw),z=p.z+side*sin(p.yaw)+.19*cos(p.yaw)
  const at=party.position,dist=hypot(at.x-x,at.z-z)
  const floorY=floor(x,z,p.y)
  const y=height?p.y+.71:Math.min(p.y+1.48,Math.max(p.y-.24,floorY))
  const yaw=dist>.33?atan2(at.x-x,at.z-z):p.yaw-.28
  const k=previous!==a.id||dist>8?1:1-Math.exp(-dt*6.5)
  previous=a.id
  at.set(at.x+(x-at.x)*k,at.y+(y-at.y)*k,at.z+(z-at.z)*k)
  const size=(a.ride?.44:.91)+.027*q.allies[a.id]
  const end=m.root.rotation.y
  m.step(time,dt,{x:0,y:0,z:0,yaw:end+atan2(sin(yaw-end),cos(yaw-end))*k,speed:clamp(dist*.97),air:height?1:0,scale:size,still})
  m.shade.visible=!height;m.shade.position.set(0,.076,0)
 }
 function labels(project,occupied){
  if(focus)return
  for(const {q,el} of marks){
   if(el.classList.contains('egg')&&!available(s,q))continue
   const height=q===altar?6.81:q===gate?7.4:q.height?q.height+.91:1.59
   const x=isle.x+q.x,z=isle.z+q.z,pt=project(x,floor(x,z)+height,z)
   if(!pt.visible||(q.height||q.i!=null)&&pt.y<innerHeight*.36||pt.x<58||pt.x>innerWidth-58||pt.y<(innerWidth<720?186:148)||pt.y>innerHeight-175||
    occupied.some(o=>abs(o.x-pt.x)<112&&abs(o.y-pt.y)<45)||occupied.length>=(innerWidth<680?3:6))continue
   el.hidden=false;el.style.transform=`translate3d(${Math.round(pt.x)}px,${Math.round(pt.y)}px,0) translate(-50%,-100%)`
   occupied.push(pt)
  }
 }
 return {draw,labels,get focus(){return focus},party,
  show(spec){focus=spec;elapsed=0},
  leave(){focus=null},
  dispose(){
   for(const {el} of marks)el.remove()
   for(const m of [...wild.values(),...companions.values()])m.dispose()
  }}
}
