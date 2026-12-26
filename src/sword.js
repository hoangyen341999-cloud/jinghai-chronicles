import {celebrate} from './reward.js'
import {bout} from './sword-bout.js'
import {arena} from './sword-world.js'
import {stances,rivals,names,begin,answer,advance,feedback} from './sword-rules.js'

const num=n=>Number.isSafeInteger(n)&&n>0?n:0
const options={lesson:'学剑入门',drill:'自由练习',exam:'出师考核',duel:'拆招对战'}

export function mount(host,api){
 const record=api.progress,ctrl=new AbortController(),signal=ctrl.signal
 const root=document.createElement('section')
 root.className='swordHall';root.tabIndex=-1
 host.append(root)
 const {icon}=api,canFly=api.hangArt!==false
 root.innerHTML='<div class="swGarden"></div><div class="swFront"></div>'
 const garden=root.firstElementChild,ui=root.lastElementChild
 if(api.images?.moon?.src)garden.style.backgroundImage='url("'+api.images.moon.src+'")'
 const game=arena(garden,api)
 let stillWidth=0,stillHeight=0,round=null,screen='',slow=!!record.slow,muted=api.muted,turnKey='',ended=false,frame,previous,t=0
 const btn=(k,label,cls='',ic='')=>`<button type="button" data-sw="${k}" class="${cls}">${ic?icon(ic):''}${label}</button>`
 const sound=()=>btn('sound',`<span class="swSR">${muted?'开启声音':'静音'}</span>`,'swRound',muted?'mute':'sound')
 const top=(live=false)=>`<header class="swTop">${btn(live?'pause':'exit',live?'暂停':canFly?'回剑屿':'回书院','',live?'pause':'back')}<div>${!live&&canFly?btn('titan','镇岳天隙','swTitanWay','blade'):''}${live?'':btn('story','剑谱','','book')}${sound()}</div></header>`
 const choice=(label,k)=>btn(k,label,'swGold')
 const controls=()=>`<div class="swActions">${stances.map((s,i)=>btn('key'+i,`<b>${s.verb}</b><span>${s.move}<small>${['应直刺','破蓄势','避横扫'][i]}</small></span><kbd>${s.key}</kbd>`)).join('')}</div>`
 function put(mode,html){
  screen=mode;root.dataset.page=mode;ui.innerHTML=html
  root.focus({preventScroll:true})
 }
 function menu(){
  round=null
  const first=record.qualified?'':record.lesson?'exam':'lesson'
  const texts=[record.lesson?'温习三式':'逐招引导',record.best?'连应 '+num(record.best)+' 式':'拆招慢练',record.qualified?'已获剑印':'通过可御剑',record.wins?'已胜 '+num(record.wins)+' 场':'三位剑客']
  put('menu',top()+`<div class="swTitle"><span>照雪剑屿　·　剑修</span><h1>试剑台</h1></div>
   <div class="swChoices"><nav>${btn('field','海上试剑','swEnter','blade')}${btn('mech','偃师擂台','swMech','target')}${record.qualified&&canFly?btn('fly','御剑出发','swSword','wind'):''}</nav>
   <div>${Object.entries(options).map(([k,label],i)=>btn(k,`<span>${label}<small>${texts[i]}</small></span>`,k===first?'swGold':'',['leaf','target','medal','blade'][i])).join('')}</div></div>`)
 }
 function popup(name,title,body,buttons,kicker='试剑台'){
  put(name,`<div class="swShade"><div class="swCard" role="dialog" aria-modal="true" aria-label="${title}">
    <small>${kicker}</small><h2>${title}</h2>${body}<div class="swFoot">${buttons}</div>
    </div></div>`)
 }
 const primer=()=>`<div class="swGuide">${stances.map(s=>`<div><b style="color:${s.color}">${s.name}</b>${icon('arrow')}<span>${s.move}</span><kbd>${s.key}</kbd></div>`).join('')}</div>`
 const pace=()=>btn('pace',slow?'慢拍 · 已开启':'正常节奏','swSpeed','wind')
 function story(){
  popup('story','舞与剑',`<blockquote>来如雷霆收震怒，罢如江海凝清光。</blockquote>
   <p>唐代大历二年，杜甫看李十二娘舞《剑器》，问起传承，得知她是公孙大娘的弟子。他在《观公孙大娘弟子舞剑器行》序里，写下两代舞者的故事。</p>
   <p>试剑台把诗中的动与静，化为出手和收势。三式、剑客和御剑皆为书院虚构。</p>${primer()}<p>金色区间内应招可积一光，满三光时多削两点剑意。格挡或跃起成功后，趁空隙再按一次突刺。</p>`,
   btn('menu','返回')+choice('跟着练','lesson'),'唐　·　杜甫')
 }
 function configure(mode){
  const back=btn('menu','返回')
  if(mode==='drill'){
   popup('drill','自由练习',`<p>挑一种来势，反复拆解。随时暂停收剑，不计胜负。</p>${primer()}
    <div class="swSelect">${stances.map((s,i)=>btn('drill'+i,s.name)).join('')}${choice('混合','drillAll')}</div>`,back+pace())
  }else if(mode==='exam'){
   popup('exam','六式出师',`<p>六式中应对至少 <b>五式</b>，并完成至少 <b>一次追击</b>，即可获得凌云剑印。</p>${primer()}<p>看清来势，光点走到尽头前应招。格挡或跃起后，等「追击」出现再点突刺。慢拍也能出师。</p>`,back+pace()+choice('开始考核','test'))
  }else{
   popup('duel','挑一位剑友',`<p>每次应对或追击都会削去对方的剑意。积满三次金光，多削两点。剑意先尽的一方落败。</p>
   <div class="swOpponents">${rivals.map((q,i)=>btn('foe'+i,`<b>${q.name}</b><span>${q.motto}</span><small>${num(record['win'+i])} 胜</small>`)).join('')}</div>
   <p>格挡、跃起后可追击。金光可换回气或飞星。虚招出现时，等第二拍再还手。</p>`,back+pace())
  }
 }
 function start(mode,focus=-1,foe=0){
  round=begin(mode,{slow,focus,foe})
  showRound()
 }
 function showRound(){
  turnKey=''
  put('play',top(true)+`<div class="swInfo"></div><div class="swPrompt" role="status" aria-live="polite"></div>
  <div class="swBase"><p></p><div class="swTime"><i></i></div>${controls()}</div>`)
  previous=performance.now()
  redraw()
 }
 function pause(){
  if(screen==='fight'){field.pause();return}
  if(screen!=='play')return
  const drill=round.mode==='drill'
  popup('pause','剑归鞘',`<p>已应 ${round.hits} 式　追击 ${round.counters} 次　最佳连应 ${round.best} 式</p>${primer()}<p>${drill?'自由练习可随时结束。':feedback(round)}</p>`,btn('menu',drill?'结束练习':'回试剑台')+btn('again','重来')+choice('继续','resume'),names[round.mode])
 }
 function conclude(){
  const g=round,{mode,win}=g
  const test=mode==='exam',duel=mode==='duel',lesson=mode==='lesson'
  const first=test&&win&&!record.qualified
  if(first){record.qualified=true;api.qualify()}
  if(lesson)record.lesson=true
  if(test)record.examBest=Math.max(num(record.examBest),g.hits)
  if(duel&&win){
   record.wins=num(record.wins)+1
   const key='win'+g.foe
   record[key]=num(record[key])+1
  }
  api.save();api.sfx(win?'win':'fail')
  const title=lesson?'三式初成':duel?win?'胜过'+rivals[g.foe].name:'惜败一招':win?first?'凌云剑印':'六式出师':'再试一次'
  if(win)celebrate('sword',title,'应对 '+g.hits+' / '+g.n+'　·　追击 '+g.counters+' 次')
  const msg=test&&win&&!canFly?'剑印已存。开启三维模式后，可在书院「行游」御剑。':first?'今后可以御剑飞行了。在书院打开「行游」，随时可唤剑。':test&&!win?g.hits<5?'还差 '+(5-g.hits)+' 式'+(g.counters?'。':'和一次追击。'):'还差一次追击。':lesson?'下一步可以慢练，也可以直接考核。':''
  const log=g.log.map(x=>`<span class="sw-${x.mark}" title="${stances[x.type].name}">${x.mark==='miss'?'失':stances[x.type].verb}${x.counter?'<sup>+</sup>':''}</span>`).join('')
  const retry=btn('again',lesson?'再学一次':'再来')
  let actions=btn('menu','回试剑台')
  if(lesson)actions+=btn('drill','自由练习')+choice('出师考核','exam')
  else if(test&&win)actions+=canFly?choice('御剑出发','fly'):choice('回书院','exit')
  else if(!win)actions+=btn('fix','专练弱项')+choice('再来','again')
  else actions+=retry+choice('换个对手','duel')
  popup('result',title,`<div class="swLog">${log}</div>
  <p>应对 ${g.hits} / ${g.n} 式　追击 ${g.counters} 次　金光 ${g.perfect} 次</p>
  ${msg?'<p><b>'+msg+'</b></p>':''}<p>${feedback(g)}</p>`,actions,names[mode])
 }
 function saveBest(){
  if(round.best>num(record.best)){record.best=round.best;api.save()}
 }
 function redraw(){
  const g=round
  if(!g||screen!=='play')return
  const {phase,mode,next,n}=g,q=stances[next],lesson=mode==='lesson',duel=mode==='duel'
  const timer=ui.querySelector('.swTime')
  const active=phase==='tell'||phase==='opening'
  timer.style.visibility=active&&!lesson?'visible':'hidden'
  timer.firstElementChild.style.transform='scaleX('+g.time/g.seconds+')'
  const key=[phase,n,g.event,next,g.mistakes.join('.'),g.counters].join('/')
  if(turnKey===key)return
  turnKey=key
  const foe=rivals[g.foe],guide=lesson||mode==='drill'||duel&&g.foe===0
  const bar=(name,hp,total)=>`<div>${name}　${hp} / ${total}<div><i style="width:${100*hp/total}%"></i></div></div>`
  const field=ui.querySelector('.swInfo')
  field.innerHTML=duel?`<div class="swHp">${bar('旅人',g.me,foe.me)}${bar(foe.name,g.enemy,foe.hp)}</div>`:
   mode==='exam'?`考核　${Math.min(6,n+1)} / 6　·　应对 ${g.hits}${g.hits>=5?' ✓':' / 5'}　·　追击 ${g.counters}${g.counters?' ✓':' / 1'}`:
   lesson?`学剑　${n+1} / 3　·　不限时`:`自由练习　·　连应 ${g.chain} 式`
  let heading=g.event,color='#ffe3a1',hint='',light=-1
  if(phase==='ready'){heading='起势';hint=lesson?'看对手的剑，跟着亮起的招式走。':'光点到头前应招，落在金区可积光。'}
  else if(phase==='tell'){
   heading=q.name;color=q.color
   hint=guide?q.hint:q.read
   if(guide)light=next
  }else if(phase==='feint'){heading='虚招';hint='等下一拍，再看剑锋。'}
  else if(phase==='opening'){
   heading='追击';hint=duel&&g.charge?'用金光换招，或突刺留光。':'现在点「突刺」，再进一剑。';light=1
  }else if(g.pose==='stagger'){
   hint=q.name+'宜用「'+q.move+'」。'+(lesson?'再来一次。':'')
   color='#ffb59e'
  }else if(phase==='recover'){hint='准备接下一式。'}
  else if(g.pose==='heal'){hint='恢复一点剑意。'}
  else if(g.pose==='jump'||g.pose==='block'){hint=duel&&!g.enemy?'对手剑意已尽。':'稍候，准备追击。'}
  else hint=duel?'对手剑意 −'+g.loss:'剑已收稳，留意下一式。'
  if(g.event==='再按一次「突刺」')hint=g.event
  ui.querySelector('.swPrompt').innerHTML=`<strong style="color:${color}">${heading}</strong>${duel||mode==='drill'?'<small>连应 '+g.chain+' 式　积光 '+g.charge+' / 3</small>':''}`
  ui.querySelector('.swBase p').textContent=hint
  ui.querySelectorAll('.swActions button').forEach((b,i)=>{
   const fork=duel&&phase==='opening'
   const primary=fork?['回气','突刺','飞星'][i]:stances[i].move
   const sub=fork?[(g.me===foe.me?'已满':'用一光'), '不耗光', '用二光'][i]:['应直刺','破蓄势','避横扫'][i]
   const enabled=active&&(!fork||i===1||i===0&&g.me<foe.me&&g.charge>=1||i===2&&g.charge>=2)
   b.querySelector('b').textContent=fork?['养','刺','斩'][i]:stances[i].verb
   b.querySelector('span').innerHTML=primary+'<small>'+sub+'</small>'
   b.classList.toggle('swLit',i===light)
   b.setAttribute('aria-disabled',String(!enabled))
  })
  saveBest()
 }
 function use(i){
  if(screen!=='play'||!answer(round,i))return
  api.sfx(round.pose==='stagger'?'impact':i===0?'parry':i===2?'dodge':'slash',.86);redraw()
 }
 const field=bout({api,ui,put,popup,btn,choice,top,pace,getSlow:()=>slow,setRound:g=>{round=g},screen:()=>screen,signal})
 function click(k){
  if(!k||ended)return
  if(k.startsWith('key')){use(+k.slice(3));return}
  if(field.click(k))return
  api.sfx(k==='exit'?'sheath':'tap')
  if(k==='mech'||k==='titan'){api.exit(k);return}
  if(k==='exit'||k==='fly'){api.exit(k==='fly'?'fly':undefined);return}
  if(k==='menu')menu()
  else if(k==='sound'){
   api.toggleMute();muted=!muted
   ui.querySelector('[data-sw="sound"]').outerHTML=sound()
  }else if(k==='lesson')start(k)
  else if(k==='story')story()
  else if(k==='exam'||k==='drill'||k==='duel')configure(k)
  else if(k==='test')start('exam')
  else if(k==='pace'){
   slow=!slow;record.slow=slow;api.save()
   ui.querySelector('[data-sw="pace"]').outerHTML=pace()
  }else if(k.startsWith('drill'))start('drill',k==='drillAll'?-1:+k.slice(-1))
  else if(k.startsWith('foe'))start('duel',-1,+k.slice(-1))
  else if(k==='fix'){
   const m=Math.max(...round.mistakes)
   start('drill',m?round.mistakes.indexOf(m):0)
  }else if(k==='pause')pause()
  else if(k==='resume')showRound()
  else if(k==='again')start(round.mode,round.focus,round.foe)
 }
 ui.addEventListener('click',e=>click(e.target.closest('button')?.dataset.sw),{signal})
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(field.keydown(e))return
  const k=e.code
  if(k==='Escape'){
   e.preventDefault()
   if(e.repeat)return
   if(screen==='play')pause()
   else if(screen==='pause')showRound()
   else if(screen==='fightpause')field.click('resume')
   else if(screen==='menu')api.exit()
   else menu()
  }else if(screen==='play'){
   const i=['KeyJ','KeyK','KeyL','Digit1','Digit2','Digit3'].indexOf(k)
   if(i>=0){
    e.preventDefault()
    if(!e.repeat)use(i%3)
   }else if(k==='KeyP'&&!e.repeat)pause()
  }
 },{signal})
 window.addEventListener('blur',pause,{signal})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();previous=performance.now()},{signal})
 function tick(now){
  if(ended)return
  const dt=previous?Math.max(0,Math.min(.1,(now-previous)/1000)):0
  previous=now
  const paused=screen==='pause'||screen==='fightpause'
  if(paused&&stillWidth===innerWidth&&stillHeight===innerHeight){
   frame=requestAnimationFrame(tick)
   return
  }
  stillWidth=innerWidth;stillHeight=innerHeight
  if(!paused)t+=dt
  if(screen==='fight')field.tick(dt)
  if(screen==='play'){
   const old=round.phase
   advance(round,dt)
   if(old!==round.phase){
    if(round.done)conclude()
    else api.sfx(round.pose==='stagger'?'impact':round.phase==='opening'?'good':'note',round.next*2+2)
   }
   redraw()
  }
  game.draw(round,t,dt)
  if(round?.events)round.events.length=0
  frame=requestAnimationFrame(tick)
 }
 menu();tick(performance.now())
 return ()=>{ended=true;cancelAnimationFrame(frame);ctrl.abort();game.dispose();root.remove()}
}
