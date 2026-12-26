import {celebrate} from './reward.js'
import {advance,begin,rank,recordOf,settle,ambushes,stageNames} from './abyss-rules.js'
import {keepers,ranks,select,refine} from './abyss-vault.js'
import {choose,pack,outcome} from './abyss-pavilion.js'
import {caveWorld} from './abyss-world.js'
import {clamp} from './atlas.js'

const glyphs={
 sword:'M5 19 20 4l-.8 4-9 9m-4-4 5 5m-7 2 2-2',
 dodge:'M3 13h10c7 0 7-9 2-9-3 0-3 2-3 2M5 10h3M7 16h12M4 19h8',
 fire:'M11 21c-8-3-7-8-4-13l2 4c2-2 4-6 3-10 7 5 10 14 2 19 2-4-1-6-1-6s-3 3-2 6Z',
 pause:'M8 5v14M16 5v14',back:'M10 5 3 12l7 7M4 12h17',
 sound:'M3 9h4l5-4v14l-5-4H3zM15 9q3 3 0 6M18 6q6 6 0 12',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[k]}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"/></svg>`
const btn=(id,label,cls='')=>`<button type="button" data-abyss="${id}" class="${cls}">${label}</button>`
const lessons=`<dl>
 <dt>连斩</dt><dd>按住 J、鼠标左键或「连斩」。靠近守将增伤三成。天劫远攻还会被护甲抵消 26%。</dd>
 <dt>走位</dt><dd>方向键、WASD 或摇杆移动。红色离开，青色进入。宗师、天劫的移星结界必须走入，入圈奖励 28 剑意。</dd>
 <dt>闪避</dt><dd>触身时按空格、K 或「闪避」免伤并得 33 剑意。新守将和劫火以上每三次完美闪避可破甲，3.2 秒内伤害提高 65%。</dd>
 <dt>归元</dt><dd>剑意满后按 Q 或「归元」，降下剑雨，短暂护体并恢复 16 气血。</dd>
 </dl>`

