import {celebrate} from './reward.js'
import {guidance} from './mentor-notes.js'
import {person} from './mentors.js'
import {castByCode} from './cast.js'
import {castThumb} from './cast-images.js'
import {icon} from './mark.js'
import {arts,chapters,courseProgress,records,numerals,checkpoint,finishRecord} from './curriculum-rules.js'
import {hospitality,recital} from './curriculum-salon.js'
import {relay,numbers} from './curriculum-board.js'
import {firing} from './curriculum-archery.js'
import {copybook} from './curriculum-brush.js'

export {arts,chapters,courseProgress}
const stages={li:hospitality,music:recital,archery:firing,ward:relay,shu:copybook,math:numbers}
const trigrams={li:'111',music:'000',archery:'001',ward:'110',shu:'101',math:'010'}
const colors={li:'#64bdaa',music:'#dc8a99',archery:'#e29050',ward:'#a28cdc',shu:'#bea05b',math:'#6bb0dd'}
const medal=level=>'<span class="cu-medals" aria-label="'+level+' 星">'+[1,2,3].map(i=>'<i class="'+(i<=level?'cu-lit':'')+'">✦</i>').join('')+'</span>'
const seal=id=>'<span class="cu-gua" aria-hidden="true">'+[...trigrams[id]].map(v=>v==='1'?'<i></i>':'<i class="cu-gap"></i>').join('')+'</span>'
const button=(key,text,ic='',kind='')=>`<button type="button" data-cu="${key}" class="${kind}">${ic?icon(ic):''}${text}</button>`
const observations={
 li:[
  '先问候，再落座。让每个人都知道自己被记得。',
  '比起年岁，先递给淋雨的人一把伞更贴心。',
  '有的客人走了很远。问一句「累不累」，也是迎客的礼数。',
  '为携杖人留一条近路，大家都能走得更从容。',
  '让孩子们先准备，也要记着在台上给他们一份掌声。',
  '一首曲子从调弦时就开始了，幕后的辛劳也值得尊重。',
  '花枝有了荫凉处，席间的人就能多看一晚花。',
  '早点迎接点灯人，晚归的人路上就有光。',
  '当两人都想坐在一端时，先看看谁的邻座已经定了。',
  '把最难替代的礼物留给最需要的人，余下的选择就多了。'
 ],
 music:[
  '一句曲子从尾音倒着唱回来，熟悉的旋律就有了新的问法。',
  '整体向上移一弦，听听新句和原句的起伏有什么相似。',
  '换一个起音，乐句重心也会跟着改变。',
  '移向较低的弦位，试着听出答句的低回。',
  '成对交换音符，原句会生出错落的回声。',
  '把第四弦当成镜面，高音和低音就能彼此照见。',
  '两步变奏可以分开练，先把原句倒过来，再升高一弦。',
  '每三个音记成一组，长句也能分段听懂。',
  '把音高翻转、次序倒转，听听还能认出原句的哪一段。',
  '十种变奏都可以带回听潮阁，试着用另一件乐器回答自己。'
 ],
 archery:[
  '第一箭找准靶心，第二箭先看风旗有没有变化。',
  '落在右边的箭，提醒你把下一次的准星往左调。',
  '坡道上的靶会同时横移和升降。眼睛先跟着靶心走。',
  '上坡与下坡的靶，提前量的方向正好相反。',
  '绕行的靶掠过弯道时，会换一个方向重新加速。',
  '给箭留出飞行的时间，瞄的是它将要遇见的靶心。',
  '横移比升降更快时，先读左右，再看高低。',
  '交叉的轨道有两个去向，看清来路才知道去向。',
  '下坠和靶的升降可以分开估计，最后把它们加在一起。',
  '风、落差和靶速都在变。最有用的线索是上一箭落在哪里。'
 ],
 ward:[
  '先选方向再迈步，回头的路也要消耗脚力。',
  '两步平路和一步厚土有时要花同样的脚力。',
  '把每段路需要的脚力写下来，比只数格子更可靠。',
  '每到一站都要再看一次路。过早经过下一站，仍要折返。',
  '被林子挡住时，可以从终点倒推最后几步。',
  '先找出绕过厚土的路，算一算省下来的脚力够不够。',
  '换马能补足脚力，但也要留出从驿站到目的地的份额。',
  '绕行会增加步数，有时反而少花脚力。',
  '脚力只够最短路线时，先想清楚下一站从哪一面进入。',
  '接信、换马、盖印和送达。长途急递也是一连串短途选择。'
 ],
 shu:[
  '同样是横画，长短和起落稍变，字的重心就变了。',
  '再看一遍竖画，哪里穿过横线，哪里恰好停住？',
  '人字舒展，小字内收，笔画的距离也是字的一部分。',
  '留住框里的空白，才容得下里面的笔画。',
  '山有静势，水有动势。把两字放在一起，能看出不同吗？',
  '日和月并排时，各给另一边让出一点位置。',
  '同一个木字，放在左边或上面，长短便要重新安排。',
  '点在右边还是上方，一点挪动就能改变整个字。',
  '横画之间也有呼吸。看看天字两横之间留下的空白。',
  '雨点疏密不同，雪字的雨字头还要为下半部留下空间。'
 ],
 math:[
  '交换同行的两枚普通算筹，能改变列的和而不改变行的和。',
  '一行少了三，另一行多了三，可以先试着找相差三的两数。',
  '把大数放进减号格，现值会变小。',
  '同样一枚算筹放入双倍格，比普通格恰好多算一次。',
  '把减号格和普通格互换，先想一想哪条线会变小。',
  '双倍格一定贡献偶数。要改变奇偶性，看看普通格。',
  '横行全部对齐后，可以先尝试只在各自行内换位。',
  '交点同时牵动几条线。先核对那些已经亮起的目标。',
  '双倍格让交换不再等价。多算的一份也会跟着变化。',
  '一到十六合计一百三十六，平分成四行，每行恰好三十四。'
 ]
}
function journeyMap(root,id,progress,next,revealed){
 const [,sign,title,description]=arts[id]
 const list=records(progress)
 const count=list.filter(q=>q.stars).length,stars=list.reduce((s,q)=>s+q.stars,0)
 root.innerHTML=`<section class="cu-itinerary"><div class="cu-caption">
 <p>${revealed?seal(id)+arts[id][0]+'卦　·　':''}${sign}艺十关</p>
 <h1>${title}</h1><strong>${description}</strong></div>
 <div class="cu-road" role="group" aria-label="${sign}艺十关，任选一关开始">
 <svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true"><path/><path/></svg>
 ${chapters[id].map((name,i)=>{
  const q=list[i],n=i+1
  return `<button data-lesson="${n}" class="${q.stars?'cu-clear ':''}${n===next?'cu-current':''}" aria-label="第${n}关 ${name} ${q.step?'续第'+(q.step+1)+'幕':q.stars+'星'}">
   <span class="cu-node"><span>${numerals[i]}</span></span><span class="cu-place"><b>${name}</b>${q.step?'<small>续第'+numerals[q.step]+'幕</small>':medal(q.stars)}</span></button>`
 }).join('')}</div>
 <footer><div>已过 <b>${count}</b> / 10 关　<span>✦　${stars} / 30</span></div>
 ${button('suggest',(list[next-1].step?'继续':list[next-1].stars?'重游':'出发')+' · '+chapters[id][next-1],'arrow','cu-gold')}</footer>
 </section>`
 const road=root.querySelector('.cu-road')
 function arrange(){
  const stacked=road.clientWidth<600&&road.clientHeight>road.clientWidth*.7
  road.classList.toggle('cu-stacked',stacked)
  const steps=stacked?2:5,coords=[]
  root.querySelectorAll('[data-lesson]').forEach((el,i)=>{
   const row=Math.floor(i/steps),col=row%2?steps-1-i%steps:i%steps
   const x=stacked?8+col*51:9+col*20.5
   const y=stacked?10+row*20:(row?67:19)+[6,-4,5,-5,4][col]
   el.style.left=x+'%';el.style.top=y+'%'
   coords.push([x*10,y*5])
  })
  let d='M'+coords[0].join(' ')
  for(let i=1;i<coords.length;i++){
   const [x,y]=coords[i],[u,v]=coords[i-1]
   const mid=(x+u)*.5,swing=stacked?0:80
   d+=x===u?` C${x+swing} ${v+30} ${x+swing} ${y-30} ${x} ${y}`:` C${mid} ${v} ${mid} ${y} ${x} ${y}`
  }
  road.querySelectorAll('path').forEach(el=>el.setAttribute('d',d))
 }
 const observer=new ResizeObserver(arrange)
 observer.observe(road);arrange()
 return ()=>observer.disconnect()
}

