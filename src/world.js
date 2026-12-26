import {entry,sanctuaryStage} from './ling-stage.js'
import {boon} from './ling-rules.js'
import {wanderingSoul} from './afterimage.js'
import {defenders} from './siege-world.js'
import {butterflyGarden} from './butterflies.js'
import {cloudWalk} from './cloud-path.js'
import {cloudPalace} from './cloud-palace.js'
import {cloudGate,starHall,atCourt,beyond} from './cloud-map.js'
import {safeCamera,campusBounds,inside} from './solid.js'
import {signsRevealed} from './curriculum-rules.js'
import {octants} from './compass.js'
import {beastRides} from './beasts.js'
import {migrateLanding} from './atlas.js'
import * as T from 'three'
import {Batch,disposeTree,ink,cream,gold} from './craft.js'
import {skyGame} from './glide.js'
import {ledge} from './ledge.js'
import {guests} from './guests.js'
import {paperKite} from './paperkite.js'
import {echoFlight} from './echo-flight.js'
import {firmament} from './firmament.js'
import {gifts} from './gifts.js'
import {mapTexture,campus,crags,groundMesh,environment} from './land.js'
import {wishGrove} from './wish-grove.js'
import {woods,drifting} from './nature.js'
import {bounds,zoneAt} from './regions.js'
import {illuminateCourt,lacquerLight} from './courtyard-light.js'
import {lakeLight,weather} from './lake-light.js'
import {footprints} from './traces.js'
import {grotto,bay} from './grotto.js'
import {createLook} from './look-control.js'
import {portals} from './portals.js'
import {highlands} from './highlands.js'
import {travel,flyingBlade} from './travel.js'
import {createWings} from './wing-kit.js'
import {flightMotion} from './wing-rules.js'
import {whaleSightline} from './wing-sight.js'
import {marvels} from './caldera.js'
import {visitors} from './visitors.js'
import {mounts} from './mounts.js'
import {runCourse} from './course.js'
import {whaleCourse,skyWhaleScale} from './whale-motion.js'
import {tideTown} from './whale-island.js'
import {lookingGlass,deck,clothing} from './looking-glass.js'
import {createHero,makeWhale,skiff,companion} from './hero.js'
import {terrain,floor,origin,center,field,sites,lookup,islands,poems,pigment,paths,roadHeight,reach,random,clamp,mix,smooth,dist,TAU} from './atlas.js'
import {newWalker,stepWalk,steer,jump,cancel,snap,teleport,angleDiff} from './journey.js'
const {cos,sin,abs,hypot,min,max,atan2,PI,exp,floor:int}=Math
function glowMap(){
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [x,v] of [[0,1],[.11,.79],[.26,.39],[.53,.13],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+v+')')
 c.fillStyle=g;c.fillRect(0,0,128,128);return new T.CanvasTexture(cv)
}
function lights(scene,buildings){
 const locations=[]
 for(let [x,z] of [[-4.4,27.9],[4.4,27.9],[-3.8,4],[3.8,4],[-4,32],[4,32]])for(let s of [-1,1])locations.push([x+.55*s,terrain(x,z)+3.35,z,.95])
 for(const z of [24.49,5.75]){
  let y=roadHeight(paths[0],1-z/30)
  for(let s of [-1,1]){
   let w=z<6?2.6:2.83
   locations.push([w*.7*s,y+3.51,z+.13,1.23],[w*1.5*s,y+2.81,z+.13,1.44])
  }
 }
 for(let a of sites){
  if(a.id==='tree'||a.id==='show')continue
  let ang=atan2(-a.x,-a.z)
  for(let s of [-1,1])locations.push([a.x+s*cos(ang)*2.6,a.y+2.67,a.z-s*sin(ang)*2.6,1.02])
 }
 const halo=glowMap(),flare=new T.SpriteMaterial({map:halo,color:0xff9c34,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 let glows=locations.map(([x,y,z,r])=>{let m=new T.Sprite(flare);m.position.set(x,y,z);m.scale.setScalar(2.5*r);scene.add(m);return m})
 const pools=Array.from({length:4},()=>{let v=new T.PointLight(0xff9638,10,7,1.62);scene.add(v);return v})
 const ctr=buildings.walklights
 const haloGeo=new T.BufferGeometry()
 haloGeo.setAttribute('position',new T.Float32BufferAttribute(ctr.flat(),3))
 const haloFx=new T.Points(haloGeo,new T.PointsMaterial({map:halo,size:3.28,transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false,color:0xffa240}))
 scene.add(haloFx)
 haloFx.material.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz-=normalize(mvPosition.xyz)*.234; gl_Position=projectionMatrix*mvPosition;')
 }
 const fl=new T.PointLight(0xffd69e,2.4,5,1.8);scene.add(fl)
 return {halo,locations,step(t,P,night,cam){
  buildings.twilight.value=night
  haloFx.material.opacity=.055+night*.91;haloFx.material.size=3.53+.11*cos(t*2.3)
  flare.opacity=.19+.54*night+.049*cos(t*2.5)
  const near=[]
  for(let i=0;i<glows.length;i++){
   let [x,y,z,r]=locations[i],dx=cam.position.x-x,dz=cam.position.z-z,l=hypot(dx,dz)||1
   glows[i].position.set(x+.36*r*dx/l,y,z+.36*r*dz/l)
   near.push({i,l:hypot(P.x-x,P.z-z)})
  }
  near.sort((a,b)=>a.l-b.l)
  for(let i=0;i<pools.length;i++){
   const {i:j,l}=near[i],[x,y,z]=locations[j]
   // Cross the fourth-light budget continuously. A lamp leaving the
   // active set fades out before another lamp reuses its point light.
   const weight=smooth((near[pools.length].l-l)/.68)
   pools[i].position.set(x,y-.32,z);pools[i].intensity=(4+14*night)*clamp((14-l)*.18)*weight
  }
  fl.position.set(P.x+.45,P.y+1.88,P.z+.32);fl.intensity=1.05+1.24*night
 }}
}
function flyingFish(scene){
 const flock=new T.Group()
 let rnd=random(2774)
 for(let j=0;j<13;j++){
  let b=new Batch()
  for(let s of [-1,1]){
   b.tile([0,0,-.16],[.41*s,.14,-.096],[.73*s,.02,.037],[0,0,.17],0xfff4dd)
   b.tile([.73*s,.02,.037],[.83*s,-.03,.16],[.36*s,.11,.135],[0,0,.18],0x465e6a)
  }
  b.ball(0,0,0,.053,.046,.28,0xfffaf0,6,4)
  let w=b.mesh(undefined,false,false)
  w.position.set((rnd()-.5)*13,rnd()*3,(rnd()-.5)*5)
  flock.add(w)
 }
 scene.add(flock)
 return t=>{
  flock.position.set(29*sin(t*.14-.66),14.8+2*cos(t*.24),5+20*sin(t*.13))
  flock.rotation.y=atan2(-cos(t*.14-.66),-cos(t*.13))
  flock.children.forEach((w,j)=>{w.scale.y=.72+1.26*sin(t*4.86+j*2.9);w.rotation.z=.16*cos(t*3+j)})
 }
}
function relics(scene,im,halo){
 let nodes=[]
 for(let a of [...poems,...pigment,...islands]){
  let {x,z}=a, y=floor(x,z)
  let b=new Batch()
  let k=a.color||0xffd87a
  if(a.id.startsWith('ink')){
   b.rod([-.19,.026,0],[.19,.026,0],.195,.195,0xdbb687,12)
   b.cub(0,0,0,.44,.48,.082,cream)
   for(let j=-1;j<=1;j++)b.cub(j*.072,0,.047,.019,.258,.014,0x8b583c)
   for(let v of [-1,1])b.rod([-.26,v*.25,0],[.26,v*.25,0],.035,.035,gold,8)
  }else{
   b.pole(0,-.46,0,.39,.02,k,.19,6)
   b.pole(0,-.07,0,.26,.19,k,.041,6)
   b.band(0,-.18,0,.36,.019,gold,18)
  }
  const g=b.mesh()
  g.position.set(x,y+1.18,z)
  g.material.emissive.set(k);g.material.emissiveIntensity=.23
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:k,opacity:.6}))
  glow.scale.setScalar(1.6);g.add(glow)
  scene.add(g);nodes.push({g,a,y})
 }
 return (t,found)=>{
  for(let {g,a,y} of nodes){
   g.visible=!found[a.id]
   g.position.y=y+1.18+.16*sin(t*1.94+a.x)
   g.rotation.y=t*.86+a.z
  }
 }
}
function pathGuide(scene){
 const ring=new T.Mesh(new T.RingGeometry(.57,.63,32),new T.MeshBasicMaterial({color:0xffd984,transparent:true,opacity:.91,depthWrite:false,side:T.DoubleSide}))
 ring.rotation.x=-PI/2;scene.add(ring)
 const line=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffdd8a,transparent:true,opacity:.75,dashSize:.26,gapSize:.18,depthTest:true}))
 scene.add(line);let age=-1
 return(p,t)=>{
  line.visible=ring.visible=!!p.way.length
  if(!ring.visible)return
  let final=p.way.at(-1)
  ring.position.set(final.x,floor(final.x,final.z)+.22,final.z);ring.scale.setScalar(1+.09*cos(t*4))
  if(age<0||t-age>.095){
   age=t
   let a=p,pts=[]
   for(let b of p.way){
    let d=min(250,Math.ceil(dist(a,b)*2))
    for(let i=0;i<d;i++){
     let x=mix(a.x,b.x,i/d),z=mix(a.z,b.z,i/d)
     pts.push(new T.Vector3(x,floor(x,z)+.22,z))
    }
    a=b
   }
   line.geometry.dispose();line.geometry=new T.BufferGeometry().setFromPoints(pts);line.computeLineDistances()
  }
 }
}
export function createWorld(canvas,im,state,api){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 // Keep the far shore in view from the opposite edge of the flight area.
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.086,528)
 const env=environment(scene,im),ground=groundMesh(im)
 scene.add(ground);env.water.material.uniforms.shore.value=ground.userData.shore;crags(scene,im,env.dome.material.uniforms)
 const buildings=campus(scene,state),nature=woods(scene,im),light=lights(scene,buildings)
 const grove=wishGrove(scene,state,nature.shadowTex,projection)
 const flurry=drifting(scene),bird=flyingFish(scene),things=relics(scene,im,light.halo),guide=pathGuide(scene)
 const hero=createHero(state.color,state),whale=makeWhale(im.constellation?mapTexture(im.constellation):null,env.dome.material.uniforms),vessel=skiff(),sail=vessel.group,cat=companion(),town=tideTown(light.halo,nature.tips.material.map)
 const clothes=clothing(state)
 const flightCue=flightMotion()
 let equipment
 function equipWings(){
  equipment=createWings(state.wings)
  hero.attachWings(equipment)
 }
 equipWings()
 scene.add(hero.group,whale.group,sail,cat.group,town.group)
 const glass=lookingGlass({scene,renderer,env,whale,town,skiff:vessel,hero,cat,state,api,still:matchMedia('(prefers-reduced-motion:reduce)')})
 const paw=cat.group,catShade=new T.Mesh(new T.PlaneGeometry(.81,.62),new T.MeshBasicMaterial({color:0x201915,transparent:true,opacity:.55,map:nature.shadowTex,depthWrite:false}))
 catShade.rotation.x=-PI/2;scene.add(catShade)
 const quiet=ledge(scene,im,whale),encounters=guests(scene,state,whale)
 const stars=firmament(scene,state),kite=paperKite(scene,state)
 let quietAngle=-2.48
 const echo=echoFlight(scene,whale,light.halo)
 const trail=gifts(scene,whale,light.halo),sky=skyGame(scene,cam,whale.group,state,{...api,halo:light.halo})
 const shadow=new T.Mesh(new T.PlaneGeometry(1.54,1.2),new T.MeshBasicMaterial({color:0x201915,transparent:true,opacity:.64,map:nature.shadowTex,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
 // Contact patches follow the curved and gently rolling back, including on the far side.
 function deckPatch(x,z,w,d){
  const geo=new T.PlaneGeometry(w,d,14,10),attr=geo.attributes.position
  for(let i=0;i<attr.count;i++){
   const u=x+attr.getX(i),v=z-attr.getY(i)
   attr.setXYZ(i,u,whale.dorsal(u,v)+.018,v)
  }
  const patch=new T.Mesh(geo,new T.MeshBasicMaterial({map:nature.shadowTex,transparent:true,color:0x071128,opacity:.82,depthWrite:false}))
  patch.visible=false;scene.add(patch)
  return patch
 }
 const deckShades=[deckPatch(-4.47,0,1.23,1.03),deckPatch(-4.92,.72,.62,.51),deckPatch(-4.47,0,2.27,1.41)]
 const p=newWalker(migrateLanding(state.last)),look=new T.Vector3(),target=new T.Vector3(),offset=new T.Vector3(),pck=new T.Raycaster()
 let above=0,intro=0,rideScale=1,rideTarget=1,ridePan=0,rideTilt=0,zoomLevel=p.zoom
 let w=0,h=0,scale=1,now=1,initial=true,saved=0,lastSpot=null,night=state.night?1:0
 let rest=0,ride=0,override=0,quality=0,inputs={},joy=[0,0],lost=false
 let first=false,submerged=false,reef=null,angle=65
 const onlineVisitors=visitors(scene)
 const mountains=highlands(scene,im,light),tracks=footprints(scene)
 const marvel=marvels(scene,light.halo,state,mountains.blocks)
 illuminateCourt(ground,buildings,nature.trees,light.locations)
 const reflect=lakeLight(renderer,scene,ground,env),precipitation=weather(scene)
 const palace=cloudPalace(scene,nature.tips.material.map,state,light.halo)
 const skyWay=cloudWalk(palace.bounds)
 let awake=signsRevealed(state)
 const gates=portals(scene,light.halo,awake)
 function walkHigh(q){
  const way=skyWay(p,q)
  if(!way.length){api.toast('请点白玉步道，或起飞前往。',1900);return}
  p.way=way;p.target=q.id||'';p.approach=p.stuck=0;api.sfx('tap')
 }
 const block=[...mountains.blocks,...campusBounds(buildings,sites,z=>roadHeight(paths[0],1-z/30)),...palace.bounds,{x:-84.62,z:-7.52,r:2.4,h:18},...nature.trees.map(t=>({...t,h:t.y+t.h*.67,r:t.r*.95+.09}))]
 const ling=sanctuaryStage(scene,im,light.halo,state,block)
 const meadow=butterflyGarden(scene,cat,catShade,block,state.quality==='lite',cam)
 const spirit=beastRides(scene),trek=travel(p,whale,state,api,block),blade=flyingBlade(),pony=mounts(Number.isInteger(state.steed)?state.steed:0)
 blade.group.visible=pony.group.visible=false;scene.add(blade.group,pony.group)
 let lastLeap=-1000,tap=null
 const still=matchMedia('(prefers-reduced-motion:reduce)')
 let separateScene=false,blurred=false
 const active=()=>api.active()&&!lost&&!separateScene
 const turning=createLook()
 const hideNear={value:new T.Vector3()}
 const clearVillage=whaleSightline(town.group)
 const airMask={value:0}
 scene.traverse(m=>{
  // Decals and beams must clear the same opening. Otherwise the plaque
  // remains suspended in front of the wings as the pilot crosses the gate.
  const plaque=m.material?.isMeshBasicMaterial&&m.parent?.userData.handFinish
  if(!m.isMesh||m===ground||m===sail)return
  if(!plaque&&(m.parent!==scene||!m.material?.isMeshLambertMaterial))return
  const mat=m.material
  const cb=mat.onBeforeCompile,cache=mat.customProgramCacheKey(),lacquer=m.userData.handFinish
  mat.customProgramCacheKey=()=>cache+(m.userData.bridgeDeck?'deck':lacquer?'lacquer':'clear')
  mat.onBeforeCompile=(s,r)=>{
   cb.call(mat,s,r)
   s.uniforms.focusEye=hideNear
   s.uniforms.airMask=airMask
   if(lacquer){
    s.uniforms.litNight=lacquer
    s.vertexShader='varying vec3 cypress;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncypress=position;')
    s.fragmentShader='varying vec3 cypress;uniform float litNight;\n'+s.fragmentShader
    lacquerLight(s,m,env.water.material.uniforms.rain)
   }
   s.vertexShader='varying vec3 eyePos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\neyePos=mvPosition.xyz;')
   s.fragmentShader='varying vec3 eyePos;uniform vec3 focusEye;uniform float airMask;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    float t=eyePos.z/min(-.01,focusEye.z);
    if(t>0.&&t<.91+.087*airMask){
     float width=(.26+t*(.89+1.42*airMask));
     float dist=length((eyePos.xy-focusEye.xy*t)*vec2(1.,.74+.47*airMask));
     if(dist<width){
       float opacity=smoothstep(.58,1.,dist/width);
       if(opacity<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
     }
    }`)
  }
 })
 const defense=defenders(scene,renderer,state,block),soul=wanderingSoul(scene,hero,renderer)
 const ctrl=new AbortController()
 const listen=(obj,k,f,options={})=>obj.addEventListener(k,f,{signal:ctrl.signal,...options})
 function setSize(){
  w=innerWidth;h=innerHeight
  const [budget,maxDpr]=state.quality==='lite'?[960000,1]:state.quality==='high'?[4600000,2]:[2360000,1.75]
  scale=min(devicePixelRatio,maxDpr,sqrtN(budget/w/h))
  if(state.quality==='lite')scale=min(scale,.9)
  renderer.setPixelRatio(scale);renderer.setSize(w,h,false)
  cam.aspect=w/h;cam.fov=first?angle:w<h?64:52;cam.updateProjectionMatrix()
  renderer.shadowMap.enabled=state.quality!=='lite'
  // Three caches the light count in material programs. Toggle the caster
  // as well, so switching to lite cannot keep sampling a stale shadow map.
  env.sun.castShadow=renderer.shadowMap.enabled
  renderer.shadowMap.needsUpdate=true
  nature.meadow.visible=state.quality!=='lite'
 }
 const sqrtN=Math.sqrt
 setSize()
 function stop(){turning.pause();reef?.stop();above=0;buildings.arches[0].visible=true;intro=0;tap=null;lastLeap=-1000;api.clearPads?.();inputs={};joy=[0,0];drag=null;touches.clear();spread=0;p.vx=p.vz=p.boost=0;cancel(p)}
 function save(){state.last=snap(p);if(first)state.last.pitch=-.16;api.save()}
 function observe(on=true,dive=false){
  stop()
  if(dive){
   trek.reset();teleport(p,bay);p.view=.03;p.pitch=-.118
   reef??=grotto(light.halo,api.sfx,id=>!!state.found["cache/"+id]);reef.reset()
   lastSpot=null
  }else if(submerged){p.view=p.yaw=-2.47;p.pitch=-.19}
  else if(on)p.pitch=clamp(p.pitch,-.43,.21)
  else p.pitch=clamp(p.pitch,-.76,.1)
  first=on;submerged=dive
  angle=w<h?76:62;cam.fov=first?angle:w<h?64:52;cam.updateProjectionMatrix()
  for(let i=0;i<buildings.schoolBlockers.length;i++){
   const group=buildings.houses[i];if(group)group.visible=true
  }
  hero.group.visible=!first;initial=true
  api.sfx(on?'wind':'tap')
 }
 function frameSubject(assist=false){
  if(!first)return
  const pos=cam.position
  const q=submerged?reef.marker:mountains.markers.find(a=>hypot(pos.x-a[1],pos.z-a[3])<32)
  if(!q)return
  const [id,x,y,z,name]=q,dx=x-pos.x,dy=y-pos.y,dz=z-pos.z,d=hypot(dx,dy,dz)
  const facing=atan2(-dx,-dz),pitch=atan2(dy,hypot(dx,dz))
  const turn=angleDiff(facing,p.view),tilt=pitch-p.pitch
  if(assist){p.view=facing;p.pitch=clamp(pitch,-1.39,1.39)}
  const ndc=new T.Vector3(x,y,z).project(cam)
  let ready=ndc.z>0&&ndc.z<1&&abs(ndc.x)<.58&&abs(ndc.y)<.54&&d<17&&d>1.35
  if(ready&&!submerged){
   for(let i=1;i<13;i++){let u=i/13;if(pos.y+dy*u<floor(pos.x+dx*u,pos.z+dz*u)){ready=false;break}}
  }
  const hint=d<=1.35?'稍退几步':d>=17?'靠近一些':ready?'已入镜':abs(turn)>.32||abs(ndc.x)>=.58?(turn>0?'向左转':'向右转'):abs(tilt)>.17?(tilt>0?'抬高镜头':'压低镜头'):'移开遮挡'
  return {id,name,ready,d,hint}
 }
 function go(id,instant=false){
  if(first)observe(false)
  let a=id==='ling'?entry:id==='cloud'?cloudGate:id==='observatory'?starHall:field.find(s=>s.id===id)||(id==='gate'?origin:id==='plaza'?center:null)
  if(!a)return
  stop()
  if(instant||trek.aboard||trek.pose)trek.reset()
  if(a===starHall&&!instant&&atCourt(p)){
   walkHigh(starHall)
   return a
  }
  if(!instant&&a.region&&!trek.air)trek.action(state.modes.sword?.qualified?'sword':'wing')
  if(!instant&&trek.air){trek.setPoint(a);return a}
  if(instant){teleport(p,a)
   if(a===entry){p.pitch=entry.pitch;p.zoom=entry.zoom}
   if(a===cloudGate||a===starHall){p.zoom=5.1;p.pitch=.036}
   if(id==='tree'&&innerWidth<innerHeight*.64){p.zoom=7.42;p.pitch=-.22}
   initial=true;save();api.sfx('good')}
  else {steer(p,a);api.sfx('tap')}
  return a
 }
 function fly(){
  above=0
  if(submerged)return
  intro=0
  const nowMs=performance.now()
  if(trek.aboard||nowMs-lastLeap<445&&!trek.air){
   lastLeap=-1000;trek.action('wing')
   api.toast('已展翼　·　长按羽毛升高，松开悬停',2100)
   return
  }
  if(trek.air){trek.action('rise');return}
  lastLeap=nowMs
  if(trek.pose)trek.action('stand')
  const boost=p.on&&!p.boat&&!p.riding?boon(state,'rabbit'):1
  jump(p,api.bonus()+1);p.vy*=boost;api.sfx('wind')
 }
 function zoom(v){
  above=0
  if(first){angle=clamp(angle+v*4.67,29,89);cam.fov=angle;cam.updateProjectionMatrix();return}
  if(glass.active)return glass.zoom(v)
  if(ride&&!echo.active){rideTarget=clamp(rideTarget+v*.093,.56,1.55);return}
  if(!rest&&!ride){p.zoom=clamp(p.zoom+v,2.36,18);p.approach=2}
 }
 function orbit(dx,dy){
  above=0
  if(glass.active)return glass.turn(dx,dy)
  if(ride&&!echo.active){ridePan-=dx*.005;rideTilt=clamp(rideTilt+dy*.003,-.47,.69);return}
  if(rest||ride)return
  turning.drag(dx,dy)
 }
 function point(x,y){
  const ndc=new T.Vector2(2*x/w-1,1-2*y/h)
  pck.setFromCamera(ndc,cam)
  if(above){
   const a=pck.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-3.427),new T.Vector3())
   if(a){
    const r=hypot(a.x,a.z)
    if(awake&&r<3.26){buildings.engraving.start(now);return}
    if(awake&&r<6.68){go(octants[(Math.round(atan2(a.x,-a.z)*4/PI)+8)%8].id);return}
   }
   stop();return
  }
  const at=grove.pick(x,y,p,h)
  if(at!==undefined&&api.pickLeaf){api.pickLeaf(at);return}
  // Hit the visible silhouette, including the cloak, without treating empty space as a button.
  const hit=pck.intersectObjects(palace.root.visible?[ground,env.water,palace.pave]:[ground,env.water],false)[0]
  for(const [model,key] of [[paw,'cat'],[hero.group,'hero'],[whale.group,'whale']]){
   if(!model.visible)continue
   const object=pck.intersectObject(model,true).find(q=>{
    for(let o=q.object;o;o=o.parent)if(!o.visible)return false
    return q.object.isMesh&&q.distance<(hit?.distance??Infinity)
   })
   if(!object)continue
   if(key==='whale'&&trek.air)trek.action('whale')
   else api.inspect(key)
   return
  }
  if(trek.aboard)return
  if(!trek.air&&api.portal){
   const gate=gates.pick(pck,hit?.distance)
   if(gate){api.portal(gate);return}
  }
  if(hit){
   let {x:X,z:Z}=hit.point
   let ray=pck.ray
   if(ray.direction.y<-.001)for(let i=1;i<=60;i++){
    let v=ray.at(i*.5,new T.Vector3())
    if(Math.abs(v.x)<2.21&&v.z>5&&v.z<25&&v.y<floor(v.x,v.z)){X=v.x;Z=v.z;break}
   }
   const pt={x:clamp(X,bounds.west,bounds.east),z:clamp(Z,bounds.north,bounds.south)}
   if(trek.air){trek.setPoint(pt);api.sfx('tap');return}
   if(atCourt(p)){walkHigh(pt);return}
   const q=reach(pt.x,pt.z)
   if(q&&dist(pt,q)<2.5)go(q.id)
   else {steer(p,pt);api.sfx('tap')}
  }
 }
 let drag=null,touches=new Map(),spread=0
 // A tap selects a waymark. A drag that starts on the label should turn
 // the camera just like a drag begun over the surrounding scenery.
 let markerDrag=null
 const markers=document.querySelector('#wmarks')
 if(markers){
  listen(markers,'pointerdown',e=>{
   if(active()&&!api.inCourse()&&e.isPrimary&&e.target.closest('.guidepost')){
    markerDrag={id:e.pointerId,x:e.clientX,y:e.clientY}
   }
  })
  listen(window,'pointermove',e=>{
   if(!markerDrag||markerDrag.id!==e.pointerId||!e.buttons||!active())return
   const x=e.clientX,y=e.clientY,a=markerDrag.x,b=markerDrag.y
   if(hypot(x-a,y-b)<6)return
   markerDrag=null
   canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)
   drag={id:e.pointerId,a,b,x,y,moved:true,at:now}
   orbit(x-a,y-b)
  })
  for(const name of ['pointerup','pointercancel'])listen(window,name,e=>{if(markerDrag?.id===e.pointerId)markerDrag=null})
 }
 listen(canvas,'pointerdown',e=>{
  if(glass.active)glass.follow(e.clientX,e.clientY)
  if(!active()||api.inCourse())return
  intro=0
  touches.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId)
  drag=touches.size===1?{x:e.clientX,y:e.clientY,a:e.clientX,b:e.clientY,moved:false,id:e.pointerId,at:now,leaf:!above&&!first?grove.pick(e.clientX,e.clientY,p,h):undefined}:null
 })
 listen(canvas,'pointermove',e=>{
  if(glass.active)glass.follow(e.clientX,e.clientY)
  if(!active()||!touches.has(e.pointerId))return
  touches.set(e.pointerId,e)
  if(touches.size===2){
   let [a,b]=Array.from(touches.values())
   let d=hypot(a.clientX-b.clientX,a.clientY-b.clientY)
   if(spread)zoom((spread-d)*.035);spread=d;return
  }
  if(!drag||drag.id!==e.pointerId)return
  let {clientX:x,clientY:y}=e
  if(hypot(x-drag.a,y-drag.b)>5)drag.moved=true
  if(drag.moved)orbit(x-drag.x,y-drag.y)
  drag.x=x;drag.y=y
 })
 function chime(){
   if(!submerged)return
   const value=reef.chime(p)
   if(value==='whale'){
    api.discovery('bells','鲸落湾 · 三音唤鲸','你让贝、珠、鳍的回音在水中相遇，星鲸从流光下游过。')
    api.toast('水下有回应了 · 抬头看星鲸',2400)
   }else if(value)api.toast(value,1850)
  }
 function up(e){
  touches.delete(e.pointerId);spread=0
  if(active()&&drag&&e.type==='pointerup'&&drag.id===e.pointerId&&!drag.moved&&!rest&&!ride&&e.button===0){
   if(first){
    const next=submerged&&reef.trail
    if(next?.near){
     const q=next.q,screen=projection(q.x,q.y,q.z)
     const radius=max(32,h*.34/(Math.tan(cam.fov*PI/360)*max(.38,next.d)))
     if(screen.visible&&hypot(e.clientX-screen.x,e.clientY-screen.y)<radius)chime()
    }
    drag=null;return
   }
   if(glass.active)glass.react()
   else if(drag.leaf!==undefined&&api.pickLeaf){tap=null;api.pickLeaf(drag.leaf)}
   else {
    const a=e.clientX,b=e.clientY,stamp=performance.now()
    if(!above&&tap&&stamp-tap.stamp<405&&hypot(a-tap.a,b-tap.b)<36&&!trek.air){
     tap=null;trek.action('wing');api.toast('已展翼　·　按住羽毛或空格上升')
    }else{tap={a,b,stamp};point(a,b)}
   }
  }
  drag=null
 }
 listen(canvas,'pointerup',up);listen(canvas,'pointercancel',up);listen(canvas,'lostpointercapture',e=>{if(touches.has(e.pointerId))up(e)})
 listen(canvas,'wheel',e=>{if(!active()||api.inCourse())return;e.preventDefault();zoom(clamp(e.deltaY*(e.deltaMode?.17:.007),-2.3,2.3))},{passive:false})
 listen(canvas,'contextmenu',e=>e.preventDefault())
 listen(window,'keydown',e=>{
  if(!active()||blurred||rest||ride||glass.active||api.inCourse()||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.defaultPrevented||e.isComposing||e.target.isContentEditable||e.target.matches?.('input,select,textarea'))return
  const code=e.code||e.key
  if(e.repeat&&!inputs[code])return
  if(!e.repeat)turning.press(code)
  above=0;intro=0;inputs[code]=true
  if(code.startsWith('Arrow'))e.preventDefault()
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)fly()}
 })
 listen(window,'keyup',e=>{inputs[e.code||e.key]=false})
 listen(window,'blur',()=>{blurred=true;drag=null;touches.clear();stop();save()})
 listen(window,'focus',()=>{blurred=false;turning.pause()})
 listen(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true;api.toast('图形连接中断，已保存进度。海图仍可使用。');save()})
 listen(canvas,'webglcontextrestored',()=>{lost=false;setSize();initial=true})
 function setIdle(mode){
  separateScene=mode==='rampart'||mode==='mirror'||mode==='treeWood'||mode==='mushroom'||mode==='abyss'||mode==='titan'||mode==='nine'||mode==='course'
  if(first)observe(false)
  glass.switchMode(mode==='portrait')
  ridePan=rideTilt=0;rideTarget=rideScale=1
  sky.close();stop();echo.show(mode==='choir',now,still.matches)
  rest=mode==='rest'?now:0;ride=mode==='ride'||mode==='sky'||echo.active?(now||.0001):0;initial=true
 }
 function input(dt){
  const right=(inputs.KeyD?1:0)-(inputs.KeyA?1:0)+joy[0],
   forward=(inputs.KeyW?1:0)-(inputs.KeyS?1:0)+joy[1]
  const intent={pace:boon(state,'fox'),phase:beyond(state),right,forward,sprint:inputs.ShiftLeft||inputs.ShiftRight||hypot(...joy)>.96,glide:inputs.Space||inputs.glide,horse:trek.mode==='horse',hoof:!!state.found['forge/bell'],down:inputs.down||inputs.KeyX,up:inputs.Space||inputs.glide}
  const free=trek.step(dt,intent)
  const who=free?'':stepWalk(p,intent,dt,api.bonus(),block)
  if(!free&&p.boat&&intent.horse)trek.action('walk')
  if(atCourt(p)&&!state.found['journey/cloud'])api.discovery('cloud','云上宫阙','乘风踏上白玉长廊，北面是观星阁。')
  let near=trek.air||trek.aboard||atCourt(p)?null:reach(p.x,p.z)
  if(near?.region&&Math.abs(p.y-near.y)>7)near=null
  if(lastSpot!==near){lastSpot=near;api.spot(near)}
  if(who){
   const shore=islands.find(a=>a.id===who)
   if(shore){p.view=shore.id==='west'?.67:0;p.pitch=-.13;p.zoom=5.5;p.yaw=p.view}
   api.arrive(who)
  }
  if(now-saved>2.8){saved=now;save()}
 }
 function projection(x,y,z){
  let t=target.set(x,y,z).project(cam)
  return {x:w*(t.x+1)*.5,y:h*(1-t.y)*.5,visible:t.z>0&&t.z<1&&abs(t.x)<1.02&&abs(t.y)<1.03}
 }
 function camera(dt){
  const elevation=p.pitch+turning.bank.pitch
  if(first){
   const high=trek.beast?(trek.mode==='dragon'?3.94:trek.mode==='qilin'?3.21:3.07)+Math.max(0,-p.pitch-.17)*1.35:trek.pose?(trek.pose==='sit'?1.03:.48):trek.mode==='horse'?2.27:p.boat?1.86:1.58
   const wobble=still.matches||trek.air?0:.019*p.run*sin(now*10.5)
   cam.position.set(p.x,p.y+high+wobble,p.z)
   cam.rotation.set(elevation,p.view,turning.bank.roll,'YXZ')
   return
  }
  // Keep both tips in view even on a narrow portrait screen. This offset
  // belongs to the chase camera, never to the saved user zoom.
  const wing=trek.mode==='wing'&&equipment.design
  const radius=wing?({rocket:.87,bamboo:1.46,elf:1.96}[wing.id]||2.23)*wing.span*.01:0
  // Banking rotates part of the span into the short side of a wide screen.
  const roll=wing?abs(sin((wing.bank||0)*PI/180)):0
  const extent=wing?max(radius/cam.aspect,roll*(radius+.72)):0
  const clearance=wing?max(3.19,1.04+extent/(.91*Math.tan(cam.fov*PI/360))):0
  zoomLevel=mix(zoomLevel,max(p.zoom,clearance),initial||still.matches?1:1-exp(-dt*14))
  let z=zoomLevel,cp=cos(elevation),sp=sin(elevation),cx=sin(p.view),cz=cos(p.view)
  if(z>8){let tilt=elevation-.036*(z-8);cp=cos(tilt);sp=sin(tilt)}
  const aim=trek.beast?1.98:trek.pose?(trek.pose==='sit'?.64:.32):trek.mode==='horse'?1.54:p.boat?1.71:1.13
  target.set(p.x,p.y+aim+min(wing&&cam.aspect<.82?.062:2.9,(z-5)*.18),p.z)
  if(echo.active){echo.frame(cam,now);return}
  if(ride){
   const o=whale.group.position,phase=still.matches?0:(now-ride)*.057
   let q=phase+ridePan-.39
   rideScale=mix(rideScale,rideTarget,still.matches?1:1-exp(-dt*11))
   const scope=Math.min(81,Math.max(24,38.4/cam.aspect))*rideScale*skyWhaleScale/1.37
   const mid=target.set(1.98*skyWhaleScale,1.39*skyWhaleScale,0).applyQuaternion(whale.group.quaternion).add(o)
   cam.position.set(mid.x+sin(q)*scope,o.y+scope*(.135+rideTilt),mid.z+cos(q)*scope)
   cam.lookAt(mid)
   return
  }
  if(rest){
   let q=quiet.group.position
   const phase=-2.48+(still.matches?0:.38*sin((now-rest)*.091)+.05*sin(now*.38)),d=cam.aspect<1?5.41:4.61
   quietAngle=phase
   cam.position.set(q.x+sin(phase)*d,q.y+1.59+.18*cos(phase*1.6),q.z+cos(phase)*d)
   cam.lookAt(q.x,q.y+1.43,q.z);return
  }
  let k=initial?1:1-exp(-dt*13.4)
  if(initial||p.fly>.1||trek.aboard)look.copy(target)
  else {look.x=target.x;look.z=target.z;look.y=mix(look.y,target.y,k)}
  let height=look.y-z*sp
  for(let i=1;i<=8;i++){
   let f=i/8,d=z*cp*f
   const x=p.x+d*cx,v=p.z+d*cz
   let h=floor(x,v,p.y)+.4
   if(i>2&&look.y+f*(height-look.y)<h)height=look.y+(h-look.y)/f
  }
  cam.position.set(p.x+z*cp*cx,height,p.z+z*cp*cz)
  if(!above&&!intro&&!trek.aboard&&!beyond(state)){
   const ratio=safeCamera(look,cam.position,block)
   if(ratio<.12){cam.position.set(look.x+.06*cx,look.y+.57,look.z+.06*cz)}
  }
  const close=!above&&!intro&&!beyond(state)&&(trek.air||trek.aboard)
  cam.lookAt(close&&trek.safeWhaleLens(look,cam.position,p)||look)
  if(turning.bank.roll)cam.rotateZ(turning.bank.roll)
  if(intro>0){
   let f=1-smooth(clamp((now-intro)/4.65))
   if(f<=0)intro=0
   else{
    cam.position.set(p.x+(-5.1+sin(f*PI)*4.4)*f, mix(height,26.8,f),mix(p.z+z*cp*cz,67.2,f))
    cam.lookAt(look.x+6*f,look.y+7.65*f,look.z-26*f)
   }
  }
  if(above){
   const t=still.matches?1:smooth((now-above)/1.35)
   const distance=(cam.aspect<1?12.46:18.2)/Math.min(1,Math.max(.32,cam.aspect))
   cam.position.lerp(target.set(0,3.4+distance,.035),t)
   cam.lookAt(0,mix(look.y,3.4,t),0)
  }
  for(let i=0;i<buildings.schoolBlockers.length;i++){
   const b=buildings.schoolBlockers[i],t=(b.x-p.x)*cx+(b.z-p.z)*cz,v=abs((b.x-p.x)*cz-(b.z-p.z)*cx)
   const group=buildings.houses[i]
   if(group)group.visible=!(t>-.15&&t<z*cp+2.3&&v<b.r+1.49&&b.h>height)
  }
 }
 function followCat(t,dt,boating,flying){
  paw.scale.setScalar(boating?1.10:1);paw.visible=!flying&&!echo.active&&!ling.focus&&!defense.academy.focused
  catShade.visible=false
  if(trek.air&&!ride&&!rest)paw.visible=false
  const play=paw.visible&&!boating&&!ride&&!rest&&!trek.aboard
  meadow.animate(t,dt,p,{active:play,horse:trek.mode==='horse',night,reduced:still.matches,reset:initial})
  if(play||!paw.visible)return
  if(boating){
   deck(paw,sail,.508,-.46)
  }else if(ride){
   paw.position.set(-4.23,whale.dorsal(-4.23,.39),.39).multiplyScalar(whale.group.scale.x).applyQuaternion(whale.group.quaternion).add(whale.group.position)
   paw.quaternion.copy(whale.group.quaternion);paw.rotateY(PI/2)
  }else if(trek.aboard&&!rest){
   paw.position.set(-4.92,whale.dorsal(-4.92,.72),.72).multiplyScalar(whale.group.scale.x).applyQuaternion(whale.group.quaternion).add(whale.group.position)
   paw.quaternion.copy(whale.group.quaternion);paw.rotateY(PI/2)
  }else if(rest){
   paw.position.copy(hero.group.position);paw.position.x+=.56;paw.position.z-=.51
   paw.rotation.set(0,-2.13,0)
  }
  cat.step(t,0,dt,{seated:true,joy:0,reduced:still.matches})
 }
 function draw(dt){
  if(lost||defense.academy.loading)return
  if(w!==innerWidth||h!==innerHeight)setSize()
  now+=dt
  const canLook=active()&&!blurred&&!document.hidden&&!rest&&!ride&&!glass.active&&!api.inCourse()&&!above&&!intro
  if(!canLook)turning.bank.reset()
  const turned=canLook&&turning.step(p,inputs,dt,first,touches.size>0,
   still.matches?0:state.lookBank,first?.74:trek.air?1.28:1)
  if(submerged){
   if(active())reef.swim(dt,p,inputs,joy,!!state.found['cache/coral'],beyond(state),turned)
   reef.render(renderer,cam,p,now,still.matches,turning.bank)
   api.spatial?.(dt,{x:p.x,y:reef.eye.y-11,z:p.z,view:p.view,ground:-11,speed:reef.vel.length(),on:false,mode:'swim',zone:'sea',night,submerged:true,first:true})
   api.hud(p,null,projection,now,null)
   return
  }
  if(glass.active){
   night=mix(night,state.night?1:0,still.matches?1:1-exp(-dt*3.5))
   glass.draw(now,dt,night)
   return
  }
  let T=now
  night=mix(night,echo.active||state.night?1:0,initial?1:1-exp(-dt*2.27))
  const slowPan=ride&&still.matches?ride:T
  whaleCourse(whale.group,slowPan,ride)
  if(intro>0){
   const age=now-intro
   const portrait=cam.aspect<.83
   whale.group.scale.setScalar(portrait?1.14:1.74)
   whale.group.position.set(portrait?3.67-4.02*age:6.32-7.91*age,(portrait?24.1:22.4)+age*1.66,31.55-age*7.9)
   whale.group.rotation.set(.042*sin(.61*age),-.76,-.098,'YZX')
  }
  if(!rest&&!ride&&dt>0&&active())input(dt)
  whale.step(T,0,still.matches,night)
  const flying=sky.step(T,dt)
  town.group.visible=!flying&&!echo.active
  if(town.group.visible)town.step(whale.group,T,night,still.matches)
  quiet.step(T,rest,state.weather||'rain',night)
  const watch=api.watches?.(),ghost=watch?.shade
  const boating=!ghost&&p.boat&&!ride&&!rest
  sail.visible=boating
  const bob=still.matches?0:T
  sail.position.set(p.x,.03*sin(bob*3),p.z);sail.rotation.set(.029*sin(bob*2),p.yaw,.039*sin(bob*1.5))
  if(ride){
   hero.group.position.set(-3.78,whale.dorsal(-3.78)-.026,0).multiplyScalar(whale.group.scale.x).applyQuaternion(whale.group.quaternion).add(whale.group.position)
   hero.group.quaternion.copy(whale.group.quaternion)
   hero.group.rotateY(PI/2)
  }else if(rest){
   hero.group.position.copy(quiet.group.position);hero.group.position.y+=.096;hero.group.rotation.set(0,-2.48,0)
  }else if(trek.aboard){
   hero.group.position.set(p.x,p.y,p.z);hero.group.quaternion.copy(whale.group.quaternion);hero.group.rotateY(PI/2)
  }else if(boating){
   deck(hero.group,sail,-.115,0)
  }else{
   hero.group.position.set(p.x,p.y,p.z);hero.group.rotation.set(0,p.yaw,0)
  }
  hero.group.scale.setScalar(flying?.58:1)
  const activity=ride||rest?'':trek.pose||trek.mode,air=clamp((p.y-floor(p.x,p.z,p.y))*.9)
  const mounted=activity==='horse',sword=activity==='sword',flyingHero=activity==='wing'
  pony.coat(state.steed??0);pony.group.visible=mounted;blade.group.visible=sword
  if(mounted){
   pony.group.position.copy(hero.group.position);pony.group.rotation.y=p.yaw
   pony.step(T,dt,'horse',p.run,trek.turn,air,still.matches)
  }
  if(sword){
   hero.group.rotation.z=-trek.turn*.123
   blade.group.position.copy(hero.group.position);blade.group.position.y-=.037
   blade.group.quaternion.copy(hero.group.quaternion)
   blade.step(still.matches?0:T,p.run,state.modes.sword?.silk,!still.matches)
  }else blade.reset()
  spirit.step(activity,p,trek,T,dt,still.matches,hero.group)
  const motion=flightCue(p,trek,dt,still.matches)
  hero.step(T,trek.beast||p.boat||ride||rest||mounted||sword||flyingHero||trek.pose?0:p.run,trek.beast||ride||rest||mounted||sword?0:p.fly,dt,0,!!rest,{...clothes,activity,speed:p.run,turn:trek.turn,air,motion,boat:boating,riding:!!ride,reduced:still.matches})
  followCat(T,dt,boating,flying)
  if(!ghost){encounters(p,T);trail(T,p,api.bonus()+1,night,ride)}
  hero.change(state.color)
  const lying=activity==='lie'||activity==='side'
  for(let i=0;i<deckShades.length;i++){
   const m=deckShades[i]
   m.visible=trek.aboard&&!ride&&!rest&&(i===1||i===(lying?2:0))
   if(m.visible){m.position.copy(whale.group.position);m.quaternion.copy(whale.group.quaternion);m.scale.copy(whale.group.scale)}
  }
  shadow.visible=!ling.focus&&!ghost&&!p.boat&&!ride&&!rest&&!trek.aboard
  shadow.scale.set(mounted?1.3:1,mounted?2:lying?2.25:1,1)
  shadow.rotation.set(-PI/2,mounted||lying?p.yaw:0,0,'YXZ')
  let sy=floor(p.x,p.z,p.y)
  shadow.position.set(p.x,sy+.079,p.z);shadow.material.opacity=clamp(.72-(p.y-sy)*.17)
  if(!flying)camera(dt);initial=false
  buildings.arches[0].visible=!above
  buildings.engraving.tick(now,!!above,api.sfx,still.matches)
  if(boating)vessel.step(T,p.run,dt,still.matches,cam)
  soul.place(cam,ghost,T,still.matches)
  defense.before(cam,p,T,dt,watch)
  ling.draw(cam,p,trek,T,dt,still.matches,!!(watch?.panorama||watch?.altar||ghost||ride||rest||first||intro||above||defense.academy.focused))
  cam.updateMatrixWorld()
  hideNear.value.set(p.x,p.y+1.06,p.z).applyMatrix4(cam.matrixWorldInverse)
  if(ride||rest||intro||first)hideNear.value.z=1
  airMask.value=trek.air&&hideNear.value.z<0?1:0
  clearVillage(cam,hideNear.value,renderer,!!airMask.value)
  env.water.material.uniforms.rain.value=state.rain?1:0
  env.dome.material.uniforms.veil.value=state.found['album/light']?1:0
  palace.step(p,still.matches?0:T,night,!!(rest||ride||flying))
  gates.step(p,cam,still.matches?0:T,rest||ride||flying||intro||above)
  env.step(cam,ride?whale.group.position:rest?quiet.group.position:p,T,night)
  if(trek.air&&!ride&&!rest)scene.fog.density*=1-.42*smooth(clamp((p.y-25)/38))
  if(watch?.panorama)scene.fog.density=.00145
  else if(ghost)scene.fog.density=.0038
  if(env.sun.shadow.needsUpdate||!env.sun.shadow.map||T-quality>.21||T<1.1){
   renderer.shadowMap.needsUpdate=true;env.sun.shadow.needsUpdate=false;quality=T
  }
  const kiteBounds=kite(T,dt,p,cam,rest||ride||flying||intro,still.matches)
  stars(cam,T,night,rest,quietAngle)
  light.step(T,rest?quiet.group.position:p,night,cam)
  mountains.step(p,T,dt,night,still.matches)
  marvel(p,still.matches?0:T,first||ride||rest)
  onlineVisitors(api.peers?.()||[],p,T,dt,still.matches)
  tracks(T,p,trek.mode,night,!ride&&!rest&&state.quality!=='lite')
  const uniforms=ground.material.userData.surface
  uniforms.dusk.value=night;uniforms.clock.value=still.matches?0:T;uniforms.weather.value=state.rain?1:.24
  grove.step(p,T,night,still.matches)
  nature.step(T);bird(T);flurry(T,p,night,scale)
  things(T,state.found);guide(p,T)
  const zone=zoneAt(p.x,p.z)
  api.spatial?.(dt,{x:p.x,y:p.y,z:p.z,view:p.view,ground:sy,speed:hypot(p.vx,p.vz),on:p.on,mode:trek.mode||(p.boat?'boat':'walk'),zone:zone?.id||(p.boat?'sea':'campus'),night,rain:state.rain,submerged,first,inside:buildings.schoolBlockers.some(q=>dist(p,q)<q.r+2.2&&p.y<q.h)?.7:0})
  precipitation(cam,T,zone?.id,night,state.rain,still.matches||ride||rest)
  // Solid scenery and the whale may compress the chase camera. Keep
  // the sight line clear when a wing tip would cross the lens.
  const tight=hero.wingOpen>.001&&!first&&cam.position.distanceTo(look)<2.95
  hero.wingMount.visible=!tight
  equipment.trace(cam,dt,tight||first||still.matches||!flyingHero)
  // Reflected sight lines are different. A chase-camera cutout must
  // not punch a second hole through the gate in a wet stone reflection.
  const focusDepth=hideNear.value.z
  hideNear.value.z=1
  try{reflect.before(cam,T,state,night,p,ride||rest||intro)}
  finally{hideNear.value.z=focusDepth}
  const originalVisibility=hero.group.visible
  if(ling.focus||defense.academy.focused||watch?.altar&&cam.aspect>=1)hero.group.visible=false
  defense.render(scene,cam,state.modes.siege)
  hero.wingMount.visible=true
  hero.group.visible=originalVisibility
  soul.draw(cam,watch?.panorama)
  api.hud(p,lastSpot,projection,T,kiteBounds)
 }
 function free(){
  hero.attachWings(null)
  soul.dispose();defense.dispose();ling.dispose()
  turning.dispose();glass.switchMode(false);spirit.dispose?.();sky.dispose();ctrl.abort()
  meadow.dispose();disposeTree(scene);scene.traverse(a=>a.userData.extraMaps?.forEach(m=>m.dispose()))
  reef?.dispose();reflect.dispose();env.sun.shadow.dispose();renderer.dispose()
 }
 function visit(q){
  if(first)observe(false)
  stop();trek.reset()
  teleport(p,{...q,region:true})
  p.y=floor(p.x,p.z,q.y);p.boat=p.y<.18;p.zoom=q.zoom||4.82;p.pitch=q.pitch??-.19
  initial=true;save();api.sfx('good')
 }
 function restoreSolid(){
  if(!block.some(q=>inside(q,p.x,p.y,p.z,.38,1.85)))return
  stop()
  // Find an exit on the occupied floor before a wall becomes solid again.
  const high=atCourt(p)
  for(let r=.4;r<18;r+=.4)for(let i=0;i<32;i++){
   const x=p.x+sin(i*TAU/32)*r,z=p.z+cos(i*TAU/32)*r
   const y=trek.air?p.y:floor(x,z,p.y)
   if(high&&y<67||block.some(q=>inside(q,x,y,z,.54,2.8)))continue
   Object.assign(p,{x,y,z});save();return
  }
  go(high?'cloud':'plaza',true)
 }
 return {ling,defense,fieldKit:{turning,hero,blade,cat,home:scene,renderer},look:turning.api,restoreSolid,meadow:meadow.play,grove,sky,glass,trek,observe,frameSubject,visit,get diveEye(){return submerged?reef.eye:null},palace(id){if(submerged){stop();reef.visit(p,id)}},get first(){return first},get submerged(){return submerged},get depth(){return submerged?11-reef.eye.y:0},get trail(){return submerged?reef.trail:null},
  chime,descend(v){inputs.down=v},swim(v){inputs.swim=v},course(root,kind,api){pony.coat(state.steed??0);return runCourse(root,kind,{renderer,im,state,api,still,hero,pony,scene})},ring(pitch,reply){echo.ring(pitch,reply,now)},opening(){intro=now},refreshDial(){awake=signsRevealed(state);gates.reveal(awake);buildings.engraving.refresh()},listenDial(){if(awake)buildings.engraving.start(now)},overview(){go("plaza",true);above=now||.0001},get overhead(){return !!above},get sweeping(){return !!intro},draw,stop,go,fly,orbit,save,setSize,setIdle,p,projection,free,renderer,get near(){return lastSpot},block,
  equipWings,
  joy(x,y){if(x||y)above=0;intro=0;joy=[x,y]},
  boost(){
   above=0;intro=0;p.boost=state.found['cache/hollow']?4:2.65;api.sfx('wind')
   if(trek.air||trek.aboard)return
   const steering=hypot(...joy)>.01||['KeyW','KeyA','KeyS','KeyD'].some(k=>inputs[k])
   if(!steering&&!p.way.length)steer(p,{x:clamp(p.x-10*sin(p.view),bounds.west,bounds.east),z:clamp(p.z-10*cos(p.view),bounds.north,bounds.south)})
  },
  glide(on){inputs.glide=on},
  reset(){turning.pause();above=0;p.zoom=5.48;p.pitch=-.2;p.view=p.yaw;initial=true}
 }
}
