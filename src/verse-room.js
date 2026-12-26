import {celebrate} from './reward.js'
import {landOf} from './poem-lands.js'
import {paper} from './chart.js'
import {icon} from './mark.js'
import {identify,plain,phrasing} from './verse-book.js'
import {books,grades,idsFor,locate,pageOf,selections,shared,textbookIds} from './poetry-books.js'
import {firstLine,makeLesson,markLesson,marks,recalled} from './poetry-practice.js'
import {rehearsal} from './poetry-recall.js'
import {syllables} from './poetry-sounds.js'
const action=(key,label,ic='',light=false)=>`<button type="button" data-verse="${key}" class="${light?'solid':'pearl'}">${ic?icon(ic):''}${label}</button>`
const recog=()=>window.SpeechRecognition||window.webkitSpeechRecognition
const chinese=()=>window.speechSynthesis?.getVoices().find(v=>v.localService&&/^zh[-_]CN/i.test(v.lang))||window.speechSynthesis?.getVoices().find(v=>v.localService&&/^(zh|cmn)(?![-_]HK)/i.test(v.lang))
const tab=(cmd,title,pressed)=>`<button type="button" data-verse="${cmd}" aria-pressed="${pressed}">${title}</button>`
export function verseRoom(sheet,s,start,api){
 chinese()
 if(!s.modes.verse||typeof s.modes.verse!=='object'||Array.isArray(s.modes.verse))s.modes.verse={}
 const progress=s.modes.verse
 let v=pageOf(start)||pageOf(progress.last)||pageOf(42),selected=0
 let term=Number.isInteger(progress.term)&&books[progress.term]?progress.term:0
 let shelf=['now','old',...selections.map(r=>r[0])].includes(progress.shelf)?progress.shelf:'now'
 ;({term,shelf}=locate(v,shelf,term))
 let mic=null,reading=false,spoken=null,seq=0,clock=0,dead=false,quiz=null,recall=null
 let subject='line',voicing=false,hits=null,fragment=''
 const catalogue=[['now','江苏 · 统编'],['old','统编修订前'],...selections,['custom','＋ 自备课文']]
 sheet.innerHTML=paper('poetry',`<div class="vFind"><label>${icon('book')}<input type="search" maxlength="128" autocomplete="off" aria-label="输入诗句、题名或作者" placeholder="诗句、题名或作者"></label>${action('find','识别','',true)}${recog()?action('mic','语音','sound'):''}</div><div class="vConsent" hidden></div>
 <div class="vBrowse"><select aria-label="选择诗集">${catalogue.map(([key,t])=>'<option value="'+key+'">'+t+'</option>').join('')}</select><div class="vGrade"></div><div class="vTerm"></div><div class="vTotal"></div></div>
 <div class="verseFold"><aside><nav></nav><div class="vList" aria-label="篇目"></div></aside><main></main></div>
 <div class="vMessage" role="status"></div>`,'吟风台 · 小学诗词')
 const root=sheet.querySelector('.poetry'),get=q=>root.querySelector(q)
 const tell=m=>get('.vMessage').textContent=m
 const search=get('.vFind input'),consent=get('.vConsent'),main=get('main'),shelves=get('.vBrowse select')
 const praise=id=>marks(progress,id)
 const ids=()=>hits||idsFor(shelf,term)
 const complete=id=>{const q=pageOf(id);return !q.card&&recalled(progress,q)===q.lines.length}
 function hush(){
  seq++;clearTimeout(clock);reading=false
  for(const c of main.querySelectorAll('.pulse'))c.classList.remove('pulse')
  if(spoken){spoken.onend=spoken.onerror=null;window.speechSynthesis?.cancel();spoken=null}
  if(mic){mic.onend=mic.onresult=mic.onerror=null;mic.abort();mic=null}
 }
 function index(){
  const booksView=shelf==='now'||shelf==='old'
  shelves.value=shelf
  get('.vGrade').innerHTML=[...grades].map((g,i)=>tab('grade/'+i,g+'年级',booksView&&i===(term>>1))).join('')
  get('.vTerm').innerHTML=['上册','下册'].map((t,i)=>tab('term/'+i,t,booksView&&i===term%2)).join('')
  get('.vTotal').textContent='统编已背 '+textbookIds.filter(complete).length+' / '+textbookIds.length
  const subset=ids(),pairs=subset.filter(id=>praise(id)===3).length
  const name=hits?'找到 '+subset.length+' 篇':booksView?books[term].label:catalogue.find(r=>r[0]===shelf)[1]
  get('nav').innerHTML=(hits?action('clear','回书目'):('<strong>'+name+'</strong>'))+
   '<small>'+(hits?name:'双印 '+pairs+' / '+subset.length)+'</small>'
  const jump=document.createElement('select')
  jump.className='vJump';jump.setAttribute('aria-label','快速选篇')
  jump.innerHTML='<option value="">选篇</option>'+subset.map(id=>{
   const q=pageOf(id)
   return '<option value="'+id+'">'+q.title+' · '+q.author+([8,65,143].includes(id)?' · '+q.lines[0].slice(0,2):'')+'</option>'
  }).join('')
  jump.onchange=()=>{if(jump.value)get('[data-verse="pick/'+jump.value+'"]').click()}
  get('nav').append(jump)
  const list=get('.vList')
  list.innerHTML=subset.map(id=>{
   const q=pageOf(id),place=shared(id)
   const sameBook=place.find(r=>r.i===term)
   const caption=hits||!booksView?(place.map(r=>r.name).join('·')||'选读'):shelf==='old'?'修订前':sameBook.kind
   const n=recalled(progress,q)
   const stamps=[praise(id)&1?'辨':'',praise(id)&2?q.card?'意':'续':'',complete(id)?'背':n?n+'/'+q.lines.length:''].filter(Boolean).join(' ')
   const distinguish=[8,65,143].includes(id)?' · '+plain(q.lines[0]).slice(0,2):''
   return tab('pick/'+id,'<span>'+q.title+distinguish+'</span><small>'+q.author+' · '+caption+(q.card?' · 导读':'')+'</small>'+(stamps?'<i>'+stamps+'</i>':''),q===v)
  }).join('')
  const el=get('.vList [aria-pressed=true]')
  if(el){
   list.scrollLeft=el.offsetLeft-list.clientWidth*.22
   list.scrollTop=el.offsetTop-list.clientHeight*.42
  }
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
 function location(){
  if(shelf==='old')return books[term].label+' · 统编修订前'
  const places=shared(v.id).sort((a,b)=>Number(b.i===term)-Number(a.i===term))
  return places.map(r=>r.name+' '+r.kind+' '+r.p+'页').join('　')||catalogue.find(([key])=>key===shelf)[1]
 }
 function leaf(){
  quiz=null;recall=null;root.classList.remove('vTesting')
  const score=praise(v.id),n=recalled(progress,v)
  const pinyin=syllables[v.id]
  let pos=0
  const text=v.card?'<div class="vCard"><strong>课本导读</strong><p>'+v.note+'</p><p>请翻开课本读原文，也可输入自己的课文临时练习。</p></div>':
   '<div class="vScroll'+(progress.pinyin&&pinyin?' vRuby':'')+'">'+(v.id===41?'<div class="vForeword">游蕲水清泉寺，寺临兰溪，溪水西流。</div>':'')+v.lines.map((line,i)=>{
    const words=[...line].map(c=>{
     if(!plain(c))return '<span>'+c+'</span>'
     const py=pinyin?.[pos++]
     return '<span class="vChar"'+(py?' data-tone="'+py+'"':'')+'>'+c+'</span>'
    }).join('')
    return '<button type="button" data-line="'+i+'" data-verse="line/'+i+'">'+words+'</button>'+(/[。！？]/.test(line)?'<br>':'')
   }).join('')+'</div><p>'+v.note+'</p>'
  const seals='<div class="vSeal"><b class="'+(score&1?'red':'')+'">辨</b><b class="'+(score&2?'red':'')+'">'+(v.card?'意':'续')+'</b>'+(v.card?'':'<b class="'+(complete(v.id)?'red':'')+'">背</b>')+'</div>'
  const tools=v.card?'':action('read','听吟诵','sound')+action('beat','跟吟','music')+(pinyin?action('pinyin',progress.pinyin?'收拼音':'拼音'):'')+(recog()?action('echo','读一句'):'')
  const trip=api.canTravel&&!v.card?'<button type="button" class="solid tripVerse" data-a="nine/'+v.id+'">'+icon('wing')+'游入'+landOf(v.id).short+'</button>':''
  const label=v.card?'课本自测':complete(v.id)?'再背一次':n?'续背 '+n+'/'+v.lines.length:'背全篇'
  main.innerHTML='<div class="vPage">'+seals+'<div class="vLoc">'+location()+'</div><h3>'+v.title+'</h3><small>'+v.era+'　·　'+v.author+'</small>'+text+'</div>'+
   '<div class="vTools">'+tools+action('source',v.card?'辨作者':'辨出处')+action('lineQuiz',v.card?'解诗意':'接下句')+action('recite',label,'',true)+trip+'</div>'
  index();highlight()
 }
 function choose(poem,indexHint=0){
  hush();consent.hidden=true;v=poem;selected=indexHint
  ;({term,shelf}=locate(v,shelf,term))
  Object.assign(progress,{last:v.id,term,shelf})
  api.save();leaf()
 }
 function resetSearch(){
  hits=null;fragment='';search.value=''
 }
 function browse(next,number=term){
  resetSearch();shelf=next;term=number
  const rows=ids()
  choose(pageOf(rows.find(id=>!complete(id)&&(!pageOf(id).card||praise(id)!==3))??rows[0]))
  tell(shelf==='old'?'修订前的册次。相同篇目沿用已得的印记。':shelf==='su'?'旧苏教版及相关练习中的选篇，版本间册次有差异。':'点诗句换起点，试试跟吟或背全篇。')
 }
 function find(){
  hush();playLabel();consent.hidden=true
  const match=plain(search.value)
  if(!match){resetSearch();index();tell('试试输入「宫阙」或「白日依山尽」。');return}
  const results=identify(match)
  if(!results.length){hits=null;index();tell('没有找到。换几个字，或试试题名和作者。');return}
  const best=results[0],peers=results.filter(q=>q.cost===best.cost)
  hits=peers.length>1?peers.map(q=>q.v.id):null;fragment=match
  choose(best.v,firstLine(best.v,match,best.cost))
  tell((best.cost?'近似匹配，请核对原文。':hits?'找到 '+hits.length+' 篇，可切换。':'找到了。')+'　'+v.era+' · '+v.author+'《'+v.title+'》')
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
   const text=v.lines[i],phrase=phrasing(text,i),chars=[...get('.vOn').querySelectorAll('.vChar')]
   let count=0,finished=false
   const next=()=>{
    if(seq!==token||finished)return
    finished=true;clearTimeout(clock);for(const c of chars)c.classList.remove('pulse')
    clock=setTimeout(()=>line(i+1),phrase.pause)
   }
   const beat=()=>{
    if(seq!==token||finished)return
    if(count>=chars.length){if(fallback||!reader)next();else clock=setTimeout(next,2650);return}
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
  hush();consent.hidden=true;root.classList.add('vTesting')
  quiz=makeLesson(v,source)
  tell('答对两种题各得一印。第一次集齐双印，百宝箱添一份云纹墨。')
  const label=source?'这组诗句的作者或出处是？':v.card?'读完课本想一想':'下一句是什么？'
  main.innerHTML='<div class="vPage vTrial"><small>'+(v.card&&source?'作者是谁？':label)+'</small><h3>'+quiz.puzzle+'</h3>'+
   quiz.options.map((item,i)=>action('answer/'+i,item)).join('')+'</div><div class="vTools">'+action('return',v.card?'看导读':'看原文','book')+(!v.card?action('again','换一题','undo'):'')+'</div>'
 }
 function ask(kind){
  hush();playLabel();subject=kind;consent.hidden=false
  consent.innerHTML='<p>语音识别会请求麦克风权限。浏览器可能将语音发送到识别服务。游戏不留存录音或转写。也可以直接输入文字。</p>'+action('listen','开始识别','sound',true)+action('cancel','取消')
  consent.scrollIntoView({block:'nearest'})
 }
 function listen(){
  hush();const R=recog()
  if(!R){consent.hidden=true;tell('设备没有提供语音识别，可以改用文字。');return}
  consent.innerHTML=action('cancel','停止识别')
  try{
   mic=new R();mic.lang='zh-CN';mic.maxAlternatives=3;mic.continuous=false;mic.interimResults=false
   tell(subject==='echo'?'请读金色这一句。':subject==='recall'?'请从当前句开始背。':'请说一句诗文。')
   mic.onerror=()=>{if(!dead){tell('没有听清或浏览器无法识别，可改用键盘输入。');consent.hidden=true}}
   mic.onend=()=>{consent.hidden=true;mic=null}
   mic.onresult=e=>{
    if(dead||!e.results?.[0]?.length)return
    const heard=Array.from(e.results[0]).map(q=>q.transcript)
    if(subject==='echo'){
     const target=plain(v.lines[selected])
     const exact=heard.some(q=>plain(q)===target)
     tell(exact?'这一句字词相合。再读下一句。':'听到「'+heard[0]+'」。再对照原句试试。')
     if(exact){selected=(selected+1)%v.lines.length;highlight();api.sfx('good')}
    }else if(subject==='recall')recall?.check(heard)
    else{
     search.value=heard.find(q=>identify(q)[0]?.cost===0)||heard.find(q=>identify(q).length)||heard[0]
     find()
    }
   }
   mic.start()
  }catch{hush();consent.hidden=true;tell('当前浏览器无法启用语音，请改用文字识别。')}
 }
 function finish(){
  hush();consent.hidden=true;leaf()
 }
 function beginRecall(target){
  hush();consent.hidden=true;root.classList.add('vTesting')
  recall=rehearsal({v:target,s,main,tell,api,action,hasMic:!!recog(),listen:ask,finish})
 }
 shelves.onchange=()=>{
  if(shelves.value==='custom'){shelves.value=shelf;beginRecall({title:'自备课文',card:true,custom:true})}
  else browse(shelves.value)
 }
 root.addEventListener('click',e=>{
  const el=e.target.closest('[data-verse]')
  if(!el)return
  const [k,arg]=el.dataset.verse.split('/'),i=Number(arg)
  if(k==='listen'){listen();return}
  if(k==='cancel'){hush();consent.hidden=true;tell('已取消语音识别。');return}
  if(k==='return'){finish();tell(v.note);return}
  if(recall){
   hush();consent.hidden=true;recall.command(k,i);return
  }
  if(k==='grade')browse(shelf==='old'?'old':'now',i*2+term%2)
  if(k==='term')browse(shelf==='old'?'old':'now',(term>>1)*2+i)
  if(k==='pick'){
   if(!hits)resetSearch()
   choose(pageOf(i),firstLine(pageOf(i),fragment))
   tell(v.card?'请结合自己的课本读，或试试两道导读题。':'点选诗句，从这里听读或跟吟。')
  }
  if(k==='find')find()
  if(k==='clear'){resetSearch();index();tell('已回到这篇所在的诗集。')}
  if(k==='line'){const was=reading;hush();consent.hidden=true;selected=i;highlight();playLabel();if(was)run(voicing)}
  if(k==='pinyin'){
   progress.pinyin=!progress.pinyin;api.save()
   get('.vScroll').classList.toggle('vRuby',progress.pinyin)
   el.textContent=progress.pinyin?'收拼音':'拼音'
   highlight()
   tell(progress.pinyin?'拼音按字标注，实际朗读时「一」「不」等字可能变调。':'已收起拼音。')
  }
  if(k==='read'||k==='beat'){
   if(reading&&voicing===(k==='read')){hush();playLabel();tell('已停。点诗句可以换起点。')}
   else run(k==='read')
  }
  if(k==='unmute'){if(s.muted)api.unmute();run(true)}
  if(k==='recite')beginRecall(v)
  if(k==='source'||k==='lineQuiz'||k==='again')lesson(k==='again'?quiz.source:k==='source')
  if(k==='answer'&&quiz){
   if(quiz.options[i]!==quiz.correct){el.disabled=true;tell('再想一下，或回去找线索。');return}
   const {source}=quiz
   const result=markLesson(s,v,source?1:2)
   if(result.changed)api.save()
   api.sfx('good');selected=quiz.i;leaf()
   const stamp=source?'辨':v.card?'意':'续'
   const message=result.ink?'双印齐 · 云纹墨已存入百宝箱':result.pair?'双印已齐':result.changed?'取得「'+stamp+'」印':'温习答对了'
   celebrate('shu','《'+v.title+'》',message,{small:!result.pair})
   tell('答对了，'+v.author+'《'+v.title+'》　'+message+'。')
  }
  if(k==='mic'||k==='echo')ask(k)
 })
 search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();find()}}
 search.oninput=()=>{if(!search.value){resetSearch();index()}}
 tell('选年级和册次，或输入记得的几个字。完成辨、续双印可得云纹墨。')
 leaf()
 return ()=>{dead=true;hush();recall=null}
}
