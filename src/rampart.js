import {celebrate} from './reward.js'
import {advance,battle,threat,danger,changeLine,fitsLine,lines,signs,stages,warnings} from './rampart-rules.js'
import {battleView} from './rampart-battle.js'
import {clamp} from './atlas.js'
const button=(id,label,style='')=>`<button type="button" data-rp="${id}" class="${style}">${label}</button>`
const big=(id,label)=>button(id,label,'rpMain')
const exit=button('exit','返回山海')
const stick=`<div class="rpStick" data-rp="stick"><i></i></div>`
const resetCamera=()=>({yaw:0,pitch:0,zoom:6.2})
const controls=new Set('KeyJ KeyK KeyQ KeyF Space KeyW KeyA KeyS KeyD ArrowUp ArrowDown ArrowLeft ArrowRight Escape KeyP Enter'.split(' '))
const sounds={warn:'bell',cut:'slash',dash:'dodge',parry:'parry',strike:'hit',wound:'clash',kindle:'good',storm:'wind',phase:'bell',heart:'good',seal:'win'}
const stageLabel=(g)=>stages[g.phase]
const integer=v=>Math.floor(v)
const bar=(el,val)=>{el.style.transform=`scaleX(${clamp(val)})`}
const set=(el,v)=>{if(el.textContent!==v)el.textContent=v}
const intro=(title,note,desc,actions)=>`<article class="rpCard"><div class="rpSilk">${note}</div><h2>${title}</h2>${desc}<div class="rpActions">${actions}</div></article>`
function hints(g){
 return `<div class="rpSigns">${signs.map(([name],i)=>`<b class="${i<g.clues?'rpKnown':''}">${name}</b>`).join('')}</div>
 <p>${g.clues<4?`尚缺 ${4-g.clues} 印，集齐方可斩断命核。`:'四道线索已齐。击碎魔甲后，以「归一」斩断命核。'}</p>`
}
function record(g){
 return `<div class="rpRecord">${g.time.toFixed(1)} 秒 &nbsp;·&nbsp; 破招 ${g.parries} 次 &nbsp;·&nbsp; 唤烽 ${g.beacons} 次</div>`
}
function panel(page,g){
 const [place,chapter,perk]=lines[g.line]
 switch(page){
 case 'menu':
  return intro(place,`${chapter}　／　域外天魔`,`<div class="rpVerse">${g.relic?'长明星在手 · ':''}${perk}${g.support?' · '+g.support+' 岛助阵':''}</div>${hints(g)}<div class="rpOath"><b>一击即死</b>　身陨后仅可灵游。</div>`,
   big('start',g.line==='wall'?'登城迎战':'最后一战')+button('watch','巡城')+button('help','剑诀')+exit)
 case 'help':
  return intro('守关剑诀','域外天魔　／　三重魔相',`
   <div class="rpOath">触及魔招即陨落，本轮只能灵游。</div>
   <p>方向键或摇杆移步。按住「斩」连击，剑意满时按「万剑」破甲。出剑时仍会受击。</p>
   <p>离开红纹。金光亮起时按「闪」破招。赤浪到脚下再闪。轮刃停转后，避开三道刃痕。雷狱降下前，移到双环之间。</p>
   <div class="rpList">${signs.map(([n,v],i)=>`<p><b class="${i<g.clues?'rpKnown':''}">${n}</b>　${v}</p>`).join('')}</div>`,
   big('start','迎战')+button('menu','返回'))
 case 'watch':
  return `<div class="rpWatch">${button('menu','返回')}${big('start','迎战')}</div>${stick}
   <div class="rpHow">${place}　·　拖动环视　<span>方向键移步　滚轮推近</span></div>`
 case 'pause':
  return intro('暂歇',`${place}　／　${stageLabel(g)}`,`<p>战斗已暂停，天时仍在流逝。</p>
    <p>避开红纹，金光亮起时按「闪」。触及魔招即身陨，只能灵游。</p>${hints(g)}`,big('resume','继续')+button('exit','撤回山海'))
 case 'need':
  return intro('命核未破',`魔甲已尽　／　线索 ${g.clues} · 4`,`<p>天魔的命核还在跳动。回到山海寻访知情人，集齐四道线索，方能以万剑归一。</p>${hints(g)}${record(g)}`,big('exit','寻访问路'))
 case 'loss':
  return `<div class="rpFarewell" role="status"><small>${place}　／　${warnings[g.fatal][0]}</small><strong>剑折 · 魂游</strong><i>化作一缕灵光，重返山海</i></div>`
 case 'seal':return `<div class="rpFinal"><span>万　剑　归　一</span>${button('skip','略过')}</div>`
 case 'win':
  return intro('长夜既明',`${place}　／　万剑归一`,`<p>天魔散作星尘，崩解止息。城头一缕炊烟升起，有人正准备早饭。</p>${record(g)}`,big('exit','返回山海'))
 case 'play':
  return `<div class="rpPulse" hidden>闪</div><div class="rpHead"><div>域外天魔　<b class="rpPhase"></b><span class="rpArmor"></span></div><div class="rpBar"><i class="rpBoss"></i></div></div>
   <div class="rpPause">${button('pause','暂歇')}</div>
   <div class="rpShift" role="status"></div><div class="rpPrompt"></div>
   <div class="rpFoot"><div class="rpMeter"><b>一击即死</b><span class="rpLife"></span></div><div class="rpBar"><i class="rpCharge"></i></div></div>
   ${stick}<div class="rpWalk">W A S D　／　方向键移步</div>
   <div class="rpPad">${button('dodge','闪<small>空格</small>')}${button('attack','斩<small>按住 J</small>')}${button('special','万剑<small>Q</small>')}</div>
   <div class="rpHeart" hidden>${big('finish','斩断命核　·　归一　F')}</div>`
 }
}
export function rampart(root,s,api){
 const host=document.createElement('section')
 host.className='rpArena';host.tabIndex=-1
 host.innerHTML='<div class="rpPanel"></div>'
 root.append(host)
 const ui=host.querySelector('.rpPanel')
 const view=battleView(host,s)
 const init=()=>({...battle(fitsLine(api.line),api.clues||0,api.stage||0),relic:!!s.modes.fronts?.relic,support:s.modes.fronts?.sites.filter(q=>q.result==='saved').length||0})
 let g=init(),page='',elements={},camera=resetCamera(),stopped=false
 const abort=new AbortController(),keys=new Set()
 const bind=(el,name,fn,capture=false)=>el.addEventListener(name,fn,{signal:abort.signal,capture})
 let shift=0,joy=null,held=null,drag=null,once={}
 const sound=(name)=>{if(name&&!api.muted)api.sfx?.(name)}
 function clear(){
  keys.clear();joy=held=drag=null;once={}
  const knob=ui.querySelector('.rpStick i')
  if(knob)knob.style.transform=''
 }
 function show(to){
  if(to==='win'&&page==='seal')celebrate('siege','剑气长城 · 万剑归一',g.time.toFixed(1)+' 秒　·　破招 '+g.parries+' 次　·　唤烽 '+g.beacons+' 次')
  clear()
  page=to;host.dataset.screen=page
  ui.innerHTML=panel(page,g)
  elements={}
  if(page==='play'){
   for(const name of ['Shift','Armor','Phase','Boss','Pulse','Prompt','Life','Charge','Heart','Pad'])
    elements[name]=ui.querySelector('.rp'+name)
   elements.jump=ui.querySelector('[data-rp=dodge]')
   elements.storm=ui.querySelector('[data-rp=special]')
   hud()
  }
  host.focus({preventScroll:true})
 }
 function action(id){
  if(stopped||page==='loss')return
  if(id==='start'&&!['menu','help','watch'].includes(page))return
  if(id==='exit'){api.exit();return}
  if(id==='start'||id==='watch'||id==='menu'){
   if(id==='start')sound('wind')
   camera=resetCamera();shift=0
   g=init();show(id==='start'?'play':id);return
  }
  if(id==='skip'&&page==='seal'){g.slain=3.8;show('win')}
  if(id==='help'||id==='pause')show(id)
  if(id==='resume')show('play')
  if(['attack','special','dodge','finish'].includes(id)&&page==='play')once[id]=true
 }
 function escape(){
  action(({play:'pause',pause:'resume',watch:'menu',menu:'exit',win:'exit',seal:'skip'})[page]||'menu')
 }
 bind(window,'keydown',e=>{
  if(!controls.has(e.code)||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.target?.matches?.('.rpArena button')&&['Space','Enter'].includes(e.code))return
  e.preventDefault();e.stopPropagation()
  if(e.repeat||page==='loss')return
  if(e.code==='Escape'||(e.code==='KeyP'&&['play','pause'].includes(page))){escape();return}
  if(e.code==='Enter'){
   if(page==='play'&&g.broken)action('finish')
   else if(page!=='play')action(({win:'exit',seal:'skip',pause:'resume',need:'exit'})[page]||'start')
   return
  }
  keys.add(e.code)
  if(page==='play')action(({KeyJ:'attack',KeyQ:'special',KeyF:'finish',Space:'dodge',KeyK:'dodge'})[e.code])
  if(page==='watch'&&e.code==='Space')once.dodge=true
 },true)
 bind(window,'keyup',e=>{if(controls.has(e.code)){keys.delete(e.code);e.stopPropagation()}},true)
 bind(window,'blur',clear)
 bind(document,'visibilitychange',clear)
 bind(host,'click',e=>{
  const id=e.target.closest('[data-rp]')?.dataset.rp
  if(id&&(!['attack','special','dodge'].includes(id)||!e.detail))action(id)
 })
 bind(host,'pointerdown',e=>{
  const el=e.target.closest('[data-rp]'),id=el?.dataset.rp
  if(!id&&page==='watch'){
   host.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};return
  }
  if(!['attack','special','dodge','stick'].includes(id))return
  e.preventDefault()
  el.setPointerCapture(e.pointerId)
  if(id==='stick'){
   const b=el.getBoundingClientRect()
   joy={id:e.pointerId,ox:b.x+b.width/2,oy:b.y+b.height/2,r:b.width*.35,x:0,z:0}
   track(e)
  }else{
   if(id==='attack')held=e.pointerId
   action(id)
  }
 })
 function track(e){
  if(joy?.id===e.pointerId){
   const x=(e.clientX-joy.ox)/joy.r,z=(e.clientY-joy.oy)/joy.r,k=Math.max(1,Math.hypot(x,z))
   joy.x=x/k;joy.z=z/k
   ui.querySelector('.rpStick i').style.transform=`translate(${joy.x*joy.r}px,${joy.z*joy.r}px)`
  }
  if(drag?.id===e.pointerId){
   camera.yaw=clamp(camera.yaw-(e.clientX-drag.x)*.006,-1.35,1.35)
   camera.pitch=clamp(camera.pitch+.005*(e.clientY-drag.y),-.46,1.17)
   drag.x=e.clientX;drag.y=e.clientY
  }
 }
 bind(host,'pointermove',track)
 bind(host,'wheel',e=>{if(page==='watch')camera.zoom=clamp(camera.zoom+e.deltaY*.005,3.2,9.5)})
 const release=e=>{
  if(joy?.id===e.pointerId){joy=null;ui.querySelector('.rpStick i').style.transform=''}
  if(drag?.id===e.pointerId)drag=null
  if(held===e.pointerId)held=null
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])bind(host,event,release)
 function hud(){
  const el=elements
  const h=g.hazard
  set(el.Shift,shift>0?(g.line==='sword'?'退守剑阁　·　剑威提升四成':g.line==='forge'?'退守炉火　·　剑意持续凝聚':'守住长城'):'')
  set(el.Armor,String(g.boss));set(el.Phase,stageLabel(g))
  set(el.Life,`剑意 ${integer(g.charge)}%　·　破招 ${g.parries}`)
  bar(el.Charge,g.charge/100);bar(el.Boss,g.boss/g.total)
  el.jump.classList.toggle('rpDim',g.evade>0)
  el.storm.classList.toggle('rpBright',g.charge===100)
  el.Heart.hidden=!g.broken
  el.Pad.hidden=g.broken
  const gap=threat(g),warn=h&&!h.hit&&gap>=0
  const atRisk=warn&&(h.kind==='tide'||h.forms.some(f=>danger(f,g.x,g.z)))
  const pulse=!!(atRisk&&gap<=.355&&!g.evade)
  if(pulse&&!h.cued){sound('draw');h.cued=true}
  el.Pulse.hidden=!pulse
  el.jump.classList.toggle('rpFlash',pulse)
  const advice=g.broken?'魔甲已尽　·　命核显现':
    g.perfect?'破招　·　乘隙追击':warn?atRisk?warnings[h.kind].join('　·　'):warnings[h.kind][0]+'　·　静候落招':
    g.kindled?'烽火燃起　·　剑意凝聚':g.special?'万剑齐发':g.charge===100?'剑意满　·　可施万剑':
    g.time<1.5?'按住「斩」连续出剑':''
  set(el.Prompt,advice)
  el.Prompt.classList.toggle('rpWarning',!!atRisk&&!g.perfect)
  el.Prompt.style.setProperty('--left',warn?clamp(gap/(h.wind+(h.kind==='tide'?1:0))):0)
  el.Prompt.classList.toggle('rpReady',pulse)
 }
 const on=(a,b)=>keys.has(a)||keys.has(b)?1:0
 function tick(dt){
  if(stopped)return
  g.stage=api.stage||0
  dt=Math.max(0,Math.min(dt,.15))
  if(g.end!=='win'&&g.end!=='loss'){
   const changed=changeLine(g,api.line)
   const clues=clamp(api.clues||0,0,4)
   if(changed||clues!==g.clues){
    g.clues=clues
    if(changed){shift=3.45;sound('bell')}
    if(page==='need'&&clues===4){g.end='';show('play')}
    else if(page!=='play')show(page)
   }
  }
  if(page==='play'||page==='watch'){
   shift=Math.max(0,shift-dt)
   const input={
    x:joy?.x??(on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')),
    z:joy?.z??(on('KeyS','ArrowDown')-on('KeyW','ArrowUp')),
    attack:keys.has('KeyJ')||held!==null,...once
   }
   once={}
   for(const event of advance(g,dt,input,page==='watch'))sound(sounds[event])
   if(g.end==='win'){
    g.dash=g.slash=g.special=g.wound=g.perfect=g.walk=g.kindled=0
    if(api.win()===false){api.exit();return}
    show('seal')
   }else if(g.end==='loss'){
    g.walk=g.slash=g.dash=g.special=g.kindled=0
    show('loss');api.fall(g.fatal);sound('fail')
   }else if(g.end){sound('bell');show(g.end)}
   else if(page==='play')hud()
  }else if(page==='loss'){
   g.dispersal+=dt;g.wound=Math.max(0,g.wound-dt)
  }else if(page==='seal'){
   g.slain+=dt
   if(g.slain>=3.8)show('win')
  }
  view.draw(g,dt,page,camera)
 }
 tick.status=()=>({kind:'rampart',page,mode:page,...g,timing:threat(g),...view.stats()})
 tick.stop=()=>{
  if(stopped)return
  stopped=true;abort.abort();clear();view.stop();host.remove()
 }
 show('menu');tick(0)
 return tick
}
