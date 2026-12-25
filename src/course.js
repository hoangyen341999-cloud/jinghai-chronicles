import * as T from 'three'
import {skyDome} from './land.js'
import {Batch,disposeTree} from './craft.js'
import {clamp,mix,TAU} from './atlas.js'
import {btn,round} from './mark.js'
import {height,courseLayout,createRide,snowZones,snowZone} from './course-route.js'
import {landscape,highSky} from './course-land.js'
import {effects} from './course-effects.js'
import {cleanCourseGhosts,createGhost,paperBird} from './course-ghost.js'

export {courseLayout}
const {sin,cos,exp,atan2,abs,min,max,PI}=Math
const levels=['初游','逐风','凌云']
const cameras=['追随','贴雪','第一人称']
const speed=v=>Math.round(v*3.6)
const flow=(x,y,rate,dt)=>mix(x,y,1-exp(-rate*dt))
function contact(scene){
 const stamp=document.createElement('canvas')
 stamp.width=stamp.height=128
 const pen=stamp.getContext('2d'),gradient=pen.createRadialGradient(64,64,0,64,64,64)
 gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.48,'#ffffffcc');gradient.addColorStop(1,'#ffffff00')
 pen.fillStyle=gradient;pen.fillRect(0,0,128,128)
 const shadow=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(stamp),color:0x183456,transparent:true,opacity:.39,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.scale.set(1.16,1.76,1);scene.add(shadow)
 return shadow
}
function mallet(scene){
 const b=new Batch()
 b.rod([0,0,0],[0,-1.7,0],.031,.049,0x87452d)
 for(let i=0;i<8;i++)b.pole(0,-.041*i,0,.021,.039,i%2?0xfddb85:0x1b5346)
 b.rod([-.178,-1.69,0],[.178,-1.69,0],.075,.092,0xf4bb57)
 for(let s of [-1,1])b.rod([s*.112,-1.69,0],[s*.14,-1.69,0],.096,.098,0xad4025)
 const club=b.mesh(),wrist=new T.Vector3()
 scene.add(club)
 return (hero,side,stroke)=>{
  const hand=hero.limbs[side===1?1:0].wrist
  hand.localToWorld(wrist.set(0,-.044,-.004));club.position.copy(wrist)
  club.rotation.set(stroke,0,side*.436,'ZXY')
 }
}

