import {celebrate} from './reward.js'
import {fight,intent,stepFight,meeting,nextSeat,opponents,reportField,teaching} from './sword-field.js'
import {rivals} from './sword-rules.js'

const actions={KeyK:'cut',KeyJ:'guard',KeyL:'dash',Space:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyQ:'moon'}
const axes={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]}
const words={cut:'连斩',guard:'格挡',dash:'闪身',moon:'明月'}
const icons={cut:'blade',guard:'target',dash:'wind',moon:'night'}
const audio={cut:'slash',impact:'impact',moonHit:'clash',hurt:'impact',guard:'clash',parry:'parry',dash:'dodge',moon:'draw',sweep:'slash',bind:'clash',evade:'wind'}
const titles=rivals.map(r=>r.name)
const amount=n=>Number.isSafeInteger(n)&&n>0?n:0
const help=`<div class="swHow">
  <p><b>走位</b>　摇杆或 WASD 移动，自动面向剑友。</p>
  <p><b>连斩 K</b>　靠近后按住。对手蓄势时正面封剑，绕后可破。</p>
  <p><b>格挡 J</b>　按住挡红招。剑光将满再按可弹剑。</p>
  <p><b>闪身 L</b>　金圈不可挡。按方向闪出，也可按空格。</p>
  <p><b>明月 Q</b>　第三斩命中、绕后、闪招各得一光，弹剑得两光。三光可放剑气。</p></div>`
const buttons=`<div class="swControls">
  <div class="swStick" data-pad role="group" aria-label="移动摇杆"><i></i><b></b></div>
  <div class="swFieldKeys"><span>W A S D　走位</span>左键连斩　右键格挡　空格闪身</div>
  <div class="swTech"></div>
 </div>`
