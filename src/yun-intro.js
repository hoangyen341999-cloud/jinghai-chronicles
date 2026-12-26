import {art} from './images.js'
import {roster} from './cast-data.js'
import {castById} from './cast.js'
import {same} from './mirror-sheet.js'
import {castPhoto,castThumb} from './cast-images.js'
import {atelier} from './mirror-stage.js'
import {portraitImage} from './portrait-atlas.js'
import {playLights} from './yun-intro-lights.js'

const actors=roster.slice(0,20)
const icon=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const crest=`<svg aria-hidden="true" viewBox="0 0 160 30" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="M1 18h35l5-4 4 4h19c10 0 16 5 16 10 0-5 7-10 16-10h19l4-4 5 4h35M20 21h28l4-4 4 4h8m32 0h8l4-4 4 4h26M57 12q14-2 23 9 9-11 23-9"/><path fill="currentColor" d="M80 19C76 9 63 14 62 5c8 3 15-2 18 9 4-11 11-6 18-9-1 9-13 4-18 14Z"/></svg>`
const leaf=icon('M2 12h20M7 7l-5 5 5 5m3-5 3-3 3 3-3 3z')
const note=icon('M9 17V6l11-3v12M9 9l11-3M9 17a3.5 2.6-20 1 1-7 2 3.5 2.6-20 1 1 7-2M20 15a3.5 2.6-20 1 1-7 2 3.5 2.6-20 1 1 7-2')
const mark=icon('M12 1L23 12 12 23 1 12Z').replace('</svg>', '<path d="M8 12l3 3 5-6"/></svg>')
const poems=['鲸驮着十岛的记忆，游过云海。','有一盏灯，从鲸背落入人间。','魔潮将至。谁来守住最后一盏灯？']
const brush=word=>Array.from(word,ch=>`<span>${ch}</span>`).join('')
const artImage=(src,alt='')=>{
 const image=new Image()
 image.alt=alt;image.draggable=false;image.src=src
 return image
}
let current,heard=false
export function openIntro({onEnter,onMusic,onMute,muted=false,face,slots,started=false,step='intro',mode='peace',onHome,onCrew}){
 current?.()
 const root=document.createElement('div'),ocean=document.getElementById('ocean'),inert=ocean?.inert
 if(ocean)ocean.inert=true
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const $=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 let id=started&&face?null:actors[face?.likeness-16]?face.likeness:16
 let preview,frame,start,lastFrame=-1,lastShot=-1,unlocked=heard,pending=0,closed=false
 const previousCamera=window.atelierShot
 const unlock=()=>{if(!unlocked){unlocked=heard=true;onMusic?.();setMusic()}}
 const close=()=>{
  if(closed)return
  closed=true;cancelAnimationFrame(frame)
  if(ocean)ocean.inert=inert
  preview?.stop()
  if(previousCamera)window.atelierShot=previousCamera
  current=null;root.remove()
 }
 current=close
 root.id='yunIntro';root.tabIndex=-1
 root.setAttribute('role','dialog');root.setAttribute('aria-modal','true')
 root.setAttribute('aria-label','鲸海纪元 · 剑气长城 · 凌霄篇')
 root.innerHTML=`
 <div class="yunCinema" hidden>
  <div class="yunSky"></div>
  <div class="yunLogo">
   ${crest}
   <div class="yunBrand">鲸海纪元</div>
   <div class="yunWord">${brush('剑气长城')}<b>凌霄篇</b></div>
  </div>
  <div class="yunLine" aria-live="polite"></div>
  <div class="yunVersion"></div><div class="yunTime"></div>
 </div>
 <div class="yunCast" hidden>
  <div class="yunWash"></div>
  <div class="yunHero"><div class="yunStill"></div><div class="yunReal" hidden><canvas></canvas></div></div>
  <div class="yunBio" aria-live="polite"></div>
  <div class="yunBook">
   <div class="yunHeading">${crest}<strong>选择执灯人</strong></div>
   <div class="yunFaces">${actors.map(([,name,job],i)=>`<button data-yun-id="${16+i}" aria-label="${name} · ${job}" title="${name}"><img draggable="false" alt=""></button>`).join('')}
   <button id="yunKeep" aria-label="保留当前造型" title="保留当前造型" ${face?'':'hidden'}>${icon('M12 21C7 18 3 14 3 9a9 9 0 0118 0c0 5-4 9-9 12ZM6 13q6-5 12 0M12 5a3 3 0 110 6 3 3 0 010-6Z')}<span>当前造型</span></button></div>
   <button id="yunNext" class="yunGo">选择模式</button>
  </div>
 </div>
 <div class="yunMode" hidden>
  <button data-yun-mode="peace"><span class="yunScene"></span><span class="yunRoad">${mark}<strong>普通</strong><span>无倒计时，悠游十岛，<br>替故人续写回音。</span></span></button>
  <button data-yun-mode="siege"><span class="yunScene"></span><span class="yunRoad">${mark}<strong>魔族入侵</strong><span>24 分钟内找回四印，<br>终局守住最后一盏灯。</span></span></button>
  <button id="yunEnter" class="yunGo">进入山海</button>
 </div>
 <canvas class="yunLight" aria-hidden="true"></canvas>
 <div class="yunLeft">
  <button id="yunCrew">${icon('M2 20Q3 13 10 13T18 20M10 3a4 4 0 1 1 0 8a4 4 0 1 1 0-8M16 4q7 3 1 7m1 3q4 0 4 5')}好友同游</button>
  <button id="yunReplay">${icon('M4 9a8.5 8.5 0 11-.1 6M4 3v6h6M10 9v7l6-3.5Z')}重映序章</button>
  <button id="yunBack">${leaf}重选人物</button>
 </div>
 <div class="yunRight">
  <button id="yunHome" ${onHome?'':'hidden'}>${icon('M2 10Q8 9 12 3q4 6 10 7M5 11v7m14-7v7M2 20h20M8 18v-5h8v5')}主画面</button>
  <button id="yunMusic">${note}</button>
  <button id="yunSkip">跳过${icon('M4 5l8 7-8 7m8-14 8 7-8 7')}</button>
 </div>
 <dialog class="yunConfirm" aria-labelledby="yunQuestion" aria-describedby="yunWarning">
  <h2 id="yunQuestion">覆盖当前造型？</h2>
  <p id="yunWarning">自定义造型尚未存入照影台画册。<br>换成「<b></b>」的预设后，原造型无法恢复。</p>
  <div><button id="yunRetain">保留当前造型</button><button id="yunReplace">确认覆盖</button></div>
  <button id="yunCancel">取消</button>
 </dialog>`
 document.body.append(root)
 const guard=$('.yunConfirm')
 $('.yunVersion').textContent='凌霄篇　·　'+(document.title.match(/v[0-9.]+/i)?.[0]||'v5.6.0')
 const scenes=[$('.yunSky'),$('.yunWash'),...all('.yunScene')]
 const lights=playLights($('.yunLight'),reduced)
 const setMusic=()=>{
  const b=$('#yunMusic')
  b.setAttribute('aria-pressed',String(unlocked&&!muted))
  b.title=muted||!unlocked?'打开音乐':'关闭音乐';b.setAttribute('aria-label',b.title)
 }
 function selectMode(value){
  mode=value;root.dataset.mode=mode
  for(const b of all('[data-yun-mode]'))b.setAttribute('aria-pressed',String(b.dataset.yunMode===mode))
 }
 function selectCast(next){
  id=next
  const keep=id===null,real=$('.yunReal'),still=$('.yunStill'),token=++pending
  const [,name,job,place,story]=actors[id-16]||['','故人','当前造型','照影台','带着你留下的模样，重回这片海。']
  $('.yunBio').innerHTML=`<div class="yunWho"><strong>${brush(name)}</strong><span>${job}</span></div><div class="yunTale"><b>${place}</b>${story}</div>`
  for(const b of all('[data-yun-id],#yunKeep'))b.setAttribute('aria-pressed',String(b.id?keep:+b.dataset.yunId===id))
  real.hidden=true
  const img=artImage(keep?art.lantern:castPhoto(id),keep?'':name+' · 定妆写真')
  img.decode().catch(()=>{}).then(()=>{
   if(closed||token!==pending)return
   still.replaceChildren(img)
  })
  if(keep){
   // Only the owner's saved appearance needs a live, fully fitted model.
   const photo=portraitImage(face?.likeness)
   Promise.resolve(photo?.decode()).catch(()=>{}).then(()=>{
    if(closed||token!==pending||step!=='cast')return
    try{
     real.hidden=false
     preview??=atelier(real,{bareCape:true,costume:'sail',color:'#244b53',quality:'lite',modes:{visage:{face}}},face)
     preview.light(2);preview.draw(.05)
    }catch{real.hidden=true}
   })
  }
 }
 function show(next){
  step=next;root.dataset.step=step
  $('.yunCinema').hidden=$('#yunSkip').hidden=step!=='intro'
  $('.yunCast').hidden=$('#yunReplay').hidden=step!=='cast'
  $('.yunMode').hidden=$('#yunBack').hidden=step!=='mode'
  $('#yunCrew').hidden=!onCrew||step!=='intro'
  $('#yunHome').hidden=!onHome||step==='intro'
  if(step==='intro'){
   if(!scenes[0].children.length){
    const day=document.createElement('picture'),src=document.createElement('source')
    src.media='(max-aspect-ratio: 9/10)';src.srcset=art.portrait
    day.append(src,artImage(art.haven));scenes[0].append(day,artImage(art.lantern),artImage(art.starwar))
   }
   start=performance.now();lastShot=-1;shot(0)
  }else if(step==='cast'){
   if(!scenes[1].firstChild){
    scenes[1].append(artImage(art.moon))
    for(const b of all('[data-yun-id]'))b.firstChild.src=castThumb(+b.dataset.yunId)
   }
   selectCast(id)
  }else{
   if(!scenes[2].firstChild){scenes[2].append(artImage(art.lantern));scenes[3].append(artImage(art.starwar))}
   selectMode(mode)
  }
  root.focus({preventScroll:true})
 }
 function shot(i){
  if(i===lastShot)return
  root.dataset.shot=lastShot=i
  $('.yunLine').textContent=poems[i]
 }
 function tick(now){
  if(closed)return
  frame=requestAnimationFrame(tick)
  const dt=(now-lastFrame)*.001
  if(dt<.022)return
  lastFrame=now
  let t=(now-start)*.001
  if(step==='intro'){
   if(t>=14.4)show('cast')
   else{
    shot(t>=9.15?2:t>=4.45?1:0)
    $('.yunTime').style.transform='scaleX('+Math.max(0,t/14.4)+')'
   }
  }
  if(step==='cast'&&id===null&&preview&&!$('.yunReal').hidden)preview.draw(Math.min(.075,dt))
  lights(step,step==='intro'?t:now*.001,mode)
 }
 function enter(choice){
  if(guard.open)guard.close()
  close();onEnter({id:choice,mode})
 }
 function requestEntry(){
  if(id===null||!started||!face)return enter(id)
  // A portrait ID survives sculpting. Compare the entire look, including body, hair and clay.
  const preset=castById(face.likeness)
  if(preset&&same(face,preset.face))return enter(id)
  if(Array.isArray(slots)&&slots.slice(0,6).some(slot=>slot?.face&&same(face,slot.face)))return enter(id)
  $('#yunWarning b').textContent=castById(id).name
  guard.showModal()
 }
 const actions={
  yunReplay:()=>show('intro'),yunSkip:()=>show('cast'),yunNext:()=>show('mode'),yunBack:()=>show('cast'),
  yunCrew:()=>{close();onCrew?.()},
  yunKeep:()=>selectCast(null),yunEnter:requestEntry,yunHome:()=>{close();onHome?.()},
  yunRetain:()=>enter(null),yunReplace:()=>enter(id),yunCancel:()=>guard.close(),
  yunMusic:()=>{if(!unlocked&&!muted)return unlock();onMute?.();muted=!muted;unlock();setMusic()}
 }
 root.addEventListener('pointerdown',e=>{if(!e.target.closest('#yunMusic'))unlock()})
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b?.id!=='yunMusic')unlock()
  if(!b)return
  if(b.dataset.yunId)selectCast(+b.dataset.yunId)
  else if(b.dataset.yunMode)selectMode(b.dataset.yunMode)
  else actions[b.id]?.()
 })
 root.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const key=e.key
  if(key==='Tab'){
   const choices=[...all(guard.open?'.yunConfirm button':'button')].filter(b=>b.getClientRects().length)
   const i=choices.indexOf(document.activeElement)
   if(e.shiftKey?i<=0:i===choices.length-1){e.preventDefault();choices[e.shiftKey?choices.length-1:0].focus()}
   return
  }
  if(guard.open){
   if(e.repeat&&key==='Enter')e.preventDefault()
   return
  }
  if(!e.target.closest('#yunMusic'))unlock()
  if(key==='Escape'){e.preventDefault();if(!e.repeat)(step==='intro'?actions.yunSkip:step==='mode'?actions.yunBack:onHome?actions.yunHome:null)?.()}
  if(key==='Enter'){
   if(e.repeat){e.preventDefault();return}
   // Tab moves focus without selecting. Let the button's native click choose
   // a new option. Only Enter on the active choice is a shortcut to confirm.
   const choice=e.target.closest('[data-yun-mode],[data-yun-id],#yunKeep')
   if(e.target!==root&&choice?.getAttribute('aria-pressed')!=='true')return
   e.preventDefault()
   const confirm=step==='intro'?actions.yunSkip:step==='cast'?actions.yunNext:actions.yunEnter
   confirm()
  }
  if(key.startsWith('Arrow')&&step!=='intro'){
   e.preventDefault()
   if(step==='mode'){selectMode(mode==='peace'?'siege':'peace');$('[data-yun-mode="'+mode+'"]').focus()}
   else{
    const n=getComputedStyle($('.yunFaces')).gridTemplateColumns.split(' ').length
    selectCast(16+((id??16)-16+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[key])+20)%20)
    $('[data-yun-id="'+id+'"]').focus()
   }
  }
 })
 setMusic();show(step);frame=requestAnimationFrame(tick)
 return close
}