export function runCourse(root,kind,{renderer,im,state,api,still,hero,pony,scene:home}){
 const ski=kind==='ski',title=ski?'云岫滑雪':'长安击鞠'
 const place=ski?'霁云雪山':'丹枫马岛',act=ski?'起跳':'挥杖'
 const sc=new T.Scene(),dome=skyDome(im),cam=new T.PerspectiveCamera(54,1,.14,1060)
 highSky(dome,ski)
 sc.fog=new T.FogExp2(ski?0xcfe9ff:0xffeccb,ski?.0081:.0088)
 const sun=new T.DirectionalLight(ski?0xfff4e5:0xffe2b2,ski?2.14:2.34)
 const sky=new T.HemisphereLight(ski?0xd8edff:0xe3f6ff,ski?0x9fa4ca:0xb4997c,ski?1.82:1.68)
 sc.add(dome,sun,sun.target,sky)
 const shadow=contact(sc)
 const updateClub=ski?null:mallet(sc)
 const models=new T.Group()
 sc.add(models);models.add(hero.group,pony.group)
 hero.group.visible=pony.group.visible=true
 hero.group.scale.setScalar(1);hero.group.position.set(0,0,0);hero.group.rotation.set(0,0,0)
 pony.group.position.set(0,0,0);pony.group.rotation.set(0,0,0)
 sun.castShadow=renderer.shadowMap.enabled
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-17,right:17,top:18,bottom:-18,near:1,far:125})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00028;sun.shadow.normalBias=.041;sun.shadow.radius=1.76
 const records=state.modes.courses??={},ctrl=new AbortController(),held=new Map()
 const book=state.modes.courseGhosts=cleanCourseGhosts(state.modes.courseGhosts)
 const on=(el,k,fn)=>el.addEventListener(k,fn,{signal:ctrl.signal})
 root.className='Alpine '+(ski?'snowfield':'shoreline')
 let level=0,free=false,phase='',stage,land,track,p,stepEffects,t=0,keyboard={},oldSize=''
 let turn=0,bank=0,pitch=0,view=0,fly=0,drag=null,hud=null,gained=0
 let cue='',note='',oldX=0,pace,bird,split=-1
 let camera=0,lap=1,flyNote=0,zoneIndex=-1,camBase=0,tour=null
 const routeName=()=>track.long?(free?'巡山':'竞速'):free?(ski?'自在':'自由漫骑'):levels[level]
 const recordKey=()=>track.long?pace.key:free?kind+'Free':kind
 const controls=()=>`<div class="slopeKeys">${round('race/left','back','向左')}${round('race/right','arrow','向右')}</div><div class="slopeBrake">${btn('race/brake',ski?'刹车':'收缰','pause')}${btn('race/fast',ski?'压低':'加速','wind')}${btn('race/fire',act,ski?'jump':'wood','solid',ski?'按住蓄力，松开起跳':'挥杖')}</div>`
 function chasing(){return !!(pace.record?.enabled&&pace.best)}
 function gap(){
  const delta=pace.delta
  return abs(delta)<.05?'并肩':(delta<0?'快 ':'慢 ')+abs(delta).toFixed(1)+' 秒'
 }
 function showSplit(){
  const badge=hud.ghost
  if(!badge)return
  badge.hidden=!chasing()
  if(!badge.hidden&&pace.lap!==split){
   split=pace.lap
   badge.innerHTML=split?'<small>第 '+split+(free?' 环':' 门')+'</small>'+gap():'<small>追影</small>等首'+(free?'环':'门')
  }
 }
 function toggle(){
  if(!pace.record)return
  if(pace.record.enabled)delete pace.record.enabled
  else pace.record.enabled=true
  if(phase==='race'){split=-1;showSplit()}
  else{
   panel()
   root.querySelector('[data-a="race/ghost"]')?.focus({preventScroll:true})
  }
  api.save()
 }
 function panel(){
  tour=null
  root.classList.remove('inSnow','clearView','snowPhoto')
  const result=phase==='finish',paused=phase==='pause'
  const route=routeName()
  const record=records[recordKey()]
  const best=Number.isInteger(record?.score)&&record.level===level?record.score:0
  const places=ski?'雪山幻境':'秋林骑场'
  let tip=free?'穿环、转弯或击球得分。踏过海边的金色箭纹，马儿会加速。':'穿过双旗，接近橙球时挥杖。马球杖会自动换手。'+(level?'分岔时选窄金门，多得 128 分。':'')
  const touch=matchMedia('(pointer:coarse)').matches
  if(ski)tip=track.long?(free?'沿七段雪岭滑到灯港。六次岔路任选，左右交替压刃可连分。':'连过山谷与冰峡。左穿金门，右借风加速。过六成旗门即可过关。'):free?'绕弯、穿环、腾跃都能得分。冲过金箭纹可借坡飞起。':'穿过双旗，遇蓝坎起跳。'+(level?'选窄金门多得 128 分。':'过六成旗门即可过关。')
  const keys=ski?(touch?'拖动转向 · 压低加速 · 按住蓄力，松开跳':'← → 转向　W 压低　S 刹车　空格蓄力，松开跳')
   :touch?'拖动转向 · 按住加速或收缰 · 点按'+act:'← → 转向 · S 减速 · W 加速 · 空格'+act
  const stats='过'+(free?'环':'门')+' '+p.hits+' / '+track.n+'　'+(ski?'腾跃 '+p.jumps:'击球 '+p.bonus)+' 次　'+speed(p.topSpeed)+' km/h'
  const message=free?(track.long?'第 '+lap+' 程 · 刻滑 '+p.carves+' 次 · 再滑一程换一片天光':'记录已保存 · 尝试另一条路线'):p.hits>=Math.ceil(track.n*.6)?'已记入六艺谱 · 御'+(gained?' +'+gained:''):'过门六成即可完成挑战。进弯前试试减速。'
  const moves=touch?'空中左右回旋，压低前翻，刹车后翻，松开稳落':'空中左右回旋，W 前翻，S 后翻，松开稳落'
  const hint=still.matches?'只比较每段耗时':'纸鸢重走最高分路线，过门对时'
  const toggleText=pace.record?.enabled?'追影已开':'追逐最佳'
  const echo=pace.record?btn('race/ghost',toggleText,'','slopeGhost',toggleText+'。'+hint,'aria-pressed="'+!!pace.record.enabled+'"'):''
  const lead=pace.record?(result&&pace.improved?'新纪录 ':'本线 ')+pace.record.score+' 分':best?'最高 '+best+' 分':places
  const verdict=chasing()&&result?'与上次相比 '+gap()+' · '+(p.points===pace.best.score?'同分':(p.points>pace.best.score?'多 ':'少 ')+abs(p.points-pace.best.score)+' 分'):null
  const options=levels.map((v,i)=>btn('race/l'+i,v,'',!free&&level===i?'solid':'pearl')).join('')+btn('race/free','自在','',free&&!track.long?'solid':'pearl')
  const choice=(id,name,dist,icon,chosen)=>btn('race/'+id,name+'<b>'+dist+'</b>',icon,chosen?'solid':'pearl',name+' '+dist,'aria-pressed="'+chosen+'"')
  const styles=ski?`<div class="snowLines">${choice('roam','巡山','3.2 km','ski',!!track.long&&free)}${choice('distance','竞速','1.8 km','flag',!!track.long&&!free)}</div>`:''
  const report=ski?`回旋翻腾 ${p.tricks} 次 · 稳落 ${p.clean} 次 · 用时 ${p.elapsed.toFixed(1)} 秒`:'最长连过 '+p.best+' 门 · 用时 '+p.elapsed.toFixed(1)+' 秒'
  const label=paused?'继续':result?(free&&track.long?'再滑一程':'再来一趟'):'出发'
  const summary=result?report:paused?route+' · '+Math.round(p.z)+' m':ski?moves:'取意唐章怀太子墓《马球图》 · 玩法为改编'
  root.innerHTML=`<section class="slopeMenu${ski?' snowMenu':''}">
   <small>御　/　${place}　·　${lead}${echo}</small>
   <h2>${paused?(ski?'雪岭小憩':'歇马停云'):result?p.points+' 分':title}</h2>
   ${paused?'':styles+'<div class="slopeLevels">'+options+'</div>'}
   <p class="slopeTip">${paused||result?stats:tip}</p>
   <p class="slopeHelp">${result?message:keys}${paused&&ski&&!touch?'<br>C 换机位　H 隐藏界面　P 继续':''}</p>
   <div class="snowLaunch">${btn('race/exit','返回','back')}${paused&&ski?btn('race/look','观景','camera'):''}${btn('race/start',label+(ski&&!paused&&!result?' · '+track.length+' m':''),'play','solid')}</div>
   <small>${verdict||(!result&&pace.record?.enabled?hint:paused&&ski?moves:summary)}</small></section>`
 }
 function clear(){keyboard={};held.clear();drag=null;p?.cancel()}
 function reset(nextLap=1){
  if(stage){land.cleanup();sc.remove(stage);disposeTree(stage)}
  track=courseLayout(kind,level,free);track.lap=lap=nextLap
  stage=new T.Group();sc.add(stage)
  land=landscape(stage,track,im,{renderer,scene:sc,dome,sun,sky,cam,state});stepEffects=effects(stage,track)
  phase='menu';p=createRide(track,api.sfx)
  pace=createGhost(track,book);bird=null
  turn=bank=pitch=view=fly=oldX=gained=0
  clear();panel()
 }
 function start(){
  if(phase==='finish')reset(track.long&&free?lap+1:1)
  phase='race';clear()
  if(ski){
   tour=null;root.classList.remove('snowPhoto','clearView');root.classList.add('inSnow')
  }
  const milestones=ski?snowZones.slice(1).filter(z=>z.start<track.length).map(z=>'<em style="left:'+100*z.start/track.length+'%"></em>').join(''):''
  const leave=round('race/exit','back','返回'),stop=round('race/pause','pause','暂停（P）')
  root.innerHTML=`<section class="slopeTop">${ski?'':leave}<div>${ski?'<span class="snowZone"></span>':''}<b></b><i><u></u>${milestones}</i></div>${ski?'':stop}</section>
   ${ski?'<nav class="snowActions">'+leave+round('race/camera','camera','换机位（C）')+stop+'</nav>':''}
   <div class="slopeNext"></div><div class="slopeMark"></div>
   <div class="slopeSpeed"><strong></strong> km/h <span></span></div>
   <div class="slopeBonus"></div>${pace.best?btn('race/ghost','追影','','slopeSplit','关闭追影，按 G 也可开关'):''}${controls()}`
  const el=s=>root.querySelector(s)
  hud={score:el('.slopeTop b'),bar:el('.slopeTop u'),cue:el('.slopeNext'),speed:el('.slopeSpeed strong'),floor:el('.slopeSpeed span'),bonus:el('.slopeBonus'),mark:el('.slopeMark')}
  hud.ghost=el('.slopeSplit');split=-1
  hud.zone=el('.snowZone');hud.jump=el('[data-a="race/fire"]')
  cue=note='';zoneIndex=-1;flyNote=0
  api.sfx('wind')
  feedback()
 }
 let freshShadow=false
 function overlook(){
  if(phase!=='pause'||!ski)return
  tour={yaw:0,pitch:.27,distance:4.66}
  freshShadow=true
  root.classList.add('snowPhoto')
  root.innerHTML=`<nav class="snowActions">${round('race/back','back','返回暂停菜单')}${round('race/near','plus','拉近')}${round('race/far','minus','拉远')}${round('race/start','play','继续滑行')}</nav><p class="snowLens">拖动环顾四周</p>`
 }
 function magnify(amount){
  if(!tour)return
  tour.distance=clamp(tour.distance+amount,2.45,12)
  root.querySelector('.snowLens')?.remove()
 }
 function pause(){
  freshShadow=true
  if(phase==='race'){phase='pause';clear();api.spatial?.(0,null);panel()}
 }
 function finish(){
  phase='finish';clear();api.spatial?.(0,null)
  pace.finish(p)
  const {points,hits,bonus}=p
  const key=recordKey()
  if(!records[key]||points>records[key].score)records[key]={score:points,hits,bonus,level}
  if(!free&&hits>=Math.ceil(track.n*.6)){
   const award=api.complete({key:kind+level,title:title+' · '+routeName(),desc:'越过 '+hits+' 道旗门，'+points+' 分。',difficulty:level+1,stars:hits===track.n&&bonus?3:hits>=track.n*.8?2:1,score:points,won:true})
   gained=award?.xp||0
  }
  api.save();api.sfx('good');panel()
 }
 function feedback(){
  showSplit()
  const hint=flyNote>0?cameras[camera]+'视角':p.hint()
  if(ski){
   const zone=snowZone(p.z)
   if(zone.start!==zoneIndex){
    zoneIndex=zone.start
    const prefix=lap>1?'第 '+lap+' 程':'巡山'
    hud.zone.innerHTML='<small>'+ (track.long&&free?prefix:routeName())+'　/　'+(snowZones.indexOf(zone)+1).toString().padStart(2,'0')+'</small>'+zone.name
   }
   hud.jump.style.setProperty('--charge',Math.round(100*p.charge)+'%')
  }
  const signal=hint===act+'！'
  if(cue!==hint){
   cue=hint;hud.cue.textContent=hint
   hud.cue.classList.toggle('signal',signal)
  }
  const q=p.next()
  const offset=q?.x-p.x
  const marker=!(track.long&&free)&&q&&abs(offset)>q.width&&abs(offset)>(q.d-p.z)*(innerWidth<innerHeight?.238:.61)
  hud.mark.textContent=marker?offset>0?'›':'‹':''
  hud.mark.className='slopeMark '+(offset>0?'east':'west')
  hud.score.textContent=(free?Math.round(track.length-p.z)+' m':p.hits+' / '+track.n+' 门')+'　'+p.points+' 分'
  hud.bar.style.width=100*p.z/track.length+'%'
  hud.speed.textContent=speed(p.v)
  hud.floor.textContent=p.h>.075?'腾空':p.braking>.6?'刹车':p.rush>.1?'疾驰':p.low>.54?'压低':p.floor
  const secondary=p.hold>0&&p.note!==hint?p.note:''
  if(secondary!==note){hud.bonus.textContent=secondary;note=secondary}
 }
 const pressed=key=>Array.from(held.values()).includes(key)
 const fire=()=>{if(phase==='race')p.fire()}
 function nextCamera(){
  if(!ski||phase!=='race')return
  camera=(camera+1)%cameras.length
  flyNote=.89
 }
 function down(){if(ski)p.windUp();else fire()}
 on(root,'click',e=>{
  const id=e.target.closest('button')?.dataset.a?.split('/')[1]
  if(!id)return
  if(id==='exit')api.exit()
  else if(id==='ghost')toggle()
  else if(id==='start')start()
  else if(id==='pause')pause()
  else if(id==='camera')nextCamera()
  else if(id==='look')overlook()
  else if(id==='back'&&tour){drag=null;panel()}
  else if(id==='near'||id==='far')magnify(id==='near'?-1.25:1.25)
  else if(ski&&(id==='roam'||id==='distance')){free=id==='roam';level=3;reset()}
  else if(id==='fire'&&!e.detail)fire()
  else if(id==='free'){free=true;level=0;reset()}
  else if(/^l[012]$/.test(id)){level=Number(id[1]);free=false;reset()}
 })
 on(root,'wheel',e=>{if(tour){e.preventDefault();magnify(Math.sign(e.deltaY)*.51)}})
 on(root,'pointerdown',e=>{
  const button=e.target.closest('button')
  if(tour&&!button&&!drag){
   root.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY}
   root.querySelector('.snowLens')?.remove()
  }
  if(phase!=='race')return
  const key=button?.dataset.a?.split('/')[1]
  if(!key&&!drag){
   root.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,origin:e.clientX,axis:0}
  }
  if(!['left','right','brake','fast','fire'].includes(key))return
  button.setPointerCapture(e.pointerId)
  held.set(e.pointerId,key)
  if(key==='fire')down()
 })
 on(root,'pointermove',e=>{
  if(e.pointerId!==drag?.id)return
  if(tour){
   tour.yaw+=(drag.x-e.clientX)*TAU/innerWidth
   tour.pitch=clamp(tour.pitch+(e.clientY-drag.y)*2.47/innerHeight,-.37,1.28)
   drag.x=e.clientX;drag.y=e.clientY
   return
  }
  const range=clamp(innerWidth*.145,45,123)
  drag.axis=clamp((e.clientX-drag.origin)/range,-1,1)
  drag.origin=clamp(drag.origin,e.clientX-range,e.clientX+range)
 })
 for(let k of ['pointerup','pointercancel','lostpointercapture'])on(root,k,e=>{
  if(e.pointerId===drag?.id)drag=null
  const was=held.get(e.pointerId)
  held.delete(e.pointerId)
  if(was==='fire'&&ski&&!pressed('fire')&&!keyboard.Space){
   if(k==='pointerup')p.release()
   else p.cancel()
  }
 })
 on(window,'keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()
  keyboard[e.code]=true
  if(e.repeat)return
  if(e.code==='Space'){if(phase==='race')down();else start()}
  if(e.code==='KeyC')nextCamera()
  if(e.code==='KeyH'&&(phase==='race'||tour)&&ski)root.classList.toggle('clearView')
  if(e.code==='KeyG')toggle()
  if(e.code==='KeyP'){if(phase==='race')pause();else if(phase==='pause')start()}
 })
 on(window,'keyup',e=>{
  keyboard[e.code]=false
  if(phase==='race'&&e.code==='Space'&&ski&&!pressed('fire'))p.release()
 })
 on(window,'blur',pause);on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 reset()
 function sample(rider){pace.sample(rider);stepEffects.stepTrail?.(rider)}
 function simulate(dt){
  flyNote=max(0,flyNote-dt)
  const steer=Number(!!(keyboard.KeyD||keyboard.ArrowRight||pressed('right')))-Number(!!(keyboard.KeyA||keyboard.ArrowLeft||pressed('left')))
  const brake=keyboard.KeyS||keyboard.ArrowDown||pressed('brake')
  const fast=keyboard.KeyW||keyboard.ArrowUp||keyboard.ShiftLeft||pressed('fast')
  p.step(dt,steer||drag?.axis||0,brake,fast,sample)
  if(p.finished)finish()
  else feedback()
 }


 function tick(dt){
  const frozen=phase==='pause',reduced=still.matches
  if(frozen)dt=0
  t+=dt
  if(phase==='race')simulate(dt)
  const {x,z,h,v,action,side}=p
  const y=height(x,z,ski),ax=atan2(height(x,z+.61,ski)-height(x,z-.61,ski),1.22)
  const az=atan2(height(x+.53,z,ski)-height(x-.53,z,ski),1.06)
  const courseView=phase==='race'||frozen
  const air=clamp(h),speed=clamp(v/(ski?24:17))*(ski?1-.23*air:1)
  turn=flow(turn,p.turn,12,dt)
  view=flow(view,speed,3,dt)
  fly=flow(fly,h,6,dt)
  bank=flow(bank,az,9,dt)
  const forward=atan2(p.vx,max(8,v))
  const yaw=-forward*(ski?.92:.65)
  const spin=reduced?0:TAU*p.spin
  const slope=ax*(1-.68*air)
  const first=ski&&courseView&&!tour&&camera===2,close=ski&&courseView&&!tour&&camera===1
  const flip=reduced?0:TAU*p.flip
  // Pivot a flip at the hips so the skis sweep over the rider's head.
  const pivot=.68*air
  models.position.set(x,y+h+.03+pivot*(1-cos(flip)),-z-pivot*sin(flip))
  models.rotation.set(slope+air*.124+flip,yaw+spin,az*(1-.69*air)-(ski?turn*(.225+.097*p.braking):turn*.028),'ZXY')
  models.visible=!first
  shadow.visible=!first
  if(ski&&!courseView)models.rotation.y=-3.02
  const stroke=action?.98*sin(action*8-1):-.49
  const pose={...state.attire,activity:kind,skiPose:ski?p:undefined,clubSide:ski?0:side,stroke,turn,speed,air,reduced}
  hero.change(state.color)
  hero.step(t,0,0,dt,0,false,pose)
  pony.step(t,dt,kind,speed,turn,air,reduced,ski?0:side,pose.skiPose)
  shadow.position.set(x,y+.051,-z)
  shadow.rotation.set(-PI/2+ax,0,az,'ZXY')
  shadow.material.opacity=.36-.306*air
  updateClub?.(hero,side,stroke)
  const aspect=innerWidth/innerHeight,vertical=aspect<.94
  const dim=innerWidth+'x'+innerHeight
  let projection=false
  if(dim!==oldSize){
   oldSize=dim;cam.aspect=aspect
   renderer.setSize(innerWidth,innerHeight,false);projection=true
  }
  const fov=tour?(vertical?58:48):courseView?(first?73:vertical?66:close?59:51)+(reduced?0:(ski?8:5)*view+3*p.boost+3*min(1,p.rush)):vertical?67:52
  if(abs(fov-cam.fov)>.04){cam.fov=fov;projection=true}
  if(projection)cam.updateProjectionMatrix()
  if(!courseView&&vertical)cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*.167,innerWidth,innerHeight)
  else if(!courseView&&ski&&aspect>1.02)cam.setViewOffset(innerWidth,innerHeight,innerWidth*.112,0,innerWidth,innerHeight)
  else if(cam.view?.enabled)cam.clearViewOffset()
  if(tour){
   const radius=tour.distance*cos(tour.pitch)
   const u=x+radius*sin(tour.yaw),d=z-radius*cos(tour.yaw),focus=y+h+.84
   const lift=max(focus+tour.distance*sin(tour.pitch),height(u,d,true)+.55)
   cam.position.set(u,lift,-d)
   cam.lookAt(x,focus,-z)
  }else if(!courseView){
   const a=(ski?.23:2.24)+(reduced?0:.19*sin(.4*t)),radius=vertical?5.65:5.05
   cam.position.set(x-radius*sin(a),y+(ski?1.42:1.79),-z+radius*cos(a))
   cam.lookAt(x+(aspect>=1.14?(ski?.61:1.42):0),y+(ski?.84:1.26),-z+(aspect>=1.14?(ski?1.03:1.14):0))
   oldX=x;pitch=ski?.21:.157;camBase=y
  }else{
   const distance=first?-.31:close?(vertical?4.4:3.37)+.13*fly
    :(vertical?(ski?6.12:7.45):ski?4.66:6.57)+.185*fly
   const target=ski?atan2(y-height(x,z+19,true),19):0
   pitch=flow(pitch,ski?(first?.051:close?-.029:.03)+clamp(target,.04,.48)*.68:.172,4.6,dt)
   oldX=flow(oldX,x,ski?7.3:9.3,dt)
   const factor=reduced?0:1
   const offset=first?.039:close?-.66:ski?-.78:-.46
   const camX=first?x+.095*turn:mix(x,oldX,.56)+offset*turn*factor
   camBase=flow(camBase,y,11,dt)
   const camGround=ski?mix(y,clamp(camBase,y-.59,y+.6),.54):y
   const rise=first?1.44-.26*p.low:close?1.46: ski?2.45:3.32
   const camY=camGround+rise+.54*fly+.28*h+.34*Number(vertical)+.074*p.landing*factor
   const clear=ski?height(camX,z-distance,true)+.59:camY
   cam.position.set(camX,max(clear,camY),-z+distance)
   const lead=first?3.25:vertical?.79:ski?.92:1.26
   cam.lookAt(x+turn*factor*lead,camY-pitch*10+.21*air,-z+distance-10)
   cam.rotateZ(factor*(turn*(ski?(first?-.128:-.105):-.019)+bank*.12))
  }
  const frozenTime=reduced?0:t
  stepEffects.step(dt,frozenTime,p,reduced)
  const trace=courseView&&chasing()&&!reduced
  if(trace&&!bird)bird=paperBird(stage,pace,track)
  if(bird)bird.group.visible=trace
  if(trace)bird.draw(p)
  if(phase==='race')api.spatial?.(dt,{zone:kind,mode:kind,x,y:y+h,z:-z,ground:y,speed:v,view:yaw,on:h<.03,
   edge:ski&&h<.03?Math.sign(p.turn)*clamp(p.edge):0,braking:p.braking})
  const targetZ=courseView?z+6:z
  sun.target.position.set(x,height(x,targetZ,ski),-targetZ)
  sun.position.copy(sun.target.position).add(light)
  land.step(frozenTime,p)
  if(sun.castShadow&&(!frozen||freshShadow))renderer.shadowMap.needsUpdate=true
  freshShadow=false
  dome.position.copy(cam.position);dome.material.uniforms.time.value=frozenTime
  land.reflect?.(cam,t,state)
  renderer.render(sc,cam)
 }
 const light=new T.Vector3(-43,46,-26)
 tick.stop=()=>{
  ctrl.abort();clear();api.spatial?.(0,null);land.cleanup()
  home.add(hero.group,pony.group)
  hero.group.position.set(0,0,0);hero.group.rotation.set(0,0,0);pony.group.visible=false
  root.className='';root.replaceChildren()
  sun.shadow.dispose();disposeTree(sc);dome.userData.extraMaps.forEach(m=>m.dispose())
  renderer.shadowMap.needsUpdate=true
 }
 tick.status=()=>({phase,panorama:!!tour,cam:camera,lap,...p.status(),chase:chasing(),paper:!!bird?.group.visible,split:pace.lap,splitSeconds:pace.delta})
 return tick
}
