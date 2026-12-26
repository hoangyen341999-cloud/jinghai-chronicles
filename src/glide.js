import {celebrate} from './reward.js'
import * as T from 'three'
import {clamp,random,TAU,mix,dateKey} from './atlas.js'
import {Batch,disposeTree,gold,cream,ink} from './craft.js'
import {btn,icon,round,esc} from './mark.js'
import {found} from './memory.js'
import {blank} from './muse-score.js'
const {sin,cos,PI,hypot,floor,abs,min,max,exp}=Math
const v3=(...p)=>new T.Vector3(...p)
const up=v3(0,1,0)
const route=[
 {title:'绕山入海',note:'沿山盘旋，先学会左右转向。',speed:8.3,len:16,r:3.86,knots:[[0,24,74],[-44,30,50],[-62,32,1],[-41,36,-42],[3,44,-62],[52,28,-37],[63,20,15],[36,26,56]]},
 {title:'云涛起伏',note:'穿越云门。上下也要照顾到。',speed:11,len:24,r:3.14,knots:[[-1,27,82],[33,23,53],[44,30,4],[31,38,-43],[-17,43,-75],[-44,30,-39],[-29,26,-2],[20,28,17],[47,25,45],[20,29,84],[-35,23,68],[-46,30,35],[-17,31,29]]},
 {title:'长风追月',note:'紧凑弯道，预判漂移的金环。',speed:13.4,len:32,r:2.6,knots:[[20,32,85],[-39,27,66],[-62,28,13],[-39,29,-20],[3,41,-14],[39,28,9],[48,25,50],[11,21,56],[-11,33,18],[-1,34,-42],[45,39,-71],[90,36,-44],[71,31,10],[56,31,66]]},
 {title:'今日风谱',note:'每日一条新航线，同一天可以重试。',speed:12.2,len:24,r:2.88}
]
export function plan(index,day=dateKey()){
 const seed=index===3?day:4861+index*231
 const rnd=random(seed)
 const spec=route[index],base=index===3?route[floor(3*rnd())]:spec
 const knots=base.knots.map(([x,y,z])=>v3(x,y+(index===3?6*rnd():0),z))
 if(index===3&&rnd()<.5)knots.reverse()
 let path=new T.CatmullRomCurve3(knots,true,'centripetal')
 path.arcLengthDivisions=1056
 const distance=path.getLength(),spacing=distance/(spec.len+1)
 const key=index===3?'day-'+day:'tour-'+index
 const notes=[0,2,3,5,4,3,2,0,2,3,5,6,4,3,2,0]
 const rings=Array.from({length:spec.len},(_,i)=>{
  let u=(i+1)/(spec.len+1),dir=path.getTangentAt(u)
  let side=v3().crossVectors(dir,up).normalize()
  let x=i===0?0:index===0?4.65*sin(i*1.32):Math.round((rnd()-.5)*10.6)
  let y=i===0?0:index===0?i<6?0:2.4*sin(i):Math.round((rnd()-.5)*7.2)
  return {u,x,y,d:u*distance,dir,side,base:path.getPointAt(u),phase:rnd()*TAU,amp:index>=2&&i>1?1.57:0,
   pitch:notes[(i+index*3)%16],radius:spec.r,state:0}
 })
 return {...spec,path,key,index,distance,spacing,rings,x:0,y:0,vx:0,vy:0,roll:0,passed:0,hits:0,perfect:0,chain:0,best:0,time:0,d:0,notes:[],points:0,done:false}
}
const center=(a,time)=>({x:a.x+a.amp*sin(a.phase+2.1*time),y:a.y+a.amp*.62*cos(a.phase+1.6*time)})
export function drift(g,dt,control={}){
 if(g.done)return
 dt=clamp(dt,0,.11)
 let vx,vy
 if(control.touch){
  vx=clamp((control.touch.x-g.x)*.96,-1,1)
  vy=clamp((control.touch.y-g.y)*.96,-1,1)
 }else {vx=control.x||0;vy=control.y||0}
 const wind=control.slow?.57:1
 let response=1-exp(-dt*(g.index===0&&!control.touch?18:13.5))
 g.vx=mix(g.vx,vx*(g.index===0?7.9:12),response)
 g.vy=mix(g.vy,vy*(g.index===0?6.4:9.5),response)
 g.x=clamp(g.x+g.vx*dt,-7.3,7.3);g.y=clamp(g.y+g.vy*dt,-5.28,5.28)
 g.roll=mix(g.roll,g.vx*.033,1-exp(-dt*4.7))
 g.time+=dt*wind;g.d=min(g.distance,g.time*g.speed)
 let a=g.rings[g.passed]
 if(a&&a.d<=g.d){
  let h=center(a,g.time)
  let delta=hypot(g.x-h.x,g.y-h.y)
  const perfect=delta<.41*a.radius,hit=delta<=a.radius
  a.state=perfect?2:hit?1:-1
  a.stamp=g.time;a.delta=delta
  g.chain=hit?g.chain+1:0;g.best=max(g.best,g.chain)
  g.points+=hit?(perfect?120:75)+min(10,g.chain)*5:0
  g.perfect+=Number(perfect);g.hits+=Number(hit);g.passed++
  const code=hit?(1<<a.pitch)|(perfect?(1<<((a.pitch+3)%7)):0):0
  g.notes.push(code,0)
  return a
 }
 if(g.d>=g.distance)g.done=true
}
function gateMesh(main){
 const g=new T.Group(),b=new Batch()
 let k=main?0xffd783:0x8de7df
 for(let j=0;j<24;j++){
  const cart=(a,r,z)=>[cos(a)*r,sin(a)*r,z]
  const a=TAU*j/24,d=TAU/24
  b.rod(cart(a,1,0),cart(a+d,1,0),.019,.019,k,5,false)
  b.rod(cart(a,1.09,0),cart(a+d,1.09,0),.007,.007,cream,4,false)
  if(j%3===0){
   let h=j%6===0?.225:.085
   b.tile(cart(a,1.02,0),cart(a-.066,1.09,0),cart(a,1.1+h,0),cart(a+.066,1.09,0),k)
   b.ball(...cart(a,1.015,0),.052,.052,.052,cream,7,4)
  }
 }
 let ring=b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.96}),false,false)
 g.add(ring)
 let disk=new T.Mesh(new T.RingGeometry(.15,1,48),new T.MeshBasicMaterial({color:k,transparent:true,opacity:main?.16:.073,depthWrite:false,side:T.DoubleSide}))
 g.add(disk)
 return g
}
export function skyGame(scene,cam,whale,state,api){
 const root=new T.Group()
 const hoops=Array.from({length:4},(_,i)=>gateMesh(i===0));root.add(...hoops)
 const glitter=new T.BufferGeometry(),specks=new Float32Array(3*70)
 glitter.setAttribute('position',new T.BufferAttribute(specks,3))
 const sparks=new T.Points(glitter,new T.PointsMaterial({color:0xffdf84,transparent:true,opacity:.95,size:.31,map:api.halo,blending:T.AdditiveBlending,depthWrite:false}))
 sparks.frustumCulled=false;root.add(sparks)
 const path=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xfff3ce,transparent:true,opacity:.68,dashSize:.61,gapSize:.55}))
 path.frustumCulled=false;root.add(path)
 scene.add(root);root.visible=false
 let g=null,pane,phase='',buttons={},touch,activePointer,seal=''
 const keys={ArrowRight:'right',KeyD:'right',ArrowLeft:'left',KeyA:'left',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'slow'}
 const input=new AbortController()
 function listen(o,id,f){o.addEventListener(id,f,{signal:input.signal})}
 const tracking=(e)=>{
  const box=pane.getBoundingClientRect(),w=box.width,h=box.height
  touch={x:clamp((e.clientX-w*.5)/(min(w*.39,h*.57))*7.3,-7.3,7.3),y:clamp((h*.52-e.clientY)/(h*.33)*5.2,-5.2,5.2)}
 }
 listen(window,'keydown',e=>{
  if(!phase||e.repeat)return
  if(e.code==='Escape'){
   e.preventDefault();e.stopImmediatePropagation()
   if(phase==='sail')pause()
   else if(phase==='paused')fly()
   else api.return()
  }
  let k=keys[e.code]
  if(k&&phase==='sail'){
   e.preventDefault();buttons[k]=true
   if(k!=='slow')touch=null
  }
 })
 listen(window,'keyup',e=>{delete buttons[keys[e.code]]})
 listen(window,'blur',()=>{if(phase==='sail')pause()})
 listen(document,'visibilitychange',()=>{if(document.hidden&&phase==='sail')pause()})
 function show(div){
  pane=div
  root.visible=true
  pane.className='skyMode'
  pane.onclick=e=>{
   const k=e.target.closest('[data-sky]')?.dataset.sky
   if(!k)return
   if(k==='back')api.return()
   if(k==='list')menu()
   if(k==='pause')pause()
   if(k==='fly')fly()
   if(k==='replay')start(g.index)
   if(k==='save')remember()
   if(k==='song')api.play({name:g.title,beat:84,notes:g.notes})
   if(k==='dusk')api.dusk()
   if(k.startsWith('track'))start(+k.slice(5))
  }
  pane.onpointerdown=e=>{
   if(phase!=='sail')return
   if(e.target.closest('[data-sky="brake"]')){buttons.slow=true;return}
   if(e.target.closest('button'))return
   activePointer=e.pointerId;pane.setPointerCapture(e.pointerId);tracking(e)
  }
  pane.onpointermove=e=>{if(activePointer===e.pointerId)tracking(e)}
  pane.onpointerup=pane.onpointercancel=pane.onlostpointercapture=e=>{
   if(activePointer===e.pointerId){activePointer=null;touch=null}
   buttons.slow=false
  }
  menu()
 }
 const key=(k,l,ic='',c='pearl')=>`<button class="${c}" data-sky="${k}">${ic?icon(ic):''}${l}</button>`
 function menu(){
  phase='menu';g=null;root.visible=false
  const best=state.air?.bests||{}
  pane.innerHTML=`<div class="skySheet"><h2>御风行</h2>
  <p>鲸会沿云路前行。用方向键或在画面上按住、滑动，带鲸穿过金环。落空也能飞到终点。每道环都是一拍，归来可把航迹谱成乐曲。</p>
  <div class="skyList">${route.map((a,i)=>{
   const id=i===3?'day-'+dateKey():'tour-'+i,b=best[id]
   return key('track'+i,`<b>${a.title}</b><small>${a.note}</small><span>${b?'最佳 '+b.hits+' / '+a.len+' · '+b.points+' 分':a.len+' 道云门'}</span>`,'','')
  }).join('')}</div>
  <div class="dock">${key('back','回鲸背','back')}${key('dusk','换天色','dusk')}</div></div>`
 }
 function start(i){
  g=plan(i);root.visible=true;fly()
 }
 function fly(){
  buttons={};activePointer=null;touch=null;phase='sail';seal=''
  pane.innerHTML=`<div class="skyHead">${key('pause','暂停','pause')}<span></span></div>
  <div class="skyNeedle"><i></i><b></b></div><div class="skyGuide"></div><div class="skyFlash"></div><div class="skyBoost">${key('brake','按住减速','wind')}</div>`
 }
 function pause(){
  phase='paused'
  pane.innerHTML=`<div class="skySheet"><h2>${g.title} · 暂歇</h2><p>青点代表你，金圈是下一道门。松开会缓缓停在原位。按住空格或减速可以慢行。</p>
  <div class="dock">${key('fly','续飞','play','solid')}${key('replay','从头来','reset')}${key('list','换航线','map')}${key('back','回鲸背','back')}</div></div>`
 }
 function remember(){
  if(!g.hits)return
  const p=state.modes.music??={},songs=p.saved??=[]
  if(songs.length>=24){api.toast('听潮阁曲册已满，先腾个位置吧。');return}
  const name='御风 · '+g.title
  if(songs.some(a=>a.name===name&&a.notes.join()===g.notes.join())){api.toast('这段旋律已经留在曲册里。');return}
  songs.unshift({...blank(),name,notes:g.notes.slice(),color:state.color})
  p.scribed=true;state.show??={song:0,score:[]};state.show.song=1;state.show.track=JSON.stringify([name,songs[0].beat,songs[0].notes])
  const durable=api.save()!==false
  pane.querySelector('[data-sky=save]').textContent=durable?'已入曲册':'本页暂存'
  api.toast(durable?'已设为灯会伴奏，也可在听潮阁继续改编。':'这段旋律只留在本页。离开前请在设置里导出行囊。',5500)
 }
 function finish(){
  phase='end'
  const air=state.air??={bests:{},count:0}
  const old=air.bests[g.key],better=!old||g.points>old.points
  const gold=g.hits>=Math.ceil(g.len*.8)
  air.count++
  if(better)air.bests[g.key]={title:g.title,hits:g.hits,perfect:g.perfect,points:g.points,day:dateKey()}
  const k=Object.keys(air.bests).filter(a=>a.startsWith('day-'))
  if(k.length>28)delete air.bests[k[0]]
  if(gold)found(state,'air/'+g.index,'御风 · '+g.title,'在鲸背上穿过 '+g.hits+' 道云门，其中 '+g.perfect+' 道正中。','tower')
  if(g.hits===g.len)found(state,'allAir','一气呵成','云门尽响，鲸背开出两重星光。','tower')
  api.save();api.sfx(gold?'win':'good')
  celebrate('wind',g.title,'云门 '+g.hits+' / '+g.len+'　·　'+g.points+' 分',{small:!g.hits})
  pane.innerHTML=`<div class="skySheet"><h2>${g.title} · ${g.points} 分</h2>
  <p>穿过 ${g.hits} / ${g.len}　正中 ${g.perfect}　最长连响 ${g.best}　${better&&old?'超越了上次的 '+old.points+' 分':old?'最高 '+old.points+' 分':''}</p>
  <div class="skyScore">${g.rings.map(a=>`<i class="s${a.state}"></i>`).join('')}</div>
  <p>${g.hits?'听听这一趟的旋律，正中会多一层和声。':'下一趟，提前让青点和金圈靠近。'} ${gold?'此行已写进游记。':'穿过八成云门，就能在游记里留下印记。'}</p>
  <div class="dock">${g.hits?key('song','听航迹','music')+key('save','送入曲册','save','solid'):''}${key('replay','再飞','reset')}${key('list','换航线','map')}${key('back','回鲸背','back')}</div></div>`
 }
 function step(t,dt){
  if(!g)return false
  if(phase==='sail'){
   let a=drift(g,dt,{touch,x:+!!buttons.right-!!buttons.left,y:+!!buttons.up-!!buttons.down,slow:buttons.slow})
   if(a){
    let o=pane.querySelector('.skyFlash')
    o.textContent=a.state>0?(a.state===2?'正中':'穿过')+(g.chain>1?'　连响 '+g.chain:''):'错过一拍'
    o.classList.remove('on');void o.offsetWidth;o.classList.add('on')
    if(a.state>0){api.sfx('note',a.pitch+3);if(a.state===2)api.sfx('note',a.pitch+6)}
   }
   if(g.done)finish()
  }
  let f=clamp(g.d/g.distance),spot=g.path.getPointAt(f),dir=g.path.getTangentAt(f)
  let side=v3().crossVectors(dir,up).normalize()
  const pitch=Math.atan2(dir.y,hypot(dir.x,dir.z)),angle=Math.atan2(dir.z,-dir.x)
  const pos=spot.clone().addScaledVector(side,g.x).addScaledVector(up,g.y)
  whale.position.copy(pos);whale.rotation.set(-g.roll,angle,-pitch,'YZX');whale.scale.setScalar(.54)
  const mobile=cam.aspect<.9
  const eye=spot.clone().addScaledVector(dir,mobile?-17.5:-14.8).addScaledVector(up,mobile?6.1:5.38)
  eye.addScaledVector(side,g.x*.36).addScaledVector(up,g.y*.42)
  cam.position.copy(eye)
  const aim=g.path.getPointAt((f+8/g.distance)%1).addScaledVector(side,g.x*.25).addScaledVector(up,g.y*.32+1.49)
  cam.lookAt(aim)
  let pts=[pos],gate
  for(let j=0;j<hoops.length;j++){
   let a=g.rings[g.passed+j],hoop=hoops[j]
   hoop.visible=!!a
   if(!a)continue
   let h=center(a,g.time)
   if(!j)gate=h
   hoop.position.copy(a.base).addScaledVector(a.side,h.x).addScaledVector(up,h.y)
   hoop.quaternion.setFromUnitVectors(v3(0,0,1),a.dir)
   hoop.children[0].rotation.z=t*.36
   hoop.scale.setScalar(a.radius)
   pts.push(hoop.position.clone())
  }
  path.visible=pts.length>1
  if(path.visible){
   path.geometry.dispose()
   path.geometry=new T.BufferGeometry().setFromPoints(new T.CatmullRomCurve3(pts).getPoints(42))
   path.computeLineDistances()
  }
  const last=g.rings[g.passed-1]
  sparks.visible=!!last&&last.state>0&&g.time-last.stamp<1.34
  if(sparks.visible){
   let elapsed=g.time-last.stamp
   let mark=center(last,last.stamp)
   let origin=last.base.clone().addScaledVector(last.side,mark.x).addScaledVector(up,mark.y)
   for(let i=0;i<70;i++){
    let phi=i*1.69,r=last.radius*(1+elapsed*(i%4+1)*.32)
    pts3(origin.clone().addScaledVector(last.side,r*cos(phi)).addScaledVector(up,r*sin(phi)).addScaledVector(last.dir,i%7*elapsed),i)
   }
   glitter.attributes.position.needsUpdate=true;sparks.material.opacity=1-elapsed/1.34
  }
  function pts3(v,i){v.toArray(specks,3*i)}
  if(phase==='sail'){
   let label=g.title+'　'+g.passed+' / '+g.len+'　'+g.points+' 分'
   if(label!==seal){seal=label;pane.querySelector('.skyHead span').textContent=label}
   let pointer=pane.querySelector('.skyNeedle i'),target=pane.querySelector('.skyNeedle b')
   function place(el,x,y){
    el.style.left=(50+5.33*x)+'%';el.style.top=(50-7.41*y)+'%'
   }
   place(pointer,g.x,g.y);target.hidden=!gate
   if(gate){
    place(target,gate.x,gate.y)
    const r=g.rings[g.passed].radius
    target.style.width=(r*10.66)+'%'
    target.classList.toggle('in',hypot(g.x-gate.x,g.y-gate.y)<=r)
   }
   pane.querySelector('.skyGuide').textContent=g.passed<3?'滑动或方向键 · 让青点进入金圈':''
  }
  return true
 }
 function close(){
  if(!phase)return
  buttons={};phase='';root.visible=false;g=null
  pane.innerHTML='';pane.className='';pane.onclick=pane.onpointerdown=pane.onpointerup=pane.onpointermove=pane.onpointercancel=pane.onlostpointercapture=null
  whale.scale.setScalar(1.37);whale.rotation.order='XYZ'
 }
 function dispose(){close();input.abort();disposeTree(root);scene.remove(root)}
 return {show,close,step,dispose,get phase(){return phase},get g(){return g}}
}
