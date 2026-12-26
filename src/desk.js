import {inspectGuest} from './cast-stage.js'
import {castThumb} from './cast-images.js'
import {createReader,cursorOf} from './desk-reader.js'
import {createWorld} from './desk-world.js'
import {pineRoom} from './pine-room.js'
import {basePaper,inks,colors,D} from './desk-paper.js'
import {studio} from './desk-gallery.js'
import {pointLimit,sheets} from './desk-works.js'
import {session,store,undo,canUndo,yourMove,theirMove,advice,finish,levelAt,raise,look,trail,titles,chapters,opponent,replay,leaveReplay,branch,towerLoad,locationName} from './desk-session.js'
import {pieces,linked,verses} from './desk-ink.js'
import {readingRoom} from './reading-room.js'
import {range,clamp} from './desk-rules.js'

const seals={li:'礼',shu:'书',math:'数'}
const stars=n=>'<span class="d-stars" aria-label="'+n+' 星">'+'✦'.repeat(n)+'<i>'+'✦'.repeat(3-n)+'</i></span>'
const indexText=i=>String(i+1).padStart(2,'0')
const pad=n=>['零','一','二','三','四','五','六','七','八','九'][n]
const widths=[10,24,47,78]
const brushNames=['松烟','朱砂','石绿','花青','赭石']
const families=['细锋','小楷','行笔','阔笔']
const sideNames=['左','上','右','下']