function padHTML(icon){
 return Object.entries(words).map(([k,label],i)=>`<button type="button" data-skill="${k}" aria-label="${label}"><i>${icon(icons[k])}</i>${label}<kbd>${'KJLQ'[i]}</kbd></button>`).join('')
}
export function bout({api,ui,put,popup,btn,choice,top,pace,getSlow,setRound,screen,signal}){
 const record=api.progress,held=new Map()
 let g=null,stick=null,ended=false,els={}
 function clear(){held.clear();stick=null}
 function setup(){
  clear();setRound(null)
  const label=record.fieldCoach?'温习身法':'身法教学'
  const meetingReady=opponents.some((_,i)=>amount(record['fieldWin'+i])>0)
  const extra=meetingReady?btn('meeting','<b>剑会</b><span>三席连战 · 延续剑意</span><small>'+amount(record.meetingWins)+' 胜</small>','swMeet'):''
  popup('field','海上试剑',`<p>走位、连斩、格挡和闪身。可选慢拍，随时暂停。</p>
   <div class="swOpponents">${opponents.map((o,i)=>btn('live'+i,`<b>${rivals[i].name}</b><span>${o.note}</span><small>${amount(record['fieldWin'+i])} 胜</small>`)).join('')}${extra}</div>
   <p>红色剑路可以挡，金色剑浪须避开。三光聚齐可唤明月。</p>`,
   btn('menu','返回')+pace()+choice(label,'coach'),'照雪剑屿　·　自由对战')
 }
 function start(next){
  clear();ended=false
  g=next
  setRound(g)
  api.sfx('draw')
  show()
 }
 function show(){
  clear()
  put('fight',top(true)+`<div class="swBars">
    <div>旅人 <small></small><i><b></b></i></div>
    <div><small></small> ${titles[g.foe]}<i><b></b></i></div>
   </div>
   <div class="swCoach" role="status"><b></b><span></span></div>
   <div class="swCall"></div>
   <div class="swLight" aria-label="积光"><i></i><i></i><i></i></div>${buttons}`)
  const node=sel=>ui.querySelector(sel)
  node('.swTech').innerHTML=padHTML(api.icon)
  els={bars:[...ui.querySelectorAll('.swBars>div')].map(d=>[d.querySelector('small'),d.querySelector('b')]),
   heading:node('.swCoach b'),subtitle:node('.swCoach span'),lights:[...ui.querySelectorAll('.swLight i')],
   caption:node('.swCall'),nub:node('.swStick b'),pad:node('.swStick'),
   keys:Object.fromEntries([...ui.querySelectorAll('[data-skill]')].map(b=>[b.dataset.skill,b]))}
  draw()
 }
 function set(el,value){if(el.textContent!==value)el.textContent=value}
 function draw(){
  const {p,e}=g
  for(let n=0;n<2;n++){
   const a=n?e:p,[label,bar]=els.bars[n]
   set(label,a.hp+' / '+a.max)
   bar.style.width=a.hp*100/a.max+'%'
  }
  const q=e.pose==='wind'?e.foot:null
  let name='',hint=''
  if(g.coach){
   name=g.done?'身法初成':'身法　'+(g.lesson+1)+' / 5'
   hint=teaching[g.lesson]||''
   if(g.lesson===2&&e.pose!=='wind')hint='收剑。准备格挡。'
   if(g.lesson===3&&e.pose!=='wind')hint='准备闪身，等金圈出现。'
  }else if(q){
   name=q.name;hint=q.hint
  }else if(e.pose==='stun'||e.pose==='open'){
   name=e.pose==='stun'?'破势':'空隙';hint='近身连斩'
  }else if(g.clock<1.04){name=g.meeting?'剑会 · 第'+['一','二','三'][g.foe]+'席':'起剑';hint='靠近剑友，按住连斩'}
  set(els.heading,name);set(els.subtitle,hint)
  els.heading.style.color=q?q.crush?'#ffdf94':'#ffc2aa':'#fff1c7'
  set(els.caption,g.notice>0?g.title:'')
  els.caption.dataset.tone=g.shade
  els.lights.forEach((el,n)=>el.classList.toggle('lit',n<g.motes))
  els.keys.moon.classList.toggle('swReady',g.motes===3)
  els.keys.moon.setAttribute('aria-disabled',String(g.motes<3))
  els.keys.dash.classList.toggle('swSpent',p.dashCd>.12)
  els.keys.dash.style.setProperty('--cool',(p.dashCd/1.15*100).toFixed(1)+'%')
  for(const [key,el] of Object.entries(els.keys)){
   el.classList.toggle('swHolding',p.pose===key)
   el.classList.toggle('swTeach',g.coach&&key===['','cut','guard','dash','moon'][g.lesson])
  }
 }
 function pause(){
  clear()
  popup('fightpause','剑归鞘',help,btn('field',g.meeting?'离席':'换剑友')+btn('again',g.meeting?'重开剑会':'重来')+choice('继续','resume'),g.coach?'身法教学':'海上试剑　·　'+titles[g.foe])
 }
 function result(){
  clear();ended=true
  const {coach,foe,win}=g
  const key='fieldWin'+foe,best='fieldBest'+foe
  if(coach)record.fieldCoach=true
  else if(win){
   record[key]=amount(record[key])+1
   const remaining=g.p.hp
   record[best]=Math.max(amount(record[best]),remaining)
   if(g.meeting&&foe===2)record.meetingWins=amount(record.meetingWins)+1
  }
  api.save()
  api.sfx(win?'win':'fail')
  if(win)celebrate('sword',coach?'身法初成':g.meeting&&foe===2?'三席皆胜':'胜过'+titles[foe],'击中 '+g.hits+'　·　弹剑 '+g.parries+'　·　踏浪 '+g.dodges)
  if(g.meeting&&win&&foe<2){
   popup('fightend','下一席 · '+titles[foe+1],`<p>胜过${titles[foe]}。余剑意 <b>${g.p.hp} / ${g.p.max}</b>　积光 <b>${g.motes} / 3</b></p>
   <div class="swOpponents">${btn('tea','<b>煮茶</b><span>恢复六点剑意</span><small>至 '+Math.min(g.p.max,g.p.hp+6)+'</small>')}${btn('tide','<b>引潮</b><span>积光补满，开局可唤明月</span>')}</div>`,btn('field','离席'),'照雪剑会')
   return
  }
  const title=g.meeting&&win?'三席皆胜':coach?'身法初成':win?'胜过'+titles[foe]:'下回再会'
  let actions=btn('menu','回试剑台')
  if(coach)actions+=choice('挑战照溪','live0')
  else if(win&&foe<2)actions+=btn('field','换剑友')+choice('挑战'+titles[foe+1],'live'+(foe+1))
  else actions+=btn('field','换剑友')+choice(g.meeting?'重开剑会':'再来','again')
  popup('fightend',title,`<p>${reportField(g)}</p>${win&&!coach&&!g.meeting&&amount(record[key])===1?'<p>换剑友时，可加入三席连战的「剑会」。</p>':''}
   <div class="swFieldLog"><span>击中 <b>${g.hits}</b></span><span>弹剑 <b>${g.parries}</b></span><span>踏浪 <b>${g.dodges}</b></span><span>明月 <b>${g.spells}</b></span></div>
   ${win&&!coach?`<p>余剑意 ${g.p.hp} / ${g.p.max}　最佳 ${amount(record[best])} / ${g.p.max}</p>`:''}`,actions,'照雪剑屿　·　'+(coach?'身法教学':'海上试剑'))
 }
 function click(k){
  if(k==='field'){setup();return true}
  if(k==='meeting'){
   popup('meeting','三席剑会','<p>依次挑战照溪、惊弦、流霜。三席共用剑意与积光，胜一席可以<b>煮茶恢复</b>或<b>引潮满光</b>。</p><p>落败或离席后，从第一席重新开始。已赢的场次会记入战绩。</p>',btn('field','返回')+pace()+choice('赴剑会','meetStart'),'照雪剑屿')
   return true
  }
  if(k==='meetStart'){start(meeting(getSlow()));return true}
  if(k==='tea'||k==='tide'){
   const next=nextSeat(g,k)
   if(next)start(next)
   return true
  }
  if(k==='coach'||/^live[012]$/.test(k)){start(fight(k==='coach'?0:+k.slice(-1),{slow:getSlow(),coach:k==='coach'}));return true}
  if(!screen().startsWith('fight'))return false
  if(k==='again')start(g.meeting?meeting(getSlow()):fight(g.foe,{slow:getSlow(),coach:g.coach}))
  else if(k==='pause')pause()
  else if(k==='resume')show()
  else return false
  return true
 }
 function press(id,key){
  if(typeof key==='string'&&!held.has(id))intent(g,key)
  held.set(id,key)
 }
 const live=()=>screen()==='fight'
 function keydown(e){
  if(!live())return false
  const key=e.code
  if(key==='KeyP'||key==='Escape'){
   e.preventDefault()
   if(!e.repeat)pause()
   return true
  }
  const cmd=axes[key]||actions[key]
  if(!cmd)return false
  e.preventDefault()
  if(!e.repeat)press(key,cmd)
  return true
 }
 window.addEventListener('keyup',e=>held.delete(e.code),{signal})
 function drag(e){
  if(stick?.id!==e.pointerId)return
  const dx=e.clientX-stick.x,dz=e.clientY-stick.y
  const len=Math.hypot(dx,dz),r=Math.max(stick.r,len)
  const x=len<4?0:dx/r,z=len<4?0:dz/r
  els.nub.style.transform='translate('+x*stick.r+'px,'+z*stick.r+'px)'
  held.set(e.pointerId,[x,z])
 }
 function release(e){
  held.delete(e.pointerId)
  if(stick?.id===e.pointerId){
   stick=null
   if(els.nub)els.nub.style.transform=''
  }
 }
 ui.addEventListener('pointerdown',e=>{
  if(!live())return
  const button=e.target.closest('button')
  let key=button?.dataset.skill
  if(button&&!key)return
  if(e.target.closest('[data-pad]')){
   const b=els.pad.getBoundingClientRect()
   stick={id:e.pointerId,x:b.x+b.width*.5,y:b.y+b.height*.5,r:b.width*.327}
   drag(e)
  }else{
   if(!key&&e.pointerType==='mouse')key=e.button===2?'guard':'cut'
   if(!key)return
   press(e.pointerId,key)
  }
  ui.setPointerCapture(e.pointerId)
  e.preventDefault()
 },{signal})
 ui.addEventListener('click',e=>{
  const command=e.target.closest('[data-skill]')?.dataset.skill
  if(live()&&command&&e.detail===0)intent(g,command)
 },{signal})
 ui.addEventListener('contextmenu',e=>{if(live())e.preventDefault()},{signal})
 ui.addEventListener('pointermove',drag,{signal})
 for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(name,release,{signal})
 function tick(dt){
  if(!live()||ended)return
  const keys={x:0,z:0}
  for(const action of held.values()){
   if(typeof action==='string')keys[action]=true
   else{keys.x+=action[0];keys.z+=action[1]}
  }
  const foot=Math.floor(g.p.walk/Math.PI),{x,z}=g.p
  stepFight(g,dt,keys)
  if(Math.floor(g.p.walk/Math.PI)!==foot&&Math.hypot(g.p.x-x,g.p.z-z)>.001)api.sfx('stone',.56)
  for(const {kind,value} of g.events){
   const sound=audio[kind]
   if(sound)api.sfx(sound,kind==='cut'?.61+.16*value:kind==='bind'?.5:.86)
  }
  draw()
  if(g.finished>.96)result()
 }
 return {tick,click,keydown,pause}
}