export function curriculum(host,api,start){
 const {id,progress}=api
 if(!Object.hasOwn(arts,id))throw Error('未知六艺')
 const teacher=castByCode(person(id).code),assistant=castByCode(person(id+'-aide').code)
 const teacherButton=(key,who,text)=>'<button type="button" data-cu="'+key+'" aria-label="'+who.name+' · '+text+'"><img alt="" src="'+castThumb(who.id)+'">'+text+'</button>'
 const [gua,sign,title,,picture,acts]=arts[id],track=chapters[id]
 const root=document.createElement('section'),ac=new AbortController()
 root.className='cu-game cu-'+id+(api.reduced?' cu-still':'')
 root.style.setProperty('--cu-theme',colors[id])
 root.style.setProperty('--cu-land','url("'+(api.images?.[picture]?.src||'')+'")')
 root.tabIndex=-1
 host.append(root)
 let active=0,draft,closed=false,paused=false,settled=false,index=0,task,clean
 const spot=q=>root.querySelector(q)
 const play=(name,key)=>api.sfx(name,key)
 function release(){
  clean?.();task?.close?.()
  task=clean=null
 }
 function frame(inLesson){
  root.classList.toggle('cu-running',inLesson)
  root.innerHTML=`<header><button type="button" data-cu="back">${icon('back')}${inLesson?'十关':'返回'}</button>
   <div>${inLesson?(api.revealed?seal(id)+gua+' · ':'')+sign+'<i></i>第'+numerals[active-1]+'关　'+track[active-1]:'六 艺 大 关'}</div>
   <button type="button" data-cu="sound" aria-label="开关声音">${icon(api.muted?'mute':'sound')}</button></header>
   <main></main>`
  root.focus({preventScroll:true})
 }
 function map(){
  release();active=0;paused=false
  frame(false)
  const list=records(progress)
  index=list.findIndex(p=>p.step)+1||list.findIndex(p=>!p.stars)+1||list.findIndex(p=>p.stars<3)+1||1
  clean=journeyMap(spot('main'),id,progress,index,api.revealed)
 }
 function begin(n,replay=false){
  active=n
  draft=replay?{step:0,errors:0,helps:0}:records(progress)[active-1]
  if(replay){checkpoint(progress,n,draft);api.save()}
  scene()
 }
 function scene(){
  release();paused=settled=false
  frame(true)
  spot('main').innerHTML=`<div class="cu-live">
   <section class="cu-brief"><div class="cu-beads">${acts.map((act,i)=>`<span class="${draft.step===i?'cu-now':draft.step>i?'cu-past':''}"><i>${i<draft.step?'✓':numerals[i]}</i>${act}</span>`).join('')}</div>
    <div class="cu-task"><h2></h2><p></p></div>
    <div class="cu-extra"></div>
    <div class="cu-tell" role="status"></div>
   </section>
   <div class="cu-field"></div>
   <footer><div class="cu-tools">${button('restart','重试','reset')}${teacherButton('teacher',teacher,'请教')}${teacherButton('hint',assistant,'提示')}</div><small>本关 <strong class="cu-stat"></strong></small></footer>
  </div>`
  const stat=()=>{spot('.cu-stat').textContent=draft.errors+' 次修正 · '+draft.helps+' 次提示'}
  const tell=(msg,type='')=>{
   const el=spot('.cu-tell')
   el.textContent=(type==='help'?assistant.name+' · ':'')+msg;el.dataset.cue=type
  }
  const fail=msg=>{
   if(paused)return
   draft.errors++;stat();play('fail');tell(msg,'miss')
  }
  const brief=(heading,body,extra='')=>{
   spot('.cu-task h2').textContent=heading;spot('.cu-task p').textContent=body
   spot('.cu-extra').innerHTML=extra
  }
  stat()
  task=stages[id]({api,n:active,phase:draft.step,field:spot('.cu-field'),spot,brief,tell,fail,play,
   icon,button,done:complete,reduced:api.reduced,images:api.images})
 }
 function complete(detail){
  if(paused||closed)return
  paused=true
  const hidden=!api.revealed
  const final=settled=draft.step===2
  const old=draft.step
  let reward,result
  if(final){
   result=finishRecord(progress,active,draft)
   reward=api.complete({title:sign+' · '+track[active-1],key:'curriculum-'+active,won:true,
    difficulty:1+Math.floor((active-1)/2),stars:result.stars,score:result.score,
    desc:'走完'+acts.join('、')+'。'+detail})
  }else{
   draft.step++;checkpoint(progress,active,draft)
   celebrate(id,track[active-1],acts[old]+' · 第'+numerals[old]+'幕已成',{small:true})
  }
  const saved=api.save()!==false
  play(final?'win':'good')
  const panel=document.createElement('section')
  panel.className='cu-finale';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true')
  const label=final?'第'+numerals[active-1]+'关 · '+track[active-1]:'第'+numerals[old]+'幕 · '+acts[old]+'已成'
  panel.setAttribute('aria-label',label)
  const message=final?(result.best?'新纪录　':'')+result.score+' 分 · 阅历 +'+(reward?.xp??0):'下一幕　'+acts[draft.step]
  panel.innerHTML=`<div><div class="cu-signet">${final?sign:'成'}</div>
   <h2>${label}</h2>${final?medal(result.stars):''}<b>${message}</b>
   ${hidden&&api.revealed?'<p style="color:#ffd684">八关已过，五行八卦显现。回到舆图，点图心俯瞰太极台。</p>':''}<p>${detail}</p>${final?'<p>'+teacher.name+' · '+(task?.reflection||observations[id][active-1])+'</p>':''}
   ${task?.collect?`<button class="cu-keep" data-cu="collect">${icon('save')}${task.collectLabel}</button><small class="cu-kept" role="status"></small>`:''}
   <small>${saved?final?'本关成绩已收入六艺谱':'本幕已记下，下次可从下一幕接着玩。':'当前进度仅在本页。退出后请到设置导出行囊。'}</small>
   <footer>${button('map','看十关')}${final?button('replay','再闯一次'):''}${button('next',!final?'下一幕':active===10?'归院':'下一关','arrow','cu-gold')}</footer></div>`
  task?.exhibit?.(panel.querySelector('.cu-signet'))
  spot('main').inert=true;spot('header').inert=true;root.append(panel)
  panel.querySelector('[data-cu=next]').focus({preventScroll:true})
 }
 function leave(){
  if(active)map()
  else api.exit()
 }
 const events={signal:ac.signal}
 root.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el||closed||el.disabled)return
  if(el.dataset.lesson){play('tap');begin(+el.dataset.lesson);return}
  switch(el.dataset.cu){
   case 'back':play('tap');leave();break
   case 'sound':api.toggleMute();el.innerHTML=icon(api.muted?'mute':'sound');break
   case 'suggest':play('tap');begin(index);break
   case 'map':play('tap');map();break
   case 'collect':{
    if(!paused||!task?.collect)break
    const outcome=task.collect()
    spot('.cu-kept').textContent=outcome.message
    if(!outcome.error){el.hidden=true;play('good');spot('[data-cu=next]').focus({preventScroll:true})}
    break
   }
   case 'replay':play('tap');begin(active,true);break
   case 'next':
    play('tap')
    if(settled){
     if(active===10)api.exit();else begin(active+1)
    }else scene()
    break
   case 'restart':play('tap');scene();break
   case 'teacher':{
    if(paused||!active)break
    const el=spot('.cu-tell')
    el.dataset.cue='teacher'
    el.textContent=teacher.name+' · '+guidance[id][active-1]
    play('tap');break
   }
   case 'hint':
    if(!task?.hint||paused)break
    if(task.hint()===false)break
    draft.helps++
    spot('.cu-stat').textContent=draft.errors+' 次修正 · '+draft.helps+' 次提示'
    play('tap');break
  }
 },events)
 window.addEventListener('keydown',e=>{
  if(closed||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
  if(e.key==='Escape'){e.preventDefault();if(!task?.escape?.())leave();return}
  if(!paused&&task?.key?.(e))e.preventDefault()
 },events)
 const direct=Number(start)
 if(Number.isInteger(direct)&&direct>0&&direct<=10)begin(direct);else map()
 return ()=>{closed=true;ac.abort();release();root.remove()}
}
