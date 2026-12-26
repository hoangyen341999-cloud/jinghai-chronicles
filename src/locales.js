// Translate the rendered interface only. Saves, gameplay messages and room packets
// retain canonical keys, including when the language changes mid-session.
import {languages, localize, localeCode} from './locale-text.js'

let current='zh', controller
export function t(text, lang=current){return localize(text,lang)}
const editionOf=url=>url.pathname.match(/\/(en|cn)(?:\/|\.html|$)/i)?.[1].toLowerCase()||'game'
export function initialLocale(url,stored=''){
 const explicit=localeCode(url.searchParams.get('lang'))
 const region=editionOf(url)
 return explicit||(url.hash==='#qa'?'zh':localeCode(stored)||(region==='en'?'en':'zh'))
}
const attrs=['aria-label','title','alt','placeholder','aria-valuetext','aria-description']
const glyph='<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.55" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.7"/><ellipse cx="12" cy="12" rx="4.6" ry="9.7"/><path d="M2.5 12h19M4.9 5.3Q12 9 19.1 5.3M4.9 18.7Q12 15 19.1 18.7"/></svg>'
const bypass='script,style,template,noscript,svg,[translate="no"],[data-user],[contenteditable="true"],.yunWord,.yunWho strong,.wordmark h1,.d-ink-item strong,.d-ink-view h4,.mr-thumb,[data-pair] option,.shipmate b,[data-a^="switch/"],.crewMember span>b,#lxRecipient option[value],.memoryEntry h4,.memoryEntry p,.mu-saved span,.d-ink-mini input,.islePin,.guidepost b,.islandEntry b,.volume b,.studyrow>b,.yunStory nav i'
const han=/[\u3400-\u9fff]/
const slots='.yunRight,.covertools,.settinglist'
const rootLang=lang=>lang==='zh'?'zh-CN':lang

