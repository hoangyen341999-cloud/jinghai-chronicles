const cast=[
 [0,'凌霄','燕山',require('../portraits/凌霄.webp')],
 [8,'飞霜','燕山',require('../portraits/飞霜.webp')],
 [7,'望岳','齐鲁',require('../portraits/望岳.webp')],
 [9,'晚荷','江南',require('../portraits/晚荷.webp')]
]
const songs=[
 ['tide','山海初晴','海岛漫游'],['sky','云上仙阙','御剑飞行'],['depth','龙渊浮光','水下奇境'],
 ['moon','夜泊听潮','月夜闲坐'],['rush','踏雪长风','策马滑雪'],['army','岛上旌旗','十岛守卫'],['doom','天门一战','天魔决战']
]
const icon=path=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const expand=icon('M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5')
const play='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M6 4a1 1 0 0 1 1.5-.87l13 8a1 1 0 0 1 0 1.74l-13 8A1 1 0 0 1 6 20Z"/></svg>'
const pause='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>'
function clock(t){
 const n=Math.floor(Math.max(0,t||0))
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}

export function openSalon({sound,onExit,onTry}){
 if(document.getElementById('salon'))return
 const root=document.createElement('dialog')
 root.id='salon'
 root.setAttribute('aria-label','侠客原画与鲸海原声')
 root.innerHTML=`
 <div class="sl-painting">
  <button class="sl-view" aria-label="查看完整原画"><img draggable="false" alt=""><span class="sl-caption"><b></b><em></em></span></button>
  <button data-salon-close>${icon('M20 12H4m7-7-7 7 7 7')}返回</button>
  <button class="sl-expand">${expand}全图</button>
  <div class="sl-selection">
   <div class="sl-cast" role="group" aria-label="切换侠客原画">
    ${cast.map(([id,name])=>`<button data-portrait="${id}" aria-pressed="false"><img draggable="false" alt=""><span>${name}</span></button>`).join('')}
   </div>
   <button data-try>试用 3D 形象${icon('M3 12h17m-7-7 7 7-7 7')}</button>
  </div>
 </div>
 <section class="sl-songs" aria-labelledby="sl-heading">
  <div class="sl-page">
   <div class="sl-head">
    <svg viewBox="0 0 64 46" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
     <path d="M3 31Q16 10 36 18Q53 24 53 12Q44 10 42 2Q52 2 55 8Q59 4 63 5Q61 11 56 12C54 28 44 34 33 33Q28 40 18 40L24 33Q11 35 3 31ZM4 30Q12 28 17 29M13 26h1M8 39q4-2 8 0m11 3q9-6 16-3t16-3M22 11q2-4-2-7m5 7q2-5 6-5"/>
    </svg>
    <h2 id="sl-heading">鲸海原声</h2>
   </div>
   <div class="sl-tracks">
    ${songs.map(([key,name,scene])=>`<button data-track="${key}" aria-pressed="false">
     <span class="sl-cue">${play}<i></i><i></i><i></i><i></i></span><b>${name}</b><small>${scene}</small>
    </button>`).join('')}
   </div>
   <div class="sl-controls">
    <button class="sl-toggle"></button>
    <div class="sl-info"><div><span role="status"></span><time></time></div><div class="sl-rail"><i></i></div></div>
   </div>
  </div>
 </section>`
 const get=sel=>root.querySelector(sel)
 const portraits=Array.from(root.querySelectorAll('[data-portrait]'))
 const tracks=Array.from(root.querySelectorAll('[data-track]'))
 const picture=get('.sl-view img'),view=get('.sl-view'),expandBtn=get('.sl-expand')
 const toggle=get('.sl-toggle'),message=get('[role=status]'),elapsed=get('time'),progress=get('.sl-rail i')
 let index=0,zoom=false,closed=false,chosen='tide',previous='',timer
 portraits.forEach((button,i)=>{button.querySelector('img').src=cast[i][3]})
 function show(i){
  index=(i+cast.length)%cast.length
  const [,name,place,src]=cast[index]
  picture.src=src
  picture.alt=name+'正面原画'
  get('.sl-caption b').textContent=name
  get('.sl-caption em').textContent=place
  get('[data-try]').setAttribute('aria-label','在照影台试用'+name+'的 3D 形象')
  portraits.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===index)))
 }
 function full(state){
  zoom=state
  root.classList.toggle('sl-full',zoom)
  view.setAttribute('aria-label',zoom?'收起原画':'查看完整原画')
  expandBtn.innerHTML=zoom?icon('M5 5l14 14M19 5 5 19')+'收起':expand+'全图'
  if(zoom)expandBtn.focus()
 }
 function refresh(){
  const {key,next,error,muted,position,duration}=sound.status()
  const active=next??key,playing=!!active&&!error&&!muted
  if(songs.some(([k])=>k===active))chosen=active
  const title=songs.find(([k])=>k===chosen)[1]
  const label=error?'未能播放，点此重试':muted?'已静音':playing?(key===chosen?title:'正在载入 '+title):'点播试听'
  const stamp=label+chosen+playing
  if(stamp!==previous){
   previous=stamp
   toggle.innerHTML=playing?pause:play
   toggle.setAttribute('aria-label',(playing?'暂停':'播放')+title)
   message.textContent=label
   tracks.forEach(button=>button.setAttribute('aria-pressed',String(playing&&button.dataset.track===chosen)))
  }
  const live=playing&&key===chosen&&duration>0
  const text=live?clock(position)+' / '+clock(duration):''
  if(elapsed.textContent!==text)elapsed.textContent=text
  progress.style.transform='scaleX('+(live?Math.min(1,Math.max(0,position/duration)):0)+')'
 }
 function audition(key){
  const state=sound.status()
  const stop=(state.next??state.key)===key&&!state.error&&!state.muted
  chosen=key
  sound.audition(stop?'':key)
  refresh()
 }
 function finish(tryFace){
  if(closed)return
  closed=true
  clearInterval(timer)
  for(const type of ['keydown','keyup','keypress'])window.removeEventListener(type,keys,true)
  root.close()
  root.remove()
  if(tryFace)onTry(cast[index][0])
  else onExit()
 }
 function keys(e){
  e.stopImmediatePropagation()
  if(e.type!=='keydown')return
  if(e.key==='Escape'){
   e.preventDefault()
   if(!e.repeat)zoom?full(false):finish(false)
  }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   show(index+(e.key==='ArrowLeft'?-1:1))
   if(portraits.includes(e.target))portraits[index].focus()
  }else if((e.key==='ArrowUp'||e.key==='ArrowDown')&&tracks.includes(e.target)){
   e.preventDefault()
   tracks[(tracks.indexOf(e.target)+(e.key==='ArrowUp'?tracks.length-1:1))%tracks.length].focus()
  }
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-salon-close'))finish(false)
  else if(b.hasAttribute('data-try'))finish(true)
  else if(b===view||b===expandBtn)full(!zoom)
  else if(b===toggle)audition(chosen)
  else if(b.dataset.track)audition(b.dataset.track)
  else if(b.hasAttribute('data-portrait'))show(portraits.indexOf(b))
 })
 root.addEventListener('cancel',e=>{
  e.preventDefault()
  zoom?full(false):finish(false)
 })
 show(0)
 refresh()
 document.body.append(root)
 for(const type of ['keydown','keyup','keypress'])window.addEventListener(type,keys,true)
 get('[data-salon-close]').autofocus=true
 root.showModal()
 timer=setInterval(refresh,200)
}
