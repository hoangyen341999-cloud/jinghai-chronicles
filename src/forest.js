import {celebrate} from './reward.js'
import {woodStage} from './forest-scene.js'
import {habitats,forestButton as button,remember,journal,openRelic,unlockedItem} from './forest-book.js'
import {distance,arc,follow,traveller} from './forest-path.js'
import {found} from './memory.js'
import {beyond} from './cloud-map.js'
import {icon} from './mark.js'
import {clamp} from './atlas.js'
const {min,max,abs,round,atan2,hypot,exp,sin,cos}=Math

export function forest(host,s,kind,api,kit){
 const scene=woodStage(kind,s,kit)
 const {p,list,terrain,g,wood,still}=scene
 const story=habitats[kind],look=kit.turning
 const ctrl=new AbortController()
 const on=(el,key,cb,extra={})=>el.addEventListener(key,cb,{...extra,signal:ctrl.signal})
 const keys={},drag=new Map(),stick={x:0,y:0,pid:null},last={x:0,y:0,t:-1}
 const data=s.modes.groves
 const record=wood?'boughs':'caps'
 const stamps=new Set((Array.isArray(data[record])?data[record]:[]).filter(i=>Number.isInteger(i)&&g.pads[i]))
 const owned=q=>!!s.found[q.key]
 const qualified=s.modes.sword?.qualified===true
 let chosen=null,near=null,route=[],closed=false,visible=true,first=false,sword=qualified&&data.sword===true
 let t=0,zoom=wood?6.4:6.22,pressed=-2,jumped=false,onpad=-1,modal='',vault,helpUntil=0
 let melody=0,noteAt=0,quietTimer=0,gesture=0
 const title=story.title
 p.pitch=wood?.043:.11
 host.innerHTML=`<section class="glade-park ${wood?'glade-tree':'glade-mush'}" aria-label="${title}" tabindex="-1">
 <div class="glade-look"></div>
 <div class="glade-ui">
  <div class="glade-top"><div class="glade-place">${button('exit','','back','aria-label="返回书院"')}<div><b>${title}</b><small class="glade-height"></small></div></div>
  <div class="glade-actions">${button('book','<span class="glade-count"></span>','book','aria-label="林间图鉴"')}${button('next',wood?'蘑菇世界':'巨木之森',wood?'bloom':'sprout')}${button('night','','','aria-label="切换昼夜"')}${button('look','','eye','title="第一人称 Z" aria-label="切换人称"')}${button('shot','','camera','title="拍照 P" aria-label="保存风景"')}${button('quiet','','full','title="收起界面 H" aria-label="收起界面"')}</div></div>
  <div class="glade-target" hidden></div>
  <div class="glade-spot" hidden><i></i><b></b></div>
  <div class="glade-callout" role="status" hidden></div>
  <div class="glade-foot"><div class="glade-hints">
   ${button('guide','图鉴引路','compass')}${button('home','','reset','title="回林口" aria-label="回到林口"')}
   <small>WASD 移动　拖动转向　双按空格飞行　X 下降</small>
  </div>
  <div class="glade-fly">${qualified?button('sword','','blade','title="在御剑和展翼间切换" aria-label="御剑"'):''}${button('fly','','wing')}${button('down','','fall','title="下降 X" aria-label="下降"')}${button('up','','jump','title="跳跃 / 上升" aria-label="跳跃或上升"')}</div>
  </div>
  <div class="glade-pad"><i></i></div>
  <div class="glade-interact"></div>
 </div>
 ${button('quiet','','undo','aria-label="恢复界面" class="glade-restore" hidden')}
 <div class="glade-screen" role="dialog" aria-modal="true" hidden></div></section>`
 const root=host.firstElementChild,$=q=>root.querySelector(q),at=k=>$('[data-wood="'+k+'"]')
 const tip=$('.glade-callout'),overlay=$('.glade-screen'),pad=$('.glade-pad'),surface=$('.glade-look')
 const hud=$('.glade-ui'),spot=$('.glade-spot'),target=$('.glade-target'),entry=$('.glade-interact')
 const say=(text,d=3.4)=>{tip.textContent=text;tip.hidden=false;helpUntil=t+d}
 const total=()=>list.filter(owned).length
 const fresh=()=>list.filter(q=>!owned(q)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
 function menu(){
  $('.glade-count').textContent='图鉴 '+total()+'/9'
  at('night').innerHTML=icon(scene.night?'sun':'night')
  at('fly').innerHTML=icon(p.air?'fall':sword?'blade':'wing')+(p.air?'落地':sword?'御剑':'起飞')
  at('look').setAttribute('aria-pressed',String(first))
  at('sword')?.setAttribute('aria-pressed',String(sword))
  at('down').disabled=!p.air
 }
 function halt(){
  look.pause();for(const k in keys)delete keys[k]
  drag.clear();stick.x=stick.y=0;stick.pid=null;pad.firstElementChild.style.transform=''
  pressed=-2
 }
 function wake(){root.focus({preventScroll:true})}
 function cancel(){route=[];target.hidden=true;spot.hidden=true;chosen=null}
 function hide(){
  vault?.();vault=null;overlay.hidden=true;overlay.innerHTML='';modal=''
  surface.inert=hud.inert=false;wake()
 }
 function show(key,content){
  halt();modal=key
  surface.inert=hud.inert=true
  overlay.innerHTML=content;overlay.hidden=false
  overlay.querySelector('button')?.focus({preventScroll:true})
 }
 function book(){
  show('book',journal(kind,s,list,chosen))
  const count=stamps.size
  overlay.querySelector('.glade-pages>p').insertAdjacentHTML('afterend',`<div class="glade-song">${icon('music')}<span>${wood?'风过五枝':'五伞合鸣'}　${min(count,5)} / 5</span>${count<5?'落在五个不同的'+(wood?'枝台':'伞盖')+'上，收集一段旋律。':button('song','重听五音','play')}</div>`)
 }
 function setFlight(active){
  if(p.air===active)return
  p.air=active;p.vy=active?2.6:0
  if(active){if(terrain.clear(p.x,p.y+.05,p.z))p.y+=.05;jumped=false}
  menu()
 }
 function orient(q){
  const a=atan2(p.x-q.x,p.z-q.z)
  p.view+=arc(a,p.view)
  p.pitch=clamp(atan2(q.y-p.y,max(3,hypot(q.x-p.x,q.z-p.z)))*.6,-.92,.58)
 }
 function guide(q,auto){
  if(modal)hide()
  cancel()
  if(!q){say('九处风物和宝匣都已收入图鉴。');return}
  chosen=q;target.hidden=false;orient(q)
  target.innerHTML=`<span>${q.name}</span><small></small>${button('lead/'+q.index,'飞往','wing')}${button('cancel','','close','aria-label="取消指引"')}`
  if(distance(p,q)<2.72){target.hidden=true;say(q.box?'已到宝匣旁，轻点开匣。':'已到近处，轻点观察。');return}
  if(!auto)return
  route=terrain.route(p,q)
  if(!route.length){say('试试先绕开头顶的障碍，再从图鉴引路。');return}
  setFlight(true);p.vy=0
  at('lead/'+q.index).innerHTML=icon('pause')+'悬停'
  say('顺风而行　·　移动或转向可接手',1.85)
 }
 function photo(){
  scene.savePhoto()
  api.sfx('tap');say('已取景，照片只保留山林与旅人。')
 }
 function observe(q){
  if(!q)return
  const firstTime=remember(s,kind,q)
  cancel()
  api.sfx(firstTime?'good':'tap')
  if(firstTime&&total()===9)found(s,'woods/'+kind+'/album',title+' · 全卷','九处寻访，画成了一卷自己的山水。')
  api.save();menu()
  if(firstTime)celebrate('journey',q.loot||q.name,title+'　'+total()+' / 9',{small:true})
  if(q.box){
   show('relic','')
   vault=openRelic(overlay,q,api.sfx)
   overlay.querySelector('[data-wood=close]').focus()
   return
  }
  const next=fresh()
  show('observation',`<section class="glade-reading"><span>${icon('sprout')} ${title}　·　${firstTime?'新发现':'再相见'}　${total()} / 9</span>
   <h2>${q.name}</h2><p>${q.desc}</p>${total()===9?'<small>风物与珍匣已集齐 · 全卷收入游记</small>':''}<footer>${button('close','留在这里','eye')}${next?button('track/'+next.index,'指向下一处','compass'):button('book','翻开图鉴','book')}</footer></section>`)
 }
 function jump(){
  if(route.length)cancel()
  const now=performance.now()*.001
  if(now-pressed<.35){setFlight(true);pressed=-2;return}
  pressed=now
  const ground=p.y-terrain.floor(p.x,p.z,p.y)<.14&&p.vy<=0
  if(ground||!jumped&&unlockedItem(s,'mushroom',1)){
   if(!ground)jumped=true
   p.vy=onpad>=0?(wood?29:unlockedItem(s,'mushroom',1)?26:22):8.3
   api.sfx(onpad>=0?'wind':'tap')
  }
 }
 function act(cmd){
  const [k,num]=cmd.split('/')
  if(modal&&!['close','home','next','track','lead','show','book','song'].includes(k))return
  if(!modal)wake()
  switch(k){
   case 'exit':api.exit();return
   case 'next':api.visit(story.swap);return
   case 'home':if(modal)hide();cancel();halt();Object.assign(p,traveller(g));menu();say('回到林口。已收集的风物依然在。');break
   case 'guide':guide(fresh(),false);break
   case 'book':book();break
   case 'song':if(stamps.size>=5){hide();melody=5;noteAt=t+.12}break
   case 'night':scene.cycle();menu();api.save();api.music(scene.night);say(scene.night?(wood?'夜风吹落点点流萤。':'入夜了，菌褶里点起了灯。'):'天光落下，林间的颜色又变了。');break
   case 'look':first=!first;menu();break
   case 'shot':photo();break
   case 'quiet':visible=!visible;hud.hidden=!visible;$('.glade-restore').hidden=visible;halt();break
   case 'close':hide();break
   case 'cancel':cancel();break
   case 'track':guide(list[+num],false);break
   case 'lead':if(route.length&&!modal){cancel();return}guide(list[+num],true);break
   case 'sword':if(qualified){sword=!sword;data.sword=sword;api.save();setFlight(true);menu();say(sword?'御剑穿林':'展翼飞行')}break
   case 'fly':cancel();setFlight(!p.air);break
   case 'see':case 'show':observe(list[+num]);break
  }
 }
 on(root,'click',e=>{const b=e.target.closest('[data-wood]');if(b&&!b.disabled)act(b.dataset.wood)})
 const hotkeys={KeyF:'see',KeyN:'night',KeyM:'book',KeyZ:'look',KeyP:'shot',KeyH:'quiet',KeyR:'guide'}
 on(window,'keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
  const k=e.code
  if(k==='Escape'){
   e.preventDefault()
   if(!e.repeat)act(modal?'close':!visible?'quiet':route.length?'cancel':'exit')
   return
  }
  if(modal){
   if(k==='Tab'){
    const opts=[...overlay.querySelectorAll('button:not(:disabled)')].filter(b=>b.offsetWidth)
    e.preventDefault();opts[(opts.indexOf(document.activeElement)+opts.length+(e.shiftKey?-1:1))%opts.length]?.focus()
   }
   if(k==='KeyM'&&!e.repeat)hide()
   return
  }
  if(k==='Space'&&e.target.tagName==='BUTTON')return
  if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
  if(e.repeat)return
  if(k==='KeyF'){observe(near);return}
  if(hotkeys[k]){act(hotkeys[k]);return}
  if(route.length&&/^(Arrow|Key[WASDXEQ]|Space)/.test(k))cancel()
  look.press(k);keys[k]=true
  if(k==='Space')jump()
 })
 on(window,'keyup',e=>{delete keys[e.code]})
 on(window,'blur',halt)
 on(document,'visibilitychange',halt)
 for(const [k,code] of [['up','Space'],['down','KeyX']]){
  const el=at(k)
  on(el,'pointerdown',e=>{
   if(e.button!==0)return
   e.preventDefault();el.setPointerCapture(e.pointerId);keys[code]=true
   if(route.length)cancel()
   if(k==='up')jump()
  })
  for(const name of ['lostpointercapture','pointerup','pointercancel'])on(el,name,()=>{delete keys[code]})
 }
 function steer(e){
  const a=pad.getBoundingClientRect()
  const x=e.clientX-a.left-a.width/2,y=e.clientY-a.top-a.height/2,r=a.width*.36,d=max(r,hypot(x,y))
  stick.x=x/d;stick.y=-y/d
  pad.firstElementChild.style.transform=`translate(${r*stick.x}px,${-r*stick.y}px)`
 }
 on(pad,'pointerdown',e=>{
  if(stick.pid!==null)return
  if(route.length)cancel()
  pad.setPointerCapture(e.pointerId);stick.pid=e.pointerId;steer(e)
 })
 on(pad,'pointermove',e=>{if(e.pointerId===stick.pid)steer(e)})
 on(pad,'lostpointercapture',e=>{if(stick.pid===e.pointerId){stick.pid=null;stick.x=stick.y=0;pad.firstElementChild.style.transform=''}})


 const pinch=()=>{const [a,b]=[...drag.values()];return hypot(a.x-b.x,a.y-b.y)}
 on(surface,'pointerdown',e=>{
  if(e.button!==0)return
  wake();surface.setPointerCapture(e.pointerId)
  drag.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:0})
  if(drag.size===2){gesture=pinch();for(const a of drag.values())a.moved=25}
 })
 on(surface,'pointermove',e=>{
  const a=drag.get(e.pointerId)
  if(!a)return
  const dx=e.clientX-a.x,dy=e.clientY-a.y
  Object.assign(a,{x:e.clientX,y:e.clientY,moved:a.moved+hypot(dx,dy)})
  if(drag.size===2){const d=pinch();zoom=clamp(zoom+(gesture-d)*.026,3.1,13);gesture=d;return}
  if(route.length&&a.moved>5)cancel()
  look.drag(dx,dy)
 })
 on(surface,'pointerup',e=>{
  const a=drag.get(e.pointerId)
  if(a&&a.moved<10){
   const now=performance.now()*.001
   if(now-last.t<.36&&hypot(last.x-a.x,last.y-a.y)<42){setFlight(true);last.t=-1}
   else Object.assign(last,{x:a.x,y:a.y,t:now})
  }
  drag.delete(e.pointerId)
 })
 on(surface,'lostpointercapture',e=>drag.delete(e.pointerId))
 on(surface,'wheel',e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.007,3.1,13)},{passive:false})
 function locate(){
  const d=q=>distance(p,q)
  if(chosen&&target.hidden&&d(chosen)>3.6)cancel()
  if(chosen&&!target.hidden){
   const pos=scene.project(chosen)
   const left=arc(atan2(p.x-chosen.x,p.z-chosen.z),p.view)
   const dx=chosen.y-p.y,metres=round(d(chosen))
   target.querySelector('small').textContent=(abs(left)>.43?(left>0?'向左 ':'向右 '):'')+metres+' m'+(abs(dx)>2?(dx>0?'　↑ ':'　↓ ')+round(abs(dx))+' m':'')
   spot.hidden=pos.off||pos.x<38||pos.y<95||pos.x>innerWidth-38||pos.y>innerHeight-96||metres<4
   if(!spot.hidden){spot.style.transform=`translate(${pos.x}px,${pos.y}px)`;spot.querySelector('b').textContent=metres+' m'}
  }
  const reach=unlockedItem(s,'tree',0)?5.15:3.65
  const candidates=list.filter(q=>d(q)<(q.box?3.35:reach)).sort((a,b)=>Number(owned(a))-Number(owned(b))||d(a)-d(b))
  const q=route.length?null:candidates.includes(chosen)?chosen:candidates[0]
  if(near!==q||entry.dataset.has!==String(q&&owned(q))){
   near=q
   entry.dataset.has=String(q&&owned(q))
   const k=q?(q.box?owned(q)?'赏玩':'开匣':'观察'):''
   entry.innerHTML=q?button('see/'+q.index,'<small>F</small> '+k+' · '+q.name,q.box?'bag':'eye'):''
  }
 }
 function land(){
  const h=terrain.floor(p.x,p.z,p.y),low=p.y-h<.12
  if(low&&p.vy<=0)jumped=false
  const padIndex=low&&!p.air?g.pads.findIndex(q=>hypot(p.x-q.x,p.z-q.z)<q.r+.01&&abs(p.y-(q.surface?.(p.x,p.z)??q.y))<.21):-1
  if(padIndex>=0&&onpad!==padIndex){
   const name=g.pads[padIndex].name
   if(!stamps.has(padIndex)){
    stamps.add(padIndex);data[record]=[...stamps]
    if(stamps.size===5){
     melody=5;noteAt=t+.47
     celebrate('music',wood?'风过五枝':'五伞合鸣',title+' · 五音齐鸣',{small:true})
    }
    if(stamps.size===5)found(s,'woods/'+kind+'/song',wood?'风过五枝':'五伞合鸣',title+' · 五处落脚，合成一支清曲。')
    api.save()
   }
   api.sfx('note',[2,4,6,7,9][(stamps.size-1)%5])
   say(name+'　·　'+(stamps.size<5?'落脚 '+stamps.size+'/5　':'五音齐鸣　')+(wood?'轻跳借风上升':'轻跳借菌伞弹起'))
  }
  onpad=padIndex
  const text=(onpad>=0?g.pads[onpad].name:p.air?sword?'御剑':'展翼':'漫步')+'　'+max(0,round(p.y))+' m'
  if($('.glade-height').textContent!==text)$('.glade-height').textContent=text
 }
 function tick(dt){
  if(closed)return
  dt=min(.08,dt)
  if(modal)dt=0
  t+=dt
  const orientation=p.view
  if(!modal){
   if(melody>0&&t>=noteAt){
    api.sfx('note',(wood?[2,4,6,7,9]:[9,7,4,6,2])[5-melody])
    noteAt=t+.37;melody--
   }
   const move=Number(!!keys.KeyW)-Number(!!keys.KeyS)+stick.y,right=Number(!!keys.KeyD)-Number(!!keys.KeyA)+stick.x
   const rush=keys.ShiftLeft||keys.ShiftRight||hypot(stick.x,stick.y)>.92
   if(route.length){
    follow(p,route,dt,wood?17.8:9)
    if(!route.length){
     orient(chosen);p.pitch=-.23;setFlight(false)
     const pad=g.pads.find(v=>hypot(v.x-p.x,v.z-p.z)<v.r&&abs(v.y-chosen.y)<.5)
     if(!pad&&chosen.y>g.floor(chosen.x,chosen.z)+3){setFlight(true);p.vy=0}
     target.hidden=true;spot.hidden=true
     if(distance(chosen,p)>3.4){cancel();say('前方有阻挡，试试从侧面靠近。')}
    }
   }else{
    look.step(p,keys,dt,true,drag.size>0,still?0:s.lookBank)
    if(keys.Space&&performance.now()*.001-pressed>.29)setFlight(true)
    const was=p.air
    const lift=(keys.Space&&p.air?1:0)-(keys.KeyX?1:0)
    terrain.move(p,dt,move,right,lift,rush,beyond(s),unlockedItem(s,'tree',1)?1.3:1)
    if(was!==p.air)menu()
   }
   land()
   if(t>helpUntil)tip.hidden=true
   api.spatial?.(dt,{x:p.x,y:p.y,z:p.z,view:p.view,ground:terrain.floor(p.x,p.z,p.y),mode:p.air?sword?'sword':'wing':'walk',on:!p.air&&abs(p.vy)<.3,zone:kind,night:+scene.night,speed:p.run*7,inside:wood?0:.38,first})
  }
  if(modal&&quietTimer>0&&quietTimer===innerWidth*10000+innerHeight)return
  quietTimer=modal?innerWidth*10000+innerHeight:0
  scene.render(t,dt,{first,sword,bank:look.bank,zoom,turn:clamp(arc(p.view,orientation)/max(dt,.015)*.4,-1,1)})
  if(!modal)locate()
 }
 tick.status=()=>({kind,x:p.x,y:p.y,z:p.z,view:p.view,pitch:p.pitch,air:p.air,near:near?.index,night:scene.night,tracking:chosen?.index,travelling:!!route.length,visits:total(),modal,first,notes:stamps.size})
 tick.stop=()=>{
  if(closed)return
  closed=true;halt();vault?.();api.spatial?.(0,null);ctrl.abort();scene.stop();root.remove()
 }
 menu();wake()
 api.music(scene.night)
 say(wood?'落在五处树杈花台，听风连成一曲。':'落上五朵不同的菌伞，听它们合鸣。',5)
 return tick
}
