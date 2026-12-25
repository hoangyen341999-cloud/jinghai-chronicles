import {seeded,lines,hand,allowed,lineAt,force,choose,rotate,range,views,skyline,tower,analyze,distance,inferTower} from './desk-rules.js'
import {ink,coverage,linked,pieces} from './desk-ink.js'
import {studies} from './desk-studies.js'
export const titles={li:'松下弈',shu:'归字帖',math:'星垣'}
export const chapters={
 li:['初逢','邀约','回礼','藏锋','对月'],
 shu:['灯下','小景','听泉','庭前','长卷'],
 math:['起台','借景','望远','交错','摘星']
}
export const levelNames=['试笔','会心','熟手','精研','入境']
export const opponent=['山童','砚秋','松亭先生']
const hidden={
 li:[['一着相迎','你找到了白玉连线的位置。'],['留一条路','你替对手安排了可以走的路，也为自己留下了胜机。'],['松间明月','五手之内，一路推演至终局。']],
 shu:[['纸上微光','两笔接通了渡口的灯。'],['墨里听泉','短短几笔，偏旁连成了一句诗。'],['一纸长风','墨线绕过重重阻隔，长卷落成。']],
 math:[['见山','你知道站在不同方向会看见不同的塔。'],['借景','横竖的线索互相印证，塔影终于连成一片。'],['掌中星垣','五重塔影，在你手中有了各自的位置。']]
}
export function lesson(id,key,seed){
 const daily=key==='today',level=daily?seed%40:Number(key),tier=Math.floor(level/8),slot=level%8
 if(id==='li'){
  if(typeof key==='string'&&!daily){
   const duo=key.startsWith('duo')
   const [mode,size]=key.split('_')
   const n=+size||5,k=n===4?3:4
   return {n,k,duo,rank:duo?0:Number(mode.slice(2)),moves:[],target:0,tier:duo?0:Math.min(4,Number(mode.slice(2))+1)}
  }
  const q=studies[tier][daily?8+(Math.floor(seed/40)+slot*5)%12:slot]
  if(!daily)return {...q,tier}
  const f=j=>rotate(j,q.n,Math.floor(seed/60)%8)
  return {...q,moves:q.moves.map(f),best:f(q.best),tier}
 }
 if(id==='shu'){
  if(key==='art')return {n:1,tier:0}
  return {...ink(level,daily?seed:undefined),tier}
 }
 return {...tower(daily?seed:213754+level*131+tier*10031,tier,slot),tier}
}
// Hide counts can differ even within a chapter because clues must leave
// exactly one solution. Cache only fixed counts, never a player's draft.
const towerCounts=[]
export function towerLoad(key,ctx){
 const count=a=>a.filter(h=>!h).length
 const openings=()=>count(lesson('math',key,ctx.seed).start)
 const total=key==='today'?openings():(towerCounts[key]??=openings())
 const saved=key==='today'&&ctx.progress.day!==ctx.seed?null:ctx.progress.drafts?.[key]?.values
 const left=saved?count(saved):total
 return {total,left}
}
export function locationName(n,i){
 if(i===0)return '左上格'
 if(i===n-1)return '右上格'
 if(i===n*n-n)return '左下格'
 if(i===n*n-1)return '右下格'
 if(i===(n*n-1)/2)return '正中格'
 return '第'+(Math.floor(i/n)+1)+'行第'+(i%n+1)+'列'
}
export function session(id,ctx,key){
 const p=ctx.progress
 p.drafts??={};p.stars??={};p.at=key;p.levelSeen??=0
 if(p.day!==ctx.seed){
  delete p.drafts.today;delete p.stars.today;p.day=ctx.seed
 }
 const q=lesson(id,key,ctx.seed)
 const draft=p.drafts[key],art=key==='art'
 const s={id,key,q,art,seed:ctx.seed,calendarDay:ctx.calendarDay,hover:-1,focus:-1,hint:-1,view:-1,active:-1,guideID:-1,guide:null,streak:0,
  count:draft?.count||0,hints:draft?.hints||0,history:[],comment:'',report:null,over:false}
 if(id==='li'){
  s.g=lines(q.n,q.k)
  s.moves=draft?.moves?.slice()||q.moves.slice()
  s.repeat=draft?.repeat||0
 }
 if(id==='math'){
  s.values=draft?.values?.slice()||q.start.slice()
  s.notes=draft?.notes?.slice()||range(q.n*q.n).map(()=>0);s.noting=!!draft?.noting
  s.active=s.values.findIndex(x=>!x)
  if(s.active===-1)s.active=q.start.findIndex(x=>!x)
 }
 if(id==='shu'){
  if(art){
   s.strokes=p.paint?.strokes||[];s.copy=p.paint?.copy||'';s.signed=!!p.paint?.signed
   s.ink=p.paint?.ink||0;s.width=p.paint?.width||24;s.reversed=[]
   s.grid=p.paint?.grid??(s.copy?1:0)
  }else s.paths=draft?.paths?.map(row=>row.slice())||q.solution.map(()=>[])
 }
 if(draft?.history)s.history=draft.history.slice()
 recalc(s);return s
}
function clearGuide(s){
 s.guide=null;s.guideID=s.hint=-1;s.threats=null;s.comment=''
}
export function store(s,ctx,restart=false){
 const p=ctx.progress
 if(s.art)p.paint={strokes:s.strokes,copy:s.copy,signed:s.signed,ink:s.ink,width:s.width,grid:s.grid}
 else if(s.over||restart||(!s.count&&!s.hints&&!s.repeat&&!s.notes?.some(Boolean)))delete p.drafts[s.key]
 else{
  const entry={count:s.count,hints:s.hints}
  if(s.id==='li'){entry.moves=s.moves.slice();entry.repeat=s.repeat}
  if(s.id==='shu'){
   entry.paths=s.paths.map(p=>p.slice())
   entry.history=s.history.slice(-3)
  }
  if(s.id==='math'){
   entry.values=s.values.slice();entry.notes=s.notes.slice();entry.noting=s.noting
   entry.history=s.history.slice(-12)
  }
  p.drafts[s.key]=entry
 }
 ctx.save()
}
export function recalc(s){
 const {id,q}=s
 if(s.art)return
 if(id==='li'){
  const a=hand(s.g,s.moves),last=s.moves.at(-1),turn=s.moves.length%2+1
  const win=lineAt(s.g,a,last,3-turn)
  const legal=win?[]:allowed(s.g,a,last)
  s.analysis={board:a,last,legal,turn,win,done:!legal.length}
 }else if(id==='math')s.analysis=analyze(q.n,s.values,q.clues)
 else s.analysis=coverage(q,s.paths)
}
export function canUndo(s){
 if(s.art)return !!s.strokes.length
 if(s.id==='li')return s.moves.length>s.q.moves.length
 return s.history.length>0
}
export function undo(s){
 if(!canUndo(s))return false
 if(s.art){s.reversed.push(s.strokes.pop());return true}
 if(s.id==='li'){
  const prev=(s.q.duo||s.moves.length%2===1)?1:2
  s.moves.splice(-prev)
  s.repeat++;s.count=Math.max(0,s.count-1)
 }else if(s.id==='math'){
  const [i,old,marks]=s.history.pop()
  s.active=i;s.values[i]=old;s.notes[i]=marks||0
 }else{
  s.paths=s.history.pop();s.active=-1
 }
 clearGuide(s);recalc(s);return true
}
export function yourMove(s,cell){
 if(!s.analysis.legal.includes(cell))return false
 clearGuide(s);s.moves.push(cell);s.count++;recalc(s);return true
}
export function theirMove(s){
 const a=s.analysis
 if(s.q.duo||a.done||a.turn!==2)return
 const opponentRank=s.q.target?Math.min(3,s.q.tier+1):s.q.rank
 let choice
 if(s.q.target){
  const block=a.legal.filter(i=>lineAt(s.g,a.board,i,2))
  if(block.length)choice=block[0]
  else{
   // If the position is a forced win, choose a reply that makes the
   // player demonstrate the full sequence rather than ending it early.
   const depth=Math.max(1,s.q.target-s.count)
   const b=a.board.slice()
   let pool=a.legal.slice()
   for(let bound=1;bound<depth;bound++){
    const safe=pool.filter(i=>{
     b[i]=2
     const win=!!force(s.g,b,i,1,bound).length
     b[i]=0;return !win
    })
    if(!safe.length)break
    pool=safe
   }
   const rnd=seeded(1273+s.moves.reduce((a,v)=>(a*31+v)>>>0,7))
   choice=choose(s.g,b,a.last,2,opponentRank,rnd)
   if(!pool.includes(choice))choice=pool[0]
  }
 }else choice=choose(s.g,a.board,a.last,2,opponentRank)
 if(choice==null||choice<0)return
 s.moves.push(choice);recalc(s);return choice
}
export function look(s,index){
 if(index<0){s.view=-1;s.axis=null;s.visible=null;return}
 s.view=index
 s.axis=views(s.q.n)[index]
 s.visible=skyline(s.axis.map(i=>s.values[i]))
}
export function levelAt(s,index){
 const n=s.q.n
 if(index>=n*n){
  const clue=index-n*n
  if(!s.q.clues[clue])return false
  look(s,clue);return true
 }
 if(s.q.start[index])return false
 clearGuide(s);s.active=index;return true
}
export function raise(s,value){
 const i=s.active
 if(i<0||s.q.start[i]||value<0||value>s.q.n)return false
 if(s.noting){
  if(s.values[i])return false
  s.history.push([i,0,s.notes[i]])
  if(s.history.length>120)s.history.shift()
  s.notes[i]=value?s.notes[i]^(1<<value):0;clearGuide(s);return true
 }
 if(s.values[i]===value)return false
 s.history.push([i,s.values[i],s.notes[i]])
 if(s.history.length>120)s.history.shift()
 s.values[i]=value;s.count++
 clearGuide(s);recalc(s)
 if(value&&!s.analysis.conflicts.size){
  let first=s.values.findIndex((x,j)=>j>i&&!x)
  if(first<0)first=s.values.findIndex(x=>!x)
  if(first>=0)s.active=first
 }
 return true
}
function pathPush(s){
 s.history.push(s.paths.map(p=>p.slice()))
 if(s.history.length>80)s.history.shift()
}
export function trail(s,i,fresh=false){
 const {guide,guideID}=s
 const status=drawStep(s,i,fresh)
 // Keep long dotted paths visible while following them. The aid ends
 // automatically on connection or when the player chooses another word.
 if(guide&&s.active===guideID){s.guide=guide;s.guideID=guideID}
 return status
}
function drawStep(s,i,fresh){
 const {q,paths}=s
 if(i<0||i>=q.n*q.n)return
 const id=q.ends[i]
 const own=paths.findIndex(path=>path.includes(i))
 let a=s.active,p=paths[a]
 if(a!==-1&&p?.at(-1)===i)return
 if(fresh){
  if(id>=0&&id!==a){
   pathPush(s);s.active=id;s.paths[id]=[i];s.count++
   clearGuide(s);recalc(s);return 'start'
  }
  if(own>=0&&(own!==a||!p||distance(i,p.at(-1),q.n)!==1)){
   pathPush(s);s.active=own
   s.paths[own]=s.paths[own].slice(0,s.paths[own].indexOf(i)+1)
   s.count++;clearGuide(s);recalc(s);return 'start'
  }
 }
 if(a<0||!p?.length)return 'endpoint'
 if(id!==-1&&id!==a)return 'other'
 if(own!==-1&&own!==a)return 'occupied'
 const prev=p.at(-1)
 if(distance(i,prev,q.n)>1){
  let step=0
  if(i%q.n===prev%q.n)step=q.n*Math.sign(i-prev)
  else if(Math.floor(i/q.n)===Math.floor(prev/q.n))step=Math.sign(i-prev)
  if(!step)return 'corner'
  const insidePath=own===a&&p.indexOf(i)!==0
  if(insidePath){pathPush(s);p.splice(p.indexOf(i)+1);clearGuide(s);recalc(s);return 'trim'}
  for(let j=prev+step;j!==i;j+=step){
   if(q.ends[j]>=0||paths.some(y=>y.includes(j)))return 'occupied'
  }
  pathPush(s)
  for(let j=prev+step;j!==i;j+=step)p.push(j)
 }else pathPush(s)
 if(own===a)p.splice(p.indexOf(i)+1)
 else p.push(i)
 s.count++;clearGuide(s);recalc(s)
 if(linked(q,p,a)){s.active=-1;return 'done'}
 return 'step'
}
export function advice(s){
 const text=guidance(s)
 if(s.id==='math'&&s.hint>=0)return '已选中'+locationName(s.q.n,s.hint)+'。'+text
 return text
}
function guidance(s){
 const {q,analysis:a}=s
 clearGuide(s)
 if(s.id==='li'){
  if(!a.legal.length||a.turn!==1||q.duo)return ''
  // Never present a move as a way forward when every line concedes an
  // immediate reply. A direct win takes precedence over having to defend.
  const threats=new Set()
  const safe=a.legal.filter(i=>{
   if(lineAt(s.g,a.board,i,a.turn))return true
   const next=a.board.slice()
   next[i]=a.turn
   const losses=allowed(s.g,next,i).filter(j=>lineAt(s.g,next,j,3-a.turn))
   for(const j of losses)threats.add(j)
   return !losses.length
  })
  if(!safe.length){
   s.threats=[...threats]
   return '每个青点都会让墨玉下一手连线。橙圈是它的胜位，试试悔棋。'
  }
  s.hints++
  if(q.target&&s.moves.length===q.moves.length)s.hint=q.best
  else if(q.target&&q.target>s.count)s.hint=force(s.g,a.board,a.last,a.turn,q.target-s.count)[0]??-1
  if(s.hint<0)s.hint=choose(s.g,a.board,a.last,a.turn,3)
  if(!safe.includes(s.hint))s.hint=safe[0]
  const here=s.hint
  if(here<0)return ''
  const line=lineAt(s.g,a.board,here,a.turn)
  if(line){
   const step=line[1]-line[0]
   return '看青色星标，'+(step===1?'横':step===q.n?'竖':'斜')+'线就差这一子。'
  }
  const b=a.board.slice();b[here]=a.turn
  const replies=allowed(s.g,b,here)
  if(!replies.length)return '落在青色星标，棋盘填满，双方和棋。'
  const trap=replies.every(i=>{
   if(lineAt(s.g,b,i,2))return false
   b[i]=2
   const ok=allowed(s.g,b,i).some(j=>lineAt(s.g,b,j,1))
   b[i]=0
   return ok
  })
  if(trap)return '走青色星标。墨玉无论落在哪里，你都能在下一手连成一线。'
  return '试试青色星标。对方下一手只能在 '+replies.length+' 个位置里选。'
 }
 s.hints++
 if(s.id==='math'){
  let bad=s.values.findIndex((v,i)=>v&&v!==q.answer[i])
  if(bad>=0){s.active=s.hint=bad;return '这里与其他线索不合。试试把它换成 '+q.answer[bad]+'。'}
  let rows=views(q.n),idx=rows.findIndex((r,j)=>q.clues[j]===1&&!s.values[r[0]])
  if(idx>=0){s.active=s.hint=rows[idx][0];return '从标着 1 的一侧看，只能看到最高塔。近处填 '+q.n+'。'}
  idx=rows.findIndex((r,j)=>q.clues[j]===q.n&&r.some(i=>!s.values[i]))
  if(idx>=0){
   s.active=s.hint=rows[idx].find(i=>!s.values[i])
   return '从 '+q.n+' 这一侧看，每座塔都露头。由近到远递增，这里填 '+q.answer[s.hint]+'。'
  }
  idx=rows.findIndex(r=>r.filter(i=>!s.values[i]).length===1)
  if(idx>=0){
   s.active=s.hint=rows[idx].find(i=>!s.values[i])
   return '这'+(idx<q.n?'行':'列')+'只差最后一个数，填 '+q.answer[s.active]+'。'
  }
  const step=inferTower(q.n,s.values,q.clues)
  if(step){
   const {i,row,col,value}=step
   s.active=s.hint=i
   if(row.length===1||col.length===1)return '兼顾'+(row.length===1?'横排':'竖排')+'的边数和已有的塔，金框只可能是 '+value+'。'
   return '横排允许 '+row.join('、')+'，竖排允许 '+col.join('、')+'。相同的只有 '+value+'。'
  }
  s.active=s.hint=s.values.findIndex(x=>!x)
  return '先把金框造到 '+q.answer[s.active]+' 层，再看看同排的空位减少了哪些选择。'
 }
 let j=q.solution.findIndex((line,k)=>{
  const p=s.paths[k]
  return p?.length&&!line.every((e,t)=>p[t]===undefined||p[t]===e)&&!line.slice().reverse().every((e,t)=>p[t]===undefined||p[t]===e)
 })
 if(j<0)j=q.solution.findIndex((line,k)=>!linked(q,s.paths[k],k))
 if(j<0)j=0
 s.guide=q.solution[j];s.guideID=j
 return '沿虚线连「'+pieces[q.words[j]].join('」和「')+'」。需要改线时，点偏旁重画。'
}
function drawReview(s){
 const {q,moves,g}=s
 const head=(q.duo?'白玉和墨玉':'你与'+opponent[q.rank])+'走满 '+moves.length+' 手，握手言和。'
 // Replay the position before a genuine block. Ignore the very last cell.
 for(let t=moves.length-2;t>=0;t--){
  if(t%2&&!q.duo)continue
  const i=moves[t],before=hand(g,moves.slice(0,t))
  const line=lineAt(g,before,i,2-t%2)
  if(!line)continue
  const d=line[1]-line[0],kind=d===1?'横':d===q.n?'竖':'斜'
  const who=q.duo?(t%2?'墨玉':'白玉'):'你'
  return head+'第 '+(t+1)+' 手，'+who+'在'+locationName(q.n,i)+'挡住了对方的'+kind+'线。'
 }
 return head
}
export function finish(s,ctx){
 if(s.over||!s.analysis?.done||!s.count)return
 s.over=true
 const {key,q,analysis:a}=s,id=s.id
 const daily=key==='today',story=Number.isInteger(key),won=id!=='li'||!!a.win&&(q.duo||a.turn===2)
 const draw=id==='li'&&!daily&&!story&&!q.target&&!a.win&&s.moves.length===q.n*q.n
 const hardDraw=draw&&!q.duo&&q.rank===2
 const p=ctx.progress
 const limit=id==='math'?q.start.filter(x=>!x).length:id==='shu'?q.n**2:q.target
 const stars=won?Math.max(1,3-(s.hints?1:0)-(id==='li'&&s.repeat>0?1:0)-(limit&&s.count>limit?1:0)):0
 const opening=story?String(key+1).padStart(2,'0'):daily?'今日一题':q.duo?'双人手谈':opponent[q.rank]
 const title=titles[id]+' · '+opening
 const desc=id==='shu'?q.verse:id==='math'?'从一侧只能看见先前没有被更高塔挡住的塔。':won?(q.duo?(a.turn===2?'白玉':'墨玉')+'连成了 '+q.k+' 子。':'在 '+s.count+' 手里连成 '+q.k+' 子。落子也决定了下一手的范围。'):a.win?'对方先连成了 '+q.k+' 子。回看最后一手，换一条应答路线。':draw?drawReview(s):'棋盘已满，双方握手言和。'
 let extra=''
 if(won){
  p.stars[key]=Math.max(p.stars[key]||0,stars)
  if(story)p.levelSeen=Math.max(p.levelSeen,key)
  if(story&&[0,15,39].includes(key)){
   const [label,text]=hidden[id][[0,15,39].indexOf(key)]
   if(ctx.discover(id+'-desk-'+key,label,text))extra=label
  }
  if(id==='li'&&!q.duo&&q.rank===2&&!s.hints&&ctx.discover('li-master','松下无言','你独立赢了松亭先生。'))extra='松下无言'
 }
 store(s,ctx)
 const trial={day:daily?s.calendarDay:undefined,key:daily?'daily-'+(s.seed??ctx.seed):story?'puzzle-'+(key+1):key,title,desc,stars,difficulty:q.tier+1,won,score:won?Math.max(1,1000*stars-s.count):0}
 if(draw)trial.draw=true
 if(hardDraw)trial.hardDraw=true
 const advance=ctx.complete(trial)
 s.report={stars,title,desc,won,advance,extra}
}

// Analyze a finished game at any turn without granting or mutating the award.
export function replay(s,delta){
 if(s.id!=='li'||!s.over)return
 if(!s.timeline){
  s.timeline=s.moves.slice()
  s.moves=s.q.moves.slice()
 }
 const next=Math.min(s.timeline.length,Math.max(s.q.moves.length,s.moves.length+delta))
 s.moves=s.timeline.slice(0,next)
 s.hover=s.focus=-1;clearGuide(s);recalc(s)
}
export function leaveReplay(s){
 if(!s.timeline)return
 s.moves=s.timeline;s.timeline=null;recalc(s)
}
export function branch(s){
 if(!s.timeline||s.analysis.done||s.analysis.turn===2&&!s.q.duo)return
 s.timeline=null;s.over=false;s.report=null;s.repeat++
 s.count=(s.moves.length-s.q.moves.length)/(s.q.duo?1:2)
 clearGuide(s);recalc(s)
}
