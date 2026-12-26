import {modes,readRecord,replayRound,advance,finishRound} from './reading-rules.js'
import {tang,tile,showStones} from './tang-models.js'
import {tangWriting} from './tang-writing.js'

const marks=n=>'<span class="rg-stars" aria-label="'+n+' 星">'+'✦'.repeat(n)+'<i>'+'✦'.repeat(3-n)+'</i></span>'
const phase=['','初识','细辨','会心']
const htmlButton=(key,text,kind='',attrs='')=>`<button type="button" class="rg-btn ${kind}" data-rg="${key}" ${attrs}>${text}</button>`
const home=()=>htmlButton('home','‹ 返回字帖','rg-back')
const bookText=progress=>tang.filter(m=>progress.rubbings?.[m.index]?.done).length+' / '+tang.length+' 字'
const caption=['看拓片，选出对应的今字','读字谜，按顺序拼出两个部件','从左到右，点字补齐诗句','翻两张牌，让拓片和今字配成一对']

function problem(mode,state){
 const task=state.tasks[state.completed-(state.waiting?1:0)]
 const slot=(i,side)=>`<i class="rg-slot ${state.used.length===i?'rg-open':''}">${i<state.used.length?task.answer[i]:side}</i>`
 const pick=task.choices.map((v,i)=>htmlButton('pick-'+i,v,'rg-char'+(state.wrong===i?' rg-wrong':state.used.includes(i)?' rg-hit':''),state.waiting||state.used.includes(i)?'disabled':'')).join('')
 let prompt=''
 if(mode==='stone'){
  const m=tang[task.id]
  prompt=`<div class="rg-stone">${tile(m)}<span>欧阳询　九成宫醴泉铭</span></div>`
 }else if(mode==='join'){
  prompt=`<p class="rg-riddle">${task.riddle}</p><div class="rg-join ${task.side==='上下'?'rg-vertical':''}">${slot(0,task.side==='内外'?'外':task.side[0])}${slot(1,task.side==='内外'?'内':task.side[1])}</div><b class="rg-whole">${state.waiting?task.glyph:'？'}</b>`
 }else{
  const text=[...task.line].map((v,i)=>task.gaps.includes(i)?slot(task.gaps.indexOf(i),''):'<span>'+v+'</span>').join('')
  prompt=`<div class="rg-verse">${text}</div><p class="rg-poet">${task.source}</p>`
 }
 return `<div class="rg-paper rg-${mode}">${prompt}</div><div class="rg-bank">${pick}</div>`
}
function pairs(state){
 const lit=state.hinted?state.cards[state.flipped.length===1?state.flipped[0]:state.cards.findIndex((_,i)=>!state.matched.includes(i))]?.id:-1
 const cards=state.cards.map(({id,stone},i)=>{
  const matched=state.matched.includes(i),up=matched||state.flipped.includes(i)
  const cls='rg-flip'+(up?' rg-front':'')+(matched?' rg-paired':'')+(lit===id&&!matched?' rg-lit':'')
  const face=stone?tile(tang[id]):'<strong>'+tang[id].modern+'</strong>'
  return htmlButton('pick-'+i,up?face:'<b>'+(stone?'碑':'今')+'</b>',cls,
    `aria-label="第 ${i+1} 张，${stone?'碑字':'今字'}${up?tang[id].modern:''}${matched?'，已配对':''}" ${matched||state.waiting||state.flipped.length===1&&up?'disabled':''}`)
 }).join('')
 return `<div class="rg-pack rg-pack-${state.count}">${cards}</div>`
}
export function readingRoom(ctx,{show,query}){
 const p=ctx.progress
 if(!p.reading||typeof p.reading!=='object'||Array.isArray(p.reading))p.reading={}
 if(!p.rubbings||typeof p.rubbings!=='object'||Array.isArray(p.rubbings))p.rubbings={}
 const history=p.reading
 show('literacy','归字帖 · 识字游园','')
 const page=query('.d-literacy .d-page')
 let mode='',state,record
 function render(html){
  const selected=document.activeElement?.dataset?.rg
  page.innerHTML=html
  showStones(page)
  let focus=selected&&Array.from(page.querySelectorAll('[data-rg]:enabled')).find(e=>e.dataset.rg===selected)
  if(!focus&&selected)focus=page.querySelector('[data-rg="next"],[data-rg^="pick-"]:enabled,[data-rg="again"]')
  focus?.focus({preventScroll:true})
 }
 function hub(){
  mode=''
  const total=Object.keys(modes).reduce((sum,k)=>sum+readRecord(history[k]).stars.reduce((a,b)=>a+b,0),0)
  const tabs=Object.entries(modes).map(([key,[name,desc,mark]])=>{
   const r=readRecord(history[key])
   const action=r.report?'看成绩':r.moves.length?'续题':r.runs?'再玩':'起步'
   return htmlButton(key,`<span class="rg-emblem">${mark}</span><div><strong>${name}</strong><small>${desc}</small><em>${action} · ${phase[Math.min(3,r.book+1)]}　${r.record?'最高 '+r.record+' 分':'第一卷'}</em></div>`,'rg-mode')
  }).join('')
  render(`<div class="rg-over"><span>识字四戏</span><b>✦ ${total} / 36</b></div>
  <div class="rg-modes">${tabs}</div>
  ${htmlButton('copy',`<div class="rg-samples">${[0,1,2].map(i=>tile(tang[i])).join('')}</div><div><strong>唐楷立骨</strong><small>欧阳询《九成宫醴泉铭》</small></div><b>临写　${bookText(p)} ›</b>`,'rg-copy')}
  <footer>日本国立国会图书馆藏，西東書房 1926 年影印本。碑字据原图裁切。</footer>`)
  page.scrollTop=0
 }
 function writing(index){
  history.at=index;ctx.save()
  render(`<div class="rg-bar">${home()}<strong>唐楷立骨</strong><span>${bookText(p)}</span></div>
  <p class="rg-note" role="status">从朱点沿金线写到空圈，逐笔松手。</p><div class="rg-desk"></div>`)
  tangWriting(page.querySelector('.rg-desk'),{index,ctx,sound:key=>ctx.sfx(key),change:writing,
    feedback:(msg,wrong)=>{
     const note=page.querySelector('.rg-note')
     note.textContent=msg;note.dataset.bad=!!wrong
     page.querySelector('.rg-bar span').textContent=bookText(p)
    }})
 }
 function report(){
  const last=record.report
  render(`<div class="rg-bar">${home()}<strong>${modes[mode][0]} · ${phase[last.tier]}</strong><span>第 ${record.runs} 卷</span></div>
    <div class="rg-paper rg-result">${marks(last.stars)}<strong>${last.score} 分</strong>
     <div>最佳连中 ${last.streak} 次　·　阅历 ＋${last.xp}</div>
     <p>错选 ${last.errors} 次　提示 ${last.helps} 次　最高 ${record.record} 分</p>
    </div>
    <div class="rg-controls">${htmlButton('home','换一戏')}${htmlButton('again',record.next>=3?'再来一卷':'下一卷 · '+phase[record.next+1],'rg-gold')}</div>
    <div class="rg-retry">${record.stars.map((stars,i)=>stars?htmlButton('retry-'+i,'重练'+phase[i+1]+' '+marks(stars)):'').join('')}</div>`)
  page.scrollTop=0
 }
 function board(){
  if(record.report)return report()
  const title=modes[mode][0],index=Object.keys(modes).indexOf(mode)
  const prompt=mode==='pair'?pairs(state):problem(mode,state)
  const action=state.waiting?htmlButton('next',state.completed===state.count?'看成绩':'下一题 →','rg-gold'):htmlButton('help','看提示','',state.hinted?'disabled':'')
  const trace=mode==='stone'&&state.waiting?htmlButton('trace','临这个字'):''
  render(`<div class="rg-bar">${home()}<strong>${title} · ${phase[state.tier]}</strong><span>${state.points} 分</span></div>
   <div class="rg-track"><div>${rangeOf(state)}</div><b>${state.completed} / ${state.count}　连中 ${state.streak}</b></div>
   <p class="rg-rule">${caption[index]}</p>${prompt}
   <div class="rg-controls"><span role="status" data-bad="${state.wrong>=0}">${state.msg||'答对得分，连续答对有加分。'}</span>${trace}${action}</div>`)
 }
 function rangeOf(s){
  return Array.from({length:s.count},(_,i)=>'<i class="'+(i<s.completed?'rg-lit':'')+'"></i>').join('')
 }
 function play(key){
  mode=key;record=history[key]=readRecord(history[key])
  state=replayRound(key,record)
  board();page.scrollTop=0
 }
 function move(n){
  if(!state||record.report||!advance(state,n))return
  record.moves.push(n)
  if(state.done){
   const r=finishRound(record,state)
   const title=modes[mode][0]+' · '+phase[r.tier]
   const award=ctx.complete({key:'reading-'+mode+'-'+r.tier,title,desc:'归字帖 · '+title+'，完成 '+state.count+(mode==='pair'?' 对':' 题')+'。',won:true,score:r.score,stars:r.stars,difficulty:r.tier})
   r.xp=award?.xp||0
  }
  ctx.sfx(state.waiting||state.done?'good':'tap')
  ctx.save();board()
 }
 page.addEventListener('click',e=>{
  const control=e.target.closest('[data-rg]:enabled')
  if(!control)return
  const cmd=control.dataset.rg
  if(cmd==='home')return hub()
  if(cmd==='copy')return writing(Number.isInteger(history.at)&&tang[history.at]?history.at:0)
  if(cmd==='trace')return writing(state.tasks[state.completed-1].id)
  if(Object.hasOwn(modes,cmd))return play(cmd)
  if(cmd==='again'||cmd.startsWith('retry-')){
   record.book=cmd==='again'?record.next:+cmd.slice(6)
   record.report=null;ctx.save();return play(mode)
  }
  if(cmd==='help')return move(-1)
  if(cmd==='next')return move(-2)
  if(cmd.startsWith('pick-'))move(+cmd.slice(5))
 })
 hub()
}
