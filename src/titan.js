import {icon} from './mark.js'
import {found} from './memory.js'
import {clamp} from './atlas.js'
import {wingProfile} from './wing-kit.js'
import {summit} from './titan-world.js'
import {ranks,marks,phases,signs,moves,reach,untilHit,unsafe,recordOf,begin,advance,settle,selectMark,distance,bonus} from './titan-rules.js'

const {max,min,abs,round,hypot,ceil}=Math
const btn=(k,label,cls='',title='',attrs='')=>`<button type="button" data-titan="${k}" class="${cls}" ${title?'aria-label="'+title+'" title="'+title+'"':''} ${attrs}>${label}</button>`
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const sec=ms=>(ms/1000).toFixed(1)+' 秒'
const guide=`<dl>
<dt>起落</dt><dd>空格升空，X 下降，松手悬停。按 F 切换御剑与翼具，落地后仍可出剑。</dd>
<dt>追击</dt><dd>按住 J 或鼠标左键连发剑气，射程 153 步。四十六步内伤害提高 24%，每第三剑为重击。</dd>
<dt>锁定</dt><dd>随高度自动换印，点印记或按 1 至 4 固定。Tab 切换，R 复位。四十四步以上攻击心轮增强 24%，七十步以上攻击眉心增强 48%。</dd>
<dt>闪身</dt><dd>红线将满时按 K、Shift 或右键，冲向移动方向。迎击成功得 31 剑意。高空受伤增加 18%。</dd>
<dt>破甲</dt><dd>击碎印甲可打断蓄势，得 23 剑意。剑意满时按 Q，九剑齐发，护身并恢复 12 气血。</dd>
<dt>观战</dt><dd>WASD、方向键或摇杆移动。右键拖动或手指划动转镜，滚轮或双指缩放，R 回正。</dd></dl>`
const keyMap={KeyJ:'attack',KeyQ:'burst',KeyK:'dodge',ShiftLeft:'dodge',ShiftRight:'dodge',Space:'up',KeyX:'down',KeyF:'craft',KeyR:'reset',KeyP:'pause',Tab:'switch',KeyH:'hide',Digit1:'lock/0',Digit2:'lock/1',Digit3:'lock/2',Digit4:'lock/3',KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d'}
const holds=['up','down','attack','w','a','s','d']
export function titan(host,s,api,kit){
 const world=summit(s,kit),record=recordOf(s),wing=wingProfile(s.wings)
 const qualified=!!s.modes.sword?.qualified
 const fresh=air=>begin({tier:record.tier,craft:record.craft,wing,qualified,air})
 const root=document.createElement('section'),ctrl=new AbortController()
 root.className='txBattle';root.tabIndex=-1;root.setAttribute('aria-label','镇岳天隙')
 host.append(root)
 const $=sel=>root.querySelector(sel),at=k=>$('[data-titan="'+k+'"]')
 const on=(el,k,fn,opts={})=>el.addEventListener(k,fn,{...opts,signal:ctrl.signal})
 const sound=(name,vol)=>{if(!api.muted)api.sfx(name,vol)}
 const keys=new Map(),touches=new Map(),clicks=new Set()
 let g=fresh(false),page='',t=0,startAir=false,hidden=false,stopped=false,ui
 let joy={x:0,z:0,pid:-1},tip='',tipLeft=0,tipWeight=0
 let dragDistance=0
 const held=id=>[...keys.values()].includes(id)||clicks.has(id)
 const say=(msg,d=2,v=1)=>{if(tipLeft>0&&v<tipWeight)return;tip=msg;tipLeft=d;tipWeight=v}
 function clear(){
  keys.clear();touches.clear();clicks.clear();joy={x:0,z:0,pid:-1};dragDistance=0
 }
 function show(name,html){
  page=name;root.dataset.page=page;root.innerHTML=html;clear()
  root.focus({preventScroll:true})
 }
 function leave(){api.exit()}
 function menu(){
  hidden=false;world.reset();g=fresh(false)
  root.style.setProperty('--wound','0')
  const k=record.tier,rank=ranks[k]
  const tools=btn('exit',icon('back')+'回山海')+btn('help',icon('book')+'剑诀')+btn('sound',icon(api.muted?'mute':'sound'),'txSmall',api.muted?'开启声音':'静音')
  show('menu',`<div class="txHead">${tools}</div>
   <div class="txTitle">
    <div class="txKicker"><i></i> 照雪剑屿　·　伏魔 </div>
    <h2>镇岳天隙</h2>
    <p>云绕腰间，负岳魔君已醒。<br>立地斩胫甲，或御剑穿云，直取眉心。</p>
    <div class="txRanks" role="group" aria-label="选择难度">${ranks.map((v,i)=>btn('rank/'+i,v.name+(record.wins[i]?' ✦':''),'','','aria-pressed="'+(i===k)+'"')).join('')}</div>
    <div class="txHint">${rank.tip}</div>
    <div class="txStart">${btn('air',icon('wing')+'云上出剑','txGold')}${btn('ground',icon('blade')+'地面迎战')}</div>
    <div class="txData">${btn('book',icon('medal')+'战录　'+record.seals.filter(Boolean).length+' / 5')}<span>${record.times[k]?'最快 '+sec(record.times[k]):qualified?'凌云剑印 · 剑气 +7%':'初入阵可借飞剑'}</span></div>
   </div>`)
 }
 function card(name,title,body,actions){
  show(name,`<div class="txShade"><div class="txCard" role="dialog" aria-modal="true" aria-label="${title}">
   <small>镇 岳 天 隙　·　${ranks[record.tier].name}</small>
   <h2>${title}</h2>${body}<div class="txActions">${actions}</div></div></div>`)
 }
 function book(){
  card('book','伏魔战录',`<div class="txTallies">${ranks.map((r,i)=>'<span>'+r.name+' · '+record.wins[i]+' 胜<b>'+(record.times[i]?sec(record.times[i]):'未破阵')+'</b></span>').join('')}</div>
   <dl>${signs.map(([,name,rule],i)=>'<dt>'+(record.seals[i]?'◆':'◇')+' '+name+'</dt><dd>'+rule+'</dd>').join('')}</dl>
   <p>每枚战印首次点亮时，另赠一份宝物。</p>`,btn('menu','返回','txGold'))
 }
 function pause(){
  if(page!=='play')return
  hidden=false
  card('pause','暂收剑锋','<p>本阵暂停'+(s.road==='siege'?'，十岛守城时钟继续。':'。')+'</p>'+guide,btn('resume','继续','txGold')+btn('again','重试')+btn('menu','选难度')+btn('exit','回山海'))
 }
 const skill=(k,ic,title,label)=>btn(k,icon(ic)+'<b>'+title+'</b><kbd>'+label+'</kbd>','txSkill tx-'+k,title)
 function play(air,restart=true){
  if(restart){
   startAir=air;world.reset();g=fresh(air);t=0;tipLeft=0
   say(air?'按住出剑　·　高处可直击眉心':'按住出剑　·　长按上升即可飞行',3.7)
  }
  hidden=false
  show('play',`<div class="txHud">
   <div class="txPlayer"><div><b>气血 <strong></strong></b><span></span></div><i><em></em></i><i><em></em></i></div>
   <div class="txEnemy"><div><b>负岳魔君</b><span></span></div><i><em></em></i></div>
   <div class="txTools">${btn('reset',icon('reset'),'txSmall','回正镜头与自动锁定 R')}${btn('pause',icon('pause'),'txSmall','暂停 Esc')}</div>
   <div class="txLock"><span></span><b></b></div><div class="txNumbers"></div>
   <div class="txWarn" role="status"><b></b><span></span><i><em></em></i></div>
   <div class="txNotice" role="status"></div>
   <div class="txMove"><div class="txStick" data-titan="stick"><i></i></div><span>WASD　移动</span></div>
   <div class="txAscent">${skill('up','jump','上升','空格')}${skill('down','fall','下降','X')}</div>
   <div class="txBlows">${skill('dodge','wind','闪身','K')}${skill('attack','blade','出剑','J')}${skill('burst','spark','九剑','Q')}</div>
   <div class="txPick">${btn('craft','')}${btn('switch',icon('target')+'换印 <kbd>Tab</kbd>')}</div>
  </div>${btn('hide',icon('eye'),'txReveal txSmall','显示界面 H')}`)
  const q=sel=>$(sel)
  ui={
   hp:q('.txPlayer strong'),height:q('.txPlayer span'),health:q('.txPlayer i em'),chi:q('.txPlayer i+i em'),
   enemy:q('.txEnemy em'),stage:q('.txEnemy span'),lock:q('.txLock'),caption:q('.txLock b'),warning:q('.txWarn'),
   move:q('.txWarn b'),tip:q('.txWarn span'),charge:q('.txWarn em'),notice:q('.txNotice'),
   pop:q('.txNumbers'),stick:q('.txStick'),nub:q('.txStick i'),dodge:at('dodge'),special:at('burst'),craft:at('craft')
  }
  craftLabel();refresh(0,[])
 }
 function craftLabel(){
  const sword=g.craft==='sword'
  ui.craft.innerHTML=icon(sword?'blade':'wing')+(sword?'御剑':wing.name)+' <kbd>F</kbd>'
  ui.craft.title=sword?'切换到'+wing.name:'切换到御剑'
 }
 const bar=(el,v)=>el.style.transform='scaleX('+clamp(v)+')'
 function refresh(dt,events){
  set(ui.hp,String(g.hp))
  set(ui.height,g.y<.01?'地面':'高 '+round(g.y)+' 步')
  set(ui.stage,phases[g.phase]+'　'+ceil(g.enemy/g.total*100)+'%')
  bar(ui.health,g.hp*.01);bar(ui.chi,g.chi*.01);bar(ui.enemy,g.enemy/g.total)
  const i=g.target,aim=world.targets[i],atMark=world.project(aim),range=distance(g,aim)
  ui.lock.style.left=clamp(atMark.x,74,innerWidth-74)+'px';ui.lock.style.top=clamp(atMark.y,84,innerHeight-96)+'px'
  ui.lock.classList.toggle('above',atMark.y>innerHeight*.71)
  ui.lock.classList.toggle('out',!atMark.visible)
  ui.lock.classList.toggle('broken',!g.armour[i])
  set(ui.caption,(atMark.visible?'':'回正 · ')+marks[i]+' '+round(range)+'步 · '+(g.armour[i]?'甲'+ceil(g.armour[i]/g.maxArmour[i]*100)+'%':'已破'))
  ui.warning.hidden=!(g.hazard&&!g.hazard.resolved)
  if(!ui.warning.hidden){
   const h=g.hazard,[name,tip]=moves[h.kind]
   const left=max(0,untilHit(g,h))
   set(ui.move,name+'　'+left.toFixed(1)+' 秒')
   set(ui.tip,unsafe(g,h)?tip:'已避开　·　保持位置')
   ui.warning.classList.toggle('safe',!unsafe(g,h))
   bar(ui.charge,1-left/h.wind)
  }
  ui.dodge.classList.toggle('txWaiting',g.cooldown>0);set(ui.dodge.querySelector('b'),g.cooldown?g.cooldown.toFixed(1):'闪身')
  ui.special.classList.toggle('txWaiting',g.chi<100);set(ui.special.querySelector('b'),g.chi<100?g.chi+'%':'九剑')
  ui.special.classList.toggle('txFull',g.chi===100)
  root.style.setProperty('--wound',String(g.injury*1.52))
  tipLeft-=dt
  const perk=round((bonus(g,i,range)-1)*100)
  const msg=range>reach?'超出剑程　·　向前靠近':tipLeft>0?tip:world.free?'回正镜头　·　R':g.chi===100?'剑意已满　·　九剑齐发':g.stagger?'甲破　·　乘隙追击':perk?'剑气增幅 +'+perk+'%':''
  set(ui.notice,msg);ui.notice.hidden=!msg||!ui.warning.hidden
  for(const p of [...ui.pop.children]){
   p.life+=dt
   if(p.life>.58){p.remove();continue}
   p.style.opacity=String(clamp(1.5-p.life*2.66));p.style.marginTop=(-32-p.life*78)+'px'
  }
  for(const e of events)if(e.type==='hit'){
   const p=document.createElement('b'),where=world.project(world.targets[e.target])
   if(!where.visible)continue
   p.life=0;p.style.left=where.x+(g.hits%2?31:-45)+'px';p.style.top=where.y+'px'
   p.classList.toggle('heavy',e.heavy);p.textContent='−'+e.amount;ui.pop.append(p)
  }
 }
 function result(){
  const won=g.done==='win',l=g.loot
  const score='<p>'+sec(round(g.elapsed*1e3))+'　·　破甲 '+g.armour.filter(v=>!v).length+' / 4　·　闪避反击 '+g.perfect+' 次</p>'
  const prize=won?'<div class="txLoot">'+(l.gifts.length?l.gifts.map(([name,n])=>'<span>'+name+' +'+n+'</span>').join(''):'百宝箱已满')+'</div>':''
  const back=btn('menu','选阵')+btn('exit','回山海')
  const next=record.tier<2?btn('next','挑战'+ranks[record.tier+1].name,'txGold'):''
  const advice=won?(l.earned.length?'点亮战印　'+l.earned.join(' · '):l.best?'本阵最快纪录':'最后一剑　'+round(g.lastRange)+' 步'):'败于「'+moves[g.lastHit][0]+'」。'+moves[g.lastHit][1]+'。'
  card(g.done,won?'负岳伏诛':'再试一剑',score+'<p>'+advice+'</p>'+prize,(won?next:'')+btn('again','再战',won&&next?'':'txGold')+back)
 }
 function finish(){
  settle(g,s,record)
  if(g.done==='win'){
   found(s,'titan/'+g.tier,'镇岳天隙 · '+ranks[g.tier].name,'击退负岳魔君，最后一剑相距 '+round(g.lastRange)+' 步。')
   sound('impact',1.1);g.shots.length=0;g.motion=null;g.injury=g.guard=g.dash=0
   show('drop','<div class="txWon">山 静 云 开</div>'+btn('finish','查看战果','txSkip'))
  }else{sound('fail');result()}
  api.save()
 }
 function act(k){
  if(k==='exit'){leave();return}
  if(k==='menu'){menu();return}
  if(k==='sound'){api.toggleMute();menu();return}
  if(k==='help'){card('help','云间剑诀',guide,btn('menu','返回','txGold')+btn('air','云上出剑')+btn('ground','地面迎战'));return}
  if(k==='book'){book();return}
  if(k.startsWith('rank/')){record.tier=+k.slice(5);menu();return}
  if(k==='finish'&&page==='drop'){result();return}
  if(k==='resume'&&page==='pause'){play(startAir,false);return}
  if(['again','air','ground','next'].includes(k)){
   if(k==='next')record.tier=min(2,record.tier+1)
   play(k==='air'||k!=='ground'&&startAir);sound('whoosh',.68);return
  }
  if(page!=='play')return
  if(k==='pause'){pause();return}
  if(k==='hide'){hidden=!hidden;$('.txHud').hidden=hidden;at('hide').hidden=!hidden;return}
  if(k==='reset'){world.reset(false);selectMark(g,-1);say('随高度自动锁定',1.3,3);return}
  if(k==='craft'){
   record.craft=g.craft=g.craft==='sword'?'wing':'sword';craftLabel()
   say((g.craft==='sword'?'御剑':wing.name)+(g.y?'':'　·　按住上升'),1.7,3)
   sound(g.craft==='wing'&&['rocket','bamboo'].includes(wing.id)?'motor':'whoosh',.68)
   return
  }
  if(k==='switch'||k.startsWith('lock/')){
   selectMark(g,k==='switch'?(g.target+1)%4:+k.slice(5))
   world.reset(false);say('锁定'+marks[g.target]+'　·　回正恢复自动',1.48,3);return
  }
  clicks.add(k)
 }
 function handle(events){
  for(const e of events){
   if(e.type==='perfect'){sound('clang',.87);say('迎击　·　剑意 +31',1.11,3)}
   if(e.type==='break'){sound('impact',.93);say(marks[e.target]+'破碎　·　剑意 +23',1.37,3)}
   if(e.type==='burst'){sound('whoosh',1);say('九剑归一　·　气血回复',1.24,3)}
   if(e.type==='phase'){sound('impact',.86);say('负岳魔君　·　'+phases[e.phase],1.53,3)}
   if(e.type==='hurt'){sound('impact',.8);say('受击　−'+e.amount,1.13,4)}
   if(e.type==='takeoff'){sound(g.craft==='wing'&&['bamboo','rocket'].includes(wing.id)?'motor':'whoosh',.67);say('松开悬停　·　按住下降可落地',2,2)}
   if(e.type==='land')sound('impact',.49)
   if(e.type==='warn')sound('draw',.6)
   if(e.type==='fire')sound('impact',.78)
   if(e.type==='release'||e.type==='dodge')sound('whoosh',e.type==='dodge'?.86:.51)
   if(e.type==='hit'&&!e.burst&&!e.broken)sound('clang',e.heavy?.52:.28)
  }
 }
 function tick(dt){
  if(stopped)return
  let events=[]
  if(page==='pause')dt=0
  t+=dt
  if(page==='play'){
   const input={x:joy.x+held('d')-held('a'),z:joy.z+held('s')-held('w'),y:held('up')-held('down'),
    attack:held('attack'),special:held('burst'),dodge:held('dodge'),bearing:world.bearing}
   clicks.clear();events=advance(g,dt,input,world.targets);handle(events)
   if(g.done)finish()
  }else if(page==='drop'){
   g.fall+=dt
   if(g.fall>=2.43){sound('win');result()}
  }
  world.draw(g,t,dt,events,['menu','book','help'].includes(page))
  if(page==='play')refresh(dt,events)
 }
 function stick(e){
  const r=ui.stick.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,z=e.clientY-r.top-r.height*.5
  const radius=r.width*.36,m=max(radius,hypot(x,z))
  joy.x=x/m;joy.z=z/m;ui.nub.style.transform='translate('+joy.x*radius+'px,'+joy.z*radius+'px)'
 }
 function pressInput(e,id){
  if(holds.includes(id)){keys.set(e,id);clicks.add(id)}
  else act(id)
 }
 on(root,'click',e=>{
  const k=e.target.closest('[data-titan]')?.dataset.titan
  if(!k||k==='stick')return
  if(['attack','down','up','dodge','burst'].includes(k)&&e.detail>0)return
  act(k)
 })
 on(root,'pointerdown',e=>{
  if(page!=='play')return
  const node=e.target.closest('[data-titan]'),k=node?.dataset.titan
  if(k&&!['attack','up','down','dodge','burst','stick'].includes(k))return
  e.preventDefault();root.setPointerCapture(e.pointerId)
  if(k==='stick'){joy.pid=e.pointerId;stick(e);return}
  if(k){pressInput(e.pointerId,k);return}
  if(e.pointerType==='mouse'&&e.button===0){
   pressInput(e.pointerId,'attack')
  }
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false,right:e.button===2,mouse:e.pointerType==='mouse'})
 })
 on(root,'pointermove',e=>{
  if(joy.pid===e.pointerId){stick(e);return}
  const p=touches.get(e.pointerId)
  if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY
  if(touches.size===2){
   const [a,b]=touches.values(),span=hypot(a.x-b.x,a.y-b.y)
   a.moved=b.moved=true
   if(dragDistance>7&&span>7)world.scale(dragDistance/span)
   dragDistance=span
  }else if(p.moved||hypot(dx,dy)>2){
   p.moved=true;world.turn(dx,dy)
  }
 })
 function release(e){
  const id=e.pointerId,p=touches.get(id)
  if(p&&!p.moved&&page==='play'&&e.type==='pointerup'){
   if(p.right)act('dodge')
   else{
    const distances=world.targets.map(q=>{const pt=world.project(q);return pt.visible?hypot(pt.x-e.clientX,pt.y-e.clientY):Infinity})
    const pick=distances.indexOf(min(...distances))
    if(distances[pick]<40)act('lock/'+pick)
    if(!p.mouse)act('attack')
   }
  }
  touches.delete(id);keys.delete(id);dragDistance=0
  if(joy.pid===id){joy={x:0,z:0,pid:-1};ui.nub.style.transform=''}
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(root,event,release)
 on(root,'contextmenu',e=>e.preventDefault())
 on(root,'wheel',e=>{if(page==='play'){world.scale(Math.exp(e.deltaY*.001));e.preventDefault()}},{passive:false})
 on(window,'keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const k=e.code,id=keyMap[k]
  if(k==='Escape'||k==='KeyP'){
   e.preventDefault();e.stopImmediatePropagation()
   if(e.repeat)return
   if(page==='play')pause()
   else if(page==='pause')act('resume')
   else if(page==='drop')act('finish')
   else if(page==='menu')leave()
   else menu()
   return
  }
  if(k==='Enter'&&document.activeElement===root&&page!=='play'){
   e.preventDefault();if(!e.repeat)act(page==='pause'?'resume':page==='drop'?'finish':page==='menu'?'air':'again')
   return
  }
  if(page!=='play'||!id)return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)pressInput(k,id)
 },{capture:true})
 on(window,'keyup',e=>keys.delete(e.code),{capture:true})
 on(window,'blur',pause)
 on(world.canvas,'webglcontextlost',pause)
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 tick.status=()=>({page,tier:g.tier,craft:g.craft,wing:wing.id,startAir,x:g.x,y:g.y,z:g.z,hp:g.hp,enemy:g.enemy,total:g.total,
  phase:g.phase,chi:g.chi,hazard:g.hazard,until:untilHit(g),stagger:g.stagger,armour:g.armour,target:g.target,manual:g.manual,
  range:distance(g,world.targets[g.target]),maxHeight:g.highest,dodges:g.dodges,cooldown:g.cooldown,hits:g.hits,perfect:g.perfect,
  elapsed:g.elapsed,done:g.done,loot:g.loot,zoom:world.zoom,free:world.free})
 tick.stop=()=>{
  if(stopped)return
  stopped=true;ctrl.abort();clear();world.stop();root.remove()
 }
 try{menu();tick(0)}catch(e){tick.stop();throw e}
 return tick
}
