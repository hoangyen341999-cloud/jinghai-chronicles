import {icon,esc} from './mark.js'
import {clamp} from './atlas.js'
import {arenaWorld} from './arena-world.js'
import {moves,phases,guide,signs as w} from './arena-words.js'
import {canOpen,guardCd,dodgeCd,healCd} from './arena-rules.js'

const {max,min,round,ceil}=Math
const button=(key,label,cls='',title='',disabled=false)=>'<button type="button" data-arena="'+key+'" class="'+cls+'" '+(title?'aria-label="'+title+'" title="'+title+'"':'')+(disabled?' disabled':'')+'>'+label+'</button>'
const name=p=>'<span translate="no" dir="auto">'+esc(p.name)+'</span>'
const mark=(k,ic,label)=>button(k,icon(ic),'arCircle',label)
const controls={attack:['blade','J'],guard:['shield','L'],dodge:['wind','K'],burst:['spark','Q'],heal:['heart','E']}
const keys={KeyJ:'attack',KeyL:'guard',KeyK:'dodge',ShiftLeft:'dodge',ShiftRight:'dodge',KeyQ:'burst',KeyE:'heal',Escape:'exit',KeyH:'help'}
const shield='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2 3.5 5.7V11c0 4.9 3.4 8.2 8.5 11 5.1-2.8 8.5-6.1 8.5-11V5.7L12 2Z"/><path d="M12 6v11m-4-7h8"/></svg>'
function skill(k){
 const [ic,key]=controls[k]
 return button(k,'<i>'+(ic==='shield'?shield:icon(ic))+'</i><b>'+moves[k]+'</b><kbd>'+key+'</kbd><em></em>','arKey ar-'+k,moves[k]+' · '+key)
}
function set(el,value){
 value=String(value)
 if(el&&el.raw!==value){el.textContent=value;el.raw=value}
}
const bar=(el,value)=>{if(el)el.style.transform='scaleX('+clamp(value)+')'}
const seconds=ms=>(max(0,ms)/1000).toFixed(1)
const locate=(el,x,y)=>{el.style.transform='translate3d('+round(x)+'px,'+round(y)+'px,0) translateX(-50%)'}

