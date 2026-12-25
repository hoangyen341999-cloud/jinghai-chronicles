import {chapter,landOf} from './poem-lands.js'
import {paper} from './chart.js'
import {icon} from './mark.js'
import {verses,identify,plain,lineMatch,phrasing} from './verse-book.js'
import {found} from './memory.js'
const action=(key,label,ic='',light=false)=>`<button type="button" data-verse="${key}" class="${light?'solid':'pearl'}">${ic?icon(ic):''}${label}</button>`
const recog=()=>window.SpeechRecognition||window.webkitSpeechRecognition
const chinese=()=>window.speechSynthesis?.getVoices().find(v=>v.localService&&/^zh[-_]CN/i.test(v.lang))||window.speechSynthesis?.getVoices().find(v=>v.localService&&/^(zh|cmn)(?![-_]HK)/i.test(v.lang))
const dice=n=>Math.floor(Math.random()*n)
export function verseRoom(sheet,s,start,api){
 chinese()
 if(!s.modes.verse||typeof s.modes.verse!=='object'||Array.isArray(s.modes.verse))s.modes.verse={}
 const progress=s.modes.verse
 let v=verses[start]||verses[progress.last]||verses[12],selected=0,era=chapter(v)
 let mic=null,reading=false,spoken=null,seq=0,clock=0,dead=false,quiz=null
 let subject='line',voicing=false
 sheet.innerHTML=paper('poetry',`<div class="vFind"><label>${icon('book')}<input type="search" maxlength="128" autocomplete="off" aria-label="输入诗句、题名或作者" placeholder="输入一句诗词、题名或作者"></label>${action('find','识别','',true)}${recog()?action('mic','语音','sound'):''}</div><div class="vConsent" hidden></div><div class="vMessage" role="status"></div><div class="vChoice"></div><div class="verseFold"><aside><nav></nav><div class="vList"></div></aside><main></main></div>`,'吟风台')
 const root=sheet.querySelector('.poetry'),get=q=>root.querySelector(q)
 const tell=m=>get('.vMessage').textContent=m
 const search=get('input'),consent=get('.vConsent'),choices=get('.vChoice'),main=get('main')
 const praise=i=>progress['v'+i]||0
 function award(value){
  const key='v'+v.id,old=praise(v.id)
  if((old&value)===value)return
  progress[key]=old|value
  if(progress[key]===3)found(s,'verse/'+v.id,'吟风 · '+v.title,'辨出处、续原句，读过'+v.author+'的《'+v.title+'》。')
  api.save();index()
 }
 function hush(){
  seq++;clearTimeout(clock);reading=false
  for(const c of main.querySelectorAll('.pulse'))c.classList.remove('pulse')
  if(spoken){spoken.onend=spoken.onerror=null;window.speechSynthesis?.cancel();spoken=null}
  if(mic){mic.onend=mic.onresult=mic.onerror=null;mic.abort();mic=null}
 }
 function index(){
  const num=verses.filter(q=>praise(q.id)===3).length
  get('nav').innerHTML=['唐诗','宋词','诗文'].map(k=>`<button data-verse="era/${k}" aria-pressed="${k===era}">${k}</button>`).join('')+`<small>双印 ${num}/${verses.length}</small>`
  get('.vList').innerHTML=verses.filter(q=>chapter(q)===era).map(q=>`<button data-verse="pick/${q.id}" aria-pressed="${q===v}"><span>${q.title}</span><small>${q.author} ${praise(q.id)===3?'✦':''}</small></button>`).join('')
  const el=get('.vList [aria-pressed=true]')
  if(el){const list=get('.vList');list.scrollLeft=el.offsetLeft-7;list.scrollTop=el.offsetTop-list.clientHeight*.42}
 }
 function highlight(){
  for(const n of main.querySelectorAll('[data-line]'))n.classList.toggle('vOn',Number(n.dataset.line)===selected)
  const el=get('.vOn')
  if(el){
   const box=get('.vScroll')
   if(el.offsetTop+el.offsetHeight>box.scrollTop+box.clientHeight||el.offsetTop<box.scrollTop)box.scrollTop=el.offsetTop-box.clientHeight*.28
  }
 }
 function playLabel(){
  const b=get('[data-verse=read]');if(!b)return
  b.innerHTML=reading&&voicing?icon('pause')+'停下':icon('sound')+'听吟诵'
  get('[data-verse=beat]').innerHTML=reading&&!voicing?icon('pause')+'停下':icon('music')+'跟吟'
 }
 function leaf(){
  quiz=null
  const score=praise(v.id)
  const lines=v.lines.map((line,i)=>`<button type="button" data-line="${i}" data-verse="line/${i}">${[...line].map(c=>'<span>'+c+'</span>').join('')}</button>${/[。！？]/.test(line)?'<br>':''}`).join('')
  main.innerHTML=`<div class="vPage"><div class="vSeal"><b class="${score&1?'red':''}">辨</b><b class="${score&2?'red':''}">续</b></div><h3>${v.title}</h3><small>${v.era}　·　${v.author}</small><div class="vScroll">${lines}</div><p>${v.note}</p></div><div class="vTools">${action('read','听吟诵','sound',true)}${action('beat','跟吟','music')}${recog()?action('echo','读一句',''):''}${action('source','辨出处')}${action('lineQuiz','接下句')}${api.canTravel?'<button class="solid tripVerse" data-a="nine/'+v.id+'">'+icon('wing')+'游入'+landOf(v.id).short+'</button>':''}</div>`
  index();highlight()
 }
 function choose(poem,indexHint=0){
  hush();consent.hidden=true;v=poem;era=chapter(v);selected=indexHint
  progress.last=v.id;api.save();leaf()
 }
 function find(){
  hush();playLabel();consent.hidden=true;const match=plain(search.value);choices.innerHTML=''
  if(!match){tell('试试写「宫阙」或「白日依山尽」。');return}
  const results=identify(match)
  if(!results.length){tell('这 '+verses.length+' 篇中还没找到。换几个字，或试试作者名。');return}
  const best=results[0],peers=results.filter(q=>q.cost===best.cost)
  let hit=best.v.lines.findIndex(l=>plain(l).includes(match)||match.includes(plain(l)))
  if(hit<0&&best.cost)hit=best.v.lines.findIndex(l=>lineMatch(plain(l),match)===best.cost)
  choose(best.v,Math.max(0,hit))
  if(peers.length>1)choices.innerHTML=peers.map(q=>action('hit/'+q.v.id,q.v.title)).join('')
  tell((best.cost?'近似匹配，请核对原文。':peers.length>1?'找到 '+peers.length+' 篇，可切换。':'找到了。')+'　'+v.era+' · '+v.author+'《'+v.title+'》')
 }
 function run(voice){
  const start=selected
  hush();consent.hidden=true
  if(s.muted&&voice){tell('游戏已静音。'+(chinese()?'打开游戏声音后可听示范。':'可以按节拍默读。'));get('.vConsent').innerHTML=action('unmute','开启声音并听读');consent.hidden=false;return}
  reading=true;voicing=voice;playLabel()
  const token=seq,reader=voice&&chinese()
  let fallback=voice&&!reader
  tell(reader?'从所选句开始听读。点诗句可换起点。':fallback?'设备未提供本地中文声音，已切换为逐字节拍跟吟。':'跟着字迹吟诵。五言读二、三，七言读二、二、三，句末稍停。')
  function line(i){
   if(dead||seq!==token)return
   if(i>=v.lines.length){
    reading=false;selected=start;highlight();playLabel()
    tell('读完了。选一句再听，或试试辨出处、接下句。');return
   }
   selected=i;highlight()
   const text=v.lines[i],phrase=phrasing(text,i),chars=[...get('.vOn').children]
   let count=0,finished=false
   const next=()=>{
    if(seq!==token||finished)return
    finished=true;clearTimeout(clock);for(const c of chars)c.classList.remove('pulse')
    clock=setTimeout(()=>line(i+1),phrase.pause)
   }
   const beat=()=>{
    if(seq!==token||finished)return
    if(count>=chars.length-1){if(fallback||!reader)next();else clock=setTimeout(next,2650);return}
    for(const c of chars)c.classList.remove('pulse')
    chars[count].classList.add('pulse')
    const cue=phrase.beats[count++]
    if(!s.muted&&(fallback||!reader))api.sfx('note',cue.note)
    clock=setTimeout(beat,reader&&!fallback?Math.round(cue.ms*.78):cue.ms)
   }
   if(reader&&!fallback){
    spoken=new SpeechSynthesisUtterance(text);spoken.lang=reader.lang;spoken.voice=reader;spoken.rate=phrase.rate;spoken.pitch=phrase.pitch;spoken.volume=s.volume
    spoken.onend=next;spoken.onerror=()=>{if(token===seq){fallback=true;tell('中文朗读不可用，已改为逐字节拍。');next()}}
    window.speechSynthesis.speak(spoken)
   }
   beat()
  }
  line(selected)
 }
 function lesson(source){
  hush();consent.hidden=true;choices.innerHTML=''
  const i=dice(v.lines.length-1)
  let options=[source?v.author:v.lines[i+1]]
  for(let q of verses.slice().sort(()=>Math.random()-.5)){
   if(q===v||chapter(q)!==era)continue
   const item=source?q.author:q.lines[Math.min(i+1,q.lines.length-1)]
   if(!options.includes(item))options.push(item)
   if(options.length===3)break
  }
  const correct=options[0]
  for(let j=2;j>0;j--){const k=dice(j+1);[options[j],options[k]]=[options[k],options[j]]}
  quiz={source,options,correct,i}
  tell(source?'认出作者，取得「辨」印。':'接上下一句，取得「续」印。')
  const puzzle=source?v.lines[i]+v.lines[i+1]:v.lines[i]
  main.innerHTML=`<div class="vPage vTrial"><small>${source?'这两句出自谁的笔下？':'下一句是什么？'}</small><h3>${puzzle}</h3>${options.map((v,i)=>action('answer/'+i,v)).join('')}</div><div class="vTools">${action('return','看原文','book')}${action('again','换一题','undo')}</div>`
  get('.vList').innerHTML='<p class="vQuiet">回想诗里的景物。<br>不计时，慢慢来。</p>'
 }
 function ask(kind){
  hush();playLabel();subject=kind;consent.hidden=false
  consent.innerHTML=`<p>语音识别会请求麦克风权限。浏览器可能将语音发送到识别服务。游戏不留存录音或转写。也可以直接输入文字。</p>${action('listen','开始识别','sound',true)}${action('cancel','取消')}`
 }
 function listen(){
  hush();const R=recog()
  if(!R)return
  consent.innerHTML=action('cancel','停止识别')
  try{
   mic=new R();mic.lang='zh-CN';mic.maxAlternatives=3;mic.continuous=false;mic.interimResults=false
   tell(subject==='echo'?'请读金色这一句。':'请说一句诗文。')
   mic.onerror=()=>{if(!dead){tell('没有听清或浏览器无法识别，可改用键盘输入。');consent.hidden=true}}
   mic.onend=()=>{consent.hidden=true;mic=null}
   mic.onresult=e=>{
    if(dead)return
    const heard=Array.from(e.results[0]).map(q=>q.transcript)
    if(subject==='echo'){
     const target=plain(v.lines[selected])
     const exact=heard.some(q=>plain(q)===target)
     tell(exact?'这一句字词相合。再读下一句。':'听到「'+heard[0]+'」。再对照原句试试。')
     if(exact){selected=(selected+1)%v.lines.length;highlight();api.sfx('good')}
    }else{search.value=heard.find(q=>identify(q).length)||heard[0];find()}
   }
   mic.start()
  }catch{hush();consent.hidden=true;tell('当前浏览器无法启用语音，请改用文字识别。')}
 }
 root.addEventListener('click',e=>{
  const el=e.target.closest('[data-verse]')
  if(!el)return
  const [k,arg]=el.dataset.verse.split('/'),i=Number(arg)
  if(k==='era'){choose(verses.find(q=>chapter(q)===arg));choices.innerHTML='';tell('每首都可以听、读、辨、续。')}
  if(k==='pick'||k==='hit'){choose(verses[i]);tell('点选诗句，听读或从这里跟吟。');if(k==='pick')choices.innerHTML=''}
  if(k==='find')find()
  if(k==='line'){const was=reading;hush();selected=i;highlight();playLabel();if(was)run(voicing)}
  if(k==='read'||k==='beat'){
   if(reading&&voicing===(k==='read')){hush();playLabel();tell('已停。点诗句可以换起点。')}
   else run(k==='read')
  }
  if(k==='unmute'){if(s.muted)api.unmute();run(true)}
  if(k==='source'||k==='lineQuiz'||k==='again')lesson(k==='again'?quiz.source:k==='source')
  if(k==='answer'&&quiz){
   if(quiz.options[i]!==quiz.correct){el.disabled=true;tell('再想一下，或回原文找线索。');return}
   const {source}=quiz
   award(source?1:2);api.sfx('good');selected=quiz.i;leaf()
   tell('答对了，'+v.author+'《'+v.title+'》　'+(praise(v.id)===3?'双印已收进游记。':source?'取得辨印，再试试接下句。':'取得续印，再试试辨出处。'))
  }
  if(k==='return'){leaf();tell(v.note)}
  if(k==='mic'||k==='echo')ask(k)
  if(k==='listen')listen()
  if(k==='cancel'){hush();consent.hidden=true;tell('已取消语音识别。')}
 })
 search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();find()}}
 search.onsearch=()=>{if(!search.value)choices.innerHTML=''}
 tell('选一句听读，或输入记得的几个字。每篇各有辨、续两印。')
 leaf()
 return ()=>{dead=true;hush()}
}
