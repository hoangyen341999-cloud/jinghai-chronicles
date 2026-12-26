import {games,jade,opening,play,reconstruct,source,target,isJump,count,where} from './pine-rules.js'
import {plan,explain} from './pine-ai.js'
import {opponent} from './desk-session.js'

export const players=[...opponent,'同席双人']
export const validKey=k=>typeof k==='string'&&/^(drop|flip|bridge|trail|jump)[0-3]$/.test(k)
const natural=v=>Number.isInteger(v)&&v>=0?v:0
const dictionary=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{}
export function collection(ctx){
 const book=ctx.progress.pine=dictionary(ctx.progress.pine)
 for(const key of ['slots','books','scores'])book[key]=dictionary(book[key])
 return book
}
export function currentStars(book,kind){
 return Math.min(3,Math.max(...players.map((_,i)=>natural(book.scores[kind+i]?.best))))
}
export function seat(ctx,key,{reset=false,review=false}={}){
 const book=collection(ctx),kind=key.slice(0,-1),rank=Number(key.at(-1))
 const slot=reset?null:(review?book.books:book.slots)[key]
 const loaded=reconstruct(kind,slot?.moves),final=loaded?.at(-1)
 const restored=final&&review===(final.winner!==null)
 const states=restored?loaded:[opening(kind)]
 const s={id:'li',pine:true,key,kind,q:{n:games[kind].n,rank,duo:rank===3},states,
  moves:restored?slot.moves.slice():[],hints:restored?natural(slot.hints):0,repeat:restored?natural(slot.repeat):0,
  over:!!(review&&restored),review:!!(review&&restored),focus:-1,hover:-1,view:-1,timeline:null}
 if(s.review)s.report=outcome(s)
 else{book.active=key;book.last=key}
 refresh(s)
 return s
}
export function remember(s,ctx){
 if(s.review||s.practice)return
 const book=collection(ctx)
 if(s.over)delete book.slots[s.key]
 else book.slots[s.key]={moves:s.moves.slice(),hints:s.hints,repeat:s.repeat}
 ctx.save()
}
export function refresh(s,index=s.moves.length){
 s.index=index
 s.analysis=s.states[index]
 s.selected=s.hover=s.focus=s.hint=-1
 s.comment='';s.advice=null
 const moves=s.analysis.moves
 if(s.kind==='jump'&&moves.length&&moves.every(m=>source(m)===source(moves[0])))s.selected=source(moves[0])
 destinations(s)
}
function destinations(s){
 const p=s.analysis
 s.legal=s.timeline||s.over?[]:p.moves.filter(m=>s.kind!=='jump'||s.selected===source(m)).map(target)
 s.origins=s.kind==='jump'&&!s.over&&!s.timeline?[...new Set(p.moves.map(source))]:[]
 // Both cursor navigation and the text board use the same list as the paint layer.
 p.legal=s.legal.length?s.legal:s.origins
}
export function select(s,i){
 if(s.kind!=='jump'||!s.origins.includes(i))return false
 s.selected=i;s.comment='';s.hint=-1;s.advice=null
 destinations(s)
 return true
}
export function moveAt(s,i){
 if(s.over||s.timeline||i<0||i>=s.q.n**2)return
 if(s.kind==='drop')return s.legal.find(m=>m%s.q.n===i%s.q.n)
 if(s.legal.includes(i))return s.kind==='jump'?100*s.selected+i:i
}
export function guide(s){
 if(s.over||s.timeline)return
 const choice=s.advice||plan(s.analysis)
 if(!choice)return
 if(!s.advice)s.hints++
 if(s.kind==='jump')select(s,source(choice.move))
 s.advice=choice
 s.hint=target(choice.move)
 s.focus=s.hint;s.hover=-1
 s.comment=explain(s.analysis,choice)
}
export function stoneText(s,i){
 const p=s.analysis,v=p.board[i]
 if(v===-1)return '红印，不能走'
 if(v)return jade[v]+(p.last===i?'，上一手':'')+(s.selected===i&&!s.over?'，已选中':s.origins.includes(i)?'，可选':'')
 if(s.hint===i)return '提示落点'
 if(s.legal.includes(i))return jade[p.turn]+'可落'
 if(s.kind==='drop'&&moveAt(s,i)!=null)return '本列可落'
 return '空位'
}
export const waiting=s=>!s.q.duo&&!s.over&&s.analysis.turn===2
export function place(s,m,ctx){
 if(s.over||s.timeline||!s.analysis.moves.includes(m))return false
 const next=play(s.analysis,m)
 s.moves.push(m);s.states.push(next);refresh(s)
 if(next.winner!==null)finish(s,ctx)
 return true
}
export function takeBack(s){
 const start=s.practice?.index||0
 if(s.over||s.moves.length<=start)return false
 // A pass can give either side several consecutive turns. Return to the
 // position immediately before the human's last decision, not a fixed ply.
 let before=s.moves.length-1
 if(!s.q.duo)while(before>start&&s.states[before].turn!==1)before--
 s.moves.length=before;s.states.length=before+1
 s.repeat++;refresh(s)
 return true
}
export function reviewTo(s,index){
 if(!s.over)return
 s.timeline=index==null?null:s.moves
 refresh(s,index==null?s.moves.length:Math.min(s.moves.length,Math.max(0,index)))
}
// A variation is temporary. Keep both the original record and any unfinished
// ranked game untouched, even if this tab is closed in the middle of a try.
export function canTry(s){
 return !!s.timeline&&s.index<s.moves.length&&(s.q.duo||s.analysis.turn===1)
}
export function tryLine(s){
 if(!canTry(s)||s.practice)return false
 const {states,moves,report,index,hints,repeat,review}=s
 s.practice={states,moves,report,index,hints,repeat,review}
 s.states=states.slice(0,index+1);s.moves=moves.slice(0,index)
 s.timeline=s.report=null;s.over=s.review=false;s.hints=s.repeat=0
 refresh(s)
 return true
}
export function original(s){
 if(!s.practice)return false
 Object.assign(s,s.practice)
 s.practice=null;s.over=true;s.motion=null
 reviewTo(s,s.index)
 return true
}
export function annotation(s){
 const p=s.analysis,who=jade[s.states[s.index-1]?.turn]
 if(!s.index)return '开局 · 白玉先行'
 const from=p.from>=0?where(p.n,p.from)+' → ':''
 const turn=who+' · '+from+where(p.n,p.last)
 if(s.kind==='flip')return turn+'，翻 '+p.changed.length+' 子'+(p.passed?'，'+jade[p.passed]+'让手':'')
 if(s.kind==='trail')return turn+'，封 '+p.changed.length+' 格'
 return turn+(s.kind==='jump'&&p.changed.length?'，跳吃一子':'')
}
export function prompt(s){
 const p=s.analysis
 if(s.timeline)return '复盘 '+s.index+' / '+s.moves.length+'　'+annotation(s)
 if(s.over)return s.report.line+' · '+s.report.summary
 if(s.comment)return s.comment
 const pass=p.passed?jade[p.passed]+'无处可翻。':''
 if(waiting(s))return pass+players[s.q.rank]+'正在应手。'
 const turn=jade[p.turn]+' · '
 if(p.kind==='drop')return turn+'点一列落到底，横竖斜连四子。'
 if(p.kind==='flip')return pass+turn+'点青点夹翻对方　白 '+count(p,1)+' 比 墨 '+count(p,2)
 if(p.kind==='bridge')return turn+(p.turn===1?'沿刻线连通上、下白岸。':'沿刻线连通左、右墨岸。')
 if(p.kind==='trail')return turn+'点青点直走，来路封住。谁没路谁输。'
 const forced=isJump(p.moves[0])
 return turn+(s.selected<0?(forced?'必须跳吃。':'')+'先点带青环的己子。':forced?'点青点跳吃，可往后跳。':(p.turn===1?'向上':'向下')+'斜走到青点，先到对岸就赢。')
}
export function outcome(s){
 const end=s.states.at(-1),winner=end.winner,draw=winner===0
 const won=!draw&&(s.q.duo||winner===1),stars=won?3-Number(s.hints>0)-Number(s.repeat>0):0
 const title='松下弈 · '+games[s.kind].name+' · '+players[s.q.rank]
 const line=draw?'和棋':jade[winner]+'胜'
 let summary=''
 if(s.kind==='flip')summary='白 '+count(end,1)+' 比 墨 '+count(end,2)+'，双方无处可翻。'
 if(s.kind==='drop')summary=draw?'棋盘已满，双方都没有连成四子。':'第 '+(1+end.last%end.n)+' 列落定，四子连成一线。'
 if(s.kind==='bridge')summary=winner===1?'白玉连通了上下两岸。':'墨玉连通了左右两岸。'
 if(s.kind==='trail')summary=jade[3-winner]+'被困住了。共封住 '+count(end,-1)+' 格。'
 if(s.kind==='jump')summary=end.last<end.n||end.last>=end.n*(end.n-1)?jade[winner]+'率先抵达对岸。':!count(end,3-winner)?'对方的棋子已全部被吃掉。':'对方没有能动的棋子了。'
 const desc=s.moves.length+' 手，'+line+'。'+summary
 const score=won?stars*1000+(s.kind==='flip'?Math.abs(count(end,1)-count(end,2)):160-s.moves.length):0
 return {key:'pine-'+s.key,title,line,summary,desc,draw,won,score,stars,difficulty:[1,2,4,1][s.q.rank]}
}
function finish(s,ctx){
 if(s.over||s.states.at(-1).winner===null)return
 s.over=true
 if(s.practice){s.report=outcome(s);return}
 const book=collection(ctx),result=outcome(s),old=book.scores[s.key]
 delete book.slots[s.key]
 book.active=''
 book.books[s.key]={moves:s.moves.slice(),hints:s.hints,repeat:s.repeat}
 book.scores[s.key]={played:natural(old?.played)+1,wins:natural(old?.wins)+Number(result.won),draws:natural(old?.draws)+Number(result.draw),best:Math.max(natural(old?.best),result.stars)}
 const advance=ctx.complete(result)
 const full=Object.keys(games).every(k=>currentStars(book,k)>0)
 const seal=full&&ctx.discover('pine-five','松下五印','落珠、翻玉、连桥、封路、夺关，五局各得一胜。')
 s.report={...result,advance,seal}
}
