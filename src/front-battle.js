import {celebrate} from './reward.js'
import {enlist,withdraw,tickField,total} from './front-rules.js'
import {legionView} from './legion.js'
import {found} from './memory.js'
import {clamp} from './atlas.js'

const btn=(id,name,key='')=>`<button data-ft="${id}">${name}${key?'<kbd>'+key+'</kbd>':''}</button>`
export function guardIsland(host,s,q,api){
 const w=s.modes.fronts,g=enlist(w,q)
 host.innerHTML=`<div class="ftBattle"><div class="ftField"></div><div class="ftCrown">
 <div class="ftHome">${btn('exit','‹ 战图')}${btn('camera','近观')}<div><b>${q.name}</b><small>${q.unit}<span data-rule="guard"></span></small></div></div>
 <div class="ftEnemy"><div><b data-rule="left"></b><span data-rule="taint"></span></div><i><em></em></i></div>
 </div><div class="ftBottom"><div class="ftHelp"><b data-rule="health"></b><span data-rule="guide"></span></div>
 <div class="ftStick"><i></i></div><div class="ftSkills">${btn('weapon','切换','E')}${btn('dash','闪避','空格')}${btn('power','净化','Q')}${btn('attack','斩','J')}</div>
 </div><div class="ftOver" hidden></div></div>`
 const $=q=>host.querySelector(q)
 const root=$('.ftBattle'),field=$('.ftField'),end=$('.ftOver'),stick=$('.ftStick')
 const view=legionView(field,s,q)
 const ac=new AbortController(),on=(obj,k,fn,opts={})=>obj.addEventListener(k,fn,{...opts,signal:ac.signal})
 const keys=new Set(),cmd={},joy={x:0,z:0}
 const act=k=>{
  if(w.hp<=0)return
  if(k==='exit'){api.exit();return}
  if(done)return
  if(k==='camera'){close=!close;view.setClose?.(close);action('camera',close?'全景':'近观');return}
  if(k==='weapon'){cmd.weapon=g.p.weapon==='sword'?'bow':'sword';api.sfx('tap')}
  if(k==='power')cmd.power=true
  if(k==='dash')cmd.dash=true
 }
 let close=false
 let finger=null,firing=null,done=false,stopped=false,attack=false,aim=null,hint=0
 const pad=e=>{
  const r=stick.getBoundingClientRect(),u=(e.clientX-r.left)/r.width-.5,v=(e.clientY-r.top)/r.height-.5
  const l=Math.max(.28,Math.hypot(u,v))
  joy.x=u/l;joy.z=v/l
  stick.firstChild.style.transform=`translate(${joy.x*70}%,${joy.z*70}%)`
 }
 const cancel=()=>{keys.clear();finger=firing=aim=null;attack=false;joy.x=joy.z=0;stick.firstChild.style.transform='';delete cmd.attack;delete cmd.aim;cmd.dash=cmd.power=false}
 on(window,'blur',cancel)
 on(document,'visibilitychange',cancel)
 on(window,'keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.code,fn={KeyQ:'power',Space:'dash',KeyK:'dash',KeyE:'weapon',Escape:'exit'}[k]
  if(fn||/^(Key[WASDJ]|Arrow.*)$/.test(k)){
   e.preventDefault();keys.add(k);if(fn&&!e.repeat)act(fn)
  }
 })
 on(window,'keyup',e=>keys.delete(e.code))
 on(root,'click',e=>{const b=e.target.closest('[data-ft]');if(b)act(b.dataset.ft)})
 on(root,'contextmenu',e=>e.preventDefault())
 on(root,'pointerdown',e=>{
  if(done||e.button!==0)return
  if(stick.contains(e.target)){finger=e.pointerId;pad(e)}
  else if(field.contains(e.target)||e.target.closest('[data-ft=attack]')){
   firing=e.pointerId;attack=true
   if(field.contains(e.target))aim=view.pick(e.clientX,e.clientY)
  }else return
  if(firing===e.pointerId){cmd.attack=true;cmd.aim=aim}
  e.preventDefault();root.setPointerCapture(e.pointerId)
 })
 on(root,'pointermove',e=>{
  if(finger===e.pointerId)pad(e)
  if(firing===e.pointerId&&aim)aim=view.pick(e.clientX,e.clientY)
 })
 for(const k of ['pointerup','pointercancel','lostpointercapture'])on(root,k,e=>{
  if(finger===e.pointerId){finger=null;joy.x=joy.z=0;stick.firstChild.style.transform=''}
  if(firing===e.pointerId){attack=false;firing=null;aim=null}
 })
 const rule=(k,t)=>{const el=$('[data-rule='+k+']');if(el.textContent!==t)el.textContent=t}
 const action=(k,t)=>{const el=$('[data-ft='+k+']').firstChild;if(el.nodeValue!==t)el.nodeValue=t}
 const held=(k,b)=>Number(keys.has(k)||keys.has(b))
 const bar=$('.ftEnemy em')
 function render(){
  const bow=g.p.weapon==='bow'
  action('attack',bow?'射':'斩');action('weapon',bow?'换剑':'换弓')
  action('power',w.pulse>0?Math.ceil(w.pulse)+' s':g.relic?'星落':'净化')
  action('dash',g.p.roll>0?g.p.roll.toFixed(1):'闪避')
  rule('guard','　'+g.guards.length+' / '+q.count)
  rule('left','魔军余 '+(total-g.kills-g.allied-g.breach))
  rule('taint','侵蚀 '+Math.floor(g.taint*100)+'%')
  bar.style.width=g.taint*100+'%'
  rule('health','气血 '+Math.ceil(w.hp)+'　·　斩魔 '+g.kills+(g.relic?'　✦ 长明星':''))
  const risk=g.bombs.some(b=>Math.hypot(b.x-g.p.x,b.z-g.p.z)<b.r)
  root.classList.toggle('ftDanger',risk||w.hp<25)
  rule('guide',risk?'将要自爆　·　闪避或净化':hint>3&&hint<8?'守住金线　·　紫斑会持续伤身':(matchMedia('(pointer:coarse)').matches?'摇杆':'WASD')+' 移动　·　长按'+(bow?'射锁敌，点选集火':'斩近身，撤出爆圈'))
 }
 function over(){
  done=true;cancel()
  const saved=g.result==='saved',death=!w.hp
  if(death)api.fall('legion')
  else if(saved)found(s,'defended/'+q.id,'守住'+q.name,q.unit+'余 '+g.guards.length+' 人，亲手斩魔 '+g.kills+'。')
  api.save();api.sfx(saved&&!death?'win':'fail')
  if(saved&&!death)celebrate('front','守住'+q.name,'亲斩 '+g.kills+'　·　守军归来 '+g.guards.length+' 人')
  root.classList.toggle('ftLost',g.result==='lost')
  end.hidden=false
  end.innerHTML=`<section><small>${q.name}　 /　${q.unit}</small><h2>${death?'剑折 · 魂游':saved?'山河尚在':'此岛失守'}</h2>
  <p>${death?'化作一缕灵光，回望山海。':'亲斩 '+g.kills+'　·　守军斩杀 '+g.allied+'　·　越线 '+g.breach}</p>
  ${death?'':`<p>${saved?'尚有 '+g.guards.length+' 人归来。对天魔的破甲伤害提升 5%。':'魔气已漫过金线，去救下一座岛。'}</p>${btn('exit','返回战图')}`}</section>`
 }
 function step(dt){
  if(stopped)return
  if(done){if(g.result==='lost')root.style.setProperty('--fall',w.sites[q.i].ruin||0);return}
  hint+=dt
  const hits=g.kills,old=g.p.cd,d=g.p.roll,c=w.pulse
  const x=joy.x+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  const z=joy.z+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
  const count=Math.ceil(dt*40)
  for(let i=0;i<count&&!g.result&&w.hp>0;i++){
   tickField(g,q,dt/count,{x,z,attack:attack||keys.has('KeyJ'),aim,...cmd},w)
   delete cmd.aim;delete cmd.attack;cmd.weapon=null;cmd.power=cmd.dash=false
  }
  if(w.pulse>c)api.sfx('wind')
  else if(g.p.roll>d)api.sfx('dodge')
  else if(g.kills>hits)api.sfx('hit')
  else if(g.p.cd>old&&g.p.weapon==='sword')api.sfx('slash')
  view.draw(g,dt);render()
  if(!w.hp||g.result)over()
 }
 step.stop=()=>{stopped=true;ac.abort();view.dispose();withdraw(g);api.save()}
 step.status=()=>({id:q.id,weapon:g.p?.weapon,hp:w.hp,kills:g.kills,guard:g.guards.length,left:g.enemies.length,result:g.result,taint:g.taint,t:g.t,stats:view.stats?.()})
 return step
}
