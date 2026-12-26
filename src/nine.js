import {celebrate} from './reward.js'
import {icon} from './mark.js'
import {lands,cuts,landOf,clipSeconds} from './poem-lands.js'
import {verses} from './verse-book.js'
import {found} from './memory.js'
import {clamp} from './atlas.js'
import {nineWorld} from './nine-world.js'
import {createBank} from './look-bank.js'
const {max,min,floor,exp}=Math
const button=(a,k,t,kind='')=>`<button type="button" data-nine="${a}" class="${kind}" aria-label="${t}">${k?icon(k):''}<span>${t}</span></button>`
const zh=()=>window.speechSynthesis?.getVoices().find(q=>q.localService&&/^zh[-_]CN/i.test(q.lang))
export function nine(root,s,api,pick){
 const ctrl=new AbortController(),on=(a,k,h)=>a.addEventListener(k,h,{signal:ctrl.signal})
 const still=matchMedia('(prefers-reduced-motion:reduce)'),bank=createBank()
 const reduced=still.matches
 const direct=pick!=null&&!!verses[pick]
 const modes=s.modes
 if(!modes.nine||typeof modes.nine!=='object'||Array.isArray(modes.nine))modes.nine={}
 const save=modes.nine
 let poem=direct?verses[pick]:verses[12],land=landOf(poem.id),phase='',time=0,t=0,progress=0
 let flight=direct||reduced?1:0,lastLevel=-1,stop=false,closed=false,voice=false,line=-1
 let utter=null,words=[],marks=[],duration=0,lookX=0,lookY=0,x=0,y=0,touch=null,auto=false,quiet=false,linger=0
 const held=new Set(),stage=document.createElement('div')
 stage.className='skyPoem';root.replaceChildren(stage)
 stage.innerHTML=`<canvas tabindex="0" aria-label="诗境全景，拖动或用方向键转向"></canvas><div class="skyFlare"></div>
 <div class="skyHud">
 <div class="skyTop">${button('leave','back','回山海')}<div class="skyBadge"></div>
 <div class="skyActions">${button('voice','sound','吟诵')+button('reset','target','回正')+button('clean','full','观景')}</div></div>
 <div class="skyVerse" aria-live="polite"></div><div class="skyFoot"></div>
 </div>`
 const $=q=>stage.querySelector(q),canvas=$('canvas'),bar=$('.skyFoot'),poetry=$('.skyVerse'),badge=$('.skyBadge')
 const world=nineWorld(canvas,s)
 const passed=id=>!!s.found['skyverse/'+id]
 const seals=()=>lands.filter(l=>l.ids.some(passed)).length
 const clearVoice=()=>{
  if(utter){utter.onend=utter.onerror=null;window.speechSynthesis?.cancel();utter=null}
 }
 const say=()=>{
  clearVoice()
  if(!voice||stop||s.muted||phase!=='travel'||line<0)return
  const v=zh()
  if(!v)return
  const u=new SpeechSynthesisUtterance(words[line])
  utter=u;u.voice=v;u.lang=v.lang;u.volume=s.volume;u.rate=.85;u.pitch=line%2?.96:1.04
  u.onend=()=>{if(utter===u)utter=null}
  u.onerror=()=>{if(utter===u){utter=null;api.toast('本机朗读暂不可用，仍可看字幕跟吟。')}}
  window.speechSynthesis.speak(u)
 }
 zh()
 function setPhase(mode){
  phase=mode;stage.dataset.phase=mode;stop=false;linger=0;quiet=false;stage.classList.remove('quiet')
  held.clear();bank.reset();clearVoice();touch=null;lookX=lookY=x=y=0
  $('.skyFlare').style.opacity=0
 }
 function openSky(){
  setPhase('up');world.set(land.i,poem.id);badge.textContent='时空之门'
  bar.innerHTML=button('skip','fast','直达九天');api.sfx('wind')
 }
 function select(l,change=true){
  setPhase('atlas');flight=1
  if(change){land=l;poem=verses[l.ids[0]]}
  world.set(land.i,poem.id)
  progress=land.i===8?.47:land.i===1?.62:.195
  badge.textContent='九天诗境　·　足迹 '+seals()+' / 9'
  poetry.innerHTML=''
  const pills=land.ids.map(i=>`<button data-nine="play/${i}" class="skyPick">${passed(i)?'<i>印</i>':''}${verses[i].title}${[8,65,143].includes(i)?' · '+verses[i].lines[0].slice(0,2):''}<small>${verses[i].author}</small></button>`).join('')
  bar.innerHTML=`<div class="skyStory"><div><small>第${land.num}重天</small><h2>${land.name}</h2><p>${land.story}</p></div>
  <div class="skyPicks">${pills}</div></div>
  <div class="skyTabs">${lands.map(l=>`<button data-nine="land/${l.i}" aria-pressed="${l===land}" class="${l.ids.some(passed)?'lit':''}"><i>${l.num}</i>${l.short}</button>`).join('')}</div>
  <div class="skyDock">${button('play/'+poem.id,'play','游《'+poem.title.split('·')[0]+'》','skyPrime')+button('all','wing','连游九天')}</div>`
 }
 function play(id,carry=false){
  setPhase('travel');flight=1;auto=carry;poem=verses[id];land=landOf(id)
  world.set(land.i,id);progress=0;t=0;line=-1;duration=0;marks=[]
  save.last=id;api.save()
  words=cuts(poem)
  for(const w of words){marks.push(duration);duration+=max(17/words.length,clipSeconds(w))}
  badge.innerHTML=`<span>第${land.num}重天　·　${land.name}</span><b>${poem.title}</b><span>${poem.era} · ${poem.author}</span>`
  bar.innerHTML=`<div class="skyTime"><small class="skyCount"></small><input aria-label="诗境进度" type="range" min="0" max="1000" step="1" value="0"></div>
  <div class="skyDock">${button('atlas','compass','九天')+button('prev','undo','上句')+button('pause','pause','停驻','skyPrime')+button('next','arrow','下句')+button('read','book','原文')}</div>`
  caption();canvas.focus({preventScroll:true})
 }
 function caption(){
  progress=clamp(t/duration)
  let at=0
  while(at+1<marks.length&&t>=marks[at+1])at++
  if(at!==line){
   line=at;$('.skyCount').textContent=(line+1)+' / '+words.length
   const text=words[line]
   poetry.innerHTML='<span>'+text.replace(/，(?=.)/,'，</span><span>')+'</span>'
   if(!stop){api.sfx('note',[2,5,7,4,6,3,2][(line+land.i)%7]);say()}
  }
  const seek=$('.skyTime input')
  seek.value=Math.round(1000*progress)
  seek.style.setProperty('--pos',(100*progress).toFixed(2)+'%')
 }
 function complete(){
  setPhase('end')
  const key='skyverse/'+poem.id,stamp=found(s,key,land.name+' · '+poem.title,'读过'+poem.author+'的《'+poem.title+'》，在第'+land.num+'重天留下了脚印。')
  if(seals()===9)found(s,'journey/nine','九天行者','从采莲江南到月下云阙，九重天都曾留下你的足迹。')
  api.save();api.sfx(stamp?'good':'tap')
  if(stamp)celebrate('journey',land.name+' · '+poem.title,'九天足迹 '+seals()+' / 9',{small:true})
  bar.innerHTML=`<div class="skyEarn">${stamp?'收得诗印':'旧地重游'}　·　${seals()===9?'九天行者':'九天足迹 '+seals()+' / 9'}<p>${poem.note}</p></div>
  <div class="skyDock">${button('atlas','compass','九天')+button('play/'+poem.id,'reset','重游')+button('advance','wing',auto?'继续连游':'下一境','skyPrime')+button('read','book','原文')}</div>`
 }
 function pause(){
  if(phase!=='travel')return
  stop=!stop
  const b=$('[data-nine=pause]')
  b.outerHTML=button('pause',stop?'play':'pause',stop?'继续':'停驻','skyPrime')
  if(stop)clearVoice();else say()
 }
 function action(cmd){
  const [k,v]=cmd.split('/')
  if(k==='leave')return api.exit()
  if(k==='skip'||k==='atlas'){auto=false;select(land,false)}
  if(k==='land')select(lands[+v])
  if(k==='play')play(+v)
  if(k==='all')play(lands[0].ids[0],true)
  if(k==='advance')play(lands[(land.i+1)%9].ids[0],auto&&land.i<8)
  if(k==='read')api.read(poem.id)
  if(k==='pause')pause()
  if(k==='prev'||k==='next'){
   const i=clamp(line+(k==='next'?1:-1),0,words.length)
   if(i===words.length){t=duration;caption();complete()}
   else{t=marks[i];caption()}
  }
  if(k==='clean'){quiet=!quiet;stage.classList.toggle('quiet',quiet);if(quiet)api.toast('轻点画面或按 H 显示文字。')}
  if(k==='reset'){
   api.look?.calibrate?.()
   const tau=Math.PI*2
   x-=tau*Math.round(x/tau)
   lookX=lookY=0
  }
  if(k==='voice'){
   if(!zh()){api.toast('本机没有可用的中文声音，可随字幕默读。');return}
   voice=!voice
   if(voice&&s.muted)api.toggleMute()
   $('[data-nine=voice]').setAttribute('aria-pressed',String(voice))
   if(voice){if(phase==='travel')say();else api.toast('进入诗境后将逐句听读。')}
   else clearVoice()
  }
 }
 on(stage,'click',e=>{const b=e.target.closest('button[data-nine]');if(b)action(b.dataset.nine)})
 on(stage,'input',e=>{if(e.target.type==='range'&&phase==='travel'){t=e.target.valueAsNumber/1000*duration;caption()}})
 on(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touch={id:e.pointerId,x:e.clientX,y:e.clientY,dx:lookX,dy:lookY}})
 on(canvas,'pointermove',e=>{
  if(touch?.id!==e.pointerId)return
  const factor=1.7/min(canvas.clientWidth,canvas.clientHeight)
  lookX=touch.dx+(e.clientX-touch.x)*factor
  lookY=clamp(touch.dy+(e.clientY-touch.y)*factor,-.84,1.1)
 })
 on(canvas,'pointerup',e=>{
  if(quiet&&touch?.id===e.pointerId&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<6)action('clean')
  touch=null
 })
 on(canvas,'pointercancel',()=>touch=null)
 on(window,'blur',()=>{held.clear();touch=null;if(!stop&&phase==='travel')pause()})
 on(window,'keyup',e=>held.delete(e.code))
 on(window,'keydown',e=>{
  if(closed||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return
  if(e.code==='Escape'){if(quiet)action('clean');else api.exit();return}
  if(e.target.type==='range'&&e.code.startsWith('Arrow'))return
  if(e.code.startsWith('Arrow')){held.add(e.code);e.preventDefault();return}
  if(e.repeat)return
  if(e.code==='KeyH')action('clean')
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(phase==='up')action('skip');else if(phase==='travel')pause()}
 })
 if(direct)play(poem.id)
 else if(reduced)select(land)
 else openSky()
 function step(dt){
  if(closed)return
  if(!stop)time+=dt
  if(phase==='up'){
   flight=clamp(flight+dt/4.8)
   const level=min(8,floor(flight*11))
   if(lastLevel!==level){
    lastLevel=level;poetry.innerHTML='<span>第'+lands[level].num+'重天</span>'
    api.sfx('note',level+2)
   }
   $('.skyFlare').style.opacity=String(Math.exp(-(((flight-.864)*13)**2)))
   if(flight>=1)select(land)
  }else if(phase==='travel'&&!stop){
   t=min(duration,t+dt);caption();if(t>=duration)complete()
  }else if(phase==='end'&&!quiet&&auto&&land.i<8&&((linger+=dt)>3.7))action('advance')
  const tilt=!held.size&&!touch&&!stop&&!document.hidden&&phase==='travel'?api.look?.readTilt?.():null
  lookX+=(Number(held.has('ArrowLeft'))-Number(held.has('ArrowRight'))+(tilt?.x||0))*dt*1.44
  lookY=clamp(lookY+(Number(held.has('ArrowUp'))-Number(held.has('ArrowDown'))+(tilt?.y||0))*dt*.86,-.84,1.1)
  const damp=1-exp(-dt*13.6)
  const dx=(lookX-x)*damp,dy=(lookY-y)*damp
  x+=dx;y+=dy
  const level=still.matches?0:s.lookBank
  bank.step(dt,dx,dy,y,flight<1?0:level,.85,tilt?.lean)
  const roll=flight<1&&level!==0?Math.sin(flight*2*Math.PI)*.097:bank.roll
  world.show(still.matches?0:time,progress,x,y+bank.pitch,flight,phase==='atlas',roll)
 }
 step.status=()=>({phase,land:land.i,id:poem.id,progress,stop,line,duration,auto,look:[x,y],roll:bank.roll,pitchLag:bank.pitch})
 step.stop=()=>{closed=true;ctrl.abort();clearVoice();world.dispose();stage.remove()}
 return step
}
