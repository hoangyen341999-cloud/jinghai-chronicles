import {castThumb} from './cast-images.js'
import {games,jade,isJump} from './pine-rules.js'
import {plan} from './pine-ai.js'
import {collection,currentStars,players,validKey,seat,remember,select,moveAt,guide,stoneText,waiting,place,takeBack,reviewTo,prompt,canTry,tryLine,original} from './pine-session.js'
import {tablePaper,paintPine,animatePine,preview} from './pine-paper.js'

const classic={name:'接子连星',verb:'接同行或同列',goal:'先连三子或四子'}
const styles={old:classic,...games}
const temper=['山童偶尔会漏看一手，适合熟悉棋盘。','砚秋会提防下一手的威胁，试着留两条路。','松亭先生会往后推演几手，留心他的布局。','两人共用这块棋盘。白玉先走，轮流执子。']
const draftSize=(book,key)=>Array.isArray(book.slots[key]?.moves)?book.slots[key].moves.length:0
function lastRank(book,kind){
 const recent=validKey(book.last)&&book.last.slice(0,-1)===kind?Number(book.last.at(-1)):-1
 const found=players.findIndex((_,i)=>draftSize(book,kind+i))
 if(recent>=0&&draftSize(book,kind+recent))return recent
 return found>=0?found:Math.max(0,recent)
}
export function pineRoom(ctx,ui){
 const {get,show,hide,control,round,init,sync,say,query:$,announce,modal,header,stars}=ui
 const book=collection(ctx),kinds=Object.keys(games)
 let timer=0
 const first=validKey(book.active)&&book.slots[book.active]?book.active:ctx.progress.at??0
 function start(key,reset,review){
  clearTimeout(timer)
  if(!validKey(key)){book.active='';return}
  const s=seat(ctx,key,{reset,review})
  s.paper=tablePaper(s.kind)
  s.paint=paintPine;s.animate=animatePine;s.stoneText=stoneText
  s.instruction=games[s.kind].rules
  if(s.review)reviewTo(s,0)
  else remember(s,ctx)
  return s
 }
 function hall(){
  const s=get(),p=ctx.progress
  const list=Object.entries(styles).map(([kind,game])=>{
   const old=kind==='old',key=old?p.at:kind+lastRank(book,kind)
   const n=old?Number(p.drafts?.[p.at]?.count)||0:draftSize(book,key)
   const live=old?!s.pine:kind===s.kind
   const best=old?0:currentStars(book,kind)
   const note=n?'可续 · '+n+' 手':old?'四十残局 · 日题':best?'已得棋印':game.verb
   const action=old?'matches':'ptable-'+kind
   return control(action,`<canvas width="240" height="240" data-pine="${kind}" aria-hidden="true"></canvas><span><b>${game.name}</b><small>${game.goal}</small><em>${note}</em></span>`,'','pine-tile'+(live?' current':'')+(best?' pine-won':''),game.name+'，'+game.goal+'，'+note)
  }).join('')
  const seals=kinds.filter(kind=>currentStars(book,kind)>0).length
  show('pineHall','松下六弈',`<div class="pine-hall">${list}</div><footer class="pine-seals">棋印 ${seals} / 5　${seals===5?'五印已齐，松风为证。':'五种新棋各胜一局，集齐松下五印。'}</footer><div class="d-options">${control('pclassic','回到接子连星','back')}${control('choose','四十残局与日题','book')}</div>`)
  for(const canvas of $('.pine-hall').querySelectorAll('canvas')){
   const kind=canvas.dataset.pine
   const history=book.slots[kind+lastRank(book,kind)]?.moves
   preview(canvas,kind,Array.isArray(history)&&history.length?history:null)
  }
 }
 function setup(kind,rank=lastRank(book,kind),restore=false){
  const game=games[kind],key=kind+rank,n=draftSize(book,key),score=book.scores[key]
  const pos=restore?$('.d-page')?.scrollTop:0
  const selectButtons=players.map((name,i)=>{
   const face=i===3?ctx.icon('user'):`<img src="${castThumb(48+i)}" alt="">`
   const label=draftSize(book,kind+i)?'续局': ['初学','进阶','高手','共用一屏'][i]
   return control('prank-'+kind+i,`${face}<span>${name}<small>${label}</small></span>`,'','pine-peer'+(rank===i?' chosen':''),name+'，'+label,'aria-pressed="'+(rank===i)+'"')
  }).join('')
  const record=score?`　${Number(score.played)||0} 局 · ${Number(score.wins)||0} 胜　${stars(Math.max(0,Math.min(3,Number(score.best)||0)))}`:''
  const start=n?'续下 · '+n+' 手':'入局'
  const last=book.books[key]?.moves?control('pbook-'+key,'上局棋谱','eye'):''
  show('pineSetup',game.name,`<div class="pine-intro"><canvas width="352" height="352" aria-hidden="true"></canvas><div><h4>${game.goal}</h4><p>${game.rules}</p></div></div>
   <div class="pine-friends">${selectButtons}</div><p class="pine-note">${rank===3?'':'你执白玉先行。'}${temper[rank]}${record}</p>
   <div class="d-options">${control('pine','六弈','back')}${last}${control('pstart-'+key,start,'play','d-gold')}</div>`)
  preview($('.pine-intro canvas'),kind,n?book.slots[key].moves:null)
  if(restore){
   $('.d-page').scrollTop=pos
   $('[data-d="prank-'+key+'"]').focus({preventScroll:true})
  }
 }
 function headings(record){
  const s=get(),game=games[s.kind],peer=players[s.q.rank]
  $('.d-stage').innerHTML=control('ptable-'+s.kind,game.name+' · '+peer+'<em>⌄</em>','','d-stage-btn','更换对手，当前'+peer)
  $('.d-heading i').textContent=game.name.slice(0,2)+'⌄'
  record.innerHTML=`<span>${ctx.icon('medal')} 棋印 ${kinds.filter(k=>currentStars(book,k)>0).length} / 5</span>${stars(currentStars(book,s.kind))}`
 }
 function nav(){
  const s=get()
  const hall=control('pine','六弈','book','d-gold','松下六弈，换棋法')
  if(s.practice){
   const back=control('poriginal','回原谱','back','d-gold')
   if(s.over)return back
   return control('undo','','undo','d-round','悔棋',s.moves.length<=s.practice.index?'disabled':'')+control('hint','提示','spark','','提示',waiting(s)?'disabled':'')+back
  }
  if(s.timeline)return control('prevMove','','back','d-round','上一手',!s.index?'disabled':'')+control('nextMove','','arrow','d-round','下一手',s.index===s.moves.length?'disabled':'')+control('ptry','试招','','','从这里换一手，不计分',canTry(s)?'':'disabled')+control('terminal','终局')+hall
  if(s.over)return control('replay','复盘','eye')+control(s.review?'ptable-'+s.kind:'pretry',s.review?'选对手':'再来','reset')+hall
  return control('undo','','undo','d-round','悔棋',s.moves.length?'':'disabled')+round('reset','reset','重开本局')+
   control('hint','提示','spark','','提示',waiting(s)?'disabled':'')+control('ptable-'+s.kind,'对手','user')+hall
 }
 function help(){
  const s=get(),game=games[s.kind]
  show('pineHelp',game.name,`<div class="pine-intro"><canvas width="352" height="352" aria-hidden="true"></canvas><div><h4>${game.goal}</h4><p>${game.rules}</p></div></div>
   <p>${game.tip}</p><p class="d-sub">白玉先行。${s.q.duo?'同席双方均可查看提示。':'你执白玉。'}胜局起计三星，用过提示、悔棋各减一星。复盘时可用「试招」换一手，不计分，不改原谱。</p><p class="d-sub">方向键选格，回车落子，Z 悔棋。R 读行，C 读列。右上角可切换俯视。</p>
   <div class="d-options">${control('pine','换棋法','book')}${control('close','回到棋盘','play','d-gold')}</div>`)
  preview($('.pine-intro canvas'),s.kind,s.moves.slice(0,s.index))
 }
 function report(){
  const s=get(),r=s.report,a=r.advance
  if(s.practice)return show('report','试招 · '+r.line,`<div class="d-award"><p>${r.summary}</p><small>这条走法不计分，原局和棋谱都在。</small></div><div class="d-options">${control('poriginal','回原谱','back','d-gold')}</div>`)
  const xp=a?.xp?'　修习 +'+a.xp:''
  const award=[a?.award,a?.up?'修习升至 '+a.level+' 级':'',r.seal?'新发现 · 松下五印':''].filter(Boolean).join('　')
  const advice=r.stars===3?'这一局没用提示，也没悔棋。':games[s.kind].tip
  show('report',r.line,`<div class="d-award">${r.won?stars(r.stars):ctx.icon('leaf')}<b>${games[s.kind].name} · ${s.moves.length} 手${xp}</b><p>${r.summary}</p><small>${advice}</small>${award?'<em>'+award+'</em>':''}</div>
   <div class="d-options">${control('pretry','再来','reset')}${control('replay','复盘','eye')}${control('pine','六弈','book','d-gold')}</div>`)
 }
 function advance(m){
  const s=get()
  if(!place(s,m,ctx))return
  s.motion=s.analysis
  ctx.sfx('hit');sync()
  announce(s.analysis.last,jade[s.states[s.index-1].turn]+'落子。')
  if(s.over){
   header()
   clearTimeout(timer)
   timer=setTimeout(()=>{
    if(get()!==s||modal()||s.timeline)return
    if(s.report.won)ctx.sfx('win')
    report()
   },ctx.reduced?240:1050)
  }else wake()
 }
 function wake(){
  const s=get()
  if(!s?.pine||!waiting(s)||modal())return
  clearTimeout(timer)
  timer=setTimeout(()=>{
   if(get()!==s||modal()||!waiting(s))return
   const choice=plan(s.analysis,s.q.rank)
   if(choice)advance(choice.move)
  },ctx.reduced?180:680)
 }
 function cell(i){
  const s=get()
  if(i<0||s.over||waiting(s))return
  if(select(s,i)){ctx.sfx('tap');sync(false);announce(i,'已选中。');return}
  const move=moveAt(s,i)
  if(move!=null)return advance(move)
  const miss={
   drop:'这一列满了。点有青点的列。',
   flip:'这里夹不住对方。点青点，和己子从两端夹住一排。',
   bridge:'这里已有棋子。沿刻线找一个空点。',
   trail:'印格封路，不能斜走或越子。点青点直走。',
   jump:isJump(s.analysis.moves[0])?'有跳必吃。先点带青环的棋子，再点青点。':'先选带青环的己子，再斜走到青点。'
  }
  say(miss[s.kind])
 }
 function action(k,v){
  const s=get()
  if(k==='pine')hall()
  else if(k==='ptable'&&Object.hasOwn(games,v))setup(v,s.kind===v?s.q.rank:lastRank(book,v))
  else if(k==='prank'&&validKey(v))setup(v.slice(0,-1),Number(v.at(-1)),true)
  else if(k==='pstart'&&validKey(v))init(v)
  else if(k==='pbook'&&validKey(v))init(v,false,true)
  else if(k==='pclassic')init(ctx.progress.at??0)
  else if(!s.pine)return false
  else if(k==='ptry'){
   if(tryLine(s)){sync(false);say('从这里试另一手。不计分，原谱保留。',3500)}
  }else if(k==='poriginal'){
   if(original(s)){clearTimeout(timer);hide();sync(false)}
  }
  else if(k==='pretry')init(s.key,true)
  else if(k==='undo'){
   if(takeBack(s)){clearTimeout(timer);sync();announce(s.analysis.legal[0],'已悔棋。')}
  }else if(k==='hint'){
   if(waiting(s)||s.over)return true
   guide(s);sync();announce(s.hint,'提示。')
  }else if(k==='reset'){
   if(!s.moves.length&&!s.repeat&&!s.hints)say('这已经是开局。')
   else show('restart','重开本局？',`<p>将清空本局落子，成绩与上局棋谱保留。</p><div class="d-options">${control('close','继续')}${control('pretry','重开','reset','d-gold')}</div>`)
  }else if(k==='replay'||k==='prevMove'||k==='nextMove'||k==='terminal'){
   clearTimeout(timer);hide()
   reviewTo(s,k==='terminal'?null:k==='replay'?0:s.index+(k==='prevMove'?-1:1))
   sync(false)
   if(s.index)announce(s.analysis.last,'第 '+s.index+' 手。')
  }else return false
  return true
 }
 return {first,start,headings,nav,help,cell,action,wake,prompt:s=>(s.practice?'试招 · ':'')+prompt(s),remember,dispose(){clearTimeout(timer)}}
}