export function initLocale(){
 if(controller)return controller
 const here=new URL(location.href)
 const edition=editionOf(here)
 const storageKey='jinghai-language-'+edition
 let stored=''
 try{stored=localStorage.getItem(storageKey)||''}catch{}
 current=initialLocale(here,stored)
 const header=document.title.replace(/^(?:Jinghai Chronicles · Skyward|鲸海纪元 · 剑气长城)(?= v[\d.]+$)/,'鲸海纪元 · 剑气长城 · 凌霄篇')
 const origin=new WeakMap()
 const attrOrigin=new WeakMap()
 const html=document.documentElement
 const panel=document.createElement('dialog')
 panel.id='localeDialog'
 panel.translate=false
 panel.setAttribute('aria-labelledby','localeHeading')
 panel.innerHTML='<header>'+glyph+'<h2 id="localeHeading"></h2><button type="button" data-locale-close>×</button></header><div>'+
  languages.map(([code,name])=>'<button type="button" data-lang="'+code+'" lang="'+rootLang(code)+'" dir="auto">'+name+'</button>').join('')+'</div>'
 document.body.append(panel)
 function label(button){
  const name=t('语言')
  button.title=name
  button.setAttribute('aria-label',name+' · Language')
  button.setAttribute('aria-expanded',String(panel.open))
  const caption=button.classList.contains('localeFull')?languages.find(([code])=>code===current)[1]:current==='zh'?'中文':current.toUpperCase()
  button.querySelector('span').textContent=caption
 }
 function place(host){
  if(!host||host.querySelector('.localeSwitch'))return
  const b=document.createElement('button')
  b.type='button'
  b.className='localeSwitch'+(host.classList.contains('settinglist')?' localeFull':'')
  b.translate=false
  b.setAttribute('aria-haspopup','dialog')
  b.setAttribute('aria-controls',panel.id)
  b.innerHTML=glyph+'<span></span>'
  b.onpointerdown=e=>e.stopPropagation()
  b.onclick=e=>{
   e.stopPropagation()
   if(panel.open)return
   panel.showModal()
   b.setAttribute('aria-expanded','true')
   panel.querySelector('[aria-pressed="true"]').focus({preventScroll:true})
  }
  label(b)
  host.prepend(b)
 }
 function translateText(node){
  const value=node.data,last=origin.get(node)
  const source=last?.translated===value?last.source:value
  if(source.length>1400||!han.test(source))return
  const parent=node.parentElement
  if(!parent||parent.closest(bypass)||parent.matches('textarea,input'))return
  // Names from the local roster may coincide with an interface word.
  if(parent.closest('.playerGate,.ledgerName strong')&&source!=='注册玩家名'&&source!=='未署名的行者')return
  if(parent.closest('.yunBrand,.wordmark .latin')&&current!=='zh'){
   const translated=parent.classList.contains('yunBrand')?'Jinghai Chronicles':'Jinghai Chronicles · Skyward'
   origin.set(node,{source,translated})
   if(value!==translated)node.data=translated
   return
  }
  const translated=t(source)
  if(source!==translated)origin.set(node,{source,translated})
  else if(last)origin.delete(node)
  if(value!==translated)node.data=translated
 }
 function translateAttribute(el,key){
  const value=el.getAttribute(key)
  if(!value)return
  const history=attrOrigin.get(el),last=history?.[key]
  const source=value===last?.translated?last.source:value
  if(!han.test(source)||source.length>1400||el.closest(bypass))return
  const translated=t(source)
  if(source!==translated){
   const record=history||{}
   record[key]={source,translated}
   if(!history)attrOrigin.set(el,record)
  }else if(last)delete history[key]
  if(value!==translated)el.setAttribute(key,translated)
 }
 function walk(node){
  if(node.nodeType===3)return translateText(node)
  if(node.nodeType!==1||node.matches(bypass))return
  if(node.hasAttributes())for(const key of attrs)if(node.hasAttribute(key))translateAttribute(node,key)
  if(node.classList.contains('yunWho')){
   const name=node.querySelector('strong')
   if(name)node.dataset.reading=t(name.textContent)
  }
  for(let child=node.firstChild;child;child=child.nextSibling)walk(child)
 }
 function refresh(){
  html.lang=rootLang(current)
  html.dataset.locale=current
  document.title=t(header)
  panel.querySelector('h2').textContent=t('语言')
  panel.querySelector('[data-locale-close]').setAttribute('aria-label',t('合上'))
  panel.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===current)))
  document.querySelectorAll(slots).forEach(place)
  document.querySelectorAll('.localeSwitch').forEach(label)
 }
 // Mutation records contain only new or changed text and accessible names.
 // Geometry, animation styles, radio state, live counters and image URLs do
 // not trigger a rescan of the scene, or a read of embedded offline media.
 const observer=new MutationObserver(changes=>{
  for(const change of changes){
   const target=change.target
   if(!target.isConnected)continue
   if(change.type==='attributes'){if(current!=='zh')translateAttribute(target,change.attributeName);continue}
   if(change.type==='characterData'){if(current!=='zh')translateText(target);continue}
   if(target.classList?.contains('covertools'))place(target)
   for(const node of change.addedNodes){
    if(!node.isConnected)continue
    if(node.nodeType===1){
     if(node.id==='yunIntro')place(node.querySelector('.yunRight'))
     if(node.classList.contains('prefs'))place(node.querySelector('.settinglist'))
    }
    if(current!=='zh')walk(node)
   }
  }
 })
 const watch=()=>observer.observe(document.body,{subtree:true,childList:true,characterData:current!=='zh',...(current==='zh'?{}:{attributeFilter:attrs})})
 function setLanguage(value){
  const next=localeCode(value)
  if(!next)return false
  observer.disconnect()
  current=next
  try{localStorage.setItem(storageKey,next)}catch{}
  // Preserve the room fragment, file URL and any unrelated launch options.
  try{
   const url=new URL(location.href)
   if(url.searchParams.has('lang')){
    url.searchParams.set('lang',next)
    history.replaceState(history.state,'',url)
   }
  }catch{}
  refresh()
  walk(document.body)
  watch()
  return true
 }
 panel.addEventListener('click',e=>{
  const choice=e.target.closest('[data-lang]')
  if(choice)setLanguage(choice.dataset.lang)
  if(choice||e.target.closest('[data-locale-close]')||e.target===panel)panel.close()
 })
 panel.addEventListener('keydown',e=>e.stopPropagation())
 panel.addEventListener('close',()=>document.querySelectorAll('.localeSwitch').forEach(label))
 refresh()
 if(current!=='zh')walk(document.body)
 watch()
 controller={setLanguage,get language(){return current}}
 return controller
}
