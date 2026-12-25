import {tickWar} from './front-rules.js'
import {clamp,floor} from './atlas.js'
import {warnings} from './rampart-rules.js'
import {age,day,exists,havens,isShade} from './siege-rules.js'
import {icon} from './mark.js'
const {cos,sin,hypot,atan2,max,min,exp}=Math
export const overlooks={
 bridge:['朱桥',1.3,15,36,.074,-.25],
 north:['雪山',-5,55,-99,-.14,-.47],
 sword:['剑阁',-90,51,-45,.11,-.59],
 forge:['炉火',33,33,104,-.08,-.53],
 court:['书院',.3,49,30,0,-.8]
}
export function driftControls(root,w,api,sky,getWar){
 const el=document.createElement('div')
 el.className='lyGhost';el.hidden=true;root.insertBefore(el,root.querySelector('.sqAsh'))
 const a=(key,body,label='')=>`<button type="button" data-soul="${key}" ${label?'aria-label="'+label+'"':''}>${body}</button>`
 el.innerHTML=`<div class="lyMist"></div>
  <div class="lyGhostTitle"><i></i><b>灵体巡游</b><span></span></div>
  <div class="lyFloat">${a('mute',icon('sound'),'声音')}${a('wide','俯瞰')}${a('wait','静候天倾')}</div>
  <div class="lySoulJoy" role="img" aria-label="拖动巡游"><i></i></div>
  <div class="lySoulY">${a('up','↑','升高')}${a('down','↓','降低')}</div>
  <div class="lyLook"><p>拖动环视　·　WASD 巡游　·　空格上升　X 下降</p>
  <div>${Object.entries(overlooks).map(([k,r])=>a(k,r[0])).join('')}</div></div>
  <div class="lyPassing" hidden><section><small>灵体巡游</small><h2>静候至天倾？</h2><p>跳过今日余下时间，亲眼看着群岛逐一沉入虚空。此后无法返回天倾之前。</p><div>${a('cancel','再看一会儿')}${a('skip','静候天倾')}</div></section></div>`
 const $=k=>el.querySelector('[data-soul="'+k+'"]')
 const joy=el.querySelector('.lySoulJoy'),pan=el.querySelector('.lyPassing'),sub=el.querySelector('.lyGhostTitle span'),help=el.querySelector('.lyLook p')
 const held=new Set(),fingers=new Map()
 const moveKeys=new Set('KeyW KeyS KeyA KeyD ArrowUp ArrowDown ArrowLeft ArrowRight Space KeyX ShiftLeft ShiftRight'.split(' '))
 let side=0,forward=0,height=0,turn=0,tilt=0,drag=null,stick=null,saved=false,dx=0,dy=0,buttonState=''
 const active=()=>!el.hidden&&isShade(w)
 const q=()=>w.fallen.cam
 function stop(){
  held.clear();fingers.clear()
  height=forward=side=turn=tilt=dx=dy=0;drag=stick=null
  joy.firstElementChild.style.transform=''
 }
 function lock(shown){
  stop();pan.hidden=!shown
  for(const e of el.children)if(e!==pan)e.inert=shown
  if(shown)$('cancel').focus({preventScroll:true})
  else $('wide').focus({preventScroll:true})
 }
 function focus(k){
  const [,x,y,z,yaw,pitch]=overlooks[k]
  Object.assign(q(),{x,y,z,yaw,pitch,zoom:5.25})
  sky(false);stop()
 }
 el.addEventListener('click',e=>{
  const k=e.target.closest('[data-soul]')?.dataset.soul
  if(!active()||!k)return
  if(k==='mute'){api.toggleMute();syncMute();return}
  if(k==='wide'){sky(!sky());return}
  if(k==='wait'&&age(w)<0){lock(true);return}
  if(k==='cancel'||k==='skip'){
   lock(false)
   if(k==='skip'&&age(w)<0){
    const war=getWar?.()
    if(war)tickWar(war,w.elapsed,'',day-w.elapsed)
    w.elapsed=day;api.save()
   }
   return
  }
  if(overlooks[k]){focus(k);api.sfx('wind');api.save()}
 })
 function syncMute(){
  $('mute').innerHTML=icon(api.muted?'mute':'sound')
  $('mute').setAttribute('aria-label',api.muted?'开启声音':'静音')
 }
 function keys(e){
  if(!active())return
  if(e.type==='keyup'){held.delete(e.code);return}
  if(!pan.hidden){
   if(e.code==='Escape'){lock(false);e.preventDefault()}
   if(e.code==='Tab'){e.preventDefault();$(document.activeElement===$('cancel')?'skip':'cancel').focus()}
   return
  }
  if(e.code==='KeyV'&&!e.repeat){sky(!sky());return}
  if(!moveKeys.has(e.code))return
  e.preventDefault();sky(false);held.add(e.code)
 }
 window.addEventListener('keyup',e=>keys(e),true)
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',stop)
 function grab(e){
  const r=joy.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
  const m=max(r.width*.34,hypot(x,y))
  dx=x/m;dy=-y/m
  joy.firstElementChild.style.transform=`translate(${dx*r.width*.34}px,${-dy*r.width*.34}px)`
 }
 el.addEventListener('pointerdown',e=>{
  if(!active()||!pan.hidden||e.button!==0)return
  const b=e.target.closest('button'),key=b?.dataset.soul
  if(key&&!['up','down'].includes(key))return
  const id=e.pointerId
  if(key)fingers.set(id,key==='up'?1:-1)
  else if(joy.contains(e.target)&&stick===null){stick=id;grab(e)}
  else if(!drag)drag={id,x:e.clientX,y:e.clientY}
  else return
  sky(false);el.setPointerCapture(id);e.preventDefault()
 })
 el.addEventListener('pointermove',e=>{
  if(stick===e.pointerId){grab(e);return}
  if(drag?.id!==e.pointerId||!active())return
  const f=3.76/max(370,min(innerHeight,innerWidth))
  const c=q()
  c.yaw-=(e.clientX-drag.x)*f;c.pitch=clamp(c.pitch-(e.clientY-drag.y)*f,-1.32,1.08)
  drag.x=e.clientX;drag.y=e.clientY
 })
 for(const k of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,e=>{
  const id=e.pointerId;fingers.delete(id)
  if(stick===id){stick=null;dx=dy=0;joy.firstElementChild.style.transform=''}
  if(drag?.id===id)drag=null
 })
 el.addEventListener('wheel',e=>{
  if(!active()||!pan.hidden)return
  e.preventDefault()
  q().zoom=clamp(q().zoom+e.deltaY*.006,2.25,14)
 },{passive:false})
 function update(dt,show){
  if(!show){
   if(!el.hidden){el.hidden=true;stop();saved=false}
   return
  }
  if(!saved){
   syncMute();el.hidden=false;saved=true
   lock(false);buttonState=''
   api.drift()
  }
  const t=age(w),wide=sky(),c=q(),kind=w.fallen.kind==='legion'?'魔潮':warnings[w.fallen.kind]?.[0]||'天魔'
  if(t>=0&&!pan.hidden)lock(false)
  const stage=t>=134?'星海将尽':t>=84?havens[w.last]?.name+'独存':t>=64?'双城诀别':t>=0?'群岛沉没':'殒于'+kind
  const signature=stage+String(wide)
  if(buttonState!==signature){
   buttonState=signature;sub.textContent=stage
   $('wide').textContent=wide?'随灵':'俯瞰'
   $('wait').hidden=t>=0
   el.classList.toggle('lySky',wide)
   help.textContent=wide?'轻点「随灵」返回':matchMedia('(pointer:coarse)').matches?'拖动转向　·　左侧巡游　·　右侧升降':'拖动环视　·　WASD 巡游　·　空格上升　X 下降'
  }
  if(t>=0)for(const [k,[,x,,z]] of Object.entries(overlooks)){
   $(k).disabled=!exists(w,havens[k]||{x,z})
  }
  else for(const k of Object.keys(overlooks))$(k).disabled=false
  if(!pan.hidden||wide)return
  const d=min(dt,.11),a=1-exp(-10*d),h=k=>held.has(k)?1:0
  const rate=(held.has('ShiftLeft')||held.has('ShiftRight'))?44:19
  const extra=[...fingers.values()].reduce((s,k)=>s+k,0)
  side+=(clamp(h('KeyD')-h('KeyA')+dx,-1,1)-side)*a
  forward+=(clamp(h('KeyW')-h('KeyS')+dy,-1,1)-forward)*a
  turn+=(h('ArrowLeft')-h('ArrowRight')-turn)*a;tilt+=(h('ArrowUp')-h('ArrowDown')-tilt)*a
  height+=(clamp(h('Space')-h('KeyX')+extra,-1,1)-height)*a
  c.yaw+=turn*1.8*d;c.yaw=atan2(sin(c.yaw),cos(c.yaw));c.pitch=clamp(c.pitch+tilt*1.5*d,-1.32,1.08)
  const speed=rate*d/max(1,hypot(side,forward))
  c.x=clamp(c.x+(cos(c.yaw)*side-sin(c.yaw)*forward)*speed,-160,160)
  c.z=clamp(c.z-(sin(c.yaw)*side+cos(c.yaw)*forward)*speed,-180,148)
  const ground=max(1,exists(w,c)?floor(c.x,c.z,c.y)+1.25:1)
  c.y=clamp(c.y+d*height*rate*.86,ground,145)
 }
 return {keys,update,focus}
}