export function arenaBattle(host,state,api,kit,session){
 const uid=session.id,world=arenaWorld(state,kit,uid)
 const root=document.createElement('section')
 root.className='arBattle';root.tabIndex=-1;root.setAttribute('aria-label',w.lobby)
 host.append(root)
 const $=sel=>root.querySelector(sel),at=k=>$('[data-arena="'+k+'"]')
 const ctrl=new AbortController()
 const on=(el,k,fn,opts={})=>el.addEventListener(k,fn,{...opts,signal:ctrl.signal})
 const sound=(k,v)=>{if(!api.muted)api.sfx(k,v)}
 const pointers=new Map(),held=new Set()
 let turn='',last=0,layout='',page='',dialog='',ui,stopped=false,quitting=false
 let message='',until=0,doneSound=false,lastStrike=0,pressed='',pressedUntil=0,now=0,drag=null
 const me=a=>a?.players.find(p=>p.uid===uid&&!p.left)
 const active=()=>page==='fight'&&session.arena?.stage==='fight'&&!dialog&&me(session.arena)?.hp&&!session.offline
 function note(value,duration=1450){
  message=value;until=performance.now()+duration
 }
 function releaseAll(){
  pointers.clear();held.clear();drag=null;world.release();session.press(false)
 }
 function leave(withdraw){
  if(stopped||quitting)return
  quitting=true;releaseAll()
  if(withdraw)session.send('withdraw')
  api.exit()
  session.menu()
 }
 function tools(){
  return '<div class="arTools">'+mark('exit','back',w.exit)+'<div>'+mark('help','book',w.how)+mark('sound',api.muted?'mute':'sound',api.muted?'开启声音':'静音')+'</div></div>'
 }
 function modal(which){
  const a=session.arena
  releaseAll();dialog=which
  const shade=$('.arShade')
  if(!shade)return
  shade.hidden=!which
  if(!which){
   shade.replaceChildren();root.focus({preventScroll:true})
   return
  }
  const raid=a?.mode==='raid'
  const title=which==='leave'?w.retreat:w.how
  const text=which==='leave'?'<p>'+(raid?w.raidLeave:w.duelLeave)+'</p>':
   '<dl>'+guide.slice(0,raid?5:4).map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'
  shade.innerHTML='<div role="dialog" aria-modal="true" class="arCard" aria-label="'+title+'"><small>'+w.online+'</small><h2>'+title+'</h2>'+text+
   '<div class="arActions">'+(which==='leave'?button('quit',w.go):'')+button('resume',a?.stage==='fight'?w.back:'返回','arPrimary')+'</div></div>'
  at('resume').focus({preventScroll:true})
 }
 function ready(a,p){
  const raid=a.mode==='raid',leader=uid===a.leader,alone=a.players.length<2
  const invite=raid?(leader?alone?w.waitMore:w.joined:w.wait):w.invited
  const row=a.players.map(q=>'<b class="'+(q.uid===uid?'arMine':'')+'">'+name(q)+'</b>').join('')
  let buttons=''
  if(p){
   buttons=button('exit',leader?w.cancel:w.withdraw)
   if(raid&&leader)buttons+=button('start',icon('blade')+w.start,'arPrimary','',alone)
  }else if(raid)buttons=button('join',w.join,'arPrimary')+button('exit',w.exit)
  else if(a.target===uid)buttons=button('accept',w.accept,'arPrimary')+button('decline',w.decline)
  else buttons=button('exit',w.exit)
  return tools()+'<div class="arWait"><small>'+(raid?w.team:w.duel)+'　·　<time></time></small><h2>'+(raid?w.battle:w.duel)+'</h2>'+
   '<div class="arNames">'+row+'</div><p>'+(p?invite:raid?w.raidTip:w.duelTip)+'</p><div class="arActions">'+buttons+'</div></div>'
 }
 function field(a,p){
  const raid=a.mode==='raid',side=(q,i)=>'<div class="arMember '+(q.uid===uid?'arMine':'')+'" data-slot="'+i+'"><div>'+name(q)+'<b></b></div><i><em></em></i><i><em></em></i></div>'
  const boss=raid?'<div class="arEnemy"><div><strong>'+w.battle+'</strong><b></b></div><i><em></em></i></div>':'<strong class="arVs">'+w.duel+'</strong>'
  const row=p?'<div class="arKeys"><div>'+skill('guard')+skill('dodge')+'</div>'+
   '<div class="arSelf"><div><span>'+w.hp+' <b></b></span><span>'+w.chi+' <strong></strong></span></div><i><em></em></i><i><em></em></i></div>'+
   '<div>'+(raid?skill('heal'):'')+skill('burst')+skill('attack')+'</div></div>':'<div class="arWatching">'+w.watch+'</div>'
  return tools()+'<div class="arHeader">'+boss+'<time></time></div><div class="arSignal" hidden><b></b><span></span><i><em></em></i></div>'+
   '<div class="arCall"></div><div class="arHits"></div><div class="arSquad">'+a.players.map(side).join('')+'</div>'+row+'<div class="arCount"></div>'
 }
 function result(a,p){
  const raid=a.mode==='raid',won=a.winner==='team'||a.winner===uid
  const title=raid?won?w.win:w.loss:a.winner==='draw'?w.draw:!p?w.finished:won?w.victory:w.concede
  const rows=a.players.map(q=>'<tr class="'+(q.uid===uid?'arMine':'')+'"><th>'+name(q)+(q.left?' · '+moves.left:!raid&&a.winner===q.uid?' · '+w.winner:'')+'</th><td>'+q.damage+'</td><td>'+q.blocked+'</td><td>'+q.escapes+'</td>'+(raid?'<td>'+q.healing+'</td>':'')+'</tr>').join('')
  const gifts=session.gifts
  const loot=gifts?.turn===a.turn?gifts.items.map(([key,n])=>'<span>'+key+' +'+n+'</span>').join('')||w.full:''
  const retry=raid||a.players.some(q=>q.uid!==uid&&!q.left)
  const reason=a.reason==='withdraw'?w.quit:a.reason==='time'?w.timeout:''
  return '<div class="arEnd"><div class="arCard"><small>'+(raid?w.team:w.duel)+' · '+seconds(a.ended-a.started)+' '+w.time+(raid?' · '+moves.combo+' ×'+a.combo:'')+'</small>'+
   '<h2>'+title+'</h2><table><thead><tr><th>'+(raid?w.allies:w.duel)+'</th><th>'+w.damage+'</th><th>'+w.guard+'</th><th>'+w.evasion+'</th>'+(raid?'<th>'+w.healing+'</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table>'+
   (reason?'<p>'+reason+'</p>':'')+(loot?'<div class="arLoot"><b>'+w.vault+'</b>'+loot+'</div>':p&&!reason?'<p>'+w.noLoot+'</p>':'')+
   '<div class="arActions">'+button('exit',w.exit)+(p&&retry?button('retry',raid?w.retry:w.inviteAgain,'arPrimary','',!canOpen(a,now)):'')+'</div></div></div>'
 }
 function build(a,p,key){
  layout=key;dialog='';releaseAll()
  root.dataset.page=page;root.dataset.mode=a?.mode||'';root.dataset.size=a?.players.length||0
  let body=''
  if(page==='ready')body=ready(a,p)
  if(page==='fight')body=field(a,p)
  if(page==='fall')body='<div class="arWin">'+(a.winner==='team'?w.win:a.winner==='king'?w.loss:w.finished)+'</div>'
  if(page==='done')body=result(a,p)
  if(page==='lost')body='<div class="arEnd"><div class="arCard"><h2>'+w.lost+'</h2><p>'+w.disband+'</p><div class="arActions">'+button('exit',w.exit,'arPrimary')+'</div></div></div>'
  root.innerHTML=body+'<div class="arToast" role="status"></div><div class="arShade" hidden></div>'
  root.focus({preventScroll:true})
  ui={time:$('time'),toast:$('.arToast')}
  if(page!=='fight')return
  const slots=[...root.querySelectorAll('.arMember')]
  Object.assign(ui,{
   enemy:$('.arEnemy em'),phase:$('.arEnemy b'),hp:$('.arSelf b'),chi:$('.arSelf strong'),life:$('.arSelf i em'),energy:$('.arSelf i+i em'),
   slots:slots.map(node=>({node,hp:node.querySelector('i em'),chi:node.querySelector('i+i em'),act:node.querySelector('b')})),
   count:$('.arCount'),message:$('.arCall'),signal:$('.arSignal'),danger:$('.arSignal b'),tip:$('.arSignal span'),wind:$('.arSignal em'),
   hits:$('.arHits'),skills:Object.fromEntries(Object.keys(controls).map(k=>[k,at(k)]))
  })
 }
 function warn(a,p){
  if(a.mode==='raid')return a.hazard
  return p?a.players.find(q=>q.uid!==uid)?.cast:null
 }
 function feedback(events,where,a){
  for(const e of events){
   const own=e.from===uid||e.to===uid
   if(e.kind==='combo'){note(w.recover,1900);sound('impact',.87)}
   if(e.kind==='warn')sound('draw',.51)
   if(e.kind==='revive'||e.kind==='heal'){sound('good',.58);if(e.kind==='revive')note(w.assist)}
   if(e.kind==='fire')sound('impact',.58)
   if(e.kind==='block'||e.kind==='evade'){
    if(own){note(moves[e.kind],730);sound('clang',.8)}
   }
   if(e.kind==='hurt'&&own)sound(e.to===uid?'impact':'clang',.76)
   if(e.kind==='hit'&&own)sound('clang',.47)
   if((e.kind==='nova'||e.kind==='smash')&&own)sound('impact',.71)
   if(!e.amount||!ui.hits||!where)continue
   const index=a.players.findIndex(p=>p.uid===e.to)
   const point=e.to==='king'?where.boss:where.slots[index]
   if(!point||!own&&e.to==='king'&&a.players.length>3)continue
   const el=document.createElement('b'),heal=['revive','heal'].includes(e.kind)
   el.textContent=(heal?'+':'−')+e.amount
   el.className=heal?'arGreen':e.to===uid?'arRed':own?'arGold':''
   const rank=a.players.findIndex(p=>p.uid===e.from)
   const offset=e.to==='king'?(rank%2?46:-72):0
   const rise=a.mode==='duel'?-48:index>=0?86:rank>1?34:0
   el.style.left=clamp(point.x+offset,24,innerWidth-52)+'px'
   el.style.top=clamp(point.y-rise,84,innerHeight-120)+'px'
   el.at=performance.now()
   ui.hits.append(el)
  }
 }
 function paint(a,p,where,events){
  const t=performance.now(),count=max(0,ceil((a.started-now)/1000))
  set(ui.count,count?count:'');ui.count.hidden=!count
  const raid=a.mode==='raid'
  bar(ui.enemy,a.enemy/(a.total||1));set(ui.phase,phases[a.phase]+' · '+ceil(a.enemy/(a.total||1)*100)+'%')
  const slotWidth=innerWidth/(innerWidth/innerHeight<.88?min(a.players.length,3):a.players.length)
  for(const [i,q] of a.players.entries()){
   const slot=ui.slots[i],pos=where.slots[i],own=q.uid===uid
   const neighbors=where.slots.filter(q=>q!==pos&&Math.abs(q.y-pos.y)<48)
   const width=min(143,slotWidth*.84,innerWidth*.41,...neighbors.map(q=>Math.abs(q.x-pos.x)-6))
   slot.node.style.width=round(width)+'px'
   locate(slot.node,clamp(pos.x,4+width/2,innerWidth-4-width/2),pos.y)
   slot.node.classList.toggle('arDown',!q.hp)
   bar(slot.hp,q.hp/100);bar(slot.chi,q.chi/100)
   const label=q.left?moves.left:!q.hp?moves.down:q.guard>now?moves.guard:q.dodge>now?moves.dodge:
    q.action?.to>now?moves[q.action.kind]:own?w.hero:q.hp
   set(slot.act,label)
   if(own&&q.cast&&q.cast.from!==lastStrike){
    lastStrike=q.cast.from;sound('whoosh',q.cast.kind==='burst'?.92:.46)
   }
  }
  for(const e of [...ui.hits.children])if(t-e.at>850)e.remove()
  feedback(events,where,a)
  if(p){
   set(ui.hp,p.hp);set(ui.chi,p.chi)
   bar(ui.life,p.hp/100);bar(ui.energy,p.chi/100)
   root.style.setProperty('--injury',p.hurt?String(clamp(1-(now-p.hurt)/440)*.43):'0')
   for(const [key,el] of Object.entries(ui.skills)){
    if(!el)continue
    const left=max(0,(p[key+'Ready']||0)-now)
    const cd=key==='dodge'?dodgeCd:key==='guard'?guardCd:healCd
    const cost=key==='burst'?100:key==='heal'?50:0
    const wait=left>0||p.chi<cost||key==='burst'&&p.charged
    el.classList.toggle('arCold',wait)
    el.classList.toggle('arHot',key==='burst'&&p.chi===100)
    el.classList.toggle('arPressed',key===pressed&&t<pressedUntil||key==='attack'&&held.size>0)
    el.style.setProperty('--power',(left?100-left/cd*100:cost?min(100,p.chi/cost*100):100)+'%')
    set(el.querySelector('em'),left?seconds(left):cost&&p.chi<cost?cost:'')
    el.disabled=!p.hp||session.offline
   }
  }
  const h=warn(a,p),threat=h&&(!h.target||h.target===uid)
  ui.signal.hidden=!h||count>0
  if(h){
   const avoid=h.kind==='beam'||h.kind==='burst',target=a.players.find(q=>q.uid===h.target)
   const safe=p&&(p.dodge>h.to||!avoid&&p.guard>h.to)
   ui.signal.classList.toggle('arSafe',safe||!threat)
   set(ui.danger,moves[h.kind]+' · '+seconds(h.to-now)+' '+w.time)
   const tip=!threat?target?.name||'':safe?p.dodge>h.to?w.safe:moves.guard:avoid?w.pierce:w.block
   ui.tip.translate=!!threat;set(ui.tip,tip)
   bar(ui.wind,(now-h.from)/(h.to-h.from))
  }
  const call=!p?'':!p.hp?w.fallen:a.players.some(q=>!q.hp&&!q.left)&&raid&&p.chi>=50?w.rescue:
   a.link?.until>now&&a.link.uid!==uid?w.together:a.stagger>now?w.break:
   p.chi>=100?w.ready:now<a.started+4300?w.strike:''
  ui.message.hidden=!call||!!h||count>0
  set(ui.message,call)
 }
 function tick(dt){
  if(stopped)return
  const a=session.arena,p=me(a)
  now=session.now()
  if(turn!==a?.turn){
   turn=a?.turn;last=0;lastStrike=0;doneSound=false
   message='';until=0
  }
  page=!a?'lost':a.stage==='done'&&a.reason==='combat'&&now-a.ended<(a.winner==='team'?2300:960)?'fall':a.stage
  const key=[turn,page,a?.players.map(q=>q.uid).join(','),!!p,session.gifts?.turn].join('/')
  if(layout!==key)build(a,p,key)
  const events=a?.events.filter(e=>e.n>last&&now-e.t<2100)||[]
  last=a?.serial||0
  const where=world.draw(a,now,dt,events)
  if(ui.time)set(ui.time,ceil(max(0,a.until-now)/1000)+' '+w.time)
  if(page==='fight')paint(a,p,where,events)
  if(page==='done'&&at('retry'))at('retry').disabled=!canOpen(a,now)
  if(a?.stage==='done'&&!doneSound){
   doneSound=true;sound(a.winner==='team'||a.winner===uid?'win':a.winner==='draw'?'good':'fail',.84)
  }
  const hint=session.offline?w.connect:performance.now()<until?message:''
  set(ui.toast,hint);ui.toast.hidden=!hint
 }
 function act(k){
  const a=session.arena,p=me(a)
  if(k==='resume'||k==='exit'&&dialog){modal('');return}
  if(k==='quit'){leave(true);return}
  if(k==='exit'){
   if(page==='fight'&&p){modal('leave');return}
   leave(page==='ready'&&!!p);return
  }
  if(k==='help'){modal(dialog?'':'help');return}
  if(k==='sound'){
   api.toggleMute()
   const el=at('sound')
   if(el){el.innerHTML=icon(api.muted?'mute':'sound');el.title=api.muted?'开启声音':'静音';el.setAttribute('aria-label',el.title)}
   return
  }
  if(k==='decline'){leave(true);return}
  if(['start','join','accept'].includes(k)){session.send(k);return}
  if(k==='retry'&&a&&canOpen(a,now)){
   session.send(a.mode,a.mode==='duel'?a.players.find(q=>q.uid!==uid)?.uid:undefined)
   return
  }
  if(!active()||!controls[k]||k==='heal'&&a.mode!=='raid')return
  pressed=k;pressedUntil=performance.now()+220
  session.send(k)
  if(k==='dodge')sound('whoosh',.72)
  if(k==='guard')sound('draw',.54)
 }
 function press(k,id){
  if(k==='attack'){
   if(!active())return
   held.add(id);session.press(true)
  }else act(k)
 }
 function release(id){
  if(held.delete(id)&&!held.size)session.press(false)
  pointers.delete(id)
  if(drag===id){drag=null;world.release()}
 }
 on(root,'click',e=>{
  const k=e.target.closest('[data-arena]')?.dataset.arena
  if(!k||controls[k]&&e.detail>0)return
  act(k)
 })
 on(root,'pointerdown',e=>{
  if(dialog||page!=='fight')return
  const node=e.target.closest('[data-arena]'),k=node?.dataset.arena
  if(k&&!controls[k]||node?.disabled)return
  e.preventDefault();root.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(k){press(k,e.pointerId);return}
  if(e.pointerType==='mouse'){
   if(e.button===0){press('attack',e.pointerId);return}
   if(e.button===2){act('dodge');return}
  }
  drag=e.pointerId
 })
 on(root,'pointermove',e=>{
  const old=pointers.get(e.pointerId)
  if(!old||drag!==e.pointerId)return
  world.orbit(e.clientX-old.x,e.clientY-old.y);old.x=e.clientX;old.y=e.clientY
 })
 for(const k of ['pointerup','pointercancel','lostpointercapture'])on(root,k,e=>release(e.pointerId))
 on(root,'contextmenu',e=>e.preventDefault())
 on(window,'keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const k=keys[e.code]
  if(!k||dialog&&k!=='help'&&k!=='exit')return
  e.stopImmediatePropagation();e.preventDefault()
  if(!e.repeat)press(k,e.code)
 },{capture:true})
 on(window,'keyup',e=>release(e.code),{capture:true})
 on(window,'blur',releaseAll)
 on(document,'visibilitychange',()=>{if(document.hidden)releaseAll()})
 on(world.canvas,'webglcontextlost',()=>leave(true))
 tick.status=()=>({page,turn,mode:session.arena?.mode,hp:me(session.arena)?.hp,enemy:session.arena?.enemy,now,uid})
 tick.note=note
 tick.stop=()=>{
  if(stopped)return
  stopped=true;ctrl.abort();releaseAll()
  if(!quitting&&['fight','ready'].includes(session.arena?.stage)&&me(session.arena))session.send('withdraw')
  session.attach(null);world.stop();root.remove()
 }
 session.attach(tick)
 try{tick(0)}catch(error){tick.stop();throw error}
 return tick
}
