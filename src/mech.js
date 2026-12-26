import {bout,schools,record,issue,tick,guide,award} from './mech-rules.js'
import {stage} from './mech-stage.js'
import {castById} from './cast.js'
import {esc} from './mark.js'

const keyMap={KeyJ:'punch',KeyK:'kick',KeyL:'guard',Space:'dodge',KeyI:'dodge',
 KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}
const keys={punch:'J',kick:'K',guard:'L',dodge:'空格',left:'A',right:'D',up:'W',down:'S'}
const tags={punch:'出拳',kick:'踢腿',guard:'格挡',dodge:'闪避',left:'退',right:'进',up:'侧步向后',down:'侧步向前'}
const btn=(k,text,cls='',label='')=>'<button type="button" data-mech="'+k+'" class="'+cls+'"'+(label?' aria-label="'+label+'"':'')+'>'+text+'</button>'
const control=(k,text)=>btn(k,'<b>'+text+'</b><kbd>'+keys[k]+'</kbd>','mcKey',tags[k])
export function mount(host,s,api,toSword){
 const root=document.createElement('section'),ctrl=new AbortController(),{signal}=ctrl
 root.tabIndex=-1;root.className='mcArena';root.dataset.page='loading';host.append(root)
 root.innerHTML='<div class="mcStage"></div><div class="mcUi"><div class="mcLoading" role="status">机关上弦中…</div></div>'
 const ui=root.lastElementChild,view=stage(root.firstElementChild,s,api)
 const $=k=>ui.querySelector(k)
 const pointers=new Map(),keyboard=new Set(),held=new Set()
 let g=bout(),frame=0,mode='loading',last=0,disposed=false,ending=0,muted=api.muted,cache='',prev='menu',prizes=[]
 const heroName=esc(castById(s.modes.visage?.face?.likeness)?.name||'执灯人')
 const muteButton=()=>btn('mute',api.icon(muted?'mute':'sound'),'mcRound',muted?'开启声音':'静音')
 function sync(){
  held.clear()
  for(const key of keyboard)held.add(keyMap[key])
  for(const key of pointers.values())held.add(key)
  const h=k=>+held.has(k)
  g.input.x=h('right')-h('left');g.input.z=h('down')-h('up');g.input.guard=!!h('guard')
  for(const b of ui.querySelectorAll('.mcKey'))b.classList.toggle('pressed',held.has(b.dataset.mech))
 }
 function release(){
  pointers.clear();keyboard.clear();sync();g.queue=null
 }
 function page(name,html){
  release();mode=name;root.dataset.page=name;ui.innerHTML=html;cache=''
  root.focus({preventScroll:true})
 }
 function menu(){
  g=bout();ending=0
  const q=record(s)
  const next=q.wins.findIndex((w,i)=>i>0&&!w)
  const suggest=!q.trained?0:next<0?3:next
  page('menu',`<header class="mcTop"><div>${btn('exit',api.icon('back')+'回剑屿')}${btn('sword','试剑台')}</div><div>${btn('rules','拳谱')}${muteButton()}</div></header>
   <div class="mcMark"><span>照雪剑屿　·　近身切磋</span><h1>偃师擂台</h1>
    <p>机偶「负山」抬臂亮芯时，<br>架住来拳，趁隙回敬一腿。</p>
    <small>${q.best?'最佳连击 '+q.best+'　·　反击 '+q.counters+' 次':'交替拳腿，第三击破甲回气'}</small></div>
   <nav class="mcLevels" aria-label="挑选对手">${schools.map(({name,title},i)=>btn('start'+i,
    '<em>'+['习','壹','贰','叁'][i]+'</em><span><b>'+name+'</b><small>'+(q.wins[i]?q.wins[i]+' 胜 · '+title:q.trained&&i===0?'温习四式':title)+'</small></span>',i===suggest?'mcGold':'')).join('')}</nav>`)
 }
 function fight(level){
  if(level!=null){g=bout(level);ending=0;prizes=[]}
  page('fight',`<header class="mcTop">${btn('pause',api.icon('pause'),'mcRound','暂停')}${muteButton()}</header>
   <div class="mcVitals"><div><span>${heroName} <small></small></span><i><u></u></i></div>
   <em>${g.level?'第 '+['','一','二','三'][g.level]+' 阶':'习'}</em>
   <div><span>负山 · ${g.spec.name} <small></small></span><i><u></u></i></div></div>
   <div class="mcTip"><b></b><span></span><i></i></div><div class="mcImpact" role="status"></div>
   <div class="mcPad">${control('up','↑')}${control('left','←')}${control('right','→')}${control('down','↓')}</div>
   <div class="mcHands">${control('guard','格挡')}${control('dodge','闪避')}${control('punch','出拳')}${control('kick','踢腿')}</div>
   <div class="mcLinks"><b></b><span></span><i><u></u></i></div>`)
  last=performance.now();redraw()
 }
 function popup(id,title,content,actions){
  page(id,`<div class="mcShade"><div role="dialog" aria-modal="true" aria-label="${title}" class="mcPaper">
   <small>偃 师 擂 台　·　${g.spec.title}</small><h2>${title}</h2>${content}<footer>${actions}</footer></div></div>`)
 }
 function rules(){
  prev=mode
  popup('rules','近身拳谱',`<div class="mcBook">
   <p><b>步法</b>方向键或 WASD 前后移动、侧步。靠近至一臂之内再出拳。</p>
   <p><b>拳腿</b>点「出拳」J 或「踢腿」K。命中后在金线消退前换一招。交替三击，破甲并回复 4 点气血。</p>
   <p><b>架势</b>按住「格挡」L 挡住直拳与横踢。亮芯蓄力的「撞钟」会破防，按「闪避」空格键躲开。</p>
   <p><b>反击</b>挡住或闪过来招，趁空隙出拳或踢腿，命中多回 5 点气血。赤铜、玄青两阶会识破重复出招。</p>
   <p><b>战利</b>实战每胜得贝钱。三阶首胜各得乘风符、炉心火、同心结，收入宝箱。</p>
   </div>`,btn('closeRules','知道了','mcGold'))
 }
 function pause(){
  if(mode!=='fight'||g.final)return
  popup('pause','收拳暂歇',`<p>命中 ${g.total} 次　最佳连击 ${g.best}　反击 ${g.counters} 次</p>`,
   btn('exit','回剑屿')+btn('menu','换对手')+btn('rules','拳谱')+btn('resume','继续','mcGold'))
 }
 function result(){
  const win=g.final==='win',train=!g.level
  const title=train?'四式初成':win?'负山抱拳':'惜败一招'
  const tip=!win?(g.repeat>=3?'连用同一招容易被识破。试试拳、腿、拳。':!g.defends?'等它抬臂，按住格挡再反击。遇到撞钟时闪避。':'趁人偶收势，立即还击能回复气血。'):train?'实战时，交替三击能破甲回气。':prizes.length?'已入宝箱　'+prizes.join('　'):'宝箱已满'
  popup('result',title,`<div class="mcStats"><span><b>${g.total}</b>命中</span><span><b>${g.best}</b>最佳连击</span><span><b>${g.defends}</b>化解</span><span><b>${g.counters}</b>反击</span></div>
   <p>${tip}</p>`,btn('exit','回剑屿')+btn('menu','回擂台')+
   (win&&g.level<3?btn('start'+(g.level+1),'挑战'+schools[g.level+1].name,'mcGold'):btn('retry','再来一场','mcGold')))
 }
 function redraw(){
  if(mode!=='fight')return
  const [title,hint,action]=guide(g),a=g.bot.act
  const danger=a&&!a.hit&&!g.final
  const warning=g.alertTime>0&&g.alert||''
  const key=[g.step,g.hero.hp,g.bot.hp,title,hint,action,warning,g.combo,g.flow>0,g.reaction>0,g.final,g.evadeWait>.1].join('/')
  if(cache!==key){
   cache=key
   const bars=ui.querySelectorAll('.mcVitals>div')
   for(const [i,who] of [g.hero,g.bot].entries()){
    bars[i].querySelector('small').textContent=who.hp
    bars[i].querySelector('u').style.transform='scaleX('+who.hp/who.max+')'
   }
   $('.mcVitals em').textContent=g.level?g.spec.name:(Math.min(4,g.step+1)+' / 4')
   $('.mcTip b').textContent=title;$('.mcTip span').textContent=hint
   $('.mcTip').classList.toggle('danger',!!danger)
   $('.mcTip').classList.toggle('counter',!!g.reaction)
   $('.mcImpact').textContent=warning
   $('.mcImpact').classList.toggle('hurt',warning==='受击'||warning==='撞钟破防')
   $('.mcLinks b').textContent=g.final?(g.final==='win'?'胜':'负'):g.reaction?'反击':g.flow?g.combo+' 连击':g.combo===3?'破甲':''
   $('.mcLinks span').textContent=g.final?'':g.reaction?'出拳或踢腿':g.flow?'交替三击破甲':''
   for(const b of ui.querySelectorAll('.mcKey')){
    b.classList.toggle('lit',b.dataset.mech===action&&(!g.level||danger||g.reaction||g.flow))
    if(b.dataset.mech==='dodge')b.classList.toggle('cool',g.evadeWait>.1)
   }
  }
  $('.mcTip i').style.transform='scaleX('+(danger?Math.min(1,a.phase*2):0)+')'
  $('.mcLinks i u').style.transform='scaleX('+(g.reaction?Math.min(1,g.reaction/(g.level?.76:1.75)):g.flow/.888)+')'
 }
 function navigate(k){
  if(!k||disposed)return
  if(k==='exit')api.exit()
  else if(k==='sword')toSword()
  else if(k==='menu')menu()
  else if(k==='rules')rules()
  else if(k==='closeRules')prev==='menu'?menu():pauseFromRules()
  else if(k==='mute'){
   api.toggleMute();muted=!muted
   $('[data-mech="mute"]').outerHTML=muteButton()
  }else if(k==='pause')pause()
  else if(k==='resume')fight()
  else if(k==='retry')fight(g.level)
  else if(k.startsWith('start')){api.sfx('motor');fight(+k[5])}
 }
 function pauseFromRules(){fight();pause()}
 function keydown(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
  if(e.code==='Escape'||e.code==='KeyP'){
   e.preventDefault()
   if(e.repeat)return
   if(mode==='fight')pause()
   else if(mode==='pause')fight()
   else if(mode==='rules')navigate('closeRules')
   else if(mode==='result')menu()
   else api.exit()
   return
  }
  if(mode!=='fight'||g.final)return
  const k=keyMap[e.code]
  if(!k)return
  e.preventDefault()
  if(!e.repeat){keyboard.add(e.code);issue(g,k);sync()}
 }
 function releaseKey(e){
  if(keyboard.delete(e.code))sync()
 }
 function releasePointer(e){if(pointers.delete(e.pointerId))sync()}
 ui.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.mcKey')
  if(!b||mode!=='fight'||g.final||e.button!==0)return
  e.preventDefault()
  const k=b.dataset.mech
  pointers.set(e.pointerId,k);b.setPointerCapture(e.pointerId)
  issue(g,k);sync()
 },{signal})
 for(const type of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(type,releasePointer,{signal})
 ui.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
 ui.addEventListener('click',e=>{
  const b=e.target.closest('[data-mech]')
  if(!b)return
  if(!b.classList.contains('mcKey'))navigate(b.dataset.mech)
  else if(!e.detail&&mode==='fight')issue(g,b.dataset.mech)
 },{signal})
 window.addEventListener('keydown',keydown,{signal})
 window.addEventListener('keyup',releaseKey,{signal})
 window.addEventListener('blur',()=>{release();pause()},{signal})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){release();pause()}last=performance.now()},{signal})
 function loop(now){
  if(disposed)return
  const dt=Math.max(0,Math.min(.09,last?(now-last)/1000:0))
  last=now
  if(mode==='fight'){
   tick(g,dt)
   for(const e of g.events){
    if(e.type==='end'){
     if(g.final==='win'){prizes=award(s,g);api.save()}
     continue
    }
    if(e.type==='hit')api.sfx('impact')
    else if(e.type==='block')api.sfx('clang')
    else if(e.type==='wind')api.sfx('motor')
    else if(e.type==='swing'||e.type==='evade')api.sfx('whoosh')
   }
   if(g.final)ending+=dt
   view.draw(g,dt,false,Math.min(1,Math.max(0,(ending-.115)*2.35)))
   g.events.length=0;redraw()
   if(ending>.91)result()
  }else if(mode==='menu')view.draw(g,dt,true,0)
  frame=requestAnimationFrame(loop)
 }
 view.ready.then(()=>{
  if(disposed)return
  menu();loop(performance.now())
 }).catch(err=>{
  if(disposed)return
  console.error(err)
  popup('failed','机关尚未就绪','<p>可退出后再试一次。</p>',btn('exit','回剑屿','mcGold'))
 })
 return ()=>{
  disposed=true;ctrl.abort();cancelAnimationFrame(frame);view.dispose();root.remove()
 }
}
