import {celebrate} from './reward.js'
import {course,lessonInfo,phrase,lessons,nextBeat,maskFor,drumKey,drumBoth} from './muse-orchestra.js'
import {theater} from './muse-stage.js'
import {player} from './muse-player.js'
import {record} from './muse-audiofile.js'
import {drawEditor,drawScore,drawEcho,grid,inks} from './muse-paint.js'
import {repertoire,trials,names,voices,tempos,keys,answer,echoFor,blank,modify,idea,scoreFor,newTake,pass,hit,results,countVoice,duetPlayed,transcribe,unstack} from './muse-score.js'
import {clamp} from './muse-sound.js'

const safe=v=>String(v??'').replace(/[&"'<>]/g,ch=>({'&':'&amp;','"':'&quot;',"'":'&#39;','<':'&lt;','>':'&gt;'}[ch]))
const pips=v=>`<span class="mu-stars" aria-label="${v||0} 星">${[1,2,3].map(i=>`<i class="${v>=i?'lit':''}">✦</i>`).join('')}</span>`
const copy=d=>({...d,notes:d.notes.slice()})
const isText=e=>e.target?.matches?.('textarea,input')
const accents=['#ffdb91','#a1ffe6','#ffb8c8','#d2a7ff','#ffb060']
const models=['金梅','游鳞','月鹤']
const getName=n=>names[n]+(n===0?'音':'')
const indexedKey=(i,grade)=>grade===3?'echo-'+i:'suite-'+i+'-'+grade

const pulse=v=>v.quality===1?'入拍':v.quality>=.83?'合弦':v.offset<0?'稍早':'稍晚'
export function mount(host,ctx){
 const p=ctx.progress
 p.saved??=[];p.records??={};p.draft??=blank();p.duetDraft??={...blank(),duet:true,duetVoice:0}
 p.track??=0;p.tier??=0;p.soloVoice??=0
 if(!Number.isInteger(p.soloVoice)||!course[p.soloVoice])p.soloVoice=0
 if(!Array.isArray(p.lessons))p.lessons=[]
 p.model??=0;p.scribed??=!!p.saved.length
 const mastery=()=>Object.values(p.records).filter(t=>t.stars===3).length
 const unlocked=()=>[true,p.scribed,mastery()>=3]
 let melodySeed=ctx.seed
 const shelf=repertoire(melodySeed)
 const refreshSong=()=>{if(melodySeed!==ctx.seed){melodySeed=ctx.seed;shelf[9]=repertoire(melodySeed)[9]}}
 const scoreKey=(i,grade)=>indexedKey(i,grade)+(i===9?'-'+melodySeed:'')
 const root=document.createElement('section')
 root.className='mu-space'
 root.setAttribute('aria-label','乐 · 听潮阁')
 host.append(root)
 const stage=theater(root),sound=player(ctx)
 if(unlocked()[p.model])stage.finish(p.model)
 const ui=document.createElement('div')
 ui.className='mu-interface';ui.innerHTML=`<header class="mu-header"></header><div class="mu-label"></div><div class="mu-flash" role="status"></div><div class="mu-footer"></div><div class="mu-layer" hidden></div>`
 root.append(ui)
 const q=sel=>root.querySelector(sel)
 const header=q('.mu-header'),footer=q('.mu-footer'),label=q('.mu-label'),layer=q('.mu-layer'),flash=q('.mu-flash')
 const icon=name=>name?ctx.icon(name):''
 const button=(id,text,glyph='',style='',aria='',attr='')=>`<button type="button" data-muse="${id}" class="${style}${!text?' mu-icon':''}" ${aria?'aria-label="'+safe(aria)+'" title="'+safe(aria)+'"':''} ${attr}>${icon(glyph)}${text}</button>`
 const row=(...controls)=>'<div class="mu-row">'+controls.join('')+'</div>'
 const field=(key,title,content)=>`<section class="mu-field"><h4>${title}</h4><div class="mu-row mu-options" aria-label="${key}">${content}</div></section>`
 const accent=/^#[0-9a-f]{6}$/i.test(ctx.color)?ctx.color:'#ffa47d'
 const store=options=>ctx.save(options)
 const collection=()=>button('shelf','<span>藏曲</span>','book','mu-book','我的藏曲')
 const soundBtn=()=>button('audio','',ctx.muted?'mute':'sound','',ctx.muted?'开启声音':'关闭声音')
 const openHelp=()=>button('help','','help','','玩法')
 const aBack=()=>button('back','','back','','返回海上')
 const pickButton=()=>button('select','闯曲','music','mu-bronze')
 let mode='solo',sheetIndex=p.track,grade=p.tier,slow=false,selection=-1
 let phase='',race=null,dead=false,raf=0,prev=0,flashed=0,fileBusy=false
 let draft=p.duetActive?p.duetDraft:p.draft,voice=draft.duet?(draft.duetVoice||0):0,page=0,cols=16
 let hist=[[],[],[]],cursor=-1,prevCursor=-1,pen=-1,peek=-1,pausedByHide=false
 let calibration=p.lag||0,soloHas=false,reward=null,ended=false,headline=''
 const actions=new AbortController(),held=new Map(),keysDown=new Set(),capture=[]
 const release=()=>{for(let g of held.values())sound.lift(g.note);held.clear();keysDown.clear()}
 let lesson=null
 let even=false
 const listen=(node,event,fn,options={})=>node.addEventListener(event,fn,{...options,signal:actions.signal})
 const location=()=>page*cols
 const selected=()=>shelf[sheetIndex]
 const score=()=>scoreFor(selected(),grade,slow)
 const editing=()=>mode==='edit'
 const history=()=>hist[draft.duet?voice+1:0]
 const pages=()=>draft.notes.length/cols
 const brief=(msg,ms=1900)=>{
  clearTimeout(flashed);flash.textContent=msg;flash.classList.add('mu-visible')
  flashed=setTimeout(disappear,ms)
 }
 const disappear=()=>{clearTimeout(flashed);flash.classList.remove('mu-visible');flash.querySelector('.mu-split')?.remove()}
 const discover=(key,name,desc)=>{
  if(ctx.discover('music-'+key,name,desc))brief('新发现 · '+name)
 }
 const activeVoice=()=>editing()?voice:p.soloVoice
 const activeSet=()=>mode==='solo'?p.soloVoice:0
 function size(){
  const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight
  const before=location()
  cols=w<655?8:16;page=Math.floor(before/cols)
  const top=Math.max(header.offsetHeight,mode==='solo'?label.offsetTop+label.offsetHeight:0)+(editing()?label.offsetHeight:0)
  const bottom=h-footer.offsetHeight
  stage.resize(top,bottom,mode)
  if(editing())updateBar()
 }
 function voicesUI(){
  if(editing()&&draft.duet){
   return '<div class="mu-parts" aria-label="两人各需填写两格">'+[0,1].map(i=>
    '<span class="'+(voice===i?'mu-playing':'')+'" style="--tone:'+inks[i]+'">'+(i?'乙 · 箫':'甲 · 筝')+' <b>0</b> 格</span>').join('')+'</div>'
  }
  const options=editing()?voices:course.map(a=>a.name)
  return '<div class="mu-palette">'+options.map((name,i)=>{
   return button('part-'+i,'<i style="--petal:'+inks[i]+'"></i>'+name,'',activeVoice()===i?'mu-active':'',name,'aria-pressed="'+(activeVoice()===i)+'"')
  }).join('')+'</div>'
 }
 function partCounts(){
  if(!draft.duet)return
  footer.querySelectorAll('.mu-parts b').forEach((el,i)=>{
   const n=countVoice(draft.notes,i)
   if(el.textContent!==String(n))el.textContent=n
  })
 }
 function updateBar(){
  if(!editing())return
  partCounts()
  const i=q('.mu-page-no')
  if(i)i.textContent=(page+1)+' / '+pages()
  const sel=q('.mu-turn')
  if(sel)sel.textContent=draft.duet?(voice?'乙 · 箫':'甲 · 筝'):draft.beat+' 拍 / 分'
 }
 function title(){
  return mode==='trial'?'曲试':editing()?'弦谱':'听潮阁'
 }
 function headerMarkup(){
  const primary=mode==='solo'?aBack():button('main','','back','','回到听潮阁')
  const colour=mode==='solo'&&!activeSet()?button('models','','leaf','mu-colour','换琴 · '+models[p.model]):''
  const right=mode==='trial'?row(soundBtn(),button('rest','暂停','pause','mu-rest')):row(colour,collection(),soundBtn(),openHelp())
  header.innerHTML=`<div class="mu-row">${primary}<h2>${title()}</h2></div>${right}`
 }
 function layout(){
  root.dataset.mode=mode
  root.dataset.instrument=String(activeSet())
  stage.instrument(activeSet())
  headerMarkup()
  if(mode==='solo'){
   soloCaption()
   footer.innerHTML=lesson?row(button('retire','自由奏','back'),button('again',lesson.play?'停示范':'听示范',lesson.play?'pause':'play'),button('study','乐课','book')):`<div class="mu-rack">${voicesUI()}</div><div class="mu-rack">${button('study','习奏','leaf','mu-study')}${button('backing',sound.kind==='accompany'?'停伴奏':'伴奏',sound.kind==='accompany'?'pause':'play',sound.kind==='accompany'?'mu-active':'')}${button('edit','谱曲','pen')}${pickButton()}</div>`
  }else if(editing()){
   label.innerHTML=`<div class="mu-rack">
    ${button('kit','<span class="mu-turn"></span>','settings','mu-kit','节拍与变奏')}
    ${draft.duet?button('swap','交棒','arrow','mu-bronze'):button('duet','合写','user')}
    <div class="mu-page">${button('left','','back','','前一页')}<b class="mu-page-no"></b>${button('right','','arrow','','后一页')}</div></div>`
   footer.innerHTML=`<div class="mu-rack">${voicesUI()}${button('undo','','undo','','撤销')}</div>
    <div class="mu-rack">${button('loop',sound.kind==='song'?'停下':'合奏',sound.kind==='song'?'pause':'play','mu-bronze')}${button('store','收藏','save')}</div>`
   updateBar()
  }else{
   label.innerHTML=`<div class="mu-meter"><div class="mu-meter-bar"><i></i></div><span class="mu-trial-tag">${safe(selected().name)} · ${slow?'慢练':trials[grade].name}</span></div>`
   footer.innerHTML=`<div class="mu-status">${grade===3?button('repeat','','reset','','重听本句'):''}<b><span class="mu-chain">0</span> 连</b><span class="mu-direction">${grade===0?'光点碰金线时，点任意弦':'光点碰金线时，点同一根弦'}</span><b class="mu-count">0 / ${race.sheet.notes.length}</b></div>`
   headline=q('.mu-direction').textContent
  }
  size()
 }
 function soloCaption(){
  if(lesson)return lessonCaption()
  const a=activeSet()
  if(capture.length>=4&&soloHas){
   label.classList.remove('mu-hidden')
   label.innerHTML=button('capture','留住刚才的旋律','pen','mu-soundprint')
  }else{
   label.innerHTML='<span>'+course[a].touch+(root.clientWidth>=1090?(a===4?'　A F J':'　A S D F G H J'):'')+'</span>'
   label.classList.toggle('mu-hidden',soloHas)
  }
 }
 function study(){
  clearTransport();release()
  if(lesson?.play)lesson.play=false
  layout()
  const i=activeSet(),work=course[i],level=lessons(p.lessons,i)
  const seals=p.lessons.filter(n=>n>0).length
  const body=task(work.text)+task(work.source,'mu-proof')+task(work.hint,'mu-tech')+
   row(button('guided','跟奏'+(level?' ✓':''),'play','mu-bronze'),button('listening','听记'+(level===2?' ✓':''),'sound'))+
   task('已奏 '+seals+' / 5　·　'+lessonInfo,'mu-proof')
  panel('study',work.name+' · '+work.title,body,'mu-study-panel')
 }
 function startLesson(hidden){
  clearTransport();release();pop();stage.clean()
  lesson={hidden,index:0,wrong:0,miss:0,notes:phrase(activeSet()),play:false,step:0}
  layout();demoLesson()
 }
 function lessonKey(k){
  return activeSet()===4?(k===1?'左':k===3?'合':'右'):names[k]
 }
 function lessonCaption(){
  const l=lesson,index=l.index
  const line=l.notes.map((k,j)=>{
   const active=l.play?j===l.lit:j===index,done=j<index
   const reveal=!l.hidden||done||l.wrong>=2&&active
   return '<b class="'+(active?'mu-now':done?'mu-learnt':'')+'">'+(reveal?lessonKey(k):'·')+'</b>'
  }).join('')
  const status=l.play?'听示范':l.wrong?'再试一次':l.hidden?'凭耳朵接奏':'跟金点弹奏'
  label.classList.remove('mu-hidden')
  label.innerHTML='<div class="mu-phrase"><span>'+status+'</span>'+line+'</div>'
  stage.hot(l.play||l.hidden&&l.wrong<2?-1:l.notes[index])
 }
 function demoLesson(){
  const l=lesson
  if(!l)return
  l.play=!l.play;l.lit=-1;l.step=0;l.at=performance.now()+270
  layout()
 }
 function tickLesson(t){
  const l=lesson
  if(!l.play||t<l.at)return
  const a=activeSet(),score=course[a].score
  if(l.step>=score.length){
   l.play=false;l.lit=-1;layout();return
  }
  const next=score[l.step++]
  l.at=t+(a===4?360:410)
  if(next==='.')return
  l.lit++
  sound.strike(a,+next,.91)
  if(!l.hidden)stage.tone(+next,accents[a],.42,false)
  lessonCaption()
  if(!l.hidden)stage.hot(+next)
 }
 function respondLesson(k){
  const l=lesson,a=activeSet()
  if(l.play){l.play=false;l.lit=-1;layout()}
  const step=nextBeat(a,l.notes,l.index,k)
  if(step===l.index){l.wrong++;l.miss++}
  else{l.wrong=0;l.index=step}
  if(step<l.notes.length){lessonCaption();return}
  const level=l.hidden?2:1
  const first=lessons(p.lessons,a)<level
  p.lessons[a]=Math.max(lessons(p.lessons,a),level)
  const count=p.lessons.filter(n=>n>0).length
  const title=course[a].title,remark=l.miss?'你听出了差别，接完了这句。':'这一句每个音都落得很稳。'
  if(first){
   ctx.complete({key:'lesson-'+a+'-'+level,title:title+' · '+(l.hidden?'听记':'跟奏'),desc:remark,stars:l.miss?2:3,score:l.miss?8100:10000,difficulty:level,won:true})
   if(count===5)ctx.discover('music-hall','丝竹金鼓','在听潮阁试过了五件乐器，接完了五段各有来处的短句。')
   store()
  }
  if(!first)celebrate('music',title,(l.hidden?'听记':'跟奏')+' · '+l.notes.length+' 音',{small:true})
  stage.hot(-1);release();lesson=null;sound.ring('win')
  layout()
  const nextName=course[(a+1)%5].name
  panel('studied',title+' · 已成',task(remark)+task('已奏 '+count+' / 5　·　听记练习会藏起音名。')+
    row(button('retire','自由奏'),button('listening',l.hidden?'再听一次':'试听记','sound'),button('following','换'+nextName,'arrow','mu-bronze')),'mu-study-panel')
 }
 function modelPanel(){
  const available=unlocked()
  const descriptions=['梅枝入漆，波纹描金。',p.scribed?'青漆暖金，双鱼戏水。':'收藏一首自己的作品。',available[2]?'银翅翻飞，群鹤衔月。':'三次不同的满星曲试。已完成 '+mastery()+' / 3。']
  const list=models.map((n,i)=>button('coat-'+i,'<i></i><span>'+n+'<small>'+descriptions[i]+'</small></span>', '', 'mu-coat mu-coat'+i+(p.model===i?' mu-active':''),'',available[i]?'aria-pressed="'+(p.model===i)+'"':'disabled')).join('')
  panel('models','换琴',list)
 }
 function capturePanel(){
  clearTransport();layout()
  const d=transcribe(capture,even)
  const data=task('已听见 '+capture.length+' 个音。选一种记法，把最近最多 64 格带去谱曲。')+
    field('节拍','整理节奏',button('living','保留停顿','',even?'':'mu-active')+button('spaced','均匀排列','',even?'mu-active':''))+
    task(d.beat+' 拍/分 · '+d.notes.length+' 格'+(p.draft.notes.some(Boolean)?'。继续将替换独奏草稿，已收藏的曲子不变。':''))+
    row(button('close','返回'),button('take','带去谱曲','pen','mu-bronze'))
  panel('capture','弦上拾音',data)
 }
 function clearTransport(){
  sound.stop();cursor=-1;prevCursor=-1;peek=-1;pausedByHide=false;stage.hot(-1)
 }
 function base(next){
  clearTransport();disappear();stage.clean()
  release();pop()
  mode=next;race=null;pen=-1;selection=-1;ended=false;lesson=null;soloHas=false
  stage.look(0,0);stage.hover(-1)
  layout()
 }
 function solo(){base('solo')}
 function edit(){
  base('edit')
  if(!p.seenEdit){brief('点格子写音，划过多格连写。点合奏试听。',4400);p.seenEdit=true;store()}
 }
 function gift(){
  if(!draft.notes.some(Boolean))return brief('先写下一个音，再试合奏。')
  if(sound.kind==='song')clearTransport()
  else{
   sound.start('song',{song:draft,at:location()});cursor=-1;prevCursor=-1
  }
  layout()
 }
 function pop(){
  if(phase==='select'&&peek>=0)clearTransport()
  phase='';layer.hidden=true;layer.replaceChildren()
  label.inert=header.inert=footer.inert=false
 }
 function panel(id,name,body,klass='',dismiss=true){
  phase=id;disappear();release();stage.hover(-1)
  label.inert=header.inert=footer.inert=true
  layer.innerHTML=`<div class="mu-sheet ${klass}" tabindex="-1" role="dialog" aria-modal="true" aria-label="${safe(name)}">
   <div class="mu-heading"><h3>${safe(name)}</h3>${dismiss?button('close','','close','','关闭'):''}</div>
   <div class="mu-body">${body}</div></div>`
  layer.hidden=false;layer.firstChild.focus({preventScroll:true})
 }
 function task(text='',kind=''){
  return `<p class="mu-message ${kind}">${text}</p>`
 }
 function help(){
  const tips=editing()?[
   ['一格半拍','点空位写音，点亮点撤音，拖动可连续写。筝、箫、钟、琵琶能写在同一格。'],
   ['按键谱曲','左右方向键选格，A S D F G H J 写音。按空格合奏，再按一次停下。'],
   ['变奏','点节拍数字可改速度、加鼓点、加长乐句、把一页倒放或推迟半拍。'],
   ['合写','甲执筝，乙吹箫。点交棒切换。每人横着写满两格即可收藏，竖着写同一列是和弦。用左右方向键换列。独奏与合写草稿分开保存。'],
   ['收藏','收藏后在藏曲里重开，也能带到海上。']
  ]:[
   ['试音','点下方乐器切换。七音依次用 A S D F G H J。羯鼓用 A、J 分敲左右，F 合击。按数字键 1 至 5 也能换乐器。'],
   ['习奏','五件乐器各有一段唐宋掌故。先跟灯学，再靠耳朵听。习奏时按空格听示范。'],
   ['手势','琵琶上下扫弦，按住可轮奏。箫上按孔吹奏，移指可换音。钟架从左到右由低至高，轻敲钟腹。'],
   ['揉弦','按住琴弦左右滑动，或按住箫孔上下轻移，让尾音弯起来。'],
   ['拾音','即兴奏出四个音，试试顶端的「留住刚才的旋律」。只在本机整理最近的演奏。'],
   ['闯曲','光点碰到金线时弹奏。「听潮」可拨任意弦，「辨弦」和「凌波」要拨同一弦。'],
   ['评分','踏准节奏得满分，早或晚一点也能得分。多拨会减分，每句听记可以免费重听一次。5650、7850、9400 分各得一、二、三星。慢练不计分。'],
   ['谱曲','筝、箫、钟、琵琶四声部自由写。试试两人轮流作答，或加鼓点、倒放和变奏。'],
   ['校准','蓝牙耳机有延迟时，可以让判定稍微晚一些。也可以用扬声器。']
  ]
  const knob=editing()?'':row(button('earlier','','minus','','减小延时'),'<span class="mu-lag">'+calibration+' 毫秒</span>',button('later','','plus','','增加延时'))
  panel('help','弦上小记',tips.map(([title,body])=>`<h4>${title}</h4>${task(body)}`).join('')+knob)
 }
 function choose(reopen=false){
  if(!reopen){if(mode==='trial')solo();else clearTransport();layout()}
  refreshSong()
  const pos=reopen?q('.mu-body')?.scrollTop||0:0
  const record=p.records
  const tabs=row(...trials.map((tr,i)=>button('grade-'+i,tr.name,'',i===grade?'mu-active':'')))
  const achieved=shelf.filter(t=>record[scoreKey(t.index,grade)]?.stars).length
  const items=shelf.map((t,i)=>{
   const best=record[scoreKey(i,grade)]
   const n=scoreFor(t,grade,slow)
   return `<div class="mu-track ${i===sheetIndex?'mu-picked':''}">${button('demo-'+i,'',peek===i?'pause':'play','mu-audition',peek===i?'停止试听':'试听'+t.name)}
    <button data-muse="try-${i}" type="button" class="mu-tile">
     <b>${i===9?'今日':String(i+1).padStart(2,'0')}</b>
     <span>${safe(t.name)}<small>${grade===3?n.rounds.length+' 句':n.beat+' 拍/分'} · ${n.notes.length} 音 ${best?.score?' · 最佳 '+best.score:''}</small></span>
     ${pips(best?.stars||0)}${icon('arrow')}
    </button></div>`
  }).join('')
  panel('select','弦上十曲',`<div class="mu-choice"><div class="mu-nav">${tabs}
    ${button('speed',slow?'慢练中':'慢练','',slow?'mu-bronze':'','慢练开关')}</div>
    <div class="mu-story">${trials[grade].desc}${slow?' 慢练不计成绩。':' 已过 '+achieved+'/10'}</div></div><div class="mu-tracks">${items}</div>`,'mu-courses')
  if(pos)q('.mu-body').scrollTop=pos
 }
 function audition(i){
  refreshSong()
  if(peek===i)clearTransport()
  else{
   clearTransport();peek=i
   sound.start('preview',{sheet:scoreFor(shelf[i],Math.min(2,grade===3?0:grade),slow)})
  }
  choose(true)
 }
 function begin(i=sheetIndex){
  refreshSong();sheetIndex=p.track=i;p.tier=grade;store()
  clearTransport();pop();stage.clean()
  release();mode='trial';ended=false;reward=null
  stage.hover(-1);stage.look(0,0)
  race=newTake(score());race.day=ctx.calendarDay
  if(i===9)race.sheet.key=scoreKey(i,grade)
  layout()
  if(grade===3)hear();else sound.start('trial',{sheet:race.sheet});disappear()
 }
 function hear(replay=false){
  const line=echoFor(race)
  const e=race.echo
  if(replay&&!e.listening){
   ++e.replays
   if(e.replays>1)++race.extra
  }
  e.cue=-1;e.listening=true
  sound.start('echo',{sheet:{line,unit:race.sheet.unit}})
  q('.mu-direction').textContent='第 '+(e.index+1)+' 句 · 请先听'
  stage.hot(-1)
 }
 function echoFrame(){
  const e=race.echo,n=echoFor(race)
  const cue=Math.floor(sound.progress)
  if(e.listening&&cue>=0&&cue!==e.cue){
   e.cue=cue
   if(cue<n.length){
    stage.tone(n[cue],'#ffe9bd',.5,true)
    stage.hot(n[cue])
   }else{
    e.listening=false;stage.hot(-1);stage.clean()
    q('.mu-direction').textContent=e.said.length?'接着弹第 '+(e.said.length+1)+' 音':'请依次拨弦 · 可重听'
   }
  }
  drawEcho(stage,race,n)
  q('.mu-count').textContent=race.pos+' / '+race.sheet.notes.length
  q('.mu-chain').textContent=race.combo
  q('.mu-meter-bar i').style.transform='scaleX('+(race.pos/race.sheet.notes.length)+')'
 }
 function imitate(k,u){
  const reply=answer(race,k)
  if(reply.ignore)return
  const label=q('.mu-direction')
  if(reply.miss){
   stage.tone(k,'#ff9669',u,false);sound.strike(0,k,.38)
   label.textContent=reply.clue>=0?'找找「'+names[reply.clue]+'」弦':'听着有点不同，再试试'
   stage.hot(reply.clue)
   return
  }
  label.textContent='第 '+(race.echo.index+1)+' 句 · 继续'
  sound.strike(0,k);stage.tone(k,'#80f6dc',u);stage.hot(-1)
  if(reply.all)return finish()
  if(reply.end){
   race.echo.index++;race.echo.said=[];race.echo.replays=0
   hear()
  }
 }
 function pause(){
  if(!race||phase||ended)return
  sound.pause()
  panel('pause','稍歇',task(selected().desc)+task(trials[grade].desc)+row(button('resume','继续','play','mu-bronze'),button('redo','重来','reset'),button('select','换曲','book')))
 }
 function resume(){
  pop();sound.resume();pausedByHide=false
 }
 function finish(){
  if(ended)return
  ended=true
  clearTransport()
  const t=selected(),sheet=race.sheet,stats=results(race)
  const {correct,count,perfect,score,stars,bias,raw,deduction}=stats
  const already=unlocked()
  const old=p.records[sheet.key]?.score||0
  const best=old<score&&!slow&&race.knocks>0
  if(best)p.records[sheet.key]={stars,score}
  const won=stars>0
  const remark=grade===3?(perfect===count?'你记住了每个音的位置。':'整段都弹出来了。试试听清每句开头的方向。'):correct===0?'沿着弦看，光点碰到金线时再拨。':race.extra>count*.24?'先等光点靠近。多拨的音会打断连奏。':
   bias<-.046?'有时早了一点。试着等鼓落下再拨。':bias>.046?'有时慢了一点。下一曲可以稍早抬手。':
   perfect===count?'每一次指尖落下，都和潮声合上了。':correct===count?'整段旋律都被你接住了。':t.desc
  const title=slow?'慢练结束':!race.knocks?'潮声未歇':best&&old?'突破旧谱':stars===3?'珠落玉盘':won?'此曲已成':'且听一遍'
  if(!slow&&race.knocks>0){
   reward=ctx.complete({key:sheet.key,day:t.index===9?race.day:undefined,title:t.name+' · '+trials[grade].name,desc:remark,stars,difficulty:Math.min(5,1+grade+Math.floor(t.index*.33)),won,score})
   if(race.high>=20)ctx.discover('music-link','二十音连珠','一段二十个音的长句，在你手上连成了一线。')
   if(stars===3&&grade===2)ctx.discover('music-master','风起弦动','在凌波变奏中拿到三颗星。')
   if(sheetIndex===9&&stars>=1)ctx.discover('music-tide','今日新调','海风每一天都会送来不同的弦歌。')
   if(mastery()>=6)ctx.discover('music-dawn','六阕天光','已有六首或六种难度的曲子练到了三颗星。')
   store()
  }
  if(won&&slow)celebrate('music',t.name,'慢练 · 接住 '+correct+' / '+count,{small:true})
  if(won)sound.ring('win')
  const next=sheetIndex===shelf.length-1?'首曲':'下一曲'
  const transcribe=won&&!slow?button('transcribe','摘谱','pen') :''
  const unlockedMoon=!already[2]&&unlocked()[2]
  const echo=grade===3
  const breakdown=echo?'每句首次重听免费，多听 '+race.extra+' 次':'多拨 '+race.extra+' 次'
  const data=`<div class="mu-results"><h4>${safe(t.name)} · ${trials[grade].name}</h4>
   ${slow?'':pips(stars)}
   <strong>${echo?'弹出':'接住'} ${correct} / ${count} ${echo?'音':'拍'}</strong>
   <span>${echo?'一次答对':'准点'} ${perfect}　最长连奏 ${race.high}</span>
   <div>${slow?'仅练习':!race.knocks?'本次未计入成长':score+' 分　最佳 '+Math.max(old,score)}${reward?.xp?'　修习 +'+reward.xp:''}</div>
   ${race.extra&&race.knocks&&!slow?task((echo?'听记':'节奏')+'分 '+raw+'，'+breakdown+'，扣 '+deduction+' 分。','mu-deduction'):''}
   ${task(remark)}${unlockedMoon?task('新琴「月鹤」已到。回听潮阁选「筝」，点叶子换琴。'):''}
  </div>${row(button('select','选曲','book'),transcribe,button('redo','再奏','reset',won?'':'mu-bronze'),button(won?'next':'listen',won?next:'试听',won?'arrow':'play',won?'mu-bronze':''))}`
  panel('result',title,data)
 }
 function trigger(k,amount=1,u=.57,legato=false,sustain=false){
  sound.enable()
  if(mode==='trial'){
   if(!race||ended||phase)return
   if(grade===3)return imitate(k,u)
   const t=sound.time()-calibration*.001
   const got=hit(race,t,k)
   if(got.ignore)return
   const a=q('.mu-direction')
   if(got.stray){
    sound.strike(0,k,.31)
    stage.tone(k,'#ff916c',u,false,got.early?'再等等':'换弦')
    a.textContent=got.early?'等光点碰到金线':'听 '+getName(got.aim)+'，点对应的弦'
    return
   }
   sound.strike(0,got.key,1.04)
   stage.tone(got.key,got.quality===1?'#ffed97':'#bbf9ef',stage.w<520?.219:.198,true,pulse(got))
   a.textContent=race.combo>=10?'十指连珠 · '+race.combo+' 连':headline
   q('.mu-chain').textContent=race.combo
   return
  }
  const note=sound.strike(activeVoice(),k,amount,legato?23:0,sustain)
  stage.tone(k,editing()?accents[voice]:activeVoice()===0?accent:accents[activeVoice()],u)
  if(mode==='solo'&&activeSet()===0&&!lesson){
   if(!p.strings)p.strings=0
   const before=p.strings
   p.strings|=1<<k
   if(p.strings!==before){
    if(p.strings===127)discover('scale','七弦初鸣','由宫音至高商，你听全了七根弦的声音。')
    store()
   }
  }
  return note
 }
 function handleInput(k,u,gesture,fromKeyboard=false){
  if(k<0||k>6||phase)return
  if(!editing()){
   if(mode==='solo'&&activeSet()===4)k=drumKey(k)
   if(gesture.last===k){
    if(mode==='solo')sound.bend(gesture.note,u-gesture.origin)
    return
   }
   sound.lift(gesture.note)
   const slide=gesture.last>=0,sustain=mode==='solo'&&(!fromKeyboard||activeSet()===1)
   gesture.note=trigger(k,slide?.76:1,u,slide,sustain);gesture.origin=u;gesture.last=k
   if(mode==='solo'){
    if(lesson){respondLesson(k);return}
    gesture.roll=performance.now()+387
    if(!soloHas){soloHas=true;soloCaption()}
    capture.push({k,voice:activeVoice(),t:performance.now()*.001,slide,backing:sound.kind==='accompany'})
    if(capture.length>64)capture.shift()
    if(capture.length===4)soloCaption()
   }
   if(mode==='solo'&&!fromKeyboard&&!activeSet()){
    gesture.swept|=1<<k
    if(gesture.swept===127&&stage.summon()){
     sound.ring('whale')
     ctx.discover('music-whale','弦上星鲸','手指滑过七弦，湖心浮起一尾星光。')
    }
   }
   return
  }
  const g=grid(stage,page,cols)
  let at=g.pick(u)
  if(fromKeyboard)at=cursor>=0?cursor:pen>=location()&&pen<location()+cols?pen:location()
  if(at<0||at>=draft.notes.length){
   if(gesture.last!==k)trigger(k,.75,u)
   gesture.last=k
   return
  }
  pen=at
  const code=at*7+k
  if(gesture.slots.has(code))return
  gesture.slots.add(code)
  const mask=maskFor(voice,k)
  if(gesture.on===null){
   gesture.on=!(draft.notes[at]&mask)
   snapshot()
  }
  if(gesture.on){
   draft.notes[at]|=mask
   trigger(k,.83,g.fraction(at%cols))
  }else draft.notes[at]&=~mask
  if(flash.querySelector('.mu-split'))disappear()
  partCounts();store()
 }
 function snapshot(){
  const h=history()
  h.push(copy(draft))
  if(h.length>64)h.shift()
 }
 function undo(){
  const last=history().pop()
  if(!last)return brief('还没有能撤销的音。')
  if(draft.duet){
   const m=127<<(voice*7)
   draft.notes=draft.notes.map((v,j)=>(v&~m)|((last.notes[j]||0)&m))
  }else Object.assign(draft,last)
  clearTransport();page=Math.min(page,pages()-1);store();layout()
 }
 function setDraft(next){
  if(next.duet){
   voice=next.duetVoice||0;p.duetDraft=next;hist[1]=[];hist[2]=[]
  }else{p.draft=next;voice=0;hist[0]=[]}
  p.duetActive=next.duet
  draft=next;page=0;clearTransport();store();edit()
 }
 function partner(enable){
  clearTransport();pop();p.duetActive=enable
  draft=enable?p.duetDraft:p.draft
  voice=enable?draft.duetVoice||0:0
  page=0;pen=-1;layout();store()
  brief(enable?'每人横着写满 2 格。左右键换格，写好点「交棒」。':'独奏草稿已经回来。',4200)
 }
 function swap(){
  voice^=1;draft.duetVoice=voice
  store();layout()
  brief(voice?'轮到乙，用箫回应筝声。':'轮到甲，用筝接住箫声。')
 }
 function kit(){
  const control=(id,name,selected=false)=>button(id,name,'',selected?'mu-active':'')
  let balance=tempos.map((n,j)=>control('tempo-'+n,n,draft.beat===n)).join('')
  const selectedVoice=voices[voice]
  const transformations=control('modify-reverse','倒序')+control('modify-delay','移半拍')+control('modify-clear','清本页')
  const length=field('小节','加长乐谱',control('grow-empty','添十六格')+control('grow-double','复制末段'))
  const moods=field('节奏','鼓点',control('drum-0','无鼓')+control('drum-8','首拍')+control('drum-4','两拍')+control('drum-2','每拍'))
  panel('kit','节拍与变奏',field('速度','速度 · 每分钟拍数',balance)+
   field('变奏','改变本页'+(draft.duet?'的'+selectedVoice+'声部':''),transformations)+
   (draft.duet?task('合写时，撤销与变奏只改变你负责的声部。'):length+moods)+
   row(button('clearAll','新谱','plus'),button('duet',draft.duet?'独奏草稿':'两人合写','user'),button('close','完成','check','mu-bronze')))
 }
 function apply(k,arg){
  if(k==='grow'&&draft.notes.length>=64)return brief('一首曲谱最多 64 格。')
  clearTransport()
  snapshot()
  if(k==='modify')draft.notes=modify(draft.notes,cols,page,voice,draft.duet,arg)
  if(k==='tempo')draft.beat=Number(arg)
  if(k==='grow'){
   page=pages()
   draft.notes.push(...(arg==='empty'?Array(16).fill(0):draft.notes.slice(-16)))
  }
  if(k==='drum'){
   const m=Number(arg)
   draft.notes=draft.notes.map((n,i)=>(n&~((1<<21)|(m?0:drumBoth)))|(m&&i%m===0?1<<21:0))
  }
  store();updateBar();pop()
  if(k==='tempo')kit()
 }
 async function download(id){
  if(fileBusy)return
  fileBusy=true
  const song=p.saved[id],el=q('[data-muse="wave-'+id+'"]')
  if(el){el.disabled=true;el.setAttribute('aria-busy','true');el.textContent='…'}
  try{
   const data=await record(song)
   if(dead)return
   const url=URL.createObjectURL(data)
   const a=document.createElement('a')
   a.href=url;a.download=song.name+'.wav';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),15000)
   brief('已生成双声道 WAV')
  }catch(e){brief('当前浏览器无法导出音频，乐谱还在这里。')}
  finally{
   if(el){el.disabled=false;el.removeAttribute('aria-busy');el.innerHTML=icon('save')}
   fileBusy=false
  }
 }
 function shelfUI(){
  clearTransport();layout()
  const list=p.saved.map((song,i)=>`<div class="mu-saved"><button data-muse="open-${i}"><span>${safe(song.name)}</span><small>${song.duet?'两人合写 · ':''}${song.beat} 拍/分 · ${song.notes.length} 格</small></button>
    ${button('wave-'+i,'','save','','下载'+song.name+'的 WAV')}${button('remove-'+i,'','trash','','移除'+song.name)}</div>`).join('')
  const intro=p.saved.length?'选一首重新编配，或点下载图标保存双声道 WAV。':'还没有收藏。去谱曲写一段旋律，也可以两个人轮流作答。'
  panel('shelf','我的藏曲',task(intro)+list+row(button('edit','去谱曲','pen','mu-bronze')))
 }
 function confirmPrompt(id,message,yes,action){
  panel(id,'先留好草稿',task(message)+row(button('cancel','返回'),button(action,yes,'check','mu-bronze')))
 }
 function saveUI(){
  clearTransport();layout()
  const notes=draft.notes
  if(draft.duet&&!duetPlayed(notes)){
   const choices=[0,1].filter(v=>unstack(notes,v))
   const line='甲 '+countVoice(notes,0)+' 格，乙 '+countVoice(notes,1)+' 格。'
   brief(line+(choices.length?'每人至少 2 格。可把叠在一起的音依次排开。':'每人至少 2 格，横着写或用左右键换格。'),choices.length?14000:5400)
   if(choices.length)flash.insertAdjacentHTML('beforeend','<div class="mu-split">'+choices.map(v=>button('spread-'+v,'拆开'+(v?'乙':'甲')+'的和音','', 'mu-bronze')).join('')+'</div>')
   return
  }
  if(!notes.some(Boolean))return brief('写一段旋律，再收进曲册吧。')
  if(p.saved.length>=24){shelfUI();return brief('曲册有 24 首了。移走一首再继续收藏。')}
  panel('store','给曲子起个名字',`<form><input name="name" maxlength="22" autocomplete="off" aria-label="乐曲名" placeholder="${draft.duet?'筝箫问答':'潮上流音'} · ${p.saved.length+1}">${task('收藏后，可以在海上或灯会聆听。')}<button class="mu-bronze" type="submit">收进曲册</button></form>`)
  q('form').onsubmit=e=>{
   e.preventDefault()
   const el=q('input'),name=el.value.trim()||el.placeholder
   const first=!p.scribed
   p.scribed=true
   p.saved.unshift({...copy(draft),name,color:accent})
   pop();const durable=store({inline:true})!==false
   if(durable)sound.ring('save')
   if(notes.filter(Boolean).length>=4)ctx.discover('music-writer','自作清歌','你的作品「'+name+'」收进了曲册，可以带去鲸海灯会。')
   if(draft.duet)discover('duo','弦管和鸣','你和同伴轮流写下了第一段筝箫合奏。')
   else if([0,1,2].every(v=>countVoice(draft.notes,v)))discover('trio','金石丝竹','筝箫与编钟，在同一首作品里合唱。')
   else if(draft.notes.every((v,i)=>v===draft.notes[draft.notes.length-i-1]))discover('palindrome','回文曲','曲子倒过来听，依旧是原来那一句。')
   else if(durable)brief('「'+name+'」已经收进曲册。')
   if(!durable)brief('这首曲子只留在本页。离开前请在设置里导出行囊。',7500)
   else if(first)brief('已收藏。回听潮阁选「筝」，点叶子换上「游鳞」。',3600)
  }
  q('input').focus()
 }
 function closeModal(){
  if(phase==='open'&&selection===-2){solo();return}
  if(phase==='result')return solo()
  if(phase==='pause')return resume()
  if(phase==='remove'||phase==='open')return shelfUI()
  pop();if(sound.paused)sound.resume()
 }
 function back(){
  if(phase)return closeModal()
  if(lesson)return solo()
  if(mode==='solo')ctx.exit()
  else if(mode==='trial'&&!ended)pause()
  else solo()
 }
 function action(id){
  const [key,arg]=id.split('-'),n=Number(arg)
  if(!['audio','back'].includes(id))sound.enable()
  switch(key){
   case 'back':ctx.exit();break
   case 'main':solo();break
   case 'edit':edit();break
   case 'close':case 'cancel':closeModal();break
   case 'select':choose();break
   case 'help':if(sound.kind)sound.pause();help();break
   case 'earlier':case 'later':
    calibration=clamp(calibration+(key==='earlier'?-20:20),-120,300)
    q('.mu-lag').textContent=calibration+' 毫秒';p.lag=calibration;store();break
   case 'audio':ctx.toggleMute();if(!ctx.muted){sound.enable();sound.strike(0,5,.46)}headerMarkup();break
   case 'study':study();break
   case 'guided':startLesson(false);break
   case 'listening':startLesson(true);break
   case 'retire':solo();break
   case 'again':demoLesson();break
   case 'following':solo();action('part-'+((p.soloVoice+1)%5));study();break
   case 'part':
    release()
    if(editing())voice=n
    else{p.soloVoice=n;soloHas=false;store()}
    layout()
    if(mode==='solo'){sound.strike(n,activeSet()===4?3:2,.8)}
    else trigger(2,.8)
    break
   case 'backing':
    if(sound.kind==='accompany')clearTransport()
    else sound.start('accompany')
    layout();break
   case 'models':modelPanel();break
   case 'coat':
    if(unlocked()[n]){
     stage.finish(p.model=n);pop();store();headerMarkup();sound.ring('save')
    }
    break
   case 'shelf':shelfUI();break
   case 'capture':even=false;capturePanel();break
   case 'living':case 'spaced':even=key==='spaced';capturePanel();break
   case 'take':setDraft(transcribe(capture,even));brief('旋律已写入弦谱。点合奏试听。');break
   case 'speed':slow=!slow;if(peek>=0)clearTransport();choose(true);break
   case 'grade':grade=n;if(peek>=0)clearTransport();choose(true);break
   case 'demo':audition(n);break
   case 'try':begin(n);break
   case 'next':begin((sheetIndex+1)%shelf.length);break
   case 'listen':choose();audition(sheetIndex);break
   case 'redo':begin();break
   case 'rest':pause();break
   case 'resume':resume();break
   case 'left':case 'right':
    page=(page+pages()+(key==='left'?-1:1))%pages()
    pen=location()
    if(sound.kind==='song')sound.start('song',{song:draft,at:location()})
    updateBar();break
   case 'loop':gift();break
   case 'undo':undo();break
   case 'duet':partner(!draft.duet);break
   case 'spread':{
    if(!editing()||!draft.duet)break
    const result=unstack(draft.notes,n)
    if(!result)break
    clearTransport();voice=draft.duetVoice=n;snapshot()
    draft.notes=result.notes;pen=result.at;page=Math.floor(pen/cols)
    store();layout()
    if(duetPlayed(draft.notes))brief('音已依次排开。可以合奏试听、撤销或收藏。',4500)
    else saveUI()
    break
   }
   case 'swap':swap();break
   case 'wave':download(n);break
   case 'repeat':if(race&&grade===3&&!ended)hear(true);break
   case 'transcribe':
    selection=-2
    if(p.draft.notes.some(Boolean))confirmPrompt('open','摘下本曲最多八小节，替换独奏草稿。原有收藏不变。','摘谱改编','load')
    else{setDraft(idea(selected()));brief('曲谱已经放到筝声部，可以自由改写。')}
    break
   case 'open':
    selection=n
    if((p.saved[n].duet?p.duetDraft:p.draft).notes.some(Boolean))confirmPrompt('open','打开会替换同类草稿。若有没收藏的句子，可以先回去收藏。','打开乐谱','load')
    else setDraft(copy(p.saved[n]))
    break
   case 'load':setDraft(selection===-2?idea(selected()):copy(p.saved[selection]));break
   case 'remove':
    selection=n
    panel('remove','移除乐曲',task('从曲册中移除「'+safe(p.saved[n].name)+'」？')+row(button('cancel','取消'),button('delete','确认移除','trash','mu-bronze')))
    break
   case 'delete':{
    const [song]=p.saved.splice(selection,1)
    const ok=store({inline:true})!==false
    if(!ok&&song)p.saved.splice(selection,0,song)
    shelfUI()
    if(!ok)brief('本机未能移除，原曲仍在。请先导出行囊。',5500)
    break
   }
   case 'clearAll':confirmPrompt('clear','新建会替换当前草稿。可以先把作品收藏起来。','新建一首','blank');break
   case 'blank':setDraft({...blank(),duet:draft.duet});break
   case 'kit':clearTransport();layout();kit();break
   case 'modify':case 'tempo':case 'grow':case 'drum':apply(key,arg);break
   case 'store':saveUI();break
  }
 }
 // Touch browsers may retarget the final click to a modal displayed by the
 // same pointerdown. Only taps that began on the interface can activate it.
 let playingSurface=false
 listen(root,'pointerdown',e=>{playingSurface=e.target===stage.overlay})
 listen(root,'click',e=>{
  if(playingSurface&&e.detail)return
  const b=e.target.closest('[data-muse]')
  if(b){b.blur();action(b.dataset.muse)}
  else if(e.target===layer)closeModal()
 })
 const nextGesture=()=>({last:-1,on:null,slots:new Set(),scenery:false,swept:0})
 function pointer(e){
  if(phase||dead)return
  const rect=stage.overlay.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
  const {k,u}=stage.project(x,y)
  if(e.type==='pointerdown'){
   if(e.button!==0)return
   e.preventDefault();sound.enable()
   stage.overlay.setPointerCapture(e.pointerId)
   const gesture=nextGesture()
   gesture.scenery=k<0&&mode==='solo'
   held.set(e.pointerId,gesture)
  }
  const gesture=held.get(e.pointerId)
  if(!gesture){stage.hover(mode==='trial'?-1:k);return}
  if(gesture.scenery)stage.look(clamp((x/stage.w-.5)*2,-1,1),clamp((y/stage.h-.25)*5,-1,1))
  else if(k!==-1){
   if(mode==='solo'&&gesture.last>=0&&Math.abs(k-gesture.last)>1&&(activeSet()===0||activeSet()===3&&k<4&&gesture.last<4)){
    const d=k>gesture.last?1:-1
    for(let i=gesture.last+d;i!==k;i+=d)handleInput(i,u,gesture)
   }
   if(mode!=='trial'||e.type==='pointerdown')handleInput(k,u,gesture)
  }else if(mode==='trial'&&grade===0&&e.type==='pointerdown')trigger(2)
 }
 for(let type of ['pointerdown','pointermove'])listen(stage.overlay,type,pointer)
 for(let type of ['pointerup','pointercancel','lostpointercapture'])listen(stage.overlay,type,e=>{
  sound.lift(held.get(e.pointerId)?.note);held.delete(e.pointerId);stage.look(0,0)
 })
 listen(stage.overlay,'pointerleave',()=>stage.hover(-1))
 listen(window,'keyup',e=>{
  keysDown.delete(e.code)
  const g=held.get(e.code)
  if(g){sound.lift(g.note);held.delete(e.code)}
 })
 listen(window,'keydown',e=>{
  if(dead)return
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!e.repeat)back();return}
  if(phase){
   if(e.key==='Tab'){
    const list=Array.from(layer.querySelectorAll('button:not(:disabled),input')).filter(el=>el.getClientRects().length)
    if(list.length){e.preventDefault();let i=list.indexOf(document.activeElement);list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus()}
   }
   return
  }
  if(isText(e)||e.metaKey||e.ctrlKey||e.altKey||e.repeat||keysDown.has(e.code))return
  if(mode==='solo'&&!lesson&&/^[1-5]$/.test(e.key)){e.preventDefault();action('part-'+(+e.key-1));return}
  if(editing()&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
   e.preventDefault()
   if(sound.kind==='song'){pen=cursor;clearTransport();layout()}
   const len=draft.notes.length,inc=e.key==='ArrowLeft'?-1:1
   pen=pen<location()||pen>=location()+cols?location():(pen+inc+len)%len
   page=Math.floor(pen/cols)
   updateBar()
   return
  }
  const k=e.code.startsWith('Key')?keys.indexOf(e.code.slice(3)):-1
  if(k>=0){
   e.preventDefault();keysDown.add(e.code)
   const g=nextGesture();held.set(e.code,g);handleInput(k,.53,g,true)
  }else if(e.key===' '&&e.target.tagName!=='BUTTON'){
   e.preventDefault()
   if(mode==='trial'&&grade===0)trigger(2)
   else if(mode==='trial')pause()
   else if(editing())gift()
   else if(lesson)demoLesson()
   else action('backing')
  }
 })
 function hide(){
  release();stage.look(0,0)
  if(lesson?.play){lesson.play=false;layout()}
  if(mode==='trial'&&!phase&&!ended)pause()
  else if(sound.kind&&!sound.paused){sound.pause();pausedByHide=true}
 }
 function reveal(){
  if(pausedByHide&&!phase&&mode!=='trial'){sound.resume();pausedByHide=false}
  prev=performance.now()
 }
 listen(document,'visibilitychange',()=>document.hidden?hide():reveal())
 listen(window,'blur',hide);listen(window,'focus',reveal)
 const ro=new ResizeObserver(()=>{size()});ro.observe(root)
 function frame(t){
  if(dead)return
  const dt=clamp((t-prev)*.001,0,.05);prev=t
  if(!phase||phase==='select'){
   if(mode==='solo'&&!phase){
    if(lesson)tickLesson(t)
    else if(activeSet()===3)for(const g of held.values())if(g.last>=0&&g.roll<=t){
     g.roll=t+104
     sound.strike(3,g.last,.51);stage.tone(g.last,accents[3],g.origin,false)
    }
   }
   stage.render(dt)
   if(mode==='trial'&&!phase&&race&&!ended&&grade===3)echoFrame()
   else if(mode==='trial'&&!phase&&race&&!ended){
    const sec=sound.time()-calibration*.001
    const missed=pass(race,sec)
    if(missed){
     q('.mu-chain').textContent='0'
     q('.mu-direction').textContent='下一音，跟着金线再来'
    }
    drawScore(stage,race,sec,accent)
    q('.mu-meter-bar i').style.transform='scaleX('+clamp(sec/race.sheet.duration)+')'
    const l=String(race.pos)+' / '+race.sheet.notes.length
    if(q('.mu-count').textContent!==l)q('.mu-count').textContent=l
    if(sec>=race.sheet.duration)finish()
   }else if(editing()&&!phase){
    if(sound.kind==='song'){
     cursor=Math.floor(sound.progress)%draft.notes.length
     if(cursor!==prevCursor&&cursor>=0){
      if(page!==Math.floor(cursor/cols)){page=Math.floor(cursor/cols);updateBar()}
      const bits=draft.notes[cursor],g=grid(stage,page,cols)
      for(let k=0;k<7;k++)if(bits&((1<<k)|(1<<(k+7))|(1<<(k+14))|(1<<(k+22))))stage.tone(k,'#ffeca8',g.fraction(cursor%cols),false)
      prevCursor=cursor
     }
    }
    drawEditor(stage,draft,page,cols,voice,cursor,sound.progress,pen)
   }else if(phase==='select'&&peek>=0){
    const track=scoreFor(shelf[peek],grade===3?0:grade,slow)
    if(sound.progress>=track.phrase.length){clearTransport();choose(true)}
   }
  }
  raf=requestAnimationFrame(frame)
 }
 layout();prev=performance.now();frame(prev)
 return ()=>{
  dead=true;cancelAnimationFrame(raf);actions.abort();ro.disconnect();clearTimeout(flashed)
  sound.clear();stage.dispose();root.remove()
 }
}