export function mount(id,host,ctx){
 const pane=document.createElement('section')
 pane.className='d-academy d-'+id
 host.append(pane)
 const p=ctx.progress
 const $=q=>pane.querySelector(q)
 const icon=ctx.icon
 const control=(action,label,glyph='',kind='',desc='',extra='')=>
  `<button type="button" data-d="${action}" class="d-btn ${kind}" ${desc?'title="'+desc+'" aria-label="'+desc+'"':''} ${extra}>${glyph?icon(glyph):''}${label}</button>`
 const round=(a,g,t,k='')=>control(a,'',g,'d-round '+k,t)
 pane.innerHTML=`
 <div class="d-edge"></div>
 <header class="d-top"><div class="d-group">${round('exit','back','返回书院')}<button type="button" class="d-heading" data-d="choose" aria-label="选关与模式"><b>${seals[id]}</b><span>${titles[id]}</span><i></i></button></div>
  <div class="d-stage"></div>
  <div class="d-group d-tools">${round('view','eye','切换俯视')}${round('sound',ctx.muted?'mute':'sound',ctx.muted?'开启声音':'关闭声音')}${round('help','help','玩法说明')}</div></header>
 <aside class="d-record"></aside>
 <footer class="d-foot">
 <div class="d-tip" aria-live="polite"></div>
 <nav class="d-nav"></nav>
 </footer>
 <div class="d-overlay" hidden></div>`
 const top=$('.d-top'),foot=$('.d-foot'),modal=$('.d-overlay'),record=$('.d-record')
 let mode='',s,dead=false,lastButton=null,world=null,reader=null,mouse=null,opposing=0,alertClock=0,artTick=0,reportClock=0,pending=false,savedNav='',writing=false
 let origin=0,strokeBudget=0
 const atelier=studio(ctx,{get:()=>s,query:$,control,show,hide,say,sync})
 const pine=id==='li'?pineRoom(ctx,{get:()=>s,query:$,control,round,init,header,show,hide,say,sync,stars,modal:()=>mode,announce:(i,text)=>reader.say(s,i,text)}):null
 function saveDesk(){if(s.pine)pine.remember(s,ctx);else store(s,ctx)}
 const signal=new AbortController()
 const on=(el,key,cb)=>el.addEventListener(key,cb,{signal:signal.signal})
 function available(){
  const rect=pane.getBoundingClientRect()
  if(getComputedStyle(foot).flexDirection==='row'){
   const left=$('.d-tip').getBoundingClientRect().right,rail=$('.d-nav').getBoundingClientRect().left
   return {width:rect.width,height:rect.height,top:8,bottom:rect.height-8,boxWidth:Math.max(60,rail-left-14)}
  }
  const narrow=rect.width<665
  const highMobile=rect.height>rect.width
  const t=top.getBoundingClientRect().bottom-rect.top
  let b=foot.getBoundingClientRect().top-rect.top
  // Connecting a character can wrap the progress message onto a second
  // line. Reserve this space before the player starts a long path.
  if((id==='shu'||s?.pine)&&s&&!s.art&&narrow&&highMobile){
   const tip=$('.d-tip'),style=getComputedStyle(tip)
   const two=2*parseFloat(style.lineHeight)+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)
   b-=Math.max(0,two-tip.getBoundingClientRect().height)
  }
  return {width:Math.max(10,rect.width),height:Math.max(10,rect.height),top:t+(highMobile?12:6),bottom:Math.max(t+70,b-(narrow?3:6))}
 }
 function init(key,reset=false,review=false){
  pending=false;clearTimeout(opposing);opposing=0;clearTimeout(reportClock);cancelAnimationFrame(artTick);artTick=0;writing=false
  hide();mouse=null;savedNav=''
  if(s&&!reset)saveDesk()
  if(reset)delete p.drafts[key]
  s=pine?.start(key,reset,review)??session(id,ctx,key)
  if(Number.isInteger(key))p.recent=key
  s.paper??=basePaper(id,s.q.n)
  ctx.save()
  header();info();nav()
  if(!world){
   world=createWorld(pane,id,{space:available,lost:()=>ctx.toast('画面正在恢复，进度已经保留。')})
   world.canvas.setAttribute('tabindex','0')
   reader=createReader(world.canvas)
   gestures()
  }else world.normal()
  reader.start(s,titles[id])
  world.fit();world.redraw(s)
  if(!s.art)world.canvas.focus({preventScroll:true})
  if(s.pine)pine.wake()
  else if(id==='li'&&s.analysis.turn===2&&!s.q.duo)deferOpponent()
 }
 function header(){
  if(s.pine)return pine.headings(record)
  const {q,key}=s
  const tally=Object.keys(p.stars).filter(k=>/^\d+$/.test(k)&&p.stars[k]).length
  const stage=Number.isInteger(key)?chapters[id][q.tier]+' · '+indexText(key):s.art?'自在挥毫':key==='today'?'今日一题':q.duo?'同席双人':opponent[q.rank]
  const label=Number.isInteger(key)?indexText(key):key==='today'?'日':s.art?'墨':q.duo?'双':'弈'
  $('.d-stage').innerHTML=control('choose',stage+'<em>⌄</em>','','d-stage-btn','打开关卡')
  $('.d-heading i').textContent=label+'⌄'
  record.innerHTML=`<span>${icon('medal')} ${tally} / 40</span>${p.stars[key]?stars(p.stars[key]):''}`
 }
 function message(){
  if(s.pine)return pine.prompt(s)
  if(s.timeline){
   const n=s.moves.length-s.q.moves.length,total=s.timeline.length-s.q.moves.length
   const info=n===total?(s.analysis.win?'这一手连出胜线。':'棋盘已满。'):(s.analysis.turn===1?'白玉':'墨玉')+'可选 '+s.analysis.legal.length+' 个位置。'
   return '复盘 '+n+' / '+total+'　'+info
  }
  if(s.view>=0){
   const q=s.q,clue=q.clues[s.view],have=s.visible.filter(Boolean).length
   return '从'+sideNames[Math.floor(s.view/q.n)]+'侧看见 '+have+' 座，目标 '+clue+'。'+(s.axis.some(i=>!s.values[i])?'仍有空位。':have===clue?'亮色的塔正好露头。':'近处高塔会遮住后方。')
  }
  if(s.over)return s.report?.desc||'本局结束。'
  if(s.comment)return s.comment
  const {q,analysis:a}=s
  if(a?.done)return '已完成'
  if(s.art){
   const saved=!writing&&atelier.draftHint()
   if(saved)return saved
   return s.copy?'临「'+s.copy+'」 · '+sheets[s.grid]+' · 写完可以收进墨册。':s.strokes.length?(ctx.hangArt?'到「墨册」收藏这幅画，还可以把它做成纸鸢。':'打开「墨册」给作品取名，也能存图带走。'):'拖动写画。慢行笔重，快行笔轻。「纸与帖」可以换格。'
  }
  if(id==='li'){
   if(opposing)return '墨玉正在应手。'
   if(s.threats)return '橙圈是墨玉的胜位。可以悔棋，回到上一手。'
   const turn=a.turn===1?'白玉':'墨玉'
   if(q.duo)return turn+'落子 · 只能接在青点，先连'+pad(q.k)+'子获胜。'
   if(s.key===0&&!s.count)return '你执白玉，点一个青点。横、竖或斜连三子即胜。'
   const short=q.target?' · 试在'+q.target+'手内取胜':''
   if(!s.moves.length)return '你执白玉先行。先在横、竖或斜线连成 '+q.k+' 子获胜。'
   if(q.target)return '白玉走青点，连'+pad(q.k)+'子取胜'+short+'　已落 '+s.count+' 手'
   return '点青点回应墨玉，先连'+pad(q.k)+'子取胜。'
  }
  if(id==='shu'){
   const i=s.active
   if(a.sum===q.words.length&&a.left>0)return '还剩 '+a.left+' 格空白。点偏旁重画，试着绕条远路。'
   if(i<0){
    const j=s.paths.findIndex((path,t)=>!linked(q,path,t)),word=q.words[j]
    return (a.sum?a.sum+' / '+q.words.length+'　':'')+'连「'+pieces[word].join('」和「')+'」成「'+word+'」。横竖走，铺满纸。'
   }
   return '连成「'+q.words[i]+'」 · 点相邻格或拖过空格，不可交叉。'
  }
  if(s.focus>=0&&q.start[s.focus])return '这是一座固定的金塔。用方向键移到空格或青塔。'
  if(s.noting)return s.values[s.active]?'试数时请先选空位，再记下可能的塔高。':'点数字记下猜想，再点可擦。点「试数」回到造塔。'
  if(s.hint>=0&&s.hint===s.active)return '已选中'+locationName(s.q.n,s.hint)+'。选一个数字，给金框里的塔定高度。'
  if(a.conflicts.size)return '橙色塔在同行或同列里重复了。点它改高度。'
  if(a.mistakes.length)return '橙色边数还没对上。点边数，看看哪座塔挡住了视线。'
  if(s.key===0&&!s.count)return '每行每列各有 1、2、3。给金框里的空位选一个数。'
  return '每行每列都用 1 至 '+q.n+' 各一次。点边数，查看能露头的塔。'
 }
 function info(){const t=message();if($('.d-tip').textContent!==t)$('.d-tip').textContent=t}
 function say(text,ms=2500){
  clearTimeout(alertClock)
  s.comment=text;info()
  alertClock=setTimeout(()=>{if(!dead&&s.comment===text){s.comment='';info()}},ms)
 }
 function nav(){
  let html=''
  const unavailable=(s.pine?!s.moves.length:!canUndo(s))?'disabled':''
  const again=round('reset','reset','重开本局')
  const previous=control('undo','','undo','d-round',id==='li'?'悔棋':'撤回',''+unavailable)
  const advice=control('hint',s.guide?'收线':'提示','spark')
  if(s.pine)html=pine.nav()
  else if(s.timeline){
   const first=s.moves.length===s.q.moves.length,last=s.moves.length===s.timeline.length
   html=control('prevMove','','back','d-round','上一手',first?'disabled':'')+control('nextMove','','arrow','d-round','下一手',last?'disabled':'')+control('branch','从这重走','','d-gold','',last||(!s.q.duo&&s.analysis.turn===2)?'disabled':'')+control('terminal','终局')
  }else if(s.view>=0){
   const v=s.axis.map((i,k)=>`<b class="${s.visible[k]?'seen':''}">${s.values[i]||'·'}</b>`).join('')
   html=`<div class="d-row d-scale">${icon('eye')}${v}</div>${control('bird','回到棋盘','back','d-gold')}`
  }else if(s.over){
   const next=Number.isInteger(s.key)&&s.key<39?control('next','下一题','arrow','d-gold'):control('choose','换一局','book','d-gold')
   html=(id==='li'?control('replay','复盘','eye')+control('pine','六弈','wood'):control('report','战报','medal'))+control('retry','再来','reset')+next
  }else if(s.art){
   const pal=inks.map((color,j)=>control('pigment-'+j,`<i style="--tint:${color}"></i>`,'','d-swatch'+(j===s.ink?' chosen':''),brushNames[j])).join('')
   html=`<div class="d-row d-pal">${pal}${control('thickness',families[widths.indexOf(s.width)],'pen')}${control('sign','钤印','','d-seal '+(s.signed?'chosen':''))}</div><div class="d-row d-draw">${previous}${control('redo','','redo','d-round','重做',s.reversed.length?'':'disabled')}${round('clear','trash','清空画纸')}${control('copy','纸与帖','book')}${control('gallery','墨册','medal','d-gold')}${control('export','存图','camera')}</div>`
  }else if(id==='li'){
   html=previous+again+(!s.q.duo?advice:'')+control('pine','六弈','wood','d-gold','松下六弈，换棋法')+control('matches','对弈','user')+control('choose','选关','book')
  }else if(id==='shu'){
   const labels=Array.from(s.q.words).map((w,j)=>{
    const ok=linked(s.q,s.paths[j],j)
    return control('goal-'+j,`<strong style="--tint:${colors[j]}">${w}</strong>${ok?icon('check'):''}`,'','d-word '+(ok?'complete':'')+(j===s.active?' chosen':''),'找「'+w+'」的偏旁')
   }).join('')
   html=`<div class="d-row d-strip">${labels}</div><div class="d-row d-shu-tools">${previous}${again}${advice}${control('literacy','识字','','d-gold')}${control('paint','写画','pen')}${round('choose','book','选关')}</div>`
  }else{
   const cells=range(s.q.n).map(i=>control('number-'+(i+1),i+1,'','d-number '+(s.values[s.active]===i+1?'chosen':''),'填 '+(i+1)+' 层')).join('')
   html=`<div class="d-row d-strip">${cells}${round('number-0','trash','清掉本格')}</div><div class="d-row">${previous}${again}${control('notes','试数','pen',s.noting?'d-gold':'','试数')}${advice}${round('choose','book','选关')}</div>`
  }
  const node=$('.d-nav')
  if(savedNav!==html){savedNav=html;node.innerHTML=html}
 }
 function show(kind,title,html){
  atelier.cancel()
  if(!mode)lastButton=document.activeElement
  mode=kind;mouse=null;modal.hidden=false;world.freeze?.(true)
  modal.innerHTML=`<section role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1" class="d-shell d-${kind}"><header><h3>${title}</h3>${round('close','close','收起')}</header><div class="d-page">${html}</div></section>`
  reader.lock(true);top.inert=foot.inert=true;modal.firstElementChild.focus({preventScroll:true})
 }
 function hide(){
  if(!mode)return
  atelier.cancel();mode='';modal.replaceChildren();modal.hidden=true
  reader.lock(false);top.inert=foot.inert=false
  if(lastButton&&pane.contains(lastButton))lastButton.focus({preventScroll:true})
  world.freeze?.(false)
  if(s?.art)info()
  if(s?.pine)pine.wake()
  if(pending){pending=false;deferOpponent()}
 }
 function levels(){
  function load(k){
   const {total,left}=towerLoad(k,ctx)
   const label=!left?'待校对':(left===total?'填':'余')+left+'格'
   return {label,details:'，共填 '+total+' 格'+(left===total?'':left?'，余 '+left+' 格':'，已满，待校对')}
  }
  const pages=chapters[id].map((name,tier)=>{
   let levels=range(8).map(j=>{
    let k=tier*8+j
    const starsN=p.stars[k]||0
    const work=id==='math'?load(k):null
    const quantity=work?'<small class="d-vacant">'+work.label+'</small>':''
    return control('stage-'+k,`<strong>${indexText(k)}</strong>${stars(starsN)}${quantity}`,'','d-level'+(s.key===k?' chosen':'')+(starsN?' complete':'')+(p.drafts[k]?' saved':''),'第 '+(k+1)+' 题，'+starsN+' 星'+(work?.details||''))
   }).join('')
   const desc=id==='li'?(tier+1)+' 手胜':id==='math'?[3,3,4,4,5][tier]+' 阶':(tier+2)+' 字'
   return `<div class="d-band"><div class="d-band-name"><b>${name}</b><em>${desc}</em></div>${levels}</div>`
  }).join('')
  const other=id==='li'?control('pine','松下六弈','wood')+control('matches','对弈与双人','user'):id==='shu'?control('literacy','识字与临碑','book')+control('paint','写画','pen')+control('gallery','墨册 '+(p.works?.length||0),'medal')+control('letters','藏帖','book'):control('help','塔影图解','eye')
  const daily=(ctx.seed!==p.day?'今日新题':'今日一题')+(id==='math'?' · '+load('today').label:'')
  show('levels',titles[id]+' · 选题',`<div class="d-options">${control('daily',daily,'sun','d-gold')}${other}</div><div class="d-bands">${pages}</div><footer>所有题目均可自由选择，金点表示局面可续。</footer>`)
 }
 function matches(){
  const rank=Number(p.ai??1),span=Number(p.span??5)
  const pieces=[...opponent,'同席双人']
  const notes=['偶尔留出机会，适合练习接招。','会看见下一手威胁，试着堵住他的路线。','先想几步再落子，当心斜线埋伏。','在同一块屏幕上轮番落子，白玉先行。']
  show('matches','接子连星 · 邀人手谈',`<h4>对手</h4><div class="d-options">${pieces.map((a,k)=>control('rank-'+k,a,'',rank===k?'d-gold':'')).join('')}</div><p>${notes[rank]}</p>${rank<3?'<div class="d-options qyChess">'+control('peer-'+rank,'<img src="'+castThumb(48+rank)+'" alt="">与'+opponent[rank]+'见面　·　环看人物')+'</div>':''}<h4>棋盘</h4><div class="d-options">${[4,5,6].map(v=>control('size-'+v,v+' × '+v+' · '+(v===4?'三':'四')+'连','',span===v?'d-gold':'')).join('')}</div><p>每手须接在上一手的同行或同列。若这一横一竖都满了，便可另择空位。</p><div class="d-options">${control('pine','六弈','wood')}${control('choose','残局','book')}${control('duel','入局','play','d-gold')}</div>`)
 }
 function help(){
  if(s.pine)return pine.help()
  const li=`<h4>点青点，接上对方这一手</h4><p>红星标的是上一步。下一手要回应它，只能放在它的同行或同列，其间可以隔着别的棋子。没有能接的位置时，整盘空位都可选。</p><h4>横、竖、斜，先连 ${s.q.k} 子为胜</h4><p>想想你落到某格后，对方还剩哪些位置可走。残局限定的手数是摘满星的目标，超过仍可以下完。对弈可选三位棋友，或邀请身边的人交替执子。若每个落点都会让对方下一手取胜，提示会建议悔棋。终局也能复盘，回到较早的局面换个走法。</p>`
  const shu=s.art?`<p>拖动笔尖写画，速度越慢墨迹越厚。点笔名切换粗细。在「纸与帖」切换素宣、米字格或四方格，也可以选一个字垫在纸下临写。</p><p>「钤印」能给作品盖章。打开「墨册」给画作取名，翻看、回放笔序或续画。收下两幅后还可以叠看，比较笔迹的变化。当前草稿和作品都跟随行囊。普通存图不带格线和底字，带格练习纸可在墨册里另存。</p>`:`<h4>横竖行笔，不走斜线</h4><p>点纸上的一个偏旁，沿空格拖向与它同色的另一半。也可以一步步点格。点底下的字可找出它的偏旁。</p><h4>墨路不能相交，每格都要经过</h4><p>有时走远路才能铺满纸面。沿原路回退，或重新按住一个偏旁重画。虚线提示只给出一种走法，别的解法也算。</p><p>这里按字形把汉字拆作两部分。有些偏旁合在一起时会稍微改变写法。</p>`
  const math=`<h4>横竖每排都要有 1 至 ${s.q.n}</h4><p>浅黄色的塔已固定。选中空位，再点下方数字造塔。青色塔可以随时更改。同行或同列出现相同高度，塔顶会变成橙色。</p><h4>点边数，观察露头的塔</h4><div class="d-silhouette">${icon('eye')}<i>1</i><i>3</i><i>2</i><em>看见 2 座</em></div><p>从左看，1 和 3 露头，2 被 3 遮住。若边数为 1，最靠近你的一座一定最高。边数亮绿代表这一线已经满足。对于拿不准的空位，点「试数」可以同时记下多个备选，再次点击就能恢复造塔。点「提示」会把金框移到推荐的位置。</p>`
  show('help',s.art?'自在挥毫':titles[id]+' · 玩法',`${id==='li'?li:id==='math'?math:shu}<p class="d-sub">${world.flat?'当前为平面视图。':'拖动案外可转动视角，右上角的眼睛切换俯视。'}${s.art?'':'方向键选格，'+(id==='math'?'数字键造塔，0 清空':id==='shu'?'回车行笔':'回车落子')+'，Z 撤回。读屏时按 R 读本行，C 读本列。'}按 Esc 收起或离开。</p><div class="d-options">${control('choose','选题','book')}${control('close','我来试试','play','d-gold')}</div>`)
 }
 function report(){
  const r=s.report
  if(!r)return
  const xp=r.advance?.xp?'　修习 +'+r.advance.xp:''
  const reward=[r.advance?.award,r.advance?.up?'修习升至 '+r.advance.level+' 级':'',r.extra?'新发现 · '+r.extra:''].filter(Boolean).join('　')
  let line=id==='li'?s.analysis.win?(s.q.duo?(s.analysis.turn===1?'墨玉胜':'白玉胜'):(r.won?'白玉胜':'墨玉胜')):'和棋':id==='math'?'众塔归位':'墨路相连'
  const next=Number.isInteger(s.key)&&s.key<39?control('next','下一题','arrow','d-gold'):control('choose','再选一局','book','d-gold')
  const note=r.stars===3?'这局没有借助提示，一路抵达。':!r.won?'点「复盘」，用箭头找到想改的一手，再点「从这重走」。':id==='li'?'少用提示与悔棋，试试更少手数。':id==='math'?'不借提示、每座塔只造一次，可以摘满星。':'不借提示、少走回头路，可以摘满星。'
  show('report',line,`<div class="d-award">${r.won?stars(r.stars):icon('leaf')}<b>${r.title}${xp}</b><p>${r.desc}</p><small>${note}</small>${reward?'<em>'+reward+'</em>':''}</div><div class="d-options">${control('retry','再来','reset')}${(id==='li'?control('replay','复盘','eye'):id==='math'?control('study','观塔','eye'):control('letters','藏帖','book'))}${next}</div>`)
 }
 function check(){
  if(s.over||!s.analysis.done||!s.count)return
  finish(s,ctx);info();nav();header()
  ctx.sfx(s.report.won?'win':'tap')
  reportClock=setTimeout(()=>{if(!dead&&s.over&&!s.timeline&&s.view<0&&!mode)report()},840)
 }
 function sync(save=true){
  nav();info();world.redraw(s);reader.update(s)
  if(save)saveDesk()
 }
 function deferOpponent(){
  clearTimeout(opposing)
  opposing=setTimeout(()=>{
   opposing=0
   if(dead)return
   if(mode){pending=true;return}
   const reply=theirMove(s);ctx.sfx('hit');sync();reader.say(s,reply,'墨玉应手。');check()
  },ctx.reduced?140:555)
 }
 function cell(i,fresh=true){
  if(mode||s.art||opposing)return
  if(s.pine)return pine.cell(i)
  if(s.view>=0){look(s,-1);sync(false);return}
  if(i<0||s.over&&(id!=='math'||i<s.q.n**2))return
  s.comment='';if(id!=='shu')s.focus=-1
  if(id==='li'){
   if(!yourMove(s,i)){say('只能落在发亮的青点。');return}
   ctx.sfx('hit')
   if(!s.q.duo&&!s.analysis.done)deferOpponent()
   sync();reader.say(s,i);check()
  }else if(id==='math'){
   if(!levelAt(s,i)){say('金塔已固定。点带加号的空位或青色塔。');return}
   ctx.sfx('tap');sync(false);reader.say(s,i)
  }else{
   const a=trail(s,i,fresh)
   if(!a)return
   if(a==='other'||a==='occupied'){say('笔迹不能相交，试着绕开这里。');return}
   if(a==='endpoint'){say('从写着偏旁的格子起笔。');return}
   if(a==='corner'){if(fresh)say('只能横竖走。先点转弯处。');return}
   ctx.sfx(a==='done'?'good':'note',Math.min(12,s.analysis.sum*2+(s.active>=0?s.paths[s.active].length%4:0)))
   sync();if(fresh||a==='done')reader.say(s,i);check()
  }
 }
 function beginPaint(u,v,force){
  if(u<24||v<24||u>D-24||v>D-24)return
  strokeBudget=pointLimit*3-s.strokes.reduce((m,b)=>m+b[1].length,0)
  if(s.strokes.length>=350||strokeBudget<3){
   say('这一页已写满，可以存图后另起一张。');return
  }
  const width=force?Math.round(s.width*(.25+force*1.24)):s.width
  s.reversed=[];s.strokes.push([s.ink,[Math.round(u),Math.round(v),width]])
  writing=true;origin=performance.now();sync(false)
 }
 function paint(u,v,force){
  const a=s.strokes.at(-1)?.[1]
  if(!a||a.length>11400||a.length>=strokeBudget)return
  const t=performance.now(),x=clamp(Math.round(u),24,D-24),y=clamp(Math.round(v),24,D-24)
  const dist=Math.hypot(x-a.at(-3),y-a.at(-2))
  if(dist<3)return
  const speed=dist/Math.max(3,t-origin),pressure=force ? .25+force*1.24 : clamp(1.56-speed*.288,.27,1.49)
  const r=Math.round(.38*s.width*pressure+.62*a.at(-1))
  a.push(x,y,r)
  origin=t
  if(!artTick)artTick=requestAnimationFrame(()=>{artTick=0;if(!dead&&s.art)world.redraw(s)})
 }
 function letters(){
  const gathered=verses.filter((_,i)=>p.stars[i])
  const count=new Set(gathered.flatMap(([w])=>Array.from(w))).size
  const pages=gathered.map(([w,verse])=>
   `<article class="d-verse"><div>${Array.from(w).map(ch=>control('trace-'+ch,ch,'','d-cut','临摹「'+ch+'」')).join('')}</div><p>${verse}</p></article>`
  ).join('')
  show('album','藏帖 · '+count+' 字',`<p>${count?'点字，借一页墨色练笔。':'每铺满一页纸，就会添一则短章和它的字。'}</p>${pages}<div class="d-options">${control('choose','返回选题','back')}${control('paint','自在写画','pen','d-gold')}</div>`)
 }
 function selectCopy(){
  const candidates=Array.from(new Set(['沧','澜','山','海','书',...verses.flatMap(([w],i)=>p.stars[i]?Array.from(w):[])]))
  const paper=sheets.map((label,i)=>control('grid-'+i,'<i class="d-grid d-grid-'+i+'"></i>'+label,'',s.grid===i?'chosen':'')).join('')
  show('copy','纸与帖',`<h4>宣纸</h4><div class="d-options d-grid-options">${paper}</div><h4>通用字样</h4><p>点字夹在纸下，过关后能临更多字。底字不会出现在存图里。</p><div class="d-options">${control('template-none','撤去底字','',!s.copy?'d-gold':'')}${candidates.map(w=>control('template-'+w,w,'',s.copy===w?'d-gold':'')).join('')}</div><div class="d-options">${control('literacy','识字与临碑','book')}${control('close','回到纸上','check','d-gold')}</div>`)
 }
 function action(code){
  let [k,v]=code.split('-')
  if(k!=='sound')ctx.sfx('tap')
  if(k==='close')return hide()
  if(k==='exit'){saveDesk();ctx.exit();return}
  if(k==='sound'){
   ctx.toggleMute()
   const button=$('[data-d="sound"]')
   button.innerHTML=icon(ctx.muted?'mute':'sound')
   button.title=ctx.muted?'开启声音':'关闭声音'
   button.setAttribute('aria-label',button.title)
   return
  }
  if(pine?.action(k,v))return
  if(k==='peer')return inspectGuest(48+Number(v))
  if(k==='matches')return matches()
  if(k==='rank'||k==='size'){if(k==='rank')p.ai=+v;else p.span=+v;return matches()}
  if(k==='duel')return init(((p.ai??1)===3?'duo':'ai'+(p.ai??1))+'_'+(p.span??5))
  if(k==='view'){
   if(world.flat)return say('当前设备使用平面模式。')
   if(s.view>=0)look(s,-1)
   world.reset()
   sync(false);return
  }
  if(k==='choose')return levels()
  if(k==='help')return help()
  if(k==='report')return report()
  if(k==='retry')return init(s.key,true)
  if(k==='reset'){
   if(!s.count&&!s.hints&&!s.repeat&&!s.notes?.some(Boolean))return say('这已经是开局。')
   return show('restart','重开本局？',`<p>本局的落子会清空，已取得的星数会保留。</p><div class="d-options">${control('close','继续')}${control('retry','重开','reset','d-gold')}</div>`)
  }
  if(k==='next')return init(s.key+1)
  if(k==='stage')return init(+v)
  if(k==='daily'){
   if(p.day!==ctx.seed)ctx.toast('已换到今天的新题。旧题成绩仍留在六艺谱。')
   return init('today')
  }
  if(k==='paint')return init('art')
  if(k==='literacy'&&id==='shu')return readingRoom(ctx,{show,query:$})
  if(k==='gallery'&&!s.art)init('art')
  if(s.art&&atelier.action(k,v))return
  if(k==='letters')return letters()
  if(k==='trace'){init('art');s.copy=v;sync();return}
  if(k==='study'){
   const j=s.q.clues.findIndex(clue=>clue>1&&clue<s.q.n)
   hide();look(s,j<0?s.q.clues.findIndex(Boolean):j);sync(false);return
  }
  if(k==='bird'){look(s,-1);sync(false);return}
  if(k==='replay'||k==='prevMove'||k==='nextMove'){
   hide();replay(s,k==='replay'?0:k==='prevMove'?-1:1);sync(false);return
  }
  if(k==='branch'){branch(s);sync();return}
  if(k==='terminal'){leaveReplay(s);sync(false);return}
  if(k==='clear'){
   if(!s.strokes.length)return
   return show('erase','另起一张纸？',`<p>会清空当前草稿，墨册中的作品会保留。</p><div class="d-options">${control('close','返回')}${control('keepInk','先收藏','book','d-gold')}${control('erase','清空','trash')}</div>`)
  }
  if(k==='erase'){s.strokes=[];s.reversed=[];s.signed=false;hide();sync();return}
  if(k==='copy')return selectCopy()
  if(k==='template'){s.copy=v==='none'?'':v;hide();sync();return}
  if(k==='grid'){s.grid=+v;sync();selectCopy();return}
  if(s.over)return
  s.comment=''
  if(k==='undo'){
   if(!canUndo(s))return
   if(opposing){clearTimeout(opposing);opposing=0}
   undo(s);s.focus=s.hover=-1;sync()
   if(!s.art)reader.say(s,cursorOf(s),'已撤回。')
   return
  }
  if(opposing)return
  if(k==='pigment')s.ink=+v
  if(k==='thickness')s.width=widths[(widths.indexOf(s.width)+1)%widths.length]
  if(k==='sign')s.signed=!s.signed
  if(k==='redo'&&s.reversed.length)s.strokes.push(s.reversed.pop())
  if(k==='notes'){
   s.focus=s.hover=-1;s.noting=!s.noting
   if(s.noting&&s.values[s.active])s.active=s.values.findIndex((v,i)=>!v&&!s.q.start[i])
   if(s.active<0){s.noting=false;s.active=s.q.start.findIndex(x=>!x);say('已经填满了。先清掉一个可改的格子再试数。')}
  }
  if(k==='hint'&&!s.art&&s.view<0&&!s.q.duo){
   if(s.guide){s.guide=null;s.guideID=-1}
   else{s.noting=false;s.hover=s.focus=-1;say(advice(s),id==='math'?10500:7200)}
   reader.guide(s)
  }
  if(k==='number'){
   if(s.focus>=0&&s.q.start[s.focus])return say('金塔已固定。先选一个能改的格子。')
   const previous=s.active
   s.focus=-1
   if(!raise(s,+v)){if(s.noting&&s.values[s.active])say('先选空位再试数。');return}
   ctx.sfx(s.analysis.conflicts.size?'tap':'note',+v+1)
   reader.say(s,s.active,s.active===previous?'':('填入'+v+'层。已移至'))
  }
  if(k==='goal'){
   const j=+v,w=s.q.words[j]
   s.guide=null;s.guideID=j
   say('找到「'+pieces[w].join('」和「')+'」，连出「'+w+'」。',3800)
  }
  sync();if(!s.art)check()
 }
 function gestures(){
  const area=world.canvas
  on(area,'pointerdown',e=>{
   if(e.button!==0||mode||mouse)return
   area.setPointerCapture(e.pointerId)
   area.focus({preventScroll:true})
   const hit=world.pick(e.clientX,e.clientY)
   const outside=hit.u<16||hit.u>D-16||hit.v<16||hit.v>D-16
   mouse={id:e.pointerId,x:e.clientX,y:e.clientY,hit,turn:outside&&s.view<0}
   s.hover=-1;s.focus=-1
   if(mouse.turn)return
   if(s.art)beginPaint(hit.u,hit.v,e.pointerType==='pen'?e.pressure:0)
   else cell(hit.index)
  })
  on(area,'pointermove',e=>{
   if(mode)return
   if(mouse&&e.pointerId!==mouse.id)return
   const hit=world.pick(e.clientX,e.clientY)
   if(!mouse){
    if(e.pointerType!=='mouse'||s.art||s.over||s.view>=0)return
    const idx=hit.index
    const hover=id==='li'&&!s.pine&&!s.analysis.legal.includes(idx)?-1:idx
    if(hover!==s.hover){s.hover=hover;s.focus=-1;world.redraw(s)}
    return
   }
   if(mouse.turn){
    world.rotate(e.clientX-mouse.x,e.clientY-mouse.y)
    mouse.x=e.clientX;mouse.y=e.clientY
   }else if(s.art&&writing)paint(hit.u,hit.v,e.pointerType==='pen'?e.pressure:0)
   else if(id==='shu'&&!s.art&&mouse.hit.index!==hit.index){cell(hit.index,false);mouse.hit=hit}
  })
  const end=e=>{
   if(!mouse||e.pointerId!==mouse.id)return
   mouse=null
   if(writing){writing=false;sync()}
  }
  on(area,'pointerup',end);on(area,'pointercancel',end);on(area,'lostpointercapture',end)
  on(area,'pointerleave',()=>{if(s.hover>=0){s.hover=-1;world.redraw(s)}})
 }
 function keyboard(e){
  if(dead)return
  const key=e.key
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return
  if(key==='Escape'){
   e.preventDefault()
   if(mode)hide()
   else if(s.practice)action('poriginal')
   else if(s.timeline)action('terminal')
   else if(s.view>=0)action('bird')
   else action('exit')
   return
  }
  if(mode){
   if(mode==='nameWork'&&key==='Enter'&&e.target.tagName==='INPUT'){
    e.preventDefault();action(modal.querySelector('[data-d^="saveInk-"]').dataset.d);return
   }
   if(key==='Tab'){
    const a=Array.from(modal.querySelectorAll('button:enabled,input:enabled,select:enabled')),j=a.indexOf(document.activeElement)
    e.preventDefault();a[(j<0?(e.shiftKey?a.length-1:0):(j+(e.shiftKey?-1:1)+a.length)%a.length)]?.focus()
   }
   return
  }
  if(s.timeline&&['ArrowLeft','ArrowRight'].includes(key)){e.preventDefault();action(key==='ArrowLeft'?'prevMove':'nextMove');return}
  if(e.target.tagName==='BUTTON'&&(key==='Enter'||key===' '))return
  if(key==='?')return help()
  if(key==='z'||key==='Z')return action('undo')
  if(s.art||s.over||s.view>=0)return
  if(id==='math'&&/^[0-5]$/.test(key))return action('number-'+key)
  if(/^[rc]$/i.test(key)){
   e.preventDefault();reader.line(s,cursorOf(s),key.toLowerCase()==='c')
   return
  }
  if(key.startsWith('Arrow')){
   const n=s.q.n
   e.preventDefault()
   if(document.activeElement!==world.canvas)world.canvas.focus({preventScroll:true})
   if(s.focus<0)s.focus=cursorOf(s)
   else{
    const x=clamp(s.focus%n+(key==='ArrowLeft'?-1:key==='ArrowRight'?1:0),0,n-1)
    const y=clamp(Math.floor(s.focus/n)+(key==='ArrowUp'?-1:key==='ArrowDown'?1:0),0,n-1)
    s.focus=x+y*n
   }
   s.hover=-1
   if(id==='math'){
    if(!levelAt(s,s.focus)){s.hint=-1;s.comment=''}
    sync(false)
   }else world.redraw(s)
   reader.say(s,s.focus)
  }else if((key==='Enter'||key===' ')&&s.focus>=0){e.preventDefault();cell(s.focus)}
 }
 on(pane,'click',e=>{
  const a=e.target.closest('[data-d]')
  if(a&&!a.disabled){a.blur();action(a.dataset.d)}
  else if(e.target===modal)hide()
 })
 on(window,'keydown',keyboard)
 on(window,'pagehide',saveDesk)
 init(pine?.first??p.at??0)
 const size=new ResizeObserver(()=>{if(!dead)world.fit()})
 size.observe(pane);size.observe(foot);size.observe(top)
 return ()=>{
  dead=true;pine?.dispose();saveDesk();signal.abort();size.disconnect()
  clearTimeout(opposing);clearTimeout(alertClock);clearTimeout(reportClock);cancelAnimationFrame(artTick)
  atelier.cancel();world.dispose();pane.remove()
 }
}
