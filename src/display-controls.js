// This overlay lives outside the world HUD. It never switches the character
// to idle or "away", and fullscreen always belongs to the complete document.
import {t} from './locales.js'

const paths={
 enter:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 exit:'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5',
 eye:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 clear:'M3 3l18 18M5.6 8Q3 10 2 12q5 8 13.5 6M9 6Q17 4 22 12q-1 2-3 4M9 10q-2 5 4 5'
}
const svg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[path]+'"/></svg>'
export function displayControls({surface,clearPads,back}){
 const html=document.documentElement,canvas=document.querySelector('#mountain')
 const box=document.createElement('div')
 box.id='screenDock'
 box.setAttribute('role','group')
 box.setAttribute('aria-label','全屏与净屏')
 box.innerHTML='<button type="button" id="screenFull" aria-keyshortcuts="Alt+Enter">'+svg('enter')+svg('exit')+'<span></span></button>'+
  '<button type="button" id="screenClear" aria-keyshortcuts="H">'+svg('clear')+svg('eye')+'<span></span></button>'
 box.hidden=true
 const hint=document.createElement('div')
 hint.id='screenHint';hint.setAttribute('role','status')
 const help=document.createElement('dialog')
 help.id='screenHelp'
 help.setAttribute('aria-labelledby','screenReason')
 help.innerHTML='<form method="dialog"><h2 id="screenReason">全屏需要浏览器许可</h2><p></p><button autofocus>知道了</button></form>'
 document.body.append(box,hint,help)
 const full=box.querySelector('#screenFull'),clean=box.querySelector('#screenClear')
 const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement||document.webkitIsFullScreen)
 const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches
 let cleanMode=false,layer='',pending=false,hideTimer,resizeFrame
 function label(button,on,key){
  button.setAttribute('aria-pressed',String(on))
  button.setAttribute('aria-label',key)
  button.title=key
  button.querySelector('span').textContent=key
 }
 function sync(){
  const isFull=active()
  label(full,isFull,isFull?'退出全屏':'全屏')
  label(clean,cleanMode,cleanMode?'恢复界面':'净屏')
  for(const b of document.querySelectorAll('[data-screen-option="full"]')){
   b.setAttribute('aria-pressed',String(isFull));b.querySelector('span').textContent=isFull?'退出全屏':'全屏'
  }
 }
 function resize(){
  cancelAnimationFrame(resizeFrame)
  resizeFrame=requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
 }
 function changed(){
  pending=false;sync();resize()
 }
 function explain(message){
  if(help.open)return
  help.querySelector('p').textContent=t(message)
  help.showModal()
 }
 const mobile=()=>matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0
 function denied(){
  pending=false;sync()
  if(active())return
  explain(standalone()?'已从主屏幕打开，当前为独立窗口。':mobile()?'浏览器不支持全屏。可从浏览器菜单将游戏添加到主屏幕，再从主屏幕打开。':'浏览器未允许全屏，请在系统浏览器中打开。')
 }
 async function toggleFull(){
  if(pending)return
  const exit=active()
  const fn=exit?document.exitFullscreen||document.webkitExitFullscreen||document.webkitCancelFullScreen:
   html.requestFullscreen||html.webkitRequestFullscreen||html.webkitRequestFullScreen
  if(!fn||(!exit&&(document.fullscreenEnabled??document.webkitFullscreenEnabled)===false)){denied();return}
  pending=true
  try{
   // Request synchronously from the user gesture. Old WebKit returns void.
   const job=exit?fn.call(document):fn===html.requestFullscreen?fn.call(html,{navigationUI:'hide'}):fn.call(html)
   if(job?.then){await job;changed()}
   else setTimeout(()=>{if(pending){changed();if(!exit&&!active())denied()}},1000)
  }catch{denied()}
 }
 function reveal(first=false){
  clearTimeout(hideTimer)
  box.classList.add('lit')
  if(first)hint.textContent='轻触右上角或按 H 恢复界面'
  hideTimer=setTimeout(()=>{
   box.classList.remove('lit');hint.textContent=''
  },first?2700:1650)
 }
 function setClean(value){
  if(value===cleanMode)return
  if(value&&!['world','cover'].includes(surface()))return
  clearPads()
  cleanMode=value
  html.classList.toggle('clearScene',value)
  if(value)reveal(true)
  else{clearTimeout(hideTimer);box.classList.remove('lit');hint.textContent=''}
  sync()
  if(surface()==='world')canvas.focus({preventScroll:true})
  else if(box.contains(document.activeElement))document.activeElement.blur()
 }
 function refresh(){
  const next=surface()
  if(next===layer)return
  if(cleanMode)setClean(false)
  layer=next
  box.dataset.layer=layer
  box.hidden=!layer
  clean.hidden=layer==='intro'
 }
 // Use a dedicated hit target. The rest of the canvas stays available for
 // steering, joystick input, tap-to-walk and two-finger zoom.
 full.addEventListener('click',()=>{toggleFull();if(layer==='world'&&!help.open)canvas.focus({preventScroll:true})})
 clean.addEventListener('click',()=>setClean(!cleanMode))
 clean.addEventListener('focus',()=>{if(cleanMode)reveal()})
 document.addEventListener('pointermove',e=>{
  if(cleanMode&&e.pointerType==='mouse'&&e.clientX>innerWidth-115&&e.clientY<115)reveal()
 },{passive:true})
 document.addEventListener('pointerdown',e=>{
  if(cleanMode&&e.pointerType!=='mouse'&&!box.contains(e.target)&&!hint.textContent)reveal()
 },{passive:true})
 document.addEventListener('click',e=>{
  const choice=e.target.closest('[data-screen-option]')?.dataset.screenOption
  if(choice==='full')toggleFull()
  if(choice==='clean'){back();refresh();setClean(true)}
 })
 for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,changed)
 for(const type of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(type,denied)
 window.addEventListener('pageshow',changed)
 window.addEventListener('pagehide',()=>setClean(false))
 window.addEventListener('keydown',e=>{
  if(help.open){e.stopImmediatePropagation();return}
  if(e.isComposing||e.metaKey||e.ctrlKey||e.target.closest?.('textarea,input,select,[contenteditable=true]')||document.querySelector('dialog[open]'))return
  if(e.altKey&&e.code==='Enter'){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)toggleFull()
   return
  }
  if(e.altKey||e.shiftKey)return
  if(e.code==='Escape'&&active()&&!cleanMode&&surface()){
   // Leave the native Escape action intact without also opening game settings.
   e.stopImmediatePropagation()
   return
  }
  const canHide=['world','cover'].includes(surface())
  if((canHide&&e.code==='KeyH')||(cleanMode&&e.code==='Escape')){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)setClean(!cleanMode)
  }
 },true)
 sync()
 return {refresh,sync,leave:()=>setClean(false)}
}
