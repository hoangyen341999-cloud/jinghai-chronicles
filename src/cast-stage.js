import {fullPlate,hasPlate,fullBodyImage} from './full-plates.js'
import {castByCode,castById,castList,candidate} from './cast.js'
import {castThumb,castPhoto} from './cast-images.js'
import {portraitImage} from './portrait-atlas.js'
import {atelier} from './mirror-stage.js'
import {people,hosts,tutors,aides} from './mentors.js'
import {esc,icon} from './mark.js'

const volumes=[
 ['岛主',hosts.map(q=>q.code)],
 ['师友',tutors.flatMap((m,i)=>[m.code,aides[i].code])],
 ...[['故人','N'],['男侠','M'],['女侠','F'],['宾客','B']].map(([n,k])=>[n,castList.filter(p=>p.code[0]===k).map(p=>p.code)])
]
let current
const button=(k,name)=>'<button type="button" data-qy="'+k+'">'+name+'</button>'
export function inspectGuest(code='N04',tryFace=null){
 if(typeof code==='number')code=castById(code)?.code
 const chosen=castByCode(code)
 if(!chosen)return
 current?.()
 const dlg=document.createElement('dialog')
 dlg.id='qyTheatre';dlg.setAttribute('aria-label','山海群英录 · 立体赏鉴')
 dlg.innerHTML=`<section class="qyBay"><canvas aria-label="三维角色，拖动转身，双指或滚轮缩放"></canvas>
 <img hidden class="qyReference" alt="角色写真">
 <div class="qyTop">${button('back',icon('back')+'返回')}${button('near','查看近照')+button('source','对照写真')}</div>
 <div class="qyName"><small></small><b></b></div>
 <div class="qyLamps">${['晴岚','夕照','月华'].map((l,i)=>button('light/'+i,l)).join('')}</div>
 <div class="qyBottom">${button('orbit','自动环看')+['近看','半身','全身'].map((l,i)=>button('lens/'+i,l)).join('')+button('pose','平静')+button('photo',icon('camera'))}</div>
 <span class="qyWait">入画中</span>
 </section><aside class="qyShelf"><div class="qyCap"><h2>山海群英录</h2><span>鲸海<br>纪元</span></div>
 <nav>${volumes.map(([n],i)=>button('tab/'+i,n)).join('')}</nav>
 <div class="qyStrip"></div><div class="qyBio"><strong></strong><p></p>${button('try','到照影台捏脸')}</div></aside>`
 const $=s=>dlg.querySelector(s),all=s=>[...dlg.querySelectorAll(s)],at=k=>$('[data-qy="'+k+'"]')
 const stage=$('.qyBay'),canvas=$('canvas'),strip=$('.qyStrip'),image=$('img'),ctrl=new AbortController()
 const watch=(target,ev,fn,opts={})=>target.addEventListener(ev,fn,{...opts,signal:ctrl.signal})
 const previous=document.activeElement
 document.body.append(dlg)
 dlg.showModal()
 const hands=new Map()
 // A dialogue may already have an atelier open. Restore its QA camera on close.
 const underlyingShot=window.atelierShot
 let slot=volumes.findIndex(([,q])=>q.includes(code)),pick=chosen,preview,spin=false,pose=0,paused=false,last=0,frame,closed=false,zoom=2,theme=0,token=0,ready=false
 function close(){
  if(closed)return
  closed=true;current=null;cancelAnimationFrame(frame);ctrl.abort()
  preview?.stop();if(underlyingShot)window.atelierShot=underlyingShot
  dlg.close();dlg.remove()
  if(previous?.isConnected)previous.focus({preventScroll:true})
 }
 current=close
 const mark=(k,n)=>all('[data-qy^="'+k+'/"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.qy===k+'/'+n)))
 function tab(i){
  slot=i;mark('tab',i)
  strip.innerHTML=volumes[i][1].map(k=>{
   const v=castByCode(k),assignment=people.find(p=>p.code===k)
   const label=i===0?assignment.place.name:i===1?(assignment.art+'艺'+(assignment.master?'书僮':'先生')):v.job
   return button('view/'+k,'<img alt="" draggable="false" src="'+castThumb(v.id)+'"><span>'+v.name+'<small>'+label+'</small></span>')
  }).join('')
 }
 function ref(on,near=false){
  paused=on;image.hidden=!on
  const both=hasPlate(pick.id)
  at('near').hidden=!on||!both
  at('near').dataset.near=String(near)
  at('near').textContent=near?'查看全身':'查看近照'
  if(on)image.src=both&&!near?fullPlate(pick.id):castPhoto(pick.id)
  image.alt=pick.name+(both&&!near?'全身定妆照':'面容近照')
  at('source').textContent=on?'回到三维':both?'全身定妆照':'对照写真'
  dlg.classList.toggle('qyPaper',on)
 }
 function orbit(on){
  spin=on
  at('orbit').textContent=on?'暂停环看':'自动环看'
  at('orbit').setAttribute('aria-pressed',String(on))
 }
 function lens(i){zoom=i;preview?.lens(i);mark('lens',i)}
 function light(i){theme=i;preview?.light(i);mark('light',i)}
 function mood(i){
  pose=i;preview?.pose(i)
  at('pose').textContent=['平静','浅笑','惊喜','闭目'][pose]
 }
 async function view(k){
  const n=++token
  pick=castByCode(k)
  ready=false;dlg.dataset.ready='';dlg.dataset.who=k
  const q=people.find(p=>p.code===k),inOffice=slot<=1&&q
  $('.qyName small').textContent=inOffice?q.place.name+' · '+q.job:pick.code+' · '+pick.job
  $('.qyName b').textContent=pick.name
  $('.qyBio strong').textContent=inOffice?q.place.name+' · '+(q.master?'随堂书僮':q.art?q.art+'艺先生兼岛主':'岛主'):pick.place+' · '+pick.job
  $('.qyBio p').textContent=inOffice?q.speech:pick.story
  at('try').hidden=!tryFace||!(candidate(pick.id)||hasPlate(pick.id))
  mark('view',k)
  at('view/'+k)?.scrollIntoView({block:'nearest',inline:'nearest'})
  $('.qyWait').textContent='入画中';$('.qyWait').hidden=false;canvas.style.opacity=0
  ref(false);orbit(false);mood(0)
  const photo=portraitImage(pick.id)
  try{await Promise.all([photo.decode(),fullBodyImage(pick.id)?.decode()])}catch{if(n===token&&!closed)$('.qyWait').textContent='肖像未能载入';return}
  if(n!==token||closed)return
  try{
   if(!preview)preview=atelier(stage,{bareCape:true,costume:'sail',color:'#244b53',quality:'high',modes:{visage:{face:pick.face}}},pick.face)
   preview.collection(true);preview.show(pick.face);preview.angle(0);lens(zoom);light(theme)
   preview.draw(.075)
   canvas.style.opacity=1;$('.qyWait').hidden=true;ready=true;dlg.dataset.ready=k
  }catch(error){
   $('.qyWait').textContent='三维预览暂不可用，可查看写真'
   console.error(error)
  }
 }
 function tick(now){
  if(closed)return
  const dt=Math.min(.085,(now-last)*.001);last=now
  if(!paused&&ready&&preview){
   if(spin)preview.spin(dt)
   preview.draw(dt)
  }
  frame=requestAnimationFrame(tick)
 }
 const follow=d=>{
  const list=volumes[slot][1]
  view(list[(list.indexOf(pick.code)+d+list.length)%list.length])
 }
 watch(dlg,'cancel',e=>{e.preventDefault();close()})
 watch(dlg,'click',e=>{
  const b=e.target.closest('[data-qy]')
  if(!b)return
  const [key,arg]=b.dataset.qy.split('/')
  if(key==='back')close()
  if(key==='source')ref(!paused)
  if(key==='near')ref(true,at('near').dataset.near!=='true')
  if(key==='tab'){tab(+arg);view(volumes[slot][1][0])}
  if(key==='view')view(arg)
  if(key==='light')light(+arg)
  if(key==='orbit')orbit(!spin)
  if(key==='pose')mood((pose+1)%4)
  if(key==='lens')lens(+arg)
  if(key==='photo')preview?.photo()
  if(key==='try'&&(candidate(pick.id)||hasPlate(pick.id))&&tryFace){close();tryFace(pick.id)}
 })
 watch(window,'keydown',e=>{
  if(e.key==='Tab')return
  e.stopImmediatePropagation()
  if(e.key==='Escape'){e.preventDefault();paused?ref(false):close()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();follow(e.key==='ArrowLeft'?-1:1)}
 },{capture:true})
 const span=()=>{const [a,b]=[...hands.values()];return b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0}
 watch(canvas,'pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId);hands.set(e.pointerId,{x:e.clientX,y:e.clientY});orbit(false)
 })
 watch(canvas,'pointermove',e=>{
  const old=hands.get(e.pointerId)
  if(!old||!preview)return
  const len=span(),x=e.clientX,y=e.clientY
  hands.set(e.pointerId,{x,y})
  if(len)preview.wheel(len/span())
  else preview.turn(x-old.x,y-old.y)
 })
 watch(canvas,'lostpointercapture',e=>hands.delete(e.pointerId))
 watch(canvas,'wheel',e=>{e.preventDefault();preview?.wheel(Math.exp(Math.max(-300,Math.min(e.deltaY,300))*.0014))},{passive:false})
 at('photo').setAttribute('aria-label','保存实机照片')
 tab(slot);view(code);frame=requestAnimationFrame(tick)
 return close
}
