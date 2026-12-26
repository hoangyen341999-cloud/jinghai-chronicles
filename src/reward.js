// The light remembers a single completed attempt. Nothing here awards items,
// writes the save, or waits for the animation before opening the result screen.
import {whaleSky} from './reward-sky.js'

const seals={
 li:['礼','以礼相迎','#74ebbc'], music:['乐','风起弦动','#ff9eb9'],
 archery:['射','百步穿杨','#ff9c58'], ward:['御','乘云逐浪','#c4a4ff'],
 shu:['书','落笔成章','#ffd67e'], math:['数','斗转星移','#76dfff'],
 wind:['风','乘云逐浪','#82ffd8'], ski:['雪','踏雪寻梅','#b1e6ff'],
 horse:['御','风起云开','#ffb97f'], star:['星','星河流转','#b4a6ff'],
 sword:['剑','一剑凌霄','#abd6ff'], abyss:['海','破阵归来','#80ebfa'],
 siege:['城','灯火长明','#ffbe61'], front:['守','灯火长明','#ff8b62'],
 seal:['印','云开见月','#ffd992'], he:['和','潮生和鸣','#f5d582'],
 jie:['节','风起知节','#82d8b1'], journey:['鲸','星鲸回音','#99ecda']
}
let clearLast
export function celebrate(kind,label,detail,{small=false,stars=0}={}){
 if(typeof document==='undefined'||!document.getElementById('ocean'))return
 clearLast?.()
 const [mark,verse,color]=seals[kind]||seals.journey
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 const brief=small||still
 const el=document.createElement('div')
 el.className='whaleReward'+(brief?' wrBrief':'')
 el.dataset.kind=kind
 el.style.setProperty('--wrLight',color)
 const stamp='<span class="wrStamp">'+mark+'</span>'
 const heading=brief?stamp:whaleSky(kind)+'<div class="wrCalligraphy">'+[...verse].map((c,i)=>'<span style="--i:'+i+'">'+c+'</span>').join('')+stamp+'</div>'
 // Titles may contain the player's own text. Only our fixed artwork is HTML.
 el.innerHTML=heading+'<div class="wrRecord" role="status"><div></div><strong></strong></div>'+
  (brief?'':'<button type="button" class="wrSkip" tabindex="-1">轻点查看结算</button>')
 const record=el.querySelector('.wrRecord')
 record.firstChild.textContent=label
 record.lastChild.textContent=detail
 if(stars){
  const lights=document.createElement('span')
  lights.setAttribute('aria-label',stars+' 星')
  lights.className='wrStars'
  lights.textContent='✦'.repeat(stars)
  record.lastChild.prepend(lights)
 }
 document.body.append(el)
 const controller=new AbortController()
 const clear=()=>{
  clearTimeout(timer);controller.abort();el.remove()
  if(clear===clearLast)clearLast=null
 }
 clearLast=clear
 const timer=setTimeout(clear,brief?1200:2300)
 // Leave focus on the underlying result button. Keyboard users can advance
 // immediately. Consume a tap on the art so it cannot select a hidden action.
 const options={capture:true,signal:controller.signal}
 window.addEventListener('keydown',e=>{if(!e.repeat)clear()},options)
 if(brief)window.addEventListener('pointerdown',clear,options)
 else el.addEventListener('click',clear,options)
}

export function celebrateTrial(id,trial,{stars,xp,award,score}){
 const kind=/^(horse|ski)\d+$/.exec(trial.key)?.[1]||id
 if(!stars){
  if(trial.draw)celebrate(kind,trial.title,'和棋　·　阅历 +'+xp,{small:true})
  return
 }
 const points=trial.key?.toString().startsWith('curriculum-')||['ski','horse','archery','ward','music'].includes(kind)&&!/^lesson-|^annals/.test(trial.key)
 celebrate(kind,trial.title,(points?score+' 分':award)+'　·　阅历 +'+xp,{stars})
}