export function abyss(root,state,api){
 const el=document.createElement('section'),panel=document.createElement('div')
 el.className='azCave';el.tabIndex=-1;el.setAttribute('aria-label','镇妖窟')
 panel.className='azPanel';el.append(panel);root.append(el)
 const record=recordOf(state),world=caveWorld(el,state)
 const ctrl=new AbortController(),signal=ctrl.signal
 const on=(target,name,fn,capture=false)=>target.addEventListener(name,fn,{capture,signal})
 const find=cls=>panel.querySelector('.'+cls)
 const keys=new Set(),holds=new Set()
 let page='',g=begin(record),mode='normal',disposed=false
 let stick=null,x=0,z=0,dodge=false,attack=false,special=false,info='',infoTime=0
 const sound=(k,v)=>{if(!api.muted)api.sfx(k,v)}
 function clear(){
  keys.clear();holds.clear();stick=null;x=z=0;dodge=attack=special=false
 }
 function show(next,html){
  page=next;el.dataset.scene=next
  clear();panel.innerHTML=html;el.focus({preventScroll:true})
 }
 let boss=0,coins=0,origin='menu',run=null
 const reset=()=>begin(record,mode,boss)
 function menu(){
  run=null
  g=reset()
  el.style.setProperty('--azTone',keepers[boss].tone)
  const tools=btn('exit',icon('back')+'回火山')+'<button type="button" data-a="titan" class="azTitanWay">镇岳天隙</button>'+btn('relay','四兽连战')+btn('sound',icon(api.muted?'mute':'sound')+(api.muted?'开声音':'静音'))
  show('menu',choose(record,g,btn,tools))
 }
 function vault(){
  if(page!=='vault')origin=page
  const top=panel.querySelector('.azCard')?.scrollTop||0
  modal('vault','灵玉匣　·　天珠 '+record.jewels,pack(record,btn),btn('menu','选守将','azPrimary')+btn('start','入阵试剑')+btn('exit','回火山'))
  if(origin!=='menu'||top)panel.querySelector('.azCard').scrollTop=top
 }
 const battleButton=(action,k,label,letter)=>btn(action,icon(k)+'<b>'+label+'</b><kbd>'+letter+'</kbd>','azSkill az'+action)
 function relay(){
  const best=record.chains[g.tier]
  modal('relay','四兽连战','<p>沿用「'+ranks[g.tier].name+'」难度。依次面对烬麟、玄霜螭、雷翎鸾、蚀月魇。每战结束补 20 气血，剑意随身。</p><p>每胜一场照常收取掉落。连胜四场额外得 3 天珠。重试或离开会结束本轮连战，已获宝物仍保留。</p><p>'+(best?'本阶最快 '+(best/1000).toFixed(1)+' 秒':'本阶尚未连破四阵')+'</p>',btn('relayStart','发起连战','azPrimary')+btn('menu','返回'))
 }
 function play(restart=true){
  if(restart){
   g=reset()
   if(run){g.hp=Math.min(run.hp,g.health);g.chi=run.chi}
   sound('draw');info='按住连斩 · '+keepers[boss].tip;infoTime=3
  }
  show('play',`<div class="azBoss"><strong>${keepers[boss].name} <small>Lv.${g.level}</small></strong> <small class="azStage"></small><div><i></i></div></div>
    <div class="azVitals"><span>${run?'连战 '+(boss+1)+'/4':'剑心 '+g.lv+' 重'}</span><b></b><div><i></i></div><div><i></i></div></div>
    ${btn('pause',icon('pause')+'暂停','azPause')}
    <div class="azWarn" role="status"></div><div class="azHint"></div><span class="azImpact"></span><div class="azFracture"></div>
    <div class="azStick" data-abyss="stick"><i></i></div>
    <div class="azKeys"><b>W A S D</b>　移动</div>
    <div class="azSkills">${battleButton('dodge','dodge','闪避','空格')}${battleButton('attack','sword','连斩','J')}${battleButton('special','fire','归元','Q')}</div>`)
  refresh()
 }
 function refresh(){
  const h=g.hazard
  const line=(q,n)=>{panel.querySelector(q).style.transform='scaleX('+n+')'}
  line('.azBoss i',g.enemy/g.total);line('.azVitals div:first-of-type i',g.hp/g.health)
  line('.azVitals div:last-of-type i',g.chi/100)
  find('azStage').textContent=[ '壹','贰','叁'][g.phase]+' · '+stageNames[boss][g.phase]
  panel.querySelector('.azVitals b').textContent=Math.ceil(g.hp)+' / '+g.health
  const warn=find('azWarn'),label=h?ambushes[h.kind].join(' · '):''
  if(warn.textContent!==label)warn.textContent=label
  warn.style.setProperty('--cast',h?clamp(h.age/h.wind):0)
  const impact=find('azImpact')
  impact.textContent=g.damage?'−'+g.damage:''
  impact.style.opacity=clamp(g.impact*5)
  impact.style.marginTop=-38*(1-g.impact/.42)+'px'
  impact.classList.toggle('powerful',g.damage>=30)
  find('azFracture').textContent=g.stagger?'破甲 '+g.stagger.toFixed(1)+' 秒':g.cracks?'完美闪避 '+g.cracks+' / 3':''
  find('azHint').textContent=g.stagger?'破甲 · 攻势 +65%':g.perfect>0?'反击 · 剑意 +33':infoTime>0?info:g.chi===100?'剑意已满 · 可施归元':g.z< -1.8?'近身 · 剑气 +30%':''
  find('azdodge').classList.toggle('isOff',!!g.reload)
  panel.querySelector('.azdodge b').textContent=g.reload?g.reload.toFixed(1):'闪避'
  find('azspecial').classList.toggle('isOff',g.chi<100)
  panel.querySelector('.azspecial b').textContent=g.chi<100?g.chi+'%':'归元'
  el.style.setProperty('--hurt',g.injury*1.96)
 }
 function modal(next,title,text,actions){
  el.style.setProperty('--hurt',0)
  show(next,`<div class="azShade"><div class="azCard" role="dialog" aria-modal="true" aria-label="${title}">
   <small>镇 妖 窟　·　${ranks[g.tier].name}${run?'　·　连战 '+(boss+1)+'/4':''}</small><h2>${title}</h2>${text}<div class="azRow">${actions}</div></div></div>`)
 }
 function pause(){
  if(page!=='play')return
  modal('pause','收剑小憩',lessons,btn('resume','继续','azPrimary')+btn('start',run?'重开连战':'重试')+btn('menu','选难度')+btn('exit','回火山'))
 }
 function result(){
  const win=g.done==='win',k=keepers[boss]
  if(win)celebrate('abyss',k.name+' · '+ranks[g.tier].name,'碎玉 +'+g.loot.shards+'　灵火 +'+coins+(g.loot.gems?'　天珠 +'+g.loot.gems:''))
  const actions=run?(win&&boss<3?btn('continue','下一战 · '+keepers[boss+1].name,'azPrimary'):btn('relayStart','重开连战','azPrimary')):win?btn('next',g.tier===4?'下一位守将':'挑战下一阶','azPrimary')+btn('vault','灵玉匣'):btn('start','再试一剑','azPrimary')+btn('vault','换灵玉')
  const progress=rank(record)>g.lv?'剑心已升至 '+rank(record)+' 重，气血与剑气增强。':rank(record)<6?'再获 '+(6-record.embers%6)+' 灵火，剑心提升。':'剑心已至化境。'
  const why=ambushes[g.lastHit]
  modal(g.done,win?k.name+' · 解印':'收剑，再来一次',win?outcome(record,g,coins,btn)+'<p>'+(run?(boss===3?'四阵全胜 · '+(run.ms/1000).toFixed(1)+' 秒，含连战奖励 3 天珠。':'下一战气血 '+Math.min(g.health,g.hp+20)+'，保留剑意 '+g.chi+'。'):progress)+'</p>':
   `<p>${why?'最后一击是「'+why[0]+'」。'+why[1]+'。':k.tip}</p><p>破除 ${Math.floor(100-100*g.enemy/g.total)}%　·　反击 ${g.parries} 次　·　灵火 +${coins}</p><p>${progress}</p>`,
   actions+btn('menu','选守将')+btn('exit','回火山'))
 }
 function complete(){
  coins=settle(g,state,record)
  if(run&&g.loot){
   run.ms+=g.loot.ms;run.hp=g.hp+20;run.chi=g.chi
   if(boss===3){
    record.jewels+=3;g.loot.gems+=3
    record.chains[g.tier]=Math.min(record.chains[g.tier]||Infinity,run.ms)
   }
  }
  api.save()
  if(g.done!=='win'){sound('fail');result();return}
  g.cut=g.power=g.dash=g.injury=g.flash=g.impact=g.stagger=g.guard=g.stride=0
  g.fallen=0;el.style.setProperty('--hurt',0)
  sound('win')
  show('drop',`<div class="azSpoils"><strong>${g.loot.newGem?keepers[boss].gem+' · 入手':keepers[boss].name+' · 解印'}</strong><span>碎玉 +${g.loot.shards}　灵火 +${coins}${g.loot.gems?'　天珠 +'+g.loot.gems:''}</span></div>${btn('finish','已收取 · 结算','azPause')}`)
 }
 function act(id){
  const [key,num]=id.split('/'),i=Number(num)
  if(id==='exit'){api.exit();return}
  if(id==='sound'){api.toggleMute?.();menu();return}
  if(['attack','dodge','special','stick'].includes(id))return
  sound('tap')
  if(id==='relay'){relay();return}
  if(id==='relayStart'||id==='start'&&run){boss=0;run={hp:Infinity,ms:0,chi:20};el.style.setProperty('--azTone',keepers[0].tone);play();return}
  if(id==='continue'&&run&&boss<3){boss++;el.style.setProperty('--azTone',keepers[boss].tone);play();return}
  if(id==='start')play()
  else if(id==='finish'){g.fallen=3;result()}
  else if(id==='next'){
   if(g.tier===4){boss=(boss+1)%4;mode='normal'}else mode=ranks[g.tier+1].id
   menu()
  }else if(id==='vault')vault()
  else if(key==='wear'||key==='raise'){
   if((key==='wear'?select:refine)(record,i)){
    api.save();sound('bell');vault()
    const b=panel.querySelector('[data-abyss="wear/'+i+'"]')
    b?.focus({preventScroll:true})
   }
  }else if(key==='pick'||key==='hunt'){boss=i;menu()}
  else if(id==='resume')play(false)
  else if(id==='pause')pause()
  else if(id==='help')modal('help',keepers[boss].name+' · 破阵',lessons+'<p>'+keepers[boss].tip+' 每得 6 灵火剑心升一重。落败也保留部分灵火。</p>',btn('start','入阵试剑','azPrimary')+btn('menu','返回'))
  else if(id==='menu')menu()
  else if(ranks.some(r=>r.id===id)){mode=id;menu()}
 }
 function moveStick(e){
  const pad=find('azStick')
  if(!pad)return
  const r=pad.getBoundingClientRect()
  const u=e.clientX-r.x-r.width*.5,v=e.clientY-r.y-r.height*.5,radius=r.width*.34
  const d=Math.max(radius,Math.hypot(u,v))
  x=u/d;z=v/d
  pad.firstChild.style.transform=`translate(${radius*x}px,${radius*z}px)`
 }
 on(el,'click',e=>{
  const id=e.target.closest('[data-abyss]')?.dataset.abyss
  if(id)act(id)
 })
 on(el,'contextmenu',e=>e.preventDefault())
 on(el,'pointerdown',e=>{
  if(page!=='play')return
  let id=e.target.closest('[data-abyss]')?.dataset.abyss
  if(!id&&e.pointerType==='mouse')id=e.button===2?'dodge':'attack'
  if(!['stick','attack','dodge','special'].includes(id))return
  e.preventDefault();el.setPointerCapture(e.pointerId)
  if(id==='stick'){stick=e.pointerId;moveStick(e)}
  if(id==='attack'){holds.add(e.pointerId);attack=true}
  if(id==='dodge')dodge=true
  if(id==='special')special=true
 })
 on(el,'pointermove',e=>{if(stick===e.pointerId)moveStick(e)})
 function release(e){
  holds.delete(e.pointerId)
  if(stick===e.pointerId){
   stick=null;x=z=0
   if(page==='play')find('azStick').firstChild.style.transform=''
  }
 }
 for(const event of ['lostpointercapture','pointercancel','pointerup'])on(el,event,release)
 const accepted=['Escape','KeyP','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyJ','KeyK','Space','KeyQ','KeyL']
 on(window,'keydown',e=>{
  const k=e.code
  if(e.repeat&&k==='Enter')return
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(k==='Enter'&&document.activeElement===el){
   if(page==='pause')play(false);else if(page==='drop')act('finish');else if(page==='relay')act('relayStart');else if(page!=='play')act('start')
   e.preventDefault();return
  }
  if(!accepted.includes(k)||page!=='play'&&k!=='Escape')return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(k==='Escape'||k==='KeyP'){
   if(page==='play')pause()
   else if(page==='pause')play(false)
   else if(page==='help'||page==='vault'||page==='relay')menu()
   else if(page==='drop')act('finish')
   else api.exit()
   return
  }
  if(k==='Space'||k==='KeyK')dodge=true
  if(k==='KeyJ')attack=true
  if(k==='KeyQ'||k==='KeyL')special=true
  keys.add(k)
 },true)
 on(window,'keyup',e=>keys.delete(e.code),true)
 on(window,'blur',pause)
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 const has=(a,b)=>+(keys.has(a)||keys.has(b))
 function tick(dt){
  if(disposed)return
  if(page==='play'){
   const events=advance(g,dt,{x:x+has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),z:z+has('KeyS','ArrowDown')-has('KeyW','ArrowUp'),
    attack:attack||keys.has('KeyJ')||holds.size,dodge,special})
   attack=dodge=special=false
   infoTime-=dt
   for(const key of events){
    sound(({warn:'draw',phase:'bell',fire:'clash',burst:'parry',break:'bell',shelter:'bell'})[key]||key,key==='slash'?.56:.9)
    if(key==='shelter'){info='移星入阵 · 剑意 +28';infoTime=1.08}
    if(key==='phase'){info=keepers[boss].name+' · '+stageNames[boss][g.phase];infoTime=1.5}
    if(key==='burst'){info='归元 · 护体回春';infoTime=1.28}
   }
   refresh()
   if(g.done)complete()
  }
  if(page==='drop'){
   const prev=g.fallen;g.fallen+=dt
   for(const [i,k] of [0.34,.52,.71,.96,1.83].entries())if(prev<k&&g.fallen>=k)sound('note',[2,5,7,9,12][i])
   if(g.fallen>2.65)result()
  }
  world.draw(g,page==='pause'?0:dt,page==='menu'||page==='help'||page==='vault')
 }
 tick.status=()=>({page,mode,boss,relay:!!run,tier:g.tier,level:g.level,fallen:g.fallen,loot:g.loot,hits:g.hits,stagger:g.stagger,hp:g.hp,health:g.health,enemy:g.enemy,total:g.total,phase:g.phase,x:g.x,z:g.z,
   hazard:g.hazard,elapsed:g.elapsed,chi:g.chi,reload:g.reload,parries:g.parries,rank:rank(record),wins:record.wins})
 tick.dispose=()=>{
  if(disposed)return
  disposed=true;ctrl.abort();world.dispose();el.remove()
 }
 menu();tick(0)
 return tick
}
