import {hosts,tutors,person,canMeet,met,scores,correctCount,answer} from './mentors.js'
import {castByCode} from './cast.js'
import {castThumb} from './cast-images.js'
import {inspectGuest} from './cast-stage.js'
import {btn,icon,round} from './mark.js'
import {paper} from './chart.js'
import {guidance} from './mentor-notes.js'
import {courseProgress,chapters,numerals,records} from './curriculum-rules.js'
import {front} from './front-rules.js'
import {day,residents} from './siege-rules.js'

function portrait(q){
 const a=castByCode(q.code)
 return `<img src="${castThumb(a.id)}" alt="" draggable="false">`
}
function visit(s,q,title){
 const seen=met(s,q),ready=canMeet(s,q)
 const role=q.master?'书僮':q.art?'岛主 · '+q.job:q.place.name
 const caption=ready?(seen?'已访':'拜访'):'失守'
 return `<button type="button" class="mVisit${seen?' met':''}" data-a="audience/${q.id}" ${ready?'':'disabled'} aria-label="${title} · ${caption}">
  ${portrait(q)}<span><small>${role}</small><strong>${castByCode(q.code).name}</strong></span><em>${caption}</em>
 </button>`
}
export function directory(s,tab){
 const isles=tab==='isles'
 const count=hosts.filter(q=>met(s,q)).length
 const total=tutors.reduce((n,q)=>n+correctCount(s,q),0)
 const heading=`<div class="mHeading"><nav aria-label="名册">
 ${btn('mentors','六艺师徒','',isles?'':'current')}
 ${btn('mentors/isles','各岛岛主','',isles?'current':'')}
 </nav><small>已访岛主 <b>${count}</b> / ${hosts.length}　答对 <b>${total}</b> / 18</small></div>`
 const out=`<div class="mOutposts">${hosts.map(q=>visit(s,q,q.place.name+'岛主 '+castByCode(q.code).name)).join('')}</div>`
 const schools=`<div class="mSchools">${tutors.map(q=>{
  const aide=person(q.id+'-aide')
  return `<section style="--ink:${q.place.color}"><header><i>${q.art}</i><h3>${q.place.name}</h3><small>温习 ${correctCount(s,q)} / 3</small></header>
   ${visit(s,q,'请教'+q.job+' '+castByCode(q.code).name)}
   ${visit(s,aide,'温习'+q.art+'艺 · '+castByCode(aide.code).name)}
  </section>`
 }).join('')}</div>`
 return paper('mentors',heading+(isles?out:schools),'山海问学')
}
const reply=(label,attr,primary=false)=>`<button type="button" class="${primary?'solid':'pearl'}" ${attr}>${label}</button>`
function nextIndex(s,q){
 return q.questions.findIndex((_,i)=>!(scores(s,q)&(1<<i)))
}
export function conversation(sheet,s,q,{stage,save,sfx,renew}){
 const a=castByCode(q.code)
 const close=new AbortController()
 const title=q.master?q.job:'岛主 · '+q.job
 const name=q.id==='plaza'?'沧澜书院 · 朱桥':q.place.name
 const site=q.master?person(q.master):q
 const inspect=`<button type="button" data-m-inspect class="mInspect" aria-label="环看${a.name}的三维形象">${portrait(q)}<span>360°</span></button>`
 const nav=btn(q.art?'mentors':'mentors/isles','问学册','book','mHome')
 sheet.innerHTML=`<section class="sheet-in mAudience${stage?'':' flatAudience'}" role="dialog" aria-modal="true" aria-label="拜访${a.name}">
  <header>${nav}<small>${name}</small>${round('back','close','告辞')}</header>
  <div class="sheet-scroll">
   <div class="mProfile">${inspect}<div><small>${title}</small><h2>${a.name}</h2></div>
    ${q.art?`<i style="--ink:${q.place.color}">${q.art}</i>`:''}
   </div>
   <div class="mBody" aria-live="polite"></div>
  </div>
 </section>`
 const body=sheet.querySelector('.mBody')
 const pane=sheet.querySelector('.sheet-scroll')
 const seal=q.story>=0?btn('seal/'+q.story,'四印 · '+residents[q.story].sign,'spark'):''
 let index=q.master?nextIndex(s,q):-1
 let replay=false,study=-1
 const count=()=>correctCount(s,q)
 function render(result=''){
  const parts=[]
  if(!q.master){
   if(q.art){
    const next=courseProgress(s,q.id).next-1
    if(study<0){
     parts.push('<h4>'+q.topic+reply('请教第'+numerals[next]+'关','data-m-note="'+next+'"')+'</h4><p>'+q.speech+'</p>')
    }else{
     const mark=records(s.modes[q.id])[study]
     const status=mark.step?'续第'+numerals[mark.step]+'幕':mark.stars?'已得 '+mark.stars+' 星':'未修习'
     parts.push('<h4>'+chapters[q.id][study]+reply('回到授课','data-m-note="-1"')+'</h4><p>'+guidance[q.id][study]+'</p>')
     parts.push('<div class="mLeaf">'+reply('上关','data-m-note="'+((study+9)%10)+'"')+'<small>第'+numerals[study]+'关　'+status+'</small>'+reply('下关','data-m-note="'+((study+1)%10)+'"')+'</div>')
    }
   }else parts.push('<p>'+q.speech+'</p>')
   const options=[]
   if(q.art){
    const done=courseProgress(s,q.id).cleared
    options.push(btn(q.route,'十关修习 '+done+'/10','book','solid'))
    options.push(btn('audience/'+q.id+'-aide','书僮温习 '+count()+'/3','user'))
    options.push(btn('direct/'+q.id,q.place.action,'play'))
   }else{
    options.push(btn(q.route,q.action,'arrow','solid'))
    if(stage&&q.id==='horse')options.push(btn('stable','选马','horse'))
    if(stage&&q.id==='forge')options.push(btn('abyss','镇妖窟','blade'))
    if(stage&&q.id==='tree')options.push(btn('forest/tree','巨木之森','sprout'))
    if(stage&&q.id==='cloud')options.push(btn('walk/observatory','循阶登阁','wing'))
    if(stage&&front(q.id)&&s.modes.siege?.outcome==='active'&&s.modes.siege.elapsed<day)options.push(btn('fronts','十岛烽火','flag'))
   }
   if(stage&&seal)options.push(seal)
   parts.push('<div class="mButtons">'+options.join('')+'</div>')
  }else{
   const complete=index<0
   parts.push(`<h4>${q.topic}<small>${replay?'再练':'温习'} · ${complete?3:index+1} / 3</small></h4>`)
   if(complete){
    parts.push(`<p>三题尽解。先生的「${q.art}艺小笺」已收入游记，带上它去试试十关吧。</p>
     <div class="mButtons">${btn(site.route,'十关修习','book','solid')}${reply('再练三题','data-m-replay')}</div>`)
   }else{
    const [prompt,options,,why]=q.questions[index]
    if(index===0&&!result&&!replay)parts.push(`<p class="mIntro">${q.speech}</p>`)
    parts.push(`<p>${prompt}</p>`)
    if(result==='yes'){
     const last=replay?index===2:count()===3
     parts.push(`<p class="mGood">${icon('check')}答得好。${why}</p>${reply(last?'收下小笺':'下一问','data-m-next',true)}`)
    }else{
     if(result==='no')parts.push(`<p class="mHint">再想一想。${why}</p>`)
     parts.push(`<div class="mChoices">${options.map((option,i)=>reply('<b>'+'甲乙丙'[i]+'</b>'+option,'data-m-answer="'+i+'"')).join('')}</div>`)
    }
   }
   parts.push(`<div class="mMaster">${btn('audience/'+q.master,'请教'+castByCode(site.code).name,'user','mHome')}${!complete?btn(site.route,'直接开课','arrow','mHome'):''}</div>`)
  }
  body.innerHTML=parts.join('')
  pane.scrollTop=0
  if(pane.scrollHeight>pane.clientHeight&&result)pane.scrollTop=body.offsetTop-12
 }
 render()
 sheet.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el)return
  if(el.hasAttribute('data-m-inspect')){inspectGuest(q.code);return}
  if(!q.master){
   if(q.art&&el.hasAttribute('data-m-note')){study=+el.dataset.mNote;render();body.querySelector('button')?.focus({preventScroll:true})}
   return
  }
  if(el.hasAttribute('data-m-answer')){
   const ok=answer(s,q,index,+el.dataset.mAnswer)
   if(ok){save();renew()}
   sfx(ok?'good':'tap')
   render(ok?'yes':'no')
  }else if(el.hasAttribute('data-m-next')){
   index=replay?(index===2?-1:index+1):nextIndex(s,q)
   render()
  }else if(el.hasAttribute('data-m-replay')){
   index=0;replay=true
   render()
  }else return
  body.querySelector('button')?.focus({preventScroll:true})
 },{signal:close.signal})
 return ()=>{close.abort();stage?.leave()}
}
