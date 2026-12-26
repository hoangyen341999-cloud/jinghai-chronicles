import {celebrate} from './reward.js'
import {people,recordVisit} from './mentors.js'
import {consumed,boundary,fronts,front,newWar,restoreWar,tickWar} from './front-rules.js'
import {orderMap,updateOrders,shrine,ritual} from './front-chart.js'
import {driftControls} from './shade-flight.js'
import {isShade,fallen,day,watchOf,freshWatch,phase,age,clockText,other,residents,havens,here,reachable,clarity,advanceWatch,answer,revive,defeatDemon} from './siege-rules.js'
import {action,frontTitle,siteName,chartFace,watchBook,talkCard} from './siege-ink.js'
import {ashCurtain} from './ashes.js'
import {icon} from './mark.js'
import {found} from './memory.js'
import {clamp} from './atlas.js'

export function siege(s,api){
 const w=watchOf(s)
 let war=restoreWar(s,w),selected='sword',vantage='',chord='',reportAge=-1,dtFinish=0
 const allowed=()=>w.outcome==='active'&&!w.fallen&&w.elapsed<day
 const root=document.createElement('div')
 root.id='sqWatch';root.hidden=true;document.body.append(root)
 root.innerHTML=`
 ${action('book','<i></i><b></b><strong></strong><span></span>','sqDial','aria-label="守城手记 · 查看线索与战况"')}
 ${action('fronts','十岛烽火','ftBeacon')}
 <div class="sqNote" role="status"></div>
 <div class="sqMeet"></div>
 <div class="sqLine"></div>
 <div class="sqVeil" hidden></div>
 <canvas class="sqAsh" hidden></canvas>
 <div class="sqNight" hidden></div>
 ${action('home',icon('home')+' 回封面','sqHome','hidden')}`
 const $=q=>root.querySelector('.sq'+q)
 const dial=$('Dial'),note=$('Note'),meet=$('Meet'),links=$('Line'),veil=$('Veil'),dark=$('Night')
 const ash=ashCurtain($('Ash'),s),beacon=root.querySelector('.ftBeacon')
 let part='',person=-1,panel='',sky=0,saved=-10,oldPhase=-1,mark='',prompt='',dialKey='',until=0,prev=-day
 const view=()=>({focus:panel==='scout'?vantage:'',altar:panel==='relic',talk:person,panorama:sky>w.elapsed,shade:isShade(w)?w.fallen.cam:null})
 const soul=driftControls(root,w,api,state=>{
  if(state!==undefined)sky=state?w.elapsed+3600:0
  return sky>w.elapsed
 },()=>war)
 let curtain=0
 function fall(kind){
  if(!fallen(w,kind,api.world?.p))return false
  curtain=1.68;sky=until=0
  api.save();return true
 }
 function tell(msg,n=4){
  note.textContent=msg;until=w.elapsed+n
 }
 function hide(){
  panel='';part='';person=-1;veil.classList.remove('ftTemple','ftWatch')
  veil.hidden=true;veil.innerHTML='';root.classList.remove('sqSpeech')
  document.body.classList.remove('sqRaised')
  if(api.mode==='world'&&!api.idle)document.querySelector('#mountain').focus({preventScroll:true})
 }
 function show(k,html){
  panel=k
  veil.classList.toggle('ftTemple',k==='relic');veil.classList.toggle('ftWatch',k==='scout')
  root.classList.toggle('sqSpeech',k==='talk')
  document.body.classList.add('sqRaised')
  veil.hidden=false;veil.innerHTML=html
  veil.querySelector('button:enabled')?.focus({preventScroll:true})
 }
 function book(){
  if(w.fallen)return
  api.detach();sky=0;person=-1;show('book',watchBook(w))
 }
 function speak(i,step=''){
  const q=residents[i]
  if(!q||!reachable(w,q)){book();return}
  if(!step){
   sky=0;api.detach()
   api.world?.visit({x:q.x+Math.sin(q.view)*2.58,z:q.z+Math.cos(q.view)*2.58,view:q.view,y:q.y,pitch:-.14,zoom:4.1})
  }
  person=i;part=step;w.visited|=1<<i
  if(!step)recordVisit(s,people.find(t=>t.story===i))
  if(['ask','more'].includes(part))w.heard|=1<<i
  show('talk',talkCard(w,i,part));api.save()
 }
 function go(id){
  if(!havens[id]||w.last&&w.last!==id)return
  api.detach();hide();sky=0;api.world?.go(id,true)
  if(!w.last&&w.outcome==='active')w.choice=id
  tell(havens[id].name+'　·　'+havens[id].help,3);api.save()
 }
 function warTable(id){
  if(!allowed())return
  api.detach();sky=0;person=-1;until=0
  if(front(id))selected=id
  show('fronts',orderMap());updateOrders(veil,war,selected)
 }
 function deploy(){
  const q=front(selected)
  if(!allowed()||!q||war.sites[q.i].result||!api.world)return
  hide();api.world.go(q.id,true);api.startFront(q);api.save()
 }
 function altar(){
  if(!allowed()||war.relic||!api.world)return
  api.detach();sky=0;person=-1;chord=''
  api.world.go('cloud',true)
  show('relic',shrine())
 }
 function battle(){
  if(w.fallen)return
  if(w.outcome!=='active'){book();return}
  api.detach();hide();sky=0;until=0;w.attempts++;api.save();api.startBattle()
 }
 function win(){
  if(!defeatDemon(w))return false
  found(s,'siege/first','剑气长城 · 守阙人','天隙合拢，山海重现。')
  sky=until=0;ash.clear();api.save()
  return true
 }
 function leaveBattle(){
  if(w.outcome==='won'){
   show('won',`<section class="sqEnd"><small>剑 气 长 城　 /　 第 ${w.cycle} 日</small><h2>人间天又青</h2>
   <p>鲸在云里翻了个身，十岛的灯一盏盏亮起。<br>沈雁回把你守下的灯挂回朱桥。<br>「这回，换我替你照路。」</p>
   ${action('back','回去看看他们','sqBright')}</section>`)
  }else if(w.outcome==='active'){
   tell(w.known<4&&!w.revived?'点上方手记，去见'+residents[w.known].name+'。':'长城仍在，随时可以再战。')
  }
 }
 function restart(){
  Object.assign(w,freshWatch(w.cycle+1));war=s.modes.fronts=newWar(w.cycle);selected='sword';oldPhase=-1;prev=-day
  dark.hidden=true;dark.innerHTML='';sky=0;until=0;hide();ash.clear()
  api.awaken();api.world?.go('gate',true);tell('新的一日　·　去朱桥找沈雁回',5);api.save()
 }
 function loss(){
  if(!dark.hidden)return
  api.detach();hide();ash.clear()
  dark.hidden=false
  dark.innerHTML=`<div class="sqWhite">${action('restart','重走此日','sqAgain')}</div>${w.revived||w.fallen?'':action('echo','<i></i>','sqEcho','aria-label="余光"')}`
  ash.end(dark)
 }
 const handle=(id)=>{
  const [k,v]=id.split('/')
  if(k==='home'&&!api.qa){
   hide();soul.update(0,false);root.hidden=true
   document.body.classList.remove('sqRuins','sqTelling','lyDead','sqRaised')
   if(!dark.hidden){ash.clear();dark.hidden=true;dark.innerHTML=''}
   oldPhase=-1
   api.home()
   return
  }
  if(w.fallen&&!(w.outcome==='lost'&&k==='restart'))return
  if(w.outcome==='lost'&&!['restart','echo'].includes(k))return
  switch(k){
   case 'fronts':warTable(v);break
   case 'look':if(front(v)){selected=v;updateOrders(veil,war,selected)}break
   case 'scout':if(allowed()){
    vantage=v==='rift'||v==='whales'?v:selected
    const opt=(v,t)=>action('scout/'+v,t,vantage===v?'sqBright':'sqSoft')
    show('scout','<div class="ftWatchRow">'+opt('rift','天隙')+opt('whales','鲸海')+opt(selected,front(selected).name)+action('fronts','回战图','sqSoft')+'</div>')
   }break
   case 'deploy':deploy();break
   case 'relic':altar();break
   case 'seal':{
    if(panel!=='relic'||!allowed())return
    const right=v===ritual[chord.length]
    chord=right?chord+v:''
    api.sfx(right?'good':'fail')
    show('relic',shrine(chord,!right));break
   }
   case 'receive':if(panel==='relic'&&chord.length===3&&allowed()){
    war.relic=true;war.pulse=0;api.sfx('win')
    found(s,'fronts/relic','仙宫 · 长明星','群岛危急时，曾在云上仙宫接过一把星光。')
    api.save();warTable()
    celebrate('star','仙宫 · 长明星','已取得神器')
   }break
   case 'book':book();break
   case 'talk':speak(+v);break
   case 'go':go(v);break
   case 'sky':api.world?.stop();sky=sky>w.elapsed?0:w.elapsed+80;break
   case 'ask':case 'more':case 'memory':speak(person,k);break
   case 'reply':{
    const yes=answer(w,person,+v)
    api.sfx(yes?'win':'tap');speak(person,yes?'hit':'wrong')
    if(yes)celebrate('seal',residents[person].name+' · '+residents[person].sign,'剑印 '+w.known+' / 4'+(w.known===4?'　·　四印齐聚':''),{small:w.known<4})
    break
   }
   case 'battle':battle();break
   case 'back':hide();break
   case 'again':show('again',`<section class="sqEnd"><small>剑 气 长 城</small><h2>重走此日？</h2><p>将重新倒数，清空本轮剑印与线索。<br>捏脸、行囊、作品和修习进度会保留。</p>${action('book','留在今日','sqSoft')} ${action('restart','重新出发','sqBright')}</section>`);break
   case 'restart':restart();break
   case 'echo':
    if(revive(w)){
     ash.clear();dark.hidden=true;dark.innerHTML='';oldPhase=-1
     api.world?.go(w.last,true);api.sfx('win');api.save();battle()
    }break
  }
 }
 root.addEventListener('click',e=>{
  const el=e.target.closest('[data-watch]')
  if(el&&!el.disabled){api.sfx('tap');handle(el.dataset.watch)}
  else if(e.target===veil&&panel==='book')hide()
 })
 function nearby(){
  const p=api.world?.p
  if(!p||api.world?.first||api.world?.trek.air||api.world?.sweeping)return -1
  return residents.findIndex((q,i)=>reachable(w,q)&&Math.hypot(p.x-q.x,p.z-q.z)<6.5&&Math.abs(p.y-api.world.defense.villagers[i].y)<4)
 }
 window.addEventListener('keydown',e=>{
  if(!root.isConnected||api.mode==='title'||api.mode==='studio'||e.metaKey||e.ctrlKey||e.altKey)return
  if(isShade(w)){e.stopImmediatePropagation();soul.keys(e);return}
  if(panel||w.outcome==='lost'){
   e.stopImmediatePropagation()
   if(e.code==='Escape'&&panel)hide()
   if(e.code==='Tab'){
    const els=[...(panel?veil:dark).querySelectorAll('button:enabled')]
    if(!$('Home').hidden)els.push($('Home'))
    if(!els.length)return
    const j=els.indexOf(document.activeElement)
    e.preventDefault();els[(j+(e.shiftKey?-1:1)+els.length)%els.length].focus()
   }
   return
  }
  if(api.idle||api.modal||api.mode!=='world')return
  if(e.code==='KeyG'&&allowed()){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)warTable();return
  }
  if(e.code==='KeyT'){
   e.preventDefault();e.stopImmediatePropagation()
   const i=nearby()
   if(!e.repeat)i<0?book():speak(i)
  }else if(phase(w)>0&&!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','Tab'].includes(e.code))e.stopImmediatePropagation()
 },true)
 function transition(n){
  const first=oldPhase<0;oldPhase=n
  if(n===6){loss();return}
  if(isShade(w)){
   if(!first&&n>0){
    if(n<=3)sky=w.elapsed+(n===3?16:9)
    if(n===4)soul.focus(w.last)
    api.sfx('wind')
   }
   return
  }
  if(n>0&&api.idle!=='rampart'){
   api.detach();hide()
   sky=n<4?w.elapsed+(n===3?7:6):0
   if(n===3||n===4)api.world?.go(w.last,true)
   tell(['','天魔越关　·　外岛正在消散','书院将倾　·　前往你要守的地方',siteName(other(w.last))+'开始消散　·　守住'+siteName(w.last),siteName(w.last)+'尚在　·　还可一战','万物成尘　·　出剑！'][n],n===5?2:5)
   api.sfx('wind')
  }else if(first&&n===0&&w.elapsed<4&&w.outcome==='active'){
   tell('点上方手记　·　去朱桥找沈雁回取第一印',6)
  }
 }
 function step(dt){
  root.hidden=api.mode==='title'||api.mode==='studio'
  if(root.hidden){oldPhase=-1;soul.update(0,false);return}
  const p=api.world?.p
  dtFinish=w.outcome==='lost'?dt:0
  if(w.outcome==='active'&&w.elapsed<day){
   const gone=war.sites.findIndex(g=>g.result==='lost'&&!g.reported)
   if(gone>=0){
    war.sites[gone].reported=true
    if(!w.fallen&&!panel&&!api.idle)tell(fronts[gone].name+'失守　·　魔气正在吞没阵地',4)
   }
   if(p&&!api.idle&&!w.fallen&&!panel&&!api.modal&&api.mode==='world'&&!api.world?.trek.air&&p.y<66){
    const voided=fronts.find(q=>consumed(s,q.id)&&Math.hypot(p.x-q.x,p.z-q.z)<boundary(q))
    if(voided){
     api.world.go('gate',true);tell(voided.name+'已沉　·　撤回朱桥',4)
    }
   }
   const active=api.idle==='front'?selected:''
   tickWar(war,w.elapsed,active,Math.min(dt,day-w.elapsed))
   if(panel==='fronts'&&reportAge!==Math.floor(w.elapsed*4)){
    reportAge=Math.floor(w.elapsed*4);updateOrders(veil,war,selected)
   }
  }
  advanceWatch(w,dt,p)
  const n=phase(w),a=age(w)
  if(oldPhase!==n){transition(n);api.save()}
  if(isShade(w)){
   curtain=Math.max(0,curtain-dt)
   if(!curtain&&(api.idle||api.modal||api.mode!=='world'))api.detach()
   soul.update(dt,!curtain&&api.idle==='')
   if(Math.abs(w.elapsed-saved)>=4){saved=w.elapsed;api.save()}
   prev=a;return
  }
  soul.update(dt,false)
  if(n&&n<6&&api.idle!=='rampart'&&(api.idle||api.modal||api.mode!=='world'))api.detach()
  if(person>=0&&!reachable(w,residents[person]))book()
  if(a>=0&&a<150&&p&&!reachable(w,p)&&!api.idle){
   const near=Math.hypot(p.x+92,p.z+63)<Math.hypot(p.x-34,p.z-83)?'sword':'forge'
   const to=w.last||(a<59?'plaza':w.choice||near)
   if(a>=59||Math.hypot(p.x,p.z)>.1)api.world.go(to,true)
  }
  if(prev < -60&&a>=-60&&a<0)tell('距天倾只剩一分钟。现在出剑，还来得及。',5)
  if(prev < -180&&a>=-180&&a<-60)tell('还剩三分钟　·　点上方手记查看战况',5)
  if(panel==='book'&&a>=0&&Math.floor(prev)!==Math.floor(a)){
   const chart=veil.querySelector('.sqSkyMap')
   if(chart)chart.outerHTML=chartFace(w)
  }
  prev=a
  if(Math.abs(w.elapsed-saved)>=4){saved=w.elapsed;api.save()}
 }

 function after(){
  if(root.hidden)return
  const innerClock=panel&&veil.querySelector('.sqTime')
  if(innerClock&&innerClock.textContent!==sharpTime())innerClock.textContent=sharpTime()
  const n=phase(w),a=age(w),inFight=api.idle==='rampart',dead=w.outcome==='lost'
  const alone=!!(api.idle||api.mode!=='world'||api.modal)
  const spirit=isShade(w),roaming=!alone&&!panel&&!dead&&!spirit
  $('Home').hidden=api.qa||!!panel||alone||!(spirit&&!root.querySelector('.lyGhost')?.hidden&&root.querySelector('.lyPassing')?.hidden||dead&&dark.classList.contains('stArrived')||n&&roaming)
  const key=[n,sharpTime(),w.known,w.outcome,alone,w.revived,spirit].join('/')
  if(dialKey!==key){
   dialKey=key
   dial.querySelector('b').textContent=spirit?(a<0?'距天倾':'距寂灭'):frontTitle(w)
   dial.querySelector('strong').textContent=sharpTime()
   dial.querySelector('span').textContent=spirit?'余时':w.outcome==='won'?'手记':(clarity(w)+'/4 印')
   dial.style.setProperty('--ratio',(w.outcome==='won'?1:a>=0?clamp((day+150-w.elapsed)/150):clamp(1-w.elapsed/day))*360+'deg')
  }
  root.classList.toggle('sqRisk',a>=-60)
  root.classList.toggle('sqSmall',alone)
  root.classList.toggle('sqSiege',inFight)
  document.body.classList.toggle('sqRuins',!!n)
  dial.hidden=dead||api.modal||!!panel||inFight&&w.outcome==='won'
  dial.disabled=alone||spirit
  beacon.hidden=!roaming||!allowed()
  if(!beacon.hidden){
   const p=api.world?.p,holy=p&&Math.hypot(p.x-88,p.z+100,p.y-69)<8&&!war.relic
   const local=p&&fronts.find(q=>Math.hypot(p.x-q.x,p.z-q.z)<(q.radius||9)&&!war.sites[q.i].result)
   const label=holy?'请长明星':local?'驰援'+local.name:'十岛烽火'
   beacon.dataset.watch=holy?'relic':local?'fronts/'+local.id:'fronts'
   if(beacon.textContent!==label)beacon.textContent=label
  }
  document.body.classList.toggle('lyDead',spirit&&!inFight)
  root.classList.toggle('lyWisp',spirit&&!inFight)
  note.hidden=!roaming||w.elapsed>=until
  document.body.classList.toggle('sqTelling',!note.hidden)
  const i=roaming&&sky<=w.elapsed&&n===0?nearby():-1
  const ask=i<0?'':i+'-'+w.known
  if(ask!==prompt){
   meet.innerHTML=i>=0?action('talk/'+i,`<i>${residents[i].sign[0]}</i>${residents[i].name}　<span>交谈</span>`):''
   prompt=ask
  }
  links.hidden=!(roaming&&n)
  const k=[n,sky>w.elapsed,w.last].join('-')
  if(k!==mark){
   const opt=x=>action('go/'+x,'守'+siteName(x),'sqSoft')
   links.innerHTML=(n<4?action('sky',sky>w.elapsed?'回到身边':'俯瞰','sqBare'):'')+
   (w.last?'':opt('sword')+opt('forge'))+action('battle',icon('blade')+'迎战','sqBright')
   mark=k
  }
  if(a>=134&&a<150){
   const pic=document.querySelector(inFight?'#rest canvas':'#mountain')
   ash.draw(pic,clamp((a-134)/16))
  }else if(dead)ash.finish(dark,dtFinish);else ash.clear()
 }
 function sharpTime(){return w.outcome==='won'?'':' '+clockText(w)}
 function mount(active){
  if(active){
   if(!root.isConnected)document.body.append(root)
  }else{
   root.hidden=true;root.remove()
   document.body.classList.remove('sqRuins','sqTelling','lyDead','sqRaised')
  }
 }
 return {mount,step,after,battle,book,speak,fronts:warTable,win,fall,leaveBattle,view,get fallen(){return !!w.fallen},get busy(){return !!w.fallen||!!panel||w.outcome==='lost'||sky>w.elapsed},
  get line(){return age(w)>=0?w.last||here(api.world?.p)||'wall':'wall'},
  get stage(){return phase(w)},get clues(){return clarity(w)},get lost(){return w.outcome==='lost'},
  status(){return {fallen:!!w.fallen,panel,person,part,line:this.line,age:age(w),phase:phase(w),clock:clockText(w),panorama:sky>w.elapsed}}}
}
